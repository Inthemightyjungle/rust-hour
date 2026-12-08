// ---------- game state and rules (runs on the big screen only) ----------
const DIFF = [{ time: 1.3, lock: 1.3 }, { time: 1, lock: 1 }, { time: .85, lock: .82 }];
const STAGES = [], WORLDS = [], MISSION_LEN = 600, MAX_SCORE = 10000, PEN_FRIEND = 150, PEN_HIT = 25, PEN_DOWN = 100;
const G = {
  phase: 'lobby', phaseT: 0, time: 0, stage: 0, area: 0, st: null, world: null, diff: 1, paused: false, reduce: false,
  cam: { x: 0, y: CAM_Y, z: 0, yaw: 0, pitch: CAM_PITCH }, camFrom: null, camTo: null, camIn: 0, shake: 0, hurt: null, white: 0, fade: 0,
  players: [], enemies: [], pending: [], picks: [], debris: [], decals: [], friends: [], nades: [], fires: [], marks: [],
  route: '', rescued: 8, ts: 1, lightOv: null, bossBar: null, hostLost: 0, detects: 0, bt: null, sn: null, tor: null, esc: null, ch: null, cut: null, vote: null, driver: null, noFar: false,
  bus: null, lead: null, boss: null, hold: null, say: null, unit: 0, areaT: 0, obj: null, mission: 0, stealth: 0, hvt: [0, 0], hostHits: 0, nadesTotal: [0, 0],
  dropN: 0, pickT: 0, wave: -1, gap: 0, lockCool: 0, droneN: 0, droneT: 0, dummyT: 0, holdDone: false,
  parts: [], pops: [], tracers: [], flashes: [], banner: null, results: null, code: '', onStartFallback: null,
};

// Build every stage set once: paint the atlas, bake the meshes, upload.
function initWorlds() {
  STAGE_DEFS.forEach((d, i) => { STAGES[i] = compileStage(d, i); });
  baseTiles(); STAGES.forEach(buildWorld);          // dry run: find out which painted tiles the sets need
  Atlas.pack(); buildModels();
  STAGES.forEach((st, i) => { WORLDS[i] = buildWorld(st); });
  Tex.atlas = GL.tex(Atlas.cv, true);
  WORLDS.forEach(uploadWorld);
}
function loadStage(i) {
  if (!STAGES[i]) STAGES[i] = compileStage(STAGE_DEFS[i], i);
  G.stage = i; G.st = STAGES[i]; G.world = WORLDS[i] || null; G.decals = []; G.debris = [];
}
const areaNow = () => G.st.areas[G.area];
function setCam(x, z, y, pitch, yaw) { G.cam.x = x; G.cam.y = y === undefined ? CAM_Y : y; G.cam.z = z || 0; G.cam.yaw = yaw || 0; G.cam.pitch = pitch === undefined ? CAM_PITCH : pitch; Cam.set(G.cam); }
function setPhase(p) { G.phase = p; G.phaseT = 0; }
function banner(text, sub, col, dur, top) { G.banner = { text, sub: sub || '', col, dur, t: 0, top: !!top }; }
function say(text, dur) { G.say = { text, t: 0, dur: dur || 3.2 }; }
const active = () => G.players.filter(p => !p.gone);
const teamScore = () => Math.min(MAX_SCORE, G.players.reduce((s, p) => s + p.score, 0));

function addPlayer(pid, src) {
  let slot = 0; while (G.players.some(p => p.slot === slot)) slot++;
  if (slot > 5) return null;
  const pl = { pid, src, slot, name: 'P' + (slot + 1), x: .5, y: .5, tx: .5, ty: .5, cover: false, ammo: 9, score: 0, lives: 3, shots: 0, hits: 0, taken: 0, combo: 0, kills: 0,
    downT: 0, inv: 0, warn: 0, hurtT: 0, kick: 0, hitSeq: 0, dmgSeq: 0, penSeq: 0, lastF: 0, lastGo: 0, seen: performance.now(), gone: false, pi: 0,
    weapon: 0, wLeft: 0, grantSeq: 0, grantW: 0, trig: false, th: false, shHits: 0, shCool: 0, nextShot: 0, cal: 0, shield: 0, shKick: 0, dents: [], blockSeq: 0, pingSeq: 0, wasCover: false };
  G.players.push(pl); return pl;
}
function resetStats(pl) { pl.shHits = 0; pl.shCool = 0; pl.score = 0; pl.shots = 0; pl.hits = 0; pl.taken = 0; pl.combo = 0; pl.kills = 0; pl.lives = 3; pl.downT = 0; pl.inv = 0; }
function clearField() { G.sn = null; G.tor = null; G.esc = null; G.bt = null; G.ts = 1; G.enemies = []; G.pending = []; G.picks = []; G.boss = null; G.friends = []; G.nades = []; G.fires = []; G.hold = null; G.say = null; G.lead = null; }

// ---------- points: every area is worth a share of 10,000, split across what is in it ----------
const onRange = () => G.phase === 'lobby' || G.phase === 'train';      // the warm-up range and training: nothing counts
function award(pl, pts, x, y, label, colr, size) { pts = Math.round(pts); if (pts <= 0 || onRange()) return; pl.score += pts; if (label !== null) pop((label || '') + '+' + pts, x, y, colr || C.paper, size || 24); }
function penalty(pl, pts, x, y, label) {
  if (onRange()) { pop(label, x, y, C.danger, 28); if (pl) pl.penSeq++; return; }
  if (pl) { pl.score = Math.max(0, pl.score - pts); pl.penSeq++; }
  else { const a = active(); for (const p of a) p.score = Math.max(0, p.score - Math.round(pts / a.length)); }
  pop(label + '  -' + pts, x, y, C.danger, 30); Sfx.bad();
}
function areaWeights(A) {
  const n = Math.max(1, active().length); let w = 0;
  for (const wv of A.waves) for (const [, k, , min] of wv) if (!min || n >= min) w += KIND[k].w;
  w += A.drone + A.drone2 + A.cctv.length * .8;
  return Math.max(1, w);
}

// ---------- the mission flow ----------
function toLobby() {
  G.ch = null; G.cut = null; G.vote = null; G.noFar = false; G.driver = null; G.lightOv = null; G.bossBar = null; G.skyMul = null; G.sn = null; G.tr = null; Sfx.motor(0); Sfx.wind(0);
  loadStage(0); G.area = 0; setCam(0, 0); clearField(); G.bus = null; G.endBanner = 0; G.pickT = 4; G.banner = null; G.results = null; G.dummyT = .6; G.mission = 0; G.fade = 0;
  for (const pl of G.players) resetStats(pl);
  spawnFriends(G.st.areas[0]);
  setPhase('lobby'); Sfx.music('calm'); Sfx.amb('jungle');
}
// a fresh run: scores, stats and the mission's tallies (again after training, which never counts)
function resetRun() {
  for (const pl of G.players) resetStats(pl);
  G.mission = 0; G.stealth = 0; G.hvt = [0, 0]; G.hostHits = 0; G.nadesTotal = [0, 0]; G.civHits = 0; G.rescued = 8; G.route = ''; G.ch = null; G.detects = 0; G.hostLost = 0; G.bossBar = null;
}
function startGame() { resetRun(); clearField(); G.banner = null; Modes.startTrain(); Sfx.go(); Sfx.music('calm'); }
function startStage(i) {
  loadStage(i); G.area = 0; const A = G.st.areas[0]; setCam(A.cx, A.cz); clearField(); G.results = null; G.banner = null; G.fade = 0;
  for (const pl of G.players) { pl.lives = 3; pl.downT = 0; pl.inv = 0; pl.combo = 0; }
  G.noFar = false; G.ch = null; G.cut = null; G.bossBar = null; G.lightOv = null; G.driver = null; G.skyMul = null;
  G.bus = A.bus ? { x: A.bus[0], z: A.bus[1], tx: A.bus[0], tz: A.bus[1], hits: 0, leave: 0 } : null;
  setPhase('intro'); Sfx.go(); Sfx.music('calm'); Sfx.amb(G.st.theme === 'kampung' ? 'night' : G.st.theme === 'road' || G.st.theme === 'chase' ? 'road' : 'jungle');
}
function beginArea() {
  const A = areaNow(), n = Math.max(1, active().length);
  G.camIn = G.phase === 'intro' && !A.mode ? -150 : 0; setCam(A.cx, A.cz, A.camY, A.pitch);
  G.sn = null; G.tor = null; G.esc = null;      // whatever the last area was doing ends here
  G.wave = -1; G.pending = []; G.gap = .8; G.camWait = null; G.holdAt = null; G.droneN = 0; G.droneT = 7; G.holdDone = !A.hold; G.hold = null; G.nades = []; G.fires = [];
  G.areaT = A.budget * DIFF[G.diff].time * (A.boss ? 1 : 1 / (1 + .12 * (n - 1)));
  G.unit = A.boss ? A.pool * .3 / 7 : A.pool / (areaWeights(A) + A.waves.length * extraFor(n) * KIND.g.w);
  G.obj = { list: A.objectives, drone: [0, A.drone + A.drone2], cctv: [0, A.cctv.length], hvt: [0, 0], hold: A.hold ? 0 : 1, doze: 0, bus: 0, nades: [0, 0], hostages: 0, clear: 0, boss: 0, support: 0 };
  for (const wv of A.waves) for (const [, k, , min] of wv) if (KIND[k].hvt && (!min || n >= min)) G.obj.hvt[1]++;
  G.hvt[1] += G.obj.hvt[1] + (A.boss ? 1 : 0);
  G.friends = []; spawnFriends(A);
  G.enemies = G.enemies.filter(e => e.drone);
  A.cctv.forEach((c, i) => G.enemies.push({ cam: true, x: c.x, y: c.y, z: c.z, n: i + 1, on: true, state: 'on', t: rnd(TAU), hp: 1, flash: 0, K: { w: .8, hp: 1 }, kind: 'cam' }));
  G.lead = A.lead ? { x: A.lead[0], z: A.lead[1], aim: null, ax: 0, ay: 0, mode: 'point', t: 0 } : null;
  if (G.bus) { if (A.bus) { G.bus.tx = A.bus[0]; G.bus.tz = A.bus[1]; } }
  setPhase('play'); Sfx.go(); Sfx.music('hot');
  if (A.mode) { Modes.begin(A); if (A.say) say(A.say, 3.6); return; }
  if (A.boss) startBoss(A);
  else banner(A.name || 'ACTION!', '', C.ok, 1.6);
  if (A.say) say(A.say, 3.6);
  if (A.inside) { G.white = 1; Sfx.boom(); }
}
function spawnFriends(A) {
  for (const f of A.friends) {
    const [type, a, b, c, delay, dur] = f;
    if (type === 'chicken') G.friends.push({ type, x: A.cx + a, z: A.cz + b, hx: A.cx + a, hz: A.cz + b, dir: rnd(TAU), t: rnd(10), v: 0, model: (Math.random() * 3) | 0, scared: 0 });
    else if (type === 'monkey') G.friends.push({ type, x: A.cx + a, y: b, z: A.cz + c, t: 0, scared: 0 });
    else G.friends.push({ type, x0: A.cx + a, x1: A.cx + b, z: A.cz + c, delay: delay || 0, dur: dur || 20, t: 0, x: A.cx + a, scared: 0 });
  }
  for (const h of A.hostages || []) G.friends.push({ type: 'hostage', look: h.look, x: h.x, z: h.z, t: rnd(5), flinch: 0 });
}
function areaCleared(how) {
  const A = areaNow(), last = G.area + 1 >= G.st.areas.length;
  G.obj.clear = 1;
  if (how === 'time') banner('TASKFORCE PUSHES ON', 'The rest pull back.', C.amber, 1.8);
  else if (A.boss) { }
  else if (A.mode && Modes.cleared(A)) { }
  else if (A.hostages.length) banner('HOSTAGES SAFE', G.rescued + ' of 8 safe.', C.ok, 2.2);
  else banner('AREA CLEAR', '', C.ok, 1.4);
  for (const e of G.enemies) if (!e.drone && !e.cam && e.state !== 'dead' && e.state !== 'down') { e.state = 'out'; e.K = Object.assign({}, e.K, { hides: 1 }); e.leaving = 1; }
  G.pending = []; G.picks = []; G.hold = null; G.nades = [];
  Sfx.good(); Sfx.music('calm'); setPhase('areaclr');
  if (last && !A.boss && G.stage === 2) say('ROAD IS CLEAR!', 2);
}
function levelClear() {
  if (G.stage === 3) { Modes.startBoard(); return; }       // the escape ends at the bus
  if (G.stage === 4) { Modes.startRescue(); return; }     // the chase ends with the cavalry
  G.results = { title: 'LEVEL ' + G.stage + ' COMPLETE', sub: G.st.name, next: STAGE_DEFS[G.stage + 1].name };
  setPhase('lvlclr'); clearField(); G.banner = null; Sfx.good();
}
function finishMission() {
  // bonuses: hostages unhurt, stealth, accuracy
  const a = active(), shots = G.players.reduce((s, p) => s + p.shots, 0), hits = G.players.reduce((s, p) => s + p.hits, 0), acc = shots ? hits / shots : 0;
  const bonus = Math.round(G.rescued / 8 * 500) + G.stealth + Math.round(acc * 500 * .6 + 150);
  if (a.length) for (const p of a) p.score += Math.round(bonus / a.length);
  const score = teamScore(), pct = score / MAX_SCORE * 100, grade = pct >= 85 ? 'S' : pct >= 70 ? 'A' : pct >= 55 ? 'B' : 'C';
  const day = new Date().toISOString().slice(0, 10); let today = []; try { today = JSON.parse(keep('bth.day.' + day) || '[]'); } catch (e) { }
  today.push(+pct.toFixed(1)); keep('bth.day.' + day, JSON.stringify(today.slice(-200)));
  const pr = +pct.toFixed(1), rank = today.filter(v => v > pr).length + 1, best = Math.max(...today);
  const mvp = G.players.slice().sort((x, y) => y.score - x.score)[0];
  G.results = { score, pct, grade, acc, hvt: G.hvt.slice(), rank, best, mvp: mvp ? mvp.pid : null, hostages: G.rescued, hostHits: G.hostHits, route: G.route };
  setPhase('debrief'); Sfx.good(); Sfx.music('calm');
}
function startPressed() {
  if (G.phase === 'lobby') { if (!active().length && G.onStartFallback) G.onStartFallback(); if (active().length) startGame(); }
  else if (G.phase === 'train' && G.phaseT > .8) Modes.skipTrain();
  else if (G.phase === 'insert' && G.phaseT > 1.5) Modes.startBrief();
  else if ((G.phase === 'board' || G.phase === 'beach') && G.phaseT > 1) Modes.skip();
  else if (G.phase === 'brief' && G.phaseT > 1.5) startStage(1);
  else if (G.phase === 'lvlclr' && G.phaseT > 1.2) startStage(G.stage + 1);
  else if (G.phase === 'debrief' && G.phaseT > 2) toLobby();
}

// ---------- effects: sparks, smoke and text live on the screen; wreckage is real 3D ----------
function sparks(x, y, n, col) { for (let i = 0; i < n; i++) G.parts.push({ k: 0, x, y, vx: rnd(-260, 260), vy: rnd(-320, 60), g: 700, life: rnd(.15, .4), t: 0, col }); }
function smoke(x, y, n, s) { for (let i = 0; i < n; i++) G.parts.push({ k: 2, x: x + rnd(-20, 20) * s, y: y + rnd(-20, 20) * s, vx: rnd(-30, 30), vy: rnd(-70, -20), g: 0, life: rnd(.5, .9), t: 0, size: rnd(18, 40) * s }); }
function wreck(x, y, z, s, cols, n) {
  const cs = cols.map(h => col3(h).slice(0, 3));
  for (let i = 0; i < (n || 10); i++) G.debris.push({ x: x + rnd(-30, 30) * s, y: y + rnd(-20, 20) * s, z: z + rnd(-20, 20) * s, vx: rnd(-420, 420), vy: rnd(160, 760), vz: rnd(-260, 120), size: rnd(5, 16) * s, rot: rnd(TAU), vr: rnd(-10, 10), col: pick(cs), t: 0, life: rnd(.9, 1.6) });
  if (G.debris.length > 90) G.debris.splice(0, G.debris.length - 90);
}
function pop(text, x, y, col, size) { G.pops.push({ text, x, y, col, size: size || 24, t: 0 }); }
function boom(x, y, z, s) { const [sx, sy, zc] = Cam.project(x, y, z), k = zc > 0 ? F3 / zc : 1; sparks(sx, sy, 22, '#ffd27a'); smoke(sx, sy, 7, k * s * 3); G.flashes.push({ x: sx, y: sy, t: 0, col: '#fff', k: 3 * s * Math.min(2, k * 2) }); Sfx.boom(); G.shake = Math.max(G.shake, .45); }
const PANEL_H = 78;
// seats along the bottom: one plate per player, plus one "join in" plate while there is room
function panelRect(i) {
  const pn = G.players.length, n = Math.max(1, pn + (pn < 6 ? 1 : 0)), L = G.phase === 'lobby' ? VW * .24 + 30 : 24, R = VW - 24, gap = 16, w = Math.min(262, (R - L - gap * (n - 1)) / n), tot = n * w + gap * (n - 1);
  return { x: L + (R - L - tot) / 2 + i * (w + gap), y: VH - PANEL_H - 14, w, h: PANEL_H };
}
function panelCenter(pl) { const r = panelRect(pl.pi); return [r.x + r.w / 2, r.y + 8]; }

// ---------- shooting: a ray from the camera through the crosshair, stopped by whatever it meets first ----------
function shootScreen(sx, sy, a) {
  if (!G.world) return {};
  const o = Cam.p, d = Cam.ray(sx, sy), out = {}; let best = Infinity, res = {};
  const hit = (t, r) => { if (t < best) { best = t; res = r; } };
  for (const k of G.picks) hit(raySphere(o, d, k.x, k.y, k.z, 74 + a * (k.z - o[2]) / F3), { pick: k });
  for (const n of G.nades) if (n.t > .12) hit(raySphere(o, d, n.x, n.y, n.z, 26 + a * 1.4 * Math.max(200, n.z - o[2]) / F3), { nade: n });
  for (const e of G.enemies) { const t = rayEnemy(e, o, d, a, out); if (t < best) { best = t; res = e.K.civ ? { friend: e, civ: 1 } : { e, h: out.h }; } }
  for (const f of G.friends) hit(rayFriend(f, o, d), { friend: f });
  if (G.lead) hit(rayLead(G.lead, o, d), { friend: G.lead, lead: 1 });
  for (const c of G.world.cols) { if (Math.abs((c[0] + c[3]) / 2 - o[0]) > 3200 || (c[2] + c[5]) / 2 - o[2] > 6000 || c[5] < o[2]) continue; hit(rayBox(o, d, c[0], c[1], c[2], c[3], c[4], c[5]), { prop: c[6] || 1 }); }
  if (G.bus) hit(rayBox(o, d, G.bus.x - 125, 30, G.bus.z - 560, G.bus.x + 125, 320, G.bus.z + 560), { prop: 'bus' });
  Modes.rays(o, d, a, hit);
  if (G.boss) { const t = rayBoss(G.boss, o, d, a, out); if (t < best) { best = t; res = { boss: G.boss, h: out.h }; } }
  if (best < Infinity) res.pt = [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best];
  return res;
}
// One trigger pull with weapon w (0 rifle, 1 machine gun, 2 shotgun) at a screen point given as 0..1.
function fire(pl, nx, ny, w) {
  if (pl.downT > 0 || G.paused) return;
  w = w | 0; const W = WEAPONS[w] || WEAPONS[0];
  nx = clamp(+nx || 0, 0, 1); ny = clamp(+ny || 0, 0, 1);
  const sx = nx * VW, sy = ny * VH, col = PCOL[pl.slot], live = G.phase === 'play', gun = pl.src === 'gun';
  if (Modes.shot(pl, sx, sy)) return;          // votes, the torch, the steering wheel, sneaking
  pl.kick = 1; (w === 1 ? Sfx.mg : w === 2 ? Sfx.sg : Sfx.shot)(.8);
  const [px, py] = panelCenter(pl);
  G.tracers.push({ x0: px, y0: py, x1: sx, y1: sy, t: 0, col, w: w === 2 ? 6 : 3 });
  if (!live && !onRange()) { G.flashes.push({ x: sx, y: sy, t: 0, col, k: 1 }); return; }
  if (live) pl.shots++;
  if (live && G.hold && !G.hold.alert) holdBroken(pl, sx, sy);
  let any = false, bossDmg = 0; const n = W.pellets || 1, assist = w === 2 ? (gun ? 8 : 2) : gun ? 16 : 3;
  for (let i = 0; i < n; i++) {
    let qx = sx, qy = sy;
    if (w === 1) { const an = rnd(TAU), r = rnd(W.jitter); qx += Math.cos(an) * r; qy += Math.sin(an) * r; }
    else if (w === 2 && i) { const an = rnd(TAU), r = Math.sqrt(Math.random()) * W.spread; qx += Math.cos(an) * r; qy += Math.sin(an) * r; }
    G.flashes.push({ x: qx, y: qy, t: 0, col, k: n > 1 ? .5 : w === 1 ? .7 : 1 });
    const r = shootScreen(qx, qy, assist);
    if (r.pick) { grab(r.pick, pl); any = true; }
    else if (r.mx) { Modes.hit(r, pl, qx, qy, w, i); any = true; G.marks.push({ x: qx, y: qy, t: 0, col, big: r.h === 2 }); }
    else if (r.nade) { nadeDown(r.nade, pl); any = true; }
    else if (r.friend) { if (!i) hitFriend(r.friend, pl, qx, qy, r.lead); }
    else if (r.e) {
      const e = r.e; any = true; e.flash = 1; G.marks.push({ x: qx, y: qy, t: 0, col, big: r.h === 2 });
      if (e.cam) { if (e.on) camDown(e, pl, qx, qy); continue; }
      e.hp--; sparks(qx, qy, n > 1 ? 3 : 6, '#ffd27a');
      if (e.state === 'lock') e.lockT = Math.max(0, e.lockT - .35);
      if (e.hp <= 0) killEnemy(e, r.h === 2, pl, qx, qy); else if (!i) Sfx.clank();
    } else if (r.boss) {
      const b = r.boss, crit = r.h === 2; let dmg = (w ? (crit ? 2 : 1) : (crit ? 5 : 2)) * (b.state === 'run' ? 1.5 : 1);
      if (w === 2) { dmg = Math.min(dmg, 12 - bossDmg); bossDmg += dmg; }
      if (dmg > 0 && b.hp > 0) bossHit(b, pl, dmg, crit, qx, qy, !i);
      any = true; G.marks.push({ x: qx, y: qy, t: 0, col, big: crit });
    } else if (r.prop) { sparks(qx, qy, n > 1 ? 2 : 5, '#ffe6b0'); if (r.pt) { G.decals.push(r.pt); if (G.decals.length > 60) G.decals.shift(); } if (!i) Sfx.thunk(); }
  }
  if (any) { if (live) pl.hits++; pl.hitSeq++; pl.combo++; } else pl.combo = 0;
}
function killEnemy(e, crit, pl, qx, qy) {
  const live = G.phase === 'play';
  if (e.drone) {
    const q = dronePos(e), [sx, sy, zc] = Cam.project(q[0], q[1], q[2]), k = zc > 0 ? F3 / zc : 1;
    if (live) { award(pl, G.unit, sx, sy - 60 * k, 'DRONE ', C.ok, 28); G.obj.drone[0]++; }
    wreck(q[0], q[1], q[2], 1.6, ['#1e2024', '#5a5e62', '#d8dcd8'], 12); sparks(sx, sy, 16, '#ffd27a'); smoke(sx, sy, 5, k * 2); Sfx.boom(); e.state = 'dead'; return;
  }
  const P = ePose(e), [sx, sy, zc] = Cam.project(P.x, P.y + 120, P.z), k = zc > 0 ? F3 / zc : 1;
  if (live && e.K.w) award(pl, G.unit * e.K.w * (crit ? 1 : .85), sx, sy - 90 * k, crit ? 'HEADSHOT ' : '', crit ? C.amber : C.paper, crit ? 30 : 24);
  if (live) pl.kills++;
  if (e.kind === 'z' && e.state === 'doze' && live) { G.obj.doze = 1; award(pl, 60, sx, sy - 140 * k, 'SILENT TAKEDOWN ', C.ok, 26); }
  if (e.K.hvt && live) { G.obj.hvt[0]++; G.hvt[0]++; pop('HIGH-VALUE TARGET', sx, sy - 150 * k, C.gold, 26); }
  if (e.K.drops) dropPick(P.x, P.y + 120, (e.spot ? e.spot.prop.z : P.z) - 70, (G.dropN++ & 1) + 1);
  if (e.K.paper) { sparks(sx, sy, 10, '#ffe6b0'); Sfx.clank(); e.state = 'fold'; e.t = 0; return; }
  sparks(sx, sy, 10, '#ffd27a'); Sfx.down(); G.shake = Math.max(G.shake, .12);
  if (e.state === 'lock') G.lockCool = Math.max(G.lockCool, 1.2);
  e.state = 'down'; e.t = 0; e.fall = crit ? 1 : -1;
}
function camDown(e, pl, sx, sy) {
  e.on = false; e.flash = 1; sparks(sx, sy, 18, '#bfe8ff'); smoke(sx, sy, 3, 1); Sfx.zap(); G.shake = Math.max(G.shake, .1);
  if (G.phase === 'play') { G.obj.cctv[0]++; award(pl, G.unit * .8, sx, sy - 50, 'CCTV ' + e.n + ' DISABLED ', C.ok, 24); }
}
function hitFriend(f, pl, sx, sy, isLead) {
  if (f.type === 'hostage' || f.type === 'xh') { G.hostHits++; f.flinch = 1; if (!f.hurt) { f.hurt = 1; G.rescued = Math.max(0, G.rescued - 1); } penalty(pl, PEN_FRIEND, sx, sy - 40, "HOSTAGE HIT!  " + G.rescued + '/8 LEFT'); }
  else if (isLead) { penalty(pl, PEN_FRIEND, sx, sy - 40, 'FRIENDLY FIRE!'); say('CHECK YOUR FIRE!', 1.6); }
  else { G.civHits = (G.civHits || 0) + 1; f.scared = 1; if (f.state === 'up' || f.state === 'in') { f.state = 'out'; } penalty(pl, PEN_FRIEND, sx, sy - 40, f.type === 'buffalo' || f.type === 'chicken' || f.type === 'monkey' ? "DON'T SHOOT ANIMALS!" : "DON'T SHOOT CIVILIANS!"); }
  pl.combo = 0; sparks(sx, sy, 6, '#ffffff');
}
// Hold fire: a patrol walks past. Any shot gives the team away.
function holdBroken(pl, sx, sy) {
  const h = G.hold; h.alert = 1; h.t = Math.min(h.t, .9); G.obj.hold = -1;
  penalty(pl, 200, sx, sy - 40, 'ALERT! THEY HEARD YOU');
  banner('ALERT!', 'The patrol heard you. Reinforcements!', C.danger, 1.8, true); Sfx.siren(); say('CONTACT! WEAPONS FREE!', 2);
  for (const f of G.friends) if (f.type === 'patrol') f.run = 1;
  for (let i = 0; i < 2; i++) { const s = freeSpot(); if (s >= 0) G.pending.push({ spot: s, kind: 'g', d: .5 + i * .5 }); }
}
// Weapon pickups: a crate that pops out of a fallen officer and hovers. Whoever shoots it gets the weapon.
function dropPick(x, y, z, w) { G.picks.push({ x, y, z, ty: clamp(y + 40, 180, 360), vy: 420, w, t: 0, life: G.phase === 'lobby' ? 14 : 10 }); }
function grab(k, pl) {
  G.picks = G.picks.filter(q => q !== k);
  pl.grantSeq++; pl.grantW = k.w; pl.wLeft = WEAPONS[k.w].ammo; if (pl.src !== 'gun') pl.weapon = k.w;
  const [sx, sy] = Cam.project(k.x, k.y, k.z);
  pop(WEAPONS[k.w].name + '!', sx, sy - 50, PCOL[pl.slot], 34); sparks(sx, sy, 14, '#fff3c0'); Sfx.pick();
}
function damage(pl, from) {
  if (pl.inv > 0 || pl.downT > 0 || pl.gone) return;
  pl.dmgSeq++; pl.hurtT = .5; pl.inv = 1.5; pl.combo = 0; G.hurt = { col: PCOL[pl.slot], t: 1 }; G.shake = Math.max(G.shake, .7); Sfx.hurt();
  const [px, py] = panelCenter(pl);
  if (onRange()) { pop('HIT! Aim off the screen to raise your shield', px, py - 34, C.amber, 24); return; }
  pl.lives--; pl.taken++; pl.score = Math.max(0, pl.score - PEN_HIT);
  if (pl.lives <= 0) { pl.downT = 4; pl.score = Math.max(0, pl.score - PEN_DOWN); pop('MEDIC! DOWN 4s  -' + PEN_DOWN, px, py - 34, C.danger, 28); }
  else pop('HIT!  -' + PEN_HIT, px, py - 34, C.danger, 28);
}
function shootAt(e, tg) {
  const m = muzzle(e), [mx, my] = Cam.project(m[0], m[1], m[2]);
  Sfx.enemy(1);
  if (tg === 'bus') { const b = G.bus, [bx, by] = Cam.project(b.x - 120, rnd(100, 260), b.z - rnd(-400, 400)); G.tracers.push({ x0: mx, y0: my, x1: bx, y1: by, t: 0, col: '#ffd0a0', w: 5 }); sparks(bx, by, 12, '#ffd27a'); b.hits++; G.obj.bus++; penalty(null, 60, bx, by - 30, 'BUS HIT'); return; }
  if (tg.cover) { blockShot(tg, mx, my, false); return; }
  const [px, py] = panelCenter(tg);
  G.tracers.push({ x0: mx, y0: my, x1: px, y1: py, t: 0, col: '#ffd0a0', w: 6 });
  damage(tg);
}
// grenades and molotovs: thrown in an arc at the team. Shoot them out of the air.
function throwNade(fx, fy, fz, kind) {
  const tx = G.cam.x + rnd(-700, 700), tz = G.cam.z + rnd(260, 420), T = 1.55 * DIFF[G.diff].lock * (active().length > 3 ? .95 : 1.05);
  G.nades.push({ kind, x: fx, y: fy, z: fz, x0: fx, y0: fy, z0: fz, tx, tz, T, t: 0, spin: rnd(TAU) });
  G.obj.nades[1]++; G.nadesTotal[1]++; Sfx.whoosh();
}
function nadeDown(nd, pl) {
  G.nades = G.nades.filter(q => q !== nd); boom(nd.x, nd.y, nd.z, .6);
  G.obj.nades[0]++; G.nadesTotal[0]++;
  const [sx, sy] = Cam.project(nd.x, nd.y, nd.z); award(pl, Math.max(20, G.unit * .35), sx, sy - 50, nd.kind === 'molotov' ? 'MOLOTOV DOWN ' : 'GRENADE DOWN ', C.ok, 26);
}
function nadeLand(nd) {
  boom(nd.x, 10, nd.z, 1.2); G.white = Math.max(G.white, .35);
  if (nd.kind === 'molotov') G.fires.push({ x: nd.x, z: nd.z, t: 0 });
  for (const pl of G.players) { if (pl.gone || pl.downT > 0 || pl.cal) continue; const [px, py] = panelCenter(pl); if (pl.cover) blockShot(pl, px, py - 300, true, true); else damage(pl); }
}

// ---------- the shield: raised while a player is in cover. A real 3D object held just in front of the lens. ----------
const SH_DIST = 300;
function shieldPose(pl) {
  const n = G.players.length, r = panelRect(pl.pi), pw = n === 1 ? 380 : Math.min(r.w + 2, 258), up = easeOut(clamp(pl.shield, 0, 1)), k = pl.shKick, live = !G.reduce;
  const sx = r.x + r.w / 2, sy = lerp(VH + pw * 1.45, r.y + 34, up) + (live ? Math.sin(G.time * 2.1 + pl.slot) * 3 : 0) + k * 9;
  const d = SH_DIST - k * 14, sc = pw * d / F3;
  return { pw, m: M4.trs((sx - VW / 2) * d / F3, (VH / 2 - sy) * d / F3, d, sc, live ? Math.sin(G.time * 1.6 + pl.slot * 2) * .012 : 0, lerp(.6, .1, up) - k * .09, (VW / 2 - sx) / VW * .5) };
}
function shieldPt(P, lx, ly) {
  const m = P.m, lz = shZ(lx), z = m[2] * lx + m[6] * ly + m[10] * lz + m[14];
  return [VW / 2 + (m[0] * lx + m[4] * ly + m[8] * lz + m[12]) / z * F3, VH / 2 - (m[1] * lx + m[5] * ly + m[9] * lz + m[13]) / z * F3];
}
function blockShot(pl, fx, fy, soft, hard) {
  pl.shield = Math.max(pl.shield, .92);
  if (!soft || hard) { pl.shHits++; if (pl.shHits >= 3) breakShield(pl, fx, fy); }
  const P = shieldPose(pl), lx = rnd(-.36, .36), ly = rnd(.14, 1.08), [x, y] = shieldPt(P, lx, ly);
  G.tracers.push({ x0: fx, y0: fy, x1: x, y1: y, t: 0, col: soft ? '#ffe6a0' : '#ffd0a0', w: soft ? 3 : 6 });
  const an = -Math.PI / 2 + lx * 2.4 + rnd(-.35, .35), L = rnd(260, 460);
  G.tracers.push({ x0: x, y0: y, x1: x + Math.cos(an) * L, y1: y + Math.sin(an) * L, t: -.07, col: '#fff3c0', w: soft ? 2 : 3 });
  G.flashes.push({ x, y, t: 0, col: '#fff', k: soft ? .5 : .9 }); sparks(x, y, soft ? 7 : 16, '#fff3c0');
  pl.dents.push({ x: lx, y: ly, t: 0, a: rnd(TAU), s: soft ? .65 : 1, n: 5 + (Math.random() * 3 | 0) }); if (pl.dents.length > 10) pl.dents.shift();
  pl.shKick = Math.max(pl.shKick, soft ? .55 : 1);
  if (soft) pl.pingSeq++; else { pl.blockSeq++; pop('BLOCKED', shieldPt(P, 0, SH_H)[0], shieldPt(P, 0, SH_H)[1] - 16, C.signal, 28); G.shake = Math.max(G.shake, .18); }
  Sfx.ricochet(soft ? .5 : 1);
}

function breakShield(pl, fx, fy) {
  pl.shHits = 0; pl.shCool = 10; pl.cover = false; pl.blockSeq++;
  const r = panelRect(pl.pi); sparks(r.x + r.w / 2, r.y - 60, 30, '#cfefff'); sparks(r.x + r.w / 2, r.y - 120, 20, '#ffffff');
  pop('SHIELD BROKEN  ·  10s', r.x + r.w / 2, r.y - 80, C.danger, 30); Sfx.glass(); G.shake = Math.max(G.shake, .3);
}
// more players, more hostiles: extra gunmen per wave on top of the listed ones
const extraFor = n => Math.round((n - 1) * .6);

// ---------- spawning and enemy brains ----------
function spawn(spotIdx, kind) {
  if (spotIdx < 0) spotIdx = freeSpot();
  const spot = areaNow().spots[spotIdx]; if (!spot) return null;
  const K = KIND[kind];
  const e = { kind, K, spot, vis: 0, state: K.doze ? 'doze' : 'in', t: 0, hp: K.hp, lockT: 0, lockDur: 1, target: null, fireFx: 0, flash: 0, ph: rnd(TAU), shotT: rnd(.8, 1.6), first: true, beepT: 0, arm: -1.05, blocking: !K.civ && kind !== 't' };
  if (K.doze) { e.vis = 1; e.t = rnd(K.first[0], K.first[1]); }
  G.enemies.push(e); return e;
}
function freeSpot(minSX) {
  const spots = areaNow().spots, free = [];
  spots.forEach((s, i) => { if (G.enemies.some(e => e.spot === s && e.state !== 'dead')) return; if (minSX && Cam.project(s.prop.x0 + s.prop.uw / 2, 100, s.prop.z)[0] < minSX) return; free.push(i); });
  return free.length ? pick(free) : -1;
}
function spawnDrone(white) {
  const ltr = Math.random() < .5, y = rnd(520, 680), z = G.cam.z + rnd(1600, 2100);
  G.enemies.push({ drone: true, white, kind: 'd', K: { w: 1, hp: 1 }, hp: 1, t: 0, dur: 8.5, z, x0: G.cam.x + (ltr ? -1900 : 1900), x1: G.cam.x + (ltr ? 1900 : -1900), y0: y, y1: y + rnd(-70, 70), state: 'fly', flash: 0, fireFx: 0, blocking: false });
  if (white) say('SURVEILLANCE DRONE! TAKE IT DOWN!', 2.2); else say('DRONE! SHOOT IT DOWN!', 2);
}
function updateEnemies(dt) {
  const live = (G.phase === 'play' && !(G.hold && !G.hold.alert)) || onRange(), n = active().length;
  const targets = G.players.filter(p => !p.gone && p.downT <= 0 && !p.cal && (p !== G.driver || G.bt)), shields = targets.filter(p => p.cover);
  let locks = 0; for (const e of G.enemies) if (e.state === 'lock') locks++;
  const maxLocks = Math.max(1, Math.ceil(n / 2)), lockMul = DIFF[G.diff].lock * (n <= 1 ? 1.1 : 1);
  const breather = 2.2 * DIFF[G.diff].lock / (1 + .3 * (n - 1)), A = G.st.areas[G.area];
  G.lockCool -= dt;
  for (const e of G.enemies) {
    e.fireFx = Math.max(0, e.fireFx - dt * 6); e.flash = Math.max(0, e.flash - dt * 5);
    if (e.drone) { e.t += dt; if (e.t > e.dur) e.state = 'dead'; continue; }
    if (e.cam) { e.t += dt; continue; }
    if (e.state === 'down') { e.t += dt; if (e.t > .9) e.state = 'dead'; continue; }
    if (e.state === 'fold') { e.t += dt; e.vis = Math.max(0, 1 - e.t * 3); if (e.t > 1.4) e.state = 'dead'; continue; }
    if (e.state === 'out' || e.state === 'hid' || e.state === 'in' || e.K.civ) {
      // moving in and out of cover happens whatever the hold
      if (e.state === 'in') { e.vis += dt / .32; if (e.vis >= 1) { e.vis = 1; e.state = 'up'; const r = e.first ? e.K.first : e.K.again; e.t = rnd(r[0], r[1]); e.first = false; } continue; }
      if (e.state === 'out') { e.vis -= dt / .26; if (e.vis <= 0) { e.vis = 0; if (e.leaving || e.K.civ) e.state = 'dead'; else { e.state = 'hid'; e.t = rnd(.6, 1.2); } } continue; }
      if (e.state === 'hid') { e.t -= dt; if (e.t <= 0) e.state = 'in'; continue; }
      if (e.K.civ) { e.t -= dt; if (e.t <= 0) e.state = 'out'; continue; }
    }
    if (!live) continue;
    if (e.state === 'doze') { e.t -= dt; if (e.t <= 0) { e.state = 'up'; e.vis = 1; e.t = rnd(.8, 1.4); e.K = Object.assign({}, e.K, { doze: 0 }); pop('HE IS AWAKE!', Cam.project(ePose(e).x, 200, ePose(e).z)[0], Cam.project(ePose(e).x, 200, ePose(e).z)[1] - 40, C.danger, 26); } continue; }
    if (e.state === 'up') {
      e.t -= dt; e.shotT -= dt;
      if (e.shotT <= 0 && !e.K.paper && !(e.K.dummy && !(G.tr && G.tr.fire))) {       // covering fire: it never hurts, but it rattles off any shield that is up
        e.shotT = rnd(1, 2.2); e.fireFx = 1; const m = muzzle(e), [mx, my] = Cam.project(m[0], m[1], m[2]); Sfx.enemy(.45);
        if (shields.length && Math.random() < .75) blockShot(pick(shields), mx, my, true);
        else G.tracers.push({ x0: mx, y0: my, x1: rnd(0, VW), y1: VH + 40, t: 0, col: '#ffe6a0', w: 2 });
      }
      if (e.t <= 0 && e.kind === 't') { e.state = 'out'; continue; }
      if (e.t <= 0) {
        const onBus = A && A.busTargets && G.bus && G.phase === 'play' && Math.random() < .45 && !G.enemies.some(q => q.target === 'bus' && q.state === 'lock');
        if ((targets.length || onBus) && locks < maxLocks && G.lockCool <= 0) { e.state = 'lock'; e.lockT = 0; e.lockDur = e.K.lock * lockMul * (onBus ? 1.25 : 1); e.target = onBus || !targets.length ? 'bus' : pick(targets); e.beepT = 0; locks++; }
        else e.t = .5;
      }
    } else if (e.state === 'lock') {
      const tg = e.target;
      if (tg !== 'bus' && (!tg || tg.gone || tg.downT > 0 || tg.cal)) { e.state = 'up'; e.t = .6; continue; }
      e.lockT += dt; e.beepT -= dt; if (tg !== 'bus') tg.warn = .25;
      if (e.beepT <= 0) { Sfx.beep(); e.beepT = lerp(.28, .09, clamp(e.lockT / e.lockDur, 0, 1)); }
      if (e.lockT >= e.lockDur) {
        e.fireFx = 1;
        if (e.K.throws && tg !== 'bus') { const P = ePose(e); throwNade(P.x + 10, P.y + 170, P.z - 20, Math.random() < .35 ? 'molotov' : 'grenade'); }
        else shootAt(e, tg);
        G.lockCool = breather; if (e.K.hides && !e.fr) e.state = 'out'; else { e.state = 'up'; e.t = rnd(e.K.again[0], e.K.again[1]); }
      }
    }
  }
  G.enemies = G.enemies.filter(e => e.state !== 'dead');
}
function updateFriends(dt) {
  for (const f of G.friends) {
    f.t += dt;
    if (f.type === 'chicken') { if (f.scared) { f.dir += dt * 4; f.v = 260; f.scared = Math.max(0, f.scared - dt * .4); } else { if (Math.random() < dt * .6) f.dir += rnd(-2, 2); f.v = Math.sin(f.t * .7) > .2 ? 45 : 0; } f.x += Math.cos(f.dir) * f.v * dt; f.z += Math.sin(f.dir) * f.v * dt; if (Math.hypot(f.x - f.hx, f.z - f.hz) > 180) f.dir = Math.atan2(f.hz - f.z, f.hx - f.x); continue; }
    if (f.type === 'xh') { f.flinch = Math.max(0, (f.flinch || 0) - dt * 2); const k = clamp((f.t - f.delay) / f.dur, 0, 1); f.x = lerp(f.x0, f.x1, k); f.walk = f.t > f.delay && k < 1 && !f.hurt; if (k >= 1 || (f.hurt && f.t - f.delay > f.dur)) f.gone = 1; continue; }
    if (f.type === 'monkey' || f.type === 'hostage') { f.flinch = Math.max(0, (f.flinch || 0) - dt * 2); if (f.scared && f.type === 'monkey') { f.y += dt * 400; if (f.y > 1400) f.gone = 1; } continue; }
    // walkers
    const k = clamp((f.t - f.delay) / f.dur * (f.run ? 3 : f.scared ? 2.2 : 1), 0, 1); if (f.run || f.scared) f.delay -= dt * 1.5;
    f.x = lerp(f.x0, f.x1, k); f.walk = f.t > f.delay && k < 1; if (k >= 1) f.gone = 1;
  }
  G.friends = G.friends.filter(f => !f.gone);
}
function friendPos(f) { return f.type === 'monkey' ? [f.x, f.y, f.z] : [f.x, 0, f.z]; }
function rayFriend(f, o, d) {
  if (f.type !== 'chicken' && f.type !== 'monkey' && f.type !== 'hostage' && !f.walk) return Infinity;
  const [x, y, z] = friendPos(f), out = {};
  if (f.type === 'buffalo') return Math.min(rayBox(o, d, x - 150, 20, z - 50, x + 150, 150, z + 50), raySphere(o, d, x + (f.x1 > f.x0 ? 140 : -140), 98, z, 30));
  if (f.type === 'chicken') return raySphere(o, d, x, 26, z, 20);
  if (f.type === 'monkey') return raySphere(o, d, x, y + 36, z, 28);
  if (f.type === 'hostage') return rayPerson(x, -80, z, 0, 1, o, d, 0, out, 163, 80, 146);
  return rayPerson(x, 0, z, 0, 1, o, d, 0, out, 163, 10, 150);
}
function rayLead(L, o, d) { const out = {}; return rayPerson(L.x, -64, L.z, 0, 1, o, d, 0, out, 163, 96, 150); }

// ---------- bosses: the heavy gunner (level 1) and the hostile leader (level 3) ----------
function bossSpot(b, ci) {
  const p = b.covers[ci];
  if (p.open) { const q = p.open[0]; return { x: p.x0 + q.x + q.w / 2, z: p.z + (q.z || 34), y: p.floor || 0 }; }   // inside a stall or hut, behind its low cover
  return { x: p.x0 + p.uw / 2, z: p.z + p.d + (p.t === 'truck' ? 40 : 30), y: Math.max(-34, p.uh - 100) };
}
function startBoss(A) {
  const def = A.boss, n = Math.max(1, active().length), hp = Math.round((def.hp[0] + def.hp[1] * (n - 1)) * (G.diff === 0 ? .85 : G.diff === 2 ? 1.15 : 1));
  const b = { type: def.type, name: def.name, covers: def.covers.map(i => A.props[i]), ci: 0, hp, max: hp, state: 'rise', t: 0, vis: 0, flash: 0, timer: def.timer * DIFF[G.diff].time, spawnT: 2.5, atkT: 3.4, run: null, arm: -1, look: def.type === 'gunner' ? 'boss1' : 'boss2', sc: def.type === 'gunner' ? 1.12 : 1.06, share: A.pool * .7, step: 1 };
  const s = bossSpot(b, 0); Object.assign(b, s); G.boss = b;
  banner(def.name, def.type === 'gunner' ? 'Hit him together. Raise your shield when he opens up.' : 'Every hit counts. Shoot down his grenades.', C.danger, 3, true);
  G.obj.hvt[1]++;
}
function bossPose(b) {
  if (b.state === 'run') { const r = b.run, k = clamp(r.t / r.T, 0, 1), e = ease(k); return { x: lerp(r.x0, r.x1, e), y: 0, z: lerp(r.z0, r.z1, e) + Math.sin(k * Math.PI) * -260, sc: b.sc, tilt: 0, run: 1 }; }
  const v = easeOut(clamp(b.vis, 0, 1)); return { x: b.x, y: lerp(b.y - 140, b.y, v), z: b.z, sc: b.sc, tilt: 0 };
}
function rayBoss(b, o, d, a, out) {
  if (b.state === 'die' || b.state === 'sniped' || (b.state !== 'run' && b.vis < .4)) return Infinity;
  const P = bossPose(b), tol = a * (P.z - o[2]) / F3, s = P.sc;
  const th = raySphere(o, d, P.x, P.y + 163 * s, P.z, 13 * s + tol), tb = rayBox(o, d, P.x - 26 * s - tol, P.y + 10 * s - tol, P.z - 16 * s, P.x + 26 * s + tol, P.y + 152 * s + tol * .4, P.z + 16 * s);
  out.h = th < Infinity ? 2 : 1; return Math.min(th, tb);
}
function bossHit(b, pl, dmg, crit, sx, sy, sound) {
  if (b.state === 'die' || b.state === 'sniped') return;
  const before = b.hp; b.hp = Math.max(0, b.hp - dmg); b.flash = 1; if (b.run) b.run.hit = 1;
  award(pl, b.share * (before - b.hp) / b.max, sx, sy - 30, crit ? 'HEADSHOT ' : '', crit ? C.amber : C.paper, crit ? 28 : 22);
  if (sound) Sfx.clank(); sparks(sx, sy, crit ? 10 : 5, '#ffd27a');
  if (b.hp <= 0) { b.state = 'die'; b.t = 0; G.obj.boss = 1; G.obj.hvt[0]++; G.hvt[0]++; G.enemies.forEach(e => { if (!e.drone && !e.cam) { e.state = 'out'; e.leaving = 1; } }); G.nades = []; banner(b.type === 'gunner' ? 'GUNNER DOWN' : 'LEADER DOWN', '', C.ok, 2, true); Sfx.music('calm'); say(b.type === 'gunner' ? 'NICE WORK. MOVE UP!' : 'HE IS DOWN! GET THEM HOME!', 2.4); return; }
  if (b.state !== 'run' && b.step < 3 && b.hp <= b.max * (1 - b.step / 3)) bossMove(b);
}
function bossMove(b) {
  const from = bossPose(b), to = bossSpot(b, b.step); b.ci = b.step; b.step++;
  b.run = { x0: from.x, z0: from.z, x1: to.x, z1: to.z, t: 0, T: 2.3 * DIFF[G.diff].lock, hit: 0 }; b.state = 'run'; Object.assign(b, to); b.vis = 1;
  if (b.type === 'leader') banner('HIT HIM BEFORE HE REACHES COVER', '', C.danger, 2, true); else say('HE IS MOVING!', 1.6);
}
function updateBoss(dt) {
  const b = G.boss, live = G.phase === 'play';
  b.flash = Math.max(0, b.flash - dt * 5); b.t += dt;
  const aim = b.state === 'aim' || b.state === 'burst' ? .08 : -.5; b.arm += (aim - b.arm) * Math.min(1, dt * 8);
  if (b.state !== 'die' && b.state !== 'sniped' && live) {
    b.timer -= dt; const sec = Math.ceil(b.timer); if (sec !== b.tick && sec <= 10 && sec > 0) Sfx.tick(); b.tick = sec;
    if (b.timer <= 0) { b.timer = 0; b.state = 'sniped'; b.t = 0; G.nades = []; banner('TASKFORCE SNIPER', 'Target down. Fewer points.', C.amber, 2.4, true); Sfx.sniper(); const P = bossPose(b), [hx, hy] = Cam.project(P.x, P.y + 163 * P.sc, P.z); G.tracers.push({ x0: -20, y0: 140, x1: hx, y1: hy, t: 0, col: '#fff3c0', w: 5 }); sparks(hx, hy, 20, '#ffd27a'); G.enemies.forEach(e => { if (!e.drone && !e.cam) { e.state = 'out'; e.leaving = 1; } }); Sfx.music('calm'); return; }
    // support gunners keep coming
    b.spawnT -= dt; const alive = G.enemies.filter(e => !e.drone && !e.cam && e.state !== 'down').length;
    if (b.spawnT <= 0 && alive < (b.step > 1 ? 3 : 2)) { const i = freeSpot(); if (i >= 0) spawn(i, b.type === 'leader' ? (Math.random() < .4 ? 'x' : 'g') : (Math.random() < .3 ? 's' : 'g')); b.spawnT = b.step > 1 ? 2.4 : 3.2; }
  }
  if (b.state === 'rise') { b.vis += dt / 1; if (b.vis >= 1) { b.vis = 1; b.state = 'idle'; b.t = 0; } }
  else if (b.state === 'idle') {
    if (!live) return; b.atkT -= dt;
    if (b.atkT <= 0) {
      if (b.type === 'leader' && Math.random() < .55) { const P = bossPose(b); throwNade(P.x + 14, P.y + 178, P.z - 20, Math.random() < .5 ? 'molotov' : 'grenade'); b.atkT = rnd(2.6, 3.6) * DIFF[G.diff].lock; say(pick(['GRENADE!', 'INCOMING!', 'MOLOTOV!']), 1.2); }
      else { b.state = 'aim'; b.t = 0; b.aimT = (b.type === 'gunner' ? 1.5 : 1.2) * DIFF[G.diff].lock; Sfx.siren(); if (b.type === 'gunner') banner('SHIELDS UP!', '', C.danger, b.aimT, true); }
    }
  } else if (b.state === 'aim') {
    for (const pl of G.players) if (!pl.gone && pl.downT <= 0 && !pl.cal) pl.warn = .25;
    if (b.t >= b.aimT) { b.state = 'burst'; b.t = 0; b.shots = 0; }
  } else if (b.state === 'burst') {
    // a raking burst across the whole team: shields block it
    const every = b.type === 'gunner' ? .09 : .16, total = b.type === 'gunner' ? 8 : 3;
    if (b.t >= b.shots * every && b.shots < total) {
      b.shots++; const P = bossPose(b), [mx, my] = Cam.project(P.x + 8, P.y + 136 * P.sc, P.z - 90); Sfx.enemy(1); G.shake = Math.max(G.shake, .25);
      const tg = G.players.filter(p => !p.gone && p.downT <= 0 && !p.cal);
      if (tg.length) { const pl = tg[b.shots % tg.length]; if (pl.cover) blockShot(pl, mx, my, b.shots > tg.length); else if (b.shots <= tg.length) { const [px, py] = panelCenter(pl); G.tracers.push({ x0: mx, y0: my, x1: px, y1: py, t: 0, col: '#ffd0a0', w: 6 }); damage(pl); } }
      b.fire = 1;
    }
    if (b.shots >= total && b.t > total * every + .2) { b.state = 'idle'; b.atkT = rnd(2.8, 3.8) * DIFF[G.diff].lock * (b.step > 1 ? .85 : 1); }
  } else if (b.state === 'run') {
    const r = b.run; r.t += dt;
    if (r.t >= r.T) { b.state = 'idle'; b.atkT = 1.2; b.vis = 1; if (b.type === 'leader' && !r.hit && live) { b.hp = Math.min(b.max, b.hp + b.max * .1); const P = bossPose(b), [sx, sy] = Cam.project(P.x, P.y + 200, P.z); pop('REACHED COVER  +10%', sx, sy - 30, C.danger, 28); } b.run = null; }
  } else if (b.state === 'die' || b.state === 'sniped') { if (b.t > 2.2) { G.boss = null; areaCleared('boss'); } }
  b.fire = Math.max(0, (b.fire || 0) - dt * 6);
}

// ---------- one frame of the game ----------
function update(dt) {
  const rdt = dt; Modes.timeScale(rdt); dt *= G.ts;          // bullet time slows the world, not the players' hands
  G.time += dt; G.phaseT += rdt;
  if (!['lobby', 'train', 'brief', 'debrief', 'vote', 'insert', 'board', 'beach', 'lvlclr'].includes(G.phase) && !(G.cut && G.cut.play)) G.mission += rdt;
  const sorted = G.players.slice().sort((a, b) => a.slot - b.slot); sorted.forEach((p, i) => p.pi = i);
  for (const pl of G.players) {
    const k = 1 - Math.exp(-rdt / (pl.src === 'gun' ? (pl.relay ? .07 : STANDALONE ? .022 : .045) : .004));
    pl.shCool = Math.max(0, pl.shCool - rdt); if (pl.shCool > 0 && !G.sn) pl.cover = false;
    pl.x += (pl.tx - pl.x) * k; pl.y += (pl.ty - pl.y) * k;
    pl.kick = Math.max(0, pl.kick - dt * 7); pl.inv = Math.max(0, pl.inv - dt); pl.warn = Math.max(0, pl.warn - dt); pl.hurtT = Math.max(0, pl.hurtT - dt);
    const up = pl.cover && !pl.gone && pl.downT <= 0;
    if (up && !pl.wasCover) (G.sn && !G.sn.alarm ? Sfx.rustle : Sfx.shield)(); pl.wasCover = up;
    pl.shield = clamp(pl.shield + (up ? rdt / .16 : -rdt / .22), 0, 1); pl.shKick = Math.max(0, pl.shKick - rdt * 4.5);
    if (pl.dents.length) { for (const d of pl.dents) d.t += dt; if (pl.dents[0].t > 5 || pl.shield <= 0) pl.dents.shift(); }
    if (pl.downT > 0) { pl.downT -= dt; if (pl.downT <= 0) { pl.downT = 0; pl.lives = 3; pl.inv = 2; } }
  }
  if (G.say) { G.say.t += rdt; if (G.say.t > G.say.dur) G.say = null; }
  if (G.phase === 'lobby') {
    if (!G.reduce) { G.cam.yaw = Math.sin(G.time * .22) * .025; G.cam.z = Math.sin(G.time * .17) * 40; }
    G.dummyT -= dt;
    if (G.dummyT <= 0 && G.enemies.length < 3) { const i = freeSpot(VW * .24 + 130); if (i >= 0) spawn(i, 't'); G.dummyT = 1.3; }
    G.pickT -= dt; if (G.pickT <= 0 && !G.picks.length) { G.pickT = 9; const y = rnd(240, 300); G.picks.push({ x: G.cam.x + rnd(200, 900), y, z: 1500, ty: y, vy: 0, w: (G.dropN++ & 1) + 1, t: 0, life: 14 }); }
  } else if (Modes.phase(G.phase, dt, rdt)) { }      // the vote, the cutscenes, the bus chase finale
  else if (G.phase === 'brief') { if (G.phaseT > 14) startStage(1); }
  else if (G.phase === 'intro') { G.cam.z = areaNow().cz + (G.reduce ? 0 : lerp(-460, -150, ease(clamp(G.phaseT / 3.2, 0, 1)))); if (G.phaseT > 3.2) beginArea(); }
  else if (G.phase === 'play' && areaNow().mode) { Modes.play(areaNow(), dt, rdt); updateLead(dt); }
  else if (G.phase === 'play') {
    const A = areaNow();
    G.cam.z = A.cz + (G.reduce ? 0 : G.camIn * (1 - easeOut(clamp(G.phaseT / .9, 0, 1))));
    G.areaT -= dt;
    for (const p of G.pending) { p.d -= dt; if (p.d <= 0) { if (p.spot >= 0 || freeSpot() >= 0) spawn(p.spot, p.kind); p.done = true; } }
    G.pending = G.pending.filter(p => !p.done);
    // hold fire / stay quiet
    if (G.hold) {
      const h = G.hold; h.t -= dt; const sec = Math.ceil(h.t); if (sec !== h.sec && !h.alert) { h.sec = sec; Sfx.tick(); }
      if (h.t <= 0) { if (!h.alert) { G.obj.hold = 1; const a = active(); for (const p of a) p.score += Math.round(150 / Math.max(1, a.length)); G.stealth += 150; banner('CLEAN', 'Patrol passed. Weapons free.', C.ok, 1.6, true); say('WEAPONS FREE!', 1.6); } G.hold = null; G.holdDone = true; G.gap = .4; }
    }
    if (A.boss) { if (G.boss) updateBoss(dt); }
    else if (!G.hold && !G.pending.length && !G.enemies.some(e => e.blocking && e.state !== 'dead')) {
      G.gap -= dt;
      if (G.gap <= 0) {
        if (G.wave + 1 < A.waves.length) {
          G.wave++; const n = active().length; let last = 0; for (const [s, k, d, min] of A.waves[G.wave]) if (!min || n >= min) { G.pending.push({ spot: s, kind: k, d: d || 0 }); last = Math.max(last, d || 0); } G.gap = .45;
          for (let i = 0; i < extraFor(n); i++) G.pending.push({ spot: -1, kind: Math.random() < .25 ? 's' : 'g', d: last + .45 * (i + 1) });
          if (A.hold && !G.holdDone && G.wave === A.hold.wave) G.holdAt = 1.2;
        } else if (G.obj.cctv[0] >= G.obj.cctv[1]) areaCleared();
        else { if (G.camWait === null) { G.camWait = 8; say('CAMERAS STILL ACTIVE! TAKE THEM OUT!', 3); } G.camWait -= dt; if (G.camWait <= 0) areaCleared(); }
      }
    }
    if (G.holdAt !== undefined && G.holdAt !== null) { G.holdAt -= dt; if (G.holdAt <= 0) { G.holdAt = null; startHold(A.hold); } }
    if (G.phase === 'play' && !G.hold && (A.drone || A.drone2) && G.droneN < A.drone + A.drone2) { G.droneT -= dt; if (G.droneT <= 0) { G.droneT = 12; G.droneN++; spawnDrone(G.droneN > A.drone); } }
    if (G.phase === 'play' && !A.boss && G.areaT <= 0) areaCleared('time');
    updateLead(dt);
  } else if (G.phase === 'areaclr') {
    updateLead(dt);
    if (G.phaseT > (areaNow().mode ? 2.4 : 1.6)) {
      if (G.area + 1 < G.st.areas.length) {
        const B = G.st.areas[G.area + 1]; setPhase('move'); G.camFrom = [G.cam.x, G.cam.z]; G.camTo = [B.cx, B.cz, B.camY === undefined ? CAM_Y : B.camY, B.pitch === undefined ? CAM_PITCH : B.pitch]; G.moveCut = B.cut;
        banner(B.cutText || (B.cut ? 'BREACH' : 'MOVE UP'), '', C.amber, 2.4);
        if (G.bus && B.bus) { G.bus.fx = G.bus.x; G.bus.fz = G.bus.z; G.bus.tx = B.bus[0]; G.bus.tz = B.bus[1]; }
      } else levelClear();
    }
  } else if (G.phase === 'move') {
    const k = clamp(G.phaseT / 2.8, 0, 1), sw = Math.sin(k * Math.PI), [fx, fz] = G.camFrom, [tx, tz] = G.camTo;
    if (G.moveCut) { G.fade = k < .5 ? k * 2 : 2 - k * 2; if (k >= .5) { G.cam.x = tx; G.cam.z = tz; } }
    else {
      G.cam.x = lerp(fx, tx, ease(k)); G.cam.z = lerp(fz, tz, ease(k)) + 60 * sw;
      const head = Math.atan2(tx - fx, tz - fz); G.cam.yaw = (Math.abs(tx - fx) > 50 ? head * .5 : 0) * sw;
      G.cam.y = CAM_Y + (G.reduce ? 0 : Math.sin(G.phaseT * 11) * 7 * sw);
    }
    if (G.bus && G.bus.fx !== undefined) { G.bus.x = lerp(G.bus.fx, G.bus.tx, ease(k)); G.bus.z = lerp(G.bus.fz, G.bus.tz, ease(k)); }
    if (G.moveCut && k >= .5 && G.camTo.length > 2) { G.cam.y = G.camTo[2]; G.cam.pitch = G.camTo[3]; }
    if (k >= 1) { G.fade = 0; G.area++; G.enemies = G.enemies.filter(e => e.drone); if (G.bus) delete G.bus.fx; beginArea(); }
  } else if (G.phase === 'lvlclr') { if (G.phaseT > 9) startStage(G.stage + 1); }

  for (const nd of G.nades) { nd.t += dt; const k = nd.t / nd.T; nd.x = lerp(nd.x0, nd.tx, k); nd.z = lerp(nd.z0, nd.tz, k); nd.y = lerp(nd.y0, 30, k) + Math.sin(k * Math.PI) * 420; nd.spin += dt * 9; if (k >= 1) { nd.done = 1; nadeLand(nd); } }
  G.nades = G.nades.filter(n => !n.done);
  for (const f of G.fires) f.t += dt; G.fires = G.fires.filter(f => f.t < 3.5);
  updateEnemies(dt); updateFriends(dt); Modes.after(dt, rdt);
  for (const k of G.picks) { k.t += dt; if (k.vy !== 0) { k.vy -= 900 * dt; k.y += k.vy * dt; if (k.vy < 0 && k.y <= k.ty) { k.y = k.ty; k.vy = 0; } } }
  G.picks = G.picks.filter(k => k.t < k.life);
  for (const d of G.debris) { d.t += dt; d.vy -= 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.rot += d.vr * dt; if (d.y < d.size * .5 && d.vy < 0) { d.y = d.size * .5; d.vy *= -.35; d.vx *= .6; d.vz *= .6; d.vr *= .5; } }
  G.debris = G.debris.filter(d => d.t < d.life);
  for (const p of G.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  G.parts = G.parts.filter(p => p.t < p.life); if (G.parts.length > 420) G.parts.splice(0, G.parts.length - 420);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 1.1);
  for (const p of G.tracers) p.t += dt; G.tracers = G.tracers.filter(p => p.t < .14);
  for (const p of G.flashes) p.t += dt; G.flashes = G.flashes.filter(p => p.t < .12);
  for (const p of G.marks) p.t += dt; G.marks = G.marks.filter(p => p.t < .35);
  if (G.banner) { G.banner.t += rdt; if (G.banner.t >= G.banner.dur) G.banner = null; }
  G.shake = Math.max(0, G.shake - rdt * 2.4); G.white = Math.max(0, G.white - rdt * 2.5);
  if (G.hurt) { G.hurt.t -= dt * 2.2; if (G.hurt.t <= 0) G.hurt = null; }
}
function startHold(h) {
  G.hold = { t: h.dur, dur: h.dur, text: h.text, alert: 0, sec: 0 };
  banner(h.text, h.text === 'HOLD FIRE' ? 'A patrol is passing. Do not shoot.' : 'Lead says: wait.', C.danger, 1.8); Sfx.siren();   // mid-screen: the countdown box keeps the top
  say(h.text + '!', h.dur);
  const A = areaNow();
  for (const [x0, x1, z] of h.patrol) for (let i = 0; i < 2; i++) G.friends.push({ type: 'patrol', x0: A.cx + x0 - i * 160 * Math.sign(x1 - x0), x1: A.cx + x1 - i * 160 * Math.sign(x1 - x0), z: A.cz + z + i * 60, delay: 0, dur: h.dur + 1.2, t: 0, x: A.cx + x0, scared: 0 });
}
// the taskforce lead in the foreground: points at the most urgent threat, raises a fist to hold
function updateLead(dt) {
  const L = G.lead; if (!L) return; L.t += dt;
  L.mode = (G.hold && !G.hold.alert) || (G.sn && !G.sn.alarm && (G.sn.seen || G.sn.soon)) ? 'fist' : 'point';
  let tgt = null, best = -1;
  if (G.boss && G.boss.state !== 'die' && G.boss.state !== 'sniped') { const P = bossPose(G.boss); tgt = [P.x, P.y + 150, P.z]; }
  else for (const e of G.enemies) { if (e.state === 'dead' || e.state === 'down' || e.K.civ) continue; let s = e.state === 'lock' ? 3 : e.drone ? 2 : e.cam && e.on ? 1.5 : e.vis > .5 ? 1 : 0; if (e.cam && !e.on) s = 0; if (s > best) { best = s; tgt = e.drone ? dronePos(e) : e.cam ? [e.x, e.y, e.z] : headOf(e); } }
  if (!tgt && G.nades.length) tgt = [G.nades[0].x, G.nades[0].y, G.nades[0].z];
  if (!tgt) tgt = Modes.leadTarget();
  const sh = [L.x + 21, -64 + 141, L.z];
  if (tgt) { const dx = tgt[0] - sh[0], dy = tgt[1] - sh[1], dz = tgt[2] - sh[2], h = Math.hypot(dx, dz); L.ay += (Math.atan2(-dx, -dz) - L.ay) * Math.min(1, dt * 6); L.ax += (Math.atan2(dy, h) - L.ax) * Math.min(1, dt * 6); L.has = 1; }
  else { L.ax += (-.9 - L.ax) * Math.min(1, dt * 3); L.has = 0; }
}
