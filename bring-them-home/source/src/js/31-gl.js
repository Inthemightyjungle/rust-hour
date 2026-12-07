// ---------- a small 3D engine on raw WebGL: one shader, vertex-coloured meshes, one texture atlas, fog ----------
// World axes: X right, Y up, Z away from the camera. Units are the same "art pixels" the cover props are painted in.
const F3 = 1386;                                    // focal length in screen pixels: about 36 degrees top to bottom, 74 across the 21:9 screen
const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const HEXC = {};
function col3(hex, e, k) { let c = HEXC[hex]; if (!c) { const n = parseInt(hex.slice(1), 16); c = HEXC[hex] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; } k = k === undefined ? 1 : k; return [c[0] * k, c[1] * k, c[2] * k, e || 0]; }

// Column-major 4x4 helpers, only what the game needs.
const M4 = {
  ident: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  // translate, then rotate about Z, X, Y (radians), then scale
  trs(x, y, z, s, rz, rx, ry) {
    const cz = Math.cos(rz || 0), sz = Math.sin(rz || 0), cx = Math.cos(rx || 0), sx = Math.sin(rx || 0), cy = Math.cos(ry || 0), sy = Math.sin(ry || 0);
    // R = Ry * Rx * Rz
    const r00 = cy * cz + sy * sx * sz, r01 = -cy * sz + sy * sx * cz, r02 = sy * cx, r10 = cx * sz, r11 = cx * cz, r12 = -sx, r20 = -sy * cz + cy * sx * sz, r21 = sy * sz + cy * sx * cz, r22 = cy * cx;
    return new Float32Array([r00 * s, r10 * s, r20 * s, 0, r01 * s, r11 * s, r21 * s, 0, r02 * s, r12 * s, r22 * s, 0, x, y, z, 1]);
  },
};

// The camera: position, yaw (turn right is positive) and pitch (look down is negative).
const Cam = {
  p: [0, 430, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], vp: M4.ident(),
  set(c) {
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    this.p = [c.x, c.y, c.z]; this.f = [sy * cp, sp, cy * cp]; this.r = [cy, 0, -sy]; this.u = [-sy * sp, cp, -cy * sp];
    const r = this.r, u = this.u, f = this.f, p = this.p, N = 80, FAR = 60000, a = F3 / (VW / 2), b = F3 / (VH / 2), A = (FAR + N) / (FAR - N), B = -2 * FAR * N / (FAR - N);
    const tx = -V3.dot(r, p), ty = -V3.dot(u, p), tz = -V3.dot(f, p);
    // clip = P * V * world, with camera space x right, y up, z forward
    this.vp = new Float32Array([a * r[0], b * u[0], A * f[0], f[0], a * r[1], b * u[1], A * f[1], f[1], a * r[2], b * u[2], A * f[2], f[2], a * tx, b * ty, A * tz + B, tz]);
  },
  // world point -> [screen x, screen y, depth along the view axis]
  project(x, y, z) { const d = [x - this.p[0], y - this.p[1], z - this.p[2]], zc = V3.dot(d, this.f); if (zc < 1) return [0, 0, -1]; return [VW / 2 + V3.dot(d, this.r) / zc * F3, VH / 2 - V3.dot(d, this.u) / zc * F3, zc]; },
  // screen point -> ray direction (unit) from the camera position
  ray(sx, sy) { const r = this.r, u = this.u, f = this.f, a = sx - VW / 2, b = VH / 2 - sy; return V3.norm([f[0] * F3 + r[0] * a + u[0] * b, f[1] * F3 + r[1] * a + u[1] * b, f[2] * F3 + r[2] * a + u[2] * b]); },
};
function rayBox(o, d, x0, y0, z0, x1, y1, z1) {
  let t0 = 0, t1 = 1e9; const lo = [x0, y0, z0], hi = [x1, y1, z1];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-7) { if (o[i] < lo[i] || o[i] > hi[i]) return Infinity; continue; }
    let a = (lo[i] - o[i]) / d[i], b = (hi[i] - o[i]) / d[i]; if (a > b) { const q = a; a = b; b = q; }
    if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return Infinity;
  }
  return t0;
}
function raySphere(o, d, cx, cy, cz, r) {
  const m = [o[0] - cx, o[1] - cy, o[2] - cz], b = V3.dot(m, d), c = V3.dot(m, m) - r * r, h = b * b - c;
  if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : (c < 0 ? 0 : Infinity);
}

// ---------- texture atlas: every painted surface lives in one 2048 square, so a whole stage draws in one call ----------
const Atlas = {
  S: 2048, cv: null, c: null, map: {}, req: {}, collecting: true,
  // Tiles are requested while the stage sets are built once as a dry run, packed tallest first, then the sets are built for real.
  add(key, w, h, paint) {
    if (this.collecting) { if (!this.req[key]) this.req[key] = { key, w: Math.ceil(w), h: Math.ceil(h), paint }; return [0, 0, 0, 0]; }
    return this.map[key] || this.map.white;
  },
  pack() {
    const [cv, c] = mk(this.S, this.S); this.cv = cv; this.c = c;
    let x = 4, y = 4, row = 0; const G = 6;
    for (const r of Object.values(this.req).sort((a, b) => b.h - a.h)) {
      if (x + r.w + G > this.S) { x = 4; y += row + G; row = 0; }
      if (y + r.h + G > this.S) continue;                       // out of room: that surface falls back to plain white
      const [t, tc] = mk(r.w, r.h); r.paint(tc, r.w, r.h);
      c.drawImage(t, x - 3, y - 3, r.w + 6, r.h + 6); c.clearRect(x, y, r.w, r.h); c.drawImage(t, x, y);   // bleed the edges outwards so mip-mapping never pulls in a neighbour
      this.map[r.key] = [(x + .5) / this.S, (y + .5) / this.S, (x + r.w - .5) / this.S, (y + r.h - .5) / this.S];
      x += r.w + G; row = Math.max(row, r.h);
    }
    this.collecting = false; this.req = {};
  },
  // part of a tile, in fractions of its width and height (v runs downwards, like the painting)
  part(uv, fx0, fy0, fx1, fy1) { return [lerp(uv[0], uv[2], fx0), lerp(uv[1], uv[3], fy0), lerp(uv[0], uv[2], fx1), lerp(uv[1], uv[3], fy1)]; },
  get white() { const w = this.map.white; if (!w) return [0, 0, 0, 0]; return [(w[0] + w[2]) / 2, (w[1] + w[3]) / 2, (w[0] + w[2]) / 2, (w[1] + w[3]) / 2]; },
};

// ---------- mesh builder: position, normal, colour (+ glow amount), texture coordinate ----------
function MB() { this.d = []; }
MB.prototype.v = function (p, n, c, u, v) { this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], c[3], u, v); };
// corners: a bottom-left, b bottom-right, c top-right, d top-left as seen from the side the normal points to
MB.prototype.quad = function (a, b, c, d, n, col, uv) {
  const q = uv || Atlas.white;
  this.v(a, n, col, q[0], q[3]); this.v(b, n, col, q[2], q[3]); this.v(c, n, col, q[2], q[1]);
  this.v(a, n, col, q[0], q[3]); this.v(c, n, col, q[2], q[1]); this.v(d, n, col, q[0], q[1]);
};
MB.prototype.tri = function (a, b, c, n, col) { const q = Atlas.white; this.v(a, n, col, q[0], q[1]); this.v(b, n, col, q[0], q[1]); this.v(c, n, col, q[0], q[1]); };
// o: { front: uv, back: uv, sides: uv, top: colour, side: colour, bottom: true }
MB.prototype.box = function (x0, y0, z0, x1, y1, z1, col, o) {
  o = o || {}; const sc = o.side || col, tc = o.top || col;
  this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], col, o.front);
  this.quad([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [0, 0, 1], sc, o.back);
  this.quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [-1, 0, 0], sc, o.sides);
  this.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], sc, o.sides);
  this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], tc);
  if (o.bottom) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, -1, 0], sc);
};
// upright cylinder or cone (r1 = top radius)
MB.prototype.cyl = function (cx, y0, y1, cz, r0, r1, n, col, cap) {
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), am = (a0 + a1) / 2, nm = [Math.cos(am), .0001 + (r0 - r1) / Math.max(1, y1 - y0), Math.sin(am)];
    this.quad([cx + c0 * r0, y0, cz + s0 * r0], [cx + c1 * r0, y0, cz + s1 * r0], [cx + c1 * r1, y1, cz + s1 * r1], [cx + c0 * r1, y1, cz + s0 * r1], V3.norm(nm), col);
    if (r1 > 0) this.tri([cx, y1, cz], [cx + c0 * r1, y1, cz + s0 * r1], [cx + c1 * r1, y1, cz + s1 * r1], [0, 1, 0], cap || col);
  }
};
// cylinder lying along Z, with a cap facing the camera at z0
MB.prototype.cylZ = function (cx, cy, z0, z1, r, n, col, cap) {
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), am = (a0 + a1) / 2;
    if (z1 > z0) this.quad([cx + c0 * r, cy + s0 * r, z0], [cx + c1 * r, cy + s1 * r, z0], [cx + c1 * r, cy + s1 * r, z1], [cx + c0 * r, cy + s0 * r, z1], [Math.cos(am), Math.sin(am), 0], col);
    this.tri([cx, cy, z0], [cx + c0 * r, cy + s0 * r, z0], [cx + c1 * r, cy + s1 * r, z0], [0, 0, -1], cap || col);
  }
};
// ellipsoid; `dome` keeps only the upper half
MB.prototype.ball = function (cx, cy, cz, rx, ry, rz, seg, rings, col, dome) {
  const P = (i, j) => { const th = i / seg * TAU, ph = j / rings * Math.PI, s = Math.sin(ph); return [Math.cos(th) * s, Math.cos(ph), Math.sin(th) * s]; };
  for (let j = 0; j < (dome ? rings / 2 : rings); j++) for (let i = 0; i < seg; i++) {
    const q = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)], n = V3.norm(V3.add(V3.add(q[0], q[1]), V3.add(q[2], q[3]))), w = q.map(k => [cx + k[0] * rx, cy + k[1] * ry, cz + k[2] * rz]);
    this.quad(w[0], w[1], w[2], w[3], n, col);
  }
};

// a round tube from a to b (radius ra at a, rb at b); n sides. Arms, branches, horns, curved trunks.
MB.prototype.seg = function (a, b, ra, rb, n, col, cap) {
  const d = V3.sub(b, a), up = Math.abs(V3.norm(d)[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u = V3.norm(cross3(d, up)), v = V3.norm(cross3(d, u));
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, o = (r, an) => V3.add(V3.mul(u, Math.cos(an) * r), V3.mul(v, Math.sin(an) * r)), nm = V3.norm(o(1, (a0 + a1) / 2));
    this.quad(V3.add(a, o(ra, a0)), V3.add(a, o(ra, a1)), V3.add(b, o(rb, a1)), V3.add(b, o(rb, a0)), nm, col);
    if (cap && rb > 0) this.tri(b, V3.add(b, o(rb, a0)), V3.add(b, o(rb, a1)), V3.norm(d), cap);
  }
};
// cylinder lying along X (logs, wheels seen from the side)
MB.prototype.cylX = function (x0, x1, cy, cz, r, n, col, cap) {
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2, P = (x, an) => [x, cy + Math.sin(an) * r, cz - Math.cos(an) * r];
    this.quad(P(x0, a0), P(x1, a0), P(x1, a1), P(x0, a1), [0, Math.sin(am), -Math.cos(am)], col);
    if (cap) { this.tri([x0, cy, cz], P(x0, a1), P(x0, a0), [-1, 0, 0], cap); this.tri([x1, cy, cz], P(x1, a0), P(x1, a1), [1, 0, 0], cap); }
  }
};
// a flat card with a painted picture on it, seen from both sides: centre c, half-width along ux, height along uy
MB.prototype.card = function (c, ux, uy, w, h, col, uv, nrm) {
  const a = V3.add(c, V3.mul(ux, -w)), b = V3.add(c, V3.mul(ux, w)), n = nrm || V3.norm(cross3(uy, ux));
  this.quad(a, b, V3.add(b, V3.mul(uy, h)), V3.add(a, V3.mul(uy, h)), n, col, uv);
  this.quad(b, a, V3.add(a, V3.mul(uy, h)), V3.add(b, V3.mul(uy, h)), V3.mul(n, -1), col, uv ? [uv[2], uv[1], uv[0], uv[3]] : uv);
};
function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

const GL = (() => {
  let gl = null, loc = null, bound = null;
  const VS = 'attribute vec3 aPos;attribute vec3 aNor;attribute vec4 aCol;attribute vec2 aUV;uniform mat4 uVP;uniform mat4 uM;uniform vec3 uCam;uniform vec2 uBend;varying vec3 vNor;varying vec4 vCol;varying vec2 vUV;varying float vDist;' +
    'void main(){vec4 w=uM*vec4(aPos,1.0);float bz=max(w.z-uBend.x,0.0);w.x+=uBend.y*bz*bz;vNor=mat3(uM)*aNor;vCol=aCol;vUV=aUV;vDist=distance(w.xyz,uCam);gl_Position=uVP*w;}';
  const FS = 'precision mediump float;uniform sampler2D uTex;uniform vec3 uSun;uniform vec3 uSunCol;uniform vec3 uAmb;uniform vec3 uFogCol;uniform float uFog;uniform vec4 uTint;uniform vec3 uMul;uniform float uAlpha;uniform float uCut;varying vec3 vNor;varying vec4 vCol;varying vec2 vUV;varying float vDist;' +
    'void main(){vec4 t=texture2D(uTex,vUV);if(t.a<uCut)discard;vec3 base=t.rgb*vCol.rgb*uMul;vec3 nn=normalize(vNor);float d=max(dot(nn,uSun),0.0)+uCut*0.45*max(-dot(nn,uSun),0.0);vec3 col=mix(base*(uAmb+uSunCol*d),base,vCol.a);col=mix(col,uTint.rgb,uTint.a);' +
    'float fog=clamp(1.0-exp(-vDist*uFog),0.0,1.0);col=mix(col,uFogCol,fog);gl_FragColor=vec4(col,t.a*uAlpha);}';
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  return {
    get ok() { return !!gl; },
    init(canvas) {
      try {
        gl = canvas.getContext('webgl', { antialias: true, alpha: false, depth: true }) || canvas.getContext('experimental-webgl');
        if (!gl) return false;
        const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        gl.useProgram(p); loc = {};
        for (const a of ['aPos', 'aNor', 'aCol', 'aUV']) { loc[a] = gl.getAttribLocation(p, a); gl.enableVertexAttribArray(loc[a]); }
        for (const u of ['uBend', 'uVP', 'uM', 'uCam', 'uTex', 'uSun', 'uSunCol', 'uAmb', 'uFogCol', 'uFog', 'uTint', 'uMul', 'uAlpha', 'uCut']) loc[u] = gl.getUniformLocation(p, u);
        gl.uniform1i(loc.uTex, 0); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, 1);
        return true;
      } catch (e) { gl = null; return false; }
    },
    mesh(mb) { const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mb.d), gl.STATIC_DRAW); bound = null; return { buf, n: mb.d.length / 12 }; },
    tex(canvas, mip) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return t;
    },
    begin(w, h, L, vp, cam) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(L.fog[0], L.fog[1], L.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(loc.uSun, L.sun); gl.uniform3fv(loc.uSunCol, L.sunCol); gl.uniform3fv(loc.uAmb, L.amb); gl.uniform3fv(loc.uFogCol, L.fog);
      gl.uniformMatrix4fv(loc.uVP, false, vp); gl.uniform3fv(loc.uCam, cam); gl.uniform2f(loc.uBend, 0, 0);
    },
    // the road ahead curves: x shifts by k * (z - z0)^2 beyond z0
    bend(z0, k) { gl.uniform2f(loc.uBend, z0, k); },
    // o: { m: model matrix, tint: [r,g,b,a], mul: [r,g,b], alpha, fog, cut: alpha below this is not drawn (leaves, fronds) }
    draw(mesh, tex, o) {
      o = o || {};
      if (bound !== mesh) { bound = mesh; gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 48, 0); gl.vertexAttribPointer(loc.aNor, 3, gl.FLOAT, false, 48, 12); gl.vertexAttribPointer(loc.aCol, 4, gl.FLOAT, false, 48, 24); gl.vertexAttribPointer(loc.aUV, 2, gl.FLOAT, false, 48, 40); }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniformMatrix4fv(loc.uM, false, o.m || IDENT); gl.uniform4fv(loc.uTint, o.tint || NOTINT); gl.uniform3fv(loc.uMul, o.mul || ONES); gl.uniform1f(loc.uAlpha, o.alpha === undefined ? 1 : o.alpha); gl.uniform1f(loc.uFog, o.fog === undefined ? 0 : o.fog); gl.uniform1f(loc.uCut, o.cut || 0);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
    },
    setVP(vp) { gl.uniformMatrix4fv(loc.uVP, false, vp); },
    clearDepth() { gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); },
    // pass: 'opaque' | 'flat' (no depth, blended: backdrops) | 'decal' (blended, sits on surfaces) | 'glass' (blended, see-through) | 'glow' (additive)
    pass(kind) {
      if (kind === 'opaque') { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.POLYGON_OFFSET_FILL); }
      else if (kind === 'flat') { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      else if (kind === 'glass') { gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.POLYGON_OFFSET_FILL); }
      else if (kind === 'decal') { gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); }
      else { gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.POLYGON_OFFSET_FILL); }
    },
  };
})();
const IDENT = M4.ident(), NOTINT = new Float32Array([0, 0, 0, 0]), ONES = new Float32Array([1, 1, 1]);
