// ---------- 3D models and stage sets ----------
// Units are centimetres: a person is about 176 tall. The camera stands at eye height and looks almost level.
const CAM_Y = 170, CAM_PITCH = -.035;
const WHT = [1, 1, 1, 0], Models = {}, Tex = {};
const LIGHT = {
  jungle: { sun: V3.norm([-.35, .85, -.4]), sunCol: [1, .93, .66], amb: [.36, .45, .32], fog: [.27, .37, .25], fogK: .0002 },
  kampung: { sun: V3.norm([.4, .7, -.6]), sunCol: [.42, .5, .74], amb: [.3, .34, .5], fog: [.07, .11, .2], fogK: .00022 },
  hut: { sun: V3.norm([-.5, .6, -.6]), sunCol: [.95, .62, .36], amb: [.3, .25, .22], fog: [.06, .045, .03], fogK: .00025 },
  road: { sun: V3.norm([-.6, .45, .65]), sunCol: [1, .74, .52], amb: [.66, .56, .58], fog: [.7, .52, .46], fogK: .0002 },
};
LIGHT.base = LIGHT.jungle;

// painted surfaces: key -> [width, height, painter]
const TILES = {
  bark: [128, 256], palmbark: [64, 256], litter: [512, 512], earth: [512, 512], laterite: [256, 512], verge: [256, 256],
  floorboards: [256, 256], planks: [256, 256], planksBlue: [256, 256], thatch: [256, 256], zinc: [256, 256], weave: [256, 256],
  sandbags: [256, 128], crate: [128, 96], rust: [128, 128], armour: [512, 192], busSide: [512, 160], busBack: [192, 160], target: [128, 256],
  canvasTent: [128, 128], camoTF: [64, 64], fern: [256, 192], broadleaf: [256, 256], canopy: [256, 256], frond: [256, 64], vines: [128, 256],
  grass: [128, 96], bamboo: [256, 512], banana: [192, 96], shrub: [256, 192], cloth: [128, 96], flame: [64, 96], sign: [256, 64],
};
function T(k) { const d = TILES[k]; let s = 7; for (let i = 0; i < k.length; i++) s = s * 31 + k.charCodeAt(i); return Atlas.add(k, d[0], d[1], (c, w, h) => PAINT[k](c, w, h, srand(s))); }
const AT = k => Atlas.map[k] || [0, 0, 0, 0];
const UPN = [0, 1, 0], FRN = [0, 0, -1];

// ---------- people ----------
// o: shirt, pants, skin, head (cap beanie boonie helmet beret conical kopiah hair tudung bald headband), hc, face (mask shemagh balaclava shades),
//    fc, band (armband colour), vest (rig plate tf bandolier), vc, gun (ak sniper lmg carbine none), arms (aim relaxed up), sleeves, sarong, build
function buildHuman(o) {
  const body = new MB(), legL = new MB(), legR = new MB(), arms = new MB(), k = o.build || 1, w = 18 * k, d = 11 * k;
  const sk = col3(o.skin || '#a8764f'), sh = col3(o.shirt), pa = col3(o.pants || '#34352a'), bo = col3(o.boots || '#1b1a16'), dk = col3('#0d0d0c');
  const hair = col3(o.hair || '#151210'), sleeve = o.sleeves === 'short' ? sk : sh;
  for (const m of [legL, legR]) { m.box(-7.5 * k, -84, -8, 7.5 * k, 0, 8, o.sarong ? col3(o.sarong) : pa); m.box(-8 * k, -92, -14, 8 * k, -82, 9, bo); }
  const b = body, seat = o.seat ? -80 : 0, Y = y => y + seat;
  if (o.seat) {      // sitting cross-legged on the floor, hands tied behind
    b.box(-w - 2, 0, -30, w + 2, 13, 4, o.sarong ? col3(o.sarong) : pa); b.box(-w + 2, 0, -36, -2, 9, -26, bo); b.box(2, 0, -36, w - 2, 9, -26, bo);
  } else if (o.chair) {      // sitting on a stool, dozing, rifle across the lap
    b.box(-24, 0, -16, -18, 46, -10, col3('#4a3a28')); b.box(18, 0, -16, 24, 46, -10, col3('#4a3a28')); b.box(-24, 0, 14, -18, 46, 20, col3('#4a3a28')); b.box(18, 0, 14, 24, 46, 20, col3('#4a3a28')); b.box(-26, 46, -18, 26, 52, 22, col3('#5a4632'));
    b.box(-w, 52, -36, w, 66, 6, pa); b.box(-w + 1, 0, -40, -2, 52, -26, pa); b.box(2, 0, -40, w - 1, 52, -26, pa); b.box(-w + 1, 0, -46, -2, 8, -26, bo); b.box(2, 0, -46, w - 1, 8, -26, bo);
  }
  const lift = o.chair ? -32 : seat;
  const Yb = y => y + lift;
  b.box(-w + 1, Yb(84), -d + 1, w - 1, Yb(100), d - 1, o.sarong ? col3(o.sarong) : pa);
  if (o.sarong && !o.seat && !o.chair) b.box(-w - 1.5, 14, -d - 1.5, w + 1.5, 100, d + 1.5, col3(o.sarong));
  b.box(-w - 1, Yb(96), -d - .6, w + 1, Yb(101), d + .6, col3(o.belt || '#2a2418'));
  b.box(-w, Yb(100), -d, w, Yb(146), d, sh);
  if (o.longtop) b.box(-w - 1.5, Yb(70), -d - 1.5, w + 1.5, Yb(110), d + 1.5, sh);
  b.ball(-w - 3, Yb(140), 0, 8.5 * k, 8, 9, 8, 5, sh); b.ball(w + 3, Yb(140), 0, 8.5 * k, 8, 9, 8, 5, sh);
  const vc = col3(o.vc || '#2e3324');
  if (o.vest === 'rig') { b.box(-w + 3, Yb(106), -d - 3, w - 3, Yb(128), -d + 1, vc); for (const x of [-11, -2, 7]) b.box(x * k, Yb(124), -d - 4.5, (x + 7) * k, Yb(134), -d - 1, vc); b.seg([-w + 4, Yb(128), -d], [-w + 6, Yb(146), -2], 2.2, 2.2, 4, vc); b.seg([w - 4, Yb(128), -d], [w - 6, Yb(146), -2], 2.2, 2.2, 4, vc); }
  else if (o.vest === 'plate' || o.vest === 'tf') {
    b.box(-w - 2, Yb(102), -d - 4, w + 2, Yb(145), d + 3.5, vc, o.vest === 'tf' ? { front: T('camoTF') } : null);
    for (const x of [-15, -5, 5]) b.box(x * k, Yb(106), -d - 7, (x + 9) * k, Yb(120), -d - 3.5, col3(o.vest === 'tf' ? '#4a5434' : '#262a22'));
    if (o.vest === 'plate') { b.ball(-w - 4, Yb(141), 0, 11 * k, 7, 11, 8, 5, vc, true); b.ball(w + 4, Yb(141), 0, 11 * k, 7, 11, 8, 5, vc, true); }
  } else if (o.vest === 'bandolier') { for (const [a, c2] of [[[-w, Yb(145), -d - 1.5], [w, Yb(98), -d - 1.5]], [[w, Yb(145), -d - 1.5], [-w, Yb(98), -d - 1.5]]]) { b.seg(a, c2, 3.4, 3.4, 5, col3('#5a4a2a')); for (let t = .08; t < .95; t += .1) { const p = V3.add(a, V3.mul(V3.sub(c2, a), t)); b.box(p[0] - 1.6, p[1] - 3, p[2] - 4, p[0] + 1.6, p[1] + 3, p[2] - 1, col3('#c8a040', .15)); } } }
  // neck and head
  const hy = Yb(163);
  b.box(-5, Yb(145), -5, 5, Yb(153), 5, sk);
  if (o.face === 'balaclava') {
    b.ball(0, hy, 0, 11.2, 12.6, 11.6, 10, 7, col3(o.fc || '#141414'));
    b.box(-7.6, hy - .5, -12, 7.6, hy + 4.5, -10.6, sk);
    for (const x of [-4.2, 4.2]) b.box(x - 1.8, hy + 1, -12.4, x + 1.8, hy + 2.8, -11.9, dk);
  } else {
    b.ball(0, hy, 0, 10.5, 12, 11, 10, 7, sk);
    if (o.face !== 'shades') for (const x of [-4.2, 4.2]) { b.box(x - 1.9, hy + 1.2, -10.7, x + 1.9, hy + 3, -9.7, dk); b.box(x - 2.4, hy + 4.4, -10.4, x + 2.4, hy + 5.7, -9.4, hair); }
    else b.box(-8.4, hy + .5, -11.8, 8.4, hy + 4.6, -10.2, col3('#0a0c0e', .2));
    b.box(-1.3, hy - 4.5, -12, 1.3, hy + 1, -10, col3(o.skin || '#a8764f', 0, .86));
    b.box(-3.6, hy - 7.6, -10.5, 3.6, hy - 6.4, -9.6, col3('#4a2420'));
    if (o.beard) b.box(-9.4, hy - 13, -10.4, 9.4, hy - 4.5, 4, hair);
    if (o.face === 'mask' || o.face === 'shemagh') b.box(-11.2, hy - 14, -11.8, 11.2, hy - 1.5, 6, col3(o.fc || '#151515'));
    if (o.face === 'shemagh') b.box(-12.5, hy - 19, -12.5, 12.5, hy - 10, 10, col3(o.fc || '#151515'));
  }
  const hc = col3(o.hc || '#1e1e1a');
  switch (o.head) {
    case 'cap': b.ball(0, hy + 3, .5, 11.2, 9, 11.8, 10, 6, hc, true); b.box(-8.5, hy + 5.5, -19, 8.5, hy + 7.4, -9, hc); break;
    case 'beanie': b.ball(0, hy + 2, 0, 11.4, 11.6, 11.9, 10, 6, hc, true); break;
    case 'boonie': b.ball(0, hy + 4, 0, 11.6, 9.5, 12, 10, 6, hc, true); b.cyl(0, hy + 3.4, hy + 5.4, 0, 19, 19, 14, hc); break;
    case 'helmet': b.ball(0, hy + 2.5, .5, 13, 13.5, 14, 12, 6, hc, true); b.cyl(0, hy + 1.2, hy + 3.8, .5, 14, 14, 12, hc); if (o.nvg) { b.box(-3, hy + 6, -16, 3, hy + 12, -12, dk); b.box(-9, hy + 2, -15, 9, hy + 5.5, -12, col3('#2a2e26')); } break;
    case 'beret': b.ball(2.5, hy + 8, 0, 12, 4.6, 12, 10, 6, hc); b.cyl(0, hy + 4.4, hy + 7, 0, 11.4, 11.4, 12, col3('#1a1a1a')); break;
    case 'conical': b.cyl(0, hy + 7, hy + 26, 0, 31, 0, 16, hc); b.cyl(0, hy + 6.4, hy + 7, 0, 31, 31, 16, col3(o.hc, 0, .55)); break;
    case 'kopiah': b.cyl(0, hy + 5, hy + 13, 0, 11.4, 11, 12, hc, hc); break;
    case 'hair': b.ball(0, hy + 3, 1.5, 11.3, 10.6, 11.8, 10, 6, hair, true); if (o.long) b.box(-10, hy - 13, 3, 10, hy + 3, 11, hair); if (o.bun) b.ball(0, hy + 2, 13, 5.5, 5.5, 5, 8, 5, hair); break;
    case 'tudung': b.ball(0, hy + .5, .5, 12.4, 13.6, 12.4, 10, 7, hc, true); b.box(-12.4, hy - 14, -7, 12.4, hy + 1, 12, hc); b.box(-15, Yb(136), -12.5, 15, hy - 12, 12.5, hc); break;
    case 'headband': b.cyl(0, hy + 2.5, hy + 5.5, 0, 11.3, 11.3, 10, hc); break;
  }
  if (o.basket) { b.cyl(0, Yb(104), Yb(150), 16, 17, 20, 10, col3('#8a6a3a'), col3('#3a5a20')); b.ball(0, Yb(152), 16, 16, 10, 16, 8, 4, col3('#4a7a2a')); }
  // arms: origin on the shoulder line (y 141); built in the pose they hold, the game swings the whole set from the shoulders
  const A = arms, sx = w + 3, band = o.band ? col3(o.band) : null, hnd = (p) => A.ball(p[0], p[1], p[2], 4.4, 4.4, 4.4, 6, 4, sk);
  if (o.seat) {
    for (const s of [-1, 1]) { A.seg([s * sx, 0, 0], [s * (sx - 1), -22, 8], 5.2, 4.8, 6, sh); A.seg([s * (sx - 1), -22, 8], [s * 5, -30, 14], 4.8, 4.2, 6, sleeve); }
    A.box(-7, -34, 11, 7, -27, 17, col3('#b8a070'));
  } else if (o.arms === 'relaxed' || o.arms === 'up' || o.arms === 'fist' || o.arms === 'point') {
    const up = o.arms === 'up';
    for (const s of [-1, 1]) {
      if ((o.arms === 'fist' || o.arms === 'point') && s < 0) continue;
      if (o.arms === 'fist' && s > 0) { A.seg([sx, 0, 0], [sx + 3, 24, -6], 5.2, 4.8, 6, sh); A.seg([sx + 3, 24, -6], [sx + 1, 50, -10], 4.8, 4.4, 6, sleeve); A.ball(sx + 1, 54, -10, 5.4, 5.4, 5.4, 6, 4, sk); continue; }
      if (o.arms === 'point' && s > 0) { A.seg([sx, 0, 0], [sx - 2, -3, -27], 5.2, 4.8, 6, sh); A.seg([sx - 2, -3, -27], [sx - 4, -4, -52], 4.8, 4.2, 6, sleeve); hnd([sx - 4, -4, -55]); A.box(sx - 5.5, -4, -66, sx - 3.5, -2, -57, sk); continue; }
      if (up) { A.seg([s * sx, 0, 0], [s * (sx + 7), 20, -3], 5.2, 4.8, 6, sh); A.seg([s * (sx + 7), 20, -3], [s * (sx + 5), 44, -5], 4.8, 4.2, 6, sleeve); A.box(s * (sx + 5) - 4, 44, -8, s * (sx + 5) + 4, 55, -3, sk); }
      else { A.seg([s * sx, 0, 0], [s * (sx + 2), -28, 1], 5.2, 4.8, 6, sh); A.seg([s * (sx + 2), -28, 1], [s * (sx + 1), -53, -4], 4.8, 4.2, 6, sleeve); hnd([s * (sx + 1), -56, -4]); }
    }
    if (band && o.arms !== 'point' && o.arms !== 'fist') A.seg([-sx - .3, -3, -.5], [-sx - .5, -9, -.3], 6.2, 6, 6, band);
    if (o.arms === 'point' || o.arms === 'fist') return { body, legL, legR, arms };
  } else {
    A.seg([sx, 0, 0], [sx - 2, -16, -15], 5.2, 4.8, 6, sh); A.seg([sx - 2, -16, -15], [9, -12, -27], 4.8, 4.2, 6, sleeve); hnd([9, -12, -28]);
    A.seg([-sx, 0, 0], [-sx + 4, -14, -21], 5.2, 4.8, 6, sh); A.seg([-sx + 4, -14, -21], [3, -9, -47], 4.8, 4.2, 6, sleeve); hnd([3, -9, -48]);
    if (band) A.seg([-sx + .2, -3, -3.6], [-sx + 1.4, -7.5, -8.2], 6.3, 6.1, 6, band);
    gunMesh(A, o.gun || 'ak');
  }
  return { body, legL, legR, arms };
}
// a long gun along -Z, held at the shoulder line (origin), slightly right of centre
function gunMesh(A, g) {
  const m = col3('#16181a'), wd = col3('#5a3a20'), x0 = 4, x1 = 10, cx = 7;
  if (g === 'none') return;
  if (g === 'lmg') {
    A.box(x0 - 1.5, -14, -6, x1 + 1.5, -3, 10, m); A.box(x0 - 2, -14, -50, x1 + 2, -1, -6, m); A.box(x0 - 1, -32, -36, x1 + 1, -14, -18, col3('#3a4428'));
    A.cylZ(cx, -7, -104, -50, 2.3, 6, m, m); A.box(cx - 1, -1, -40, cx + 1, 5, -16, m); A.box(cx - 3, -10, -96, cx - 1.6, -8, -70, m); A.box(cx + 1.6, -10, -96, cx + 3, -8, -70, m);
    return;
  }
  if (g === 'carbine') {
    A.box(x0, -13, -4, x1, -4, 10, m); A.box(x0, -11, -36, x1, -2.5, -4, m); A.box(x0 + .5, -24, -28, x1 - .5, -11, -22, m); A.box(x0 - .5, -10.5, -56, x1 + .5, -3, -36, m);
    A.cylZ(cx, -6.5, -72, -56, 1.4, 6, m, m); A.box(cx - 2.2, -2.5, -26, cx + 2.2, 3.5, -14, m); A.box(cx - 1.5, -18, -50, cx + 1.5, -10.5, -46, m);
    return;
  }
  const long = g === 'sniper';
  A.box(x0 + .5, -14, -6, x1 - .5, -4, 9, long ? m : wd);
  A.box(x0, -11, long ? -44 : -38, x1, -2.5, -6, m);
  A.box(x0 + 1.5, -21, -12, x1 - 1.5, -11, -7, wd);
  if (!long) { A.box(x0 + 1, -22, -32, x1 - 1, -11, -26, m); A.box(x0 + 1, -27, -34, x1 - 1, -21, -29, m); A.box(x0 - .4, -10, -56, x1 + .4, -3.5, -38, wd); A.box(cx - 1.5, -3.5, -56, cx + 1.5, -1.5, -38, m); }
  else { A.box(x0 + 1, -18, -30, x1 - 1, -11, -24, m); A.box(x0 - .4, -10, -70, x1 + .4, -3, -44, m); A.cylZ(cx, 2, -42, -14, 3.3, 8, m, col3('#3a6a8a', .6)); A.box(cx - 1, -2.5, -36, cx + 1, 1, -32, m); A.box(cx - 1, -2.5, -22, cx + 1, 1, -18, m); }
  A.cylZ(cx, -6.5, long ? -112 : -80, long ? -70 : -56, 1.5, 6, m, m);
}
// Looks of everyone in the cast. Hostiles wear red armbands; the taskforce wear yellow.
const LOOKS = {
  g: { shirt: '#4a5236', pants: '#34352a', head: 'cap', hc: '#25261f', face: 'mask', fc: '#141414', band: '#c4261b', vest: 'rig', vc: '#2e3324', gun: 'ak', skin: '#9a6a46' },
  n: { shirt: '#3a4030', pants: '#2c2c26', head: 'beanie', hc: '#1c1c1a', face: 'mask', fc: '#2a2622', band: '#c4261b', vest: 'rig', vc: '#262a20', gun: 'ak', skin: '#8a5a3a' },
  x: { shirt: '#6a5236', pants: '#3a3428', head: 'headband', hc: '#b02a20', face: 'shemagh', fc: '#5a4a36', band: '#c4261b', vest: 'bandolier', gun: 'ak', skin: '#a8764f', sleeves: 'short' },
  s: { shirt: '#2b2e26', pants: '#26281f', head: 'boonie', hc: '#3d4630', face: 'shemagh', fc: '#a3241c', band: '#c4261b', vest: 'rig', vc: '#20231c', gun: 'sniper', skin: '#8a5a3a' },
  h: { shirt: '#30332a', pants: '#2a2b24', head: 'helmet', hc: '#2c3126', face: 'balaclava', fc: '#121212', band: '#c4261b', vest: 'plate', vc: '#3a3e32', gun: 'lmg', build: 1.18 },
  e: { shirt: '#7a6a48', pants: '#4a4232', head: 'beret', hc: '#8e1c1c', face: 'shades', band: '#c4261b', vest: 'rig', vc: '#4a4030', gun: 'ak', skin: '#9a6a46', sleeves: 'short', beard: 1 },
  z: { shirt: '#4a5236', pants: '#34352a', head: 'cap', hc: '#25261f', face: 'mask', fc: '#141414', band: '#c4261b', gun: 'none', chair: 1, arms: 'relaxed', skin: '#9a6a46' },
  boss1: { shirt: '#2a2c24', pants: '#2c2e24', head: 'helmet', hc: '#3a3f2c', face: 'shemagh', fc: '#6e1712', band: '#c4261b', vest: 'bandolier', gun: 'lmg', build: 1.32, skin: '#8a5a3a', sleeves: 'short' },
  boss2: { shirt: '#161616', pants: '#2a2a26', head: 'bald', face: 'shades', band: '#c4261b', vest: 'rig', vc: '#3a2e20', gun: 'ak', build: 1.1, skin: '#a87a52', beard: 1, hair: '#1a1410' },
  lead: { shirt: '#5a6440', pants: '#4a5034', head: 'helmet', hc: '#4a5236', nvg: 1, face: 'none', band: '#f0d12a', vest: 'tf', vc: '#5f6b45', gun: 'carbine', skin: '#a8764f' },
  farmer: { shirt: '#5a7aa0', pants: '#6a6458', head: 'conical', hc: '#c8a868', arms: 'relaxed', sleeves: 'long', basket: 1, skin: '#8a5a3a' },
  woman: { shirt: '#c86a4a', pants: '#4a3a5a', sarong: '#4a3a5a', longtop: 1, head: 'tudung', hc: '#6a8ab0', arms: 'relaxed', sleeves: 'long', skin: '#b08060' },
  oldman: { shirt: '#e8e2d0', pants: '#3a5a4a', sarong: '#3a5a4a', head: 'kopiah', hc: '#f4f0e6', arms: 'relaxed', sleeves: 'short', skin: '#8a5a3a', beard: 1, hair: '#bdb6aa' },
  civup: { shirt: '#c8b890', pants: '#4a4a40', head: 'hair', arms: 'up', sleeves: 'short', skin: '#a8764f' },
  civup2: { shirt: '#7a3a5a', pants: '#3a3a4a', sarong: '#3a3a4a', longtop: 1, head: 'tudung', hc: '#d8c890', arms: 'up', sleeves: 'long', skin: '#b08060' },
  h1: { shirt: '#7a7a72', pants: '#3a3a36', head: 'hair', seat: 1, skin: '#a8764f' },
  h2: { shirt: '#e8e2d0', pants: '#3a5a4a', sarong: '#3a5a4a', head: 'hair', hair: '#c8c2b6', seat: 1, skin: '#8a5a3a', sleeves: 'short' },
  h3: { shirt: '#4a7a6a', pants: '#2a3a4a', head: 'hair', seat: 1, skin: '#b88a62', sleeves: 'short' },
  h4: { shirt: '#b8805a', pants: '#3a2a3a', sarong: '#3a2a3a', head: 'tudung', hc: '#3a5a8a', seat: 1, skin: '#b08060', sleeves: 'long' },
  h5: { shirt: '#5a4a7a', pants: '#2a2a2a', head: 'hair', long: 1, bun: 1, seat: 1, skin: '#c89a70', sleeves: 'long' },
};
const RIGS = {};       // look name -> { body, legL, legR, arms } meshes on the GPU
function rig(name) { return RIGS[name]; }

// ---------- animals (facing +X, origin on the ground) ----------
function buffaloMeshes() {
  const b = new MB(), leg = new MB(), c = col3('#3a3632'), cl = col3('#4a4540'), hn = col3('#6a6050');
  b.ball(0, 112, 0, 96, 50, 46, 12, 7, c); b.ball(52, 128, 0, 46, 42, 42, 10, 6, cl); b.ball(-58, 112, 0, 46, 44, 42, 10, 6, c);
  b.seg([82, 120, 0], [118, 104, 0], 28, 22, 8, c); b.ball(136, 98, 0, 26, 22, 19, 10, 6, cl); b.ball(156, 88, 0, 15, 13, 14, 8, 5, col3('#2a2622'));
  for (const s of [-1, 1]) { b.seg([132, 116, s * 12], [126, 124, s * 40], 6, 5, 6, hn); b.seg([126, 124, s * 40], [104, 128, s * 58], 5, 4, 6, hn); b.seg([104, 128, s * 58], [92, 140, s * 50], 4, 1.5, 6, hn); b.box(122, 104, s * 18 - 4, 130, 112, s * 26 + 4, c); }
  for (const s of [-1, 1]) b.box(146, 100, s * 9 - 2, 149, 104, s * 9 + 2, col3('#0a0a0a'));
  b.seg([-104, 126, 0], [-112, 66, 0], 3, 2.5, 5, c); b.ball(-113, 60, 0, 4, 9, 4, 6, 4, col3('#1a1816'));
  leg.seg([0, 0, 0], [2, -46, 0], 12, 9, 6, c); leg.seg([2, -46, 0], [0, -76, 0], 8, 7, 6, c); leg.box(-8, -82, -7, 8, -74, 7, col3('#151412'));
  return { body: b, leg };
}
function chickenMesh(col) {
  const m = new MB(), c = col3(col);
  m.ball(0, 22, 0, 13, 11, 10, 8, 5, c); m.ball(-12, 30, 0, 6, 11, 4, 6, 4, col3(col, 0, .7)); m.ball(11, 34, 0, 5.5, 6, 5, 6, 4, c);
  m.box(10, 38, -1, 14, 43, 1, col3('#c8281c')); m.box(15, 33, -1.2, 20, 35.5, 1.2, col3('#e8a020')); m.box(13, 28, -1, 15, 31, 1, col3('#c8281c'));
  for (const s of [-1, 1]) m.seg([0, 12, s * 4], [1, 0, s * 4], 1, 1, 4, col3('#d89020'));
  return m;
}
function monkeyMesh() {
  const m = new MB(), c = col3('#7a6a55'), f = col3('#c89080');
  m.ball(0, 28, 0, 14, 20, 12, 8, 6, c); m.ball(0, 54, -3, 10, 10, 9, 8, 6, c); m.box(-6, 48, -12.5, 6, 57, -9, f);
  for (const x of [-3, 3]) m.box(x - 1.5, 53, -13, x + 1.5, 55, -12.4, col3('#1a1410')); for (const s of [-1, 1]) m.ball(s * 10, 56, -2, 3, 4, 2, 6, 4, f);
  for (const s of [-1, 1]) { m.seg([s * 12, 40, -2], [s * 14, 16, -10], 3.6, 3, 5, c); m.seg([s * 9, 12, -4], [s * 12, 4, -16], 5, 4, 5, c); }
  m.seg([0, 12, 10], [4, -10, 18], 2.4, 2, 5, c); m.seg([4, -10, 18], [-2, -30, 14], 2, 1.6, 5, c);
  return m;
}

// ---------- things that fly, get thrown, or get picked up ----------
function droneMesh(white) {
  const m = new MB(), bd = col3(white ? '#d8dcd8' : '#1e2024'), ar = col3(white ? '#8a8e8a' : '#2a2c30');
  m.box(-15, -5, -15, 15, 6, 15, bd, { bottom: true }); m.ball(0, 6, 0, 12, 6, 12, 8, 4, bd, true);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { m.seg([x * 10, 0, z * 10], [x * 38, 3, z * 38], 2.6, 2.4, 5, ar); m.cyl(x * 38, 0, 8, z * 38, 6, 6, 8, ar); }
  m.ball(0, -10, -9, 7, 7, 7, 8, 5, col3('#0a0a0a')); m.cylZ(0, -10, -17, -14, 3.6, 8, col3('#0a0a0a'), col3('#3a6a9a', .7));
  m.ball(-12, -2, -16, 2.2, 2.2, 2.2, 6, 4, col3('#ff3020', 1)); m.ball(12, -2, -16, 2.2, 2.2, 2.2, 6, 4, col3('#30ff60', 1));
  return m;
}
function rotorMesh() { const m = new MB(), g = AT('blob'); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.quad([x * 38 - 26, 9, z * 38 - 26], [x * 38 + 26, 9, z * 38 - 26], [x * 38 + 26, 9, z * 38 + 26], [x * 38 - 26, 9, z * 38 + 26], UPN, [.7, .7, .7, .3], g); return m; }
function cctvMesh() {
  const m = new MB(), w = col3('#d8d8d2'), d = col3('#2a2a2a');
  m.box(-8, -7, -24, 8, 7, 8, w, { bottom: true }); m.box(-10, 7, -28, 10, 9, 8, w); m.cylZ(0, 0, -25, -24, 5, 10, d, col3('#22384a', .5));
  m.box(-2, -2, 8, 2, 2, 22, d); m.box(-6, -10, 20, 6, 10, 24, d);
  return m;
}
function ledMesh() { const m = new MB(); m.ball(5, 4, -24.5, 1.8, 1.8, 1.8, 6, 4, col3('#ffffff', 1)); return m; }
function grenadeMesh() { const m = new MB(), c = col3('#3e4a2a'); m.ball(0, 0, 0, 7, 8, 7, 8, 5, c); m.box(-1.5, 6, -1.5, 1.5, 11, 1.5, col3('#8a8a80')); m.box(1.5, 2, -1, 3.5, 11, 1, col3('#8a8a80')); return m; }
function molotovMesh() { const m = new MB(), g = col3('#2a6a3a', .2); m.cyl(0, -14, 6, 0, 7, 7, 8, g, g); m.cyl(0, 6, 14, 0, 6, 2.5, 8, g); m.box(-2, 13, -2, 2, 20, 2, col3('#d8c8a0')); return m; }
function crateMesh() {   // weapon pickup: a green ammo crate; the bands take the weapon's colour
  const m = new MB(), uv = T('crate'); m.box(-42, -30, -30, 42, 30, 30, col3('#ffffff'), { front: uv, side: col3('#4a5a32'), top: col3('#5a6a3a'), bottom: true });
  const band = col3('#ffffff', .9); for (const x of [-34, 26]) m.box(x, -31, -31, x + 8, 31, 31, band, { bottom: true });
  return m;
}
function targetMesh() {  // lobby: a paper target on a stake
  const m = new MB(); m.box(-3, 0, 2, 3, 120, 8, col3('#6a5034')); m.box(-40, 0, -10, 40, 6, 20, col3('#5a4430'));
  m.quad([-34, 60, 0], [34, 60, 0], [34, 196, 0], [-34, 196, 0], FRN, WHT, T('target'));
  m.quad([34, 60, 1], [-34, 60, 1], [-34, 196, 1], [34, 196, 1], [0, 0, 1], col3('#c8c0a8'));
  return m;
}
// the yellow tour bus: faces away from the camera (+Z), origin on the ground at its middle
function busMesh() {
  const m = new MB(), y = col3('#f2b81c'), dk = col3('#1a1c1e'), side = T('busSide');
  m.box(-125, 40, -560, 125, 320, 560, WHT, { front: T('busBack'), side: y, top: col3('#f4f0e6') });
  m.quad([-125.5, 40, 560], [-125.5, 40, -560], [-125.5, 320, -560], [-125.5, 320, 560], [-1, 0, 0], WHT, side);
  m.quad([125.5, 40, -560], [125.5, 40, 560], [125.5, 320, 560], [125.5, 320, -560], [1, 0, 0], WHT, side);
  m.box(-128, 30, -570, 128, 52, -556, dk); m.box(-128, 30, 556, 128, 52, 570, dk);
  for (const z of [-380, 380]) for (const x of [-128, 108]) m.cylX(x, x + 20, 46, z, 46, 12, dk, col3('#6a6a6a'));
  for (const x of [-100, 76]) m.box(x, 88, -563, x + 24, 108, -560, col3('#ff3020', .9));
  m.box(-114, 168, 560, 114, 300, 563, col3('#22303a', .08)); m.box(-4, 168, 561, 4, 300, 564, col3('#c89a14')); m.box(-116, 302, 559, 116, 318, 563, col3('#141414')); m.box(-50, 58, 560, 50, 112, 562.5, col3('#2a2a2a')); for (const x of [-104, 74]) m.box(x, 78, 560, x + 30, 100, 564, col3('#fff4c0', .9));
  m.box(-127, 44, 372, -125.6, 300, 498, col3('#1c2226')); m.box(-128, 44, 372, -126.6, 300, 376, col3('#c89a14')); m.box(-128, 44, 494, -126.6, 300, 498, col3('#c89a14')); m.box(-128, 168, 376, -126.6, 172, 494, col3('#c89a14'));
  return m;
}

// ---------- the riot shield a player raises in cover (camera space, one unit wide) ----------
const SH_N = 12, SH_H = 1.3, SH_D = .15;
const shZ = x => SH_D * Math.cos(x * Math.PI), shTop = x => SH_H - .13 * Math.pow(Math.abs(2 * x), 5);
function shieldMeshes() {
  const X = i => -.5 + i / SH_N, nrm = x => V3.norm([-SH_D * Math.PI * Math.sin(x * Math.PI), 0, -1]), F = v => (typeof v === 'function' ? v : () => v);
  const band = (m, y0, y1, off, colf, uv, i0, i1) => {
    y0 = F(y0); y1 = F(y1);
    for (let i = i0 || 0; i < (i1 === undefined ? SH_N : i1); i++) {
      const xa = X(i), xb = X(i + 1), za = shZ(xa) - off, zb = shZ(xb) - off, xm = (xa + xb) / 2;
      m.quad([xa, y0(xa), za], [xb, y0(xb), zb], [xb, y1(xb), zb], [xa, y1(xa), za], nrm(xm), colf(xm), uv ? Atlas.part(uv, i / SH_N, 0, (i + 1) / SH_N, 1) : null);
    }
  };
  const curve = x => .62 + .38 * Math.cos(x * Math.PI), steel = (hex, e) => x => col3(hex, e, .7 + .45 * curve(x));
  const glass = new MB(), frame = new MB(), stripe = new MB(), glint = new MB();
  band(glass, .05, shTop, 0, x => { const k = curve(x); return [.5 * k, .8 * k, 1 * k, .75]; });
  band(frame, x => shTop(x) - .055, shTop, .012, steel('#4a5240', .45)); band(frame, 0, .06, .012, steel('#4a5240', .45));
  band(frame, 0, shTop, .012, steel('#4a5240', .45), null, 0, 1); band(frame, 0, shTop, .012, steel('#4a5240', .45), null, SH_N - 1, SH_N);
  band(frame, .06, .44, .006, steel('#2b3326', .4));
  for (const x of [-.36, -.12, .12, .36]) for (const y of [.11, .39]) frame.box(x - .013, y - .013, shZ(x) - .03, x + .013, y + .013, shZ(x) - .006, col3('#8a96a2', .5));
  const rub = col3('#12161b', .3), brk = col3('#6a7682', .45), zg = SH_D - .14;
  frame.box(-.17, .835, zg, .17, .885, zg + .04, rub, { bottom: true });
  for (const s of [-1, 1]) frame.box(s * .185 - .02, .81, zg, s * .185 + .02, .91, SH_D - .004, brk, { bottom: true });
  frame.box(-.15, .58, SH_D - .085, .15, .68, SH_D - .07, col3('#3b2f25', .35), { bottom: true });
  for (const s of [-1, 1]) frame.box(s * .165 - .018, .565, SH_D - .09, s * .165 + .018, .695, SH_D - .004, brk, { bottom: true });
  band(stripe, .2, .3, .0095, () => [1, 1, 1, .85]);
  band(glint, x => .62 + .55 * x, x => Math.min(shTop(x) - .06, .8 + .55 * x), .004, () => [.1, .12, .13, 1], null, 1, SH_N - 1);
  band(glint, x => .9 + .55 * x, x => Math.min(shTop(x) - .06, .95 + .55 * x), .004, () => [.06, .07, .08, 1], null, 1, SH_N - 1);
  return { glass, frame, stripe, glint };
}
function buildModels() {
  const up = mb => GL.mesh(mb);
  for (const name in LOOKS) { const L = LOOKS[name], h = buildHuman(L); RIGS[name] = { body: up(h.body), legL: up(h.legL), legR: up(h.legR), arms: up(h.arms), sy: 141 + (L.chair ? -32 : L.seat ? -80 : 0), legs: !L.chair && !L.seat, k: L.build || 1 }; }
  for (const a of ['point', 'fist']) RIGS['lead_' + a] = { arms: up(buildHuman(Object.assign({}, LOOKS.lead, { arms: a })).arms) };
  // the lead holds his rifle low in his left hand while his right hand points or signals
  const lr = new MB(); lr.seg([-21, 0, 0], [-19, -26, -6], 5.2, 4.8, 6, col3(LOOKS.lead.shirt)); lr.seg([-19, -26, -6], [-6, -38, -20], 4.8, 4.2, 6, col3(LOOKS.lead.shirt)); lr.ball(-6, -38, -21, 4.4, 4.4, 4.4, 6, 4, col3(LOOKS.lead.skin));
  lr.seg([-21.2, -3, -.5], [-21.4, -9, -.6], 6.2, 6, 6, col3(LOOKS.lead.band));
  const gm = new MB(); gunMesh(gm, 'carbine'); const tr = M4.trs(-8, -36, -10, 1, 0, -.9, .35); for (let i = 0; i < gm.d.length; i += 12) { const x = gm.d[i], y = gm.d[i + 1], z = gm.d[i + 2]; gm.d[i] = tr[0] * x + tr[4] * y + tr[8] * z + tr[12]; gm.d[i + 1] = tr[1] * x + tr[5] * y + tr[9] * z + tr[13]; gm.d[i + 2] = tr[2] * x + tr[6] * y + tr[10] * z + tr[14]; }
  lr.d.push(...gm.d); RIGS.lead_rifle = { arms: up(lr) };
  const bf = buffaloMeshes(); Models.buffalo = up(bf.body); Models.bleg = up(bf.leg);
  Models.chick = [up(chickenMesh('#8a5a2a')), up(chickenMesh('#e8e2d4')), up(chickenMesh('#2a2622'))];
  Models.monkey = up(monkeyMesh()); Models.drone = up(droneMesh(false)); Models.drone2 = up(droneMesh(true)); Models.rotor = up(rotorMesh());
  Models.cctv = up(cctvMesh()); Models.led = up(ledMesh()); Models.nade = up(grenadeMesh()); Models.molotov = up(molotovMesh());
  Models.crate = up(crateMesh()); Models.target = up(targetMesh()); Models.bus = up(busMesh());
  const cube = new MB(); cube.box(-.5, -.5, -.5, .5, .5, .5, WHT, { bottom: true }); Models.cube = up(cube);
  const sh = shieldMeshes(); Models.shGlass = up(sh.glass); Models.shFrame = up(sh.frame); Models.shStripe = up(sh.stripe); Models.shGlint = up(sh.glint);
  const q = new MB(); q.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, -1], [1, 1, 1, 1], [0, 0, 1, 1]); Models.quad = up(q);
  const fl = new MB(); fl.card([0, 0, 0], [1, 0, 0], [0, 1, 0], .5, 1, [1, 1, 1, 1], AT('flame')); Models.flame = up(fl);
  const gq = new MB(); gq.card([0, -.5, 0], [1, 0, 0], [0, 1, 0], .5, 1, [1, 1, 1, 1], AT('glow')); Models.glow = up(gq);
}
function baseTiles() {
  Atlas.add('white', 16, 16, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); });
  Atlas.add('blob', 128, 128, (c, w, h) => { c.fillStyle = rad(c, w / 2, h / 2, 2, w / 2, [0, 'rgba(0,0,0,.6)', .55, 'rgba(0,0,0,.42)', 1, 'rgba(0,0,0,0)']); c.fillRect(0, 0, w, h); });
  Atlas.add('glow', 128, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = rad(c, w / 2, h / 2, 1, w / 2, [0, '#fff', .25, '#777', 1, '#000']); c.fillRect(0, 0, w, h); });
  Atlas.add('cone', 128, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); const e = c.createLinearGradient(0, 0, w, 0); e.addColorStop(0, '#000'); e.addColorStop(.5, 'rgba(0,0,0,0)'); e.addColorStop(1, '#000'); c.fillStyle = e; c.fillRect(0, 0, w, h); });
  Atlas.add('dot', 64, 64, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); disc(c, w / 2, h / 2, w * .32, '#fff'); });
  Atlas.add('ring', 128, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, h / 2, w * .42, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(w / 2, h / 2, w * .42, 0, TAU); c.fill(); });
  Atlas.add('haz', 256, 32, (c, w, h) => stripes(c, 0, 0, w, h, '#c79a22', '#14181c', 32));
  for (const k in TILES) T(k);
}

// ---------- building blocks for the sets ----------
const W_ = { op: null, fl: null, dc: null, gw: null, cols: null };      // the set being built
function ground(uv, x0, x1, z0, z1, size, y, col) { for (let x = x0; x < x1; x += size) for (let z = z0; z < z1; z += size) W_.op.quad([x, y || 0, z], [x + size, y || 0, z], [x + size, y || 0, z + size], [x, y || 0, z + size], UPN, col || WHT, uv); }
function floorGlow(x, z, r, col, y) { W_.gw.quad([x - r, y || 2, z - r * .8], [x + r, y || 2, z - r * .8], [x + r, y || 2, z + r * .8], [x - r, y || 2, z + r * .8], UPN, col, AT('glow')); }
function wallGlow(x, y, z, r, col) { W_.gw.quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z], FRN, col, AT('glow')); }
function shadow(x0, x1, z0, z1) { W_.dc.quad([x0, 1, z0], [x1, 1, z0], [x1, 1, z1], [x0, 1, z1], UPN, [0, 0, 0, 1], AT('blob')); }
function col(x0, y0, z0, x1, y1, z1, p) { W_.cols.push([x0, y0, z0, x1, y1, z1, p || null]); }
// textured round trunk: the picture wraps once around it
function tcyl(m, cx, y0, y1, cz, r0, r1, n, c, uv) {
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2;
    m.quad([cx + Math.cos(a0) * r0, y0, cz + Math.sin(a0) * r0], [cx + Math.cos(a1) * r0, y0, cz + Math.sin(a1) * r0], [cx + Math.cos(a1) * r1, y1, cz + Math.sin(a1) * r1], [cx + Math.cos(a0) * r1, y1, cz + Math.sin(a0) * r1], [Math.cos(am), 0, Math.sin(am)], c, Atlas.part(uv, i / n, 0, (i + 1) / n, 1));
  }
}
// an upright foliage card turned `yaw` about the vertical, bottom centre at (x, y, z)
function fcard(x, y, z, w, h, yaw, key, tint) { W_.fl.card([x, y, z], [Math.cos(yaw), 0, -Math.sin(yaw)], UPN, w / 2, h, tint || WHT, AT(key)); }
function cross(x, y, z, w, h, key, yaw, tint) { fcard(x, y, z, w, h, yaw, key, tint); fcard(x, y, z, w, h, yaw + Math.PI / 2, key, tint); }
// a drooping frond from p, heading `yaw`, length L: three bent panels
function frond(p, yaw, L, droop, key, tint) {
  const dir = [Math.cos(yaw), 0, Math.sin(yaw)], side = [-Math.sin(yaw), 0, Math.cos(yaw)], wd = L * .16; let a = p, seg = 3;
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg, t1 = (i + 1) / seg, b = V3.add(p, V3.add(V3.mul(dir, L * t1), [0, L * (.25 * t1 - droop * t1 * t1), 0])), uv = Atlas.part(AT(key), t0, 0, t1, 1), n = V3.norm(cross3(V3.sub(b, a), side));
    const q = [V3.add(a, V3.mul(side, wd)), V3.add(b, V3.mul(side, wd)), V3.add(b, V3.mul(side, -wd)), V3.add(a, V3.mul(side, -wd))];
    W_.fl.quad(q[0], q[1], q[2], q[3], n[1] < 0 ? V3.mul(n, -1) : n, tint || WHT, [uv[0], uv[1], uv[2], uv[3]]); W_.fl.quad(q[1], q[0], q[3], q[2], n[1] < 0 ? n : V3.mul(n, -1), tint || WHT, [uv[2], uv[1], uv[0], uv[3]]);
    a = b;
  }
}
function tint(R, a, b) { const k = a + R() * (b - a); return [k, k * (.95 + R() * .1), k * (.9 + R() * .1), 0]; }
// a big rainforest tree: textured trunk, buttress roots, and leaf masses high up
function bigTree(R, x, z, r, h, solid, lod) {
  const op = W_.op, uv = T('bark'), c = tint(R, .75, 1.05); lod = lod || 0;
  tcyl(op, x, 0, h, z, r, r * .7, lod ? 7 : 10, c, uv);
  // buttress roots: thin flanges that flare out from the foot of the trunk with a concave edge
  if (r > 34 && lod < 2) for (let i = 0, n = lod ? 3 : 4; i < n; i++) {
    const a = i / n * TAU + R() * .8, ca = Math.cos(a), sa = Math.sin(a), L = r * (.7 + R() * .5), H = r * (1.1 + R() * .7), t = 2.5 + r * .04, px = -sa * t, pz = ca * t, cc = col3('#8a7a66', 0, .75 + R() * .25), dk = col3('#2e241a');
    const at = (d, y) => [x + ca * (r * .75 + d), y, z + sa * (r * .75 + d)], P = [at(0, 0), at(L * .38, 0), at(L, 0), at(0, H), at(L * .38, H * .26), at(L, 5)];
    const sd = (q, s) => [q[0] + px * s, q[1], q[2] + pz * s];
    for (const s of [-1, 1]) {
      const n = V3.norm([px * s, 0, pz * s]), f = s < 0 ? (a, b, c, d, u) => op.quad(a, b, c, d, n, cc, u) : (a, b, c, d, u) => op.quad(b, a, d, c, n, cc, u);
      f(sd(P[0], s), sd(P[1], s), sd(P[4], s), sd(P[3], s), Atlas.part(uv, 0, 0, .25, 1)); f(sd(P[1], s), sd(P[2], s), sd(P[5], s), sd(P[4], s), Atlas.part(uv, .25, .6, .45, 1));
    }
    op.quad(sd(P[3], -1), sd(P[3], 1), sd(P[4], 1), sd(P[4], -1), V3.norm([ca, .7, sa]), dk); op.quad(sd(P[4], -1), sd(P[4], 1), sd(P[5], 1), sd(P[5], -1), V3.norm([ca, .5, sa]), dk);
  }
  if (solid) col(x - r * .8, 0, z - r * .8, x + r * .8, h, z + r * .8, { t: 'tree' });
  if (lod < 2) for (let i = 0, n = lod ? 1 : 2 + R() * 3; i < n; i++) { const a = R() * TAU, y = h * (.45 + R() * .4); W_.op.seg([x, y, z], [x + Math.cos(a) * r * 4, y + 90 + R() * 120, z + Math.sin(a) * r * 3], r * .25, r * .12, 5, col3('#4a3c2c')); }
  for (let i = 0, n = [7, 4, 3][lod]; i < n; i++) { const a = R() * TAU, d = R() * r * 4, s = (260 + R() * 260) * (lod ? 1.25 : 1); fcard(x + Math.cos(a) * d, h - 120 + R() * 200, z + Math.sin(a) * d, s * 1.3, s, R() * TAU, 'canopy', tint(R, .55, .9)); }
  if (lod < 2 && R() < .6) { const s = 240 + R() * 200; fcard(x + (R() - .5) * 60, h * (.3 + R() * .3), z - r - 4, s * .45, s * 1.4, 0, 'vines', tint(R, .7, 1)); }
  if (R() < .5) W_.op.seg([x + r * .7, 0, z - r * .3], [x + r * .9 + (R() - .5) * 60, h * .8, z - r * .5], 3.5, 2.5, 4, col3('#5a5232'));
}
function smallTree(R, x, z, lod) {
  const h = 380 + R() * 420, r = 7 + R() * 7; W_.op.cyl(x, 0, h, z, r, r * .6, lod ? 4 : 6, col3('#5a4c3a', 0, .8 + R() * .3));
  for (let i = 0, n = lod ? 2 : 4; i < n; i++) fcard(x + (R() - .5) * 120, h - 140 + R() * 120, z + (R() - .5) * 120, 220 + R() * 120, 170 + R() * 80, R() * TAU, R() < .5 ? 'canopy' : 'shrub', tint(R, .7, 1));
}
function palm(R, x, z, h, lean, lod) {
  const op = W_.op, lx = lean || (R() - .5) * 120, lz = (R() - .5) * 60, ns = lod ? 3 : 6; let p = [x, 0, z]; lod = lod || 0;
  for (let i = 1; i <= ns; i++) { const t = i / ns, q = [x + lx * t * t, h * t, z + lz * t * t], r0 = 13 - (i - 1) * 6.6 / ns, r1 = 13 - i * 6.6 / ns; op.seg(p, q, r0, r1, lod ? 5 : 7, col3('#7a6a52', 0, .9)); p = q; }
  if (!lod) for (let i = 0; i < 4; i++) op.ball(p[0] + Math.cos(i * 1.6) * 9, p[1] - 12, p[2] + Math.sin(i * 1.6) * 9, 8, 9, 8, 6, 4, col3('#4a5a22'));
  for (let i = 0, n = [11, 8, 6][lod]; i < n; i++) frond(p, i / n * TAU + R() * .3, 230 + R() * 90, .9 + R() * .5, 'frond', tint(R, .8, 1.1));
  return p;
}
function rattan(R, x, z, s) { for (let i = 0; i < 7; i++) frond([x, 10 + R() * 30, z], i / 7 * TAU + R(), s * (.8 + R() * .4), .2 + R() * .4, 'frond', tint(R, .7, 1)); }
function banana(R, x, z) { const h = 160 + R() * 70; W_.op.cyl(x, 0, h, z, 9, 7, 6, col3('#5a7a3a')); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R(); frond([x, h, z], a, 170 + R() * 60, .5 + R() * .4, 'banana', tint(R, .8, 1.1)); } }
function fern(R, x, z, s, key) { const k = key || 'fern', ww = TILES[k][0] / TILES[k][1]; cross(x, 0, z, s * ww, s, k, R() * TAU, tint(R, .7, 1.1)); }
function bamboo(R, x, z, s) { cross(x, 0, z, s * .5, s, 'bamboo', R() * TAU, tint(R, .8, 1.05)); fcard(x, 0, z, s * .5, s, R() * TAU + .8, 'bamboo', tint(R, .8, 1.05)); }
function rock(R, x, z, s) { W_.op.ball(x, s * .35, z, s, s * .62, s * .8, 9, 6, col3('#5c6352', 0, .8 + R() * .3)); W_.op.ball(x + s * .2, s * .64, z, s * .7, s * .22, s * .6, 8, 4, col3('#3e5a2a'), true); }
function logX(x0, x1, y, z, r, moss) { W_.op.cylX(x0, x1, y, z, r, 10, col3('#5a4632', 0, .95), col3('#8a6a46')); if (moss) W_.op.box(x0 + 10, y + r * .86, z - r * .45, x1 - 10, y + r + 2, z + r * .4, col3('#3e5a26')); }
function shaft(x, z, w, h, k) { W_.gw.quad([x - w, 0, z], [x + w, 0, z], [x + w * .3 + 300, h, z], [x - w * .3 + 300, h, z], FRN, col3('#fff0c0', 1, k || .16), AT('cone')); }
// a stilt house: floor on posts, timber walls with openings in the front, a pitched roof running left-right
function stiltHut(p) {
  const op = W_.op, o = p.o, x0 = p.x0, x1 = p.x0 + p.uw, z0 = p.z, z1 = p.z + p.d, fy = o.floor, wy = fy + o.wall, t = 12, wall = T(o.tex || 'planks');
  const dark = col3('#2a1e14'), post = col3('#4a3624');
  for (const x of [x0 + 14, (x0 + x1) / 2, x1 - 14]) for (const z of [z0 + 14, z1 - 14]) op.box(x - 8, 0, z - 8, x + 8, fy, z + 8, post);
  op.box(x0 - 10, fy - 14, z0 - 10, x1 + 10, fy, z1 + 10, col3('#5a4430'), { bottom: true }); col(x0 - 10, fy - 14, z0 - 10, x1 + 10, fy, z1 + 10, p);
  const fr = (ax0, ay0, ax1, ay1) => { if (ax1 - ax0 < 1 || ay1 - ay0 < 1) return; op.box(ax0, ay0, z0, ax1, ay1, z0 + t, WHT, { front: Atlas.part(wall, (ax0 - x0) / p.uw, 1 - (ay1 - fy) / o.wall, (ax1 - x0) / p.uw, 1 - (ay0 - fy) / o.wall), side: col3('#3a2a1c'), top: col3('#3a2a1c'), bottom: true }); col(ax0, ay0, z0, ax1, ay1, z0 + t, p); };
  // front wall around the openings (columns between openings, then above/below each)
  const ops = (p.open || []).map(q => ({ x0: x0 + q.x, x1: x0 + q.x + q.w, y0: fy + q.y, y1: fy + q.y + q.h, q })).sort((a, b) => a.x0 - b.x0);
  let cx = x0; for (const q of ops) { fr(cx, fy, q.x0, wy); fr(q.x0, fy, q.x1, q.y0); fr(q.x0, q.y1, q.x1, wy); cx = q.x1; } fr(cx, fy, x1, wy);
  for (const q of ops) {
    op.box(q.x0 - 6, q.y0 - 6, z0 - 4, q.x1 + 6, q.y0, z0 + 2, dark); op.box(q.x0 - 6, q.y1, z0 - 4, q.x1 + 6, q.y1 + 6, z0 + 2, dark); op.box(q.x0 - 6, q.y0, z0 - 4, q.x0, q.y1, z0 + 2, dark); op.box(q.x1, q.y0, z0 - 4, q.x1 + 6, q.y1, z0 + 2, dark);
    op.quad([q.x0, q.y0, z0 + 150], [q.x1, q.y0, z0 + 150], [q.x1, q.y1, z0 + 150], [q.x0, q.y1, z0 + 150], FRN, col3('#07060a'));
    if (q.q.lit) { W_.gw.quad([q.x0, q.y0, z0 + 140], [q.x1, q.y0, z0 + 140], [q.x1, q.y1, z0 + 140], [q.x0, q.y1, z0 + 140], FRN, col3('#ffb060', 1, .55), AT('glow')); wallGlow((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, z0 - 6, 160, col3('#ffa050', 1, .22)); }
    if (q.q.shut) { for (let x = q.x0 + 4; x < q.x1 - 4; x += 12) op.box(x, q.y0, z0 + 4, x + 8, q.y1, z0 + 10, col3('#6a5034')); }
    if (q.q.door && fy > 40) { const sx0 = q.x0 - 10, sx1 = q.x1 + 10, n = Math.ceil(fy / 24); for (let i = 0; i < n; i++) { const y = fy - (i + 1) * fy / n, zz = z0 - 20 - i * 26; op.box(sx0, y, zz - 26, sx1, y + 6, zz, col3('#5a4430')); } op.box(sx0 - 8, 0, z0 - 26 * n - 20, sx0, fy, z0 - 20, post); op.box(sx1, 0, z0 - 26 * n - 20, sx1 + 8, fy, z0 - 20, post); }
    if (q.q.lock) { op.box((q.x0 + q.x1) / 2 - 7, q.y0 + q.q.h * .45, z0 - 8, (q.x0 + q.x1) / 2 + 7, q.y0 + q.q.h * .45 + 14, z0 - 2, col3('#b8a040', .3)); op.box(q.x0, q.y0, z0 + 2, q.x1, q.y1, z0 + 8, col3('#4a3624')); }
  }
  op.box(x0, fy, z0 + t, x0 + t, wy, z1, WHT, { side: col3('#5a4430'), sides: wall }); op.box(x1 - t, fy, z0 + t, x1, wy, z1, WHT, { side: col3('#5a4430'), sides: wall }); op.box(x0, fy, z1 - t, x1, wy, z1, col3('#4a3624'));
  col(x0, fy, z0 + t, x0 + t, wy, z1, p); col(x1 - t, fy, z0 + t, x1, wy, z1, p);
  // roof
  const ov = 60, rh = o.roofH || 170, zc = (z0 + z1) / 2, rf = T(o.roof || 'thatch'), rx0 = x0 - ov, rx1 = x1 + ov, under = col3('#1a120c');
  const fn = V3.norm([0, z1 - z0 + 2 * ov, -2 * rh]);
  op.quad([rx0, wy - 10, z0 - ov], [rx1, wy - 10, z0 - ov], [rx1, wy + rh, zc], [rx0, wy + rh, zc], fn, WHT, rf); op.quad([rx1, wy - 10, z0 - ov], [rx0, wy - 10, z0 - ov], [rx0, wy + rh, zc], [rx1, wy + rh, zc], V3.mul(fn, -1), under);
  op.quad([rx1, wy - 10, z1 + ov], [rx0, wy - 10, z1 + ov], [rx0, wy + rh, zc], [rx1, wy + rh, zc], [0, fn[1], -fn[2]], WHT, rf);
  for (const x of [x0, x1]) { op.tri([x, wy, z0], [x, wy, z1], [x, wy + rh - 8, zc], [x < x1 ? -1 : 1, 0, 0], col3('#5a4430')); op.tri([x, wy, z1], [x, wy, z0], [x, wy + rh - 8, zc], [x < x1 ? 1 : -1, 0, 0], col3('#5a4430')); }
  col(rx0, wy - 10, z0 - ov, rx1, wy + rh, z1 + ov, p);
  if (o.lamp) { const lx = o.lamp === 'r' ? x1 - 50 : x0 + 50; op.box(lx - 8, wy - 50, z0 - 22, lx + 8, wy - 30, z0 - 6, col3('#ffd9a0', 1)); wallGlow(lx, wy - 40, z0 - 26, 220, col3('#ffb060', 1, .5)); floorGlow(lx, z0 - 120, 380, col3('#ff9a50', 1, .35)); }
  shadow(x0 - 60, x1 + 60, z0 - 50, z1 + 80);
}
// ---------- cover props: where hostiles hide. w, h, d in cm; `open` = doorways and windows in the front face ----------
const PROPS = {
  log: { w: 360, h: 64, d: 64, build(p) { logX(p.x0, p.x0 + p.uw, 32, p.z + 32, 32, true); fern(srand(p.seed), p.x0 - 10, p.z + 30, 110); col(p.x0, 0, p.z, p.x0 + p.uw, 64, p.z + 64, p); shadow(p.x0 - 30, p.x0 + p.uw + 30, p.z - 20, p.z + 110); } },
  logpile: { w: 380, h: 112, d: 120, build(p) { const x0 = p.x0, x1 = x0 + p.uw; logX(x0, x1 - 20, 30, p.z + 30, 30); logX(x0 + 20, x1, 30, p.z + 90, 30); logX(x0 + 30, x1 - 40, 82, p.z + 58, 30, true); col(x0, 0, p.z, x1, 112, p.z + 120, p); shadow(x0 - 30, x1 + 30, p.z - 20, p.z + 160); } },
  rock: { w: 240, h: 110, d: 170, build(p) { const R = srand(p.seed); W_.op.ball(p.x0 + p.uw / 2, 40, p.z + 85, p.uw / 2, 74, 85, 10, 6, col3('#5c6352', 0, .9)); W_.op.ball(p.x0 + p.uw * .6, 96, p.z + 80, p.uw * .3, 20, 60, 8, 4, col3('#3e5a26'), true); fern(R, p.x0 + p.uw, p.z + 60, 120); col(p.x0 + 10, 0, p.z + 10, p.x0 + p.uw - 10, 110, p.z + 160, p); } },
  stump: { w: 110, h: 86, d: 100, build(p) { const cx = p.x0 + 55, cz = p.z + 50; tcyl(W_.op, cx, 0, 86, cz, 52, 46, 9, WHT, T('bark')); W_.op.cyl(cx, 85, 87, cz, 46, 46, 9, col3('#9a7a50'), col3('#9a7a50')); col(p.x0, 0, p.z, p.x0 + 110, 86, p.z + 100, p); } },
  trunk: { w: 120, h: 1400, d: 110, build(p) { bigTree(srand(p.seed), p.x0 + 60, p.z + 55, 58, 1500, false); col(p.x0 + 8, 0, p.z + 8, p.x0 + 112, 1500, p.z + 102, p); } },
  bunker: { w: 560, h: 116, d: 130, build(p) {
    const x0 = p.x0, x1 = x0 + p.uw; for (let i = 0; i < 3; i++) logX(x0 + (i % 2) * 14, x1 - (i % 2) * 14, 20 + i * 36, p.z + 22, 20);
    W_.op.box(x0 - 14, 0, p.z - 4, x0 + 14, 236, p.z + 24, col3('#4a3a28')); W_.op.box(x1 - 14, 0, p.z - 4, x1 + 14, 236, p.z + 24, col3('#4a3a28'));
    W_.op.box(x0 - 40, 0, p.z + 20, x0, 96, p.z + 120, WHT, { front: T('sandbags'), side: col3('#8a7a52'), top: col3('#9a8a5a') }); W_.op.box(x1, 0, p.z + 20, x1 + 40, 96, p.z + 120, WHT, { front: T('sandbags'), side: col3('#8a7a52'), top: col3('#9a8a5a') });
    logX(x0 - 30, x1 + 30, 244, p.z + 30, 16); col(x0 - 40, 0, p.z, x1 + 40, 116, p.z + 44, p); col(x0 - 40, 228, p.z + 10, x1 + 40, 260, p.z + 50, p); shadow(x0 - 80, x1 + 80, p.z - 30, p.z + 180);
  } },
  sandbags: { w: 340, h: 92, d: 70, build(p) { W_.op.box(p.x0, 0, p.z, p.x0 + p.uw, 92, p.z + 70, WHT, { front: T('sandbags'), side: col3('#8a7a52'), top: col3('#a0905e') }); col(p.x0, 0, p.z, p.x0 + p.uw, 92, p.z + 70, p); shadow(p.x0 - 30, p.x0 + p.uw + 30, p.z - 20, p.z + 110); } },
  nest: { w: 440, h: 100, d: 120, build(p) { const x0 = p.x0, x1 = x0 + p.uw; W_.op.box(x0 + 40, 0, p.z, x1 - 40, 100, p.z + 60, WHT, { front: T('sandbags'), side: col3('#8a7a52'), top: col3('#a0905e') }); W_.op.box(x0, 0, p.z + 40, x0 + 60, 90, p.z + 140, WHT, { front: T('sandbags'), side: col3('#8a7a52'), top: col3('#a0905e') }); W_.op.box(x1 - 60, 0, p.z + 40, x1, 90, p.z + 140, WHT, { front: T('sandbags'), side: col3('#8a7a52'), top: col3('#a0905e') }); col(x0, 0, p.z, x1, 100, p.z + 60, p); shadow(x0 - 30, x1 + 30, p.z - 20, p.z + 180); } },
  ridge: { w: 520, h: 116, d: 220, build(p) { const R = srand(p.seed), cx = p.x0 + p.uw / 2; W_.op.ball(cx, 0, p.z + 110, p.uw / 2, 120, 110, 12, 6, col3('#4a3a26'), true); W_.op.ball(cx, 2, p.z + 110, p.uw / 2 - 4, 118, 106, 12, 6, col3('#3a4a22', 0, .9), true); for (let i = 0; i < 6; i++) fern(R, p.x0 + R() * p.uw, p.z + 40 + R() * 80, 90 + R() * 70); W_.op.seg([p.x0 + 40, 60, p.z + 30], [p.x0 + 160, 112, p.z + 60], 7, 4, 5, col3('#4a3a28')); col(p.x0 + 20, 0, p.z + 20, p.x0 + p.uw - 20, 112, p.z + 200, p); } },
  crate: { w: 150, h: 92, d: 100, build(p) { W_.op.box(p.x0, 0, p.z, p.x0 + 150, 92, p.z + 100, WHT, { front: T('crate'), side: col3('#4a5a32'), top: col3('#5a6a3a') }); col(p.x0, 0, p.z, p.x0 + 150, 92, p.z + 100, p); shadow(p.x0 - 20, p.x0 + 170, p.z - 20, p.z + 130); } },
  drums: { w: 190, h: 125, d: 64, build(p) {
    const r = p.uw / 6, ks = ['#2f5f8f', '#a33c2e', '#4a5a32'];
    for (let i = 0; i < 3; i++) { const k = ks[(i + p.seed) % 3], cx = p.x0 + r + i * 2 * r; W_.op.cyl(cx, 0, p.uh, p.z + r, r - 2, r - 2, 12, col3(k), col3(k, 0, .7)); for (const f of [.3, .68]) W_.op.cyl(cx, p.uh * f, p.uh * f + 6, p.z + r, r, r, 12, col3(k, 0, .5)); }
    col(p.x0, 0, p.z, p.x0 + p.uw, p.uh, p.z + 2 * r, p); shadow(p.x0 - 20, p.x0 + p.uw + 20, p.z - 20, p.z + 90);
  } },
  jar: { w: 100, h: 100, d: 100, build(p) { const cx = p.x0 + 50, cz = p.z + 50; W_.op.ball(cx, 46, cz, 50, 50, 50, 12, 7, col3('#6a3a22', .05)); W_.op.cyl(cx, 86, 100, cz, 28, 30, 12, col3('#5a3020'), col3('#0a0a12')); col(p.x0 + 8, 0, p.z + 8, p.x0 + 92, 100, p.z + 92, p); } },
  woodpile: { w: 300, h: 96, d: 90, build(p) { const R = srand(p.seed); for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) { const x = p.x0 + 26 + i * 48 + (row % 2) * 22; if (x > p.x0 + p.uw - 20) continue; W_.op.cylZ(x, 14 + row * 24, p.z, p.z + 90, 13, 7, col3('#6a4a2a', 0, .8 + R() * .4), col3('#b8925a')); } col(p.x0, 0, p.z, p.x0 + p.uw, 96, p.z + 90, p); } },
  fence: { w: 380, h: 110, d: 20, build(p) { const c = col3('#9a8a52'); for (let x = p.x0; x <= p.x0 + p.uw; x += 63) W_.op.cyl(x, 0, 116, p.z + 10, 5, 5, 6, c); for (const y of [40, 92]) W_.op.cylX(p.x0, p.x0 + p.uw, y, p.z + 10, 4, 6, c); } },
  car: { w: 440, h: 142, d: 190, build(p) {
    const x0 = p.x0, x1 = x0 + p.uw, z0 = p.z, rs = T('rust'), d = col3('#0a0c0e');
    W_.op.box(x0, 22, z0, x1, 92, z0 + 190, WHT, { front: rs, side: col3('#5a3a28'), top: col3('#6a4a34') });
    W_.op.box(x0 + 110, 92, z0 + 14, x1 - 90, 142, z0 + 176, d, { top: col3('#5a3a28') }); W_.op.box(x0 + 116, 92, z0 + 8, x1 - 96, 136, z0 + 14, col3('#3a2a20'));
    for (const x of [x0 + 70, x1 - 70]) { W_.op.cylZ(x, 30, z0 - 2, z0 + 6, 30, 10, col3('#1a1a1a'), col3('#3a3a3a')); }
    col(x0, 0, z0, x1, 92, z0 + 190, p); col(x0 + 110, 92, z0 + 14, x1 - 90, 142, z0 + 176, p); shadow(x0 - 40, x1 + 40, z0 - 30, z0 + 240);
  } },
  truck: { w: 760, h: 300, d: 270, build(p) {
    const x0 = p.x0, x1 = x0 + p.uw, z0 = p.z, ar = T('armour'), g = col3('#4b5232'), dk = col3('#1a1c14');
    W_.op.box(x0, 70, z0, x1 - 210, 300, z0 + 270, WHT, { front: ar, side: g, top: col3('#5a6240') });
    W_.op.box(x1 - 210, 70, z0 + 10, x1, 250, z0 + 260, g, { top: col3('#5a6240') }); W_.op.box(x1 - 190, 180, z0 + 4, x1 - 20, 214, z0 + 10, dk);
    W_.op.box(x0 - 6, 40, z0 - 8, x1 + 10, 76, z0 + 278, dk);
    W_.op.box(x1 - 196, 150, z0 + 2, x1 - 120, 176, z0 + 10, col3('#ffcf80', 1)); W_.gw.quad([x1 - 230, 120, z0 - 2], [x1 - 90, 120, z0 - 2], [x1 - 90, 210, z0 - 2], [x1 - 230, 210, z0 - 2], FRN, col3('#ffb060', 1, .35), AT('glow'));
    for (const hx of [x1 - 12]) { W_.op.box(hx, 96, z0 + 30, hx + 14, 122, z0 + 70, col3('#fff2c0', 1)); W_.op.box(hx, 96, z0 + 200, hx + 14, 122, z0 + 240, col3('#fff2c0', 1)); }
    W_.op.box(x0 + 30, 300, z0 + 30, x0 + 34, 430, z0 + 34, col3('#2a2a2a')); W_.fl.quad([x0 + 34, 400, z0 + 32], [x0 + 130, 396, z0 + 32], [x0 + 130, 340, z0 + 32], [x0 + 34, 344, z0 + 32], FRN, col3('#b8241a'), AT('white')); W_.fl.quad([x0 + 130, 396, z0 + 33], [x0 + 34, 400, z0 + 33], [x0 + 34, 344, z0 + 33], [x0 + 130, 340, z0 + 33], [0, 0, 1], col3('#b8241a'), AT('white'));
    W_.op.cylZ(x0 - 26, 170, z0 + 60, z0 + 210, 50, 10, col3('#141414'), col3('#4a4a3a'));
    for (const x of [x0 + 110, x0 + 300, x1 - 120]) W_.op.cylZ(x, 55, z0 - 10, z0 + 40, 55, 12, col3('#141414'), col3('#4a4a3a'));
    col(x0, 0, z0, x1, 300, z0 + 270, p); shadow(x0 - 60, x1 + 60, z0 - 40, z0 + 330);
  } },
  sacks: { w: 260, h: 92, d: 110, build(p) { const R = srand(p.seed); for (let i = 0; i < 5; i++) { const x = p.x0 + 30 + (i % 3) * 90 + (i > 2 ? 45 : 0), y = i > 2 ? 64 : 24; W_.op.ball(x, y, p.z + 55, 46, 26, 50, 8, 5, col3('#d8ccb0', 0, .7 + R() * .2)); } col(p.x0, 0, p.z + 10, p.x0 + p.uw, 92, p.z + 100, p); } },
  table: { w: 220, h: 76, d: 110, build(p) { const c = col3('#5a4028'); W_.op.box(p.x0, 70, p.z, p.x0 + 220, 78, p.z + 110, c); for (const x of [p.x0 + 8, p.x0 + 202]) for (const z of [p.z + 8, p.z + 92]) W_.op.box(x, 0, z, x + 10, 70, z + 10, c); W_.op.box(p.x0, 0, p.z, p.x0 + 220, 70, p.z + 4, col3('#3a2a1a')); col(p.x0, 0, p.z, p.x0 + 220, 78, p.z + 110, p); } },
  hut: { w: 640, h: 560, d: 460, build(p) { stiltHut(p); } },
  // an inside wall of the hostage hut: woven bamboo, with doorways and windows cut in it
  wall: { w: 700, h: 380, d: 16, build(p) {
    const x0 = p.x0, x1 = x0 + p.uw, z0 = p.z, H = p.uh, uv = T('weave'), dark = col3('#2a1e14');
    const fr = (ax0, ay0, ax1, ay1) => { if (ax1 - ax0 < 1 || ay1 - ay0 < 1) return; W_.op.box(ax0, ay0, z0, ax1, ay1, z0 + 16, WHT, { front: uv, side: dark, top: dark }); col(ax0, ay0, z0, ax1, ay1, z0 + 16, p); };
    const ops = (p.open || []).map(q => ({ x0: x0 + q.x, x1: x0 + q.x + q.w, y0: q.y, y1: q.y + q.h, q })).sort((a, b) => a.x0 - b.x0);
    let cx = x0; for (const q of ops) { fr(cx, 0, q.x0, H); fr(q.x0, 0, q.x1, q.y0); fr(q.x0, q.y1, q.x1, H); cx = q.x1; } fr(cx, 0, x1, H);
    for (const q of ops) { W_.op.box(q.x0 - 8, q.y0, z0 - 4, q.x0, q.y1, z0 + 2, dark); W_.op.box(q.x1, q.y0, z0 - 4, q.x1 + 8, q.y1, z0 + 2, dark); W_.op.box(q.x0 - 8, q.y1, z0 - 4, q.x1 + 8, q.y1 + 8, z0 + 2, dark); W_.op.quad([q.x0, q.y0, z0 + 220], [q.x1, q.y0, z0 + 220], [q.x1, q.y1, z0 + 220], [q.x0, q.y1, z0 + 220], FRN, q.q.moon ? col3('#1a2a44', .5) : col3('#060504'));
      if (q.q.moon) for (let x = q.x0 + 6; x < q.x1 - 6; x += 22) W_.op.box(x, q.y0, z0 + 6, x + 8, q.y1, z0 + 12, col3('#6a5034')); }
  } },
  shelter: { w: 520, h: 420, d: 300, build(p) {     // an open-fronted roadside stall: posts, a bench, an attap roof
    const x0 = p.x0, x1 = x0 + p.uw, z0 = p.z, z1 = z0 + p.d, c = col3('#5a4430'), rf = T('thatch');
    for (const x of [x0 + 10, x1 - 10]) for (const z of [z0 + 10, z1 - 10]) W_.op.box(x - 9, 0, z - 9, x + 9, 300, z + 9, c);
    W_.op.box(x0, 0, z1 - 14, x1, 280, z1, WHT, { front: T('planks'), side: c }); W_.op.box(x0 + 30, 0, z1 - 70, x1 - 30, 50, z1 - 20, c);
    W_.op.quad([x0 - 50, 290, z0 - 60], [x1 + 50, 290, z0 - 60], [x1 + 50, 420, z1 + 40], [x0 - 50, 420, z1 + 40], V3.norm([0, 1, -.8]), WHT, rf); W_.op.quad([x1 + 50, 290, z0 - 60], [x0 - 50, 290, z0 - 60], [x0 - 50, 420, z1 + 40], [x1 + 50, 420, z1 + 40], [0, -1, .8], col3('#1a120c'));
    W_.op.box(x0 + 20, 0, z0 + 30, x0 + 160, 84, z0 + 110, WHT, { front: T('sandbags'), side: col3('#8a7a52'), top: col3('#a0905e') });
    col(x0, 0, z1 - 14, x1, 280, z1, p); col(x0 + 20, 0, z0 + 30, x0 + 160, 84, z0 + 110, p); col(x0 - 50, 290, z0 - 60, x1 + 50, 420, z1 + 40, p); shadow(x0 - 40, x1 + 40, z0 - 40, z1 + 60);
  } },
  palm: { w: 60, h: 900, d: 60, build(p) { palm(srand(p.seed), p.x0 + 30, p.z + 30, 820 + srand(p.seed)() * 200, (p.o.lean || 0)); col(p.x0 + 14, 0, p.z + 14, p.x0 + 46, 820, p.z + 46, p); } },
  tent: { w: 460, h: 260, d: 380, build(p) {
    const x0 = p.x0, x1 = x0 + p.uw, z0 = p.z, z1 = z0 + p.d, zc = (z0 + z1) / 2, cv = T('canvasTent'), g = col3('#3e4a2e');
    W_.op.quad([x0, 0, z0], [x1, 0, z0], [x1, 260, zc], [x0, 260, zc], V3.norm([0, .7, -1]), WHT, cv); W_.op.quad([x1, 0, z1], [x0, 0, z1], [x0, 260, zc], [x1, 260, zc], V3.norm([0, .7, 1]), WHT, cv);
    for (const x of [x0, x1]) { W_.op.tri([x, 0, z0], [x, 0, z1], [x, 260, zc], [x < x1 ? -1 : 1, 0, 0], g); W_.op.tri([x, 0, z1], [x, 0, z0], [x, 260, zc], [x < x1 ? 1 : -1, 0, 0], g); }
    W_.op.tri([x0 + p.uw * .35, 0, z0 - 1], [x0 + p.uw * .65, 0, z0 - 1], [x0 + p.uw * .5, 120, z0 + 30], FRN, col3('#0a0c08'));
    col(x0, 0, z0, x1, 200, z1, p); shadow(x0 - 50, x1 + 50, z0 - 40, z1 + 40);
  } },
};
for (const k of ['g', 's', 'h', 'e', 'x', 'n']) if (!LOOKS[k]) throw new Error('look ' + k);
