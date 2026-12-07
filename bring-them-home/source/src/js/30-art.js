// ---------- drawing helpers ----------
function rr(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) { c.roundRect(x, y, w, h, r); return; }
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function stripes(c, x, y, w, h, a, b, step) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = b;
  for (let i = -h - step; i < w + h; i += step * 2) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + step, y + h); c.lineTo(x + i + step + h, y); c.lineTo(x + i + h, y); c.closePath(); c.fill(); }
  c.restore();
}
function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]); return g; }
function rad(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]); return g; }
function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
function txt(c, s, x, y, font, col, align, base) { c.font = font; c.fillStyle = col; c.textAlign = align || 'left'; c.textBaseline = base || 'alphabetic'; c.fillText(s, x, y); }
function mk(w, h) { const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h); return [cv, cv.getContext('2d')]; }
const HAZ = '#e3b22b', HAZ2 = '#17181a';
// a colour picked between two hex colours, as css
function mixc(a, b, t) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = s => Math.round(((A >> s) & 255) + (((B >> s) & 255) - ((A >> s) & 255)) * t); return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; }
function leaf(c, x, y, len, wid, an, col) { c.save(); c.translate(x, y); c.rotate(an); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .45, -wid, len, 0); c.quadraticCurveTo(len * .45, wid, 0, 0); c.fillStyle = col; c.fill(); c.restore(); }
function speckle(c, w, h, R, n, cols, s0, s1) { for (let i = 0; i < n; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + R() * (s1 - s0); c.fillRect(R() * w, R() * h, s, s); } }

// ---------- painted surfaces for the 3D sets. Each one is painted once into the shared texture atlas. ----------
// Foliage pictures have transparent backgrounds; the renderer cuts them out leaf by leaf.
const PAINT = {
  bark(c, w, h, R) {
    c.fillStyle = lin(c, 0, 0, w, 0, [0, '#2a2118', .3, '#5a4a36', .55, '#6b5a43', 1, '#2c231a']); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, l = 30 + R() * 140; c.fillStyle = R() < .5 ? 'rgba(20,14,8,.35)' : 'rgba(150,130,100,.16)'; c.fillRect(x, y, 2 + R() * 3, l); }
    for (let i = 0; i < 26; i++) { c.fillStyle = R() < .6 ? 'rgba(170,180,140,.28)' : 'rgba(200,200,190,.22)'; c.beginPath(); c.ellipse(R() * w, R() * h, 4 + R() * 12, 3 + R() * 8, 0, 0, TAU); c.fill(); }
    c.fillStyle = lin(c, 0, h * .7, 0, h, [0, 'rgba(60,110,40,0)', 1, 'rgba(60,110,40,.7)']); c.fillRect(0, h * .7, w, h * .3);
  },
  palmbark(c, w, h, R) {
    c.fillStyle = lin(c, 0, 0, w, 0, [0, '#4d4234', .4, '#8a7a62', 1, '#45392b']); c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 9 + R() * 6) { c.fillStyle = 'rgba(30,22,14,.45)'; c.fillRect(0, y, w, 2 + R() * 2); c.fillStyle = 'rgba(200,180,150,.15)'; c.fillRect(0, y + 3, w, 1); }
  },
  litter(c, w, h, R) {
    c.fillStyle = '#3a3122'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(' + (R() < .5 ? '30,50,20' : '70,55,30') + ',.35)'; c.beginPath(); c.ellipse(R() * w, R() * h, 30 + R() * 60, 20 + R() * 40, R() * 3, 0, TAU); c.fill(); }
    const cs = ['#5c4425', '#7a5a2e', '#4a3a20', '#8a6a3a', '#3e4a22', '#5a6a2a', '#2e2618', '#9a7a48'];
    for (let i = 0; i < 1500; i++) leaf(c, R() * w, R() * h, 7 + R() * 14, 2 + R() * 4, R() * TAU, cs[(R() * cs.length) | 0]);
    c.strokeStyle = 'rgba(30,22,12,.6)'; c.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = R() * w, y = R() * h, a = R() * TAU, l = 20 + R() * 50; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  },
  earth(c, w, h, R) {
    c.fillStyle = '#4b3f31'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(' + (R() < .5 ? '25,20,14' : '110,90,65') + ',.18)'; c.beginPath(); c.ellipse(R() * w, R() * h, 40 + R() * 80, 20 + R() * 50, R() * 3, 0, TAU); c.fill(); }
    speckle(c, w, h, R, 2600, ['rgba(20,15,10,.35)', 'rgba(160,140,110,.25)', 'rgba(90,75,55,.4)'], 1, 4);
    for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h; c.strokeStyle = 'rgba(70,95,40,.5)'; c.lineWidth = 1.5; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + k * 2, y); c.lineTo(x + k * 2 + R() * 8 - 4, y - 6 - R() * 10); c.stroke(); } }
  },
  laterite(c, w, h, R) {
    c.fillStyle = '#9a5333'; c.fillRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, w, 0, [0, 'rgba(60,40,20,.35)', .12, 'rgba(0,0,0,0)', .88, 'rgba(0,0,0,0)', 1, 'rgba(60,40,20,.35)']); c.fillRect(0, 0, w, h);
    for (const fx of [.3, .7]) { c.fillStyle = 'rgba(70,30,15,.32)'; c.fillRect(w * fx - 22, 0, 44, h); c.fillStyle = 'rgba(60,25,10,.25)'; c.fillRect(w * fx - 12, 0, 24, h); }
    speckle(c, w, h, R, 3000, ['rgba(60,30,15,.4)', 'rgba(210,150,110,.3)', 'rgba(120,70,40,.5)', 'rgba(230,210,190,.25)'], 1, 4);
    for (let i = 0; i < 5; i++) { const x = R() * w, y = R() * h; c.fillStyle = 'rgba(40,22,14,.45)'; c.beginPath(); c.ellipse(x, y, 20 + R() * 30, 12 + R() * 18, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(190,170,160,.25)'; c.beginPath(); c.ellipse(x - 4, y - 3, 12 + R() * 18, 6 + R() * 8, 0, 0, TAU); c.fill(); }
  },
  verge(c, w, h, R) {
    c.fillStyle = '#3d5426'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { const x = R() * w, y = R() * h; c.strokeStyle = ['#2c4018', '#5a7a30', '#4a6624', '#6b8a3a', '#7a6a38'][(R() * 5) | 0]; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + R() * 6 - 3, y - 6 - R() * 9); c.stroke(); }
  },
  floorboards(c, w, h, R) {
    c.fillStyle = '#4a3624'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { c.fillStyle = mixc('#5a412a', '#3a2a1a', R()); c.fillRect(x + 1, 0, 30, h); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, 0, 2, h); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(20,12,6,.25)'; c.fillRect(x + 4 + R() * 22, R() * h, 1, 30 + R() * 60); } }
  },
  planks(c, w, h, R) {
    c.fillStyle = '#5a4430'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 21) {
      c.fillStyle = mixc('#6e5438', '#4a3622', R()); c.fillRect(0, y + 1, w, 20);
      for (let k = 0; k < 8; k++) { c.fillStyle = R() < .5 ? 'rgba(20,12,6,.25)' : 'rgba(200,170,130,.12)'; c.fillRect(R() * w, y + 3 + R() * 14, 20 + R() * 70, 1.5); }
      c.fillStyle = 'rgba(10,6,2,.7)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,230,190,.12)'; c.fillRect(0, y + 2, w, 1);
      for (const x of [w * .15, w * .62]) { c.fillStyle = 'rgba(15,10,6,.8)'; c.fillRect(x + (y % 42 ? 30 : 0), y + 8, 3, 3); }
    }
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, 0, 5, h); c.fillRect(w - 5, 0, 5, h);
  },
  planksBlue(c, w, h, R) {
    PAINT.planks(c, w, h, R);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = '#7fb0a8'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(90,70,50,.5)'; c.fillRect(R() * w, R() * h, 10 + R() * 40, 3 + R() * 8); }
  },
  thatch(c, w, h, R) {
    c.fillStyle = '#5b4a2e'; c.fillRect(0, 0, w, h);
    for (let y = -10; y < h; y += 16) for (let x = -8; x < w; x += 5) {
      const l = 22 + R() * 14; c.strokeStyle = mixc('#8a7448', '#4a3a22', R()); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + R() * 4 - 2, y + l); c.stroke();
    }
    for (let y = 0; y < h; y += 16) { c.fillStyle = 'rgba(20,14,6,.35)'; c.fillRect(0, y, w, 3); }
  },
  zinc(c, w, h, R) {
    for (let x = 0; x < w; x += 12) { c.fillStyle = lin(c, x, 0, x + 12, 0, [0, '#6c7172', .5, '#a2a7a6', 1, '#5a5f60']); c.fillRect(x, 0, 12, h); }
    for (let i = 0; i < 28; i++) { const x = R() * w; c.fillStyle = lin(c, 0, 0, 0, h, [0, 'rgba(140,70,30,.0)', .5 * R() + .3, 'rgba(140,70,30,.55)', 1, 'rgba(110,50,20,.2)']); c.fillRect(x, 0, 6 + R() * 26, h); }
    for (let y = 0; y < h; y += h / 2) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, y, w, 3); }
  },
  weave(c, w, h, R) {
    c.fillStyle = '#8a7448'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {
      const a = ((x + y) / 16) % 2; c.fillStyle = a ? mixc('#a68c58', '#8a7040', R()) : mixc('#7a6238', '#665030', R());
      if (a) c.fillRect(x, y + 2, 16, 12); else c.fillRect(x + 2, y, 12, 16);
      c.fillStyle = 'rgba(30,20,8,.4)'; c.fillRect(x, y, 16, 1); c.fillRect(x, y, 1, 16);
    }
    c.fillStyle = lin(c, 0, 0, 0, h, [0, 'rgba(0,0,0,.25)', .5, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,.35)']); c.fillRect(0, 0, w, h);
  },
  sandbags(c, w, h, R) {
    c.fillStyle = '#3a3426'; c.fillRect(0, 0, w, h);
    const rows = 4, bh = h / rows;
    for (let r = 0; r < rows; r++) for (let x = (r % 2) * -32; x < w; x += 64) {
      const y = r * bh; rr(c, x + 2, y + 2, 60, bh - 3, bh * .45); c.fillStyle = lin(c, 0, y, 0, y + bh, [0, '#b8a67c', .5, mixc('#a08c62', '#8a7a52', R()), 1, '#5c5034']); c.fill();
      c.strokeStyle = 'rgba(60,50,30,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 8, y + bh * .5); c.lineTo(x + 54, y + bh * .5); c.stroke();
    }
  },
  crate(c, w, h) {
    c.fillStyle = '#4a5a32'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#33401f'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#33401f'; c.fillRect(w * .48, 0, 6, h);
    txt(c, 'AMMO', w * .26, h * .58, '400 18px ' + DISF, 'rgba(230,220,180,.75)', 'center', 'middle');
    c.fillStyle = 'rgba(255,240,200,.15)'; c.fillRect(0, 0, w, 4);
  },
  rust(c, w, h, R) {
    c.fillStyle = '#5a3a28'; c.fillRect(0, 0, w, h);
    speckle(c, w, h, R, 900, ['rgba(140,70,30,.6)', 'rgba(40,25,18,.6)', 'rgba(170,100,50,.4)', 'rgba(90,90,85,.4)'], 2, 8);
    c.fillStyle = 'rgba(10,8,6,.5)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(R() * w, R() * h, 10 + R() * 20, 6 + R() * 10, 0, 0, TAU); c.fill(); }
  },
  armour(c, w, h, R) {
    c.fillStyle = '#4b5232'; c.fillRect(0, 0, w, h);
    const cols = 4, pw = w / cols;
    for (let i = 0; i < cols; i++) { c.fillStyle = mixc('#56603a', '#424a2c', R()); c.fillRect(i * pw + 3, 3, pw - 6, h - 6); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(i * pw, 0, 3, h); for (const y of [10, h - 14]) for (let k = 0; k < 4; k++) disc(c, i * pw + 14 + k * (pw - 28) / 3, y, 3, '#2a2e1c'); }
    c.fillStyle = '#0c0f0a'; c.fillRect(w * .1, h * .22, w * .28, h * .1); c.fillRect(w * .62, h * .22, w * .28, h * .1);
    c.fillStyle = '#8e2016'; c.fillRect(0, h * .5, w, h * .09); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, h * .59, w, 3);
    speckle(c, w, h, R, 400, ['rgba(120,80,40,.4)', 'rgba(20,20,10,.4)', 'rgba(150,140,110,.25)'], 2, 6);
    c.fillStyle = lin(c, 0, h * .7, 0, h, [0, 'rgba(90,60,30,0)', 1, 'rgba(110,70,40,.6)']); c.fillRect(0, h * .7, w, h * .3);
  },
  busSide(c, w, h, R) {
    c.fillStyle = '#f2b81c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d99a12'; c.fillRect(0, h * .62, w, h * .38);
    c.fillStyle = '#2f6b3a'; c.fillRect(0, h * .55, w, h * .07);
    for (let i = 0; i < 8; i++) { const x = 14 + i * (w - 28) / 8; c.fillStyle = '#1a2026'; c.fillRect(x + 3, h * .1, (w - 28) / 8 - 6, h * .38); c.fillStyle = 'rgba(160,200,220,.18)'; c.fillRect(x + 6, h * .12, 12, h * .3); }
    txt(c, 'ALL BEST TOUR', w * .5, h * .78, 'italic 400 ' + Math.round(h * .17) + 'px ' + DISF, '#3a2a10', 'center', 'middle');
    disc(c, w * .86, h * .78, h * .11, '#e2601e'); c.strokeStyle = '#fff3c0'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * .835, h * .79); c.quadraticCurveTo(w * .86, h * .73, w * .885, h * .79); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, h - 6, w, 6);
    speckle(c, w, h * .5, R, 80, ['rgba(120,80,30,.3)'], 2, 5); c.fillStyle = lin(c, 0, h * .8, 0, h, [0, 'rgba(120,60,30,0)', 1, 'rgba(120,60,30,.55)']); c.fillRect(0, h * .8, w, h * .2);
  },
  busBack(c, w, h) {
    c.fillStyle = '#f2b81c'; c.fillRect(0, 0, w, h); c.fillStyle = '#d99a12'; c.fillRect(0, h * .62, w, h * .38);
    c.fillStyle = '#1a2026'; c.fillRect(w * .1, h * .1, w * .8, h * .36); c.fillStyle = 'rgba(160,200,220,.18)'; c.fillRect(w * .14, h * .12, w * .2, h * .3);
    c.fillStyle = '#2f6b3a'; c.fillRect(0, h * .55, w, h * .06);
    for (const x of [w * .1, w * .82]) { c.fillStyle = '#c0281c'; c.fillRect(x, h * .66, w * .08, h * .12); }
    c.fillStyle = '#f4f0e0'; c.fillRect(w * .36, h * .7, w * .28, h * .1); txt(c, 'ABT 154', w * .5, h * .755, '700 ' + Math.round(h * .08) + 'px ' + UIF, '#10151b', 'center', 'middle');
  },
  target(c, w, h) {
    c.fillStyle = '#e8e0c8'; c.beginPath(); c.arc(w / 2, h * .2, w * .2, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(w * .12, h); c.lineTo(w * .2, h * .42); c.quadraticCurveTo(w / 2, h * .3, w * .8, h * .42); c.lineTo(w * .88, h); c.closePath(); c.fill();
    c.strokeStyle = '#1b2a1b'; c.lineWidth = 3; for (const r of [.12, .22, .32]) { c.beginPath(); c.ellipse(w / 2, h * .6, w * r, w * r * 1.3, 0, 0, TAU); c.stroke(); }
    c.beginPath(); c.arc(w / 2, h * .2, w * .1, 0, TAU); c.stroke(); disc(c, w / 2, h * .6, 6, '#c0281c'); disc(c, w / 2, h * .2, 4, '#c0281c');
  },
  canvasTent(c, w, h, R) { c.fillStyle = '#4b5a38'; c.fillRect(0, 0, w, h); speckle(c, w, h, R, 500, ['rgba(30,40,20,.4)', 'rgba(120,130,90,.25)'], 2, 6); for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, 0, 2, h); } },
  camoTF(c, w, h, R) { c.fillStyle = '#5f6b45'; c.fillRect(0, 0, w, h); for (const col of ['#3f4a2c', '#8a7d58', '#2c3320', '#6f7a4c']) for (let i = 0; i < 14; i++) { c.fillStyle = col; c.beginPath(); c.ellipse(R() * w, R() * h, 4 + R() * 10, 3 + R() * 6, R() * 3, 0, TAU); c.fill(); } },
  // ----- foliage: transparent backgrounds -----
  fern(c, w, h, R) {
    for (let f = 0; f < 9; f++) {
      const a = -Math.PI / 2 + (f / 8 - .5) * 2.4 + (R() - .5) * .3, L = h * (.62 + R() * .38), bx = w / 2, by = h, cx = bx + Math.cos(a) * L * .5, cy = by + Math.sin(a) * L * .25 - L * .35, ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L * .6;
      const P = t => [(1 - t) * (1 - t) * bx + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) * (1 - t) * by + 2 * (1 - t) * t * cy + t * t * ey];
      c.strokeStyle = '#2c4a1c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(cx, cy, ex, ey); c.stroke();
      for (let k = 2; k < 24; k++) { const t = k / 24, [x, y] = P(t), [x2, y2] = P(t + .02), d = Math.atan2(y2 - y, x2 - x), l = (1 - t) * 26 + 6, col = mixc('#2f6a26', '#7ab84a', R() * .7 + t * .3); leaf(c, x, y, l, 4, d - 1.2, col); leaf(c, x, y, l, 4, d + 1.2, col); }
    }
  },
  broadleaf(c, w, h, R) {
    for (let i = 0; i < 6; i++) {
      const bx = w / 2 + (R() - .5) * w * .2, a = -Math.PI / 2 + (i / 5 - .5) * 1.9, L = h * (.35 + R() * .3), ex = bx + Math.cos(a) * L, ey = h + Math.sin(a) * L;
      c.strokeStyle = '#3a5a22'; c.lineWidth = 4; c.beginPath(); c.moveTo(bx, h); c.lineTo(ex, ey); c.stroke();
      const lw = w * (.16 + R() * .09), lh = lw * 1.5, col = mixc('#2a5a20', '#6aa040', R());
      c.save(); c.translate(ex, ey); c.rotate(a + Math.PI / 2 + (R() - .5) * .6);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-lw, -lh * .1, -lw * .8, -lh * .8, 0, -lh); c.bezierCurveTo(lw * .8, -lh * .8, lw, -lh * .1, 0, 0); c.fillStyle = col; c.fill();
      c.fillStyle = 'rgba(255,255,220,.14)'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-lw * .2, -lh * .3, -lw * .3, -lh * .8, 0, -lh); c.lineTo(0, 0); c.fill();
      c.strokeStyle = 'rgba(200,230,150,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -lh * .95); for (let k = 1; k < 6; k++) { c.moveTo(0, -lh * k / 6); c.lineTo(-lw * .6, -lh * k / 6 - lh * .12); c.moveTo(0, -lh * k / 6); c.lineTo(lw * .6, -lh * k / 6 - lh * .12); } c.stroke();
      c.restore();
    }
  },
  canopy(c, w, h, R) {
    for (let i = 0; i < 900; i++) {
      const a = R() * TAU, r = Math.sqrt(R()) * w * .47, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * .85, k = 1 - r / (w * .5);
      leaf(c, x, y, 12 + R() * 14, 5 + R() * 3, R() * TAU, mixc('#1e3a18', '#6a9a3c', clamp(k * .4 + (h - y) / h * .5 + R() * .3, 0, 1)));
    }
  },
  frond(c, w, h, R) {
    // one palm frond, base on the left, tip on the right, drooping
    const P = t => [t * w, h * .35 + Math.sin(t * Math.PI * .9) * -h * .1 + t * t * h * .25];
    c.strokeStyle = '#6a6a2a'; c.lineWidth = 4; c.beginPath(); for (let t = 0; t <= 1; t += .05) { const [x, y] = P(t); t ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    for (let k = 3; k < 46; k++) {
      const t = k / 46, [x, y] = P(t), l = h * (.55 - t * .35) + R() * 4, col = mixc('#3e6a22', '#9ab848', R() * .6 + .2);
      c.strokeStyle = col; c.lineWidth = 3.4 * (1 - t * .6); c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * .55, y - l * .9); c.stroke(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * .5, y + l * .75); c.stroke();
    }
  },
  vines(c, w, h, R) {
    for (let i = 0; i < 7; i++) {
      let x = (i + .5) * w / 7 + (R() - .5) * 10, y = 0; const len = h * (.5 + R() * .5);
      c.strokeStyle = '#3a4a22'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y);
      while (y < len) { y += 8; x += Math.sin(y * .05 + i) * 1.5; c.lineTo(x, y); if (R() < .6) leaf(c, x, y, 9 + R() * 8, 4, R() < .5 ? .6 : Math.PI - .6, mixc('#2a5a20', '#6aa040', R())); }
      c.stroke();
    }
  },
  grass(c, w, h, R) {
    for (let i = 0; i < 70; i++) { const x = w * .1 + R() * w * .8, l = h * (.4 + R() * .6), b = (R() - .5) * 30; c.strokeStyle = mixc('#3a5a20', '#9ab050', R()); c.lineWidth = 2 + R() * 2; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + b * .3, h - l * .6, x + b, h - l); c.stroke(); }
  },
  bamboo(c, w, h, R) {
    for (let i = 0; i < 9; i++) {
      const x = w * .2 + R() * w * .6, lean = (R() - .5) * 60, top = h * (.02 + R() * .15), sw = 9 + R() * 5;
      c.strokeStyle = mixc('#5a7a2a', '#8aa03a', R()); c.lineWidth = sw; c.beginPath(); c.moveTo(x, h); c.lineTo(x + lean, top); c.stroke();
      for (let y = h - 40; y > top; y -= 36 + R() * 14) { const t = (h - y) / (h - top); c.strokeStyle = '#3a4a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + lean * t - sw * .6, y); c.lineTo(x + lean * t + sw * .6, y); c.stroke(); }
    }
    for (let i = 0; i < 420; i++) { const x = R() * w, y = R() * h * .55; leaf(c, x, y, 14 + R() * 10, 3, Math.PI * .15 + R() * Math.PI * .7, mixc('#3a6a22', '#9ab850', R())); }
  },
  banana(c, w, h, R) {
    c.fillStyle = '#4a8a2a'; c.beginPath(); c.moveTo(0, h * .5); c.quadraticCurveTo(w * .5, -h * .05, w, h * .35); c.quadraticCurveTo(w * .5, h * 1.05, 0, h * .5); c.fill();
    c.fillStyle = 'rgba(200,230,140,.2)'; c.beginPath(); c.moveTo(0, h * .5); c.quadraticCurveTo(w * .5, h * .1, w, h * .35); c.quadraticCurveTo(w * .5, h * .4, 0, h * .5); c.fill();
    c.strokeStyle = '#c8d890'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h * .5); c.quadraticCurveTo(w * .5, h * .4, w, h * .35); c.stroke();
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) { const x = w * (.2 + R() * .7); c.fillRect(x, h * (R() < .5 ? 0 : .62), 2, h * .4); } c.globalCompositeOperation = 'source-over';
  },
  shrub(c, w, h, R) {
    for (let i = 0; i < 700; i++) { const a = R() * Math.PI, r = Math.sqrt(R()), x = w / 2 + Math.cos(a) * r * w * .48, y = h - Math.sin(a) * r * h * .95; leaf(c, x, y, 10 + R() * 12, 4 + R() * 3, R() * TAU, mixc('#24481c', '#7aa848', clamp((h - y) / h * .6 + R() * .4, 0, 1))); }
  },
  cloth(c, w, h, R) { const cs = ['#b8402c', '#2c6ab8', '#e8c040', '#3a8a5a', '#d8d0c0', '#8a3a8a']; for (let i = 0; i < 4; i++) { c.fillStyle = cs[(R() * cs.length) | 0]; c.fillRect(i * w / 4 + 3, 0, w / 4 - 6, h * (.6 + R() * .4)); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(i * w / 4 + 3, h * .3, w / 4 - 6, 3); } },
  flame(c, w, h) { c.fillStyle = rad(c, w / 2, h * .75, 2, w * .5, [0, '#fff6c8', .3, '#ffb347', .7, 'rgba(255,90,30,.7)', 1, 'rgba(255,60,20,0)']); c.beginPath(); c.moveTo(w * .1, h); c.quadraticCurveTo(w * .2, h * .3, w / 2, 0); c.quadraticCurveTo(w * .8, h * .3, w * .9, h); c.fill(); },
  sign(c, w, h) { c.fillStyle = '#2a3a22'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d8c890'; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10); txt(c, 'LIVE-FIRE RANGE', w / 2, h / 2 + 2, '400 ' + Math.round(h * .42) + 'px ' + DISF, '#e8d8a0', 'center', 'middle'); },
};

// ---------- painted backdrops behind the 3D sets: a sky, and a wide layer of distant silhouettes that slides ----------
function treeLine(c, W, base, hMin, hMax, col, R, kind) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, base + 20);
  for (let x = 0; x <= W; x += 6) c.lineTo(x, base - hMin - (hMax - hMin) * (.5 + .5 * Math.sin(x * .011 + R() * .2) * Math.sin(x * .0031)));
  c.lineTo(W, base + 20); c.fill();
  for (let x = 0; x < W; x += 30 + R() * 60) {
    const y = base - hMin - R() * (hMax - hMin), r = 20 + R() * 40;
    if (kind === 'palm') { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + 10, y + 40, x + 6, y - r); c.stroke(); for (let k = 0; k < 7; k++) { const a = -Math.PI * .1 - k / 6 * Math.PI * .8; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 6, y - r); c.quadraticCurveTo(x + 6 + Math.cos(a) * r * .8, y - r + Math.sin(a) * r * .6, x + 6 + Math.cos(a) * r * 1.3, y - r + 14); c.stroke(); } }
    else for (let k = 0; k < 4; k++) disc(c, x + (R() - .5) * r, y + (R() - .5) * r * .6, r * (.5 + R() * .5), col);
  }
}
const THEMES = {
  jungle: {
    pf: [.18, .5],
    sky(c, R) {
      c.fillStyle = lin(c, 0, 0, 0, HZ, [0, '#b9d89a', .45, '#7fa468', 1, '#4f6e46']); c.fillRect(0, 0, VW, HZ + 4);
      c.fillStyle = rad(c, 1560, 40, 10, 700, [0, 'rgba(255,250,210,.95)', .25, 'rgba(255,240,180,.4)', 1, 'rgba(255,240,180,0)']); c.fillRect(0, 0, VW, HZ);
      for (let i = 0; i < 90; i++) { const x = R() * VW, y = R() * 170 - 30, r = 40 + R() * 120; disc(c, x, y, r, 'rgba(' + (16 + R() * 14 | 0) + ',' + (36 + R() * 20 | 0) + ',20,' + (.6 + R() * .4) + ')'); }
    },
    far(c, W, R) {
      treeLine(c, W, HZ, 220, 400, '#5d7d54', R); treeLine(c, W, HZ, 140, 300, '#4a6a44', R); treeLine(c, W, HZ, 70, 200, '#3a5636', R);
      c.fillStyle = lin(c, 0, HZ - 140, 0, HZ + 10, [0, 'rgba(69,94,64,0)', 1, 'rgba(69,94,64,.85)']); c.fillRect(0, HZ - 140, W, 150);
    },
  },
  kampung: {
    pf: [.18, .5],
    sky(c, R) {
      c.fillStyle = lin(c, 0, 0, 0, HZ, [0, '#030713', .55, '#0b1a3a', 1, '#1d3458']); c.fillRect(0, 0, VW, HZ + 4);
      for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(255,255,255,' + (.2 + R() * .7) + ')'; const s = .8 + R() * 1.8; c.fillRect(R() * VW, R() * 360, s, s); }
      c.fillStyle = rad(c, 1480, 130, 50, 330, [0, 'rgba(220,230,255,.35)', 1, 'rgba(220,230,255,0)']); c.fillRect(1100, -250, 760, 760);
      disc(c, 1480, 130, 74, '#f1eedf'); for (const [x, y, r] of [[1458, 112, 15], [1505, 150, 11], [1478, 162, 8], [1510, 108, 7]]) disc(c, x, y, r, '#d8d4c2');
      for (let i = 0; i < 9; i++) { const w = 260 + R() * 520; c.fillStyle = 'rgba(120,140,190,.09)'; rr(c, R() * VW - w / 2, 70 + R() * 260, w, 8 + R() * 14, 8); c.fill(); }
    },
    far(c, W, R) {
      c.fillStyle = '#0f1d33'; c.beginPath(); c.moveTo(0, HZ); for (let x = 0; x <= W; x += 20) c.lineTo(x, HZ - 120 - 90 * Math.sin(x * .002 + 1) * Math.sin(x * .0007)); c.lineTo(W, HZ); c.fill();
      treeLine(c, W, HZ, 40, 130, '#0b1526', R, 'palm'); treeLine(c, W, HZ, 20, 70, '#08101c', R);
      for (let i = 0; i < W / 90; i++) { c.fillStyle = 'rgba(255,190,110,' + (.4 + R() * .4) + ')'; c.fillRect(R() * W, HZ - 6 - R() * 30, 3, 3); }
    },
  },
  road: {
    pf: [.18, .5],
    sky(c, R) {
      c.fillStyle = lin(c, 0, 0, 0, HZ, [0, '#1c2a52', .45, '#6a4a72', .78, '#e07a52', 1, '#ffc07a']); c.fillRect(0, 0, VW, HZ + 4);
      c.fillStyle = rad(c, 760, HZ - 20, 10, 520, [0, 'rgba(255,240,190,.95)', .15, 'rgba(255,190,110,.55)', 1, 'rgba(255,150,90,0)']); c.fillRect(0, 0, VW, HZ);
      disc(c, 760, HZ - 22, 46, '#fff2c8');
      for (let i = 0; i < 12; i++) { const y = 70 + R() * 300, w = 260 + R() * 560; c.fillStyle = 'rgba(' + (y > 260 ? '255,170,120' : '120,80,130') + ',' + (.12 + R() * .12) + ')'; rr(c, R() * VW - w / 2, y, w, 7 + R() * 12, 8); c.fill(); }
    },
    far(c, W, R) {
      c.fillStyle = '#5a4a6a'; c.beginPath(); c.moveTo(0, HZ); for (let x = 0; x <= W; x += 20) c.lineTo(x, HZ - 150 - 60 * Math.sin(x * .0025 + 2) - 40 * Math.sin(x * .007)); c.lineTo(W, HZ); c.fill();
      treeLine(c, W, HZ, 60, 150, '#4a3e52', R); treeLine(c, W, HZ, 30, 90, '#3a3040', R, 'palm');
      // the road runs straight into the distance: open a low notch in the trees where it meets the sky
      const vx = 450 + VW / 2; c.save(); c.globalCompositeOperation = 'destination-out';
      c.fillStyle = lin(c, vx - 260, 0, vx + 260, 0, [0, 'rgba(0,0,0,0)', .3, 'rgba(0,0,0,1)', .7, 'rgba(0,0,0,1)', 1, 'rgba(0,0,0,0)']); c.fillRect(vx - 260, 0, 520, HZ - 46); c.restore();
      c.fillStyle = lin(c, 0, HZ - 100, 0, HZ + 10, [0, 'rgba(255,190,140,0)', 1, 'rgba(255,190,140,.5)']); c.fillRect(0, HZ - 100, W, 110);
    },
  },
};
