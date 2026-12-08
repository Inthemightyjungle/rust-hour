// ---------- the phone: join screen, then the gun. Two ways to aim:
//   pointing (standalone edition, needs the phone's motion sensors) and a thumb pad (always available as the fallback).
const Pad = (() => {
  const S = { r: 'g', pid: '', nm: '', x: .5, y: .5, f: 0, fx: .5, fy: .5, cv: 0, am: 9, go: 0, w: 0, wa: 0, nc: 0, th: 0 };
  const SENS = [.75, 1.05, 1.45];
  let wired = false, timer = 0, sens = 1, reach = 0, aimPtr = null, lastPt = null, seen = null, me = null, phase = '', lastMsg = '', joinedAt = 0;
  let mode = 'thumb', cal = 0, calWhy = '', held = false, raised = false, motion = '', offered = false, note = '', rumble = false;
  let trig = false, nextShot = 0, auto = 0, raw = { x: .5, y: .5 }, hap = null, toast = '', toastT = 0;
  let md = '', driving = false, shLeft = 3, shCool = 0, lastMd = '\0';      // what the big screen says this gun is for right now
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  // Haptics. Android: the vibration API. iPhone: Safari has no vibration API, so nudge its switch control, which ticks
  // the Taptic Engine on the iOS versions that allow it (best effort: newer versions may only allow it inside a tap).
  function buzz(p) {
    try { if (navigator.vibrate) { navigator.vibrate(p); return; } } catch (e) { }
    if (!IOS) return;
    try {
      if (!hap) { hap = document.createElement('label'); hap.setAttribute('aria-hidden', 'true'); hap.style.cssText = 'position:fixed;left:-200px;top:0;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; hap.appendChild(i); document.body.appendChild(hap); }
      hap.click();
    } catch (e) { }
  }
  function send(patch) { Object.assign(S, patch); Link.set(patch); }
  function paintAmmo() {
    const pips = $('ammoPips'); if (pips.childElementCount !== 9) { pips.textContent = ''; for (let i = 0; i < 9; i++) pips.appendChild(document.createElement('i')); }
    [...pips.children].forEach((el, i) => el.className = i < S.am ? '' : 'off');
    const W = WEAPONS[S.w], noGun = !cal && (md === 'sneak' || md === 'chute' || (driving && md === 'chase')), torch = !cal && md === 'torch', empty = !S.w && S.am <= 0 && !torch && md !== 'vote';
    $('bFire').classList.toggle('empty', empty || noGun); $('bFire').classList.toggle('special', (!!S.w || torch) && !cal); pips.hidden = !!S.w || !!cal || torch || noGun;
    $('fireTxt').textContent = cal ? 'SHOOT' : torch ? 'TORCH' : md === 'sneak' ? 'HOLD FIRE' : md === 'chute' ? 'STEER' : noGun ? 'DRIVING' : md === 'vote' ? 'VOTE' : empty ? 'EMPTY' : S.w ? W.name : 'FIRE';
    $('fireSub').textContent = cal ? 'the ' + ['', 'TOP-LEFT', 'BOTTOM-RIGHT', 'MIDDLE'][cal] + ' target on the big screen' : torch ? 'hold it on a glowing ring' : md === 'sneak' ? 'sneaking: shots would give you away'
      : noGun ? 'point left and right to steer' : md === 'vote' ? 'shoot AIR or SEA on the big screen' : empty ? 'aim off the screen to reload'
      : S.w ? S.wa + ' left' + (W.auto ? ': hold to fire' : ': wide spread') : S.am + (S.am === 1 ? ' round' : ' rounds');
    const sneak = md === 'sneak'; $('coverTxt').textContent = sneak ? (S.cv ? 'HIDING' : 'HIDE') : S.cv ? (shCool > 0 ? 'RELOADED' : 'SHIELD UP') : shCool > 0 ? 'SHIELD ' + shCool + 's' : 'SHIELD ' + '●'.repeat(clamp(shLeft, 0, 3)) + '○'.repeat(3 - clamp(shLeft, 0, 3));
  }
  function paintDot() { const d = $('aimDot'); d.style.left = (S.x * 100) + '%'; d.style.top = (S.y * 100) + '%'; }
  function flash(cls) { const f = $('pFlash'); f.classList.remove(cls); void f.offsetWidth; f.classList.add(cls); }

  function setWeapon(w) { send({ w, wa: w ? WEAPONS[w].ammo : 0 }); paintAmmo(); }
  // One shot. `first` is the press itself; repeats come from the hold timer while a machine gun is in hand.
  function shoot(first) {
    Sfx.init();
    if (mode === 'motion' && cal) { if (first) { trig = false; Motion.tap(); } return; }
    if (mode === 'motion' && !Motion.ready) return;
    const now = performance.now();
    if (S.cv || (me && me[5] > 0) || now < nextShot) return;
    if (md === 'torch') return;
    if (md === 'sneak' || (driving && md === 'chase')) { if (first) { buzz(15); toast = md === 'sneak' ? 'Sneaking: hold fire. Raise your bush when a light comes your way.' : 'You are driving: point left and right to steer.'; toastT = Date.now() + 2200; lastMsg = '\0'; } return; }
    const w = S.w && S.wa > 0 ? S.w : 0, W = WEAPONS[w];
    if (!w && S.am <= 0) { if (first) { Sfx.empty(); buzz(8); } return; }
    const at = mode === 'motion' ? Motion.at(first ? 70 : 0) : S, patch = { f: S.f + 1, fx: at.x, fy: at.y };
    if (w) { patch.wa = S.wa - 1; if (patch.wa <= 0) patch.w = 0; } else patch.am = S.am - 1;
    nextShot = now + W.rate * 1000 - 8;
    send(patch); (w === 1 ? Sfx.mg : w === 2 ? Sfx.sg : Sfx.shot)();
    rumble = w === 1; buzz(w === 1 ? 170 : w === 2 ? 150 : 40);   // every shot kicks; machine-gun pulses overlap into one hard, unbroken rumble
    paintAmmo();
    const b = $('bFire'); b.classList.add('kick'); setTimeout(() => b.classList.remove('kick'), 60);
  }
  function trigger(on) {
    if (md === 'torch' || S.th) { trig = on; clearInterval(auto); auto = 0; const v = on && md === 'torch' && !S.cv ? 1 : 0; if (v !== S.th) { send({ th: v }); if (v) { Sfx.init(); buzz(200); auto = setInterval(() => { if (trig) buzz(120); }, 150); } else try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) { } } return; }
    trig = on; clearInterval(auto); auto = 0;
    if (!on) { if (rumble) { rumble = false; try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) { } } return; }
    shoot(true);
    auto = setInterval(() => { if (!trig) { clearInterval(auto); auto = 0; } else if (S.w === 1) shoot(false); }, 30);
  }
  // Shield up while the SHIELD button is held or the aim is off the screen. Raising it reloads.
  function cover() {
    const on = held || raised ? 1 : 0; if (S.cv === on) return;
    if (on) trigger(false);
    const patch = { cv: on }; if (on && S.am < 9) { patch.am = 9; Sfx.reload(); buzz([10, 40, 10]); }
    send(patch); $('bCover').classList.toggle('on', !!on); $('pFlash').classList.toggle('cover', !!on); paintAmmo();
  }
  function onAim(x, y, up) {       // `up` = the aim has left the screen
    if (mode !== 'motion' || cal) return;
    if (up !== raised) { raised = up; cover(); }
    send({ x: +x.toFixed(4), y: +y.toFixed(4) });
  }
  // calibration moved on: 1 = top-left target, 2 = bottom-right, 3 = centre only, 0 = done and aiming
  function onCal(step, why) {
    cal = step; calWhy = why; if (mode !== 'motion') return;
    raised = false; cover(); trigger(false);
    send(step ? { nc: step } : { nc: 0, x: .5, y: .5 });
    if (why !== 'begin' && why !== 'turned') buzz(why === 'done' ? [20, 40, 20] : why === 'retry' ? [80, 40, 80] : 25);
    if (why === 'done') Sfx.good(); else if (why === 'next') Sfx.clank(); else if (why === 'retry') Sfx.empty();
    lastMsg = '\0'; paintAmmo();
  }
  function sensLabel() { $('pSens').textContent = mode === 'motion' ? 'Reach ' + ['1:1', 'x1.3', 'x1.7'][reach] : 'Aim speed ' + (sens + 1); }
  function setMode(m) {
    mode = m; raised = false; cover();
    $('deck').classList.toggle('motion', m === 'motion');
    $('pMode').textContent = m === 'motion' ? 'Aim: pointing' : 'Aim: thumb pad'; $('pCal').hidden = $('pFull').hidden = m !== 'motion';
    raw = { x: .5, y: .5 }; sensLabel();
    if (m === 'motion') Motion.calibrate('full'); else { cal = 0; send({ nc: 0 }); }
    lastMsg = '\0'; paintAmmo(); paintDot();
  }

  // Poll what the big screen publishes about this gun and turn it into feedback in the hand.
  function tick() {
    if (motion === 'ok' && !offered) {
      if (Motion.live) { offered = true; $('pMode').hidden = false; setMode('motion'); }
      else if (Date.now() - joinedAt > 2500 && !note) note = 'No motion data from this device, so it aims with the thumb pad.';
    }
    const ls = Link.state, peers = Link.peers(); let host = null;
    for (const p of peers) if (p.presence.r === 'h' && (!host || p.presence.hs < host.presence.hs)) host = p;
    const hp = host ? host.presence : null, row = hp && hp.ps && Array.isArray(hp.ps[S.pid]) ? hp.ps[S.pid] : null;
    phase = hp ? String(hp.ph) : ''; me = row;
    const via = hp && Link.via ? Link.via() : '', lt = $('pLink'); lt.hidden = !via; if (via) { lt.textContent = via === 'relay' ? 'Relay link' : 'Direct link'; lt.className = 'linkTag ' + via; }
    let msg = '';
    if (ls === 'off') msg = STANDALONE ? 'Cannot reach the pairing service. Check this phone is online, then reload the page.' : 'This view cannot reach the game room. Open the page signed in to Claude, with access from whoever owns it.';
    else if (ls !== 'on' || !Link.connected()) msg = 'Linking…';
    else if (!hp) msg = Date.now() - joinedAt < 4000 ? 'Looking for the big screen…' : 'No screen is hosting ' + S.code + ' yet. Open this page on a laptop or TV and check the code there.';
    else if (!row) msg = Object.keys(hp.ps || {}).length >= 6 ? 'This game is full: six guns are already in.' : 'Joining…';
    else {
      const [score, lives, hitSeq, dmgSeq, warn, down, slot, , gSeq, gW, bSeq, pSeq, penSeq, shL, shC] = row;
      md = String(hp.md || ''); driving = hp.dv === S.pid; shLeft = shL === undefined ? 3 : shL | 0; shCool = shC | 0;
      const mk = md + driving + shLeft + shCool + S.cv; if (mk !== lastMd) { if (md === 'torch' && lastMd !== '\0' && !lastMd.startsWith('torch')) { buzz([30, 40, 30]); } lastMd = mk; if (md !== 'torch' && S.th) send({ th: 0 }); paintAmmo(); }
      $('pad').style.setProperty('--me', PCOL[clamp(slot | 0, 0, 5)]);
      $('pName').textContent = (slot + 1) + ' ' + S.nm; $('pScore').textContent = String(score | 0);
      const lv = $('pLives'); if (lv.childElementCount !== 3) { lv.textContent = ''; for (let i = 0; i < 3; i++) lv.appendChild(document.createElement('i')); }
      [...lv.children].forEach((el, i) => el.className = i < lives ? '' : 'off');
      if (seen) {
        if (hitSeq !== seen.hit) { buzz(12); Sfx.clank(); }
        if (dmgSeq !== seen.dmg) { flash('hit'); buzz([60, 40, 120]); Sfx.hurt(); }
        if (gSeq !== seen.g && WEAPONS[gW] && gW > 0) { setWeapon(gW); Sfx.pick(); buzz([40, 40, 40, 40, 90]); toast = WEAPONS[gW].name + '! ' + (WEAPONS[gW].auto ? 'Press and hold to fire.' : 'Each shot covers a wide circle.'); toastT = Date.now() + 3500; }
        if ((penSeq | 0) !== (seen.pen | 0)) { flash('pen'); buzz([220, 70, 220]); Sfx.bad(); toast = "DON'T SHOOT! That cost points."; toastT = Date.now() + 2200; }
        if (bSeq !== seen.b) { flash('block'); buzz(80); Sfx.ricochet(.9); }        // an aimed round just hit your shield
        else if (pSeq !== seen.p) { buzz(22); Sfx.ricochet(.35); }                  // a stray pinged off it
      }
      seen = { hit: hitSeq, dmg: dmgSeq, g: gSeq, b: bSeq, p: pSeq, pen: penSeq };
      const hb = $('holdBox'), hf = hp.hf | 0; hb.hidden = !hf; if (hf) { const t = (hp.ht || 'HOLD FIRE') + '<small>' + hf + ' SECONDS · DO NOT SHOOT</small>'; if (hb.innerHTML !== t) { hb.innerHTML = t; if (!seen.hf) buzz([300]); } } seen.hf = hf;
      $('pFlash').classList.toggle('warn', !!warn && !S.cv && !down);
      const dodge = mode === 'motion' ? 'Aim off the screen' : 'Slide past the edge or hold SHIELD';
      msg = mode === 'motion' && (hp.v | 0) < 2 ? 'The big screen is showing an older copy of the game, so it cannot show the aiming targets. Reload the page on the big screen.'
        : mode === 'motion' && cal ? (cal === 1 ? (calWhy === 'retry' ? 'That did not look right, so once more. ' : calWhy === 'turned' ? 'You turned the phone, so line up again. ' : 'Line up your gun. ') + 'Hold the phone the way you will play, point it straight at the TOP-LEFT target on the big screen and tap the big button.'
          : cal === 2 ? 'Same grip: now point straight at the BOTTOM-RIGHT target and tap again.' : 'Point straight at the target in the MIDDLE of the big screen and tap the big button.')
        : (hp.hf | 0) ? (hp.ht || 'HOLD FIRE') + '. A patrol is passing: do not shoot.'
        : phase === 'vote' ? 'VOTE: shoot BY AIR (left) or BY SEA (right) on the big screen.'
        : phase === 'insert' ? 'Insertion under way. Press START to skip.'
        : phase === 'board' ? 'The hostages are boarding the bus. Press START to skip.'
        : phase === 'beach' ? 'Mission success!'
        : down ? 'MEDIC! Back in ' + down + '.'
        : toast && Date.now() < toastT ? toast
        : md === 'sneak' ? (warn && !S.cv ? 'HIDE! A light is on you: ' + (mode === 'motion' ? 'aim off the screen' : 'hold HIDE') + '.' : S.cv ? 'Hidden. ' + (phase === 'train' ? 'Stay down while the light is on you.' : 'The team only moves when every bush is down.') : (phase === 'train' ? 'When the light comes toward you, ' : 'Moving. When a light comes your way, ') + (mode === 'motion' ? 'aim off the screen' : 'hold HIDE') + '.')
        : md === 'chute' ? 'STEER THE CANOPY: point left and right with everyone. Fly through the rings and land on the orange smoke.'
        : md === 'torch' ? 'BLOWTORCH: point at a glowing ring on the chains and hold the trigger to cut it.'
        : driving && md === 'chase' ? (S.cv ? 'Hands off the wheel! The bus holds its line.' : 'YOU ARE DRIVING. Point left and right to steer. Keep the bus on the road.')
        : md === 'bt' ? 'BULLET TIME! Shoot the rockets down!'
        : down === 0 && shCool > 0 && !S.cv ? 'Shield broken: back in ' + shCool + 's. You can still reload.'
        : warn && !S.cv ? 'INCOMING! ' + dodge + '.'
        : S.cv && phase !== 'lobby' ? 'SHIELD UP. Reloaded.'
        : phase === 'lobby' ? (note ? note + ' ' : '') + 'Warm up on the range targets. ' + dodge + ' to raise your shield and reload. Press START when everyone is in.' + (via === 'relay' ? ' (Relay link: the crosshair runs a touch behind your hand. The same Wi-Fi as the big screen is quicker.)' : '')
        : phase === 'train' ? 'TRAINING: follow the card on the big screen. ' + dodge + ' to raise your shield. Press START to skip.'
        : phase === 'brief' ? 'Mission brief on the big screen. Press START to skip it.'
        : phase === 'intro' ? 'Get ready.'
        : phase === 'lvlclr' ? 'Level complete. Press START to go on.'
        : phase === 'debrief' ? 'Mission complete. Your score is on the big screen. Press START for a new mission.'
        : phase === 'move' ? 'Moving up. Stay sharp.'
        : S.am <= 0 ? 'Empty. ' + dodge + ' to reload.'
        : mode === 'motion' ? 'Crosshair off? Tap Recentre, then shoot the middle target.' : '';
    }
    $('pStart').hidden = !(row && ['lobby', 'train', 'brief', 'lvlclr', 'debrief', 'insert', 'board', 'beach'].includes(phase));
    if (msg !== lastMsg) { lastMsg = msg; $('aimMsg').textContent = msg; }
  }

  function wire() {
    wired = true;
    const aim = $('aim');
    aim.addEventListener('pointerdown', e => { Sfx.init(); if (mode !== 'thumb' || aimPtr !== null) return; aimPtr = e.pointerId; lastPt = { x: e.clientX, y: e.clientY, t: e.timeStamp }; try { aim.setPointerCapture(e.pointerId); } catch (err) { } e.preventDefault(); });
    aim.addEventListener('pointermove', e => {
      if (e.pointerId !== aimPtr || mode !== 'thumb') return;
      const dx = e.clientX - lastPt.x, dy = e.clientY - lastPt.y, dtm = Math.max(4, e.timeStamp - lastPt.t); lastPt = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      // Slow thumb = fine aim, flick = long travel. 300 px of pad is about one screen width at speed 2.
      const gain = SENS[sens] * (1 + clamp((Math.hypot(dx, dy) / dtm - .25) * 1.3, 0, 1.7)) / 300;
      raw.x = clamp(raw.x + dx * gain, -.17, 1.17); raw.y = clamp(raw.y + dy * gain * (VW / VH), -.3, 1.3);
      send({ x: +clamp(raw.x, 0, 1).toFixed(4), y: +clamp(raw.y, 0, 1).toFixed(4) }); paintDot(); e.preventDefault();
      // pushed well past an edge of the pad = aiming off the screen: cover and reload, same as on the motion gun
      const m = raised ? .03 : .12, my = raised ? .05 : .22, out = raw.x < -m || raw.x > 1 + m || raw.y < -my || raw.y > 1 + my;
      if (out !== raised) { raised = out; cover(); }
    });
    const up = e => { if (e.pointerId === aimPtr) aimPtr = null; };
    aim.addEventListener('pointerup', up); aim.addEventListener('pointercancel', up);
    const bf = $('bFire');
    bf.addEventListener('pointerdown', e => { e.preventDefault(); try { bf.setPointerCapture(e.pointerId); } catch (err) { } trigger(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) bf.addEventListener(ev, () => trigger(false));
    const bc = $('bCover');
    bc.addEventListener('pointerdown', e => { Sfx.init(); e.preventDefault(); try { bc.setPointerCapture(e.pointerId); } catch (err) { } held = true; cover(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) bc.addEventListener(ev, () => { held = false; cover(); });
    $('deck').addEventListener('contextmenu', e => e.preventDefault());
    $('pStart').addEventListener('click', () => { Sfx.init(); send({ go: S.go + 1 }); buzz(30); });
    $('pCal').addEventListener('click', () => { Sfx.init(); if (mode === 'motion') Motion.calibrate('centre'); });
    $('pFull').addEventListener('click', () => { Sfx.init(); if (mode === 'motion') Motion.calibrate('full'); });
    $('pMode').addEventListener('click', () => setMode(mode === 'motion' ? 'thumb' : 'motion'));
    $('pSens').addEventListener('click', () => { if (mode === 'motion') { reach = (reach + 1) % 3; Motion.setSens(reach); keep('bth.reach', String(reach)); } else { sens = (sens + 1) % 3; keep('bth.sens', String(sens)); } sensLabel(); });
    $('pSnd').addEventListener('click', e => { Sfx.init(); const on = Sfx.toggle(); e.currentTarget.setAttribute('aria-pressed', on ? 'true' : 'false'); e.currentTarget.textContent = on ? 'Sound' : 'Muted'; });
    $('pExit').addEventListener('click', leave);
    // Turning the phone between upright and sideways changes which edge faces the screen: line up again.
    let land = innerWidth > innerHeight;
    window.addEventListener('resize', () => { const l = innerWidth > innerHeight; if (l === land) return; land = l; if (mode === 'motion' && !$('deck').hidden && Motion.live) { Motion.calibrate('full'); calWhy = 'turned'; lastMsg = '\0'; } });
    $('inCode').addEventListener('input', e => { e.target.value = cleanCode(e.target.value); });
    $('login').addEventListener('submit', e => {
      e.preventDefault();
      const ask = STANDALONE ? Motion.ask() : null;   // must be the first thing this tap does, or iOS refuses motion access
      Sfx.init();
      const code = cleanCode($('inCode').value), name = cleanName($('inName').value) || 'GUN' + (10 + (Math.random() * 90 | 0));
      if (code.length !== 4) { $('loginNote').textContent = 'Enter the 4-character room code shown on the big screen.'; $('inCode').focus(); return; }
      join(code, name, ask);
    });
    $('btnToHost').addEventListener('click', () => { hide(); Host.show(); });
  }
  function join(code, name, ask) {
    keep('bth.name', name); keep('bth.room', code);
    // This gun's id. Kept per tab (so a reload rejoins as the same player), not per browser: two tabs must be two players.
    let pid = ''; try { pid = sessionStorage.getItem('bth.pid') || ''; } catch (e) { }
    if (!/^[a-z0-9-]{4,24}$/.test(pid)) { pid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); try { sessionStorage.setItem('bth.pid', pid); } catch (e) { } }
    Object.assign(S, { pid, nm: name, x: .5, y: .5, fx: .5, fy: .5, cv: 0, am: 9, w: 0, wa: 0, nc: 0, th: 0, code }); md = ''; driving = false; shLeft = 3; shCool = 0; lastMd = '\0';
    trig = false; toast = ''; raw = { x: .5, y: .5 };
    seen = null; me = null; lastMsg = ''; joinedAt = Date.now(); held = false; raised = false; motion = ''; offered = false; note = ''; cal = 0;
    $('login').hidden = true; $('deck').hidden = false; $('pName').textContent = name; $('pScore').textContent = '0'; $('pMode').hidden = true;
    setMode('thumb');
    const pres = Object.assign({}, S); delete pres.code;
    Link.enter(code, pres);
    if (ask) ask.then(r => {
      if ($('deck').hidden) return;
      motion = r;
      if (r === 'ok') { Motion.start(onAim, onCal); Motion.setSens(reach); }
      else note = r === 'denied' ? 'Motion access was refused, so this phone aims with the thumb pad. To aim by pointing, reload the page and tap Allow.' : 'This device has no motion sensor, so it aims with the thumb pad.';
      lastMsg = '\0';
    });
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => { }); } catch (e) { }
    clearInterval(timer); timer = setInterval(tick, 80); tick();
  }
  function leave() { clearInterval(timer); trigger(false); Motion.stop(); Link.leave(); $('deck').hidden = true; $('login').hidden = false; $('pFlash').className = ''; }
  function show(code) {
    $('pad').hidden = false; if (!wired) wire();
    $('deck').hidden = true; $('login').hidden = false;
    const sv = keep('bth.sens'); if (sv !== null && +sv >= 0 && +sv <= 2) sens = +sv | 0;
    const rv = keep('bth.reach'); if (rv !== null && +rv >= 0 && +rv <= 2) reach = +rv | 0;
    $('inName').value = cleanName(keep('bth.name') || '');
    $('inCode').value = cleanCode(code || keep('bth.room') || '');
    $('loginNote').textContent = STANDALONE
      ? (ON_WEB ? 'You aim by pointing the phone at the big screen, held upright or sideways. Aim off the screen to raise your shield and reload. Tap Allow if the phone asks about motion access.' : 'Motion aiming needs this page on an https address. From here the phone will use the thumb pad.')
      : code ? 'Code filled in from the link. Pick a callsign and join.' : 'Turn the phone sideways for the best grip.';
  }
  function hide() { clearInterval(timer); Motion.stop(); Link.leave(); $('pad').hidden = true; }
  return { show, hide };
})();
