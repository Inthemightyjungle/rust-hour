// ---------- rendering: the world in WebGL, then effects and HUD on a 2D layer above it ----------
let VIG = null;
const PICKC = [null, [1, .7, .28], [.71, .95, .24]], PC3 = PCOL.map(h => col3(h).slice(0, 3));
function drawHuman(look, P, arm, swing, o) {
  const R = RIGS[look]; if (!R) return;
  const M = M4.trs(P.x, P.y, P.z, P.sc || 1, P.tilt || 0, P.rx || 0, P.yaw || 0), A = Tex.atlas, op = { m: M, fog: o.fog, tint: o.tint };
  GL.draw(R.body, A, op);
  if (R.legs && !o.noLegs) { const k = R.k; GL.draw(R.legL, A, { m: M4.mul(M, M4.trs(-9.5 * k, 92, 0, 1, 0, swing || 0, 0)), fog: o.fog, tint: o.tint }); GL.draw(R.legR, A, { m: M4.mul(M, M4.trs(9.5 * k, 92, 0, 1, 0, -(swing || 0), 0)), fog: o.fog, tint: o.tint }); }
  if (!o.noArms) GL.draw(R.arms, A, { m: M4.mul(M, M4.trs(0, R.sy, 0, 1, 0, arm || 0, 0)), fog: o.fog, tint: o.tint });
  return M;
}
function curLight() {
  if (G.lightOv) return G.lightOv;
  const W = G.world; let A = G.st && G.st.areas[G.area];
  if (G.phase === 'move' && G.moveCut && G.phaseT / 2.8 >= .5) A = G.st.areas[G.area + 1];
  return A && A.light ? LIGHT[A.light] : W.L;
}
function draw3D(w, h) {
  const W = G.world, g = W.gl, L = curLight(), t = G.time, fog = L.fogK, A = Tex.atlas;
  let jx = 0, jy = 0; if (G.shake > 0 && !G.reduce) { jx = (Math.random() - .5) * G.shake * .022; jy = (Math.random() - .5) * G.shake * .022; }
  const pitch = G.cam.pitch + jy;
  Cam.set({ x: G.cam.x, y: G.cam.y, z: G.cam.z, yaw: G.cam.yaw + jx + (G.reduce ? 0 : Math.sin(t * .35) * .004), pitch });
  GL.begin(w, h, L, Cam.vp, Cam.p);
  const inside = L === LIGHT.hut;
  if (!inside) {      // painted sky and far silhouettes, lined up with the 3D horizon
    GL.pass('flat'); GL.setVP(IDENT);
    const top = VH / 2 + F3 * Math.tan(pitch) - HZ;
    for (const b of g.back) {
      if (b.pf && G.noFar) continue;
      const scroll = b.pf ? clamp(450 + G.cam.x / 2700 * 1750 * b.pf + G.cam.yaw * F3, 0, b.w - VW) : 0;
      GL.draw(Models.quad, b.tex, { m: new Float32Array([b.w / (VW / 2), 0, 0, 0, 0, 2, 0, 0, 0, 0, 1, 0, -scroll / (VW / 2) - 1, 1 - (top + VH) / (VH / 2), 0, 1]), mul: G.skyMul || undefined });
    }
    GL.setVP(Cam.vp);
  }
  GL.pass('opaque');
  const maxD = Math.min(3.6 / fog, 30000); G.drawn = 0;
  const offs = W.loop ? Modes.loops(maxD) : [0], bend = W.loop ? Modes.bend() : null;      // the getaway road repeats and curves
  if (bend) GL.bend(bend[0], bend[1]);
  for (const oz of offs) {
    const mm = oz ? M4.trs(0, 0, oz, 1, 0, 0, 0) : null;
    for (const m of visibleChunks(g.op, maxD, oz)) { GL.draw(m, A, { fog, m: mm }); G.drawn += m.n; }
    for (const m of visibleChunks(g.fl, maxD, oz)) { GL.draw(m, A, { fog, cut: .5, m: mm }); G.drawn += m.n; }
  }
  if (bend) GL.bend(0, 0);
  // people, animals and machines
  for (const e of G.enemies) {
    const tint = e.flash > 0 ? [1, 1, 1, e.flash * .8] : null;
    if (e.drone) { const q = dronePos(e); GL.draw(e.white ? Models.drone2 : Models.drone, A, { m: M4.trs(q[0], q[1], q[2], 1.6, Math.sin(e.t * 3) * .1, .1, 0), fog, tint }); continue; }
    if (e.cam) { GL.draw(Models.cctv, A, { m: M4.trs(e.x, e.y, e.z, 1.3, e.on ? 0 : .5, e.on ? -.25 : -.6, e.on ? Math.sin(e.t * .6) * .6 : .3), fog, tint }); continue; }
    if (e.vis <= .01) continue;
    const P = ePose(e);
    if (e.K.paper) { GL.draw(Models.target, A, { m: M4.trs(P.x, 0, P.z, 1, 0, (1 - easeOut(clamp(e.vis, 0, 1))) * Math.PI / 2, 0), fog, tint }); continue; }
    let look = e.K.look; if (e.kind === 'z' && e.state !== 'doze') look = 'g';
    if (e.state === 'down') { const k = clamp(e.t / .55, 0, 1); P.rx = k * 1.35; P.y -= k * 30; }
    if (e.state === 'doze') P.tilt = Math.sin(t * 1.3 + e.ph) * .03;
    const aim = e.state === 'lock' ? .08 : e.state === 'up' ? -.45 : -1.0; e.arm += (aim - e.arm) * .2;
    drawHuman(look, Object.assign(P, { y: P.y + (e.state === 'doze' || P.run ? 0 : Math.sin((t + e.ph) * 2.2) * 1.2) }), e.K.civ ? 0 : e.arm, P.run ? Math.sin((t + e.ph) * 14) * .6 : 0, { fog, tint });
  }
  for (const f of G.friends) {
    const tint = f.flinch > 0 ? [1, .4, .3, f.flinch * .5] : null;
    if (f.type === 'chicken') { const pk = f.v ? 0 : Math.max(0, Math.sin(f.t * 5 + f.hx)) * .7; GL.draw(Models.chick[f.model], A, { m: M4.trs(f.x, 0, f.z, 1.1, -pk, 0, -f.dir), fog }); continue; }
    if (f.type === 'monkey') { GL.draw(Models.monkey, A, { m: M4.trs(f.x, f.y, f.z, 1.2, Math.sin(f.t * 1.4) * .06, 0, Math.sin(f.t * .5) * .4), fog }); continue; }
    if (f.type === 'hostage') { drawHuman(f.look, { x: f.x + (f.flinch ? Math.sin(t * 50) * 3 : 0), y: 0, z: f.z, sc: 1, tilt: Math.sin(t * .8 + f.t) * .02 }, 0, 0, { fog, tint, noLegs: 1 }); continue; }
    if (!f.walk) continue;
    const dir = f.x1 > f.x0 ? 1 : -1, sw = Math.sin(f.t * (f.run || f.scared ? 14 : 7)) * .5;
    if (f.type === 'buffalo') {
      const M = M4.trs(f.x, Math.abs(Math.sin(f.t * 3.5)) * 3, f.z, 1, 0, 0, dir > 0 ? 0 : Math.PI); GL.draw(Models.buffalo, A, { m: M, fog });
      for (const [lx, lz, s] of [[60, 22, 1], [60, -22, -1], [-60, 22, -1], [-60, -22, 1]]) GL.draw(Models.bleg, A, { m: M4.mul(M, M4.trs(lx, 82, lz, 1, sw * .5 * s, 0, 0)), fog });
      continue;
    }
    const look = f.look || (f.type === 'patrol' ? 'n' : f.type);
    drawHuman(look, { x: f.x, y: Math.abs(Math.sin(f.t * (f.run ? 14 : 7))) * 2, z: f.z, sc: 1, yaw: dir > 0 ? -Math.PI / 2 : Math.PI / 2 }, f.type === 'patrol' ? -.9 : 0, sw, { fog });
  }
  if (G.lead) {
    const L2 = G.lead, P = { x: L2.x, y: -64, z: L2.z, sc: 1, tilt: 0 }, M = drawHuman('lead', P, 0, 0, { fog, noLegs: 1, noArms: 1 });
    GL.draw(RIGS.lead_rifle.arms, A, { m: M4.mul(M, M4.trs(0, 141, 0, 1, 0, 0, 0)), fog });
    const arm = L2.mode === 'fist' ? RIGS.lead_fist.arms : RIGS.lead_point.arms, ax = L2.mode === 'fist' ? 0 : L2.ax, ay = L2.mode === 'fist' ? 0 : L2.ay;
    GL.draw(arm, A, { m: M4.mul(M, M4.mul(M4.trs(21, 141, 0, 1, 0, ax, ay), M4.trs(-21, 0, 0, 1, 0, 0, 0))), fog });
  }
  if (G.boss) {
    const b = G.boss, P = bossPose(b), tint = b.flash > 0 ? [1, 1, 1, b.flash * .6] : null;
    if (b.state === 'die' || b.state === 'sniped') { const k = clamp(b.t / .7, 0, 1); P.rx = k * 1.4; P.y -= k * 40; }
    if (b.state === 'run') P.yaw = (b.run.x1 > b.run.x0 ? -1 : 1) * 1.1;
    drawHuman(b.look, P, b.arm, b.state === 'run' ? Math.sin(G.time * 15) * .6 : 0, { fog, tint, noLegs: b.state !== 'run' && b.vis < .99 });
  }
  if (G.bus) GL.draw(Models.bus, A, { m: M4.trs(G.bus.x, G.bus.y || 0, G.bus.z, 1, 0, 0, G.bus.yaw || 0), fog });
  Modes.draw3D(fog, t);
  for (const k of G.picks) { if (k.life - k.t < 2.5 && Math.sin(k.t * 16) > 0) continue; GL.draw(Models.crate, A, { m: M4.trs(k.x, k.y + (k.vy ? 0 : Math.sin(k.t * 3) * 9), k.z, 1.1, 0, 0, t * 1.6), fog, mul: PICKC[k.w] }); }
  for (const n of G.nades) GL.draw(n.kind === 'molotov' ? Models.molotov : Models.nade, A, { m: M4.trs(n.x, n.y, n.z, 1.6, n.spin, n.spin * .7, 0), fog });
  for (const d of G.debris) GL.draw(Models.cube, A, { m: M4.trs(d.x, d.y, d.z, d.size, d.rot, d.rot * .7, 0), fog, mul: d.col });
  GL.pass('glass');
  for (const e of G.enemies) if (e.drone) { const q = dronePos(e); GL.draw(Models.rotor, A, { m: M4.trs(q[0], q[1], q[2], 1.6, Math.sin(e.t * 3) * .1, .1, t * 30), alpha: .5 }); }
  Modes.drawGlass(t);
  GL.pass('decal'); if (bend) GL.bend(bend[0], bend[1]); for (const oz of offs) GL.draw(g.dc, A, { fog, m: oz ? M4.trs(0, 0, oz, 1, 0, 0, 0) : null });
  GL.pass('glow'); for (const oz of offs) GL.draw(g.gw, A, { m: oz ? M4.trs(0, 0, oz, 1, 0, 0, 0) : null }); if (bend) GL.bend(0, 0);
  Modes.drawGlow(t);
  for (const e of G.enemies) if (e.cam && e.on && Math.sin(t * 6 + e.n) > 0) GL.draw(Models.led, A, { m: M4.trs(e.x, e.y, e.z, 1.3, 0, -.25, Math.sin(e.t * .6) * .6), mul: [1, .2, .1] });
  for (const n of G.nades) if (n.kind === 'molotov') GL.draw(Models.flame, A, { m: M4.trs(n.x, n.y + 30, n.z, 26 + Math.sin(t * 30) * 5, 0, 0, 0), mul: [1, .8, .6] });
  for (const f of G.fires) for (let i = 0; i < 5; i++) { const s = (1 - f.t / 3.5) * (70 + 40 * Math.sin(t * 13 + i * 2)); if (s > 0) GL.draw(Models.flame, A, { m: M4.trs(f.x - 120 + i * 60, 0, f.z + (i % 2) * 30, s, 0, 0, 0), mul: [1, .75, .5] }); }
  GL.pass('opaque');
  Modes.drawLens();
  // raised shields: held right in front of the lens, so the depth buffer starts again and nothing in the scene cuts into them
  const held = G.players.filter(p => p.shield > .01);
  if (held.length) {
    GL.clearDepth();
    const r = Cam.r, u = Cam.u, f = Cam.f, cp = Cam.p, C2W = new Float32Array([r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, f[0], f[1], f[2], 0, cp[0], cp[1], cp[2], 1]);
    const bush = G.sn && !G.sn.alarm;      // sneaking: the shield is a grass bush
    for (const pl of held) {
      if (bush && G.sn.sea) continue;       // in the boat, getting down is the camera dropping below the side, no shield
      const M = M4.mul(C2W, shieldPose(pl).m), k = pl.shKick;
      if (bush) { GL.pass('opaque'); GL.draw(Models.bush, A, { m: M, cut: .5 }); continue; }
      GL.pass('opaque'); GL.draw(Models.shFrame, A, { m: M, tint: k > 0 ? [1, 1, 1, k * .3] : null }); GL.draw(Models.shStripe, A, { m: M, mul: PC3[pl.slot] });
      GL.pass('glass'); GL.draw(Models.shGlass, A, { m: M, alpha: .36 + k * .32, tint: k > 0 ? [1, 1, 1, k * .6] : null });
      GL.pass('glow'); GL.draw(Models.shGlint, A, { m: M });
    }
    GL.pass('opaque');
  }
}
function drawShieldMarks(c) {
  for (const pl of G.players) {
    if (pl.shield < .5 || !pl.dents.length) continue;
    const P = shieldPose(pl), u = P.pw / 380;
    for (const d of pl.dents) {
      const [x, y] = shieldPt(P, d.x, d.y), al = clamp((5 - d.t) / 1.5, 0, 1) * clamp((pl.shield - .5) * 4, 0, 1), R = 40 * u * d.s * (1 + .25 * Math.min(1, d.t * 8)), plate = d.y < .44;
      c.save(); c.translate(x, y); c.globalAlpha = al;
      if (plate) { disc(c, 0, 0, 9 * u * d.s, 'rgba(8,10,14,.9)'); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 11 * u * d.s, 3.5, 5.5); c.stroke(); }
      else {
        c.strokeStyle = 'rgba(235,248,255,.85)'; c.lineWidth = 1.6; c.lineJoin = 'bevel'; c.beginPath();
        for (let i = 0; i < d.n; i++) { const a = d.a + i / d.n * TAU + Math.sin(i * 7.3 + d.a) * .3, k = .6 + .4 * Math.abs(Math.sin(i * 3.1 + d.a * 2)); c.moveTo(0, 0); c.lineTo(Math.cos(a + .18) * R * k * .5, Math.sin(a + .18) * R * k * .5); c.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k); }
        c.stroke(); c.globalAlpha = al * .5; c.beginPath(); c.arc(0, 0, R * .42, d.a, d.a + 4.4); c.stroke(); c.globalAlpha = al;
        disc(c, 0, 0, 4.5 * u * d.s, 'rgba(255,255,255,.95)');
        if (d.t < .12) disc(c, 0, 0, (20 + d.t * 200) * u * d.s, 'rgba(255,250,230,' + (.7 * (1 - d.t / .12)) + ')');
      }
      c.restore();
    }
  }
}
function drawCrosshair(c, pl) {
  const x = pl.x * VW, y = pl.y * VH, col = PCOL[pl.slot], r = 24 + pl.kick * 12;
  c.save(); c.translate(x, y); c.lineCap = 'butt';
  if (pl.cover) {
    c.globalAlpha = .7; c.beginPath(); c.moveTo(-15, -17); c.lineTo(15, -17); c.lineTo(15, 2); c.quadraticCurveTo(13, 15, 0, 21); c.quadraticCurveTo(-13, 15, -15, 2); c.closePath();
    c.fillStyle = 'rgba(10,15,21,.75)'; c.fill(); c.lineWidth = 3; c.strokeStyle = col; c.stroke();
  } else {
    if (pl.warn > 0) { c.strokeStyle = C.danger; c.lineWidth = 5; c.globalAlpha = .5 + .5 * Math.sin(G.time * 30); c.beginPath(); c.arc(0, 0, r + 14, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    for (const [w, st] of [[7, 'rgba(5,8,12,.8)'], [3.5, col]]) {
      c.lineWidth = w; c.strokeStyle = st; c.beginPath();
      if (pl.slot % 3 === 1) { c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); }
      else if (pl.slot % 3 === 2) c.rect(-r * .82, -r * .82, r * 1.64, r * 1.64);
      else c.arc(0, 0, r, 0, TAU);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(dx * (r - 9), dy * (r - 9)); c.lineTo(dx * (r + 9), dy * (r + 9)); }
      c.stroke();
    }
    disc(c, 0, 0, 3.5, col);
    if (pl.weapon === 2) { c.setLineDash([10, 9]); c.lineWidth = 3; c.strokeStyle = rgba(col, .75); c.beginPath(); c.arc(0, 0, WEAPONS[2].spread, 0, TAU); c.stroke(); c.setLineDash([]); }
  }
  const lab = (pl.slot + 1) + (pl.weapon ? ' ' + WEAPONS[pl.weapon].tag : ''), lw = pl.weapon ? 52 : 24;
  c.globalAlpha = 1; rr(c, r * .8, -r - 16, lw, 20, 4); c.fillStyle = col; c.fill();
  txt(c, lab, r * .8 + lw / 2, -r - 5, '700 17px ' + UIF, '#10151b', 'center', 'middle');
  c.restore();
}

// ---------- the LED-screen HUD ----------
// Arcade lettering: slanted, thick dark outline, optional two-tone fill. o: { al, bl, col2, flat, ow, oc, sh }
function atxt(c, s, x, y, px, col, o) {
  o = o || {}; c.save(); c.translate(x, y); if (!o.flat) c.transform(1, 0, -.2, 1, 0, 0);
  c.font = '400 ' + px + 'px ' + DISF; c.textAlign = o.al || 'center'; c.textBaseline = o.bl || 'alphabetic'; c.lineJoin = 'round';
  const ow = o.ow === undefined ? Math.max(3, px * .15) : o.ow;
  if (ow) { if (o.sh !== 0) { c.strokeStyle = 'rgba(3,5,8,.8)'; c.lineWidth = ow; c.strokeText(s, px * .05, px * .08); } c.strokeStyle = o.oc || '#070b10'; c.lineWidth = ow; c.strokeText(s, 0, 0); }
  c.fillStyle = o.col2 ? lin(c, 0, -px * .76, 0, px * .04, [0, col, .46, col, .54, o.col2, 1, o.col2]) : col; c.fillText(s, 0, 0);
  c.restore();
}
function plate(c, x, y, w, h, sk) { c.beginPath(); c.moveTo(x + sk, y); c.lineTo(x + w, y); c.lineTo(x + w - sk, y + h); c.lineTo(x, y + h); c.closePath(); }
function hudPlate(c, x, y, w, h, sk, col, hot) {
  plate(c, x - 4, y - 4, w + 8, h + 8, sk + 1.6); c.fillStyle = 'rgba(4,6,9,.92)'; c.fill();
  plate(c, x, y, w, h, sk); c.fillStyle = col; c.fill();
  const b = 4; plate(c, x + b + sk * b / h, y + b, w - 2 * b - 2 * sk * b / h, h - 2 * b, sk * (h - 2 * b) / h); c.fillStyle = lin(c, 0, y, 0, y + h, [0, hot ? '#6a1710' : '#1f3034', .5, hot ? '#2a0b08' : '#0f1a1c', 1, '#060b0c']); c.fill();
}
// a tech panel like the brief's overlays: dark glass, thin keyline, corner ticks
function glass(c, x, y, w, h, col, a) {
  c.save(); plate(c, x, y, w, h, 12); c.fillStyle = 'rgba(4,10,12,' + (a || .74) + ')'; c.fill(); c.lineWidth = 2; c.strokeStyle = rgba(col, .75); c.stroke();
  c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 12, y); c.lineTo(x + 46, y); c.moveTo(x + w - 46, y + h); c.lineTo(x + w - 12, y + h); c.stroke(); c.restore();
}
function bulletPip(c, x, y, w, h, on) {
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + h * .42); c.quadraticCurveTo(x, y, x + w / 2, y); c.quadraticCurveTo(x + w, y, x + w, y + h * .42); c.lineTo(x + w, y + h); c.closePath();
  if (!on) { c.fillStyle = 'rgba(147,161,173,.2)'; c.fill(); return; }
  c.fillStyle = lin(c, x, 0, x + w, 0, [0, '#ffe9a8', .45, '#ffb347', 1, '#a85f10']); c.fill(); c.fillStyle = '#6e4310'; c.fillRect(x, y + h - 4, w, 4);
}
function lifePip(c, x, y, s, on, col) {
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y); c.lineTo(x + s, y + s * .55); c.quadraticCurveTo(x + s * .92, y + s * 1.02, x + s / 2, y + s * 1.25); c.quadraticCurveTo(x + s * .08, y + s * 1.02, x, y + s * .55); c.closePath();
  if (on) { c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 2, y + 2, s - 4, 2); } else { c.lineWidth = 2; c.strokeStyle = 'rgba(147,161,173,.4)'; c.stroke(); }
}
const fmtN = n => Math.round(n).toLocaleString('en-US'), fmtT = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function drawPanel(c, pl) {
  const r = panelRect(pl.pi), col = PCOL[pl.slot], blink = Math.sin(G.time * 22) > 0, lobby = G.phase === 'lobby', w = r.w, h = r.h, sk = 17;
  const danger = pl.warn > 0 && !pl.cover && pl.downT <= 0 && !pl.cal;
  c.save(); c.translate(r.x + (pl.hurtT > 0 && !G.reduce ? Math.sin(G.time * 70) * 8 * pl.hurtT : 0), r.y); c.globalAlpha = pl.gone ? .4 : 1;
  hudPlate(c, 0, 0, w, h, sk, danger && blink ? C.danger : col, danger && blink);
  plate(c, 0, 0, 66, h, sk); c.fillStyle = danger && blink ? C.danger : col; c.fill();
  atxt(c, (pl.slot + 1) + 'P', 35, h / 2 + 8, 34, '#0a0f15', { ow: 0 });
  if (!lobby) for (let i = 0; i < 3; i++) { const sx = 13 + i * 15, on = pl.shCool <= 0 && i < 3 - pl.shHits; c.beginPath(); c.moveTo(sx, 56); c.lineTo(sx + 11, 56); c.lineTo(sx + 11, 63); c.quadraticCurveTo(sx + 10, 69, sx + 5.5, 71); c.quadraticCurveTo(sx + 1, 69, sx, 63); c.closePath(); if (on) { c.fillStyle = '#0a0f15'; c.fill(); } else { c.lineWidth = 1.5; c.strokeStyle = 'rgba(10,15,21,.55)'; c.stroke(); } }
  for (let i = 0; i < 3; i++) lifePip(c, 76 + i * 19, 12, 14, i < pl.lives, col);
  if (lobby) atxt(c, pl.gone ? 'AWAY' : 'READY', w - 22, 33, 25, pl.gone ? C.dim : C.signal, { al: 'right', ow: 4, sh: 0 });
  else { const s = String(Math.min(99999, pl.score | 0)).padStart(5, '0'), z = s.search(/[1-9]/), lead = z < 0 ? 4 : z; for (let i = 0; i < 5; i++) atxt(c, s[i], w - 30 - (4 - i) * 18, 34, 28, i < lead ? 'rgba(236,230,216,.22)' : C.paper, { ow: i < lead ? 0 : 4, sh: 0 }); }
  const ax = 70, ay = 44;
  if (pl.weapon) { plate(c, ax, ay, 54, 24, 5); c.fillStyle = C.amber; c.fill(); atxt(c, WEAPONS[pl.weapon].tag, ax + 27, ay + 20, 20, '#0a0f15', { ow: 0 }); atxt(c, String(pl.wLeft), ax + 66, ay + 22, 26, C.amber, { al: 'left', ow: 4, sh: 0 }); }
  else if (pl.ammo === 0 && !pl.cover && !lobby && blink) atxt(c, 'RELOAD!', ax + 78, ay + 23, 25, C.danger, { ow: 4, sh: 0 });
  else for (let i = 0; i < 9; i++) bulletPip(c, ax + i * 17, ay, 12, 24, i < pl.ammo);
  c.font = '700 17px ' + UIF; const nw = Math.min(c.measureText(pl.name).width + 26, w * .52);
  plate(c, sk + 4, -27, nw, 23, 6); c.fillStyle = 'rgba(7,11,16,.92)'; c.fill();
  c.save(); c.beginPath(); c.rect(sk + 8, -28, nw - 16, 26); c.clip(); txt(c, pl.name, sk + 17, -9, '700 17px ' + UIF, col); c.restore();
  const sneak = G.sn && !G.sn.alarm && G.phase === 'play', driving = G.ch && pl === G.driver;
  const tag = pl.gone ? 'LINK LOST' : pl.downT > 0 ? 'DOWN  ' + Math.ceil(pl.downT) : pl.cal ? 'LINING UP' : driving && !pl.cover ? 'DRIVING' : pl.cover ? (sneak ? 'HIDING' : 'SHIELD UP') : sneak ? 'WALKING' : pl.shCool > 0 && !lobby ? 'SHIELD ' + Math.ceil(pl.shCool) + 's' : danger ? 'DANGER!' : G.tor && pl.th ? 'TORCH ON' : pl.combo >= 5 && !lobby ? pl.combo + ' HITS' : '';
  if (tag) { const tc = pl.downT > 0 || danger || tag.startsWith('SHIELD ') && pl.shCool > 0 ? C.danger : pl.cover ? C.signal : sneak || driving ? C.ok : C.amber; c.font = '700 17px ' + UIF; const tw = c.measureText(tag).width + 26; plate(c, w - tw - 2, -27, tw, 23, 6); c.fillStyle = tc; c.fill(); txt(c, tag, w - tw / 2 - 2, -15, '700 17px ' + UIF, '#0a0f15', 'center', 'middle'); }
  c.restore();
}
function drawJoinPlate(c) {
  const n = G.players.length; if (n >= 6) return; let s = 0; while (G.players.some(p => p.slot === s)) s++;
  const r = panelRect(n), col = PCOL[s], on = G.reduce || Math.sin(G.time * 5) > -.3;
  c.save(); c.translate(r.x, r.y);
  plate(c, 0, 0, r.w, r.h, 17); c.fillStyle = 'rgba(7,11,16,.6)'; c.fill(); c.lineWidth = 3; c.setLineDash([12, 8]); c.strokeStyle = rgba(col, .8); c.stroke(); c.setLineDash([]);
  c.globalAlpha = on ? 1 : .3;
  atxt(c, (s + 1) + 'P', 36, r.h / 2 + 13, 34, col, { ow: 5, sh: 0 });
  atxt(c, 'JOIN IN!', 72, 36, 26, C.paper, { al: 'left', ow: 5, sh: 0 });
  txt(c, G.code ? 'ROOM CODE  ' + G.code : 'scan the code', 66, 62, '700 18px ' + UIF, C.amber);
  c.restore();
}
function objLines() {
  const o = G.obj; if (!o) return [];
  return o.list.map(([k, t]) => {
    let st = 0, extra = '';
    if (k === 'clear') { st = o.clear ? 1 : 0; if (o.kills) extra = ' ' + o.kills[0] + '/' + o.kills[1]; }
    else if (k === 'drone') { st = o.drone[0] >= o.drone[1] ? 1 : 0; extra = ' ' + o.drone[0] + '/' + o.drone[1]; }
    else if (k === 'cctv') { st = o.cctv[0] >= o.cctv[1] ? 1 : 0; extra = ' ' + o.cctv[0] + '/' + o.cctv[1]; }
    else if (k === 'hvt') st = o.hvt[1] && o.hvt[0] >= o.hvt[1] ? 1 : 0;
    else if (k === 'hold') st = o.hold;
    else if (k === 'doze') st = o.doze;
    else if (k === 'bus') { st = o.clear ? (o.bus ? -1 : 1) : (o.bus ? -1 : 0); extra = o.bus ? ' (hits: ' + o.bus + ')' : ''; }
    else if (k === 'nades') { st = o.nades[1] && o.nades[0] >= o.nades[1] ? 1 : 0; extra = o.nades[1] ? ' ' + o.nades[0] + '/' + o.nades[1] : ''; }
    else if (k === 'hostages' || k === 'protect') { st = G.rescued < (o.r0 === undefined ? 8 : o.r0) ? -1 : o.clear ? 1 : 0; extra = ' ' + G.rescued + '/8'; }
    else if (k === 'sneak' || k === 'eyes') st = o.sneak || 0;
    else if (k === 'rings') { st = o.rings && o.rings[0] >= o.rings[1] ? 1 : 0; extra = o.rings ? ' ' + o.rings[0] + '/' + o.rings[1] : ''; }
    else if (k === 'lz') st = o.lz || 0;
    else if (k === 'cut') { st = o.cut && o.cut[0] >= o.cut[1] ? 1 : 0; extra = o.cut ? ' ' + o.cut[0] + '/' + o.cut[1] : ''; }
    else if (k === 'escape') { st = o.clear ? 1 : 0; extra = o.esc ? '  · wave ' + Math.max(1, Math.min(o.esc[0] + 1, o.esc[1])) + ' of ' + o.esc[1] : ''; }
    else if (k === 'cars') { st = G.ch && G.ch.stage !== 'cars' ? 1 : 0; extra = G.ch ? ' · ' + G.ch.killed + ' down' : ''; }
    else if (k === 'rockets') { st = o.rk && o.rk[1] ? (G.rescued < (o.r0 || 8) ? -1 : o.boss ? 1 : 0) : 0; extra = o.rk && o.rk[1] ? ' ' + o.rk[0] + '/' + o.rk[1] : ''; }
    else if (k === 'boss') st = o.boss ? 1 : 0;
    else if (k === 'support') { st = o.clear ? 1 : 0; }
    return [t + extra, st];
  });
}
function drawHUD(c) {
  const lobby = G.phase === 'lobby', inMission = ['intro', 'play', 'areaclr', 'move', 'ending'].includes(G.phase), x = VW / 2;
  if (inMission && G.phase !== 'intro') {
    // TEAM SCORE, top left
    glass(c, 18, 14, 430, 96, C.hud);
    c.save(); c.translate(52, 62); c.fillStyle = C.hud; c.beginPath(); c.moveTo(-16, -22); c.lineTo(16, -22); c.lineTo(16, 2); c.quadraticCurveTo(14, 16, 0, 24); c.quadraticCurveTo(-14, 16, -16, 2); c.closePath(); c.fill(); c.fillStyle = '#071012'; c.beginPath(); c.moveTo(-8, -10); c.lineTo(0, 10); c.lineTo(8, -10); c.lineTo(3, -10); c.lineTo(0, -2); c.lineTo(-3, -10); c.closePath(); c.fill(); c.restore();
    txt(c, 'TEAM SCORE', 86, 44, '700 17px ' + UIF, C.hud);
    atxt(c, fmtN(teamScore()), 86, 92, 44, '#ffffff', { al: 'left', ow: 5, sh: 0 }); c.font = '400 44px ' + DISF; const sw = c.measureText(fmtN(teamScore())).width;
    txt(c, '/ 10,000', 86 + sw + 18, 90, '700 24px ' + UIF, C.dim);
    const A = areaNow(); txt(c, (G.st.label || 'LEVEL ' + G.stage) + ' · ' + G.st.name + (A && A.name && A.name !== G.st.name ? '  —  ' + A.name : ''), 30, 136, '700 18px ' + UIF, C.paper);
    // MISSION TIME, top centre
    glass(c, x - 170, 14, 340, 76, C.hud);
    txt(c, 'MISSION TIME', x, 38, '700 16px ' + UIF, C.hud, 'center');
    const mt = fmtT(G.mission); atxt(c, mt, x + 20, 80, 40, '#ffffff', { al: 'right', ow: 5, sh: 0 }); txt(c, '/ 10:00', x + 30, 78, '700 22px ' + UIF, C.dim);
    // BOSS: name, bar, timer
    if (G.boss || G.bossBar) {
      const b = G.boss || G.bossBar, bw = 680, bx = x - bw / 2 - 130, by = 118, n = 24, kk = clamp(b.hp / b.max, 0, 1), hot = b.state === 'aim' && Math.sin(G.time * 20) > 0;
      c.font = '400 26px ' + DISF; const tw = c.measureText(b.name).width + 90;
      atxt(c, '//  ' + b.name + '  //', bx + bw / 2, by + 2, 26, '#ffffff', { ow: 4, sh: 0, col2: '#ffd0c8' });
      plate(c, bx - 10, by + 12, bw + 20, 34, 9); c.fillStyle = 'rgba(4,6,9,.86)'; c.fill(); c.lineWidth = 2; c.strokeStyle = rgba(C.danger, .8); c.stroke();
      for (let i = 0; i < n; i++) { plate(c, bx + i * bw / n + 2, by + 18, bw / n - 5, 22, 6); c.fillStyle = i / n < kk ? (hot ? '#fff6d8' : lin(c, bx, 0, bx + bw, 0, [0, '#c4261b', 1, C.danger])) : 'rgba(147,161,173,.16)'; c.fill(); }
      for (const f of [1 / 3, 2 / 3]) { c.fillStyle = '#fff'; c.fillRect(bx + bw * f - 1.5, by + 14, 3, 30); }
      const tx = bx + bw + 30; if (b.timer !== undefined) { plate(c, tx, by + 6, 236, 44, 10); c.fillStyle = b.timer < 10 && Math.sin(G.time * 12) > 0 ? '#ff6a5a' : C.danger; c.fill();
      txt(c, 'BOSS TIMER', tx + 20, by + 34, '700 15px ' + UIF, '#ffffff'); atxt(c, fmtT(b.timer), tx + 218, by + 41, 30, '#ffffff', { al: 'right', ow: 4, sh: 0 }); }
    }
    // MISSION OBJECTIVE, top right
    const lines = objLines();
    if (lines.length) {
      const ow = 470, ox = VW - ow - 18, oh = 46 + lines.length * 30, oy = 50;
      glass(c, ox, oy, ow, oh, C.gold, .7); txt(c, 'MISSION OBJECTIVE', ox + 30, oy + 28, '700 17px ' + UIF, C.gold);
      lines.forEach(([t, st], i) => {
        const y = oy + 58 + i * 30, bx = ox + 30; c.lineWidth = 2.5; c.strokeStyle = st === 1 ? C.ok : st === -1 ? C.danger : C.paper; c.strokeRect(bx, y - 16, 18, 18);
        if (st === 1) { c.beginPath(); c.moveTo(bx + 3, y - 7); c.lineTo(bx + 8, y - 2); c.lineTo(bx + 16, y - 14); c.stroke(); }
        if (st === -1) { c.beginPath(); c.moveTo(bx + 3, y - 13); c.lineTo(bx + 15, y - 1); c.moveTo(bx + 15, y - 13); c.lineTo(bx + 3, y - 1); c.stroke(); }
        txt(c, t, bx + 30, y, '600 19px ' + UIF, st === 1 ? C.ok : st === -1 ? '#ff8a7a' : C.paper);
      });
    }
    // HOLD FIRE / STAY QUIET, high on the screen
    if (G.hold && !G.hold.alert) {
      const h = G.hold, w = 520, y0 = 112, s = Math.max(0, Math.ceil(h.t)), pulse = .6 + .4 * Math.sin(G.time * 8);
      plate(c, x - w / 2, y0, w, 74, 16); c.fillStyle = 'rgba(70,8,6,.86)'; c.fill(); c.lineWidth = 3; c.strokeStyle = rgba(C.danger, pulse); c.stroke();
      c.save(); c.translate(x - w / 2 + 58, y0 + 37); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-14, -4, 22, 7); c.fillRect(-4, -4, 5, 14); c.beginPath(); c.moveTo(-16, 16); c.lineTo(16, -16); c.stroke(); c.restore();
      atxt(c, h.text, x + 6, y0 + 52, 40, '#ffffff', { ow: 5, sh: 0 });
      c.save(); c.translate(x + w / 2 - 52, y0 + 37); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + TAU * h.t / h.dur); c.stroke();
      txt(c, String(s).padStart(2, '0'), 0, 2, '700 22px ' + UIF, '#fff', 'center', 'middle'); txt(c, 'SEC', 0, 17, '700 9px ' + UIF, '#fff', 'center', 'middle'); c.restore();
    }
  } else if (lobby) {
    atxt(c, 'WARM-UP RANGE', VW - 34, 104, 44, '#fff6d8', { al: 'right', col2: C.gold });
    txt(c, 'Nothing here counts. Try your aim, grab a weapon crate, then press START.', VW - 34, 138, '600 22px ' + UIF, C.paper, 'right');
  }
  const showPanels = lobby || inMission || G.phase === 'vote' || G.phase === 'train';
  if (showPanels) { for (const pl of G.players) drawPanel(c, pl); drawJoinPlate(c); }
  if (G.phase === 'brief') drawBrief(c);
  if (G.phase === 'intro') {
    const k = clamp(G.phaseT / .25, 0, 1) * clamp((3.2 - G.phaseT) / .25, 0, 1), sl = G.reduce ? 0 : (1 - easeOut(clamp(G.phaseT / .35, 0, 1))) * 500;
    c.save(); c.globalAlpha = k;
    c.save(); c.transform(1, 0, -.2, 1, 0, 0); c.fillStyle = 'rgba(5,10,8,.86)'; c.fillRect(-200, 290, VW + 600, 270); stripes(c, -200, 290, VW + 600, 10, '#3d5a35', '#0e1610', 18); stripes(c, -200, 550, VW + 600, 10, '#3d5a35', '#0e1610', 18); c.restore();
    atxt(c, G.st.label || 'LEVEL ' + G.stage, VW / 2 - sl, 362, 40, '#fff6d8', { col2: C.gold });
    atxt(c, G.st.name, VW / 2 + sl, 480, 118, '#fff6d8', { col2: C.gold });
    txt(c, G.st.blurb, VW / 2, 530, '600 26px ' + UIF, C.paper, 'center'); c.restore();
  }
  if (G.banner && G.phase !== 'intro') {
    const b = G.banner, inn = easeOut(clamp(b.t / .18, 0, 1)), out = clamp((b.dur - b.t) / .2, 0, 1), big = b.text.length <= 10 ? 120 : b.text.length <= 18 ? 86 : 64;
    c.save(); c.globalAlpha = Math.min(inn, out);
    c.translate(VW / 2, b.top ? 262 : 330); const sc = lerp(1.6, 1, inn); c.scale(sc, sc);
    c.font = '400 ' + big + 'px ' + DISF; let w = c.measureText(b.text).width; if (b.sub) { c.font = '600 26px ' + UIF; w = Math.max(w, c.measureText(b.sub).width); } w += 200;
    const hh = big + (b.sub ? 92 : 50), top = -big * .9 - 18;
    c.save(); c.transform(1, 0, -.2, 1, 0, 0);
    c.fillStyle = 'rgba(5,8,10,.84)'; c.fillRect(-w / 2, top, w, hh); c.fillStyle = b.col; c.fillRect(-w / 2, top, w, 8); c.fillRect(-w / 2, top + hh - 8, w, 8);
    for (let i = 0; i < 3; i++) { c.globalAlpha *= .75; c.fillRect(-w / 2 - 34 - i * 30, top, 18, hh); c.fillRect(w / 2 + 16 + i * 30, top, 18, hh); }
    c.restore(); c.globalAlpha = Math.min(inn, out);
    atxt(c, b.text, 0, 0, big, '#fff6d8', { col2: b.col });
    if (b.sub) txt(c, b.sub, 0, 44, '600 26px ' + UIF, C.paper, 'center');
    c.restore();
  }
  if (G.phase === 'lvlclr') drawLevelClear(c);
  if (G.phase === 'debrief') drawDebrief(c);
  if (G.paused) { c.fillStyle = 'rgba(5,8,12,.6)'; c.fillRect(0, 0, VW, VH); atxt(c, 'PAUSED', VW / 2, VH / 2 + 30, 120, '#fff6d8', { col2: C.gold }); txt(c, 'Press P to carry on', VW / 2, VH / 2 + 86, '600 26px ' + UIF, C.dim, 'center'); }
}
// little figures for the briefing card
function figure(c, x, y, s, body, band, extra) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = body;
  disc(c, 0, -62, 13, body); c.beginPath(); c.moveTo(-22, -44); c.lineTo(22, -44); c.lineTo(18, 6); c.lineTo(-18, 6); c.closePath(); c.fill(); c.fillRect(-16, 6, 12, 40); c.fillRect(4, 6, 12, 40);
  if (band) { c.fillStyle = band; c.fillRect(-28, -36, 9, 12); }
  if (extra) extra(c); c.restore();
}
function drawBrief(c) { Modes.drawBrief(c); }
function drawLevelClear(c) {
  const R = G.results; if (!R) return;
  const w = 1000, h = 330, x0 = (VW - w) / 2, y0 = 220, k = clamp(G.phaseT / .3, 0, 1);
  c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(4,8,6,.55)'; c.fillRect(0, 0, VW, VH);
  glass(c, x0, y0, w, h, C.ok, .88);
  atxt(c, R.title, VW / 2, y0 + 88, 64, '#fff6d8', { col2: C.ok }); txt(c, R.sub, VW / 2, y0 + 128, '700 24px ' + UIF, C.paper, 'center');
  txt(c, 'TEAM SCORE', VW / 2, y0 + 176, '700 18px ' + UIF, C.hud, 'center'); atxt(c, fmtN(teamScore()) + '  / 10,000', VW / 2, y0 + 230, 46, '#ffffff', { ow: 5, sh: 0 });
  if (Math.sin(G.time * 5) > -.4 || G.reduce) atxt(c, 'NEXT: ' + R.next + '   ·   START to go on', VW / 2, y0 + h - 30, 26, '#fff6d8', { col2: C.gold, ow: 4 });
  c.restore();
}
function emblem(c, x, y, s, g) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + sd * (.5 + i * .3), r = 92; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r * .95 - 6); c.rotate(a + sd * Math.PI / 2); c.fillStyle = C.gold; c.beginPath(); c.ellipse(0, 0, 8, 18, 0, 0, TAU); c.fill(); c.restore(); }
  c.beginPath(); c.moveTo(-62, -72); c.lineTo(62, -72); c.lineTo(62, 4); c.quadraticCurveTo(58, 56, 0, 84); c.quadraticCurveTo(-58, 56, -62, 4); c.closePath();
  c.fillStyle = lin(c, 0, -72, 0, 84, [0, '#ffe08a', 1, '#b8861e']); c.fill(); c.lineWidth = 6; c.strokeStyle = '#5a3e0a'; c.stroke();
  c.beginPath(); c.moveTo(-48, -60); c.lineTo(48, -60); c.lineTo(48, 2); c.quadraticCurveTo(45, 44, 0, 68); c.quadraticCurveTo(-45, 44, -48, 2); c.closePath(); c.fillStyle = '#2c3a20'; c.fill();
  atxt(c, g, 0, 36, 96, '#ffe08a', { ow: 6, sh: 0, col2: '#d8a030', flat: 1 }); c.restore();
}
function drawDebrief(c) {
  const R = G.results; if (!R) return;
  const k = clamp(G.phaseT / .5, 0, 1); c.save(); c.globalAlpha = k;
  c.fillStyle = lin(c, 0, 0, 0, VH, [0, '#1d2e1a', 1, '#0d160c']); c.fillRect(0, 0, VW, VH);
  c.fillStyle = 'rgba(255,255,255,.025)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i * 377) % VW, (i * 211) % VH, 80 + (i % 5) * 40, 0, TAU); c.fill(); }
  // left: box scores
  const rows = G.players.slice().sort((a, b) => a.slot - b.slot), lx = 60, ly = 110;
  atxt(c, 'BOX SCORES', lx + 10, ly, 40, '#fff6d8', { al: 'left', col2: C.gold });
  rows.forEach((pl, i) => {
    const y = ly + 40 + i * 62, mvp = pl.pid === R.mvp;
    plate(c, lx, y, 520, 52, 10); c.fillStyle = mvp ? C.gold : 'rgba(255,255,255,.06)'; c.fill();
    plate(c, lx, y, 60, 52, 10); c.fillStyle = PCOL[pl.slot]; c.fill(); atxt(c, String(pl.slot + 1), lx + 32, y + 40, 32, '#0a0f15', { ow: 0 });
    txt(c, 'BOX ' + (pl.slot + 1) + '  ' + pl.name, lx + 80, y + 35, '700 24px ' + UIF, mvp ? '#1a1406' : C.paper);
    atxt(c, fmtN(pl.score), lx + (mvp ? 400 : 490), y + 39, 30, mvp ? '#1a1406' : '#ffffff', { al: 'right', ow: mvp ? 0 : 4, sh: 0 });
    if (mvp) { plate(c, lx + 420, y + 10, 84, 32, 8); c.fillStyle = '#1a1406'; c.fill(); atxt(c, 'MVP', lx + 462, y + 35, 22, C.gold, { ow: 0 }); }
  });
  // centre: the result
  const cx = VW / 2 + 20;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { c.fillStyle = C.gold; plate(c, cx + s * (300 + i * 34) - (s < 0 ? 24 : 0), 68, 24, 30, 8); c.fill(); }
  atxt(c, 'MISSION SUCCESS', cx, 100, 62, '#fff6d8', { col2: C.gold });
  atxt(c, R.pct.toFixed(1) + '%', cx - 110, 300, 150, '#ffe08a', { ow: 8, col2: '#d8a030' });
  txt(c, '—  ' + fmtN(R.score) + ' / 10,000  —', cx - 110, 360, '700 30px ' + UIF, C.paper, 'center');
  emblem(c, cx + 250, 236, 1.15, R.grade);
  plate(c, cx - 400, 400, 800, 56, 12); c.fillStyle = 'rgba(0,0,0,.4)'; c.fill(); c.lineWidth = 2; c.strokeStyle = C.gold; c.stroke();
  atxt(c, R.hostages + ' OF 8 HOSTAGES HOME' + (R.route ? '  ·  INSERTED ' + (R.route === 'sea' ? 'BY SEA' : 'BY AIR') : ''), cx, 440, 28, '#fff6d8', { ow: 4, sh: 0 });
  // right: stats
  const stats = [['HIGH-VALUE TARGETS', R.hvt[0] + ' / ' + R.hvt[1]], ['ACCURACY', Math.round(R.acc * 100) + '%'], ["TODAY'S RANK", '#' + R.rank], ["TODAY'S BEST", R.best.toFixed(1) + '%']];
  stats.forEach(([t, v], i) => { const y = 150 + i * 120, x0 = VW - 520; plate(c, x0, y, 470, 96, 16); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill(); c.lineWidth = 2; c.strokeStyle = rgba(C.gold, .8); c.stroke(); txt(c, t, x0 + 34, y + 58, '700 24px ' + UIF, '#fff6d8'); atxt(c, v, x0 + 440, y + 66, 46, '#ffe08a', { al: 'right', ow: 5, sh: 0 }); });
  if (G.phaseT > 2 && (Math.sin(G.time * 5) > -.4 || G.reduce)) atxt(c, 'START FOR A NEW MISSION', cx, VH - 60, 32, '#fff6d8', { col2: C.gold, ow: 4 });
  c.restore();
}
// things pinned to the 3D world, then the lens, then the HUD
function render(c, w, h) {
  c.clearRect(0, 0, VW, VH);
  if (G.world && G.world.gl) draw3D(w, h);
  else { c.fillStyle = '#0a0f15'; c.fillRect(0, 0, VW, VH); txt(c, 'This browser could not start 3D graphics (WebGL).', VW / 2, VH / 2, '700 30px ' + UIF, C.paper, 'center', 'middle'); }
  if (G.phase === 'debrief') { drawHUD(c); return; }
  const A = G.st && G.st.areas[G.area], play = G.phase === 'play';
  // safe path and alert zones
  if (A && A.path.length && (play || G.phase === 'intro')) {
    const pts = A.path.map(([x, z]) => Cam.project(x, 2, z)).filter(p => p[2] > 0);
    c.save(); c.setLineDash([3, 16]); c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = rgba(C.ok, .85); c.shadowColor = C.ok; c.shadowBlur = 14; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.restore();
    const m = pts[Math.min(2, pts.length - 1)]; if (m) { plate(c, m[0] - 80, m[1] - 50, 160, 32, 8); c.fillStyle = 'rgba(6,20,10,.82)'; c.fill(); c.lineWidth = 2; c.strokeStyle = C.ok; c.stroke(); txt(c, '✓ SAFE PATH', m[0], m[1] - 33, '700 17px ' + UIF, C.ok, 'center', 'middle'); }
  }
  for (const e of G.enemies) {
    if (e.kind !== 'n' || e.fr || e.state === 'down' || e.vis < .3) continue;
    const P = ePose(e), ring = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, q = Cam.project(P.x + Math.cos(a) * 170, P.y > 50 ? P.y : 3, P.z - 60 + Math.sin(a) * 120); if (q[2] > 0) ring.push(q); }
    if (ring.length > 20) { c.beginPath(); ring.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = 'rgba(255,40,20,.18)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,75,58,.8)'; c.stroke(); const lo = ring[7]; txt(c, '⚠ ALERT ZONE', lo[0], lo[1] + 22, '700 16px ' + UIF, '#ff8a7a', 'center'); }
    // torch beam
    const m = muzzle(e), q = Cam.project(m[0], m[1], m[2]); if (q[2] <= 0) continue;
    const sw = Math.sin(G.time * .9 + e.ph) * .9, L = 520 * F3 / q[2] * 1.8, a = Math.PI / 2 + sw;
    c.save(); c.globalCompositeOperation = 'lighter'; const g2 = c.createRadialGradient(q[0], q[1], 4, q[0], q[1], L); g2.addColorStop(0, 'rgba(255,240,190,.5)'); g2.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g2;
    c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0] + Math.cos(a - .28) * L, q[1] + Math.sin(a - .28) * L); c.lineTo(q[0] + Math.cos(a + .28) * L, q[1] + Math.sin(a + .28) * L); c.closePath(); c.fill(); c.restore();
  }
  for (const d of G.decals) { const [x, y, zc] = Cam.project(d[0], d[1], d[2]); if (zc < 0) continue; const r = clamp(7 * F3 / zc, 2.5, 9); disc(c, x, y, r, 'rgba(8,10,14,.85)'); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r + 1.5, 3.6, 5.6); c.stroke(); }
  for (const k of G.picks) {
    const [x, y, zc] = Cam.project(k.x, k.y + (k.vy ? 0 : Math.sin(k.t * 3) * 9), k.z); if (zc < 0 || (k.life - k.t < 2.5 && Math.sin(k.t * 16) > 0)) continue;
    const s = F3 / zc, col = k.w === 1 ? C.amber : '#b6f23c';
    c.fillStyle = rgba(col, .14 + .07 * Math.sin(G.time * 6)); c.beginPath(); c.arc(x, y, 104 * s, 0, TAU); c.fill();
    c.lineWidth = 5; c.strokeStyle = 'rgba(5,8,12,.85)'; c.font = '400 ' + Math.round(54 * s) + 'px ' + DISF; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(WEAPONS[k.w].tag, x, y - 82 * s); c.fillStyle = col; c.fillText(WEAPONS[k.w].tag, x, y - 82 * s);
    txt(c, 'SHOOT TO GRAB', x, y + 68 * s, '700 ' + Math.round(22 * s) + 'px ' + UIF, C.paper, 'center', 'middle');
  }
  // labels: CCTV, don't-shoot tags, hit points, muzzle flashes, lock-on rings
  const tag = (x, y, text, col, bg) => { c.font = '700 15px ' + UIF; const tw = c.measureText(text).width + 18; rr(c, x - tw / 2, y - 12, tw, 22, 4); c.fillStyle = bg; c.fill(); c.lineWidth = 1.5; c.strokeStyle = col; c.stroke(); txt(c, text, x, y, '700 15px ' + UIF, col, 'center', 'middle'); };
  for (const f of G.friends) {
    if (f.type === 'patrol' || (f.type !== 'hostage' && f.type !== 'chicken' && f.type !== 'monkey' && !f.walk)) continue;
    if (f.type === 'xh') { const q = Cam.project(f.x, 200, f.z); if (q[2] > 0) tag(q[0], q[1] - 10, "HOSTAGE: DON'T SHOOT", C.ok, 'rgba(6,24,12,.85)'); continue; }
    const [x, y, z] = friendPos(f), hy = f.type === 'hostage' ? 104 : f.type === 'buffalo' ? 175 : f.type === 'chicken' ? 52 : f.type === 'monkey' ? y + 78 : 200, q = Cam.project(x, f.type === 'monkey' ? hy : hy, z);
    if (q[2] <= 0) continue; const age = f.t - (f.delay || 0);
    if (f.type === 'hostage' || age < 3.5 || f.scared) tag(q[0], q[1] - 10, "DON'T SHOOT", C.ok, 'rgba(6,24,12,.85)');
  }
  for (const e of G.enemies) {
    if (e.cam) { const q = Cam.project(e.x, e.y + 20, e.z); if (q[2] <= 0) continue; let ly = q[1] - 30, lx = q[0] + 70; if (ly < 180) ly = q[1] + 52; if (ly < 240 && lx > VW - 640) lx = VW - 640; tag(lx, ly, 'CCTV ' + e.n + ' — ' + (e.on ? 'ACTIVE' : 'DISABLED'), e.on ? '#ff8a7a' : '#93a1ad', e.on ? 'rgba(40,6,4,.85)' : 'rgba(10,12,14,.85)'); continue; }
    if (e.drone || e.vis <= .3 || e.state === 'down') continue;
    const P = ePose(e), q = Cam.project(P.x, P.y + 120 * P.sc, P.z), k = P.sc * F3 / q[2]; if (q[2] < 0) continue;
    if (e.K.civ) { const hq = Cam.project(P.x, P.y + 230, P.z); tag(hq[0], hq[1], "DON'T SHOOT", C.ok, 'rgba(6,24,12,.85)'); continue; }
    if (e.state === 'doze') { const hq = Cam.project(P.x, 170, P.z); txt(c, 'z Z z', hq[0] + 18 + Math.sin(G.time * 2) * 6, hq[1] - 6 - (G.time * 20 % 20), '700 24px ' + UIF, '#cfe0ff', 'center'); }
    if (e.K.hp > 1) { const h2 = Cam.project(P.x, P.y + 200 * P.sc, P.z); for (let i = 0; i < e.K.hp; i++) { c.fillStyle = i < e.hp ? C.amber : 'rgba(0,0,0,.6)'; c.fillRect(h2[0] - e.K.hp * 8 * k + i * 16 * k, h2[1], 13 * k, 8 * k); } }
    if (e.fireFx > 0) { const m = muzzle(e), f = Cam.project(m[0], m[1], m[2]), R = 46 * e.fireFx * k; c.fillStyle = 'rgba(255,240,180,' + e.fireFx + ')'; c.beginPath(); for (let i = 0; i < 10; i++) { const an = i / 10 * TAU + G.time, rr2 = i % 2 ? R * .4 : R; c.lineTo(f[0] + Math.cos(an) * rr2, f[1] + Math.sin(an) * rr2); } c.closePath(); c.fill(); }
    if (e.state === 'lock' && e.target) {
      const bus = e.target === 'bus', kk = clamp(e.lockT / e.lockDur, 0, 1), col = bus ? '#ffd84a' : PCOL[e.target.slot], x = q[0], y = q[1], r = lerp(110, 40, kk) * k;
      c.lineWidth = 6; c.strokeStyle = 'rgba(5,8,12,.7)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
      c.lineWidth = 4; c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
      c.beginPath(); for (let i = 0; i < 4; i++) { const a = G.time * 3 + i * TAU / 4; c.moveTo(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10)); c.lineTo(x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12)); } c.stroke();
      const lab = bus ? 'BUS' : String(e.target.slot + 1), lw = bus ? 50 : 30;
      rr(c, x - lw / 2, y - r - 44, lw, 34, 5); c.fillStyle = Math.sin(G.time * 20) > 0 ? C.danger : col; c.fill(); txt(c, lab, x, y - r - 26, '700 22px ' + UIF, '#10151b', 'center', 'middle');
      if (e.K.throws) txt(c, 'GRENADE!', x, y + r + 26, '700 18px ' + UIF, C.danger, 'center');
    }
  }
  // the boss on the move, and his muzzle
  if (G.boss) {
    const b = G.boss, P = bossPose(b), q = Cam.project(P.x, P.y + 120, P.z);
    if (b.state === 'run' && q[2] > 0) {
      const d = Cam.project(b.run.x1, 60, b.run.z1); c.save(); c.setLineDash([16, 12]); c.lineWidth = 5; c.strokeStyle = C.danger; c.beginPath(); c.moveTo(q[0], q[1] + 60); c.quadraticCurveTo((q[0] + d[0]) / 2, Math.max(q[1], d[1]) + 80, d[0], d[1]); c.stroke(); c.setLineDash([]); c.restore();
      c.strokeStyle = C.danger; c.lineWidth = 4; c.beginPath(); c.ellipse(d[0], d[1], 90, 26, 0, 0, TAU); c.stroke();
      tag(q[0], q[1] - 130, 'MOVING', '#ffffff', C.danger);
    }
    if ((b.fire || 0) > 0 && q[2] > 0) { const m = Cam.project(P.x + 8, P.y + 136 * P.sc, P.z - 90), R = 60 * b.fire * F3 / q[2]; c.fillStyle = 'rgba(255,240,180,' + b.fire + ')'; c.beginPath(); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + G.time * 9, r2 = i % 2 ? R * .4 : R; c.lineTo(m[0] + Math.cos(an) * r2, m[1] + Math.sin(an) * r2); } c.closePath(); c.fill(); }
    if (b.state === 'aim' && q[2] > 0) { c.lineWidth = 6; c.strokeStyle = Math.sin(G.time * 20) > 0 ? C.danger : '#fff'; c.beginPath(); c.arc(q[0], q[1] - 20, 80 + Math.sin(G.time * 10) * 10, 0, TAU); c.stroke(); }
  }
  // grenades in the air: a red ring says shoot it
  for (const n of G.nades) { const q = Cam.project(n.x, n.y, n.z); if (q[2] <= 0) continue; const r = 34 + Math.sin(G.time * 18) * 6; c.lineWidth = 4; c.strokeStyle = C.danger; c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.stroke(); txt(c, 'SHOOT IT!', q[0], q[1] - r - 10, '700 17px ' + UIF, '#ff8a7a', 'center'); }
  // the lead's callout
  if (G.lead && G.say) {
    const q = Cam.project(G.lead.x, 140, G.lead.z), a = clamp(G.say.t / .2, 0, 1) * clamp((G.say.dur - G.say.t) / .3, 0, 1);
    if (q[2] > 0) { c.save(); c.globalAlpha = a; c.font = '700 22px ' + UIF; const tw = c.measureText(G.say.text).width + 34, bx = clamp(q[0] + 40, 20, VW - tw - 20), by = clamp(q[1] - 140, 170, VH - 260); rr(c, bx, by, tw, 42, 8); c.fillStyle = 'rgba(8,14,10,.88)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#f0d12a'; c.stroke(); c.beginPath(); c.moveTo(bx + 20, by + 42); c.lineTo(bx + 10, by + 62); c.lineTo(bx + 40, by + 42); c.fill(); txt(c, G.say.text, bx + 17, by + 28, '700 22px ' + UIF, '#fff6d8'); txt(c, 'TASKFORCE LEAD', bx + 17, by - 8, '700 13px ' + UIF, '#f0d12a'); c.restore(); }
  }
  drawShieldMarks(c);
  for (const p of G.parts) {
    const k = p.t / p.life;
    if (p.k === 0) { c.strokeStyle = p.col; c.globalAlpha = 1 - k; c.lineWidth = 2.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); c.stroke(); }
    else { c.globalAlpha = .34 * (1 - k); disc(c, p.x, p.y, p.size * (.6 + k), '#c9c4b8'); }
  }
  c.globalAlpha = 1;
  if (!VIG) { const [v, vc] = mk(VW, VH); vc.fillStyle = rad(vc, VW / 2, VH / 2, VH * .45, VW * .72, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,.55)']); vc.fillRect(0, 0, VW, VH); VIG = v; }
  c.drawImage(VIG, 0, 0);
  if (G.phase === 'move' && !G.moveCut && !G.reduce) { c.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 22; i++) { const y = (i * 137.5 + G.time * 90) % VH; c.fillRect((i * 331 + G.time * 2600) % (VW + 600) - 600, y, 280 + (i % 5) * 90, 2); } }
  if (G.hurt) { c.fillStyle = rad(c, VW / 2, VH / 2, VH * .3, VW * .62, [0, 'rgba(255,60,40,0)', 1, 'rgba(255,60,40,' + (.6 * G.hurt.t) + ')']); c.fillRect(0, 0, VW, VH); }
  if (G.white > 0) { c.fillStyle = 'rgba(255,245,225,' + (G.white * (G.reduce ? .25 : .8)) + ')'; c.fillRect(0, 0, VW, VH); }
  if (G.fade > 0) { c.fillStyle = 'rgba(0,0,0,' + G.fade + ')'; c.fillRect(0, 0, VW, VH); }
  c.lineCap = 'round';
  for (const p of G.tracers) { if (p.t < 0) continue; c.globalAlpha = 1 - p.t / .14; c.strokeStyle = p.col; c.lineWidth = p.w; const a = clamp(p.t / .14 - .15, 0, 1); c.beginPath(); c.moveTo(lerp(p.x0, p.x1, a), lerp(p.y0, p.y1, a)); c.lineTo(p.x1, p.y1); c.stroke(); }
  for (const p of G.flashes) { c.globalAlpha = 1 - p.t / .12; disc(c, p.x, p.y, (16 + p.t * 260) * (p.k || 1), 'rgba(255,240,200,.9)'); }
  // hit markers in each player's colour
  for (const m of G.marks) { const a = 1 - m.t / .35, s = (m.big ? 20 : 13) + m.t * 30; c.globalAlpha = a; c.lineWidth = m.big ? 6 : 4; for (const [w2, col] of [[c.lineWidth + 3, 'rgba(5,8,12,.8)'], [c.lineWidth, m.col]]) { c.lineWidth = w2; c.strokeStyle = col; c.beginPath(); for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.moveTo(m.x + dx * s * .4, m.y + dy * s * .4); c.lineTo(m.x + dx * s, m.y + dy * s); } c.stroke(); } }
  c.globalAlpha = 1;
  for (const p of G.pops) { c.globalAlpha = clamp((1.1 - p.t) * 3, 0, 1); atxt(c, p.text, clamp(p.x, 260, VW - 260), clamp(p.y - p.t * 50, 160, VH - 120), p.size * 1.05, p.col, { ow: 6, sh: 0 }); }
  c.globalAlpha = 1;
  Modes.draw2D(c);
  drawHUD(c);
  const showX = (G.phase === 'lobby' || G.phase === 'play' || G.phase === 'areaclr' || G.phase === 'intro' || (G.phase === 'vote' && G.vote && !G.vote.done)) && !G.tor;
  if (showX) for (const pl of G.players) if (!pl.gone && pl.downT <= 0 && !pl.cal && !(G.ch && pl === G.driver && !G.bt)) drawCrosshair(c, pl);
}
