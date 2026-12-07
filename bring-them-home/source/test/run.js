// Fast-forward a whole mission with scripted shooters: checks the flow from briefing to debrief and prints the timing.
// Usage: node test/run.js [players=3] [accuracy=.8] [period=.6] [holdDiscipline=1]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const nPl = +(process.argv[2] || 3), acc = +(process.argv[3] || .8), period = +(process.argv[4] || .6), disc = +(process.argv[5] || 1);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 549 } });
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-peer.js', 'utf8'));
  const errs = [];
  const host = await ctx.newPage();
  host.on('pageerror', e => errs.push(e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  await host.goto('http://localhost:8770/standalone/index.html');
  await host.waitForTimeout(1500);
  const log = await host.evaluate(([nPl, acc, period, disc]) => {
    // the page loop cannot run while this synchronous loop drives the game
    const out = [], pls = [], stat = { shots: 0, enemyKills: 0, cams: 0, nades: 0, bossShots: 0, holdBreaks: 0, friendHits: 0, downs: 0, sniped: 0 };
    G.players = [];
    for (let i = 0; i < nPl; i++) { const p = addPlayer('bot' + i, 'mouse'); p.name = 'BOT' + i; p.next = i * .2; pls.push(p); }
    const fire0 = window.fire, hold0 = window.holdBroken, hit0 = window.hitFriend, dmg0 = window.damage;
    window.holdBroken = function () { stat.holdBreaks++; return hold0.apply(this, arguments); };
    window.hitFriend = function () { stat.friendHits++; return hit0.apply(this, arguments); };
    window.damage = function (pl) { const d = pl.downT; const r = dmg0.apply(this, arguments); if (pl.downT > 0 && d <= 0) stat.downs++; return r; };
    startPressed();
    let sim = 0, lastPhase = '', lastArea = '';
    const dt = 1 / 30;
    for (let step = 0; step < 30 * 60 * 16; step++) {
      sim += dt;
      for (const pl of pls) {
        pl.seen = performance.now();
        const want = pl.warn > 0 && Math.random() < .9; if (want && !pl.cover) pl.ammo = 9; pl.cover = want;
        pl.next -= dt;
        if (pl.next > 0 || pl.cover || pl.downT > 0 || G.phase !== 'play') continue;
        if (disc && G.hold && !G.hold.alert) continue;
        const w = pl.weapon && pl.wLeft > 0 ? pl.weapon : 0; pl.weapon = w;
        pl.next = w === 1 ? .1 : w === 2 ? .5 : period * (.7 + Math.random() * .6);
        if (!w && pl.ammo <= 0) { pl.ammo = 9; pl.next += .5; continue; }
        let q = null, what = '';
        const nd = G.nades.find(n => n.t > .2); if (nd) { q = [nd.x, nd.y, nd.z]; what = 'nade'; }
        if (!q) { const pk = G.picks.find(k => k.vy === 0); if (pk) { q = [pk.x, pk.y, pk.z]; what = 'pick'; } }
        if (!q) { const c = G.enemies.find(e => e.cam && e.on); if (c && (!G.camWait || true)) { q = [c.x, c.y, c.z]; what = 'cam'; } }
        if (!q) {
          const es = G.enemies.filter(e => !e.cam && !e.K.civ && e.state !== 'down' && e.state !== 'dead' && (e.drone || e.vis > .6));
          const e = es[(Math.random() * es.length) | 0];
          if (e) { q = e.drone ? dronePos(e) : chest(e); what = 'enemy'; }
          else if (G.boss && (G.boss.state === 'run' || G.boss.vis > .6) && G.boss.state !== 'die' && G.boss.state !== 'sniped') { const P = bossPose(G.boss); q = [P.x, P.y + 120 * P.sc, P.z]; what = 'boss'; }
        }
        if (!q) continue;
        let [sx, sy, zc] = Cam.project(q[0], q[1], q[2]); if (zc < 0) continue;
        if (Math.random() > acc) { sx += (Math.random() - .5) * 400; sy -= 150 + Math.random() * 200; }
        if (w) pl.wLeft--; else pl.ammo--;
        stat.shots++; if (what === 'boss') stat.bossShots++;
        const camsOn = G.enemies.filter(e => e.cam && e.on).length, nn = G.nades.length;
        const h0 = pl.hits, sh = shootScreen(sx, sy, 3); fire(pl, sx / VW, sy / VH, w);
        const key = what + (pl.hits > h0 ? '+' : '-'); stat[key] = (stat[key] || 0) + 1;
        if (pl.hits === h0 && G.phase === 'play') { const k2 = 'L' + G.stage + G.area + what + '>' + (sh.prop ? 'prop:' + (sh.prop.t || sh.prop) : sh.friend ? 'friend' : sh.e ? 'enemy' : sh.boss ? 'boss' : 'none'); stat[k2] = (stat[k2] || 0) + 1; }
        if (G.enemies.filter(e => e.cam && e.on).length < camsOn) stat.cams++;
        if (G.nades.length < nn) stat.nades++;
      }
      const wasBoss = G.boss && G.boss.state;
      update(dt);
      if (G.boss && G.boss.state === 'sniped' && wasBoss !== 'sniped') stat.sniped++;
      const ar = G.stage + '.' + G.area;
      if (G.phase !== lastPhase || (G.phase === 'play' && ar !== lastArea)) {
        out.push(sim.toFixed(1).padStart(6) + 's  ' + (lastPhase || '-').padEnd(7) + ' -> ' + G.phase.padEnd(7) + ' L' + G.stage + ' A' + G.area + '  mission ' + fmtT(G.mission) + '  team ' + teamScore() + (G.phase === 'areaclr' && G.obj ? '  obj ' + JSON.stringify(objLines().map(l => l[1])) : ''));
        lastPhase = G.phase; lastArea = ar;
        if (G.phase === 'debrief') break;
      }
      if (['brief', 'lvlclr'].includes(G.phase) && G.phaseT > 2) startPressed();
    }
    const R = G.results || {};
    out.push('RESULT ' + JSON.stringify({ score: R.score, pct: R.pct && +R.pct.toFixed(1), grade: R.grade, acc: R.acc && +R.acc.toFixed(2), hvt: R.hvt, hostHits: R.hostHits, rank: R.rank, best: R.best, players: pls.map(p => [p.score, p.kills, p.shots ? Math.round(p.hits / p.shots * 100) : 0]) }));
    out.push('STATS ' + JSON.stringify(stat));

    return out;
  }, [nPl, acc, period, disc]);
  console.log(log.join('\n'));
  await host.waitForTimeout(1500);
  await host.screenshot({ path: __dirname + '/../shots/debrief.png' });
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
