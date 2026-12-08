// ---------- drawing the set pieces: 3D (people, vehicles, chains, chutes), the bus seen from inside, and the 2D layers ----------
(() => {
  const A = () => Tex.atlas;
  const yawOf = a => Math.atan2(-Math.sin(a), -Math.cos(a));
  function human(look, x, y, z, yaw, o) {
    o = o || {};
    drawHuman(look, { x, y, z, sc: o.sc || 1, tilt: 0, yaw }, o.arm === undefined ? -.9 : o.arm, o.run ? Math.sin(G.time * 14 + (o.ph || 0)) * .6 : o.walk ? Math.sin(G.time * 7 + (o.ph || 0)) * .32 : 0, { fog: o.fog, tint: o.tint });
  }

  // ---------- 3D, drawn in the opaque pass after the world ----------
  function draw3D(fog, t) {
    const cu = G.cut;
    if (cu && (G.phase === 'insert' || cu.play) && cu.kind === 'air') {
      GL.draw(Models.ramp, A(), { m: M4.trs(0, 0, 1100, 1, 0, cu.ramp, 0), fog });
      GL.draw(Models.upDoor, A(), { m: M4.trs(0, 332, 1100, 1, 0, cu.door, 0), fog });
      for (const m of cu.team) {
        if (m.chute > 0) GL.draw(Models.chute, A(), { m: M4.trs(m.x, m.y + 710, m.z, m.chute, 0, 0, m.ph), fog });
        human(m.look, m.x, m.y, m.z, m.yaw, { run: m.run, arm: m.out ? -1.2 : -.9, fog, ph: m.ph });
      }
    }
    if (cu && (G.phase === 'insert' || cu.play) && cu.kind === 'sea') {
      const b = cu.boat; GL.draw(Models.boat, A(), { m: M4.trs(b.x, cu.bob - 6, b.z, 1, 0, cu.pitch || 0, 0), fog });
      for (const m of cu.team) human(m.look, m.x, m.y, m.z, m.yaw, { run: m.run, arm: m.paddle ? -.55 + Math.sin(G.time * 5 + m.ph) * .35 : -.9, fog, ph: m.ph });
      const P = cu.patrol;      // the hostile patrol boat and its searchlight
      if (P && P.alive) { const bob = Math.sin(G.time * 2.1 + 1) * 4; GL.draw(Models.boat, A(), { m: M4.trs(P.x, bob - 6, P.z, 1.15, 0, Math.sin(G.time * 1.7) * .02, P.yaw), fog, mul: [.62, .6, .58] }); GL.draw(Models.lamp, A(), { m: M4.trs(P.x + Math.sin(P.yaw) * 120, 130, P.z + Math.cos(P.yaw) * 120, 2.4, 0, 0, 0), fog: 0 }); }
    }
    if (cu && G.phase === 'brief') {
      human('lead', cu.lead.x, 0, cu.lead.z, Math.sin(t * .6) * .06, { arm: cu.line === 2 || cu.line === 4 ? -.4 : -.95, fog });
      for (const m of cu.team) human(m.look, m.x, 0, m.z, m.yaw, { arm: -1, fog });
    }
    if (cu && G.phase === 'board') {
      for (const h of cu.hs) if (!h.in) human(h.look, h.x, 0, h.z, h.yaw, { run: h.run && G.phaseT >= h.go, arm: h.run ? Math.sin(G.time * 14 + h.ph) * .5 : 0, fog, ph: h.ph });
      for (const m of cu.team) human(m.look, m.x, 0, m.z, m.yaw, { arm: -.45, fog });
      const L = cu.lead; human(L.look, L.x, 0, L.z, L.yaw, { arm: Math.sin(G.time * 7) * .35, fog });
    }
    if (cu && G.phase === 'beach') {
      for (const s of cu.ships) GL.draw(Models.ship, A(), { m: M4.trs(s.x, -10, s.z, 1.6, Math.sin(t * .5 + s.x) * .012, 0, 0), fog });
      for (const h of cu.helis) GL.draw(Models.heliNavy, A(), { m: M4.trs(h.x, h.y, h.z, 1.2, Math.sin(t * .8) * .04, -.1, Math.PI), fog });
      for (const j of cu.jets) GL.draw(Models.jet, A(), { m: M4.trs(j.x, j.y, j.z, 1.6, 0, 0, Math.PI), fog: fog * .4 });
      for (const h of cu.hs) human(h.look, h.x, h.y, h.z, h.yaw, { arm: h.look[0] === 'u' ? Math.sin(t * 6 + h.ph) * .3 : 0, fog });
      for (const m of cu.team) human(m.look, m.x, m.y, m.z, m.yaw, { arm: -1, fog });
    }
    const sn = G.sn;
    if (sn && !sn.alarm) for (const e of sn.eyes) {
      const tn = e.sus > .05 ? [1, .35, .15, e.sus * .45] : null;
      if (e.k === 'cam') GL.draw(Models.cctv, A(), { m: M4.trs(e.x, e.y, e.z, 1.3, 0, -.25, yawOf(e.a)), fog, tint: tn });
      else if (e.k === 'boat') human('n', e.x - 40, 26, e.z, yawOf(e.a), { arm: -.5, fog, tint: tn });
      else human('n', e.x, e.z > 0 && G.sn.sea ? 4 + Math.min(e.z, 1200) * .02 : 0, e.z, yawOf(e.a), { arm: -.5, walk: e.walk && e.mode === 'walk', ph: e.x * .01, fog, tint: tn });
    }
    const T = G.tor;
    if (T) {
      for (const l of T.links) if (!l.gone) GL.draw(Models.link, A(), { m: l.hz ? M4.trs(l.x, l.y, l.z, 1, Math.PI / 2, l.alt ? Math.PI / 2 : 0, 0) : M4.trs(l.x, l.y, l.z, 1, 0, 0, l.alt ? Math.PI / 2 : 0), fog });
      for (const p of T.pts) if (p.lock && !p.cut) GL.draw(Models.padlock, A(), { m: M4.trs(p.x, p.y - 14, p.z - 5, .75, Math.sin(t * 2 + p.x) * .04, 0, 0), fog, tint: p.heat > 0 ? [1, .45, .15, p.heat * .7] : null });
      for (const b of T.bits) GL.draw(b.k === 'lock' ? Models.padlock : Models.link, A(), { m: M4.trs(b.x, b.y, b.z, b.k === 'lock' ? .75 : 1, b.r + (b.hz ? Math.PI / 2 : 0), b.r * .6 + (b.alt ? Math.PI / 2 : 0), 0), fog });
    }
    const ch = G.ch;
    if (ch) {
      for (const c of ch.cars) {
        const [x, z] = Modes.carPos(c); if (z - G.cam.z < -900) continue;
        const tint = c.flash > 0 ? [1, 1, 1, c.flash * .6] : c.state === 'dead' ? [.07, .05, .04, .6] : null;
        GL.draw(Models[c.type], A(), { m: M4.trs(x, c.y, z, 1, c.rz, c.rx, c.state === 'dead' ? 0 : Math.sin(c.t * .8 + c.ph) * .05), fog, tint });
      }
      // things on the road; one that the bus hits is flung aside
      for (const o of ch.obs) {
        const z = ch.cz + (o.at - ch.s); if (z - G.cam.z < -900 || (o.hit && o.ht > 1.1)) continue;
        const bx = Modes.bendX(z), k = o.hit ? o.ht : 0, fly = o.hit ? [(o.k === 'rocks' ? o.spin : o.s) * k * 900, k * 520 - k * k * 480, k * 300] : [0, 0, 0], rz = o.hit ? o.spin * k * 3 : 0;
        const m = o.k === 'tree' ? Models.fallenTree : o.k === 'rocks' ? Models.rockPile : Models.roadblock;
        const x = o.k === 'tree' ? o.s * 640 : o.k === 'rocks' ? 0 : o.s * 130, ry = o.k === 'rocks' ? 0 : (o.k === 'tree' ? (o.s > 0 ? Math.PI : 0) : (o.s > 0 ? 0 : Math.PI));
        GL.draw(m, A(), { m: M4.trs(x + bx + fly[0], Math.max(0, fly[1]), z + fly[2], 1, rz, 0, ry), fog });
      }
      const b = ch.boss; if (b && b.state !== 'dead') { const P = Modes.bossP(); drawHuman('boss2', { x: P.x, y: P.y, z: P.z, sc: 1.06, tilt: 0, yaw: 0 }, b.arm, 0, { fog, tint: b.flash > 0 ? [1, 1, 1, b.flash * .6] : null }); }
      for (const r of ch.rockets) {
        if (r.t < 0 || r.dead) continue;
        const p = Modes.rocketPos(r), q = Modes.rocketPos(Object.assign({}, r, { t: r.t + .01 })), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
        GL.draw(Models.rocket, A(), { m: M4.trs(p[0], p[1], p[2], 1.7, 0, Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(-dx, -dz)), fog });
      }
      if (ch.strike) for (const k of ch.strike.craft) {
        const z = ch.cz + k.r, x = k.x + Modes.bendX(z);
        if (k.k === 'jet') GL.draw(Models.jet, A(), { m: M4.trs(x, k.y, z, 1.5, Math.sin(G.time * 2 + k.x) * .05, -.04, Math.PI), fog: fog * .3 });
        else GL.draw(Models.heliNavy, A(), { m: M4.trs(x, k.y, z, 1.3, Math.sin(G.time * .9 + k.x) * .05, .1, 0), fog: fog * .5 });
      }
    }
  }
  // the see-through pass: spinning rotor discs
  function drawGlass(t) {
    const cu = G.cut, ch = G.ch;
    if (cu && G.phase === 'beach') for (const h of cu.helis) GL.draw(Models.mainRotor, A(), { m: M4.trs(h.x, h.y + 168, h.z, 1.2, 0, 0, t * 25), alpha: .45 });
    if (ch && ch.strike) for (const k of ch.strike.craft) if (k.k === 'heli') { const z = ch.cz + k.r, x = k.x + Modes.bendX(z); GL.draw(Models.mainRotor, A(), { m: M4.trs(x, k.y + 182, z, 1.3, 0, 0, t * 25), alpha: .4 }); }
  }
  // the additive pass: lamps, rocket motors, torch flames on the chains
  function drawGlow(t) {
    const cu = G.cut;
    if (cu && G.phase === 'insert' && cu.kind === 'air') for (const x of [-185, 185]) GL.draw(Models.lamp, A(), { m: M4.trs(x, 300, 1070, 1, 0, 0, 0), mul: cu.green ? [.2, 1, .35] : [1, .15, .1] });
    const ch = G.ch;
    if (ch) for (const r of ch.rockets) { if (r.t < 0 || r.dead) continue; const p = Modes.rocketPos(r); GL.draw(Models.flame, A(), { m: M4.trs(p[0], p[1] - 10, p[2] + 30, 58 + Math.sin(t * 40) * 10, 0, 0, 0), mul: [1, .7, .4] }); }
    if (ch && ch.strike) for (const k of ch.strike.craft) if (k.k === 'jet') { const z = ch.cz + k.r, x = k.x + Modes.bendX(z); GL.draw(Models.flame, A(), { m: M4.trs(x, k.y + 20, z - 480, 70 + Math.sin(t * 50) * 12, 0, 0, 0), mul: [1, .6, .3] }); }
    const T = G.tor;
    if (T) for (const p of T.pts) if (!p.cut && p.hot > 0) GL.draw(Models.flame, A(), { m: M4.trs(p.x, p.y - 10, p.z - 6, 16 + Math.sin(t * 50) * 4, 0, 0, 0), mul: [.5, .75, 1] });
  }
  // the bus seen from the driver's seat: a frame held in front of the lens, drawn over the world
  function drawLens() {
    if (!G.st || G.st.theme !== 'chase' || !Models.busInt || (G.phase !== 'play' && G.phase !== 'intro' && G.phase !== 'areaclr')) return;
    GL.clearDepth(); GL.pass('opaque');
    const r = Cam.r, u = Cam.u, f = Cam.f, cp = Cam.p, C2W = new Float32Array([r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, f[0], f[1], f[2], 0, cp[0], cp[1], cp[2], 1]);
    GL.draw(Models.busInt, A(), { m: C2W });
    GL.draw(Models.busWheel, A(), { m: M4.mul(C2W, M4.trs(100, -64, 224, 1, -(G.ch ? G.ch.wheel : 0) * 2.2, -.5, 0)) });
  }
  // the world on the getaway road repeats: the copies to draw, and how far the road ahead curves
  function loops(maxD) { const L = CHASE_L, z = G.cam.z, out = []; for (let k = Math.floor((z - 1500) / L); k * L < z + maxD; k++) out.push(k * L); return out; }
  function bend() { return G.ch ? [G.ch.cz + 300, G.ch.k] : null; }

  // ---------- 2D ----------
  const isCut = () => ['insert', 'brief', 'board', 'beach'].includes(G.phase);
  function poly3(c, P, fill, stroke, lw, near) {
    const f = Cam.f, p = Cam.p, nr = near || 60, D = q => (q[0] - p[0]) * f[0] + (q[1] - p[1]) * f[1] + (q[2] - p[2]) * f[2] - nr, out = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = D(a), db = D(b); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]); } }
    if (out.length < 3) return;
    c.beginPath(); out.forEach((q, i) => { const s = Cam.project(q[0], q[1], q[2]); if (i) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.lineWidth = lw || 3; c.strokeStyle = stroke; c.stroke(); }
  }
  function letterbox(c) {
    const h = 74; c.fillStyle = '#000'; c.fillRect(0, 0, VW, h); c.fillRect(0, VH - h, VW, h);
    const cu = G.cut;
    if (cu && cu.cap && G.phase === 'insert') { atxt(c, cu.cap[0], 60, VH - 30, 34, '#fff6d8', { al: 'left', col2: C.gold, ow: 4, sh: 0 }); txt(c, cu.cap[1], 60, 50, '700 20px ' + UIF, C.hud); }
    if (G.say && !G.lead && G.phase !== 'brief') { const a = clamp(G.say.t / .2, 0, 1) * clamp((G.say.dur - G.say.t) / .3, 0, 1); c.save(); c.globalAlpha = a; txt(c, 'TASKFORCE LEAD', VW - 60, VH - 48, '700 15px ' + UIF, '#f0d12a', 'right'); atxt(c, G.say.text, VW - 60, VH - 18, 26, '#ffffff', { al: 'right', ow: 4, sh: 0 }); c.restore(); }
    if (G.phase !== 'beach') txt(c, 'START to skip', VW - 60, 46, '600 18px ' + UIF, 'rgba(236,230,216,.55)', 'right');
  }
  function artAir(c, x, y) {
    c.save(); c.translate(x, y); c.fillStyle = '#26303a'; c.strokeStyle = '#26303a';
    c.beginPath(); c.moveTo(-250, 8); c.quadraticCurveTo(-262, -26, -220, -32); c.lineTo(150, -32); c.lineTo(250, -110); c.lineTo(276, -110); c.lineTo(248, -22); c.lineTo(205, 18); c.quadraticCurveTo(0, 36, -250, 8); c.fill();
    c.fillRect(-90, -46, 200, 10); for (const ex of [-60, 30]) { c.fillRect(ex - 22, -44, 44, 16); c.save(); c.globalAlpha = .45; c.beginPath(); c.ellipse(ex - 24, -36, 5, 34, 0, 0, TAU); c.fill(); c.restore(); }
    c.fillRect(215, -60, 90, 7); c.fillStyle = '#3c4854'; for (let i = 0; i < 7; i++) c.fillRect(-200 + i * 26, -18, 12, 8);
    for (let i = 0; i < 3; i++) { const px = 150 + i * 80, py = 90 + i * 30; c.fillStyle = i === 1 ? '#3e4a2a' : '#4e5a34'; c.beginPath(); c.arc(px, py, 30, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(30,36,24,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px - 30, py); c.lineTo(px, py + 46); c.lineTo(px + 30, py); c.stroke(); c.fillStyle = '#26303a'; c.fillRect(px - 5, py + 44, 10, 20); }
    c.restore();
  }
  function artSea(c, x, y) {
    c.save(); c.translate(x, y);
    c.fillStyle = '#1f4a36'; c.beginPath(); c.moveTo(80, -40); for (let i = 0; i <= 12; i++) c.lineTo(80 + i * 26, -40 - 26 * Math.abs(Math.sin(i * 1.7))); c.lineTo(400, -40); c.closePath(); c.fill();
    for (const px of [160, 250, 330]) { c.strokeStyle = '#1a3a28'; c.lineWidth = 5; c.beginPath(); c.moveTo(px, -40); c.quadraticCurveTo(px + 8, -90, px + 4, -130); c.stroke(); for (let k = 0; k < 6; k++) { const a = -Math.PI * .1 - k / 5 * Math.PI * .8; c.lineWidth = 3; c.beginPath(); c.moveTo(px + 4, -130); c.quadraticCurveTo(px + 4 + Math.cos(a) * 24, -130 + Math.sin(a) * 24, px + 4 + Math.cos(a) * 40, -126 + Math.sin(a) * 30 + 14); c.stroke(); } }
    c.fillStyle = '#2a3036'; c.beginPath(); c.moveTo(-250, 20); c.lineTo(150, 20); c.quadraticCurveTo(210, 18, 230, -10); c.lineTo(-240, -10); c.closePath(); c.fill();
    c.fillStyle = '#3a4046'; c.beginPath(); c.ellipse(-10, -16, 236, 20, 0, 0, TAU); c.fill(); c.fillStyle = '#d8d8d0'; c.fillRect(-120, -78, 70, 60);
    for (let i = 0; i < 4; i++) { const px = -200 + i * 60 + (i > 1 ? 120 : 0); c.fillStyle = '#4a5434'; c.fillRect(px - 12, -62, 24, 40); c.beginPath(); c.arc(px, -70, 13, Math.PI, 0); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(200 + i * 14, 8 - i * 4 + Math.sin(G.time * 6 + i) * 3, 10 - i * .6, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(220,240,255,.5)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-500, 40 + i * 22); for (let k = 0; k <= 40; k++) c.lineTo(-500 + k * 25, 40 + i * 22 + Math.sin(k * .8 + G.time * 3 + i) * 5); c.lineTo(500, 200); c.lineTo(-500, 200); c.fill(); c.fillStyle = 'rgba(30,110,150,.4)'; }
    c.restore();
  }
  function drawVote(c) {
    const V = G.vote; if (!V) return;
    c.fillStyle = 'rgba(4,8,6,.5)'; c.fillRect(0, 0, VW, VH);
    atxt(c, 'CHOOSE YOUR INSERTION', VW / 2, 96, 60, '#fff6d8', { col2: C.gold });
    txt(c, 'Shoot a panel to vote. Shoot the other one to change your mind. Most votes wins.', VW / 2, 140, '600 24px ' + UIF, C.paper, 'center');
    for (let i = 0; i < 2; i++) {
      const v = Modes.VOTE[i], r = Modes.voteRect(i), win = V.done && V.win === v.k, lose = V.done && !win, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      c.save(); c.globalAlpha = lose ? .35 : 1;
      if (win) { const s = 1 + .025 * Math.sin(G.time * 8); c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy); }
      plate(c, r.x, r.y, r.w, r.h, 18); c.fillStyle = lin(c, 0, r.y, 0, r.y + r.h, i ? [0, '#2f6a8a', .55, '#5aa0c0', .56, '#1e5a78', 1, '#123a50'] : [0, '#2f6fb8', .7, '#9cc8ea', 1, '#3a5a34']); c.fill();
      c.save(); plate(c, r.x, r.y, r.w, r.h, 18); c.clip(); (i ? artSea : artAir)(c, cx, cy - 40); c.fillStyle = lin(c, 0, r.y + r.h - 150, 0, r.y + r.h, [0, 'rgba(4,8,10,0)', 1, 'rgba(4,8,10,.85)']); c.fillRect(r.x, r.y + r.h - 150, r.w, 150); c.restore();
      plate(c, r.x, r.y, r.w, r.h, 18); c.lineWidth = win ? 9 : 4; c.strokeStyle = win ? C.gold : V.flash[i] > 0 ? '#ffffff' : rgba(C.hud, .85); c.stroke();
      atxt(c, v.t, r.x + 44, r.y + r.h - 62, 70, '#fff6d8', { al: 'left', col2: C.gold });
      txt(c, v.s, r.x + 48, r.y + r.h - 24, '600 21px ' + UIF, C.paper);
      const ps = G.players.filter(p => V.votes[p.pid] === v.k).sort((a, b) => a.slot - b.slot);
      atxt(c, String(ps.length), r.x + r.w - 36, r.y + 86, 76, '#ffffff', { al: 'right', ow: 6 });
      txt(c, ps.length === 1 ? 'VOTE' : 'VOTES', r.x + r.w - 36, r.y + 112, '700 17px ' + UIF, C.paper, 'right');
      ps.forEach((p, j) => { const x = r.x + r.w - 58 - j * 52, y = r.y + r.h - 108; disc(c, x, y, 22, '#0a0f15'); disc(c, x, y, 19, PCOL[p.slot]); txt(c, String(p.slot + 1), x, y + 1, '700 22px ' + UIF, '#0a0f15', 'center', 'middle'); });
      c.restore();
    }
    if (!V.done) {
      const s = Math.max(0, Math.ceil(V.dur - V.t)), x = VW / 2, y = 400;
      disc(c, x, y, 74, 'rgba(4,8,10,.92)'); c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(x, y, 64, 0, TAU); c.stroke();
      c.strokeStyle = s <= 3 && Math.sin(G.time * 14) > 0 ? C.danger : C.gold; c.beginPath(); c.arc(x, y, 64, -Math.PI / 2, -Math.PI / 2 + TAU * clamp((V.dur - V.t) / 12, 0, 1)); c.stroke();
      txt(c, 'VOTE ENDS', x, y - 22, '700 15px ' + UIF, C.gold, 'center'); atxt(c, String(s), x, y + 34, 56, '#fff6d8', { ow: 5, sh: 0 });
    }
  }
  function drawBrief(c) {
    const cu = G.cut; if (!cu || cu.kind !== 'brief') return;
    letterbox(c);
    const k = clamp(G.phaseT / .5, 0, 1), x0 = VW - 720, y0 = 110, W = 660;
    c.save(); c.globalAlpha = k;
    glass(c, x0, y0, W, 560, C.gold, .82);
    txt(c, 'OPERATION', x0 + 34, y0 + 44, '700 18px ' + UIF, C.gold);
    atxt(c, 'BRING THEM HOME', x0 + 32, y0 + 100, 52, '#fff6d8', { al: 'left', col2: C.gold });
    const cards = [[0, '8 HOSTAGES', 'Held in a kampung. All eight come home.', C.ok], [3, "DON'T SHOOT", 'Civilians and animals. Never.', C.ok], [4, 'RULES OF ENGAGEMENT', 'Engage only if they attack first.', C.amber], [5, 'SHIELDS', '3 hits, then 10 seconds to recover.', C.hud]];
    cards.forEach(([li, t, s, col], i) => {
      const y = y0 + 132 + i * 100, on = cu.line === li || (li === 0 && cu.line === 1) || (li === 4 && cu.line === 2);
      plate(c, x0 + 28, y, W - 56, 84, 10); c.fillStyle = on ? rgba(col, .22) : 'rgba(255,255,255,.04)'; c.fill(); c.lineWidth = on ? 3 : 1.5; c.strokeStyle = rgba(col, on ? 1 : .5); c.stroke();
      atxt(c, t, x0 + 54, y + 40, 28, '#fff6d8', { al: 'left', col2: col, ow: 4 }); txt(c, s, x0 + 56, y + 70, '600 20px ' + UIF, C.paper);
    });
    c.restore();
    const line = Modes.BRIEF[Math.max(0, cu.line)], a = clamp((cu.t - Math.max(0, cu.line) * 2.3) / .25, 0, 1);
    c.save(); c.globalAlpha = a; txt(c, 'TASKFORCE LEAD', 60, VH - 50, '700 16px ' + UIF, '#f0d12a'); atxt(c, line, 60, VH - 16, 30, '#ffffff', { al: 'left', ow: 4, sh: 0 }); c.restore();
    atxt(c, 'MISSION STARTS IN ' + Math.max(1, Math.ceil(Modes.BRIEF.length * 2.3 + .6 - cu.t)), 60, 50, 24, C.gold, { al: 'left', ow: 4, sh: 0 });
  }
  // the eye meter over a watcher's head: empty while calm, filling as they notice the team, red with "!" when they have seen
  function eyeMeter(c, x, y, k, s, a) {
    const col = k >= 1 ? C.danger : k > .55 ? '#ff8a2a' : k > .02 ? C.gold : '#e8e2d0';
    c.save(); c.globalAlpha = a === undefined ? 1 : a; c.translate(x, y); c.scale(s, s);
    const eye = r => { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * .95, r, 0); c.quadraticCurveTo(0, r * .95, -r, 0); c.closePath(); };
    eye(38); c.fillStyle = 'rgba(5,8,12,.82)'; c.fill();
    if (k > 0) { c.save(); eye(29); c.clip(); c.fillStyle = col; c.fillRect(-32, 14 - 28 * clamp(k, 0, 1), 64, 30); c.restore(); }
    eye(29); c.lineWidth = 4; c.strokeStyle = col; c.stroke();
    disc(c, 0, 0, 8, k > .45 ? '#120806' : col); disc(c, 0, 0, 3.5, k > .45 ? col : '#120806');
    if (k >= 1 || k > .12) { c.font = '400 34px ' + DISF; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#070b10'; const m = k >= 1 ? '!' : '?'; c.strokeText(m, 0, -36); c.fillStyle = col; c.fillText(m, 0, -36); }
    c.restore();
  }
  // a watcher's light on the ground: soft bands fading outward, a scan line running out from them, a crisp rim
  function lightCone(c, e, col, a) {
    const N = 16, R = e.range, wedge = (r0, r1) => { const P = []; for (let i = 0; i <= N; i++) { const q = e.a - e.half + 2 * e.half * i / N; P.push([e.x + Math.sin(q) * r1, 3, e.z + Math.cos(q) * r1]); } for (let i = N; i >= 0; i--) { const q = e.a - e.half + 2 * e.half * i / N; P.push([e.x + Math.sin(q) * r0, 3, e.z + Math.cos(q) * r0]); } return P; };
    // drawn over the 3D picture on the overlay canvas, so plain see-through paint (additive paint would barely show here)
    // first the beam itself, from the torch or the lens down to the ground, so the light has height from eye level
    const near = G.sn && G.sn.sea ? 640 : 60;      // in the boat, keep the light off the boat itself
    const src = [e.x, e.k === 'cam' || e.k === 'boat' ? e.y : 150, e.z];
    if (e.k === 'boat' || e.k === 'cam') {
      // a searchlight: a solid shaft of light from the lamp, widening to where it meets the ground or the water
      const rr = R * Math.tan(e.half), dx = Math.sin(e.a), dz = Math.cos(e.a), cx = e.x + dx * R, cz = e.z + dz * R, cy = rr * .55;
      for (const [k, al] of [[1, .22], [.55, .3]]) { const S = [src]; for (let i = 0; i <= 20; i++) { const th = i / 20 * TAU; S.push([cx + dz * Math.cos(th) * rr * k, cy + Math.sin(th) * rr * k * .55, cz - dx * Math.cos(th) * rr * k]); } poly3(c, S, rgba(col, a * al * 1.6), null, null, near); }
    } else { const fan = [src]; for (let i = 0; i <= N; i++) { const q = e.a - e.half + 2 * e.half * i / N; fan.push([e.x + Math.sin(q) * R, 3, e.z + Math.cos(q) * R]); } poly3(c, fan, rgba(col, a * .32), null, null, near); }
    for (let b = 0; b < 4; b++) poly3(c, wedge(R * b / 4, R * (b + 1) / 4), rgba(col, a * (1.25 - b * .2)), null, null, near);
    const r = ((G.time * .6 + (e.x * .001)) % 1) * R; poly3(c, wedge(Math.max(30, r - 120), Math.max(60, r)), rgba(col, Math.min(.6, a * 2.2)), null, null, near);
    poly3(c, wedge(0, R), null, 'rgba(5,8,12,.45)', 6, near); poly3(c, wedge(0, R), null, rgba(col, .95), 3, near);
  }
  const lightCol = e => e.k === 'cam' ? '#bfe6ff' : e.k === 'boat' ? '#fff1d0' : '#ffe2a0';
  function hideHint() {
    const ps = G.players.filter(p => !p.gone && !p.cal), m = ps.some(p => p.src !== 'gun'), g = ps.some(p => p.src === 'gun');
    return m && g ? 'PHONE: aim off the screen or hold HIDE  ·  MOUSE: right-click or SPACE' : m ? 'MOUSE: right-click or SPACE' : 'Aim off the screen, or hold HIDE';
  }
  function drawSneak(c) {
    const sn = G.sn, train = G.phase === 'train';
    if (!sn || (!train && G.phase !== 'play' && G.phase !== 'areaclr' && G.phase !== 'move')) return;
    // after an alarm, the people who saw the team show a red eye for a moment
    if (sn.alarm) {
      for (const e of G.enemies) if (e.alertT > 0 && e.fr) { const q = Cam.project(e.fr.x, 235, e.fr.z); if (q[2] > 0) eyeMeter(c, q[0], q[1] - 30, 1, clamp(900 / q[2], .7, 1.2), clamp(e.alertT / .5, 0, 1)); }
      return;
    }
    const ps = G.players.filter(p => !p.gone && !p.cal && p.downT <= 0), exposed = ps.filter(p => !p.cover).length;
    for (const e of sn.eyes) {
      const seeing = e.in && exposed, col = seeing ? C.danger : e.sus > .05 ? '#ffa040' : lightCol(e);
      lightCone(c, e, col, seeing ? .3 + .08 * Math.sin(G.time * 18) : e.sus > .05 ? .26 : .2);
    }
    for (const e of sn.eyes) { const q = Cam.project(e.k === 'boat' ? e.x - 40 : e.x, e.k === 'cam' ? e.y + 70 : e.k === 'boat' ? 256 : 228, e.z); if (q[2] > 0) eyeMeter(c, q[0], q[1] - 40, e.sus, clamp(1150 / q[2], .95, 1.35)); }
    if (G.phase !== 'play' && !train) return;
    // the team's own state, at the bottom of the screen where the light reaches them
    const danger = sn.seen && exposed, soon = sn.soon && exposed && !danger;
    if (danger || soon || sn.inLight) {
      const col = danger ? '255,60,40' : soon ? '255,170,60' : '120,220,200', a = danger ? .5 + .15 * Math.sin(G.time * 16) : .32;
      c.fillStyle = lin(c, 0, VH - 330, 0, VH, [0, 'rgba(' + col + ',0)', 1, 'rgba(' + col + ',' + a + ')']); c.fillRect(0, VH - 330, VW, 330);
    }
    if (danger) { const a = .6 + .4 * Math.sin(G.time * 16); c.save(); c.globalAlpha = a; atxt(c, sn.sea ? 'GET DOWN!' : 'HIDE!', VW / 2, 360, 104, '#fff6d8', { col2: C.danger }); c.restore(); }
    drawRadar(c, sn, train, ps, exposed, danger);
    if (G.banner && !train) return;
    // one status line: what to do now
    const y = train ? 214 : 100, x = VW / 2;
    let label, tc;
    if (sn.sea) {
      if (danger) [label, tc] = ['SEEN!  GET DOWN', C.danger];
      else if (soon) [label, tc] = ['LIGHT COMING:  GET DOWN', C.amber];
      else if (sn.inLight && !exposed) [label, tc] = ['IN THE LIGHT:  STAY DOWN', C.signal];
      else if (sn.walk) [label, tc] = ['PADDLING IN', C.ok];
      else if (sn.waitOn.length) [label, tc] = [sn.waitOn.map(p => (p.slot + 1) + 'P').join(' ') + ' DOWN:  ALL PADDLE TO MOVE', C.hud];
      else [label, tc] = [ps.length ? 'DOWN:  LOWER YOUR SHIELD TO PADDLE' : 'WAITING', C.hud];
    } else if (danger) [label, tc] = ['SEEN!  RAISE YOUR BUSH', C.danger];
    else if (soon) [label, tc] = ['LIGHT COMING:  HIDE', C.amber];
    else if (sn.inLight && !exposed) [label, tc] = ['IN THE LIGHT:  STAY HIDDEN', C.signal];
    else if (train) [label, tc] = ['WATCH THE LIGHT', C.hud];
    else if (sn.walk) [label, tc] = ['MOVING', C.ok];
    else if (sn.waitOn.length) [label, tc] = [sn.waitOn.map(p => (p.slot + 1) + 'P').join(' ') + ' HIDING:  ALL LOWER TO MOVE', C.hud];
    else [label, tc] = [ps.length ? 'HIDDEN:  LOWER YOUR BUSH TO MOVE' : 'WAITING', C.hud];
    glass(c, x - 360, y, 720, 86, tc, .84);
    eyeMeter(c, x - 304, y + 43, danger ? 1 : soon ? .5 : 0, .8);
    atxt(c, label, x - 250, y + 46, 30, '#fff6d8', { al: 'left', col2: tc, ow: 4, sh: 0 });
    txt(c, (sn.sea ? 'Get down:  ' : 'Raise your bush:  ') + hideHint(), x - 248, y + 74, '600 17px ' + UIF, C.dim);
  }
  // a small overhead map: the team at the bottom, the way ahead going up, every light and its eye meter
  function drawRadar(c, sn, train, ps, exposed, danger) {
    const w = 330, h = 290, x0 = VW - w - 18, y0 = train ? 300 : 178, cx = G.cam.x, cz = G.cam.z, sc = .1, ox = x0 + w / 2, oy = y0 + h - 44;
    const P = (x, z) => [ox + (x - cx) * sc, oy - (z - cz) * sc];
    glass(c, x0, y0, w, h, C.hud, .82); txt(c, 'OVERHEAD', x0 + 26, y0 + 27, '700 15px ' + UIF, C.hud);
    c.save(); c.beginPath(); c.rect(x0 + 8, y0 + 36, w - 16, h - 44); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 1; for (let gz = Math.ceil((cz - 600) / 500) * 500; gz < cz + 2600; gz += 500) { const q = P(cx, gz); c.beginPath(); c.moveTo(x0, q[1]); c.lineTo(x0 + w, q[1]); c.stroke(); }
    if (!train && sn.end) {
      const a = P(cx, cz), b = P(cx, sn.end); c.setLineDash([8, 7]); c.lineWidth = 3; c.strokeStyle = 'rgba(95,224,138,.7)'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
      c.fillStyle = C.ok; c.fillRect(b[0] - 26, b[1] - 3, 52, 6); txt(c, sn.sea ? 'BEACH' : 'GOAL', b[0] + 32, b[1] + 6, '700 14px ' + UIF, C.ok);
    }
    for (const e of sn.eyes) {
      const seeing = e.in && exposed, col = seeing ? C.danger : e.sus > .05 ? '#ffa040' : lightCol(e), Q = [P(e.x, e.z)];
      for (let i = 0; i <= 12; i++) { const q = e.a - e.half + 2 * e.half * i / 12; Q.push(P(e.x + Math.sin(q) * e.range, e.z + Math.cos(q) * e.range)); }
      c.beginPath(); Q.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = rgba(col, seeing ? .45 : .3); c.fill(); c.lineWidth = 2; c.strokeStyle = col; c.stroke();
      const q = Q[0]; disc(c, q[0], q[1], 9, '#0a0f15'); disc(c, q[0], q[1], 6, col);
      if (e.sus > .02) { c.lineWidth = 4; c.strokeStyle = e.sus >= 1 ? C.danger : '#ffa040'; c.beginPath(); c.arc(q[0], q[1], 13, -Math.PI / 2, -Math.PI / 2 + TAU * e.sus); c.stroke(); }
    }
    const tc = danger ? C.danger : !exposed && ps.length ? C.signal : C.ok;
    c.fillStyle = tc; c.beginPath(); c.moveTo(ox, oy - 14); c.lineTo(ox + 11, oy + 10); c.lineTo(ox - 11, oy + 10); c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = '#0a0f15'; c.stroke();
    c.restore();
    txt(c, danger ? 'IN THEIR LIGHT' : !exposed && ps.length ? 'HIDDEN' : 'YOU', ox, y0 + h - 12, '700 15px ' + UIF, tc, 'center');
  }
  // the canopy: rings to steer through on the way down, the smoke on the landing zone, a steering bar with everyone's aim
  function drawChute(c) {
    const cu = G.cut; if (!cu || cu.play !== 'chute' || G.phase !== 'play') return;
    const lz = cu.lz, Y = -7996, circ = (cx, cy, cz, r, n, flat) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; P.push(flat ? [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r] : [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz]); } return P; };
    poly3(c, circ(lz.x, Y, lz.z, 560, 30, 1), 'rgba(120,150,70,.6)', null);
    poly3(c, circ(lz.x, Y, lz.z, 270, 26, 1), 'rgba(255,130,40,.38)', 'rgba(255,160,70,.95)', 5);
    for (let i = 0; i < 16; i++) {
      const k = (G.time * .16 + i / 16) % 1, q = Cam.project(lz.x + Math.sin(i * 1.7 + G.time * .3) * 70 + k * 420, Y + 40 + k * 2600, lz.z); if (q[2] <= 0) continue;
      const r = (70 + k * 300) * F3 / q[2]; c.fillStyle = 'rgba(255,' + ((140 + k * 70) | 0) + ',90,' + (.4 * (1 - k)) + ')'; c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill();
    }
    const lq = Cam.project(lz.x, Y + 200, lz.z); if (lq[2] > 0) { atxt(c, 'LZ', lq[0], lq[1] - 30, 34, '#fff6d8', { col2: C.amber, ow: 4, sh: 0 }); }
    const next = cu.gates.find(g => !g.st);
    const ahead = cu.gates.filter(g => !g.st).slice(0, 2);
    for (const g of cu.gates) {
      if (g.st ? g.t > .7 : !ahead.includes(g)) continue;
      const q = Cam.project(g.x, g.y, g.z); if (q[2] <= 30) continue;
      const lw = clamp(36 * F3 / q[2], 3, 22), col = g.st === 1 ? C.ok : g.st === -1 ? C.danger : g === next ? C.gold : '#e8e2d0', a = g.st ? 1 - g.t / .7 : g === next ? 1 : .5;
      c.save(); c.globalAlpha = a;
      if (g === next) poly3(c, circ(g.x, g.y, g.z, 230, 28), 'rgba(242,193,78,' + (.1 + .06 * Math.sin(G.time * 6)) + ')', null);
      poly3(c, circ(g.x, g.y, g.z, 230, 28), null, 'rgba(5,8,12,.6)', lw + 5); poly3(c, circ(g.x, g.y, g.z, 230, 28), null, col, lw);
      c.restore();
      if (g === next) { const t = Cam.project(g.x, g.y + 300, g.z); if (t[2] > 0) txt(c, 'RING ' + (cu.gates.indexOf(g) + 1), t[0], t[1], '700 ' + Math.round(clamp(22 * F3 / q[2] * 3, 16, 30)) + 'px ' + UIF, C.gold, 'center'); }
    }
    // where to go if the next ring (or the smoke) is off the screen
    const tgt = next ? Cam.project(next.x, next.y, next.z) : Cam.project(lz.x, Y, lz.z);
    if (tgt[2] > 0 && (tgt[0] < 60 || tgt[0] > VW - 60)) { const s = tgt[0] < 60 ? -1 : 1, x = s < 0 ? 70 : VW - 70; c.save(); c.translate(x, VH / 2); c.scale(s, 1); c.fillStyle = C.gold; c.beginPath(); c.moveTo(34, 0); c.lineTo(-10, -34); c.lineTo(-10, 34); c.closePath(); c.fill(); c.restore(); }
    // the steering bar: everyone's aim, and where the team is heading
    const bw = 660, bx = VW / 2 - bw / 2, by = VH - PANEL_H - 74;
    glass(c, bx - 26, by - 40, bw + 52, 86, C.gold, .82);
    txt(c, 'STEER: EVERYONE AIMS TOGETHER', bx, by - 14, '700 16px ' + UIF, C.gold);
    const alt = Math.max(0, Math.round((G.cam.y + 8000) / 6400 * 1200 / 10) * 10); txt(c, 'RINGS ' + cu.rings + '/' + cu.gates.length + '   ·   ALTITUDE ' + alt.toLocaleString('en-US') + ' FT', bx + bw, by - 14, '700 16px ' + UIF, C.paper, 'right');
    plate(c, bx, by, bw, 18, 6); c.fillStyle = 'rgba(255,255,255,.1)'; c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(VW / 2 - 1.5, by - 4, 3, 26);
    for (const p of G.players.filter(p => !p.gone && !p.cal)) { const x = bx + clamp(p.x, 0, 1) * bw; c.fillStyle = PCOL[p.slot]; c.fillRect(x - 3, by + 2, 6, 14); }
    const sx = bx + (cu.steer / 2.4 * 2 + 1) / 2 * bw; c.fillStyle = '#fff6d8'; c.beginPath(); c.moveTo(sx, by - 4); c.lineTo(sx + 12, by - 18); c.lineTo(sx - 12, by - 18); c.closePath(); c.fill();
  }
  // training: one card at the top with the drill, a tick per player where it helps, and a GOOD! between drills
  function drawTrain(c) {
    const T = G.tr; if (!T || G.phase !== 'train') return; const S = Modes.TRAIN[T.i]; if (!S) return;
    const x = VW / 2, w = 1040, y = 22, h = 168, n = Modes.TRAIN.length;
    glass(c, x - w / 2, y, w, h, C.gold, .86);
    txt(c, 'TRAINING', x - w / 2 + 40, y + 36, '700 18px ' + UIF, C.gold);
    for (let i = 0; i < n; i++) { plate(c, x + w / 2 - 60 - (n - i) * 50 + 50, y + 22, 42, 12, 4); c.fillStyle = i < T.i || (i === T.i && T.okT) ? C.ok : i === T.i ? C.gold : 'rgba(255,255,255,.15)'; c.fill(); }
    txt(c, (T.i + 1) + ' / ' + n, x + w / 2 - 70 - n * 50, y + 34, '700 18px ' + UIF, C.paper, 'right');
    atxt(c, S.t, x, y + 100, 54, '#fff6d8', { col2: C.gold });
    txt(c, S.s, x, y + 140, '600 25px ' + UIF, C.paper, 'center');
    if (S.k === 'shield') {
      txt(c, hideHint().replace('or hold HIDE', 'or hold SHIELD'), x, y + h + 34, '700 21px ' + UIF, C.hud, 'center');
      const ps = G.players.filter(p => !p.gone && !p.cal); ps.forEach((p, i) => { const bx = x + (i - (ps.length - 1) / 2) * 64, by = y + h + 76, ok = p.trCv >= .6; disc(c, bx, by, 24, '#0a0f15'); disc(c, bx, by, 21, ok ? C.ok : PCOL[p.slot]); txt(c, ok ? '✓' : String(p.slot + 1), bx, by + 1, '700 22px ' + UIF, '#0a0f15', 'center', 'middle'); });
    }
    if (S.k === 'friend') for (const e of G.enemies) {
      if (e.state === 'dead' || e.state === 'fold' || e.vis < .5) continue; const P = ePose(e), q = Cam.project(P.x, 250, P.z); if (q[2] <= 0) continue;
      if (e.K.civ) continue;     // villagers already carry a DON'T SHOOT tag
      const t = 'HOSTILE', col = C.danger;
      c.font = '700 20px ' + UIF; const tw = c.measureText(t).width + 28; plate(c, q[0] - tw / 2, q[1] - 40, tw, 32, 8); c.fillStyle = 'rgba(5,8,12,.85)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = col; c.stroke();
      txt(c, t, q[0], q[1] - 17, '700 20px ' + UIF, col, 'center');
    }
    if (T.okT) { const k = clamp(T.okT / .15, 0, 1); c.save(); c.globalAlpha = k; atxt(c, T.msg, x, 470, 100, '#fff6d8', { col2: T.msg === 'MOVING ON' || T.msg === 'KEEP PRACTISING' ? C.amber : C.ok }); c.restore(); }
    txt(c, 'START or ENTER: skip training', VW - 30, VH - PANEL_H - 44, '700 18px ' + UIF, C.dim, 'right');
  }
  function drawTorch(c) {
    const T = G.tor; if (!T || G.phase !== 'play') return;
    for (const p of T.pts) {
      if (p.cut) continue;
      const q = Cam.project(p.x, p.y, p.z); if (q[2] <= 0) continue;
      const R = 44, pulse = .55 + .45 * Math.sin(G.time * 6 + p.x * .1), col = p.lock ? C.amber : C.gold;
      c.lineWidth = 7; c.strokeStyle = 'rgba(5,8,12,.7)'; c.beginPath(); c.arc(q[0], q[1], R, 0, TAU); c.stroke();
      c.lineWidth = 4; c.strokeStyle = rgba(col, pulse); c.setLineDash([12, 8]); c.lineDashOffset = -G.time * 30; c.beginPath(); c.arc(q[0], q[1], R, 0, TAU); c.stroke(); c.setLineDash([]);
      if (p.heat > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, q[0], q[1], 2, 54, [0, 'rgba(255,200,120,' + (.8 * p.heat) + ')', 1, 'rgba(255,90,20,0)']); c.fillRect(q[0] - 54, q[1] - 54, 108, 108); c.restore(); c.lineWidth = 9; c.strokeStyle = '#ff7a2a'; c.beginPath(); c.arc(q[0], q[1], R + 12, -Math.PI / 2, -Math.PI / 2 + TAU * p.heat); c.stroke(); }
      txt(c, p.lock ? 'PADLOCK' : 'LINK', q[0], q[1] + R + 26, '700 16px ' + UIF, col, 'center');
    }
    const x = VW / 2; glass(c, x - 200, 102, 400, 70, C.amber, .82); txt(c, 'CHAINS AND LOCKS CUT', x, 128, '700 17px ' + UIF, C.amber, 'center'); atxt(c, T.cuts + ' / ' + T.pts.length, x, 166, 36, '#ffffff', { ow: 4, sh: 0 });
    for (const pl of G.players) {
      if (pl.gone || pl.cal || pl.downT > 0) continue;
      const px = pl.x * VW, py = pl.y * VH, col = PCOL[pl.slot];
      c.lineWidth = 4; c.strokeStyle = 'rgba(5,8,12,.8)'; c.beginPath(); c.arc(px, py, 18, 0, TAU); c.stroke(); c.lineWidth = 3; c.strokeStyle = col; c.beginPath(); c.arc(px, py, 18, 0, TAU); c.stroke();
      txt(c, String(pl.slot + 1), px + 22, py - 18, '700 16px ' + UIF, col);
      if (pl.th) {
        c.save(); c.globalCompositeOperation = 'lighter'; const L = 46 + Math.sin(G.time * 60) * 6;
        c.fillStyle = rad(c, px, py, 1, L, [0, 'rgba(230,245,255,.95)', .35, 'rgba(120,180,255,.75)', 1, 'rgba(40,90,255,0)']); c.beginPath(); c.arc(px, py, L, 0, TAU); c.fill();
        c.restore(); if (Math.random() < .5) sparks(px, py, 2, Math.random() < .5 ? '#ffd27a' : '#bfe8ff');
      }
    }
  }
  function drawChase(c) {
    const ch = G.ch; if (!ch) return;
    for (const k of ch.cracks) {
      const al = clamp((24 - k.t) / 3, 0, 1) * .9, R = 46 * k.s; c.save(); c.translate(k.x, k.y); c.globalAlpha = al; c.strokeStyle = 'rgba(235,248,255,.8)'; c.lineWidth = 1.6; c.beginPath();
      for (let i = 0; i < k.n; i++) { const a = k.a + i / k.n * TAU + Math.sin(i * 7.3 + k.a) * .3, r = R * (.55 + .45 * Math.abs(Math.sin(i * 3.1 + k.a * 2))); c.moveTo(0, 0); c.lineTo(Math.cos(a + .2) * r * .5, Math.sin(a + .2) * r * .5); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.stroke(); c.beginPath(); c.arc(0, 0, R * .4, k.a, k.a + 4.2); c.stroke(); disc(c, 0, 0, 4 * k.s, 'rgba(20,24,28,.9)'); c.restore();
    }
    for (const r of ch.rockets) {
      if (r.t < 0 || r.dead) continue; const p = Modes.rocketPos(r), q = Cam.project(p[0], p[1], p[2]); if (q[2] <= 0) continue;
      const R = 30 + Math.sin(G.time * 20 + r.x0) * 5; c.lineWidth = 6; c.strokeStyle = 'rgba(5,8,12,.7)'; c.beginPath(); c.arc(q[0], q[1], R, 0, TAU); c.stroke(); c.lineWidth = 4; c.strokeStyle = C.danger; c.beginPath(); c.arc(q[0], q[1], R, 0, TAU); c.stroke();
      txt(c, 'RPG', q[0], q[1] - R - 8, '700 16px ' + UIF, '#ff8a7a', 'center');
    }
    for (const car of ch.cars) {
      if (car.boss || car.state === 'dead' || car.state === 'leave' || car.hp === car.max) continue; const [x, z] = Modes.carPos(car), q = Cam.project(x, 260, z); if (q[2] <= 0) continue;
      const w = 90 * Math.min(1.6, F3 / q[2] * 2); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(q[0] - w / 2, q[1], w, 9); c.fillStyle = car.hp / car.max > .4 ? C.amber : C.danger; c.fillRect(q[0] - w / 2, q[1], w * car.hp / car.max, 9);
    }
    // a tag over anything on the road ahead, so everyone (and the driver) sees it coming
    for (const o of ch.obs) {
      if (o.done) continue; const rel = o.at - ch.s, [ox, oz] = Modes.obsPos(o), q = Cam.project(ox, o.k === 'tree' ? 200 : 260, oz); if (q[2] <= 0) continue;
      const pulse = .6 + .4 * Math.sin(G.time * 12), t = Modes.OBS[o.k].name; c.font = '700 22px ' + UIF; const tw = c.measureText(t).width + 64;
      c.save(); c.globalAlpha = clamp((5000 - rel) / 600, 0, 1);
      plate(c, q[0] - tw / 2, q[1] - 74, tw, 40, 10); c.fillStyle = 'rgba(40,6,4,.88)'; c.fill(); c.lineWidth = 3; c.strokeStyle = rgba(C.danger, pulse); c.stroke();
      disc(c, q[0] - tw / 2 + 24, q[1] - 54, 13, C.danger); txt(c, '!', q[0] - tw / 2 + 24, q[1] - 53, '700 20px ' + UIF, '#fff', 'center', 'middle'); txt(c, t, q[0] + 14, q[1] - 46, '700 22px ' + UIF, '#ffd0c8', 'center');
      c.restore();
    }
    if (G.phase !== 'play') return;
    // the steering gauge: the road, where the bus is on it, the wheel, and the part of the road that is blocked
    const BO = Modes.BUS_OFF, BM = Modes.BUS_MAX, d = G.driver, x = VW / 2, y = VH - 150, W = 520, gx = v => x + v / BM * (W / 2), bx = gx(ch.x), off = Math.abs(ch.x) > BO, warn = off && Math.sin(G.time * 14) > 0;
    plate(c, x - W / 2 - 20, y - 26, W + 40, 52, 12); c.fillStyle = 'rgba(4,8,10,.75)'; c.fill(); c.lineWidth = 2; c.strokeStyle = warn ? C.danger : rgba(C.hud, .7); c.stroke();
    c.fillStyle = 'rgba(180,120,70,.55)'; c.fillRect(gx(-CH_ROAD), y - 14, gx(CH_ROAD) - gx(-CH_ROAD), 28);
    c.fillStyle = 'rgba(80,120,60,.5)'; c.fillRect(x - W / 2, y - 14, gx(-CH_ROAD) - (x - W / 2), 28); c.fillRect(gx(CH_ROAD), y - 14, x + W / 2 - gx(CH_ROAD), 28);
    const no = Modes.nextObs();
    if (no) {
      const k = clamp((4200 - (no.at - ch.s)) / 3000, 0, 1), a0 = gx(clamp(no.x0, -BM, BM)), a1 = gx(clamp(no.x1, -BM, BM)), hitting = ch.x + 125 > no.x0 && ch.x - 125 < no.x1;
      c.fillStyle = 'rgba(255,60,40,' + (.35 + .45 * k) + ')'; c.fillRect(a0, y - 18, a1 - a0, 36);
      if (hitting) { const go = Modes.safeX() < ch.x ? 'STEER LEFT!' : 'STEER RIGHT!', f = Math.sin(G.time * 16) > -.3; if (f) atxt(c, d ? go : 'HOLD ON!', x, y - 70, 40, '#fff6d8', { col2: C.danger, ow: 5 }); }
    }
    c.fillStyle = '#f2b81c'; c.fillRect(bx - 12, y - 18, 24, 36); c.fillStyle = '#0a0f15'; c.fillRect(bx - 8, y - 14, 16, 8);
    const nx = x + ch.wheel * W / 2; c.strokeStyle = d ? PCOL[d.slot] : C.paper; c.lineWidth = 4; c.beginPath(); c.moveTo(nx, y - 30); c.lineTo(nx - 9, y - 42); c.lineTo(nx + 9, y - 42); c.closePath(); c.stroke();
    txt(c, d ? (d.slot + 1) + 'P ' + d.name + ' DRIVING' + (d.cover ? ' · HANDS OFF' : '') : 'AUTO-DRIVE', x, y - 38, '700 17px ' + UIF, d ? PCOL[d.slot] : C.paper, 'center');
    if (off && !(no && ch.x + 125 > no.x0 && ch.x - 125 < no.x1)) atxt(c, 'KEEP IT ON THE ROAD!', x, y - 66, 34, '#fff6d8', { col2: C.danger, ow: 4 });
  }
  function drawHostages(c) {
    if (!['play', 'areaclr', 'move'].includes(G.phase) || G.stage < 2 || (G.stage === 2 && G.area < 3)) return;
    const x0 = 30, y0 = 152; txt(c, 'HOSTAGES', x0, y0 + 18, '700 16px ' + UIF, C.hud);
    for (let i = 0; i < 8; i++) {
      const x = x0 + 104 + i * 24, ok = i < G.rescued, col = ok ? C.ok : 'rgba(255,75,58,.55)';
      disc(c, x, y0 + 5, 5.5, col); c.fillStyle = col; c.fillRect(x - 6, y0 + 12, 12, 12);
      if (!ok) { c.strokeStyle = C.danger; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 8, y0 - 2); c.lineTo(x + 8, y0 + 24); c.stroke(); }
    }
  }
  function drawBT(c) {
    const b = G.bt; if (!b) return;
    const k = clamp((1 - G.ts) / (1 - (b.k || .2)), 0, 1);
    c.fillStyle = 'rgba(40,110,170,' + (.16 * k) + ')'; c.fillRect(0, 0, VW, VH);
    c.fillStyle = rad(c, VW / 2, VH / 2, VH * .4, VW * .7, [0, 'rgba(20,60,110,0)', 1, 'rgba(20,60,110,' + (.5 * k) + ')']); c.fillRect(0, 0, VW, VH);
    c.save(); c.globalAlpha = k; atxt(c, 'BULLET TIME', VW / 2, 222, 44, '#e8f8ff', { col2: C.hud, ow: 5 });
    plate(c, VW / 2 - 220, 234, 440, 12, 4); c.fillStyle = 'rgba(255,255,255,.15)'; c.fill(); plate(c, VW / 2 - 220, 234, 440 * clamp(1 - b.t / b.dur, 0, 1), 12, 4); c.fillStyle = C.hud; c.fill(); c.restore();
  }
  function draw2D(c) {
    if (G.phase === 'vote') drawVote(c);
    const P = G.cut && G.cut.patrol;     // the patrol boat's lamp, so the boat can be found in the dark
    if (P && P.alive && (G.cut.play || G.phase === 'insert')) { const q = Cam.project(P.x + Math.sin(P.yaw) * 120, 130, P.z + Math.cos(P.yaw) * 120); if (q[2] > 0) { const r = clamp(90 * F3 / q[2], 18, 70); c.fillStyle = rad(c, q[0], q[1], 1, r, [0, 'rgba(255,250,230,.95)', .25, 'rgba(255,240,200,.5)', 1, 'rgba(255,230,180,0)']); c.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r); } }
    if (G.cut && G.cut.play === 'drift' && G.cut.duck > .05) { const k = G.cut.duck; c.fillStyle = rad(c, VW / 2, VH * .55, VH * .3, VW * .62, [0, 'rgba(2,6,14,0)', 1, 'rgba(2,6,14,' + (.6 * k) + ')']); c.fillRect(0, 0, VW, VH); }      // down in the boat
    drawTrain(c); drawChute(c); drawSneak(c); drawTorch(c); drawChase(c); drawHostages(c); drawBT(c);
    if (isCut() && G.phase !== 'brief') letterbox(c);
    const cu = G.cut;
    if (cu && G.phase === 'insert' && cu.kind === 'sea' && cu.spd > .05) { c.fillStyle = 'rgba(255,255,255,' + (.5 * cu.spd) + ')'; for (let i = 0; i < 30; i++) { const s = (i * 97 + G.time * 900) % 500; disc(c, (i % 2 ? VW - 60 - s * .9 : 60 + s * .9), VH - 74 - s * .5 + Math.sin(i + G.time * 9) * 20, 6 + (i % 4) * 3, 'rgba(240,250,255,' + (.6 * cu.spd * (1 - s / 500)) + ')'); } }
    if (cu && G.phase === 'insert' && cu.kind === 'air' && cu.t > 7.6 && cu.t < 9.2) { c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = (i * 331) % VW, y = (i * 173 + G.time * 2600) % VH; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 90); c.stroke(); } }
  }
  Object.assign(Modes, { draw3D, drawGlass, drawGlow, drawLens, draw2D, drawBrief, loops, bend });
})();
