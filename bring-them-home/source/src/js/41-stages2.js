// ---------- level 2 (sneak in, cut the locks, breach), level 3 (the escape on foot, then the bus chase),
// and the two insertion sets. Eyes: sentries and cameras whose line of sight sweeps the ground.
//   k guard|cam, x z (y for cameras), a: centre of the sweep (0 = away down +z, PI = toward the team), sw: sweep each side,
//   sp: sweep speed, half: half-width of the beam, range. Patrols walk x..x1 and stop at each end to look along `look`.
STAGE_DEFS[2] = { name: 'THE KAMPUNG', theme: 'kampung', blurb: 'Night. Sneak in unseen, cut the locks, bring all eight out.', areas: [
  { name: 'VILLAGE EDGE', cam: [0, 0], mode: 'sneak', runTo: 2300, pool: 800, budget: 999, lead: [-310, 560],
    props: [['hut', -950, 2300, { w: 640, open: [{ x: 120, y: 0, w: 110, h: 190, door: 1 }, { x: 380, y: 80, w: 150, h: 100, lit: 1 }], lamp: 'l' }],
      ['hut', 420, 2700, { w: 620, tex: 'planksBlue', roof: 'zinc', open: [{ x: 90, y: 80, w: 140, h: 100, lit: 1 }, { x: 330, y: 0, w: 110, h: 190, door: 1 }], lamp: 'r' }],
      ['hut', 1150, 2250, { w: 600, open: [{ x: 110, y: 80, w: 140, h: 100, shut: 1 }, { x: 360, y: 0, w: 110, h: 190, door: 1, lit: 1 }] }],
      ['jar', -420, 1150], ['woodpile', 700, 1250], ['fence', -900, 1650], ['drums', 1150, 1450], ['palm', -1250, 1900], ['palm', 1050, 3300], ['jar', -380, 520]],
    eyes: [
      { k: 'guard', x: -900, z: 1250, a: 1.75, sw: .8, sp: .7, ph: 0, half: .2, range: 1700 },
      { k: 'cam', x: -640, y: 520, z: 2285, a: 2.55, sw: .45, sp: .8, ph: 1.4, half: .17, range: 2300 },
      { k: 'guard', x: 780, z: 1900, x1: 1000, a: -2.0, sw: .6, sp: .6, ph: 2.2, half: .2, range: 1700, walk: 70, pause: 2.5, look: -2.0 },
      { k: 'guard', x: 260, z: 3500, a: Math.PI - .2, sw: .9, sp: .6, ph: .6, half: .16, range: 2400, min: 3 },
    ],
    friends: [['chicken', 300, 1900], ['chicken', 380, 1960], ['chicken', -700, 1800]],
    objectives: [['sneak', 'Sneak through unseen'], ['eyes', 'Hide when a sightline sweeps over you']] },
  { name: 'THE TARGET HUT', cam: [2800, 300], mode: 'sneak', runTo: 1250, pool: 700, budget: 999, lead: [-300, 560], cut: 1, cutText: 'THE TARGET HUT',
    props: [['hut', 80, 2000, { w: 700, d: 480, open: [{ x: 290, y: 0, w: 120, h: 190, door: 1, lock: 1 }, { x: 70, y: 80, w: 150, h: 100, lit: 1 }, { x: 500, y: 80, w: 150, h: 100, lit: 1 }], lamp: 'r' }],
      ['hut', -1350, 2500, { w: 600, tex: 'planksBlue', open: [{ x: 250, y: 0, w: 110, h: 190, door: 1, lit: 1 }] }],
      ['woodpile', -700, 1100], ['crate', 820, 1150], ['drums', 1100, 1700], ['palm', 1650, 2300], ['jar', 420, 900], ['fence', 1450, 1050], ['woodpile', -330, 500, { w: 300 }]],
    eyes: [
      { k: 'guard', x: -650, z: 1520, x1: 520, a: Math.PI, sw: .5, sp: 1.1, ph: 0, half: .2, range: 1600, walk: 120, pause: 2.6, look: Math.PI },
      { k: 'cam', x: -310, y: 530, z: 1985, a: Math.PI - .3, sw: .55, sp: .75, ph: 2, half: .17, range: 2300 },
      { k: 'guard', x: -1150, z: 2250, a: 2.45, sw: .5, sp: .8, ph: 1, half: .19, range: 2100 },
      { k: 'cam', x: 1100, y: 420, z: 1700, a: -2.6, sw: .4, sp: .9, ph: .3, half: .16, range: 2000, mount: 'pole', min: 3 },
    ],
    friends: [['chicken', 600, 1700], ['chicken', 680, 1760]],
    objectives: [['sneak', 'Reach the hostage hut unseen'], ['eyes', 'Hide when a sightline sweeps over you']] },
  { name: 'THE DOOR', cam: [2880, 1990], camY: 212, pitch: 0, mode: 'torch', pool: 300, budget: 999, door: [0, 205, 310],
    objectives: [['cut', 'Cut the chains and padlocks']] },
  { name: 'THE HOSTAGE HUT', cam: [30000, 0], mode: 'breach', pool: 1000, budget: 999, light: 'hut', inside: 1, cut: 1,
    props: [['wall', 0, 1720, { w: 3000, h: 430, open: [{ x: 500, y: 0, w: 170, h: 220 }, { x: 1370, y: 150, w: 260, h: 140, moon: 1 }, { x: 2330, y: 0, w: 170, h: 220 }] }],
      ['sacks', -1320, 1330], ['crate', 1250, 1350], ['table', -1180, 1560], ['sacks', 1300, 1580]],
    hostages: [[-840, 1180, 'h1'], [-600, 1320, 'h2'], [-360, 1170, 'h3'], [-120, 1310, 'h4'], [120, 1180, 'h5'], [360, 1320, 'h6'], [600, 1170, 'h7'], [840, 1310, 'h8']],
    foes: [[-720, 1470, 'g'], [-240, 1480, 'g'], [240, 1470, 'g'], [720, 1480, 'g'], [0, 1580, 'e'], [-480, 1245, 'g'], [480, 1245, 'g'], [-660, 990, 'g'], [660, 1010, 'g'], [-915, 1700, 'g']],
    objectives: [['hostages', 'Keep the hostages safe'], ['clear', 'Take down the captors']] },
] };
STAGE_DEFS[3] = { name: 'THE ESCAPE', theme: 'road', blurb: 'Fall back to the bus with the hostages. Hold them off.', areas: [
  { name: 'THE ESCAPE', cam: [0, 9000], mode: 'escape', pool: 1200, budget: 999, lead: [-300, 560], bus: [-200, -4700],
    views: [[0, -1800], [0, -3600], [440, -6350, -.33]],
    props: [['car', -840, 2400], ['logpile', 880, 1900], ['drums', -700, 1300], ['crate', 720, 3000], ['logpile', 840, -1500], ['car', -860, -2700]],
    objectives: [['escape', 'Fall back to the bus'], ['protect', 'Keep the hostages safe'], ['nades', 'Shoot down the grenades']] },
] };
STAGE_DEFS.push(
  { name: 'THE GETAWAY', theme: 'chase', label: 'LEVEL 3', blurb: 'Player 1 drives. Everyone else: stop the chase cars.', areas: [
    { name: 'THE GETAWAY', cam: [0, 0], camY: 250, pitch: -.03, mode: 'chase', pool: 1600, budget: 999,
      objectives: [['protect', 'Keep the hostages alive'], ['cars', 'Stop the chase cars'], ['rockets', 'Shoot down the RPGs'], ['boss', 'Take down the hostile leader']] },
  ] },
  { name: 'INSERTION', theme: 'c130', areas: [{ cam: [0, -1250], mode: 'cut' }] },
  { name: 'THE COAST', theme: 'coast', areas: [{ cam: [300, -6000], mode: 'cut' }] },
);
