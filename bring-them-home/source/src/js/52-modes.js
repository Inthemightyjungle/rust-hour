// ---------- the mission's set pieces: the vote, the insertion, sneaking in, the blowtorch, the breach,
// the escape on foot, the bus chase and the rescue. update() and the draw code call in here. ----------
// hostages on their feet (walking, boarding, waving on the beach), and the lead waving people on
for (let i = 1; i <= 8; i++) { const h = LOOKS['h' + i]; LOOKS['w' + i] = Object.assign({}, h, { seat: 0, arms: 'relaxed' }); LOOKS['u' + i] = Object.assign({}, h, { seat: 0, arms: 'up' }); }
const W_LOOKS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'];
LOOKS.leadUp = Object.assign({}, LOOKS.lead, { arms: 'up', nvg: 0 });

const Modes = (() => {
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const live = () => active().filter(p => !p.cal);
  const nPl = () => Math.max(1, live().length);
  const ready = () => G.players.filter(p => !p.gone && !p.cal && p.downT <= 0);
  const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);        // a person turned to look along (dx, dz)
  const alive = e => !e.cam && !e.drone && !e.K.civ && e.state !== 'dead' && e.state !== 'down';
  const L3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const mixLight = (a, b, k) => ({ sun: a.sun, sunCol: L3(a.sunCol, b.sunCol, k), amb: L3(a.amb, b.amb, k), fog: L3(a.fog, b.fog, k), fogK: lerp(a.fogK, b.fogK, k) });
  function look(x, y, z, tx, ty, tz) { const dx = tx - x, dy = ty - y, dz = tz - z; G.cam.x = x; G.cam.y = y; G.cam.z = z; G.cam.yaw = Math.atan2(dx, dz); G.cam.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }

  // ---------- hostiles out in the open (no cover prop): they can run to a spot, then fight from there ----------
  function foe(kind, x, z, K) {
    const k = Object.assign({}, KIND[kind], { hides: 0 }, K || {});
    const e = { kind, K: k, fr: { x, y: 0, z, yaw: 0, run: 0 }, vis: 1, state: 'in', t: 0, hp: k.hp, lockT: 0, lockDur: 1, target: null, fireFx: 0, flash: 0, ph: rnd(TAU), shotT: rnd(.8, 1.6), first: true, beepT: 0, arm: -1.05, blocking: true };
    if (k.hvt && G.obj) { G.obj.hvt[1]++; G.hvt[1]++; }
    face(e); G.enemies.push(e); return e;
  }
  function face(e) { e.fr.yaw = faceYaw(G.cam.x - e.fr.x, G.cam.z - e.fr.z); }
  // somewhere the team can see: a hostile that is off the screen gets back into view
  function onScreen(x, z, m) { const q = Cam.project(x, 120, z); return q[2] > 250 && q[0] > (m || 200) && q[0] < VW - (m || 200); }
  function viewSpot(x, z) { return [G.cam.x + clamp(x - G.cam.x, -560, 560), Math.max(z, G.cam.z + 1150)]; }
  function runner(kind, from, to, K) { const e = foe(kind, from[0], from[1], K); e.state = 'run'; e.go = to; e.fr.run = 1; e.spd = rnd(400, 480); return e; }

  // ---------- 1. the vote: shoot AIR or SEA ----------
  const VOTE = [{ k: 'air', cx: VW * .285, t: 'BY AIR', s: 'C-130 Hercules · static-line jump into the jungle' }, { k: 'sea', cx: VW * .715, t: 'BY SEA', s: 'Rigid inflatable boat · beach landing at first light' }];
  const voteRect = i => ({ x: VOTE[i].cx - 380, y: 170, w: 760, h: 450 });
  function startVote() {
    loadStage(0); G.area = 0; setCam(0, 0); clearField(); G.bus = null; G.lightOv = null; G.noFar = false; G.cut = null;
    G.vote = { t: 0, dur: 12, votes: {}, done: 0, win: '', flash: [0, 0] };
    setPhase('vote'); Sfx.amb('jungle');
  }
  function voteShot(pl, sx, sy) {
    const V = G.vote; if (!V || V.done) return;
    for (let i = 0; i < 2; i++) {
      const r = voteRect(i); if (sx < r.x || sx > r.x + r.w || sy < r.y || sy > r.y + r.h) continue;
      if (V.votes[pl.pid] !== VOTE[i].k) { V.votes[pl.pid] = VOTE[i].k; V.flash[i] = 1; Sfx.ding(); pop((pl.slot + 1) + 'P VOTES ' + VOTE[i].t.slice(3), sx, sy - 40, PCOL[pl.slot], 26); pl.hitSeq++; }
      return;
    }
  }
  function updateVote(dt) {
    const V = G.vote; V.t += dt; V.flash = V.flash.map(f => Math.max(0, f - dt * 3));
    if (!V.done) {
      const ps = live(), n = ps.filter(p => V.votes[p.pid]).length;
      if (ps.length && n === ps.length && V.t > 1.2) V.dur = Math.min(V.dur, V.t + 1.6);
      const sec = Math.ceil(V.dur - V.t); if (sec !== V.sec && sec <= 5 && sec > 0) Sfx.tick(); V.sec = sec;
      if (V.t >= V.dur) {
        let air = 0, sea = 0; for (const p of ps) { if (V.votes[p.pid] === 'air') air++; else if (V.votes[p.pid] === 'sea') sea++; }
        V.tally = [air, sea]; V.win = air > sea ? 'air' : sea > air ? 'sea' : Math.random() < .5 ? 'air' : 'sea'; V.done = V.t; G.route = V.win;
        const sub = air === sea ? (air ? 'A tie, so the lead tossed a coin.' : 'No votes, so the lead tossed a coin.') : Math.max(air, sea) + ' votes to ' + Math.min(air, sea) + '.';
        banner(V.win === 'air' ? 'BY AIR!' : 'BY SEA!', sub, C.gold, 2.2, true); Sfx.good();
      }
    } else if (V.t - V.done > 2.4) startInsert();
  }

  // ---------- 2. the insertion cutscenes ----------
  function startInsert() {
    const air = G.route !== 'sea'; loadStage(air ? 5 : 6); G.area = 0; clearField(); G.bus = null; G.vote = null; G.banner = null; G.fade = 0;
    const A = G.st.areas[0]; setCam(A.cx, A.cz);
    const team = [];
    if (air) for (let i = 0; i < 6; i++) team.push({ look: i === 0 ? 'lead' : i % 3 === 2 ? 'tf2' : 'tf', x: i === 0 ? 0 : i % 2 ? 92 : -92, y: 0, z: i === 0 ? 860 : -880 + ((i - 1) >> 1) * 360, yaw: i === 0 ? 0 : Math.PI, go: i === 0 ? 4.75 : 4.9 + i * .3, ph: rnd(TAU) });
    else for (let i = 0; i < 5; i++) team.push({ look: i % 2 ? 'tf2' : 'tf', bx: i % 2 ? 62 : -62, bz: 110 + (i >> 1) * 150, ph: rnd(TAU), go: 5.6 + i * .16, yaw: Math.PI });
    if (!air) team.push({ look: 'lead', bx: 0, bz: 430, ph: 0, go: 5.45, yaw: Math.PI });
    G.cut = { kind: air ? 'air' : 'sea', t: 0, team, ramp: -Math.PI / 2, door: 0, green: 0, boat: { x: 260, z: -6400 }, bob: 0, cap: air ? ['C-130 HERCULES', 'ALTITUDE 1,200 FT  ·  0347 HOURS  ·  RED LIGHT'] : ['RIGID INFLATABLE BOAT', 'COAST APPROACH  ·  0412 HOURS'] };
    setPhase('insert'); Sfx.music('off'); Sfx.amb(air ? 'off' : 'sea'); Sfx.motor(air ? .8 : 1, air ? 38 : 72);
    if (air) say('STAND UP. HOOK UP. CHECK EQUIPMENT.', 2.2); else say('EYES ON THE TREELINE. WE HIT THE BEACH IN FIVE.', 3);
  }
  function updateAir(cu, t, dt) {
    const open = clamp((t - 2) / 2.4, 0, 1);
    cu.ramp = lerp(-Math.PI / 2, .25, ease(open)); cu.door = lerp(0, Math.PI / 2, ease(open)); cu.green = t > 4.6 ? 1 : 0;
    let x = 0, y = 175, z = -1250, pitch = 0, yaw = Math.sin(t * .7) * .02;
    const run = clamp((t - 5.3) / 2.3, 0, 1);
    if (t < 7.6) { z = lerp(-1250, 1180, run < .5 ? 2 * run * run : 1 - Math.pow(-2 * run + 2, 2) / 2); y = 175 + (run > 0 && run < 1 ? Math.abs(Math.sin(t * 10)) * 7 : Math.sin(t * 1.3) * 2); }
    else {
      const f = t - 7.6; z = 1180 + 560 * Math.min(f, 3) - 40 * Math.min(f, 3) ** 2; yaw = Math.sin(t * .9) * .05;
      if (t < 8.8) { y = 175 - 900 * f * f; pitch = -1.15 * ease(clamp(f / .9, 0, 1)); }
      else { y = 175 - 900 * 1.44 - 760 * (t - 8.8); pitch = -lerp(1.15, .62, ease(clamp((t - 8.8) / 1.1, 0, 1))); }
      x = Math.sin(t * .4) * 60;
    }
    G.cam.x = x; G.cam.y = y; G.cam.z = z; G.cam.pitch = pitch; G.cam.yaw = yaw;
    G.lightOv = t < 7.6 ? mixLight(LIGHT.c130in, LIGHT.c130go, open * (cu.green ? 1 : .7)) : mixLight(LIGHT.c130go, LIGHT.sky, clamp(t - 7.6, 0, 1));
    if (!cu.s1 && t > 2) { cu.s1 = 1; Sfx.thump(); Sfx.wind(.5, 500); }
    if (!cu.s2 && cu.green) { cu.s2 = 1; Sfx.ding(); say('GREEN LIGHT! GO GO GO!', 2.2); cu.cap = ['GREEN LIGHT', 'JUMP  ·  JUMP  ·  JUMP']; }
    if (!cu.s3 && t > 7.6) { cu.s3 = 1; Sfx.motor(0); Sfx.wind(1, 900); cu.cap = null; }
    if (!cu.s4 && t > 8.8) { cu.s4 = 1; Sfx.thump(); Sfx.wind(.3, 420); G.shake = .5; cu.cap = ['CANOPY OPEN', 'DROP ZONE: JUNGLE CLEARING, 2 KM SOUTH OF THE KAMPUNG']; }
    for (const m of cu.team) {
      if (t < m.go) { m.run = 0; continue; }
      if (!m.out && m.z < 1150) { m.z += 560 * dt; m.x += -m.x * Math.min(1, dt * 2); m.run = 1; m.yaw = Math.PI; continue; }
      if (!m.out) { m.out = t; m.vz = 700; m.vy = 0; m.side = (cu.team.indexOf(m) % 2 ? 1 : -1) * (260 + cu.team.indexOf(m) * 140); }
      const g = t - m.out; m.run = 0;
      if (g < .8) m.vy -= 1800 * dt; else { m.chute = Math.min(1, (g - .8) * 3); m.vy += (-700 - m.vy) * Math.min(1, dt * 4); m.vz += (500 - m.vz) * Math.min(1, dt * 2); }
      m.y += m.vy * dt; m.z += m.vz * dt; m.x += (m.side - m.x) * Math.min(1, dt * .8);
    }
    if (t > 9.6) deployPlay();       // the canopy is open: the players take over the steering
  }
  const sandY = z => z < 0 ? 0 : z < 1200 ? 4 + z * .02 : 28;
  // by sea: a fast run in at night, then the engine is cut and the team paddles in under the searchlights (the 'drift'
  // mode, below); this cutscene picks up again for the landing once the boat reaches the surf
  function updateSea(cu, t, dt) {
    const b = cu.boat;
    if (!cu.landing) {
      const k = clamp(t / 2.8, 0, 1), e = 1 - Math.pow(1 - k, 2); b.z = lerp(-7600, -5300, e); b.x = 260 + Math.sin(t * .6) * 40;
      cu.bob = Math.sin(t * 6.5) * 7 * (1.2 - k * .6) + Math.sin(t * 2.1) * 5; cu.pitch = -.06 * (1 - k) + Math.sin(t * 5) * .02; cu.spd = 1 - k * .7;
      G.cam.x = b.x; G.cam.y = 178 + cu.bob; G.cam.z = b.z - 60; G.cam.pitch = -.02 + cu.pitch * .6; G.cam.yaw = Math.sin(t * .5) * .03;
      for (const m of cu.team) { m.x = b.x + m.bx; m.z = b.z + m.bz; m.y = -48 + cu.bob; m.run = 0; }
      G.lightOv = LIGHT.predawn; G.skyMul = SKY_DARK;
      if (t >= 2.8) { Sfx.motor(0); deployPlay(); }
      return;
    }
    const k = clamp(t / 5.4, 0, 1), e = 1 - Math.pow(1 - k, 2.4), spd = 1 - k;
    b.z = lerp(-6400, -170, e); b.x = 260 + Math.sin(t * .6) * 50 * spd;
    cu.bob = t < 5.6 ? Math.sin(t * 6.5) * 7 * (.4 + spd) + Math.sin(t * 2.1) * 5 * spd : 0; cu.pitch = -.06 * spd + Math.sin(t * 5) * .02 * spd; cu.spd = spd;
    let x = b.x, y = 178 + cu.bob, z = b.z - 60, pitch = -.02 + cu.pitch * .6, yaw = Math.sin(t * .5) * .03;
    if (t > 6.1) { const r = clamp((t - 6.1) / 4.2, 0, 1), rr = r * r * (3 - 2 * r); z = lerp(b.z - 60, 1500, rr); x = lerp(b.x, 300, rr); y = 175 + sandY(z) + (r < 1 ? Math.abs(Math.sin(t * 9.5)) * 7 : 0); pitch = -.03; yaw = Math.sin(t * 1.1) * .03; }
    else if (t > 5.4) y = lerp(178, 186, ease(clamp((t - 5.4) / .7, 0, 1)));
    G.cam.x = x; G.cam.y = y; G.cam.z = z; G.cam.pitch = pitch; G.cam.yaw = yaw;
    const dawn = clamp((t - 5.3) / 3.5, 0, 1); G.lightOv = mixLight(LIGHT.predawn, LIGHT.coast, dawn); G.skyMul = SKY_DARK.map(v => lerp(v, 1, dawn));     // first light as they land
    for (const m of cu.team) {
      if (t < m.go) { m.x = b.x + m.bx; m.z = b.z + m.bz; m.y = -48 + cu.bob; m.run = 0; continue; }
      m.run = 1; m.z += 560 * dt; m.x += (m.bx * 5 + 300 - m.x) * dt * .5; m.y = sandY(m.z);
    }
    if (!cu.s1 && t > 5.2) { cu.s1 = 1; Sfx.thump(); G.shake = .4; say('GO! GO! INTO THE TREES!', 2.4); cu.cap = ['BEACH LANDING', 'INTO THE TREELINE  ·  RALLY 300 M INLAND']; }
    if (t > 10.3) G.fade = clamp((t - 10.3) / .8, 0, 1);
    if (t > 11.2) { G.skyMul = null; startBrief(); }
  }
  const SKY_DARK = [.22, .3, .5];

  // ---------- 2b. the playable deployment: steer the canopy (air) or paddle in under the searchlights (sea) ----------
  // Both run as the 'play' phase of stage 5 or 6 with G.cut still set, so the team, the boat and the chutes keep drawing.
  function deployPlay() { const c0 = Object.assign({}, G.cam); G.cut.play = G.route === 'sea' ? 'drift' : 'chute'; beginArea(); Object.assign(G.cam, c0); }
  const GATE_X = [-520, 380, -240, 620, -460, 120];
  function beginChute(A) {
    const cu = G.cut, y0 = G.cam.y, z0 = G.cam.z, x0 = G.cam.x;
    Object.assign(cu, { pt: 0, vx: 0, x0, y0, z0, cap: null, steer: 0, gates: GATE_X.map((ox, i) => { const tau = 3 + i * 2.7; return { x: x0 + ox + (i ? GATE_X[i - 1] * .2 : 0), y: y0 - CH_VY * tau, z: z0 + CH_VZ * tau, st: 0, t: 0 }; }) });
    cu.lz = { x: x0 + 280, z: z0 + CH_VZ * (CH_T + 1.4) }; cu.rings = 0;
    // the rest of the team jumped first: they hang lower and further on, out to both sides, clear of the rings
    cu.team.forEach((m, i) => { const s = i % 2 ? 1 : -1; m.fx = s * (720 + (i % 3) * 260); m.fy = 950 + (i % 3) * 260; m.fz = 1700 + i * 280; m.chute = 1; });
    G.obj.rings = [0, cu.gates.length]; G.obj.lz = 0;
    banner('STEER THE CANOPY', 'Everyone aims together. Through the rings, onto the smoke.', C.gold, 2.4, true);
    say('FOLLOW THE RINGS DOWN TO THE SMOKE!', 2.6); Sfx.music('calm'); Sfx.wind(.35, 420);
  }
  const CH_VY = 290, CH_VZ = 420, CH_T = 20;
  function playChute(A, dt) {
    const cu = G.cut; cu.pt += dt;
    // the steer is everyone's aim, averaged: left of centre turns left
    const ps = ready(); let avg = .5; if (ps.length) avg = ps.reduce((s, p) => s + p.x, 0) / ps.length;
    else { const g = cu.gates.find(q => !q.st); if (g) avg = clamp(.5 + (g.x - G.cam.x) / 1400, 0, 1); }
    cu.steer = clamp((avg - .5) * 2.4, -1, 1); cu.vx += (cu.steer * 560 - cu.vx) * Math.min(1, dt * 2.6);
    const end = cu.pt >= CH_T;
    G.cam.x += cu.vx * dt; G.cam.y = cu.y0 - CH_VY * Math.min(cu.pt, CH_T); G.cam.z = cu.z0 + CH_VZ * Math.min(cu.pt, CH_T);
    G.cam.yaw = cu.vx / 560 * .16 + Math.sin(cu.pt * .8) * .015; G.cam.pitch = -lerp(.5, .78, ease(clamp((cu.pt - CH_T + 5) / 5, 0, 1)));
    for (const g of cu.gates) {
      if (g.st) { g.t += dt; continue; }
      if (G.cam.z >= g.z) {
        const hit = Math.abs(G.cam.x - g.x) < 270; g.st = hit ? 1 : -1; g.t = 0;
        const q = Cam.project(g.x, g.y + 300, g.z + 400);
        if (hit) { cu.rings++; G.obj.rings[0]++; const a = live(), pts = Math.round(A.pool * .1); for (const p of a) award(p, pts / Math.max(1, a.length), null, null, null); pop('RING +' + pts, VW / 2, 300, C.ok, 34); Sfx.ding(); }
        else { pop('MISSED', VW / 2, 300, C.danger, 30); Sfx.empty(); }
      }
    }
    for (const m of cu.team) { const k = Math.min(1, dt * 1.2); m.x += (G.cam.x + m.fx - m.x) * k; m.y += (G.cam.y - m.fy - 560 - m.y) * k; m.z += (G.cam.z + m.fz - m.z) * k; }
    if (end && !cu.landed) {
      cu.landed = 1; const d = Math.abs(G.cam.x - cu.lz.x), a = live();
      const [t, sub, col, pts] = d < 200 ? ['PERFECT LANDING', 'Right on the smoke.', C.ok, A.pool * .4] : d < 480 ? ['GOOD LANDING', 'Close to the smoke.', C.ok, A.pool * .2] : ['OFF TARGET', 'A long walk to the rally point.', C.amber, 0];
      G.obj.lz = pts ? 1 : -1; if (pts) for (const p of a) award(p, pts / Math.max(1, a.length), null, null, null);
      banner(t, sub + (pts ? '  +' + Math.round(pts) : ''), col, 2, true); pts ? Sfx.good() : Sfx.empty(); Sfx.wind(.15, 300);
    }
    if (cu.landed) { cu.lt = (cu.lt || 0) + dt; G.fade = clamp((cu.lt - 1.2) / .8, 0, 1); if (cu.lt > 2.1) { G.cut = null; startBrief(); } }
  }
  // by sea: the boat moves only while everyone paddles (shields down); raise the shield to get down when a light comes
  function beginDrift(A) {
    const cu = G.cut, b = cu.boat; cu.cap = null; cu.dv = 0; cu.end = -190;
    cu.patrol = { x: -2500, z: -2300, yaw: Math.PI / 2, alive: 1 };
    G.sn = { sea: 1, eyes: [
      mkEye({ k: 'boat', x: -2500, y: 150, z: -2300, vx: 150, xmin: -2600, xmax: 2600, a: Math.PI, sw: .85, sp: .5, ph: .4, half: .2, range: 2300 }),
      mkEye({ k: 'guard', x: -620, z: 560, seq: [2.45, 3.3], hold: 2.4, turn: 1.4, ph: 1.2, half: .2, range: 2600 }),
    ], alarm: 0, walk: 0, end: cu.end + 60, step: 0, seen: 0, soon: 0, waitOn: [], rate: .85 };
    G.obj.sneak = 0; G.obj.list = A.objectives;
    banner('PADDLE IN', 'Shields down: paddle.  Shield up: get down.', C.ok, 2.4, true);
    say('ENGINE OFF. PADDLES OUT. GET DOWN WHEN A LIGHT COMES.', 3); Sfx.music('calm'); Sfx.amb('sea');
  }
  function playDrift(A, dt) {
    const cu = G.cut, sn = G.sn, b = cu.boat, ps = ready(), hidden = ps.filter(p => p.cover), pat = cu.patrol;
    const e0 = sn.eyes.find(e => e.k === 'boat'); if (e0 && !sn.alarm) { pat.x = e0.x; pat.yaw = e0.vx > 0 ? Math.PI / 2 : -Math.PI / 2; }
    let want = 0;
    if (sn.alarm) {
      // the patrol boat comes in to fight; its gunners ride on it; once they are down it burns and the team runs for the beach
      if (pat.go) { const dx = pat.go[0] - pat.x, dz = pat.go[1] - pat.z, d = Math.hypot(dx, dz), st = 1300 * dt; if (d > st) { pat.x += dx / d * st; pat.z += dz / d * st; pat.yaw = Math.atan2(dx, dz); } else { pat.x = pat.go[0]; pat.z = pat.go[1]; pat.go = null; pat.yaw = Math.atan2(G.cam.x - pat.x, G.cam.z - pat.z); boatCrew(A); } }
      for (const e of G.enemies) if (e.boat && e.fr) { e.fr.x = pat.x + e.ox; e.fr.z = pat.z + e.oz; e.fr.y = 26; e.fr.yaw = faceYaw(G.cam.x - e.fr.x, G.cam.z - e.fr.z); }
      if (!pat.go && pat.crew && !G.enemies.some(alive) && !sn.pend.length && !cu.go) {
        cu.go = 1; if (pat.alive) { pat.alive = 0; boom(pat.x, 60, pat.z, 1.6); wreck(pat.x, 60, pat.z, 2, ['#2a3036', '#5a6064', '#ff8a3a'], 14); }
        G.obj.clear = 1; banner('PATROL BOAT DOWN', 'Engine on. Go for the beach!', C.ok, 2, true); say('HIT IT! FULL SPEED!', 1.8); Sfx.motor(1, 72);
      }
      want = cu.go ? 900 : 0;
    } else want = ps.length && !hidden.length ? 260 : 0;
    sn.walk = ps.length > 0 && !hidden.length; sn.waitOn = hidden.length && hidden.length < ps.length ? hidden : [];
    cu.dv += (want - cu.dv) * Math.min(1, dt * (want > cu.dv ? 1.6 : 1.1)); b.z = Math.min(cu.end, b.z + cu.dv * dt);
    cu.bob = Math.sin(G.time * 2.3) * 5 + Math.sin(G.time * 3.7) * 3; cu.pitch = Math.sin(G.time * 1.9) * .015;
    const down = !sn.alarm && ps.length && hidden.length === ps.length;
    cu.duck = lerp(cu.duck || 0, down ? 1 : 0, Math.min(1, dt * 7));
    G.cam.x = b.x; G.cam.z = b.z - 60; G.cam.y = 178 + cu.bob - 34 * cu.duck; G.cam.pitch = -.02 + cu.pitch - .03 * cu.duck; G.cam.yaw = Math.sin(G.time * .4) * .02;
    for (const m of cu.team) { m.x = b.x + m.bx; m.z = b.z + m.bz; m.y = -48 + cu.bob - 10 * cu.duck; m.paddle = sn.walk && cu.dv > 40; }
    if (!sn.alarm) {
      const spot = watch(sn, ps, dt);
      if (sn.seen || sn.soon) for (const p of ps) if (!p.cover) p.warn = .25;
      if (spot) driftAlarm(A, spot);
    }
    if (b.z >= cu.end - 1) {
      if (!sn.alarm && !sn.done) { sn.done = 1; G.obj.sneak = 1; G.stealth += 100; const a = live(); for (const p of a) award(p, A.pool / Math.max(1, a.length), null, null, null); banner('UNSEEN', '+' + A.pool + '  ·  Nobody saw you come ashore.', C.ok, 2, true); Sfx.good(); }
      G.sn = null; setPhase('insert'); G.phaseT = 5.3; cu.t = 5.3; cu.landing = 1; cu.play = null; Sfx.motor(0);
    }
  }
  function driftAlarm(A, spot) {
    const sn = G.sn, cu = G.cut, pat = cu.patrol; sn.alarm = 1; sn.pend = []; G.detects = (G.detects || 0) + 1; G.obj.sneak = -1;
    penalty(null, Math.round(A.pool * .25), VW / 2, 330, 'SPOTTED!');
    banner('SPOTTED!', 'The patrol boat is coming. Take out its crew.', C.danger, 2.2, true); Sfx.siren(); Sfx.music('hot'); say('THEY HAVE US! WEAPONS FREE!', 2);
    // the patrol boat swings in ahead of the team, off to one side, wherever it was
    const side = pat.x < G.cam.x ? -1 : 1; pat.go = [G.cam.x + side * 560, G.cam.z + 1750];      // well inside the picture
    const sh = sn.eyes.find(e => e.k === 'guard');
    if (sh && sh === spot) { const f = foe('n', sh.x, sh.z); f.state = 'in'; f.vis = .5; f.alertT = 4; }
    G.obj.list = A.objectives.concat([['clear', 'Take out the patrol boat crew']]);
    for (const p of G.players) p.cover = false;
  }
  function boatCrew(A) {
    const pat = G.cut.patrol, n = 2 + extraFor(nPl()); pat.crew = n; let w = 0;
    for (let i = 0; i < n; i++) { const ox = (i - (n - 1) / 2) * 90, e = foe('g', pat.x + ox, pat.z, { hides: 0 }); e.boat = 1; e.ox = ox; e.oz = (i % 2) * 40 - 20; e.state = 'in'; e.vis = .3; e.alertT = 4; w += 1; }
    G.unit = A.pool * .5 / Math.max(1, w);
  }

  // ---------- 3. the briefing, on the ground where the jungle level starts ----------
  const BRIEF = ['LISTEN UP. EIGHT HOSTAGES ARE HELD IN A KAMPUNG NORTH OF HERE.', 'WE BRING ALL EIGHT HOME.', 'RULES OF ENGAGEMENT:', 'DO NOT SHOOT CIVILIANS. DO NOT SHOOT ANIMALS.', 'ENGAGE ONLY IF THEY ATTACK FIRST.', 'SHIELDS TAKE THREE HITS, THEN NEED TEN SECONDS.', 'MOVE OUT.'];
  // the rules are taught in training now, so the landing goes straight into the jungle with one line on the radio
  function startBrief() {
    Sfx.motor(0); Sfx.wind(0); G.lightOv = null; G.noFar = false; G.fade = 0; G.say = null;
    startStage(1);
  }
  function updateBrief() {
    const cu = G.cut; if (!cu || cu.kind !== 'brief') return;
    cu.t = G.phaseT; G.cam.yaw = Math.sin(G.time * .2) * .012;
    const i = Math.min(BRIEF.length - 1, Math.floor(cu.t / 2.3)); if (i !== cu.line) { cu.line = i; Sfx.tick(); }
    if (cu.t > BRIEF.length * 2.3 + .6) startStage(1);
  }

  // ---------- 4. sneaking: everyone lowers the bush to walk; raise it when a light comes your way ----------
  // Each watcher has an eye meter. It fills while the team is in its light and anyone's bush is down,
  // faster up close, and drains while everyone hides. A full meter raises the alarm.
  // Guards turn between set directions (seq), holding each one; patrols walk x..x1 and look along their walk,
  // stopping at each end to look along lookA (at x) or lookB (at x1); cameras sweep steadily.
  function eyeCovers(e, x, z, a) {
    const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d > e.range || d < 1) return false;
    return Math.abs(wrapA(Math.atan2(dx, dz) - a)) < e.half + Math.atan(110 / d);
  }
  function mkEye(e) { const q = Object.assign({}, e, { xa: e.x, dir: 1, mode: 'look', tm: 0, t: 0, av: 0, sus: 0, in: 0, soon: 0 }); q.a = e.seq ? e.seq[0] : e.walk ? e.lookA : e.a; q.a0 = e.a; eyeStep(q, 0); return q; }
  function eyeStep(e, dt) {
    e.t += dt; const a0 = e.a;
    if (e.k === 'cam' || e.k === 'boat') { e.a = e.a0 + e.sw * Math.sin(e.t * e.sp + e.ph); if (e.vx) { e.x += e.vx * dt; if ((e.x > e.xmax && e.vx > 0) || (e.x < e.xmin && e.vx < 0)) e.vx = -e.vx; } }
    else if (e.walk) {
      let tgt;
      if (e.mode === 'walk') {
        const tx = e.dir > 0 ? e.x1 : e.xa; e.x += Math.sign(tx - e.x) * e.walk * dt; tgt = tx > e.x ? Math.PI / 2 : -Math.PI / 2;
        if (Math.abs(tx - e.x) <= e.walk * dt + 1) { e.x = tx; e.mode = 'look'; e.tm = 0; }
      } else { e.tm += dt; tgt = (Math.abs(e.x - e.xa) < 2 ? e.lookA : e.lookB) + Math.sin(e.tm * 1.4) * .08; if (e.tm > e.pause) { e.mode = 'walk'; e.dir = -e.dir; } }
      e.a = dt ? a0 + wrapA(tgt - a0) * Math.min(1, dt * 4) : tgt;
    } else {
      const per = e.hold + e.turn, n = e.seq.length, tt = ((e.t + (e.ph || 0)) % (per * n) + per * n) % (per * n), i = Math.floor(tt / per), k = tt - i * per, A0 = e.seq[i], B0 = e.seq[(i + 1) % n];
      e.a = k < e.hold ? A0 : A0 + wrapA(B0 - A0) * ease(clamp((k - e.hold) / e.turn, 0, 1));
    }
    e.av = dt > 0 ? wrapA(e.a - a0) / dt : 0;
  }
  // where an eye will be looking in k seconds
  function eyeAhead(e, k) { const q = Object.assign({}, e); for (let s = 0; s < k - 1e-6; s += .1) eyeStep(q, Math.min(.1, k - s)); return q; }
  // fill or drain every eye meter; returns the eye that has seen enough, if any
  function watch(sn, ps, dt) {
    const exposed = ps.filter(p => !p.cover).length, cx = G.cam.x, cz = G.cam.z; let spot = null;
    sn.seen = 0; sn.soon = 0; sn.inLight = 0;
    for (const e of sn.eyes) {
      e.in = eyeCovers(e, cx, cz, e.a) ? 1 : 0; e.soon = 0;
      if (e.in) sn.inLight = 1;
      if (e.in && exposed) {
        const d = Math.hypot(cx - e.x, cz - e.z), near = 1.5 - clamp(d / e.range, 0, 1);
        e.sus = Math.min(1, e.sus + dt * near * (.6 + .4 * exposed / Math.max(1, ps.length)) * (sn.rate || 1)); sn.seen = 1;
      } else e.sus = Math.max(0, e.sus - dt * (e.in ? .5 : .32));
      if (!e.in) for (const k of [.35, .7, 1.05]) { const q = eyeAhead(e, k); if (eyeCovers(q, cx, cz, q.a)) { e.soon = k; sn.soon = 1; break; } }
      if (e.sus >= 1 && !spot) spot = e;
    }
    return spot;
  }
  function beginSneak(A) {
    G.sn = { eyes: A.eyes.filter(e => !e.min || nPl() >= e.min).map(mkEye), alarm: 0, walk: 0, end: A.cz + A.runTo, step: 0, seen: 0, soon: 0, waitOn: [] };
    G.obj.sneak = 0; G.obj.list = A.objectives;
    banner('SNEAK IN', 'Bush up: hidden.  Bush down: the team moves.', C.ok, 2.4, true);
    say('STAY LOW. WATCH THEIR EYES.', 2.2); Sfx.music('calm');
  }
  function playSneak(A, dt) {
    const sn = G.sn;
    if (G.lead) { G.lead.x = G.cam.x - 300; G.lead.z = G.cam.z + 560; }
    if (sn.alarm) {
      if (!G.enemies.some(alive) && !sn.pend.length && G.phaseT > 1) areaCleared();
      return;
    }
    const ps = ready(), hidden = ps.filter(p => p.cover), cz = G.cam.z;
    sn.walk = ps.length > 0 && hidden.length === 0; sn.waitOn = hidden.length && hidden.length < ps.length ? hidden : [];
    if (sn.walk && cz < sn.end) { const v = 300; G.cam.z = Math.min(sn.end, cz + v * dt); sn.step += dt; G.cam.y = CAM_Y + Math.abs(Math.sin(sn.step * 5.5)) * 6 - 2; G.cam.yaw = Math.sin(sn.step * 2.75) * .01; }
    else G.cam.y += (CAM_Y - (hidden.length === ps.length ? 26 : 0) - G.cam.y) * Math.min(1, dt * 6);
    const spot = watch(sn, ps, dt);
    if (sn.seen || sn.soon) for (const p of ps) if (!p.cover) p.warn = .25;
    if (spot) { alarm(A, spot); return; }
    if (G.cam.z >= sn.end - 1 && !sn.done) {
      sn.done = 1; G.obj.sneak = 1; G.stealth += 100;
      const a = live(), pts = Math.round(A.pool / Math.max(1, a.length));
      for (const p of a) award(p, pts, null, null, null);
      banner('UNSEEN', '+' + A.pool + '  ·  Full marks.', C.ok, 2, true); Sfx.good(); say('NICE AND QUIET.', 1.6);
      areaCleared();
    }
  }
  function alarm(A, spot) {
    const sn = G.sn, n = nPl(); sn.alarm = 1; sn.pend = []; G.detects = (G.detects || 0) + 1; G.obj.sneak = -1;
    penalty(null, Math.round(A.pool * .25), VW / 2, 330, 'DETECTED!');
    banner('DETECTED!', 'Clear them to move on.', C.danger, 2, true); Sfx.siren(); Sfx.music('hot'); say('CONTACT! WEAPONS FREE!', 1.6);
    // the watchers turn and fight; cameras become targets; a small squad comes running out of the huts
    let w = 0, cams = 0;
    for (const e of sn.eyes) {
      if (e.k === 'cam') { cams++; G.enemies.push({ cam: true, x: e.x, y: e.y, z: e.z, n: cams, on: true, state: 'on', t: rnd(TAU), hp: 1, flash: 0, K: { w: .8, hp: 1 }, kind: 'cam' }); w += .8; continue; }
      let f; if (onScreen(e.x, e.z)) { f = foe('n', e.x, e.z); f.state = 'in'; f.vis = .5; } else f = runner('n', [e.x, e.z], viewSpot(e.x, e.z)); f.alertT = 4; w += 1;
    }
    const cx = G.cam.x, cz = G.cam.z, extra = 1 + extraFor(n);
    for (let i = 0; i < extra; i++) {
      const side = i % 2 ? 1 : -1, from = [cx + side * rnd(1300, 1700), cz + rnd(1500, 2400)], to = [cx + side * rnd(180, 650), cz + rnd(1100, 1900)], kind = i === 1 ? 'x' : 'g';
      sn.pend.push({ d: .6 + i * .6, f: () => { runner(kind, from, to).alertT = 4; } }); w += KIND[kind].w;
    }
    G.unit = A.pool * .55 / Math.max(1, w);
    G.obj.cctv = [0, cams]; G.obj.list = A.objectives.concat([['clear', 'Clear the alarm squad']], cams ? [['cctv', 'Shoot out the cameras']] : []);
    for (const p of G.players) p.cover = false;
  }

  // ---------- 0. training on the range before deployment: four short drills, about half a minute ----------
  const TRAIN = [
    { k: 'shoot', t: 'SHOOT', s: 'Point at a target. Pull the trigger.', max: 12 },
    { k: 'friend', t: 'RED ARMBAND = HOSTILE', s: 'Shoot the hostile. Never villagers, hostages or animals.', max: 12 },
    { k: 'shield', t: 'SHIELD + RELOAD', s: 'Raise your shield: it blocks 3 hits and reloads you.', max: 10 },
    { k: 'hide', t: 'HIDE FROM THE LIGHT', s: 'In the village your shield is a bush. Raise it when the light comes.', max: 19 },
  ];
  function startTrain() {
    loadStage(0); G.area = 0; setCam(0, 0); clearField(); G.bus = null; G.lightOv = null; G.noFar = false; G.cut = null; G.sn = null; G.vote = null;
    G.tr = { i: -1, t: 0, okT: 0, fails: 0, fire: 0 };
    setPhase('train'); Sfx.amb('jungle'); trainStep(0);
  }
  function trainStep(i) {
    const T = G.tr; T.i = i; T.t = 0; T.okT = 0; T.fire = 0; T.seenOnce = 0;
    for (const e of G.enemies) if (e.state !== 'dead') { e.state = 'fold'; e.t = 0; }
    G.sn = null; for (const p of G.players) { p.trCv = 0; p.cover = false; }
    const S = TRAIN[i]; if (!S) return;
    if (S.k === 'shoot') { for (const k of [0, 3, 6].concat(nPl() > 3 ? [1, 4] : [])) spawn(k, 'tt'); }
    else if (S.k === 'friend') { spawn(6, 'tg'); spawn(0, 'tc'); spawn(1, 'tc2'); }
    else if (S.k === 'shield') { const e = spawn(6, 'tg'); T.fire = 1; if (e) e.shotT = 1.2; }
    else if (S.k === 'hide') G.sn = { train: 1, eyes: [mkEye({ k: 'guard', x: -650, z: 1350, seq: [.5, 2.69], hold: 2.1, turn: .9, ph: 0, half: .3, range: 1650 })], alarm: 0, walk: 0, seen: 0, soon: 0, waitOn: [], rate: .85 };
    Sfx.tick();
  }
  function trainOk(msg) { const T = G.tr; if (T.okT) return; T.okT = .001; T.msg = msg || 'GOOD!'; Sfx.good(); }
  function endTrain() { G.tr = null; G.sn = null; resetRun(); startVote(); }
  function updateTrain(dt) {
    const T = G.tr; if (!T) return;
    T.t += dt;
    if (T.okT) { T.okT += dt; if (T.okT > 1.1) { if (T.i + 1 < TRAIN.length) trainStep(T.i + 1); else endTrain(); } return; }
    const S = TRAIN[T.i], ps = ready();
    if (S.k === 'shoot') { if (T.t > .8 && !G.enemies.some(e => e.kind === 'tt' && e.state !== 'dead' && e.state !== 'down' && e.state !== 'fold')) trainOk(); }
    else if (S.k === 'friend') { if (T.t > .8 && !G.enemies.some(e => e.kind === 'tg' && e.state !== 'dead' && e.state !== 'down' && e.state !== 'fold')) trainOk(); }
    else if (S.k === 'shield') { for (const p of ps) if (p.cover) p.trCv += dt; if (ps.length && ps.every(p => p.trCv >= .6)) trainOk('SHIELDS UP!'); }
    else if (S.k === 'hide') {
      const sn = G.sn, e = sn.eyes[0], spot = watch(sn, ps, dt);
      if (sn.seen || sn.soon) for (const p of ps) if (!p.cover) p.warn = .25;
      if (spot) { e.sus = 0; T.fails++; const q = Cam.project(e.x, 230, e.z); pop('SEEN! TRY AGAIN', q[0], q[1] - 70, C.danger, 30); Sfx.siren(); T.held = 0; if (T.fails >= 2) trainOk('KEEP PRACTISING'); }
      if (e.in) T.held = (T.held || 0) + dt;
      else if (T.held > 1.2) trainOk('UNSEEN!');
      else T.held = 0;
    }
    if (!T.okT && T.t > S.max) trainOk('MOVING ON');
  }

  // ---------- 5. the blowtorch: guns become torches; cut the 4 padlocks and 4 weak links ----------
  const TORCH = [[-40, 58, 1], [40, 58, 1], [-40, -48, 1], [40, -48, 1], [0, 58, 0], [0, -48, 0], [-62, 5, 0], [62, 5, 0]];
  function beginTorch(A) {
    const [dx, dy, dz] = A.door, pts = TORCH.map(([x, y, l]) => ({ x: dx + x, y: dy + y, z: dz - 16, lock: l, heat: 0, cut: 0, hot: 0 }));
    // the chains: two across the door and one down each side, as rows of links; each link belongs to the nearest cut point
    const links = [], add = (x0, y0, x1, y1, hz) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / 10); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); let own = -1, bd = 17; pts.forEach((p, j) => { const d = Math.hypot(p.x - dx - x, p.y - dy - y); if (d < bd) { bd = d; own = j; } }); links.push({ x: dx + x, y: dy + y, z: dz - 15 + (i & 1) * 2, hz, alt: i & 1, own }); } };
    add(-74, 58, 74, 58, 1); add(-74, -48, 74, -48, 1); add(-62, -40, -62, 50, 0); add(62, -40, 62, 50, 0);
    G.tor = { pts, links, bits: [], t: 0, done: 0, cuts: 0, door: A.door };
    G.obj.cut = [0, pts.length]; G.unit = A.pool / pts.length;
    banner('CUT THE LOCKS', 'Hold the trigger on each glowing ring.', C.amber, 2.2, true);
    say('TORCHES OUT.', 1.6); Sfx.music('calm');
  }
  function playTorch(A, dt, rdt) {
    const T = G.tor; T.t += rdt;
    if (T.done) {
      const k = T.t - T.done; G.cam.z = A.cz + (k < .7 ? -ease(clamp(k / .7, 0, 1)) * 45 : -45 + ease(clamp((k - .7) / .4, 0, 1)) * 200);
      if (k > 1.05 && !T.bash) { T.bash = 1; G.white = 1; Sfx.boom(); G.shake = .9; }
      if (k > 1.25) { G.tor = null; G.area++; beginArea(); }
      return;
    }
    let any = 0;
    for (const pl of ready()) {
      pl.torch = !!pl.th; if (!pl.th) continue; any++;
      const sx = pl.x * VW, sy = pl.y * VH; let best = null, bd = 85;
      for (const p of T.pts) { if (p.cut) continue; const q = Cam.project(p.x, p.y, p.z), d = Math.hypot(q[0] - sx, q[1] - sy); if (q[2] > 0 && d < bd) { bd = d; best = p; } }
      if (!best) continue;
      best.heat += rdt / (best.lock ? 1.5 : 1.15); best.hot = .15; best.who = pl;
      if (best.heat >= 1) cutPoint(best, pl);
    }
    for (const p of T.pts) { p.hot = Math.max(0, p.hot - rdt); if (!p.hot && !p.cut) p.heat = Math.max(0, p.heat - rdt * .12); }
    if (any) { T.hiss = (T.hiss || 0) - rdt; if (T.hiss <= 0) { T.hiss = .12; Sfx.hiss(Math.min(1.6, .7 + any * .3)); } }
    if (T.cuts >= T.pts.length) {
      T.done = T.t; banner('BREACH!', '', C.danger, 1.2, true); say('DOOR! GO GO GO!', 1.4);
      for (const l of T.links) if (!l.gone) dropBit(l.x, l.y, l.z, 'link', l.hz, l.alt);
      T.links = [];
    }
  }
  function dropBit(x, y, z, k, hz, alt) { G.tor.bits.push({ x, y, z, k, hz, alt, vy: rnd(-40, 80), vx: rnd(-60, 60), r: 0, vr: rnd(-8, 8), t: 0 }); }
  function cutPoint(p, pl) {
    const T = G.tor; p.cut = 1; T.cuts++; G.obj.cut[0]++; Sfx.snap();
    const q = Cam.project(p.x, p.y, p.z); sparks(q[0], q[1], 26, '#ffd27a'); sparks(q[0], q[1], 10, '#9fe0ff');
    award(pl, G.unit, q[0], q[1] - 60, p.lock ? 'LOCK CUT ' : 'LINK CUT ', C.ok, 26);
    if (p.lock) dropBit(p.x, p.y - 18, p.z - 4, 'lock');
    const i = T.pts.indexOf(p); for (const l of T.links) if (l.own === i && !l.gone) { l.gone = 1; dropBit(l.x, l.y, l.z, 'link', l.hz, l.alt); }
  }

  // ---------- 6. the breach: bullet time in a room of 8 hostages and 10 captors ----------
  function beginBreach(A) {
    G.white = 1; Sfx.boom(); G.shake = .7; let w = 0;
    A.foes.forEach(([x, z, k], i) => { const e = foe(k, x, z); e.state = 'up'; e.vis = 1; e.first = false; e.t = rnd(.4, 1.2) + i * .03; w += e.K.w; });
    G.unit = A.pool * .85 / Math.max(1, w); G.obj.kills = [0, A.foes.length]; G.obj.r0 = G.rescued;
    G.bt = { t: 0, dur: 6.5, k: .18 }; Sfx.slowmo();
    banner('BULLET TIME', 'Shoot between the hostages!', C.hud, 2.2, true); say("HOSTAGES ON THE FLOOR! DON'T HIT THEM!", 3);
  }
  function playBreach(A) {
    const left = G.enemies.filter(alive).length; G.obj.kills[0] = G.obj.kills[1] - left;
    if (!left && !G.brT) G.brT = G.phaseT;
    if (G.brT && G.phaseT - G.brT > .7) {
      G.brT = 0; const a = live(), share = Math.round(A.pool * .15 * G.rescued / 8 / Math.max(1, a.length)); for (const p of a) award(p, share, null, null, null);
      areaCleared();
    }
  }

  // ---------- 7. the escape on foot: fall back toward the bus while they chase you ----------
  function beginEscape(A) {
    const n = nPl(), plan = [0, 1, 2, 3].map(w => 3 + w + extraFor(n));
    G.esc = { wave: -1, plan, gap: 1.6, run: null, pend: [], t: 0, moved: 0 };
    G.unit = A.pool / (plan.reduce((s, v) => s + v, 0) * 1.08); G.obj.esc = [0, plan.length]; G.obj.r0 = G.rescued;
    banner('FALL BACK TO THE BUS', "Hostages will run across. Don't hit them.", C.amber, 2.2, true);
    say('FALL BACK!', 1.6);
  }
  function escWave() {
    const E = G.esc, w = E.wave, n = E.plan[w], cx = G.cam.x, cz = G.cam.z;
    for (let i = 0; i < n; i++) {
      const side = i % 3 === 2 ? (Math.random() < .5 ? -1 : 1) : 0, kind = w >= 1 && i === 1 ? 'x' : w >= 2 && i === 3 ? 's' : w === 3 && i === 0 ? 'h' : w >= 1 && i === 4 ? 'e' : 'g';
      const from = side ? [cx + side * 1700, cz + rnd(1500, 2300)] : [cx + rnd(-450, 450), cz + rnd(3300, 4000)], to = [cx + rnd(-540, 540), cz + rnd(1250, 2300)];
      E.pend.push({ d: .2 + i * .55, f: () => runner(kind, from, to) });
    }
    // hostages scatter across the road between you and them
    const k = w === 0 ? 1 : Math.random() < .55 ? 2 : 1;
    for (let i = 0; i < k; i++) { const dir = Math.random() < .5 ? 1 : -1; G.friends.push({ type: 'xh', look: pick(W_LOOKS), x0: cx - dir * 1400, x1: cx + dir * 1400, z: cz + rnd(640, 980), delay: rnd(1.4, 4) + i * 2.2, dur: 2.7, t: 0, x: cx - dir * 1400, scared: 0, run: 1 }); }
    if (w > 0) say(pick(['HERE THEY COME AGAIN!', 'MORE OF THEM!', 'CONTACT REAR!']), 1.8);
  }
  function playEscape(A, dt) {
    const E = G.esc; E.t += dt;
    for (const p of E.pend) { p.d -= dt; if (p.d <= 0) { p.f(); p.done = 1; } } E.pend = E.pend.filter(p => !p.done);
    if (E.run) {
      const r = E.run; r.t += dt; const k = clamp(r.t / r.T, 0, 1);
      G.cam.z = lerp(r.z0, r.z1, ease(k)); G.cam.y = CAM_Y + Math.abs(Math.sin(r.t * 9)) * 10 * Math.sin(k * Math.PI); G.cam.yaw = Math.sin(r.t * 4.5) * .02 * Math.sin(k * Math.PI);
      if (k >= 1) { E.run = null; E.gap = .3; G.cam.y = CAM_Y; G.cam.yaw = 0; }
    } else {
      G.cam.z -= 35 * dt;      // always edging back
      if (!G.enemies.some(alive) && !E.pend.length) {
        E.gap -= dt;
        if (E.gap <= 0) {
          if (E.wave + 1 >= E.plan.length) { G.obj.esc[0] = E.plan.length; areaCleared(); return; }
          if (E.wave >= 0 && !E.moved) { E.moved = 1; E.run = { t: 0, T: 2.4, z0: G.cam.z, z1: G.cam.z - 850 }; say(pick(['FALL BACK!', 'MOVE! MOVE!', 'KEEP GOING, THE BUS IS CLOSE!']), 1.6); Sfx.go(); return; }
          E.moved = 0; E.wave++; G.obj.esc[0] = E.wave; escWave(); E.gap = 1.2;
        }
      }
    }
    if (G.lead) { G.lead.z = G.cam.z + 560; G.lead.x = G.cam.x - 300; }
  }

  // ---------- 8. boarding the bus ----------
  function startBoard() {
    const A = G.st.areas[0], bx = A.bus ? A.bus[0] : 200, bz = A.bus ? A.bus[1] : 4300;
    clearField(); G.esc = null; G.lead = null; G.banner = null; G.friends = [];
    G.bus = { x: bx, z: bz, yaw: Math.PI };
    const n = G.rescued, hs = [];
    for (let i = 0; i < n; i++) hs.push({ look: 'w' + (i + 1), x: bx + 400 + (i % 2) * 90, z: bz + 1000 + i * 210, go: .3 + i * .5, ph: rnd(TAU), yaw: 0 });
    const door = [bx + 126, bz - 435];
    G.cut = { kind: 'board', t: 0, hs, door, team: [{ look: 'tf', x: bx + 520, z: bz + 260, yaw: Math.PI }, { look: 'tf2', x: bx + 700, z: bz - 200, yaw: Math.PI - .4 }], lead: { look: 'leadUp', x: door[0] + 210, z: door[1] - 170, yaw: Math.PI + .7 } };
    look(bx + 640, 190, bz - 1650, door[0] + 40, 140, door[1] + 300);
    setPhase('board'); banner('TO THE BUS!', n ? n + (n === 1 ? ' hostage' : ' hostages') + ' boarding' : 'Nobody to carry home', C.ok, 2.4, true);
    Sfx.music('calm'); Sfx.motor(.25, 32);
  }
  function updateBoard(dt) {
    const cu = G.cut, t = G.phaseT; cu.t = t;
    for (const h of cu.hs) {
      if (h.in || t < h.go) continue;
      const pts = [[cu.door[0] + 180, cu.door[1] + 60], [cu.door[0] - 30, cu.door[1]]], tg = pts[h.wp || 0];
      const dx = tg[0] - h.x, dz = tg[1] - h.z, d = Math.hypot(dx, dz), st = 440 * dt;
      h.run = 1; h.yaw = faceYaw(dx, dz);
      if (d <= st) { h.x = tg[0]; h.z = tg[1]; h.wp = (h.wp || 0) + 1; if (h.wp >= pts.length) { h.in = 1; Sfx.thump(); } }
      else { h.x += dx / d * st; h.z += dz / d * st; }
    }
    if (!cu.s1 && t > .5) { cu.s1 = 1; say('GET ON THE BUS! GO GO GO!', 2.4); }
    if (cu.hs.every(h => h.in) && !cu.doneT && t > 1) { cu.doneT = t; say('ALL ABOARD! DRIVE!', 1.8); Sfx.horn(); Sfx.motor(.7, 60); }
    if (cu.doneT) G.fade = clamp((t - cu.doneT - 1.3) / .7, 0, 1);
    if ((cu.doneT && t - cu.doneT > 2.1) || t > 16) { G.fade = 0; startStage(4); }
  }

  // ---------- 9. the bus chase ----------
  const CAR = {
    sedan: { hp: 8, gun: 1, box: [[-95, 40, -250, 95, 170, 250]] },
    pickup: { hp: 10, gun: 2, box: [[-95, 40, 40, 95, 215, 250], [-95, 40, -250, 95, 150, 40]] },
    tech: { hp: 999, gun: 0, box: [[-101, 40, 40, 101, 215, 256], [-101, 40, -256, 101, 176, 40], [-34, 194, -176, 34, 232, -169]] },
  };
  const camZ = () => ((G.ch.s % CHASE_L) + CHASE_L) % CHASE_L;
  function bendX(z) { const ch = G.ch; if (!ch) return 0; const b = Math.max(0, z - ch.cz - 300); return ch.k * b * b; }
  function carPos(c) { const z = G.ch.cz + (c.s - G.ch.s); return [c.x + bendX(z), z]; }
  function beginChase(A) {
    const n = nPl(), ps = live().sort((a, b) => a.slot - b.slot);
    G.driver = ps.length >= 2 ? ps[0] : null;
    const plan = [0, 1, 2].map(w => Math.min(6, 2 + (w >= 2 ? 1 : 0) + extraFor(n)));
    G.ch = { s: 0, v: 1900, x: 0, vx: 0, wheel: 0, curv: 0, curvTo: .6, curvT: 4, k: 0, cz: 0, offT: 0, scrapeT: 0, cars: [], rockets: [], cracks: [], pend: [], stage: 'cars', wave: -1, plan, gap: 2.4, t: 0, killed: 0, rk: [0, 0], boss: null, swarmT: 0, strike: null, n, obs: [], obsT: 6, obsN: 0, dodged: 0, smashed: 0 };
    const total = plan.reduce((s, v) => s + v, 0) + 3;
    G.unit = A.pool * .5 / (total * 1.5); G.ch.rkVal = A.pool * .15 / (2.5 * (8 + n - 1)); G.ch.share = A.pool * .35;
    G.obj.rk = [0, 0]; G.obj.r0 = G.rescued;
    chaseCam();
    banner(G.driver ? (G.driver.slot + 1) + 'P ' + G.driver.name + ' DRIVES' : 'GO GO GO!', G.driver ? 'Point left and right to steer. Everyone else: stop those cars.' : 'The bus steers itself. Stop those cars!', C.amber, 3.2, true);
    say(G.driver ? 'KEEP IT ON THE ROAD, ' + G.driver.name + '!' : 'HOLD ON TO SOMETHING!', 2.6);
    Sfx.motor(.9, 55); Sfx.music('hot');
  }
  function chaseCam() {
    const ch = G.ch; ch.cz = camZ(); ch.k = ch.curv * 2.4e-5;
    G.cam.x = ch.x; G.cam.z = ch.cz; G.cam.y = 250 + (ch.offT > 0 ? Math.sin(G.time * 40) * 3 : 0) + Math.sin(G.time * 7.3) * 1.2; G.cam.pitch = -.03; G.cam.yaw = ch.wheel * .05 + ch.curv * .07;
  }
  function drive(dt) {
    const ch = G.ch; let d = G.driver;
    if (d && (d.drop || !G.players.includes(d))) { const ps = live().sort((a, b) => a.slot - b.slot); d = G.driver = ps.length >= 2 ? ps[0] : null; if (d) say((d.slot + 1) + 'P TAKES THE WHEEL!', 1.8); }
    let want;
    if (d && !d.gone && !d.cal && d.downT <= 0 && !d.cover) want = clamp((d.x - .5) * 2.6, -1, 1);
    else if (d) want = ch.wheel;                                                 // hands off for a moment: the bus holds its line
    else want = autoWheel();                                                    // nobody free to drive: it steers itself, round anything on the road
    ch.wheel += (want - ch.wheel) * Math.min(1, dt * 5);
    ch.vx = ch.wheel * 720 - ch.curv * 300; ch.x += ch.vx * dt;
    const off = Math.abs(ch.x) > BUS_OFF;
    if (off) { ch.offT += dt; G.shake = Math.max(G.shake, .1); if (ch.offT > .3 && !ch.offSay) { ch.offSay = 1; say('KEEP IT ON THE ROAD!', 1.6); } } else { ch.offT = 0; ch.offSay = 0; }
    ch.scrapeT = Math.max(0, ch.scrapeT - dt);
    if (Math.abs(ch.x) > BUS_MAX) { ch.x = Math.sign(ch.x) * BUS_MAX; ch.vx = 0; if (ch.scrapeT <= 0) { ch.scrapeT = 1.6; G.shake = .7; Sfx.crash(); if (d) penalty(d, 40, VW / 2, VH * .55, 'OFF THE ROAD'); } }
    ch.v += ((off ? 1350 : 1900) - ch.v) * Math.min(1, dt * .9); ch.s += ch.v * dt;
    ch.curvT -= dt; if (ch.curvT <= 0) { ch.curvTo = pick([-1, -.7, -.4, 0, .4, .7, 1]); ch.curvT = rnd(3, 6); }
    ch.curv += (ch.curvTo - ch.curv) * Math.min(1, dt * .45);
  }
  function addCar(type, behind, slot) {
    const ch = G.ch, T = CAR[type], tx = slot ? slot[0] : pick([-LANE, LANE]), ts = slot ? slot[1] : rnd(700, 1500);
    const c = { type, s: ch.s + (behind ? -1000 : rnd(4200, 5200)), x: behind ? tx : tx * .6, tx, ts, v: ch.v + (behind ? 600 : -500), hp: T.hp + (ch.n > 3 ? 2 : 0), state: 'come', t: 0, ph: rnd(TAU), gunmen: [], flash: 0, rx: 0, rz: 0, y: 0, vy: 0 };
    c.max = c.hp; ch.cars.push(c);
    for (const o of ch.obs) if (!o.hit && !behind && o.at - c.s < 2600 && o.at - c.s > -300) c.x = gapX(o, c.x, 110);      // never appear in front of something on the road
    for (let i = 0; i < T.gun; i++) { const e = foe('g', 0, 0, { w: .35, lock: 1.65, first: [1.2, 2.2], again: [1.9, 2.7] }); e.car = c; e.seat = i; e.vis = 0; e.state = 'wait'; c.gunmen.push(e); }
    placeGunmen(c); return c;
  }
  function placeGunmen(c) {
    const [wx, wz] = carPos(c), sd = Math.sign(G.ch.x - c.x) || 1;
    for (const e of c.gunmen) {
      if (c.type === 'sedan') { e.fr.x = wx + sd * 84; e.fr.y = 36 + c.y; e.fr.z = wz - 30; }
      else { e.fr.x = wx + (e.seat ? 44 : -44); e.fr.y = 105 + c.y; e.fr.z = wz - 90 - e.seat * 80; }
      e.fr.yaw = faceYaw(G.cam.x - e.fr.x, G.cam.z - e.fr.z);
    }
  }
  function carStep(c, dt) {
    const ch = G.ch; c.t += dt; c.flash = Math.max(0, c.flash - dt * 5);
    const rel = c.s - ch.s;
    if (c.state === 'dead') { c.v += (ch.v - 1500 - c.v) * Math.min(1, dt * 1.5); c.vy -= 1500 * dt; c.y += c.vy * dt; if (c.y < 0) { c.y = 0; c.vy = Math.abs(c.vy) > 200 ? -c.vy * .3 : 0; } c.rx += c.vrx * dt; c.rz += c.vrz * dt; c.x += c.vxd * dt; c.vxd *= 1 - Math.min(1, dt * 1.5); }
    else if (c.state === 'leave') { c.v += (ch.v - 800 - c.v) * Math.min(1, dt * 1.5); c.x += ((Math.sign(c.x) || 1) * 900 - c.x) * Math.min(1, dt * .6); }
    else {
      const want = c.ts + Math.sin(c.t * .5 + c.ph) * (c.boss ? 260 : 160);
      c.v = ch.v + clamp((want - rel) * 1.4, -900, c.state === 'come' && rel < 0 ? 1100 : 700);
      if (c.state === 'come' && Math.abs(want - rel) < 140) c.state = 'pace';
      let tx = c.tx + Math.sin(c.t * .8 + c.ph) * (c.boss ? 220 : 60), k = 1.2, brake = 0;
      // swerve round anything on the road ahead. A car level with the bus whose way round is where the bus is going
      // brakes and drops in behind it instead; one that still cannot get round crashes into it.
      for (const o of ch.obs) {
        if (o.hit) continue; const d = o.at - c.s, hw = c.type === 'tech' ? 115 : 105; if (d < -260 || d > 1600) continue;
        const over = x => x + hw + 15 > o.x0 && x - hw - 15 < o.x1;
        if (over(c.x) || over(tx)) {
          if (Math.abs(d) < 70 && !c.boss && c.x + hw > o.x0 && c.x - hw < o.x1) { crashCar(c, o); break; }
          let g = gapX(o, c.x, hw);
          if (!c.boss && rel > -150 && rel < 950 && Math.abs(g - ch.x) < 250) { const g2 = gapX(o, -g, hw); if (Math.abs(g2 - g) > 300 && Math.abs(g2 - ch.x) >= 250) g = g2; else brake = 1; }
          tx = g; k = 3.2;
        }
      }
      if (c.state === 'dead') { c.s += c.v * dt; placeGunmen(c); return; }
      if (brake) c.v = Math.min(c.v, ch.v - 900);
      c.x += (tx - c.x) * Math.min(1, dt * k);
      // keep clear of the bus, but only where the team can see; behind the driver's seat a car may slip past
      if (Math.abs(c.x - ch.x) < 240 && rel > -150 && rel < 720) { c.x = clamp(ch.x + (Math.sign(c.x - ch.x) || 1) * 240, -CH_ROAD - 120, CH_ROAD + 120); if (!(c.bumpT > 0)) { c.bumpT = 1.2; G.shake = Math.max(G.shake, .35); Sfx.thunk(); } }
      c.bumpT = Math.max(0, (c.bumpT || 0) - dt);
      if (c.gunmen.length && c.gunmen.every(e => e.state === 'down' || e.state === 'dead')) { c.state = 'leave'; ch.killed++; const [x, z] = carPos(c), q = Cam.project(x, 260, z); if (q[2] > 0) pop('CAR STOPPED', q[0], q[1] - 30, C.ok, 26); }
      if (rel > 350 && ch.stage !== 'strike') for (const e of c.gunmen) if (e.state === 'wait') { e.state = 'in'; e.vis = 0; }
    }
    c.s += c.v * dt; placeGunmen(c);
  }
  function carDown(c, pl, sx, sy) {
    if (c.state === 'dead') return;
    const was = c.state; c.state = 'dead'; c.vy = 560; c.vrx = rnd(-2.2, 2.2); c.vrz = rnd(-3, 3); c.vxd = (Math.sign(c.x - G.ch.x) || 1) * 380;
    const [x, z] = carPos(c); boom(x, 120, z, 1.5); wreck(x, 120, z, 2, ['#5a1e1a', '#1a1c1e', '#7a6a4a', '#ffb347'], 14); Sfx.crash();
    for (const e of c.gunmen) if (e.state !== 'dead' && e.state !== 'down') { e.state = 'down'; e.t = 0; e.fall = 1; }
    if (pl) award(pl, G.unit, sx, sy - 60, c.type === 'pickup' ? 'TRUCK DOWN ' : 'CAR DOWN ', C.ok, 30);
    if (was !== 'leave' && !c.boss) G.ch.killed++;
  }
  function chaseWave() {
    const ch = G.ch, n = ch.plan[ch.wave], slots = [[-LANE, 820], [LANE, 900], [-LANE, 1450], [LANE, 1550], [-140, 2000], [140, 2200]].sort(() => Math.random() - .5);
    for (let i = 0; i < n; i++) { const s = slots[i], behind = Math.abs(s[0]) > 250 && Math.random() < .65, type = ch.wave === 0 ? 'sedan' : i % 2 ? 'pickup' : 'sedan'; ch.pend.push({ d: i * .8, f: () => addCar(type, behind, s) }); }
    if (ch.wave === 0) say('CARS COMING UP ON BOTH SIDES!', 2.2); else say(pick(['MORE CARS!', 'TRUCK WITH GUNMEN!', 'HERE THEY COME!']), 1.8);
  }
  function startChaseBoss() {
    const ch = G.ch, n = ch.n, hp = Math.round((38 + 20 * (n - 1)) * (G.diff === 0 ? .85 : G.diff === 2 ? 1.15 : 1));
    ch.stage = 'boss';
    const c = addCar('tech', false, [0, 1450]); c.boss = 1; c.s = ch.s + 5400; c.v = ch.v - 400;
    ch.boss = { car: c, hp, max: hp, state: 'arrive', t: 0, flash: 0, shots: 0, arm: -.5, fire: 0, next: 'sweep', wait: 1.5, cycle: 0 };
    G.bossBar = { name: 'HOSTILE LEADER', hp, max: hp, state: 'idle' }; G.hvt[1]++;
    banner('HOSTILE LEADER', 'Shield his sweeps. Shoot his RPGs.', C.danger, 2.2, true); say('THAT IS HIM! THE TECHNICAL, DEAD AHEAD!', 2.6); Sfx.siren();
  }
  function bossP() { const b = G.ch.boss, c = b.car, [x, z] = carPos(c); return { x, y: 105 + c.y, z: z - 50 }; }
  function bossMuzzle() { const c = G.ch.boss.car, [x, z] = carPos(c); return [x, 224 + c.y, z - 330]; }
  function crack(x, y, big) { const ch = G.ch; ch.cracks.push({ x, y, t: 0, a: rnd(TAU), s: big ? rnd(1.8, 2.4) : rnd(.7, 1.15), n: 6 + (Math.random() * 4 | 0) }); if (ch.cracks.length > 14) ch.cracks.shift(); }
  function bossStep(dt) {
    const ch = G.ch, b = ch.boss; b.t += dt; b.flash = Math.max(0, b.flash - dt * 5); b.fire = Math.max(0, b.fire - dt * 6);
    const aim = b.state === 'aim' || b.state === 'sweep' ? .08 : -.5; b.arm += (aim - b.arm) * Math.min(1, dt * 8);
    if (G.bossBar) { G.bossBar.hp = b.hp; G.bossBar.state = b.state === 'aim' ? 'aim' : 'idle'; }
    if (b.state === 'dead' || ch.stage !== 'boss') return;
    const rel = b.car.s - ch.s;
    if (b.state === 'arrive') { if (rel < 2300) { b.state = 'idle'; b.t = 0; } return; }
    if (b.state === 'idle') { if (b.t > b.wait && !G.bt) { if (b.next === 'sweep') { b.state = 'aim'; b.t = 0; banner('SHIELDS UP!', 'Machine gun!', C.danger, 1.3, true); Sfx.siren(); } else startVolley(); } }
    else if (b.state === 'aim') { for (const p of ready()) p.warn = .25; if (b.t > 1.35 * DIFF[G.diff].lock) { b.state = 'sweep'; b.t = 0; b.shots = 0; b.order = ready().sort((p, q) => p.pi - q.pi); } }
    else if (b.state === 'sweep') {
      const every = .15, tot = b.order.length;
      while (b.shots < tot && b.t >= b.shots * every) {
        const pl = b.order[b.shots++], m = bossMuzzle(), [mx, my] = Cam.project(m[0], m[1], m[2]); b.fire = 1; Sfx.mg(1); G.shake = Math.max(G.shake, .3);
        if (pl.gone || pl.downT > 0) continue;
        const [px] = panelCenter(pl); crack(clamp(px + rnd(-90, 90), 160, VW - 160), rnd(280, 620));
        if (pl.cover) blockShot(pl, mx, my, false); else { const [qx, qy] = panelCenter(pl); G.tracers.push({ x0: mx, y0: my, x1: qx, y1: qy, t: 0, col: '#ffd0a0', w: 6 }); damage(pl); }
      }
      if (Math.random() < dt * 22) { const m = bossMuzzle(), q = Cam.project(m[0], m[1], m[2]); G.tracers.push({ x0: q[0], y0: q[1], x1: rnd(0, VW), y1: rnd(VH * .3, VH), t: 0, col: '#ffe6a0', w: 3 }); b.fire = 1; }
      if (b.t > tot * every + .5) { b.state = 'idle'; b.t = 0; b.cycle++; b.next = b.cycle % 3 === 1 ? 'rpg' : 'sweep'; b.wait = rnd(2, 2.8) * DIFF[G.diff].lock; }
    }
  }
  function startVolley() {
    const ch = G.ch, b = ch.boss, N = 8 + (ch.n - 1), c = b.car, rel = c.s - ch.s;
    b.state = 'rpg'; b.t = 0;
    G.bt = { t: 0, dur: 4, k: .2 }; Sfx.slowmo(); Sfx.whoosh();
    banner('RPG!', 'Shoot them down!', C.danger, 1.6, true);
    for (let i = 0; i < N; i++) {
      const fromBoss = i % 3 !== 2, x0 = fromBoss ? c.x + rnd(-60, 60) : pick([-1, 1]) * rnd(650, 1050), r0 = fromBoss ? rel - 300 : rnd(1100, 2400);
      ch.rockets.push({ x0, y0: fromBoss ? 232 : rnd(80, 380), r0, x1: ch.x + rnd(-170, 170), y1: rnd(170, 330), r1: 240, t: -i / N * .2, T: rnd(.5, .58), arc: rnd(30, 140) });
    }
    ch.rk[1] += N; G.obj.rk[1] += N;
    for (const e of G.enemies) if (e.car && (e.state === 'up' || e.state === 'lock')) { e.state = 'up'; e.t = 1.2; e.lockT = 0; }      // the gunmen duck while the rockets fly
  }
  function rocketPos(r) { const ch = G.ch, k = clamp(r.t / r.T, 0, 1), z = ch.cz + lerp(r.r0, r.r1, k); return [lerp(r.x0, r.x1, k) + bendX(z), lerp(r.y0, r.y1, k) + Math.sin(k * Math.PI) * r.arc, z]; }
  function rocketHit(r) {
    r.dead = 1; G.rescued = Math.max(0, G.rescued - 1); G.hostLost = (G.hostLost || 0) + 1;
    for (const pl of G.players) if (!pl.gone && !pl.cal) damage(pl);
    const p = rocketPos(r), q = Cam.project(p[0], p[1], p[2] + 40); G.flashes.push({ x: q[0] || VW / 2, y: q[1] || VH / 2, t: 0, col: '#fff', k: 6 }); smoke(q[0] || VW / 2, q[1] || VH / 2, 8, 3);
    crack(clamp(q[0] || VW / 2, 200, VW - 200), clamp(q[1] || 450, 260, 640), true);
    G.white = Math.max(G.white, .5); G.shake = 1; Sfx.boom(); Sfx.crash();
    pop('RPG HIT! A HOSTAGE IS HURT  ' + G.rescued + '/8', VW / 2, 330, C.danger, 34); say(G.rescued ? 'WE HAVE WOUNDED! KEEP SHOOTING!' : 'WE LOST THEM ALL...', 2);
  }
  function bossHit(r, pl, sx, sy, w, i) {
    const ch = G.ch, b = ch.boss; if (!b || b.state === 'dead') return;
    const crit = r.h === 2; let dmg = w ? (crit ? 2 : 1) : (crit ? 5 : 2); if (w === 2 && i > 3) dmg = 0; if (!dmg) return;
    const before = b.hp; b.hp = Math.max(0, b.hp - dmg); b.flash = 1;
    award(pl, ch.share * (before - b.hp) / b.max, sx, sy - 30, crit ? 'HEADSHOT ' : '', crit ? C.amber : C.paper, crit ? 28 : 22);
    if (!i) Sfx.clank(); sparks(sx, sy, crit ? 10 : 5, '#ffd27a');
    if (b.hp <= 0) bossDown();
  }
  function bossDown() {
    const ch = G.ch, b = ch.boss; b.state = 'dead'; b.t = 0; G.bossBar = null; G.obj.boss = 1; G.hvt[0]++;
    G.bt = null; ch.rockets = []; carDown(b.car, null);
    banner('LEADER DOWN!', '', C.ok, 2, true); Sfx.good();
    ch.stage = 'swarm'; ch.swarmT = 0;
    for (let i = 0; i < 6 + ch.n; i++) { const s = [pick([-LANE, LANE, -150, 150]), rnd(700, 2200)]; ch.pend.push({ d: .9 + i * .32, f: () => addCar(i % 2 ? 'pickup' : 'sedan', Math.abs(s[0]) > 250 && i % 3 !== 0, s) }); }
  }
  function startStrike() {
    const ch = G.ch, air = G.route !== 'sea'; ch.stage = 'strike'; ch.strike = { t: 0, air, craft: [] };
    banner(air ? 'AIR SUPPORT INBOUND' : 'NAVY ON STATION', air ? 'Fast jets, coming in low. Heads down!' : 'Navy helicopters, weapons hot.', C.ok, 2.8, true);
    say(air ? 'AIR FORCE, YOU ARE CLEARED HOT!' : 'NAVY GUNSHIPS, CLEARED HOT!', 2.6);
    if (air) for (let i = 0; i < 3; i++) ch.strike.craft.push({ k: 'jet', x: (i - 1) * 380, y: 430 + i * 50, r: -2400 - i * 650, v: 7000 });
    else for (let i = 0; i < 2; i++) ch.strike.craft.push({ k: 'heli', x: i ? 2200 : -2200, y: 720, r: 3200, t: 0 });
    for (const e of G.enemies) if (e.car && e.state !== 'down' && e.state !== 'dead') { e.state = 'wait'; }
    const cars = ch.cars.filter(c => c.state !== 'dead');
    cars.forEach((c, i) => ch.pend.push({ d: (air ? .7 : 1.4) + i * .22, f: () => {
      if (c.state === 'dead') return;
      if (!air) { const h = ch.strike.craft[i % 2], hz = ch.cz + h.r, [cx, cz] = carPos(c), a = Cam.project(h.x + bendX(hz), h.y, hz), b = Cam.project(cx, 120, cz); if (a[2] > 0 && b[2] > 0) for (let k = 0; k < 3; k++) G.tracers.push({ x0: a[0], y0: a[1], x1: b[0] + rnd(-30, 30), y1: b[1] + rnd(-20, 20), t: -k * .03, col: '#fff0b0', w: 5 }); }
      carDown(c, null); } }));
  }
  function strikeStep(dt) {
    const ch = G.ch, S = ch.strike; S.t += dt;
    for (const k of S.craft) {
      if (k.k === 'jet') k.r += (k.v - ch.v) * dt;
      else { k.t += dt; k.r += (2500 - k.r) * Math.min(1, dt * .7); k.x += ((k.x > 0 ? 620 : -620) - k.x) * Math.min(1, dt * .8); k.y += (560 - k.y) * Math.min(1, dt * .8); }
    }
    if (S.air && !S.j && S.t > .3) { S.j = 1; Sfx.jet(); }
    if (!S.air) { S.th = (S.th || 0) - dt; if (S.th <= 0) { S.th = .085; Sfx.thump(); } }
  }
  // ---------- things blocking the road: a fallen tree, a rock slide, a hostile roadblock ----------
  // Each covers part of the road (x0..x1, before the bend). The bus must steer round it: hitting one hurts everyone.
  const LANE = 330, BUS_HW = 125, BUS_OFF = CH_ROAD - 130, BUS_MAX = CH_ROAD + 160;
  const OBS = {
    tree: { name: 'FALLEN TREE', span: s => [s * 640, -s * 40], say: s => 'TREE DOWN ACROSS THE ' + (s < 0 ? 'LEFT!' : 'RIGHT!') },
    rocks: { name: 'ROCK SLIDE', span: () => [-190, 190], say: () => 'ROCKS IN THE MIDDLE! GO ROUND!' },
    block: { name: 'ROADBLOCK', span: s => [s * 130, s * 600], say: s => 'ROADBLOCK IN THE ' + (s < 0 ? 'LEFT' : 'RIGHT') + ' LANE!' },
  };
  // the nearest place a vehicle of half-width hw can be to clear obstacle o
  function gapX(o, x, hw) {
    const L = -CH_ROAD - 40, R = CH_ROAD + 40, l = [L + hw, o.x0 - hw - 10], r = [o.x1 + hw + 10, R - hw];
    const okL = l[0] <= l[1], okR = r[0] <= r[1];
    if (okL && (!okR || Math.abs(x - clamp(x, l[0], l[1])) <= Math.abs(x - clamp(x, r[0], r[1])))) return clamp(x, l[0], l[1]) === x ? x : (l[0] + l[1]) / 2;
    return clamp(x, r[0], r[1]) === x ? x : (r[0] + r[1]) / 2;
  }
  const nextObs = () => G.ch.obs.filter(o => !o.done && o.at - G.ch.s < 4200).sort((a, b) => a.at - b.at)[0];
  // where the bus should be: clear of the next obstacle, otherwise the middle of the road
  function safeX() { const o = nextObs(); return o ? gapX(o, G.ch.x, BUS_HW + 20) : 0; }
  function autoWheel() { const ch = G.ch; return clamp(ch.curv * .42 - (ch.x - safeX()) / 420 - ch.vx / 1600, -1, 1); }
  function addObstacle() {
    const ch = G.ch, order = ['tree', 'rocks', 'block'], k = ch.obsN < 3 ? order[ch.obsN] : pick(order), s = pick([-1, 1]), [a, b] = OBS[k].span(s);
    ch.obs.push({ k, s, at: ch.s + 4700, x0: Math.min(a, b), x1: Math.max(a, b), done: 0, hit: 0, ht: 0, spin: rnd(-1, 1) });
    ch.obsN++; say(OBS[k].say(s), 2); Sfx.beep();
  }
  function obstacleStep(dt) {
    const ch = G.ch, b = ch.boss;
    ch.obsT -= dt;
    if (ch.obsT <= 0 && (ch.stage === 'cars' || ch.stage === 'boss') && G.phase === 'play' && !G.bt && !(b && ['aim', 'sweep', 'rpg'].includes(b.state)) && !ch.obs.some(o => !o.done)) { addObstacle(); ch.obsT = rnd(6.5, 9); }
    for (const o of ch.obs) {
      if (o.hit) o.ht += dt;
      if (o.done) continue;
      if (o.at - ch.s < 170) {        // it reaches the front of the bus
        o.done = 1;
        if (ch.x + BUS_HW > o.x0 && ch.x - BUS_HW < o.x1) obstacleHit(o);
        else { ch.dodged++; const d = G.driver; if (d) award(d, 40, VW / 2, VH * .5, 'DODGED ', C.ok, 28); else pop('DODGED', VW / 2, VH * .5, C.ok, 28); }
      }
    }
    ch.obs = ch.obs.filter(o => o.at - ch.s > -1600);
  }
  function obsPos(o) { const z = G.ch.cz + (o.at - G.ch.s); return [(o.x0 + o.x1) / 2 + bendX(z), z]; }
  function obstacleHit(o) {
    const ch = G.ch, d = G.driver; o.hit = 1; ch.smashed++;
    for (const pl of G.players) if (!pl.gone && !pl.cal) damage(pl);
    const [, z] = obsPos(o), cols = o.k === 'tree' ? ['#5a4632', '#3e5a26', '#4e6e2e'] : o.k === 'rocks' ? ['#6e6a62', '#5e5a52', '#4e4a44'] : ['#a33c2e', '#e8e2d0', '#2f5f8f', '#8a7a52'];
    wreck(clamp(ch.x, o.x0, o.x1) + bendX(z), 120, z, 2.2, cols, 16);
    crack(VW / 2 + rnd(-260, 260), rnd(300, 520), true); crack(VW / 2 + rnd(-420, 420), rnd(260, 600));
    ch.v = Math.max(900, ch.v - 900); G.shake = 1.1; G.white = Math.max(G.white, .35); Sfx.crash(); Sfx.boom();
    if (d) penalty(d, 60, VW / 2, VH * .5, 'HIT THE ' + OBS[o.k].name + '!'); else pop('HIT THE ' + OBS[o.k].name + '!', VW / 2, VH * .5, C.danger, 34);
    pop('EVERYONE TAKES A HIT', VW / 2, VH * .5 + 50, C.danger, 26); say(pick(['HOLD ON!', 'WHO TAUGHT YOU TO DRIVE?!', 'EYES ON THE ROAD!']), 1.6);
  }
  function crashCar(c, o) {
    carDown(c, null); c.vxd = (Math.sign(c.x - (o.x0 + o.x1) / 2) || 1) * 520; c.v = Math.min(c.v, G.ch.v - 800);
    const [x, z] = carPos(c), q = Cam.project(x, 260, z); if (q[2] > 0) pop('CRASHED!', q[0], q[1] - 30, C.ok, 28);
  }
  function chaseStep(dt) {
    const ch = G.ch; ch.t += dt;
    drive(dt); chaseCam();
    for (const p of ch.pend) { p.d -= dt; if (p.d <= 0) { p.f(); p.done = 1; } } ch.pend = ch.pend.filter(p => !p.done);
    for (const c of ch.cars) carStep(c, dt);
    ch.cars = ch.cars.filter(c => { const rel = c.s - ch.s; if ((c.state === 'dead' && rel < -1600) || (c.state === 'leave' && rel < -1300) || rel > 9000) { for (const e of c.gunmen) e.state = 'dead'; return false; } return true; });
    if (ch.boss) bossStep(dt);
    for (const r of ch.rockets) { if (r.dead) continue; r.t += dt; if (r.t >= r.T) rocketHit(r); }
    ch.rockets = ch.rockets.filter(r => !r.dead);
    const b = ch.boss; if (b && b.state === 'rpg' && !ch.rockets.length) { b.state = 'idle'; b.t = 0; b.next = 'sweep'; b.wait = rnd(2.2, 3) * DIFF[G.diff].lock; if (G.bt) G.bt.dur = Math.min(G.bt.dur, G.bt.t + .35); }
    for (const k of ch.cracks) k.t += dt; ch.cracks = ch.cracks.filter(k => k.t < 24);
    obstacleStep(dt);
    if (ch.strike) strikeStep(dt);
    ch.snd = (ch.snd || 0) - dt; if (ch.snd <= 0) { ch.snd = .3; Sfx.motor(.9, 46 + ch.v / 110); }
  }
  function playChase(A, dt) {
    const ch = G.ch; if (!ch) return;
    if (ch.stage === 'cars') {
      const busy = ch.pend.length || ch.cars.some(c => !c.boss && (c.state === 'come' || c.state === 'pace'));
      if (!busy) { ch.gap -= dt; if (ch.gap <= 0) { if (ch.wave + 1 < ch.plan.length) { ch.wave++; chaseWave(); ch.gap = 1.6; } else startChaseBoss(); } }
    } else if (ch.stage === 'boss') {
      const others = ch.cars.filter(c => !c.boss && (c.state === 'come' || c.state === 'pace')).length;
      ch.escortT = (ch.escortT === undefined ? 5 : ch.escortT) - dt;
      if (others < (ch.n > 2 ? 2 : 1) && ch.escortT <= 0) { ch.escortT = 7; addCar(Math.random() < .5 ? 'pickup' : 'sedan', Math.random() < .6, [pick([-430, 430]), rnd(700, 1200)]); }
    } else if (ch.stage === 'swarm') {
      ch.swarmT += dt;
      if (ch.swarmT > 1.8 && !ch.said) { ch.said = 1; banner('THEY KEEP COMING', 'Too many of them!', C.danger, 1.8, true); say('THERE ARE TOO MANY OF THEM!', 2.2); }
      if (ch.swarmT > 5.6) startStrike();
    } else if (ch.stage === 'strike') { if (ch.strike.t > 4.6 && !ch.endq) { ch.endq = 1; areaCleared(); } }
  }

  // ---------- 10. the rescue on the beach ----------
  function startRescue() {
    Sfx.motor(0); Sfx.wind(0); G.bt = null; G.ts = 1;
    loadStage(6); G.area = 0; clearField(); G.ch = null; G.driver = null; G.bossBar = null; G.lightOv = null; G.noFar = false; G.banner = null; G.fade = 1; G.say = null;
    const bx = 300, bz = 560; G.bus = { x: bx, y: 15, z: bz, yaw: Math.PI };
    const hs = []; for (let i = 0; i < G.rescued; i++) hs.push({ look: (i % 2 ? 'u' : 'w') + (i + 1), x: bx - 340 + (i % 4) * 200 + rnd(-30, 30), y: 6, z: bz - 760 - (i >> 2) * 170 + rnd(-30, 30), yaw: rnd(-.3, .3), ph: rnd(TAU) });
    const team = [{ look: 'lead', x: bx + 300, y: 8, z: bz - 640, yaw: .4 }, { look: 'tf', x: bx - 300, y: 9, z: bz - 520, yaw: -.3 }, { look: 'tf2', x: bx + 420, y: 12, z: bz - 260, yaw: .2 }, { look: 'tf', x: bx - 440, y: 12, z: bz - 220, yaw: -.5 }];
    G.cut = { kind: 'beach', t: 0, hs, team, ships: [{ x: bx - 1500, z: -2300, v: 45 }, { x: bx + 1700, z: -2900, v: 35 }], helis: [{ x: bx - 700, y: 1000, z: -6200, v: 900 }, { x: bx + 900, y: 1150, z: -7000, v: 950 }], jets: [{ x: bx - 450, y: 2400, z: -16000 }, { x: bx, y: 2600, z: -16800 }, { x: bx + 450, y: 2400, z: -17600 }] };
    setPhase('beach'); Sfx.amb('sea'); Sfx.music('calm');
  }
  function updateBeach(dt) {
    const cu = G.cut, t = G.phaseT, bx = G.bus.x, bz = G.bus.z; cu.t = t;
    G.fade = clamp(1 - t / .8, 0, 1);
    const k = ease(clamp((t - .5) / 7.5, 0, 1));
    look(lerp(bx - 320, bx - 700, k), lerp(190, 1500, k), lerp(bz - 1600, bz - 4300, k), lerp(bx, bx + 100, k), lerp(140, 60, k), lerp(bz, bz + 900, k));
    for (const s of cu.ships) s.z += s.v * dt;
    for (const h of cu.helis) { h.z += h.v * dt; if (h.z > -900) h.v = Math.max(60, h.v - 260 * dt); }
    if (t > 3.4) for (const j of cu.jets) j.z += 9000 * dt;
    if (t > 3.4 && !cu.jet) { cu.jet = 1; Sfx.jet(); }
    cu.th = (cu.th || 0) - dt; if (cu.th <= 0) { cu.th = .11; if (t < 9.5) Sfx.thump(); }
    if (t > 2.8 && !cu.ban) { cu.ban = 1; banner('MISSION SUCCESS', G.rescued + ' OF 8 HOSTAGES HOME', C.gold, 7, true); Sfx.good(); }
    if (t > 10.5) finishMission();
  }

  // ---------- what update() and the shooting code call ----------
  return {
    startVote, startTrain, GATE_X, OBS, safeX, nextObs, obsPos, BUS_OFF: CH_ROAD - 130, BUS_MAX: CH_ROAD + 160, startInsert, startBrief, startBoard, startRescue, BRIEF, VOTE, TRAIN, skipTrain() { if (G.tr) endTrain(); }, voteRect, eyeCovers, rocketPos, carPos, bendX, CAR, bossP, bossMuzzle, mixLight,
    // the mode a phone should show
    md() {
      if (G.phase === 'vote') return 'vote';
      if (G.phase === 'train') return G.sn ? 'sneak' : '';
      if (G.phase !== 'play') return '';
      if (G.tor) return 'torch';
      if (G.cut && G.cut.play === 'chute') return 'chute';
      if (G.sn && !G.sn.alarm) return 'sneak';
      if (G.ch) return G.bt ? 'bt' : 'chase';
      return G.bt ? 'bt' : '';
    },
    skip() {
      if (G.phase === 'board') { G.fade = 0; startStage(4); return true; }
      if (G.phase === 'beach' && G.phaseT > 1.5) { finishMission(); return true; }
      return false;
    },
    begin(A) {
      if (A.mode === 'chute') beginChute(A);
      else if (A.mode === 'drift') beginDrift(A);
      else if (A.mode === 'sneak') beginSneak(A);
      else if (A.mode === 'torch') beginTorch(A);
      else if (A.mode === 'breach') beginBreach(A);
      else if (A.mode === 'escape') beginEscape(A);
      else if (A.mode === 'chase') beginChase(A);
    },
    cleared(A) {
      if (A.mode === 'sneak') { if (G.sn && G.sn.alarm) banner('AREA CLEAR', 'Moving on.', C.ok, 1.6); return true; }
      if (A.mode === 'breach') { banner('HOSTAGES SAFE', G.rescued + ' of 8 alive.', C.ok, 2.4); return true; }
      if (A.mode === 'escape') { banner('WE MADE IT!', 'The bus is right behind us.', C.ok, 2); return true; }
      if (A.mode === 'chase') { banner('ALL HOSTILES DOWN', '', C.ok, 2.2, true); return true; }
      return false;
    },
    play(A, dt, rdt) {
      if (A.mode === 'chute' && G.cut) playChute(A, dt);
      else if (A.mode === 'drift' && G.cut) playDrift(A, dt);
      else if (A.mode === 'sneak' && G.sn) playSneak(A, dt);
      else if (A.mode === 'torch' && G.tor) playTorch(A, dt, rdt);
      else if (A.mode === 'breach') playBreach(A);
      else if (A.mode === 'escape' && G.esc) playEscape(A, dt);
      else if (A.mode === 'chase') playChase(A, dt);
    },
    // runs every frame whatever the phase
    after(dt, rdt) {
      for (const e of G.enemies) {
        if (e.alertT) e.alertT = Math.max(0, e.alertT - rdt);
        if (!e.fr || e.car || e.boat) continue;
        if (e.state === 'run' && e.go) {
          const dx = e.go[0] - e.fr.x, dz = e.go[1] - e.fr.z, d = Math.hypot(dx, dz), st = e.spd * dt;
          if (d <= st) { e.fr.x = e.go[0]; e.fr.z = e.go[1]; e.fr.run = 0; e.go = null; e.state = 'in'; e.vis = .99; face(e); }
          else { e.fr.x += dx / d * st; e.fr.z += dz / d * st; e.fr.yaw = faceYaw(dx, dz); }
        } else if (e.state !== 'down' && e.state !== 'dead') {
          face(e);
          if (G.phase === 'play' && (e.state === 'up' || e.state === 'lock')) { if (onScreen(e.fr.x, e.fr.z, 110)) e.offT = 0; else if ((e.offT = (e.offT || 0) + rdt) > 2.5) { e.offT = 0; e.state = 'run'; e.go = viewSpot(e.fr.x, e.fr.z); e.fr.run = 1; e.spd = 450; } }
        }
      }
      const sn = G.sn;
      if (sn) { for (const e of sn.eyes) eyeStep(e, dt); if (sn.pend) { for (const p of sn.pend) { p.d -= dt; if (p.d <= 0) { p.f(); p.done = 1; } } sn.pend = sn.pend.filter(p => !p.done); } }
      if (G.tor) for (const b of G.tor.bits) { b.t += rdt; b.vy -= 980 * rdt; b.y += b.vy * rdt; b.x += b.vx * rdt; b.r += b.vr * rdt; if (b.y < 112) { b.y = 112; b.vy = 0; b.vx *= .8; b.vr *= .7; } }
      if (G.ch && (G.phase === 'play' || G.phase === 'areaclr')) chaseStep(dt);
      if (G.ts < 1 && G.bt) { G.btSnd = (G.btSnd || 0) - rdt; }
    },
    timeScale(rdt) {
      const b = G.bt;
      if (!b) { G.ts += (1 - G.ts) * Math.min(1, rdt * 6); if (G.ts > .995) G.ts = 1; return; }
      b.t += rdt; const k = b.k || .2;
      G.ts = b.t < .25 ? lerp(1, k, b.t / .25) : b.t > b.dur - .3 ? lerp(k, 1, clamp((b.t - (b.dur - .3)) / .3, 0, 1)) : k;
      if (b.t >= b.dur) { G.bt = null; Sfx.fastmo(); }
    },
    phase(ph, dt, rdt) {
      if (ph === 'vote') { updateVote(rdt); return true; }
      if (ph === 'train') { updateTrain(rdt); return true; }
      if (ph === 'insert') { const cu = G.cut; cu.t = G.phaseT; (cu.kind === 'air' ? updateAir : updateSea)(cu, cu.t, rdt); return true; }
      if (ph === 'brief') { updateBrief(); return true; }
      if (ph === 'board') { updateBoard(rdt); return true; }
      if (ph === 'beach') { updateBeach(rdt); return true; }
      return false;
    },
    // a shot the mode takes over: return true to stop it counting as a normal shot
    shot(pl, sx, sy) {
      if (G.phase === 'vote') { voteShot(pl, sx, sy); return false; }
      if (G.phase !== 'play') return false;
      if (G.tor) return true;
      if (G.cut && G.cut.play === 'chute') { if (!(pl.hushT > G.time)) { pl.hushT = G.time + 2; const [px, py] = panelCenter(pl); pop('STEERING: AIM LEFT OR RIGHT', px, py - 40, C.gold, 22); } return true; }
      if (G.sn && !G.sn.alarm) { if (!(pl.hushT > G.time)) { pl.hushT = G.time + 1.5; const [px, py] = panelCenter(pl); pop('SNEAKING: HOLD FIRE', px, py - 40, C.amber, 24); } return true; }
      if (G.ch && pl === G.driver && !G.bt) return true;
      return false;
    },
    rays(o, d, a, hit) {
      const ch = G.ch; if (!ch) return;
      for (const r of ch.rockets) { if (r.dead || r.t < 0) continue; const p = rocketPos(r); hit(raySphere(o, d, p[0], p[1], p[2], 66 + a * Math.max(300, p[2] - o[2]) / F3), { mx: 'rocket', rk: r }); }
      for (const c of ch.cars) { if (c.state === 'dead') continue; const [x, z] = carPos(c); for (const q of CAR[c.type].box) hit(rayBox(o, d, x + q[0], q[1] + c.y, z + q[2], x + q[3], q[4] + c.y, z + q[5]), { mx: 'car', car: c }); }
      const b = ch.boss; if (b && b.state !== 'dead' && b.state !== 'arrive') { const P = bossP(), out = {}, tol = a * Math.max(200, P.z - o[2]) / F3, t = rayPerson(P.x, P.y, P.z, 0, 1.1, o, d, tol, out, 179, 11, 165); if (t < Infinity) hit(t, { mx: 'boss', h: out.h }); }
    },
    hit(r, pl, sx, sy, w, i) {
      const ch = G.ch; if (!ch) return;
      if (r.mx === 'rocket') { const k = r.rk; if (k.dead) return; k.dead = 1; const p = rocketPos(k); boom(p[0], p[1], p[2], .5); ch.rk[0]++; G.obj.rk[0]++; award(pl, ch.rkVal, sx, sy - 40, 'RPG DOWN ', C.ok, 26); return; }
      if (r.mx === 'car') { const c = r.car; if (c.boss || c.state === 'dead') { sparks(sx, sy, 5, '#ffe6b0'); if (!i) Sfx.clank(); return; } if (w === 2 && i > 3) return; c.hp--; c.flash = 1; sparks(sx, sy, 6, '#ffd27a'); if (!i) Sfx.clank(); if (c.hp <= 0) carDown(c, pl, sx, sy); return; }
      if (r.mx === 'boss') bossHit(r, pl, sx, sy, w, i);
    },
    leadTarget() {
      const sn = G.sn; if (!sn || sn.alarm) return null;
      let best = null, bd = 1e9; for (const e of sn.eyes) { const d = Math.hypot(e.x - G.cam.x, e.z - G.cam.z); if (e.z > G.cam.z && d < bd) { bd = d; best = e; } }
      return best ? [best.x, best.y || 160, best.z] : null;
    },
  };
})();
