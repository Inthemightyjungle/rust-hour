// Screenshots of the lobby and every area, with a few players in. Usage: node test/s1.js [list like lobby,1.0,2.2]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const want = (process.argv[2] || 'lobby,brief,1.0,1.1,1.2,2.0,2.1,2.2,3.0,3.1,3.2').split(',');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1680, height: 720 } });
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-peer.js', 'utf8'));
  await ctx.addInitScript(() => { window.__fixedRes = true; });   // full-size 3D for review pictures
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n'))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const t0 = Date.now(); await p.goto('http://localhost:8770/standalone/index.html'); await p.waitForTimeout(1500);
  console.log('loaded in', Date.now() - t0, 'ms; atlas tiles:', await p.evaluate(() => Object.keys(Atlas.map).length));
  await p.evaluate(() => { G.players = []; const nm = ['VIPER', 'MONGOOSE', 'ROOK']; for (let i = 0; i < 3; i++) { const pl = addPlayer('fake' + i, 'mouse'); pl.name = nm[i]; pl.tx = pl.x = .3 + i * .2; pl.ty = pl.y = .45; } });
  for (const w of want) {
    if (w === 'lobby') { await p.evaluate(() => toLobby()); await p.waitForTimeout(2200); }
    else if (w === 'brief') { await p.evaluate(() => startGame()); await p.waitForTimeout(1500); }
    else if (w === 'bossmove' || w === 'hold') {
      const info = await p.evaluate((w) => { const [s, a] = w === 'hold' ? [2, 0] : [3, 2]; startStage(s); G.area = a; const A = areaNow(); setCam(A.cx, A.cz); G.phase = 'play'; beginArea(); if (G.bus && A.bus) { G.bus.x = A.bus[0]; G.bus.z = A.bus[1]; } G.paused = true; for (let i = 0; i < 120; i++) update(1 / 30);
        if (w === 'hold') startHold(A.hold); else { G.boss.hp = G.boss.max * .6; bossMove(G.boss); }
        for (let i = 0; i < 24; i++) update(1 / 30); return { hold: !!G.hold, boss: G.boss && G.boss.state }; }, w);
      console.log(w, JSON.stringify(info)); await p.evaluate(() => { G.paused = false; }); await p.waitForTimeout(700);
    }
    else if (w === 'lvlclr') { await p.evaluate(() => { startStage(1); G.area = 2; beginArea(); G.boss = null; G.players.forEach((pl, i) => { pl.score = 900 + i * 300; pl.shots = 60; pl.hits = 40 + i * 5; }); levelClear(); G.paused = true; for (let i = 0; i < 60; i++) update(1 / 30); G.paused = false; }); await p.waitForTimeout(1500); }
    else if (w === 'ending') { await p.evaluate(() => { startStage(3); G.area = 2; const A = areaNow(); setCam(A.cx, A.cz); beginArea(); G.boss = null; G.enemies = []; levelClear(); G.paused = true; for (let i = 0; i < +(window.__endT || 75); i++) update(1 / 30); G.paused = true; }); await p.waitForTimeout(1200); await p.evaluate(() => { G.paused = false; }); }
    else if (w === 'debrief') { await p.evaluate(() => { G.players.forEach((pl, i) => { pl.score = [3480, 2610, 2290][i] || 1000; pl.shots = 120; pl.hits = [92, 78, 70][i] || 50; pl.kills = [41, 30, 27][i] || 10; }); G.hvt = [5, 6]; G.hostHits = 0; G.stealth = 300; finishMission(); G.paused = true; for (let i = 0; i < 120; i++) update(1 / 30); G.paused = false; }); await p.waitForTimeout(1500); }
    else {
      const [s, a] = w.split('.').map(Number);
      const info = await p.evaluate(([s, a, ff]) => { startStage(s); G.area = a; const A = areaNow(); setCam(A.cx, A.cz); G.phase = 'play'; beginArea(); if (G.bus && A.bus) { G.bus.x = A.bus[0]; G.bus.z = A.bus[1]; } G.paused = true; for (let i = 0; i < ff * 30; i++) update(1 / 30); G.banner = null; G.paused = false; return { ph: G.phase, en: G.enemies.length, kinds: G.enemies.map(e => e.kind || (e.drone ? 'drone' : e.cam ? 'cam' : '?')).join(''), fr: G.friends.length, boss: !!G.boss, tris: G.world.tris }; }, [s, a, +(process.env.FF || 5)]);
      console.log(w, JSON.stringify(info));
      await p.waitForTimeout(1200);
    }
    await p.screenshot({ path: __dirname + '/../shots/a-' + w + '.png' });
  }
  console.log('errors:', errs.length ? errs.slice(0, 6).join('\n---\n') : 'none');
  await b.close();
})();
