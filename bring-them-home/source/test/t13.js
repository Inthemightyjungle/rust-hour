// Six phones at once on the standalone edition, on a mix of networks: some get the direct link, some only the relay
// (direct link blocked), one loses a relay server, one has no relay at all. Then a seventh phone, and a direct link cut mid-game.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1050, height: 450 } });   // small host window: the software renderer here is slow
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-peer.js', 'utf8'));
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-mqtt.js', 'utf8'));
  const errs = [], bad = [];
  const watch = (p, tag) => p.on('pageerror', e => errs.push(tag + ' ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  const check = (name, ok, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (got !== undefined ? '  ' + JSON.stringify(got) : '')); if (!ok) bad.push(name); };
  const URL = 'http://localhost:8770/standalone/index.html';
  const host = await ctx.newPage(); watch(host, 'HOST');
  await host.addInitScript(() => { try { sessionStorage.setItem('bth.code', 'ABCD'); } catch (e) { } });
  await host.goto(URL); await host.waitForTimeout(900);
  const NET = [
    { nm: 'ANNA', net: 'same wifi' },
    { nm: 'BEN', net: 'mobile data', noP2P: true },
    { nm: 'CAT', net: 'same wifi, relays blocked', down: '.' },
    { nm: 'DEV', net: 'mobile data', noP2P: true },
    { nm: 'EVE', net: 'guest wifi, one relay down', noP2P: true, down: 'emqx' },
    { nm: 'FAY', net: 'same wifi' },
  ];
  const pads = [];
  const join = async (cfg, i) => {
    const pad = await ctx.newPage(); watch(pad, cfg.nm);
    await pad.addInitScript(c => { if (c.noP2P) window.__noP2P = true; if (c.down) window.__mqttDown = new RegExp(c.down); }, cfg);
    await pad.setViewportSize({ width: 390, height: 760 });
    await pad.goto(URL + '#join-abcd');
    await pad.fill('#inName', cfg.nm); await pad.click('#btnJoin');
    return pad;
  };
  for (let i = 0; i < NET.length; i++) pads.push(await join(NET[i], i));
  await host.bringToFront(); await host.waitForTimeout(3500);
  const H = () => host.evaluate(() => G.players.map(p => ({ nm: p.name, slot: p.slot, relay: !!p.relay, gone: p.gone, f: p.lastF, cover: p.cover })));
  let hs = await H();
  check('all six are in, each with a slot of its own', hs.length === 6 && new Set(hs.map(p => p.slot)).size === 6 && hs.every(p => !p.gone), hs.map(p => p.slot + ':' + p.nm + (p.relay ? '(relay)' : '')));
  const byName = n => hs.find(p => p.nm === n);
  check('direct link where the network allows it', ['ANNA', 'CAT', 'FAY'].every(n => byName(n) && !byName(n).relay));
  check('relay for the phones that cannot open one', ['BEN', 'DEV', 'EVE'].every(n => byName(n) && byName(n).relay));
  await host.screenshot({ path: __dirname + '/../shots/m-lobby6.png' });
  console.log('host fps:', await host.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r((n / 2).toFixed(1)); }; requestAnimationFrame(f); })));
  console.log('lobby note:', await host.evaluate(() => document.getElementById('linkNote').textContent));
  for (let i = 0; i < 6; i++) { const t = await pads[i].evaluate(() => document.getElementById('pName').textContent + ' | ' + document.getElementById('pLink').textContent + ' | ' + document.getElementById('aimMsg').textContent.slice(0, 60)); console.log('  ' + NET[i].nm.padEnd(5) + NET[i].net.padEnd(28) + t); }
  const tags = []; for (const p of pads) tags.push(await p.evaluate(() => document.getElementById('pLink').textContent));
  check('each phone knows which link it is on', tags.join() === 'Direct link,Relay link,Direct link,Relay link,Relay link,Direct link', tags);
  // everyone fires once
  for (const p of pads) { await p.locator('#bFire').dispatchEvent('pointerdown'); await p.locator('#bFire').dispatchEvent('pointerup'); }
  await host.waitForTimeout(900); hs = await H();
  check('a shot from every phone reaches the screen', hs.every(p => p.f === 1), hs.map(p => p.nm + ':' + p.f));
  // a relay phone holds its shield, a relay phone presses START
  await pads[4].locator('#bCover').dispatchEvent('pointerdown'); await host.waitForTimeout(1200); hs = await H();
  check('shield from a relay phone', byName('EVE').cover, byName('EVE'));
  await pads[4].locator('#bCover').dispatchEvent('pointerup');
  await pads[3].click('#pStart');
  await host.waitForFunction(() => G.phase === 'train', null, { timeout: 15000 });
  await host.waitForTimeout(1200); await host.screenshot({ path: __dirname + '/../shots/m-train6.png' });
  check('START begins training, and the phones say so', (await pads[0].evaluate(() => document.getElementById('aimMsg').textContent)).startsWith('TRAINING'));
  await host.waitForFunction(() => G.phaseT > 1, null, { timeout: 15000 }); await pads[3].click('#pStart');
  await host.waitForFunction(() => G.phase === 'vote', null, { timeout: 15000 });
  check('a phone can skip training', true);
  for (const i of [0, 1, 2]) { await pads[i].locator('#bFire').dispatchEvent('pointerdown'); await pads[i].locator('#bFire').dispatchEvent('pointerup'); }
  await host.waitForTimeout(800); await host.screenshot({ path: __dirname + '/../shots/m-vote6.png' });
  await host.evaluate(() => { G.vote.dur = G.vote.t; });
  await host.waitForFunction(() => G.phase === 'insert' && G.phaseT > 1.6, null, { timeout: 20000 }); await pads[3].click('#pStart');
  await host.waitForFunction(() => G.phase === 'play', null, { timeout: 20000 });
  const st1 = await host.evaluate(() => G.stage);
  check('after the landing the mission goes straight into level 1', st1 === 1, st1);
  // play: everyone keeps shooting, two keep their shields up for the picture
  await pads[1].locator('#bCover').dispatchEvent('pointerdown'); await pads[5].locator('#bCover').dispatchEvent('pointerdown');
  for (let k = 0; k < 4; k++) { for (const i of [0, 2, 3, 4]) { await pads[i].locator('#bFire').dispatchEvent('pointerdown'); await pads[i].locator('#bFire').dispatchEvent('pointerup'); } await host.waitForTimeout(350); }
  await host.waitForTimeout(600); hs = await H();
  check('shots keep landing during play', ['ANNA', 'CAT', 'DEV', 'EVE'].every(n => byName(n).f === 5 + (n === 'ANNA' || n === 'CAT' ? 1 : 0)), hs.map(p => p.nm + ':' + p.f));      // ANNA, BEN and CAT also voted
  await host.screenshot({ path: __dirname + '/../shots/m-play6.png' });
  await pads[1].locator('#bCover').dispatchEvent('pointerup'); await pads[5].locator('#bCover').dispatchEvent('pointerup');
  // each phone gets its own row back from the screen (score, lives, slot)
  const rows = []; for (const p of pads) rows.push(await p.evaluate(() => document.getElementById('pName').textContent));
  check('every phone hears back from the screen', rows.every((r, i) => r === (hs.find(q => q.nm === NET[i].nm).slot + 1) + ' ' + NET[i].nm), rows);
  // how hard the relay is worked: a direct phone only sends a heartbeat, a relay phone sends its aim
  const rate = async p => { const a = await p.evaluate(() => window.__mqttSent || 0); await p.waitForTimeout(2000); return ((await p.evaluate(() => window.__mqttSent || 0)) - a) / 2; };
  const drag = async p => { const bx = await p.locator('#aim').boundingBox(); await p.mouse.move(bx.x + 40, bx.y + 40); await p.mouse.down(); for (let i = 0; i < 40; i++) { await p.mouse.move(bx.x + 40 + i * 3, bx.y + 40 + (i % 7) * 4); await p.waitForTimeout(25); } await p.mouse.up(); };
  await pads[0].bringToFront(); const [ , r0] = await Promise.all([drag(pads[0]), rate(pads[0])]);
  await pads[1].bringToFront(); const [ , r1] = await Promise.all([drag(pads[1]), rate(pads[1])]);
  check('relay traffic: heartbeat only on a direct phone, live aim on a relay phone', r0 <= 4 && r1 >= 12 && r1 <= 32, { 'direct phone msgs/s (3 relays)': r0, 'relay phone msgs/s (3 relays)': r1 });
  await host.bringToFront(); await host.waitForTimeout(500);
  // ANNA walks out of Wi-Fi range mid-game: the direct link dies and cannot be reopened
  await pads[0].evaluate(() => { window.__noP2P = true; for (const p of window.__peers || []) for (const c of [...p.conns.values()]) c.close(); });
  await host.waitForTimeout(3200); hs = await H();
  check('direct link lost mid-game: carries on over the relay', byName('ANNA') && byName('ANNA').relay && !byName('ANNA').gone, byName('ANNA'));
  await pads[0].locator('#bFire').dispatchEvent('pointerdown'); await pads[0].locator('#bFire').dispatchEvent('pointerup'); await host.waitForTimeout(800); hs = await H();
  check('and its shots still count', byName('ANNA').f === 7, byName('ANNA'));
  // a seventh phone
  const p7 = await join({ nm: 'GUS', noP2P: true }, 6); await p7.waitForTimeout(3000);
  const m7 = await p7.evaluate(() => document.getElementById('aimMsg').textContent); hs = await H();
  check('a seventh phone is told the game is full', /full/i.test(m7) && hs.length === 6, m7);
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  console.log(bad.length ? 'FAILED: ' + bad.join('; ') : 'ALL PASSED');
  await b.close();
})();
