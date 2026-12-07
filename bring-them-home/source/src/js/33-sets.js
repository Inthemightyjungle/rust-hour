// ---------- stage sets: everything that is not cover ----------
// Scenery is scattered over the whole level, then thinned so it never stands in the team's path,
// in front of a hiding place, or on top of a prop.
function clearance(st) {
  const segs = [], boxes = [];
  for (let i = 0; i < st.areas.length; i++) {
    const A = st.areas[i], B = st.areas[i + 1];
    if (B && !B.cut) segs.push([A.cx, A.cz, B.cx, B.cz, 320]);
    for (const s of A.spots) { const p = s.prop; segs.push([A.cx, A.cz, p.x0 + p.uw * (s.side === 'top' ? s.o : .5), p.z + p.d / 2, 120]); }
    if (A.boss) for (const ci of A.boss.covers) { const p = A.props[ci]; segs.push([A.cx, A.cz, p.x0 + p.uw / 2, p.z + p.d, 260]); }
    for (const p of A.props) boxes.push([p.x0 - 90, p.z - 90, p.x0 + p.uw + 90, p.z + p.d + 90]);
    if (A.lead) boxes.push([A.lead[0] - 220, A.lead[1] - 260, A.lead[0] + 220, A.lead[1] + 160]);
    for (const f of A.friends) if (f.length > 4) segs.push([A.cx + f[1], A.cz + f[3], A.cx + f[2], A.cz + f[3], 110]);
    for (const c of A.cctv) segs.push([A.cx, A.cz, c.x, c.z, 90]);
    for (const h of A.hostages) boxes.push([h.x - 80, h.z - 80, h.x + 80, h.z + 80]);
    if (A.bus) boxes.push([A.bus[0] - 220, A.bus[1] - 660, A.bus[0] + 220, A.bus[1] + 660]);
    segs.push([A.cx - 1, A.cz - 400, A.cx + 1, A.cz + 380, 360]);
    if (A.runTo) segs.push([A.cx, A.cz, A.cx, A.cz + A.runTo + 900, 700]);          // the sneak path stays open
    for (const e of A.eyes || []) segs.push([A.cx, A.cz + (A.runTo || 0) * .5, e.x, e.z, 150]);
  }
  return (x, z, r) => {
    for (const b of boxes) if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return false;
    for (const [ax, az, bx, bz, w] of segs) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w + r) return false; }
    return true;
  };
}
function bounds(st) { let x0 = 1e9, x1 = -1e9, z1 = -1e9; for (const A of st.areas) { if (A.inside) continue; for (const [x, z] of [[A.cx, A.cz], ...A.views]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z1 = Math.max(z1, z); } } return [x0 - 3600, x1 + 3600, -1400, z1 + 6200]; }
// jittered grid of places to put something
function scatter(R, x0, x1, z0, z1, cell, fn) { for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) fn(x + R() * cell, z + R() * cell); }
// How far in front of the nearest camera that can see a point (Infinity if none can). Includes the walks between stops,
// when the camera turns toward the next stop. Used to leave out scenery nobody will see and to thin what is far away.
function viewDepth(st) {
  const cams = [];
  st.areas.forEach((A, i) => {
    if (A.inside) return; cams.push([A.cx, A.cz, 0]); for (const v of A.views) cams.push(v);
    const B = st.areas[i + 1]; if (!B || B.cut || B.inside) return;
    const head = Math.atan2(B.cx - A.cx, B.cz - A.cz), turn = Math.abs(B.cx - A.cx) > 50;
    for (const k of [.25, .5, .75]) { const e = k * k * (3 - 2 * k); cams.push([lerp(A.cx, B.cx, e), lerp(A.cz, B.cz, e), turn ? head * .5 * Math.sin(k * Math.PI) : 0]); }
  });
  return (x, z, r) => {
    let best = Infinity; r = r || 0;
    for (const [cx, cz, yaw] of cams) {
      const dx = x - cx, dz = z - cz, s = Math.sin(yaw), c = Math.cos(yaw), fw = dx * s + dz * c, sd = dx * c - dz * s;
      if (fw < -300 - r || Math.abs(sd) > Math.max(fw, 0) * .82 + 450 + r) continue;
      if (fw < best) best = fw;
    }
    return best;
  };
}
function nearCam(st, x, z, d) { return st.areas.some(A => !A.inside && Math.abs(A.cx - x) < d && z - A.cz < d && z - A.cz > -600); }

const SETS = {
  jungle(st, R) {
    const [X0, X1, Z0, Z1] = bounds(st), ok = clearance(st), lit = T('litter');
    ground(lit, Math.floor(X0 / 512) * 512, X1, Z0, Z1, 512, 0);
    // a muddy trail from stop to stop
    for (let i = 0; i < st.areas.length - 1; i++) { const A = st.areas[i], B = st.areas[i + 1]; for (let t = 0; t < 1; t += .04) { const x = lerp(A.cx, B.cx, t) + Math.sin(t * 9) * 60, z = lerp(A.cz, B.cz, t) + 260 + Math.sin(t * 5) * 40; W_.dc.quad([x - 150, 1, z - 120], [x + 150, 1, z - 120], [x + 150, 1, z + 120], [x - 150, 1, z + 120], UPN, [.18, .12, .06, 1], AT('blob')); } }
    const vd = viewDepth(st);
    scatter(R, X0, X1, 300, Z1, 250, (x, z) => {
      const q = R(), d = vd(x, z, 250); if (d > 6800) return;
      const lod = d < 2600 ? 0 : d < 4400 ? 1 : 2, far = !nearCam(st, x, z, 3400);
      if (q < .16) { const r = 30 + R() * 34; if (ok(x, z, r * 2.6) && (lod < 2 || R() < .7)) bigTree(R, x, z, r, 1250 + R() * 700, !far, lod); }
      else if (q < .38) { if (d < 5200 && ok(x, z, 40)) smallTree(R, x, z, lod); }
      else if (q < .52) { if (d < 3400 && ok(x, z, 70)) rattan(R, x, z, 130 + R() * 90); }
      else if (q < .62) { if (d < 5000 && ok(x, z, 60)) bamboo(R, x, z, 520 + R() * 300); }
      else if (q < .8) { if (d < 3000 && ok(x, z, 20)) fern(R, x, z, 90 + R() * 90, R() < .55 ? 'fern' : 'broadleaf'); }
      else if (q < .9) { if (d < 3600 && ok(x, z, 30)) fern(R, x, z, 120 + R() * 80, 'shrub'); }
    });
    // ferns and roots close in front of every stop, below the line of fire
    for (const A of st.areas) for (let i = 0; i < 26; i++) { const x = A.cx + (R() - .5) * 2600, z = A.cz + 150 + R() * 700; if (ok(x, z, 10) || z - A.cz < 380) fern(R, x, z, 50 + R() * 60, R() < .6 ? 'fern' : 'grass'); }
    for (let i = 0; i < 60; i++) { const x = X0 + R() * (X1 - X0), z = 1500 + R() * (Z1 - 1500); if (vd(x, z, 200) < 5000 && ok(x, z, 40)) fcard(x, 520 + R() * 500, z, 160 + R() * 120, 420 + R() * 300, R() * TAU, 'vines', tint(R, .6, .9)); }
    for (let i = 0; i < 90; i++) { const x = X0 + R() * (X1 - X0), z = 900 + R() * (Z1 - 900); if (vd(x, z, 400) < 5600) fcard(x, 980 + R() * 500, z, 500 + R() * 400, 380 + R() * 260, R() * TAU, 'canopy', tint(R, .45, .75)); }
    for (const A of st.areas) for (let i = 0; i < 4; i++) shaft(A.cx - 900 + R() * 2000, A.cz + 1400 + R() * 1800, 90 + R() * 90, 1700, .1 + R() * .08);
    for (const A of st.areas) floorGlow(A.cx + (R() - .5) * 1200, A.cz + 2200, 900, col3('#d8f0c0', 1, .08), 30);
  },
  base(st, R) {
    const A = st.areas[0], ok = clearance(st), lit = T('litter'), vg = T('verge');
    ground(lit, -6144, 6144, -1536, 9216, 512, 0);
    for (let x = -2000; x < 2800; x += 512) for (let z = 400; z < 3000; z += 512) W_.op.quad([x, .5, z], [x + 512, .5, z], [x + 512, .5, z + 512], [x, .5, z + 512], UPN, tint(R, .8, 1), vg);
    const vd = viewDepth(st);
    scatter(R, -6000, 6000, 600, 9000, 260, (x, z) => {
      if (z < 3300 && Math.abs(x - 300) < 2300) return;
      const q = R(), d = vd(x, z, 250); if (d > 6800) return;
      const lod = d < 2600 ? 0 : d < 4400 ? 1 : 2;
      if (q < .2) { if (ok(x, z, 120) && (lod < 2 || R() < .7)) bigTree(R, x, z, 30 + R() * 30, 1300 + R() * 600, false, lod); }
      else if (q < .45) { if (d < 5200 && ok(x, z, 40)) smallTree(R, x, z, lod); }
      else if (q < .6) { if (d < 5000 && ok(x, z, 60)) bamboo(R, x, z, 520 + R() * 300); }
      else if (q < .8) { if (d < 3600 && ok(x, z, 30)) fern(R, x, z, 100 + R() * 90, R() < .5 ? 'fern' : 'shrub'); }
    });
    for (let i = 0; i < 40; i++) { const x = -2000 + R() * 4600, z = 400 + R() * 2600; if (ok(x, z, 10)) fern(R, x, z, 40 + R() * 40, 'grass'); }
    // range markers and the sign
    for (const z of [1150, 1600, 2050, 2500]) { W_.dc.quad([-500, 1, z], [1900, 1, z], [1900, 1, z + 14], [-500, 1, z + 14], UPN, [.9, .85, .6, 1], AT('white')); }
    W_.op.box(1340, 0, 3100, 1352, 260, 3112, col3('#4a3a28')); W_.op.box(1748, 0, 3100, 1760, 260, 3112, col3('#4a3a28'));
    W_.op.box(1330, 180, 3090, 1770, 280, 3100, WHT, { front: T('sign'), side: col3('#2a3a22') });
    for (let i = 0; i < 3; i++) shaft(-200 + i * 900, 3600, 120, 1700, .14);
  },
  kampung(st, R) {
    const [X0, X1, Z0, Z1] = bounds(st), ok = clearance(st), e = T('earth');
    ground(e, Math.floor(X0 / 512) * 512, X1, Z0, Z1, 512, 0);
    const vd = viewDepth(st);
    scatter(R, X0, X1, 400, Z1, 300, (x, z) => {
      const q = R(), far = z > 3600, d = vd(x, z, 250); if (d > 7500) return;
      const lod = d < 2600 ? 0 : d < 4600 ? 1 : 2;
      if (far && q < .3) { if (ok(x, z, 140) && (lod < 2 || R() < .7)) bigTree(R, x, z, 28 + R() * 26, 1200 + R() * 500, false, lod); }
      else if (q < .14) { if (ok(x, z, 80)) palm(R, x, z, 800 + R() * 300, 0, lod); }
      else if (q < .24) { if (d < 4500 && ok(x, z, 60)) banana(R, x, z); }
      else if (q < .32) { if (d < 5000 && ok(x, z, 60)) bamboo(R, x, z, 480 + R() * 260); }
      else if (q < .55) { if (d < 2800 && ok(x, z, 20)) fern(R, x, z, 50 + R() * 50, 'grass'); }
      else if (q < .62) { if (d < 3600 && ok(x, z, 30)) fern(R, x, z, 90 + R() * 60, 'shrub'); }
    });
    // more houses further back, windows lit
    for (let x = X0 + 600; x < X1 - 400; x += 1300 + R() * 900) {
      const z = 3800 + R() * 1400, w = 520 + R() * 160; if (!ok(x + w / 2, z + 200, 120)) continue;
      const p = { t: 'hut', x0: x, z, uw: w, d: 420, uh: 360, o: { floor: 110, wall: 240, roofH: 160, tex: R() < .4 ? 'planksBlue' : 'planks', roof: R() < .5 ? 'zinc' : 'thatch', lamp: R() < .4 ? 'l' : null }, open: [{ x: w * .25, y: 80, w: 130, h: 100, lit: R() < .7 }, { x: w * .62, y: 0, w: 110, h: 190, door: 1 }] };
      p.floor = 110; stiltHut(p);
    }
    // washing lines, lamp posts, puddles of moonlight
    for (const A of st.areas) {
      if (A.inside) continue;
      const lx = A.cx + 600 + R() * 600, lz = A.cz + 3300; W_.op.box(lx, 0, lz, lx + 8, 230, lz + 8, col3('#5a4430')); W_.op.box(lx + 400, 0, lz, lx + 408, 230, lz + 8, col3('#5a4430'));
      for (let i = 0; i < 4; i++) fcard(lx + 60 + i * 90, 140, lz + 4, 70, 80, 0, 'cloth', tint(R, .5, .7));
      for (let i = 0; i < 4; i++) { const x = A.cx + (R() - .5) * 2400, z = A.cz + 900 + R() * 1600; W_.gw.quad([x - 90, 2, z - 40], [x + 90, 2, z - 40], [x + 90, 2, z + 40], [x - 90, 2, z + 40], UPN, col3('#8aa0d0', 1, .2), AT('glow')); }
      for (const c of A.cctv) if (c.mount === 'pole') { W_.op.box(c.x - 7, 0, c.z + 22, c.x + 7, c.y + 14, c.z + 36, col3('#4a3a28')); col(c.x - 7, 0, c.z + 22, c.x + 7, c.y + 14, c.z + 36); }
    }
    // the inside of the hostage hut, built around its camera far from the village
    for (const A of st.areas) {
      if (!A.inside) continue;
      const cx = A.cx, fb = T('floorboards'), wv = T('weave'), H = 430, x0 = cx - 1500, x1 = cx + 1500, z0 = -300, z1 = 1760;
      ground(fb, x0, x1, z0, z1, 256, 0, tint(R, .7, .8));
      W_.op.quad([x0, 0, z0], [x0, 0, z1], [x0, H, z1], [x0, H, z0], [1, 0, 0], WHT, wv); W_.op.quad([x1, 0, z1], [x1, 0, z0], [x1, H, z0], [x1, H, z1], [-1, 0, 0], WHT, wv);
      W_.op.quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [0, -1, 0], col3('#1a120c'));
      for (let x = x0 + 200; x < x1; x += 420) W_.op.box(x, H - 40, z0, x + 26, H - 14, z1, col3('#3a2818'));
      W_.op.box(x0, H - 60, 700, x1, H - 30, 730, col3('#3a2818'));
      for (const [x, z] of [[cx - 1380, 1640], [cx + 1380, 1660], [cx + 40, 1690]]) { W_.op.box(x - 8, 70, z - 8, x + 8, 92, z + 8, col3('#ffd9a0', 1)); wallGlow(x, 140, 1705, 320, col3('#ffa050', 1, .28)); floorGlow(x, z - 300, 520, col3('#ff9a50', 1, .3)); }
    }
  },
  road(st, R) {
    const [X0, X1, Z0, Z1] = bounds(st), ok = clearance(st), vg = T('verge'), lat = T('laterite'), RW = 280, zEnd = Z1 + 9000;
    ground(vg, Math.floor(X0 / 512) * 512, X1, Z0, zEnd, 512, 0);
    for (let z = Z0; z < zEnd; z += 1120) W_.op.quad([-RW, .6, z], [RW, .6, z], [RW, .6, z + 1120], [-RW, .6, z + 1120], UPN, WHT, lat);
    for (let z = Z0; z < zEnd; z += 260) for (const s of [-1, 1]) W_.dc.quad([s * RW - 50, 1.2, z], [s * RW + 50, 1.2, z], [s * RW + 50, 1.2, z + 260], [s * RW - 50, 1.2, z + 260], UPN, [.35, .2, .1, 1], AT('blob'));
    for (let i = 0; i < 30; i++) { const z = R() * zEnd, x = (R() - .5) * 360; W_.gw.quad([x - 60, 1.5, z - 30], [x + 60, 1.5, z - 30], [x + 60, 1.5, z + 30], [x - 60, 1.5, z + 30], UPN, col3('#ffc890', 1, .16), AT('glow')); }
    const ok2 = (x, z, r) => Math.abs(x) > 560 + r && ok(x, z, r);
    const vd = viewDepth(st);
    scatter(R, X0 - 1000, X1 + 1000, 200, zEnd, 260, (x, z) => {
      const q = R(), d = Math.abs(x), vz = vd(x, z, 250); if (vz > 7600 || (vz > 5000 && Math.abs(x) > 3200)) return;
      const lod = vz < 2400 ? 0 : vz < 4400 ? 1 : 2;
      if (q < .16) { if (ok2(x, z, 140) && (lod < 2 || R() < .5)) bigTree(R, x, z, 28 + R() * 30, 1200 + R() * 600, z < Z1 + 2000, lod); }
      else if (q < .36) { if (vz < 5600 && ok2(x, z, 40)) smallTree(R, x, z, lod); }
      else if (q < .46) { if (ok2(x, z, 70) && (lod < 2 || R() < .4)) palm(R, x, z, 760 + R() * 300, 0, lod); }
      else if (q < .56) { if (vz < 5600 && ok2(x, z, 60)) bamboo(R, x, z, 520 + R() * 300); }
      else if (q < .64) { if (vz < 4500 && ok2(x, z, 60)) banana(R, x, z); }
      else if (q < .84) { if (vz < (d < 700 ? 3600 : 2800) && d > 330 && ok(x, z, 10)) fern(R, x, z, 60 + R() * 70, d < 700 ? 'grass' : R() < .5 ? 'fern' : 'shrub'); }
    });
    // power poles along the right verge, wires sagging between them
    let prev = null;
    for (let z = 800; z < zEnd; z += 1700) {
      const x = 470; if (!ok(x, z, 30) && z < Z1) { prev = null; continue; }
      W_.op.cyl(x, 0, 820, z, 9, 7, 6, col3('#4a3a28')); W_.op.box(x - 80, 780, z - 5, x + 80, 792, z + 5, col3('#3a2a1a'));
      if (prev) for (const dx of [-70, 70]) { const m = [(prev[0] + x) / 2 + dx, 700, (prev[1] + z) / 2]; W_.op.seg([prev[0] + dx, 792, prev[1]], m, 1.2, 1.2, 3, col3('#1a1a1a')); W_.op.seg(m, [x + dx, 792, z], 1.2, 1.2, 3, col3('#1a1a1a')); }
      prev = [x, z];
    }
    for (const A of st.areas) for (let i = 0; i < 3; i++) shaft(A.cx - 1500 + R() * 600, A.cz + 2400 + R() * 2000, 140, 1500, .12);
  },
};
function buildWorld(st) {
  const W = { op: new MB(), fl: new MB(), dc: new MB(), gw: new MB(), cols: [] };
  Object.assign(W_, W);
  const R = srand(st.theme.charCodeAt(0) * 977 + st.idx * 13 + 5);
  SETS[st.theme](st, R);
  for (const p of st.props) PROPS[p.t].build(p);
  const back = [], T2 = THEMES[st.theme] || THEMES.jungle, R2 = srand(st.theme.charCodeAt(0) * 41 + 3);
  const [sky, sc] = mk(VW, VH); T2.sky(sc, R2); const fw = VW + 2 * 1750 * T2.pf[0] + 900, [far, fc] = mk(fw, VH); T2.far(fc, fw, R2);
  back.push({ cv: sky, w: VW, pf: 0 }, { cv: far, w: fw, pf: T2.pf[0] });
  return Object.assign(W, { back, L: LIGHT[st.theme], gl: null, loop: st.theme === 'chase' ? CHASE_L : 0 });
}
// The level is cut into squares so a frame only draws the squares the camera can see.
const CHUNK = 1500;
function chunkMesh(mb) {
  const d = mb.d, F = 36, map = new Map();
  for (let i = 0; i < d.length; i += F) {
    const k = Math.floor((d[i] + d[i + 12] + d[i + 24]) / 3 / CHUNK) + ',' + Math.floor((d[i + 2] + d[i + 14] + d[i + 26]) / 3 / CHUNK);
    let c = map.get(k); if (!c) map.set(k, c = { d: [], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] });
    for (let j = 0; j < F; j++) c.d.push(d[i + j]);
    for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) { const q = d[i + v * 12 + a]; if (q < c.b[a]) c.b[a] = q; if (q > c.b[a + 3]) c.b[a + 3] = q; }
  }
  return [...map.values()].map(c => Object.assign(GL.mesh(c), { b: c.b, c: [(c.b[0] + c.b[3]) / 2, (c.b[1] + c.b[4]) / 2, (c.b[2] + c.b[5]) / 2] }));
}
function uploadWorld(W) {
  W.gl = { op: chunkMesh(W.op), fl: chunkMesh(W.fl), dc: GL.mesh(W.dc), gw: GL.mesh(W.gw), back: W.back.map(b => ({ tex: GL.tex(b.cv, false), w: b.w, pf: b.pf })) };
  W.tris = (W.op.d.length + W.fl.d.length) / 36 | 0; W.op = W.fl = W.dc = W.gw = null;
}
// chunks inside the view and nearer than the fog wall, nearest first
function visibleChunks(list, maxD, oz) {
  oz = oz || 0;
  const p = Cam.p, f = Cam.f, r = Cam.r, u = Cam.u, th = VW / 2 / F3 * 1.08, tv = VH / 2 / F3 * 1.15;
  const N = [[f[0] * th - r[0], f[1] * th - r[1], f[2] * th - r[2]], [f[0] * th + r[0], f[1] * th + r[1], f[2] * th + r[2]], [f[0] * tv - u[0], f[1] * tv - u[1], f[2] * tv - u[2]], [f[0] * tv + u[0], f[1] * tv + u[1], f[2] * tv + u[2]], f];
  const out = [];
  next: for (const m of list) {
    const b = m.b;
    for (const n of N) { const s = n[0] * ((n[0] >= 0 ? b[3] : b[0]) - p[0]) + n[1] * ((n[1] >= 0 ? b[4] : b[1]) - p[1]) + n[2] * ((n[2] >= 0 ? b[5] : b[2]) + oz - p[2]); if (s < 0) continue next; }
    const near = f[0] * ((f[0] >= 0 ? b[0] : b[3]) - p[0]) + f[1] * ((f[1] >= 0 ? b[1] : b[4]) - p[1]) + f[2] * ((f[2] >= 0 ? b[2] : b[5]) + oz - p[2]);
    if (near > maxD) continue;
    m.dd = (m.c[0] - p[0]) ** 2 + (m.c[2] + oz - p[2]) ** 2; out.push(m);
  }
  return out.sort((a, b) => a.dd - b.dd);
}
