// ---------- new places and things for the full mission ----------
// The C-130 and the sky over the jungle, the coast (speedboat landing and the ending on the beach), the getaway road
// (a loop of jungle road the bus drives along for ever), and the moving pieces: ramp doors, parachutes, the speedboat,
// the grass-bush camouflage, chains and padlocks, enemy cars, rockets, jets, helicopters, navy ships, the bus from inside.

Object.assign(TILES, { water: [256, 256], sand: [256, 256], canopyTop: [256, 256], cloud: [256, 128], quilt: [256, 256] });
Object.assign(PAINT, {
  water(c, w, h, R) {
    c.fillStyle = lin(c, 0, 0, 0, h, [0, '#2a8aa0', 1, '#1f7590']); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, l = 20 + R() * 60; c.strokeStyle = 'rgba(190,240,250,' + (.12 + R() * .25) + ')'; c.lineWidth = 1.5 + R() * 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 4, x + l, y); c.stroke(); }
    speckle(c, w, h, R, 120, ['rgba(255,255,255,.35)', 'rgba(20,70,90,.35)'], 1, 3);
  },
  sand(c, w, h, R) {
    c.fillStyle = '#dcc79a'; c.fillRect(0, 0, w, h);
    speckle(c, w, h, R, 1400, ['#c8b07e', '#e8d6ac', '#b89c6a', '#f0e2c0'], 1, 3);
    for (let i = 0; i < 14; i++) { const y = R() * h; c.strokeStyle = 'rgba(150,120,70,.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * .05 + i) * 4); c.stroke(); }
  },
  canopyTop(c, w, h, R) {
    c.fillStyle = '#1e3a1c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = R() * w, y = R() * h, r = 10 + R() * 26, g = ['#2f5a2a', '#3a6a30', '#274d24', '#46783a', '#335f2c'][(R() * 5) | 0];
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { disc(c, x + dx, y + dy, r, g); disc(c, x + dx - r * .3, y + dy - r * .3, r * .55, 'rgba(140,190,90,.25)'); }
    }
  },
  cloud(c, w, h, R) {
    for (let i = 0; i < 16; i++) { const x = w * (.18 + R() * .64), y = h * (.35 + R() * .35), r = h * (.18 + R() * .22); c.fillStyle = rad(c, x, y, 1, r, [0, 'rgba(255,255,255,.9)', .6, 'rgba(250,252,255,.55)', 1, 'rgba(250,252,255,0)']); c.fillRect(x - r, y - r, r * 2, r * 2); }
  },
  quilt(c, w, h, R) {
    c.fillStyle = '#59603f'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(30,34,20,.55)'; c.lineWidth = 2;
    for (let i = -h; i < w + h; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); }
    speckle(c, w, h, R, 300, ['rgba(255,255,255,.06)', 'rgba(0,0,0,.12)'], 1, 3);
    for (let y = 12; y < h; y += 64) for (let x = 12; x < w; x += 64) disc(c, x, y, 2.5, '#2a2e1e');
  },
});

// more people: taskforce teammates, three more seated hostages, and hostages on their feet (running, boarding)
Object.assign(LOOKS, {
  tf: Object.assign({}, LOOKS.lead, { nvg: 0, shirt: '#55603c', vc: '#5a6640' }),
  tf2: Object.assign({}, LOOKS.lead, { nvg: 0, head: 'boonie', hc: '#5a6440', shirt: '#4e5838', skin: '#8a5a3a' }),
  h6: { shirt: '#3a6a9a', pants: '#2a2a2a', head: 'hair', seat: 1, skin: '#9a6a46', sleeves: 'short' },
  h7: { shirt: '#d8c87a', pants: '#4a3a2a', head: 'kopiah', hc: '#1a1a1a', seat: 1, skin: '#a8764f', sleeves: 'long', beard: 1, hair: '#2a2420' },
  h8: { shirt: '#9a4a4a', pants: '#2a2a36', sarong: '#4a2a3a', head: 'tudung', hc: '#c8a878', seat: 1, skin: '#c89a70', sleeves: 'long' },
  hr1: { shirt: '#7a7a72', pants: '#3a3a36', head: 'hair', skin: '#a8764f', arms: 'relaxed' },
  hr2: { shirt: '#e8e2d0', pants: '#3a5a4a', head: 'hair', hair: '#c8c2b6', skin: '#8a5a3a', sleeves: 'short', arms: 'relaxed' },
  hr3: { shirt: '#b8805a', pants: '#3a2a3a', sarong: '#3a2a3a', head: 'tudung', hc: '#3a5a8a', skin: '#b08060', sleeves: 'long', arms: 'relaxed' },
  hr4: { shirt: '#5a4a7a', pants: '#2a2a2a', head: 'hair', long: 1, bun: 1, skin: '#c89a70', sleeves: 'long', arms: 'relaxed' },
});
const HOSTAGE_LOOKS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8'], RUN_LOOKS = ['hr1', 'hr2', 'hr3', 'hr4'];

LIGHT.c130in = { sun: V3.norm([-.3, .8, .5]), sunCol: [.55, .3, .25], amb: [.42, .16, .14], fog: [.62, .76, .9], fogK: .00002 };
LIGHT.c130go = { sun: V3.norm([-.3, .8, .5]), sunCol: [.45, .65, .4], amb: [.2, .34, .2], fog: [.62, .76, .9], fogK: .00002 };
LIGHT.sky = { sun: V3.norm([-.4, .75, .5]), sunCol: [1, .95, .82], amb: [.42, .5, .58], fog: [.66, .79, .9], fogK: .00003 };
LIGHT.coast = { sun: V3.norm([-.45, .75, -.5]), sunCol: [1, .94, .8], amb: [.5, .56, .62], fog: [.72, .84, .93], fogK: .00006 };
LIGHT.chase = { sun: V3.norm([-.5, .5, .7]), sunCol: [1, .82, .6], amb: [.58, .52, .52], fog: [.86, .72, .6], fogK: .00033 };
LIGHT.c130 = LIGHT.c130in;
// the coast before dawn, for the searchlight run in; it brightens to LIGHT.coast as the boat lands
LIGHT.predawn = { sun: V3.norm([-.45, .75, -.5]), sunCol: [.22, .27, .42], amb: [.14, .18, .3], fog: [.09, .13, .22], fogK: .00009 };

Object.assign(THEMES, {
  c130: {
    pf: [.05, .3],
    sky(c, R) {
      c.fillStyle = lin(c, 0, 0, 0, HZ, [0, '#2f6fb8', .6, '#7fb2e0', 1, '#cfe2f2']); c.fillRect(0, 0, VW, HZ + 4);
      c.fillStyle = rad(c, 520, 90, 10, 420, [0, 'rgba(255,252,230,.95)', .2, 'rgba(255,248,220,.4)', 1, 'rgba(255,248,220,0)']); c.fillRect(0, 0, VW, HZ);
      for (let i = 0; i < 18; i++) { const y = 150 + R() * 280, w = 300 + R() * 700; c.fillStyle = 'rgba(255,255,255,' + (.15 + R() * .25) + ')'; rr(c, R() * VW - w / 2, y, w, 10 + R() * 20, 10); c.fill(); }
    },
    far(c, W, R) { c.fillStyle = lin(c, 0, HZ - 40, 0, VH, [0, 'rgba(160,190,200,0)', .06, 'rgba(150,180,170,.95)', .25, '#7f9e7c', 1, '#4d6e45']); c.fillRect(0, HZ - 40, W, VH - HZ + 40); for (let i = 0; i < 260; i++) { const y = HZ + 20 + Math.pow(R(), 1.6) * (VH - HZ), x = R() * W; disc(c, x, y, 2 + (y - HZ) * .04 * (.6 + R()), 'rgba(40,70,40,' + (.15 + (y - HZ) / (VH - HZ) * .35) + ')'); } },
  },
  coast: {
    pf: [.12, .4],
    sky(c, R) {
      c.fillStyle = lin(c, 0, 0, 0, HZ, [0, '#3f86c8', .6, '#8ec0e6', 1, '#d6ecf6']); c.fillRect(0, 0, VW, HZ + 4);
      c.fillStyle = rad(c, 1600, 70, 10, 480, [0, 'rgba(255,252,230,.95)', .2, 'rgba(255,248,220,.35)', 1, 'rgba(255,248,220,0)']); c.fillRect(0, 0, VW, HZ);
      for (let i = 0; i < 22; i++) { const x = R() * VW, y = 60 + R() * 300, r = 30 + R() * 70; for (let k = 0; k < 5; k++) disc(c, x + (R() - .5) * r * 2.4, y + (R() - .5) * r * .5, r * (.5 + R() * .5), 'rgba(255,255,255,' + (.55 + R() * .3) + ')'); }
    },
    far(c, W, R) {
      c.fillStyle = '#4f7a5a'; c.beginPath(); c.moveTo(0, HZ); for (let x = 0; x <= W; x += 20) c.lineTo(x, HZ - 170 - 90 * Math.sin(x * .0016 + 1) - 40 * Math.sin(x * .006)); c.lineTo(W, HZ); c.fill();
      treeLine(c, W, HZ, 70, 160, '#3c6644', R); treeLine(c, W, HZ, 30, 90, '#2f5638', R, 'palm');
      c.fillStyle = lin(c, 0, HZ - 120, 0, HZ + 6, [0, 'rgba(184,214,236,0)', 1, 'rgba(184,214,236,.75)']); c.fillRect(0, HZ - 120, W, 126);
    },
  },
  chase: {
    pf: [.12, .4],
    sky(c, R) {
      c.fillStyle = lin(c, 0, 0, 0, HZ, [0, '#5a7ab8', .5, '#e0a088', .85, '#ffd09a', 1, '#ffe8c0']); c.fillRect(0, 0, VW, HZ + 4);
      c.fillStyle = rad(c, 1350, HZ - 60, 10, 600, [0, 'rgba(255,248,210,.95)', .15, 'rgba(255,214,150,.5)', 1, 'rgba(255,190,130,0)']); c.fillRect(0, 0, VW, HZ);
      for (let i = 0; i < 14; i++) { const y = 80 + R() * 280, w = 260 + R() * 560; c.fillStyle = 'rgba(255,' + (190 + R() * 40 | 0) + ',170,' + (.18 + R() * .2) + ')'; rr(c, R() * VW - w / 2, y, w, 8 + R() * 14, 8); c.fill(); }
    },
    far(c, W, R) {
      c.fillStyle = '#8a7a8a'; c.beginPath(); c.moveTo(0, HZ); for (let x = 0; x <= W; x += 20) c.lineTo(x, HZ - 140 - 70 * Math.sin(x * .002 + 2) - 30 * Math.sin(x * .007)); c.lineTo(W, HZ); c.fill();
      treeLine(c, W, HZ, 60, 150, '#6a5a6a', R); treeLine(c, W, HZ, 30, 90, '#5a4a58', R, 'palm');
      c.fillStyle = lin(c, 0, HZ - 100, 0, HZ + 10, [0, 'rgba(255,214,170,0)', 1, 'rgba(255,214,170,.6)']); c.fillRect(0, HZ - 100, W, 110);
    },
  },
});

// ---------- the sets ----------
const CHASE_L = 6000;          // the getaway road repeats every 60 m
const CH_ROAD = 560, CH_VERGE = 1250;     // half the width of the road, and where the jungle starts
Object.assign(SETS, {
  // inside the C-130's hold, and the jungle 60 m below the open ramp
  c130(st, R) {
    const op = W_.op, quilt = T('quilt'), Z0 = -1500, Z1 = 1100;
    const sec = [[-205, 0], [-232, 90], [-230, 190], [-192, 270], [-110, 318], [0, 332], [110, 318], [192, 270], [230, 190], [232, 90], [205, 0]];
    for (let z = Z0; z < Z1; z += 160) for (let i = 0; i < sec.length - 1; i++) {
      const [x0, y0] = sec[i], [x1, y1] = sec[i + 1], n = V3.norm([-(y1 - y0), x1 - x0, 0]);
      op.quad([x1, y1, z], [x0, y0, z], [x0, y0, z + 160], [x1, y1, z + 160], [-n[0], -n[1], 0], col3('#ffffff', 0, .95), quilt);
    }
    for (let z = Z0; z <= Z1; z += 240) for (let i = 0; i < sec.length - 1; i++) { const [x0, y0] = sec[i], [x1, y1] = sec[i + 1]; op.seg([x0 * .96, y0 * .97 + 2, z], [x1 * .96, y1 * .97 + 2, z], 5, 5, 4, col3('#3a3e2a')); }
    op.box(-205, -6, Z0, 205, 0, Z1, col3('#3c3f3a'), { top: col3('#4a4d46') });
    for (const x of [-90, -40, 40, 90]) op.box(x - 6, 0, Z0, x + 6, 5, Z1, col3('#6a6d66'));
    op.quad([-232, 0, Z0], [232, 0, Z0], [232, 332, Z0], [-232, 332, Z0], [0, 0, 1], col3('#4a5034'));
    for (const s of [-1, 1]) {                                     // canvas seats along both walls, red webbing backs
      op.box(s * 196 - 22, 44, Z0 + 100, s * 196 + 22, 52, Z1 - 120, col3('#6a2a22'));
      for (let z = Z0 + 120; z < Z1 - 140; z += 60) op.box(s * 222 - 2, 52, z, s * 222 + 2, 150, z + 44, col3('#8a3226'));
      op.box(s * 222 - 3, 150, Z0 + 100, s * 222 + 3, 156, Z1 - 120, col3('#2a2a26'));
      op.seg([s * 200, 286, Z0], [s * 200, 286, Z1], 4, 4, 5, col3('#9a9a90'));       // static lines for the jumpers' hooks
    }
    for (let z = Z0 + 200; z < Z1; z += 420) { W_.gw.quad([-40, 326, z], [40, 326, z], [40, 326, z + 60], [-40, 326, z + 60], [0, -1, 0], col3('#ff4030', 1, .8), AT('glow')); }
    // far below: unbroken jungle canopy with a brown river winding through
    const ct = T('canopyTop');
    for (let x = -24000; x < 24000; x += 4000) for (let z = -16000; z < 32000; z += 4000) op.quad([x, -8000, z], [x + 4000, -8000, z], [x + 4000, -8000, z + 4000], [x, -8000, z + 4000], UPN, tint(R, .8, 1.05), ct);
    let rx = -6000; for (let z = -16000; z < 32000; z += 1200) { const nx = rx + Math.sin(z * .0003) * 700 + 180; W_.dc.quad([rx - 300, -7998, z], [rx + 300, -7998, z], [nx + 300, -7998, z + 1200], [nx - 300, -7998, z + 1200], UPN, col3('#7a6a3e'), AT('white')); rx = nx; }
  },
  // sea for z < 0, the beach, then jungle
  coast(st, R) {
    const op = W_.op, wa = T('water'), sa = T('sand');
    for (let x = -20000; x < 20000; x += 1000) for (let z = -16000; z < 0; z += 1000) op.quad([x, 0, z], [x + 1000, 0, z], [x + 1000, 0, z + 1000], [x, 0, z + 1000], UPN, tint(R, .92, 1.04), wa);
    for (let x = -12000; x < 12000; x += 600) for (let z = 0; z < 1200; z += 600) op.quad([x, 4 + z * .02, z], [x + 600, 4 + z * .02, z], [x + 600, 4 + (z + 600) * .02, z + 600], [x, 4 + (z + 600) * .02, z + 600], UPN, z === 0 ? col3('#c0ac80') : WHT, sa);
    for (let x = -12000; x < 12000; x += 600) op.quad([x, 1.5, -60], [x + 600, 1.5, -60], [x + 600, 4, 40], [x, 4, 40], UPN, col3('#f4fbff', .4), AT('white'));     // the line of surf
    ground(T('litter'), -12000, 12000, 1200, 9000, 1000, 28);
    const clear = (x, z) => !(Math.abs(x) < 280 && z < 2600) && !(Math.abs(x - 300) < 900 && z < 1150);
    for (let x = -9000; x < 9000; x += 210 + R() * 160) { const z = 1150 + R() * 300; if (clear(x, z)) palm(R, x, z, 700 + R() * 320, (R() - .5) * 200, Math.abs(x) > 3500 ? 1 : 0); }
    scatter(R, -9000, 9000, 1400, 8000, 300, (x, z) => {
      if (!clear(x, z)) return; const q = R(), far = Math.abs(x) > 4000 || z > 5000, lod = far ? 2 : Math.abs(x) > 2200 || z > 3200 ? 1 : 0;
      if (q < .2) bigTree(R, x, z, 30 + R() * 30, 1100 + R() * 600, false, lod);
      else if (q < .38 && !far) smallTree(R, x, z, lod);
      else if (q < .5 && !far) bamboo(R, x, z, 500 + R() * 260);
      else if (q < .66 && z < 3000 && Math.abs(x) < 3000) fern(R, x, z, 100 + R() * 90, R() < .5 ? 'fern' : 'shrub');
    });
    for (const [x, z, s] of [[-1600, 300, 150], [-1900, 520, 110], [2400, 200, 170], [2750, 380, 120], [-700, -120, 70]]) rock(R, x, z, s);
  },
  // a 60 m loop of jungle road, drawn end to end as the bus drives: two lanes of red earth (CH_ROAD each side of the
  // middle), grass verges to CH_VERGE, then jungle
  chase(st, R) {
    const op = W_.op, L = CHASE_L, lat = T('laterite'), vg = T('verge'), lit = T('litter');
    for (let z = 0; z < L; z += 1000) {
      for (const x of [-CH_ROAD, 0]) op.quad([x, .6, z], [x + CH_ROAD, .6, z], [x + CH_ROAD, .6, z + 1000], [x, .6, z + 1000], UPN, WHT, lat);
      for (const s of [-1, 1]) { const a = s * CH_ROAD, b = s * CH_VERGE; op.quad([Math.min(a, b), 0, z], [Math.max(a, b), 0, z], [Math.max(a, b), 0, z + 1000], [Math.min(a, b), 0, z + 1000], UPN, tint(R, .85, 1), vg); }
      for (let x = -6000 - CH_VERGE + 1000; x < -CH_VERGE; x += 1000) op.quad([x, 0, z], [x + 1000, 0, z], [x + 1000, 0, z + 1000], [x, 0, z + 1000], UPN, tint(R, .8, 1), lit);
      for (let x = CH_VERGE; x < 6000 + CH_VERGE - 1000; x += 1000) op.quad([x, 0, z], [x + 1000, 0, z], [x + 1000, 0, z + 1000], [x, 0, z + 1000], UPN, tint(R, .8, 1), lit);
    }
    for (let z = 0; z < L; z += 260) for (const rx of [-400, -150, 150, 400]) W_.dc.quad([rx - 20, 1, z], [rx + 20, 1, z], [rx + 20, 1, z + 200], [rx - 20, 1, z + 200], UPN, [0, 0, 0, 1], AT('blob'));     // tyre ruts, two lanes
    const px = -CH_VERGE + 120; for (let z = 300; z < L; z += 1500) { op.box(px - 8, 0, z, px + 8, 760, z + 16, col3('#4a3a2a')); op.box(px - 60, 700, z + 2, px + 80, 712, z + 14, col3('#3a2e22')); op.seg([px - 40, 704, z + 8], [px - 40, 704, z + 1508], 1.5, 1.5, 3, col3('#1a1a1a')); op.seg([px + 60, 704, z + 8], [px + 60, 704, z + 1508], 1.5, 1.5, 3, col3('#1a1a1a')); }
    scatter(R, -3400, 3400, 0, L, 340, (x, z) => {
      const d = Math.abs(x); if (d < CH_VERGE + 60) return; const q = R(), lod = d < 1800 ? 0 : d < 3200 ? 1 : 2;
      if (q < .18) { if (lod < 2 || R() < .5) bigTree(R, x, z, 28 + R() * 30, 1100 + R() * 600, false, Math.max(1, lod)); }
      else if (q < .36) { if (d < 2600) smallTree(R, x, z, lod); }
      else if (q < .48) { if (d < 2800) palm(R, x, z, 720 + R() * 300, 0, lod); }
      else if (q < .58) { if (d < 3000) bamboo(R, x, z, 520 + R() * 280); }
      else if (q < .7) { if (d < 1800) fern(R, x, z, 70 + R() * 70, d < 900 ? 'grass' : R() < .5 ? 'fern' : 'shrub'); }
      else if (q < .76) { if (d < 2400) banana(R, x, z); }
    });
  },
});

// ---------- moving pieces ----------
function buildSceneModels() {
  const up = mb => GL.mesh(mb), dk = col3('#1c1e20');
  // C-130 ramp (hinged at its top edge on the floor, lies along +z when open) and the upper door (hangs from the roof)
  const ramp = new MB(); ramp.box(-200, -10, 0, 200, 0, 430, col3('#4a5034'), { top: col3('#3a3e34'), bottom: true }); for (let z = 30; z < 430; z += 50) ramp.box(-180, 0, z, 180, 4, z + 12, col3('#5a5e56')); Models.ramp = up(ramp);
  const ud = new MB(); ud.box(-226, -250, -6, 226, 0, 6, col3('#4a5034'), { bottom: true }); ud.box(-200, -240, -8, 200, -230, -6, col3('#2a2e22')); Models.upDoor = up(ud);
  const lamp = new MB(); lamp.ball(0, 0, 0, 14, 14, 6, 8, 6, col3('#ffffff', 1)); Models.lamp = up(lamp);
  // parachute: a striped dome with lines down to the jumper
  const ch = new MB(), P = (i, j, n) => { const a = i / n * TAU, ph = j / 6 * Math.PI * .42; return [Math.cos(a) * Math.sin(ph) * 340, Math.cos(ph) * 130 - 130, Math.sin(a) * Math.sin(ph) * 260]; };
  for (let j = 0; j < 6; j++) for (let i = 0; i < 16; i++) { const cc = (i & 1) ? col3('#5a6a3a') : col3('#3e4a2a'), q = [P(i, j + 1, 16), P(i + 1, j + 1, 16), P(i + 1, j, 16), P(i, j, 16)]; const n = V3.norm(V3.add(q[0], q[2])); ch.quad(q[0], q[1], q[2], q[3], n, cc); }
  for (let i = 0; i < 16; i += 2) { const e = P(i, 6, 16); ch.seg([e[0], e[1], e[2]], [0, -560, 0], .8, .8, 3, col3('#d8d4c8')); }
  Models.chute = up(ch);
  const cl = new MB(); cl.card([0, 0, 0], [1, 0, 0], [0, 1, 0], .5, 1, [1, 1, 1, 0], AT('cloud')); Models.cloudV = up(cl);
  const ch2 = new MB(); ch2.quad([-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5], UPN, [1, 1, 1, 0], AT('cloud')); ch2.quad([.5, 0, -.5], [-.5, 0, -.5], [-.5, 0, .5], [.5, 0, .5], [0, -1, 0], [1, 1, 1, 0], AT('cloud')); Models.cloudH = up(ch2);
  // rigid inflatable boat: two grey tubes meeting at the bow, a deck and a steering console. Camera sits at the stern.
  const bt = new MB(), tube = col3('#2c2f32'), seg = (a, b) => bt.seg(a, b, 26, 26, 10, tube);
  for (const s of [-1, 1]) { seg([s * 112, 46, -120], [s * 112, 48, 260]); seg([s * 112, 48, 260], [s * 70, 54, 470]); seg([s * 70, 54, 470], [0, 62, 590]); }
  bt.box(-100, 10, -120, 100, 26, 470, col3('#3a3d40'), { top: col3('#4a4e50') }); bt.box(30, 26, 150, 92, 84, 220, col3('#c8c8c0')); bt.box(32, 84, 208, 90, 104, 212, col3('#9fc4d4', .2)); bt.seg([-90, 74, 240], [-90, 74, 440], 2, 2, 4, col3('#1a1a1a')); bt.seg([90, 74, 240], [90, 74, 440], 2, 2, 4, col3('#1a1a1a'));
  Models.boat = up(bt);
  // grass-bush camouflage, in shield space (one unit wide, SH_H tall)
  const bu = new MB(), Rb = srand(77), keys = ['shrub', 'fern', 'broadleaf', 'grass', 'shrub', 'fern', 'grass', 'shrub', 'broadleaf', 'fern', 'grass'];
  keys.forEach((k, i) => { const x = -.5 + (i / (keys.length - 1)) + (Rb() - .5) * .12, ww = TILES[k][0] / TILES[k][1], hgt = .8 + Rb() * .6, a = (Rb() - .5) * .9; bu.card([x, -.1, (Rb() - .5) * .14], [Math.cos(a), 0, Math.sin(a)], UPN, hgt * ww * .5, hgt, [.55 + Rb() * .25, .7 + Rb() * .2, .45 + Rb() * .15, 0], AT(k)); });
  Models.bush = up(bu);
  // a chain link and a padlock (door chains)
  const lk = new MB(), sv = col3('#8a8c88'); lk.box(-7, -12, -1.5, -4, 12, 1.5, sv); lk.box(4, -12, -1.5, 7, 12, 1.5, sv); lk.box(-7, 9, -1.5, 7, 12, 1.5, sv); lk.box(-7, -12, -1.5, 7, -9, 1.5, sv); Models.link = up(lk);
  const pl = new MB(), br = col3('#b8902e'); pl.box(-15, -18, -6, 15, 10, 6, br, { bottom: true }); pl.box(-3, -8, -6.5, 3, 0, -6, col3('#2a2210')); for (const x of [-11, 8]) pl.box(x, 10, -2.5, x + 3, 26, 2.5, sv); pl.box(-11, 23, -2.5, 11, 26, 2.5, sv); Models.padlock = up(pl);
  // enemy vehicles, facing +z: a sedan, a pickup with gunmen in the bed, and the leader's armoured technical
  Models.sedan = up(carMesh('#5a1e1a', false)); Models.pickup = up(carMesh('#7a6a4a', true)); Models.tech = up(techMesh());
  // RPG rocket, nose along -z
  const rk = new MB(); rk.seg([0, 0, 30], [0, 0, -20], 6, 6, 8, col3('#4a5a3a')); rk.seg([0, 0, -20], [0, 0, -52], 10, 2, 8, col3('#5a6a48')); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; rk.quad([0, 0, 30], [Math.cos(a) * 18, Math.sin(a) * 18, 38], [Math.cos(a) * 18, Math.sin(a) * 18, 22], [0, 0, 14], V3.norm([-Math.sin(a), Math.cos(a), 0]), col3('#3a3a30')); }
  Models.rocket = up(rk);
  // fighter jet, nose along -z
  const jt = new MB(), gy = col3('#8a9098'), gd = col3('#5a6068');
  jt.seg([0, 0, -420], [0, 0, -260], 4, 40, 10, gy); jt.seg([0, 0, -260], [0, 0, 300], 40, 34, 10, gy); jt.ball(0, 30, -200, 22, 18, 60, 8, 6, col3('#3a4a5a', .2), true);
  for (const s of [-1, 1]) { jt.quad([0, 0, -120], [s * 330, 0, 160], [s * 330, 0, 210], [0, 0, 220], [0, 1, 0], gy); jt.quad([s * 330, -3, 160], [0, -3, -120], [0, -3, 220], [s * 330, -3, 210], [0, -1, 0], gd); jt.quad([0, 0, 180], [s * 130, 0, 300], [s * 130, 0, 330], [0, 0, 330], [0, 1, 0], gy); }
  jt.box(-2, 30, 180, 2, 170, 330, gy);
  Models.jet = up(jt);
  // helicopter: body, tail, skids; rotors are separate
  Models.heliAF = up(heliMesh('#4a5640')); Models.heliNavy = up(heliMesh('#5a6672'));
  const ro = new MB(); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, c = Math.cos(a), s = Math.sin(a); ro.quad([0, 0, 0], [c * 520 - s * 14, 0, s * 520 + c * 14], [c * 520 + s * 14, 0, s * 520 - c * 14], [0, 0, 0], UPN, col3('#1a1a1a')); }
  Models.mainRotor = up(ro);
  // navy patrol ship, bow along +z
  const sh = new MB(), hull = col3('#7a8690'), hd = col3('#5a646c');
  sh.box(-170, -40, -1000, 170, 130, 900, hull, { top: col3('#6a747c') }); sh.quad([-170, -40, 900], [170, -40, 900], [0, 140, 1300], [0, 140, 1300], [0, 0, 1], hull);
  sh.quad([0, -40, 1300], [-170, -40, 900], [-170, 130, 900], [0, 140, 1300], V3.norm([-1, 0, .4]), hull); sh.quad([170, -40, 900], [0, -40, 1300], [0, 140, 1300], [170, 130, 900], V3.norm([1, 0, .4]), hull);
  sh.box(-120, 130, -500, 120, 330, 300, hd); sh.box(-90, 330, -300, 90, 430, 200, hull); sh.box(-80, 360, 150, 80, 400, 206, col3('#2a3a48', .1)); sh.cyl(0, 430, 780, -60, 12, 6, 6, hd); sh.box(-90, 690, -70, 90, 700, -50, hd);
  sh.cyl(0, 130, 190, 560, 60, 54, 10, hd); sh.seg([0, 165, 590], [0, 175, 820], 8, 7, 6, hd); sh.box(-171, 40, -980, 171, 54, 880, col3('#2a3038'));
  Models.ship = up(sh);
  // the bus seen from inside (camera space: x right, y up, z forward); the camera sits at the front, left of the driver
  Models.busInt = up(busInteriorMesh());
  // things blocking the getaway road. Each is built from x = 0 outward along +x; the game mirrors it for the other side.
  const ft = new MB(), bark = col3('#5a4632'), leaf = [col3('#3e5a26'), col3('#4e6e2e'), col3('#2f4a1e')];
  ft.cylX(0, 660, 56, 0, 54, 12, bark, col3('#b08a5a'));                       // the trunk, lying across the road
  ft.ball(-10, 60, 0, 70, 80, 90, 8, 5, col3('#4a3a2a'));                       // the torn-up root ball at the roadside
  for (const [x, y, z, r] of [[420, 90, -60, 26], [520, 70, 70, 22], [600, 120, -20, 24]]) ft.seg([x, 50, 0], [x + 70, y + 60, z * 2], r * .4, r * .25, 6, bark);
  for (let i = 0; i < 5; i++) { const x = 560 + (i % 3) * 60, y = 100 + (i % 2) * 60, z = ((i * 71) % 240) - 120; ft.ball(x, y, z, 75, 60, 80, 8, 5, leaf[i % 3]); }
  Models.fallenTree = up(ft);
  const rp = new MB(); for (const [x, z, s, k] of [[-120, -30, 70, 0], [-40, 40, 95, 1], [60, -20, 110, 2], [140, 50, 75, 0], [0, -90, 60, 1], [-160, 60, 55, 2]]) { rp.ball(x, s * .55, z, s, s * .75, s * .85, 9, 6, col3(['#6e6a62', '#5e5a52', '#7a7468'][k])); rp.ball(x + s * .3, s * .3, z + s * .4, s * .45, s * .3, s * .4, 7, 4, col3('#4e4a44')); }
  Models.rockPile = up(rp);
  const rb = new MB(), drum = ['#a33c2e', '#2f5f8f', '#a33c2e', '#4a5a32'];
  for (let i = 0; i < 4; i++) { const cx = 40 + i * 70, cz = i % 2 ? 40 : -30; rb.cyl(cx, 0, 120, cz, 32, 32, 12, col3(drum[i]), col3(drum[i], 0, .7)); rb.cyl(cx, 40, 46, cz, 34, 34, 12, col3(drum[i], 0, .5)); rb.cyl(cx, 84, 90, cz, 34, 34, 12, col3(drum[i], 0, .5)); }
  for (const x of [320, 470]) { rb.box(x - 8, 0, -30, x + 8, 110, -18, col3('#3a2e22')); rb.box(x - 8, 0, 18, x + 8, 110, 30, col3('#3a2e22')); }
  for (let i = 0; i < 6; i++) rb.box(290 + i * 33, 110, -8, 290 + (i + 1) * 33, 140, 8, col3(i % 2 ? '#e8e2d0' : '#c4261b'));      // a red and white barrier plank
  rb.box(-10, 0, 60, 300, 70, 120, WHT, { front: T('sandbags'), side: col3('#8a7a52'), top: col3('#a0905e') });
  Models.roadblock = up(rb);
  const wh = new MB(), wd = col3('#161616'); for (let i = 0; i < 16; i++) { const a0 = i / 16 * TAU, a1 = (i + 1) / 16 * TAU, P = a => [Math.cos(a) * 30, Math.sin(a) * 30, 0]; wh.seg(P(a0), P(a1), 3.2, 3.2, 4, wd); }
  wh.seg([-28, 0, 0], [28, 0, 0], 2.6, 2.6, 4, wd); wh.seg([0, 0, 0], [0, -28, 0], 2.6, 2.6, 4, wd); wh.ball(0, 0, 0, 7, 7, 4, 8, 4, col3('#2a2a2a')); Models.busWheel = up(wh);
  const glass = new MB(); glass.quad([-140, -50, 246], [140, -50, 246], [140, 60, 250], [-140, 60, 250], [0, 0, -1], col3('#a8c8d0')); Models.busGlass = up(glass);
  const ws = new MB(); ws.box(-6, -8, -6, 6, 8, 6, col3('#ffffff', 1)); Models.spark = up(ws);
}
function carMesh(body, bed) {
  const m = new MB(), b = col3(body), dk = col3('#1a1c1e'), gl = col3('#1e2a30', .05);
  m.box(-95, 40, -250, 95, 105, 250, b, { top: b, front: null });
  if (bed) { m.box(-95, 105, 40, 95, 210, 250, b); m.box(-90, 205, 60, 90, 215, 240, gl); m.box(-95, 105, -250, -86, 150, 40, b); m.box(86, 105, -250, 95, 150, 40, b); m.box(-95, 105, -250, 95, 150, -241, b); }
  else { m.box(-88, 105, -140, 88, 175, 120, b); m.box(-84, 110, -150, 84, 170, -140, gl); m.box(-84, 110, 120, 84, 170, 130, gl); m.box(-89, 112, -120, -88, 168, 100, gl); m.box(88, 112, -120, 89, 168, 100, gl); }
  for (const z of [-170, 170]) for (const x of [-98, 78]) m.cylX(x, x + 20, 40, z, 40, 10, dk, col3('#5a5a5a'));
  for (const x of [-80, 50]) { m.box(x, 70, -252, x + 30, 86, -250, col3('#ff3020', .9)); m.box(x, 70, 250, x + 30, 86, 252, col3('#fff4c0', .9)); }
  m.box(-96, 60, -252, 96, 66, -250, col3('#b8241a'));       // a red stripe: hostile
  return m;
}
function techMesh() {
  const m = carMesh('#4a4a36', true), ar = col3('#3a3a2c'), dk = col3('#1a1a16');
  m.box(-100, 40, -256, 100, 150, -250, ar); m.box(-101, 60, -240, -96, 150, 240, ar); m.box(96, 60, -240, 101, 150, 240, ar);
  m.box(-90, 150, -250, 90, 176, -240, ar); m.box(-50, 176, -248, 50, 184, -244, col3('#b8241a'));
  m.cyl(0, 150, 212, -150, 7, 7, 6, dk); m.box(-20, 208, -190, 20, 238, -110, dk); m.seg([0, 224, -190], [0, 224, -330], 4, 4, 6, dk); m.box(-34, 194, -176, 34, 232, -169, ar);
  return m;
}
function heliMesh(c) {
  const m = new MB(), b = col3(c), dk = col3('#1a1c1e');
  m.ball(0, 0, 0, 130, 120, 260, 10, 8, b); m.ball(0, 30, -170, 100, 80, 110, 8, 6, col3('#2a3a48', .15), false);
  m.seg([0, 20, 200], [0, 60, 760], 40, 16, 8, b); m.box(-2, 60, 700, 2, 200, 790, b);
  for (const s of [-1, 1]) { m.seg([s * 90, -170, -180], [s * 90, -170, 200], 6, 6, 5, dk); m.seg([s * 80, -110, -80], [s * 90, -170, -100], 4, 4, 4, dk); m.seg([s * 80, -110, 100], [s * 90, -170, 120], 4, 4, 4, dk); }
  m.cyl(0, 110, 140, 0, 20, 14, 6, dk);
  return m;
}
function busInteriorMesh() {
  const m = new MB(), pil = col3('#c9c2a8'), hd = col3('#b0a890'), dash = col3('#262626'), dk = col3('#141414'), rail = col3('#d0d0c8');
  // header above the windshield and the pillars either side of it
  m.quad([-260, 52, 230], [260, 52, 230], [260, 110, 230], [-260, 110, 230], [0, 0, -1], hd);
  m.quad([-260, 46, 228], [260, 46, 228], [260, 54, 228], [-260, 54, 228], [0, 0, -1], dk);
  for (const s of [-1, 1]) {
    const x0 = s * 122, x1 = s * 142, xa = Math.min(x0, x1), xb = Math.max(x0, x1);
    m.quad([xa - s * 4, -110, 240], [xb - s * 4, -110, 240], [xb, 60, 226], [xa, 60, 226], [0, 0, -1], pil);
    // side window: sill and top rail running back along the side, a frame post further back
    const xs = s * 250;
    m.quad([Math.min(xs, s * 140), -22, 236], [Math.max(xs, s * 140), -22, 236], [Math.max(xs, s * 140), -14, 236], [Math.min(xs, s * 140), -14, 236], [0, 0, -1], pil);
    m.seg([s * 138, -18, 236], [s * 230, -18, 120], 3, 3, 4, pil); m.seg([s * 138, 48, 230], [s * 230, 50, 120], 4, 4, 4, hd);
    m.seg([s * 205, -60, 160], [s * 205, 70, 150], 6, 6, 4, pil);
    m.box(s * 250 - 60, -120, 150, s * 250 + 60, -40, 200, col3('#7a2a22'));       // a seat back in the corner
  }
  // dashboard across the bottom with a big wheel on the right (right-hand drive)
  m.quad([-260, -110, 214], [260, -110, 214], [260, -66, 238], [-260, -66, 238], V3.norm([0, .5, -1]), dash);
  m.quad([-260, -66, 238], [260, -66, 238], [260, -60, 250], [-260, -60, 250], [0, 1, 0], col3('#3a3a3a'));
  m.seg([100, -120, 240], [100, -70, 226], 4, 4, 5, dk);     // steering column
  // grab rail along the roof and a mirror
  for (const s of [-1, 1]) m.seg([s * 160, 92, 120], [s * 160, 92, 240], 2.5, 2.5, 4, rail);
  m.box(-15, 38, 222, 15, 46, 225, col3('#2a2e30')); m.box(-13.5, 39, 221.6, 13.5, 45, 222, col3('#8a9aa8', .25)); m.box(-1.5, 46, 224, 1.5, 54, 226, dk);
  return m;
}
const _buildModels0 = buildModels;
buildModels = function () { _buildModels0(); buildSceneModels(); };
