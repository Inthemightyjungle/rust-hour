// ---------- the big screen: canvas loop, lobby, local mouse player, and the link to the phones ----------
const Host = (() => {
  let cv, glc, c, scale = 1, raf = 0, last = 0, running = false, wired = false, mouse = null, lastPush = 0, lastJson = '', lastDom = 0, domKey = '', calKey = '', sndKey = '', sndWas = false;
  const t0 = Date.now();

  function resize() {
    const st = $('stage'), W = st.clientWidth, H = st.clientHeight; if (!W || !H) return;
    const w = Math.min(W, H * VW / VH), h = w * VH / VW, scr = $('screen');
    scr.style.width = w + 'px'; scr.style.height = h + 'px'; scr.style.fontSize = clamp(h / 51.75, 8.5, 22) + 'px';
    const bw = Math.min(2560, Math.round(w * Math.min(window.devicePixelRatio || 1, 2)));
    cv.width = bw; cv.height = Math.round(bw * VH / VW); scale = bw / VW;
    baseGW = Math.min(bw, 1920); sizeGL();   // the 3D picture is capped so big LED walls stay smooth; the HUD stays sharp
  }
  // Dynamic resolution: if this computer cannot keep up, draw the 3D picture smaller (down to half) and let the
  // screen scale it up; when it has room again, step back up. The HUD canvas is never scaled.
  let baseGW = 1920, glScale = 1, emaDt = 1 / 60, slowT = 0, fastT = 0;
  function sizeGL() { const gw = Math.max(320, Math.round(baseGW * glScale)); if (glc.width !== gw) { glc.width = gw; glc.height = Math.round(gw * VH / VW); } }
  function pace(raw) {
    if (window.__fixedRes || raw > .5 || document.hidden) return;
    emaDt += (raw - emaDt) * .1;
    if (emaDt > 1 / 42) { slowT += raw; fastT = 0; if (slowT > 1.2 && glScale > .5) { glScale = Math.max(.5, glScale * .85); slowT = 0; sizeGL(); } }
    else if (emaDt < 1 / 55) { fastT += raw; slowT = 0; if (fastT > 4 && glScale < 1) { glScale = Math.min(1, glScale * 1.12); fastT = 0; sizeGL(); } }
    else { slowT = 0; fastT = 0; }
    G.glScale = glScale;
  }
  function setCode(code) {
    G.code = code; try { sessionStorage.setItem('bth.code', code); } catch (e) { }
    $('codeOut').textContent = code; lastJson = '';
    Link.enter(code, state());
    const q = $('qr');
    if (/^https:/.test(PAGE_URL) && typeof window.qrcode === 'function') {
      try {
        const qr = window.qrcode(0, 'M'); qr.addData(PAGE_URL + '#join-' + code.toLowerCase()); qr.make();
        const n = qr.getModuleCount(), px = Math.floor(q.width / (n + 4)), off = Math.floor((q.width - n * px) / 2), x = q.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, q.width, q.height); x.fillStyle = '#0a0f15';
        for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect(off + k * px, off + r * px, px, px);
        q.hidden = false;
        $('stepA').textContent = STANDALONE ? 'Scan the code with your phone.' : 'Scan the code with your phone, signed in to Claude.';
        $('stepB').textContent = 'Pick a callsign and tap Join. The room code is already filled in.';
      } catch (e) { q.hidden = true; }
    }
  }
  // What the phones need back: phase, clock, and per-gun score / lives / hit and damage counters.
  function state() {
    const ps = {};
    for (const pl of G.players) if (pl.src === 'gun') ps[pl.pid] = [pl.score | 0, pl.lives, pl.hitSeq, pl.dmgSeq, pl.warn > 0 ? 1 : 0, pl.downT > 0 ? Math.ceil(pl.downT) : 0, pl.slot, pl.combo, pl.grantSeq, pl.grantW, pl.blockSeq, pl.pingSeq, pl.penSeq, 3 - pl.shHits, Math.ceil(pl.shCool)];
    const hold = G.hold && !G.hold.alert ? G.hold : null;
    return { r: 'h', v: 3, hs: t0, ph: G.phase, st: G.stage, tl: Math.ceil(G.mission), hf: hold ? Math.max(1, Math.ceil(hold.t)) : 0, ht: hold ? hold.text : '', md: Modes.md(), dv: G.driver ? G.driver.pid : '', ps };      // v: lets a phone spot a big screen still running an older copy of the page
  }
  function syncGuns() {
    const now = performance.now(); let dup = false;
    for (const p of Link.peers()) {
      const pr = p.presence;
      if (pr.r === 'h') { if (!(p.isMe && p.sameTab) && typeof pr.hs === 'number' && pr.hs < t0) dup = true; continue; }
      if (pr.r !== 'g' || typeof pr.pid !== 'string' || !/^[a-z0-9-]{4,24}$/.test(pr.pid)) continue;
      let pl = G.players.find(q => q.pid === pr.pid);
      if (!pl) { pl = addPlayer(pr.pid, 'gun'); if (!pl) continue; pl.lastF = pr.f | 0; pl.lastGo = pr.go | 0; pl.x = pl.tx = clamp(+pr.x || .5, 0, 1); pl.y = pl.ty = clamp(+pr.y || .5, 0, 1); }
      pl.seen = now; pl.gone = false; pl.name = cleanName(pr.nm) || 'P' + (pl.slot + 1); pl.relay = !!Link.via && Link.via(pl.pid) === 'relay';
      pl.cal = clamp(pr.nc | 0, 0, 3);                // lining up its aim on the calibration targets: no crosshair, no shots, and the bots leave it alone
      pl.tx = clamp(+pr.x || 0, 0, 1); pl.ty = clamp(+pr.y || 0, 0, 1); pl.cover = !!pr.cv && !pl.cal; pl.th = !!pr.th && !pl.cal; pl.ammo = clamp(pr.am | 0, 0, 9);
      // The phone says which weapon it is holding; it only counts if this screen handed it out and it has rounds left.
      const claim = clamp(pr.w | 0, 0, 2), special = () => claim && claim === pl.grantW && pl.wLeft > 0 ? claim : 0;
      const f = pr.f | 0; if (f > pl.lastF && !pl.cal) { const n = Math.min(6, f - pl.lastF); for (let i = 0; i < n; i++) { const w = special(); if (w) pl.wLeft--; fire(pl, pr.fx, pr.fy, w); } } pl.lastF = f;
      pl.weapon = special();
      const go = pr.go | 0; if (go !== pl.lastGo) { pl.lastGo = go; startPressed(); }
    }
    for (const pl of G.players) if (pl.src === 'gun') { const idle = now - pl.seen; if (idle > 1500) { pl.gone = true; pl.cover = false; pl.cal = 0; } if (idle > (G.phase === 'lobby' ? 6000 : 45000)) pl.drop = true; }
    if (G.players.some(p => p.drop)) G.players = G.players.filter(p => !p.drop);
    if (dup) setCode(newCode());   // another screen already hosts this code
  }
  function push(ts) {
    if (ts - lastPush < 110) return; lastPush = ts;
    const s = state(), j = JSON.stringify(s); if (j === lastJson) return; lastJson = j; Link.set(s);
  }
  // The targets a phone shoots to line up its aim. They sit above everything, the lobby panel included.
  function calTargets() {
    const on = [[], [], [], []];
    for (const pl of G.players) if (pl.cal && !pl.gone) on[pl.cal].push(pl);
    const key = on.map(a => a.map(p => p.slot + p.name).join(',')).join('|'); if (key === calKey) return; calKey = key;
    for (let i = 1; i <= 3; i++) {
      const el = $('calT' + i), ps = on[i]; el.hidden = !ps.length; if (!ps.length) continue;
      el.style.left = (CAL_TGT[i][0] * 100) + '%'; el.style.top = (CAL_TGT[i][1] * 100) + '%'; el.style.setProperty('--c', PCOL[ps[0].slot]);
      el.querySelector('b').textContent = ps.map(p => (p.slot + 1) + ' ' + p.name).join('  +  ');
    }
  }
  function dom(ts) {
    calTargets();
    if (ts - lastDom < 250) return; lastDom = ts;
    const lobby = G.phase === 'lobby', sk = Sfx.running + '' + Sfx.on;
    if (sk !== sndKey) { sndKey = sk; const b = $('btnSnd'); b.textContent = !Sfx.running ? 'Sound is off: click to turn it on' : Sfx.on ? 'Sound' : 'Muted'; b.classList.toggle('attn', !Sfx.running); b.setAttribute('aria-pressed', Sfx.running && Sfx.on ? 'true' : 'false'); $('btnAudio').hidden = Sfx.running; domKey = ''; }
    $('lobby').hidden = !lobby; $('btnLobby').hidden = lobby; $('btnCover').hidden = !mouse;
    if (!lobby) return;
    const ls = Link.state, guns = G.players.filter(p => p.src === 'gun' && !p.gone).length;
    const key = G.players.map(p => p.slot + p.name + p.gone + !!p.relay).join('|') + ls + Link.connected() + Sfx.running + !!mouse;
    if (key === domKey) return; domKey = key;
    const ro = $('roster'); ro.textContent = '';
    for (const pl of G.players.slice().sort((a, b) => a.slot - b.slot)) {
      const s = document.createElement('span'); s.className = 'chip' + (pl.gone ? ' away' : ''); s.style.setProperty('--c', PCOL[pl.slot]);
      s.textContent = (pl.slot + 1) + ' ' + pl.name + (pl.src === 'mouse' ? ' (mouse)' : pl.relay ? ' (relay)' : ''); ro.appendChild(s);
    }
    if (!G.players.length) { const s = document.createElement('span'); s.className = 'note'; s.textContent = 'No guns yet.'; ro.appendChild(s); }
    let note = ls === 'off' ? (STANDALONE ? 'Phones cannot link: the pairing library did not load. Check this computer is online and reload. Meanwhile the mouse works: click to fire; move the cursor off the game, or hold Space, to raise your shield and reload.'
        : 'Phones cannot link from this view. Open the page signed in to Claude; meanwhile the mouse works: click to fire; move the cursor off the game, or hold Space, to raise your shield and reload.')
      : ls === 'on' && Link.connected() ? (guns ? guns + (guns > 1 ? ' guns' : ' gun') + ' linked' + (guns < 6 ? ', room for ' + (6 - guns) + ' more' : ': full house') + '. Any phone can press START.' + (G.players.some(p => p.relay && !p.gone) ? ' Phones marked relay could not open a direct link to this screen (usually they are not on its Wi-Fi). They still play, with the crosshair a touch behind the hand.' : '') : 'Waiting for phones. Up to 6 can join, on any network, even mid-game.')
      : 'Opening the room for phones…';
    if (STANDALONE && !ON_WEB) note = 'Phones can only open this page, and use their motion sensors, from an https address. Put this file on a web host, then open it from there. ' + note;
    if (mouse && ls !== 'off') note += ' Mouse player: click to fire; move the cursor off the game, or hold Space, to raise your shield and reload.';
    $('linkNote').textContent = note;
  }
  function frame(ts) {
    if (!running) return; raf = requestAnimationFrame(frame);
    const raw = Math.max(0, (ts - last) / 1000), dt = Math.min(.05, raw); last = ts; pace(raw);
    syncGuns();
    if (mouse) mouse.th = !!mouse.trig && !mouse.cover;
    if (mouse && mouse.trig && mouse.weapon === 1) localFire();
    if (!G.paused && !window.__freeze) update(dt);      // __freeze: tests hold the picture still
    c.setTransform(scale, 0, 0, scale, 0, 0); render(c, cv.width, cv.height);
    push(ts); dom(ts);
  }

  // local player: mouse aims, click fires, Space or right-click is cover
  function setMouse(on) {
    if (on && !mouse) { mouse = addPlayer('mouse', 'mouse'); if (mouse) mouse.name = 'MOUSE'; }
    else if (!on && mouse) { G.players = G.players.filter(p => p !== mouse); mouse = null; }
    $('btnMouse').setAttribute('aria-pressed', mouse ? 'true' : 'false'); $('btnMouse').textContent = mouse ? 'Remove mouse player' : 'Add mouse player'; domKey = '';
  }
  function aimAt(e) { const r = cv.getBoundingClientRect(); mouse.tx = clamp((e.clientX - r.left) / r.width, 0, 1); mouse.ty = clamp((e.clientY - r.top) / r.height, 0, 1); }
  let key = false, away = false;   // cover while Space / right button is held, or while the cursor is off the game
  function cover(on) { if (!mouse || mouse.cover === on) return; mouse.cover = on; if (on) mouse.trig = false; if (on && mouse.ammo < 9) { mouse.ammo = 9; Sfx.reload(); } $('btnCover').setAttribute('aria-pressed', on ? 'true' : 'false'); }
  // One shot from the local player with whatever it is holding. The machine gun repeats while the button is held.
  function localFire() {
    const m = mouse, now = performance.now(); if (!m || m.cover || m.downT > 0 || G.paused || now < m.nextShot) return;
    m.x = m.tx; m.y = m.ty;
    const md = Modes.md(); if (md === 'torch' || md === 'sneak' || md === 'vote' || md === 'chute' || (G.ch && m === G.driver && !G.bt)) { fire(m, m.x, m.y, 0); return; }     // no rounds used: a vote, the torch, sneaking, driving
    let w = m.weapon && m.wLeft > 0 ? m.weapon : 0; m.weapon = w;
    if (!w && m.ammo <= 0) { m.trig = false; Sfx.empty(); const [px, py] = panelCenter(m); pop('EMPTY: move the mouse off the game, or hold Space', px, py - 34, C.amber, 22, true); return; }
    if (w) { m.wLeft--; if (m.wLeft <= 0) { m.weapon = 0; } } else m.ammo--;
    m.nextShot = now + WEAPONS[w].rate * 1000;
    fire(m, m.x, m.y, w);
  }
  function wire() {
    wired = true; cv = $('cv'); c = cv.getContext('2d'); glc = $('gl');
    if (GL.init(glc)) initWorlds();
    glc.addEventListener('webglcontextlost', e => e.preventDefault()); glc.addEventListener('webglcontextrestored', () => location.reload());
    G.reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    G.onStartFallback = () => setMouse(true);
    Link.onCodeTaken = () => setCode(newCode());
    if (STANDALONE) {
      $('stepA').textContent = 'Open this page on your phone.';
      $('stepC').textContent = 'Shoot the two targets that appear here to line up your aim. Then point the phone and tap to fire. Aim off the screen to raise your shield and reload.';
    }
    window.addEventListener('resize', resize);
    document.addEventListener('pointerdown', () => { sndWas = Sfx.running; Sfx.init(); }, true);      // browsers only let sound start from a click or key press on this page
    document.addEventListener('keydown', e => {
      if ($('host').hidden || e.repeat) return; Sfx.init();
      if (e.code === 'Space') { key = true; cover(true); e.preventDefault(); }
      else if (e.code === 'Enter') { if (e.target && e.target.tagName === 'BUTTON') return; startPressed(); }
      else if (e.code === 'KeyP' || e.code === 'Escape') { if (G.phase !== 'lobby') G.paused = !G.paused; }
      else if (e.code === 'KeyN' && e.shiftKey && G.phase === 'play') areaCleared();      // testing: skip the area
    });
    document.addEventListener('keyup', e => { if (e.code === 'Space') { key = false; cover(away); } });
    cv.addEventListener('pointermove', e => { if (mouse) aimAt(e); });
    cv.addEventListener('pointerdown', e => {
      if (!mouse) return; aimAt(e);
      if (e.button === 2) { key = true; cover(true); return; }
      away = false; cover(key);
      mouse.trig = true; localFire();
    });
    cv.addEventListener('pointerup', e => { if (!mouse) return; if (e.button === 2) { key = false; cover(away); } else mouse.trig = false; });
    cv.addEventListener('pointerleave', e => { if (!mouse || e.pointerType !== 'mouse') return; away = true; mouse.trig = false; cover(true); });
    cv.addEventListener('pointerenter', e => { if (!mouse || e.pointerType !== 'mouse') return; away = false; cover(key); });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    const bc = $('btnCover');
    bc.addEventListener('pointerdown', e => { key = true; cover(true); e.preventDefault(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bc.addEventListener(ev, () => { key = false; cover(away); });
    $('btnStart').addEventListener('click', () => startPressed());
    $('btnMouse').addEventListener('click', () => setMouse(!mouse));
    $('btnLobby').addEventListener('click', () => { G.paused = false; toLobby(); });
    $('selDiff').addEventListener('change', e => { G.diff = clamp(+e.target.value | 0, 0, 2); });
    $('btnSnd').addEventListener('click', () => { if (sndWas) Sfx.toggle(); else if (!Sfx.on) Sfx.toggle(); sndKey = ''; });      // the first click only wakes the sound up; after that it mutes and unmutes
    $('btnAudio').addEventListener('click', () => { if (!Sfx.on) Sfx.toggle(); sndKey = ''; });
    $('btnFull').addEventListener('click', () => { const el = $('stage'); try { if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => { }); } catch (e) { } });
    $('btnToPad').addEventListener('click', () => { hide(); Pad.show(''); });
  }
  function show() {
    $('host').hidden = false; if (!wired) wire();
    resize(); toLobby();
    let code = ''; try { code = cleanCode(sessionStorage.getItem('bth.code')); } catch (e) { }
    setCode(code.length === 4 ? code : newCode());
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => { }); } catch (e) { }
    running = true; last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function hide() { running = false; cancelAnimationFrame(raf); $('host').hidden = true; Sfx.music('off'); G.players = []; mouse = null; calTargets(); Link.leave(); }
  return { show, hide };
})();
