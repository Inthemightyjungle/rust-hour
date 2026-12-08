// One phone with the screen: the phone follows what the big screen needs it to be. Sneaking (no fire, HIDE), the blowtorch
// (holding the trigger lights it on the big screen), driving the bus, the shield breaking, and DON'T SHOOT after a penalty.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1050, height: 450 } });
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-peer.js', 'utf8'));
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-mqtt.js', 'utf8'));
  const errs = [], bad = [], check = (n, ok, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (got !== undefined ? '  ' + JSON.stringify(got) : '')); if (!ok) bad.push(n); };
  const URL = 'http://localhost:8770/standalone/index.html';
  const host = await ctx.newPage(); host.on('pageerror', e => errs.push('HOST ' + e.message));
  await host.addInitScript(() => { try { sessionStorage.setItem('bth.code', 'PADS'); } catch (e) { } });
  await host.goto(URL); await host.waitForTimeout(900);
  const pad = await ctx.newPage(); pad.on('pageerror', e => errs.push('PAD ' + e.message));
  await pad.setViewportSize({ width: 390, height: 760 }); await pad.goto(URL + '#join-pads');
  await pad.fill('#inName', 'ANNA'); await pad.click('#btnJoin'); await pad.waitForTimeout(2500);
  await host.bringToFront();
  const ui = () => pad.evaluate(() => ({ fire: document.getElementById('fireTxt').textContent, sub: document.getElementById('fireSub').textContent, cover: document.getElementById('coverTxt').textContent, msg: document.getElementById('aimMsg').textContent }));
  const until = (fn, arg) => pad.waitForFunction(fn, arg, { timeout: 15000 }).catch(() => { });
  // 0. the canopy: the phone steers
  await host.evaluate(() => { G.route = 'air'; Modes.startInsert(); for (let i = 0; i < 30 * 10; i++) update(1 / 30); });
  await until(() => document.getElementById('fireTxt').textContent === 'STEER');
  { const u0 = await ui(); check('the canopy: the phone says STEER', u0.fire === 'STEER' && u0.msg.startsWith('STEER THE CANOPY'), u0); }
  { const before = await host.evaluate(() => G.players.reduce((s, p) => s + p.shots, 0)); await pad.locator('#bFire').dispatchEvent('pointerdown'); await pad.locator('#bFire').dispatchEvent('pointerup'); await host.waitForTimeout(500);
    const after = await host.evaluate(() => G.players.reduce((s, p) => s + p.shots, 0)); check('the canopy: pulling the trigger fires nothing', after === before, [before, after]); }
  await host.evaluate(() => { G.cut = null; });
  // 1. sneaking
  await host.evaluate(() => { startStage(2); G.area = 0; const A = areaNow(); setCam(A.cx, A.cz); beginArea(); });
  await until(() => document.getElementById('fireTxt').textContent === 'HOLD FIRE');
  let u = await ui(); check('sneaking: the phone says HOLD FIRE and the shield button says HIDE', u.fire === 'HOLD FIRE' && u.cover === 'HIDE', u);
  const f0 = await host.evaluate(() => G.players[0].shots);
  await pad.dispatchEvent('#bFire', 'pointerdown'); await pad.waitForTimeout(300); await pad.dispatchEvent('#bFire', 'pointerup'); await pad.waitForTimeout(600);
  check('sneaking: pulling the trigger fires nothing', (await host.evaluate(() => G.players[0].shots)) === f0);
  await pad.screenshot({ path: __dirname + '/../shots/pad-sneak.png' });
  // 2. the blowtorch
  await host.evaluate(() => { G.area = 2; const A = areaNow(); setCam(A.cx, A.cz, A.camY, A.pitch); beginArea(); });
  await until(() => document.getElementById('fireTxt').textContent === 'TORCH');
  u = await ui(); check('blowtorch: the phone says TORCH', u.fire === 'TORCH', u);
  await pad.dispatchEvent('#bFire', 'pointerdown'); await host.waitForTimeout(700);
  const th = await host.evaluate(() => G.players[0].th);
  await pad.dispatchEvent('#bFire', 'pointerup'); await host.waitForTimeout(700);
  const th2 = await host.evaluate(() => G.players[0].th);
  check('blowtorch: holding the trigger lights the torch on the big screen, letting go puts it out', th === true && th2 === false, [th, th2]);
  await pad.screenshot({ path: __dirname + '/../shots/pad-torch.png' });
  // 3. driving the bus (a second, mouse player joins so this phone is player 1 and drives)
  await host.evaluate(() => { const m = addPlayer('mouse', 'mouse'); m.name = 'MOUSE'; startStage(4); G.area = 0; const A = areaNow(); setCam(A.cx, A.cz, A.camY, A.pitch); beginArea(); });
  await until(() => document.getElementById('fireTxt').textContent === 'DRIVING');
  u = await ui(); const dv = await host.evaluate(() => G.driver && G.driver.src);
  check('the bus chase: player 1 is the driver, and the phone says DRIVING', u.fire === 'DRIVING' && dv === 'gun', { u, dv });
  await pad.screenshot({ path: __dirname + '/../shots/pad-drive.png' });
  // 4. the shield gives way after 3 hits and needs 10 seconds
  await host.evaluate(() => { G.ch = null; G.driver = null; startStage(1); G.area = 0; const A = areaNow(); setCam(A.cx, A.cz); beginArea(); const pl = G.players.find(p => p.src === 'gun'); pl.cover = true; for (let i = 0; i < 3; i++) blockShot(pl, 900, 300, false); });
  const sh = await host.evaluate(() => { const pl = G.players.find(p => p.src === 'gun'); return [pl.shHits, pl.shCool]; });
  check('three hits break the shield for 10 seconds', sh[0] === 0 && sh[1] > 9.5, sh);
  await until(() => /SHIELD \d+s/.test(document.getElementById('coverTxt').textContent));
  u = await ui(); check('the phone counts the shield down', /SHIELD \d+s/.test(u.cover), u);
  // 5. DON'T SHOOT after a penalty
  await host.evaluate(() => { const pl = G.players.find(p => p.src === 'gun'); const f = G.friends.find(f => f.type === 'buffalo') || { type: 'farmer', walk: 1, x: 0, z: 0 }; hitFriend(f, pl, 900, 400); });
  await until(() => /DON.T SHOOT/i.test(document.body.innerText));
  check("a penalty flashes DON'T SHOOT on that phone", await pad.evaluate(() => /DON.T SHOOT/i.test(document.body.innerText)));
  await pad.screenshot({ path: __dirname + '/../shots/pad-pen.png' });
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  console.log(bad.length ? 'FAILED: ' + bad.join('; ') : 'ALL PASSED');
  await b.close();
})();
