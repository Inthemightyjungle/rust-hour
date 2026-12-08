// ---------- who is who ----------
// w = share of the area's points; hp = hits to drop; lock = seconds from lock-on to firing; hides = ducks back after firing
const KIND = {
  g: { hp: 1, w: 1, first: [2.8, 4.2], again: [2.2, 3.2], lock: 1.55, hides: 1, look: 'g', name: 'HOSTILE' },
  n: { hp: 1, w: 1, first: [2.6, 3.8], again: [2.2, 3.2], lock: 1.5, hides: 1, look: 'n', torch: 1, name: 'SENTRY' },
  x: { hp: 1, w: 1.2, first: [1.6, 2.4], again: [2.4, 3.2], lock: 1.6, hides: 1, look: 'x', throws: 1, name: 'GRENADIER' },
  s: { hp: 1, w: 1.5, first: [1.2, 1.8], again: [1.5, 2.1], lock: 1.2, hides: 1, look: 's', name: 'MARKSMAN' },
  h: { hp: 3, w: 2, first: [2.2, 3.0], again: [2.4, 3.2], lock: 1.5, hides: 0, look: 'h', name: 'HEAVY' },
  e: { hp: 2, w: 2.5, first: [1.8, 2.6], again: [1.8, 2.6], lock: 1.3, hides: 1, look: 'e', hvt: 1, drops: 1, name: 'OFFICER' },
  z: { hp: 1, w: 1.5, first: [9, 12], again: [2.2, 3.2], lock: 1.5, hides: 0, look: 'z', doze: 1, name: 'GUARD' },
  t: { hp: 1, w: 0, first: [4.5, 7.5], again: [5, 8], lock: 1.8, hides: 1, look: 'target', name: 'TARGET', paper: 1 },
  // training dummies: they stay up until shot, and only the hostile fires (harmless covering fire, in the shield drill)
  tt: { hp: 1, w: 0, first: [99, 99], again: [99, 99], lock: 99, hides: 1, look: 'target', name: 'TARGET', paper: 1 },
  tg: { hp: 1, w: 0, first: [99, 99], again: [99, 99], lock: 99, hides: 0, look: 'g', name: 'HOSTILE', dummy: 1 },
  tc: { hp: 1, w: 0, first: [99, 99], again: [0, 0], lock: 99, hides: 1, look: 'civup', civ: 1, name: 'VILLAGER' },
  tc2: { hp: 1, w: 0, first: [99, 99], again: [0, 0], lock: 99, hides: 1, look: 'civup2', civ: 1, name: 'VILLAGER' },
  c: { hp: 1, w: 0, first: [2.6, 3.4], again: [0, 0], lock: 99, hides: 1, look: 'civup', civ: 1, name: 'VILLAGER' },
  c2: { hp: 1, w: 0, first: [2.6, 3.4], again: [0, 0], lock: 99, hides: 1, look: 'civup2', civ: 1, name: 'VILLAGER' },
};
// Weapon 0 is the service rifle (reloads for ever). The others are pickups with a fixed ammo count.
const WEAPONS = [
  { name: 'RIFLE', tag: '', clip: 9, rate: .08 },
  { name: 'MACHINE GUN', tag: 'MG', ammo: 45, rate: .09, auto: true, jitter: 16 },
  { name: 'SHOTGUN', tag: 'SG', ammo: 8, rate: .5, pellets: 8, spread: 78 },
];
PROPS.post = { w: 90, h: 0, d: 10, build() { } };
PROPS.stand = { w: 90, h: 0, d: 10, build(p) { W_.op.box(p.x0 + 40, 0, p.z + 6, p.x0 + 50, 4, p.z + 30, col3('#4a3a28')); } };

// ---------- the mission ----------
// Areas: cam = [x, z] where the team stands. Props: [type, x (centre, left-right from the camera), z (distance to the front face), opts].
// Spots: [prop, side, o]: top = rises behind it, l / r = steps out round a corner, in = in opening o, stand = in the open.
// Waves: [spot, kind, delay, minPlayers]. friends: walkers and animals that must not be shot.
const STAGE_DEFS = [
  { name: 'FORWARD BASE', theme: 'base', lobby: 1, areas: [
    { cam: [0, 0],
      props: [['tent', -1450, 2600], ['tent', 1550, 2900], ['sandbags', 760, 900, { w: 420 }], ['crate', 1250, 1300], ['drums', -260, 2300], ['crate', 480, 2500],
        ['stand', 360, 1150], ['stand', 760, 1500], ['stand', 1180, 1800], ['stand', 220, 2050], ['stand', 620, 2400], ['stand', 1500, 2500], ['stand', -80, 1600]],
      spots: [[6, 'stand'], [7, 'stand'], [8, 'stand'], [9, 'stand'], [10, 'stand'], [11, 'stand'], [12, 'stand']],
      friends: [['buffalo', -1800, -900, 3400, 4, 60]] },
  ] },
  { name: 'JUNGLE RECON', theme: 'jungle', blurb: 'Clear the trail to the village.', areas: [
    { name: 'THE TRAIL', cam: [0, 0], pool: 900, budget: 60, say: 'RED ARMBANDS ONLY. CONTACT FRONT!', lead: [-300, 560],
      props: [['log', -470, 1000, { w: 380 }], ['rock', 400, 1250], ['trunk', -60, 1750], ['logpile', 950, 1650], ['stump', -900, 1400], ['trunk', 1250, 2350], ['log', -1300, 2200, { w: 420 }], ['log', -330, 500, { w: 340 }]],
      spots: [[0, 'top', .3], [0, 'top', .75], [1, 'top'], [2, 'l'], [2, 'r'], [3, 'top', .3], [3, 'top', .7], [4, 'top'], [5, 'l'], [6, 'top', .5]],
      waves: [[[0, 'g', 0], [5, 'g', .5]], [[3, 'g', 0], [8, 'g', .4], [9, 'g', .9, 2], [6, 'g', 1.2, 3]], [[7, 's', 0], [2, 'g', .4], [4, 'g', .8], [1, 'g', 1.2, 2]]],
      drone: 1, friends: [['farmer', -2000, 1800, 2900, 3, 24], ['buffalo', -2300, 1600, 3150, 4.5, 30]],
      objectives: [['clear', 'Clear the patrol route'], ['drone', 'Shoot down the patrol drone']] },
    { name: 'THE CREEK', cam: [2700, 400], pool: 1000, budget: 65, say: 'DRONE OVERHEAD! OFFICER AT THE CAMP!', lead: [-320, 560],
      props: [['logpile', -620, 1100], ['rock', 120, 1400], ['trunk', 370, 1100], ['crate', -150, 1950], ['sandbags', 1050, 2000], ['log', -1150, 1800, { w: 360 }], ['trunk', -420, 2650], ['stump', 520, 2400], ['rock', -320, 520]],
      spots: [[0, 'top', .3], [0, 'top', .7], [1, 'top'], [2, 'l'], [2, 'r'], [3, 'top'], [4, 'top', .3], [4, 'top', .7], [5, 'top'], [6, 'l'], [6, 'r'], [7, 'top']],
      waves: [[[2, 'g', 0], [8, 'g', .4], [11, 'g', .8, 2]], [[5, 'e', 0], [0, 'g', .4], [7, 'g', .8], [9, 'g', 1.2, 2]], [[3, 'h', 0], [6, 's', .5], [1, 'g', .9], [10, 'g', 1.3, 3]], [[4, 'g', 0], [9, 's', .4], [11, 'g', .8], [0, 'g', 1.2, 2]]],
      drone: 1, drone2: 1, friends: [['monkey', 140, 118, 1460], ['buffalo', 1800, -1800, 3300, 2, 34]],
      objectives: [['clear', 'Clear the creek'], ['drone', 'Shoot down the drones'], ['hvt', 'Take down the officer']] },
    { name: 'THE BUNKER', cam: [5400, 800], pool: 1200, budget: 46, say: 'HEAVY GUNNER IN THE BUNKER!', lead: [-330, 560],
      props: [['bunker', 0, 1900], ['nest', 1100, 1500], ['ridge', -1080, 1450], ['trunk', -520, 1250], ['trunk', 620, 1200], ['rock', -1500, 2250], ['log', 1550, 2300, { w: 380 }], ['log', -340, 500, { w: 340 }]],
      spots: [[3, 'l'], [3, 'r'], [4, 'l'], [4, 'r'], [5, 'top'], [6, 'top', .5]],
      waves: [], boss: { type: 'gunner', name: 'HEAVY GUNNER', covers: [0, 1, 2], timer: 40, hp: [60, 28] },
      objectives: [['boss', 'Down the heavy gunner'], ['support', 'Take out his support gunners']] },
  ] },
  null, null,      // levels 2 and 3 live in 41-stages2.js
];

function compileStage(def, idx) {
  const st = { idx, name: def.name, theme: def.theme, blurb: def.blurb || '', label: def.label || '', lobby: !!def.lobby, areas: [], props: [] };
  def.areas.forEach((a, ai) => {
    const cx = a.cam[0], cz = a.cam[1];
    const local = (a.props || []).map(([t, x, z, o], pi) => {
      const T = PROPS[t]; o = o || {};
      const uw = o.w || T.w, uh = o.h || (t === 'hut' ? 0 : T.h), d = o.d || T.d;
      const p = { t, x0: cx + x - uw / 2, z: cz + z, d, uw, uh, o, seed: idx * 100 + ai * 10 + pi, open: o.open || null };
      if (t === 'hut') { p.o = Object.assign({ floor: 110, wall: 250, roofH: 170 }, o); p.uh = p.o.floor + p.o.wall; p.floor = p.o.floor; }
      st.props.push(p); return p;
    });
    const L = v => [cx + v[0], cz + v[1]];
    st.areas.push({ i: ai, name: a.name || '', cx, cz, boss: a.boss || null, drone: a.drone || 0, drone2: a.drone2 || 0, waves: a.waves || [], pool: a.pool || 0, budget: a.budget || 60, say: a.say || '',
      lead: a.lead ? L(a.lead) : null, cut: !!a.cut, light: a.light || null, inside: !!a.inside, hold: a.hold || null, busTargets: !!a.busTargets, objectives: a.objectives || [],
      bus: a.bus ? L(a.bus) : null, path: (a.path || []).map(L), friends: (a.friends || []).map(f => f.slice()),
      mode: a.mode || '', camY: a.camY, pitch: a.pitch, cutText: a.cutText || '', runTo: a.runTo, watch: a.watch || [], views: (a.views || []).map(v => [cx + v[0], cz + v[1], v[2] || 0]),
      foes: (a.foes || []).map(([x, z, k]) => [cx + x, cz + z, k || 'g']), door: a.door ? [cx + a.door[0], a.door[1], cz + a.door[2]] : null,
      eyes: (a.eyes || []).map(q => Object.assign({}, q, { x: cx + q.x, z: cz + q.z, x1: q.x1 === undefined ? undefined : cx + q.x1 })),
      cctv: (a.cctv || []).map(([x, y, z, m]) => ({ x: cx + x, y, z: cz + z, mount: m })), hostages: (a.hostages || []).map(([x, z, look]) => ({ x: cx + x, z: cz + z, look })),
      props: local, spots: (a.spots || []).map(([pi, side, o]) => ({ prop: local[pi], side, o: o === undefined ? .5 : o })) });
  });
  return st;
}

// ---------- where a hostile stands right now. vis 0..1 is how far it has come out of cover ----------
function ePose(e) {
  if (e.fr) { const f = e.fr; return { x: f.x, y: f.y || 0, z: f.z, sc: f.sc || 1, tilt: 0, yaw: f.yaw || 0, run: f.run ? 1 : 0, kneel: f.kneel || 0 }; }
  const sp = e.spot, p = sp.prop, v = easeOut(clamp(e.vis, 0, 1)), sc = 1;
  if (sp.side === 'top') { const up = Math.max(-34, p.uh - 100); return { x: p.x0 + p.uw * sp.o, y: lerp(up - 130, up, v), z: p.z + p.d + 30, sc, tilt: 0 }; }
  if (sp.side === 'l') return { x: p.x0 - lerp(-40, 34, v), y: 0, z: p.z + p.d * .5, sc, tilt: .12 * v };
  if (sp.side === 'r') return { x: p.x0 + p.uw + lerp(-40, 34, v), y: 0, z: p.z + p.d * .5, sc, tilt: -.12 * v };
  if (sp.side === 'stand') return { x: p.x0 + p.uw / 2, y: lerp(-70, 0, v), z: p.z + 10, sc, tilt: 0 };
  const q = p.open[sp.o | 0], fy = p.floor || 0, door = q.y < 20, x = p.x0 + q.x + q.w / 2, z = p.z + (q.z || 34);
  if (door) return { x: x + (1 - v) * (q.w * .5 + 40), y: fy, z, sc, tilt: 0 };
  return { x, y: lerp(fy - 120, fy, v), z, sc, tilt: 0 };
}
function chest(e) { const P = ePose(e); return [P.x, P.y + 125 * P.sc, P.z - 12]; }
function headOf(e) { const P = ePose(e); return [P.x - Math.sin(P.tilt) * 163, P.y + 163 * P.sc, P.z]; }
function muzzle(e) { const P = ePose(e), y = P.yaw || 0, c = Math.cos(y), s = Math.sin(y); return [P.x + 7 * c - 80 * s, P.y + 135 * P.sc, P.z - 7 * s - 80 * c]; }
function dronePos(e) { const k = e.t / e.dur; return [lerp(e.x0, e.x1, k), lerp(e.y0, e.y1, k) + Math.sin(e.t * 3) * 26, e.z]; }

// Ray tests. o = ray origin, d = unit direction, a = aim assist in screen pixels (widens targets with distance).
// They return the distance along the ray, or Infinity. out.h is 2 for a headshot, else 1.
function rayPerson(x, y, z, tilt, k, o, d, tol, out, headY, bodyY0, bodyY1) {
  const th = raySphere(o, d, x - Math.sin(tilt) * headY, y + headY, z, 12.5 + tol);
  const tb = rayBox(o, d, x - 21 * k - tol, y + bodyY0 - tol, z - 14 * k, x + 21 * k + tol, y + bodyY1 + tol * .4, z + 14 * k);
  out.h = th < Infinity ? 2 : 1; return Math.min(th, tb);
}
function rayEnemy(e, o, d, a, out) {
  if (e.state === 'dead' || e.state === 'down') return Infinity;      // a falling body does not stop the next round
  if (e.drone) { const q = dronePos(e), tol = a * Math.hypot(q[0] - o[0], q[2] - o[2]) / F3; out.h = 1; return raySphere(o, d, q[0], q[1], q[2], 70 + tol); }
  // cameras sit against walls: they win a near-tie with the wall behind them
  if (e.cam) { const tol = a * (e.z - o[2]) / F3 * .6; out.h = 1; const t = rayBox(o, d, e.x - 14 - tol, e.y - 12 - tol, e.z - 30, e.x + 14 + tol, e.y + 12 + tol, e.z + 10); return t < Infinity ? Math.max(0, t - 90) : t; }
  if (e.vis < .35) return Infinity;
  const P = ePose(e), tol = e.K.civ ? 0 : a * (P.z - o[2]) / F3;
  if (e.K.paper) return rayBox(o, d, P.x - 36 - tol, 60 - tol, P.z - 6, P.x + 36 + tol, 196 + tol, P.z + 6);
  if (e.K.doze && e.state === 'doze') return rayPerson(P.x, P.y - 32, P.z, 0, 1, o, d, tol, out, 163, 52, 115);
  return rayPerson(P.x, P.y, P.z, P.tilt, RIGS[e.K.look] ? RIGS[e.K.look].k : 1, o, d, tol, out, 163, 10, 150);
}
