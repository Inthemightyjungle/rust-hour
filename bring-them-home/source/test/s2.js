// Screenshots of the new mission beats. Usage: node test/s2.js [vote,air1,air2,...]   (FFX=1 for 1680-wide pictures)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const ALL = 'vote,air1,air2,air3,air4,air5,sea1,sea2,brief,sneak0,sneak1,alarm,torch,breach,escape,board,chase,chase2,boss,rpg,strike,navy,beach1,beach2,debrief';
(async () => {
  const want = (process.argv[2] || ALL).split(',');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1680, height: 720 } });
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-peer.js', 'utf8'));
  await ctx.addInitScript(() => { window.__fixedRes = true; window.__freeze = true; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + (e.stack || '').split('\n').slice(0, 6).join('\n')));
  await p.goto('http://localhost:8770/standalone/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => {
    G.players = []; const nm = ['VIPER', 'MONGOOSE', 'ROOK']; for (let i = 0; i < 3; i++) { const pl = addPlayer('fake' + i, 'mouse'); pl.name = nm[i]; pl.tx = pl.x = .3 + i * .2; pl.ty = pl.y = .5; }
    window.step = (s, f) => { for (let i = 0; i < s * 30; i++) { if (f) f(i / 30); update(1 / 30); } };
    window.toPlay = (s, a) => { startStage(s); G.area = a; const A = areaNow(); setCam(A.cx, A.cz, A.camY, A.pitch); beginArea(); G.banner = null; };
  });
  const scenes = {
    vote: () => { startGame(); step(2); G.vote.votes.fake0 = 'air'; G.vote.votes.fake1 = 'sea'; G.vote.votes.fake2 = 'air'; G.banner = null; },
    air1: () => { G.route = 'air'; Modes.startInsert(); step(1.2); },
    air2: () => { G.route = 'air'; Modes.startInsert(); step(4.4); },
    air3: () => { G.route = 'air'; Modes.startInsert(); step(6.6); },
    air4: () => { G.route = 'air'; Modes.startInsert(); step(8.3); },
    air5: () => { G.route = 'air'; Modes.startInsert(); step(10.6); },
    sea1: () => { G.route = 'sea'; Modes.startInsert(); step(2.6); },
    sea2: () => { G.route = 'sea'; Modes.startInsert(); step(7.6); },
    brief: () => { Modes.startBrief(); step(9.5); },
    sneak0: () => { toPlay(2, 0); step(4, () => { for (const p of G.players) p.cover = false; }); G.banner = null; },
    sneak1: () => { toPlay(2, 1); step(3.4, () => { for (const p of G.players) p.cover = G.sn.seen || G.sn.soon; }); G.banner = null; },
    alarm: () => { toPlay(2, 0); step(1); G.sn.meter = 1.2; for (const p of G.players) p.cover = false; step(2.5); G.banner = null; },
    torch: () => { toPlay(2, 2); step(1); const T = G.tor; T.pts[0].heat = 1; T.pts[4].heat = 1; step(.2, () => { G.players[0].th = 1; const q = Cam.project(T.pts[1].x, T.pts[1].y, T.pts[1].z); G.players[0].x = q[0] / VW; G.players[0].y = q[1] / VH; }); G.players[1].th = 1; const q = Cam.project(T.pts[6].x, T.pts[6].y, T.pts[6].z); G.players[1].x = q[0] / VW + .01; G.players[1].y = q[1] / VH; G.banner = null; },
    breach: () => { toPlay(2, 3); step(1.2); },
    escape: () => { G.rescued = 7; toPlay(3, 0); step(5.2); G.banner = null; },
    board: () => { G.rescued = 7; toPlay(3, 0); Modes.startBoard(); step(3.6); },
    chase: () => { toPlay(4, 0); step(9, () => { G.players[0].x = G.players[0].tx = .5 + G.ch.curv * .16 - G.ch.x / 1200; }); G.banner = null; },
    chase2: () => { toPlay(4, 0); step(14, () => { G.players[0].x = G.players[0].tx = .5 + G.ch.curv * .16 - G.ch.x / 1200; }); G.banner = null; },
    boss: () => { toPlay(4, 0); G.ch.wave = 9; G.ch.plan = []; step(9, () => { G.players[0].x = G.players[0].tx = .5 + G.ch.curv * .16 - G.ch.x / 1200; }); G.banner = null; },
    rpg: () => { toPlay(4, 0); G.ch.plan = []; const drv = () => { G.players[0].x = G.players[0].tx = .5 + G.ch.curv * .16 - G.ch.x / 1200; }; step(7, drv); if (G.ch.boss && !G.bt) { G.ch.boss.state = 'idle'; G.ch.boss.next = 'rpg'; G.ch.boss.t = 9; } step(1.3, drv); G.banner = null; },
    strike: () => { G.route = 'air'; toPlay(4, 0); G.ch.plan = []; const drv = () => { G.players[0].x = G.players[0].tx = .5 + G.ch.curv * .16 - G.ch.x / 1200; }; step(7, drv); const b = G.ch.boss; if (b && b.state !== 'arrive') { b.hp = 1; Modes.hit({ mx: 'boss', h: 2 }, G.players[1], VW / 2, VH / 2, 0, 0); } step(6.35, drv); G.banner = null; },
    navy: () => { G.route = 'sea'; toPlay(4, 0); G.ch.plan = []; const drv = () => { G.players[0].x = G.players[0].tx = .5 + G.ch.curv * .16 - G.ch.x / 1200; }; step(7, drv); const b = G.ch.boss; if (b && b.state !== 'arrive') { b.hp = 1; Modes.hit({ mx: 'boss', h: 2 }, G.players[1], VW / 2, VH / 2, 0, 0); } step(8, drv); G.banner = null; },
    beach1: () => { Modes.startRescue(); step(2); },
    beach2: () => { Modes.startRescue(); step(8.5); },
    debrief: () => { G.players.forEach((pl, i) => { pl.score = [3480, 2610, 2290][i]; pl.shots = 120; pl.hits = [92, 78, 70][i]; }); G.rescued = 7; G.route = 'sea'; finishMission(); step(3); },
  };
  for (const w of want) {
    const info = await p.evaluate((src) => { G.paused = false; (0, eval)('(' + src + ')')(); return { ph: G.phase, st: G.stage, ar: G.area, en: G.enemies.length, fr: G.friends.length, cars: G.ch ? G.ch.cars.length : 0, ts: +G.ts.toFixed(2), say: G.say && G.say.text }; }, scenes[w].toString());
    console.log(w.padEnd(8), JSON.stringify(info));
    await p.waitForTimeout(450);
    await p.screenshot({ path: __dirname + '/../shots/n-' + w + '.png' });
  }
  console.log('errors:', errs.length ? errs.slice(0, 6).join('\n---\n') : 'none');
  await b.close();
})();
