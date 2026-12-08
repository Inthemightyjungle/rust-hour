// Fast-forward a whole mission with scripted shooters: checks the flow from briefing to debrief and prints the timing.
// Usage: node test/run.js [players=3] [accuracy=.8] [period=.6] [holdDiscipline=1]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const nPl = +(process.argv[2] || 3), acc = +(process.argv[3] || .8), period = +(process.argv[4] || .6), disc = +(process.argv[5] || 1);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 549 } });
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-peer.js', 'utf8'));
  if (process.env.ROUTE) await ctx.addInitScript('window.__route = ' + JSON.stringify(process.env.ROUTE) + ';');
  if (process.env.START) await ctx.addInitScript('window.__startAt = ' + (+process.env.START) + '; window.__dbg = 1;');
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
    if (window.__startAt) { startStage(window.__startAt); } else startPressed();
    let sim = 0, lastPhase = '', lastArea = '';
    const dt = 1 / 30;
    for (let step = 0; step < 30 * 60 * 16; step++) {
      sim += dt;
      // the new beats: vote, sneak, torch, drive
      if (G.phase === 'vote' && G.vote && !G.vote.done) for (const pl of pls) if (!G.vote.votes[pl.pid] && Math.random() < .05) { const r = Modes.voteRect(window.__route ? (window.__route === 'sea' ? 1 : 0) : pls.indexOf(pl) % 2 ? 1 : 0); fire(pl, (r.x + r.w / 2) / VW, (r.y + r.h / 2) / VH, 0); }
      // training: shoot the targets and the hostile dummy, raise shields, hide from the light
      if (G.phase === 'train' && G.tr) {
        const S = Modes.TRAIN[G.tr.i];
        if (S && G.tr.okT && !stat['train' + G.tr.i]) { stat['train' + G.tr.i] = G.tr.msg + ' @' + G.tr.t.toFixed(1); }
        for (const pl of pls) {
          pl.seen = performance.now();
          if (S && S.k === 'shield') { pl.cover = true; continue; }
          if (S && S.k === 'hide') { const sn = G.sn; pl.cover = !!(sn && (sn.seen || sn.soon || sn.inLight) && disc); continue; }
          pl.cover = false; pl.next -= dt; if (pl.next > 0) continue; pl.next = .5;
          const e = G.enemies.find(e => (e.kind === 'tt' || e.kind === 'tg') && e.state === 'up');
          if (e) { const P = ePose(e), q = e.K.paper ? [P.x, 130, P.z] : chest(e), [sx, sy] = Cam.project(q[0], q[1], q[2]); fire(pl, sx / VW, sy / VH, 0); }
        }
      }
      // the canopy: aim at the next ring (or the smoke) so the team steers there
      const chute = G.cut && G.cut.play === 'chute' && G.phase === 'play';
      if (chute) {
        const cu = G.cut, g = cu.gates.find(q => !q.st), q = g ? Cam.project(g.x, g.y, g.z) : Cam.project(cu.lz.x, -7996, cu.lz.z), tx = q[2] > 0 ? q[0] / VW : .5;
        for (const pl of pls) { pl.seen = performance.now(); pl.tx = pl.x = clamp(.5 + (tx - .5) * (disc ? 1.6 : -1), 0, 1); }
        stat.rings = cu.rings + '/' + cu.gates.length; stat.lz = G.obj.lz; stat.lzd = Math.round(Math.abs(G.cam.x - cu.lz.x));
      }
      if (G.cut && G.cut.play === 'drift') stat.drift = (stat.drift || 0) + dt;
      const ch = G.ch;
      for (const pl of (G.phase === 'train' || chute ? [] : pls)) {
        pl.seen = performance.now();
        let want = pl.warn > 0 && Math.random() < .9 && !(G.ch && G.ch.rockets.length);
        if (G.sn && !G.sn.alarm && G.phase === 'play') want = disc ? (G.sn.seen || G.sn.eyes.some(e => Modes.eyeCovers(e, G.cam.x, G.cam.z, e.a + e.av * .3))) : Math.random() < .3;
        if (want && !pl.cover) pl.ammo = 9; pl.cover = want;
        if (G.tor && G.phase === 'play') { const pts = G.tor.pts.filter(q => !q.cut), q = pts[pls.indexOf(pl) % Math.max(1, pts.length)]; pl.th = !!q; if (q) { const s = Cam.project(q.x, q.y, q.z); pl.tx = pl.x = s[0] / VW; pl.ty = pl.y = s[1] / VH; } continue; } else pl.th = false;
        if (ch && pl === G.driver) { const sx = disc ? Modes.safeX() : 0, w = clamp(ch.curv * .42 - (ch.x - sx) / 420 - ch.vx / 1600, -1, 1); pl.tx = pl.x = clamp(.5 + w / 2.6 + (Math.random() - .5) * .02, 0, 1); if (!G.bt) continue; }
        pl.next -= dt;
        if (pl.next > 0 || pl.cover || pl.downT > 0 || G.phase !== 'play') continue;
        if (disc && G.hold && !G.hold.alert) continue;
        const w = pl.weapon && pl.wLeft > 0 ? pl.weapon : 0; pl.weapon = w;
        pl.next = w === 1 ? .1 : w === 2 ? .5 : (G.bt ? .22 : period) * (.7 + Math.random() * .6);
        if (!w && pl.ammo <= 0) { pl.ammo = 9; pl.next += .5; continue; }
        let q = null, what = '';
        if (ch) { const rk = ch.rockets.find(r => r.t > 0 && !r.dead); if (rk) { q = Modes.rocketPos(rk); what = 'rocket'; } }
        const nd = !q && G.nades.find(n => n.t > .2); if (nd) { q = [nd.x, nd.y, nd.z]; what = 'nade'; }
        if (!q) { const pk = G.picks.find(k => k.vy === 0); if (pk) { q = [pk.x, pk.y, pk.z]; what = 'pick'; } }
        if (!q) { const c = G.enemies.find(e => { if (!e.cam || !e.on) return false; const q = Cam.project(e.x, e.y, e.z); return q[2] > 0 && q[1] > 20 && q[1] < VH - 20 && q[0] > 20 && q[0] < VW - 20; }); if (c && (!G.camWait || true)) { q = [c.x, c.y, c.z]; what = 'cam'; } }
        if (!q) {
          const es = G.enemies.filter(e => !e.cam && !e.K.civ && e.state !== 'down' && e.state !== 'dead' && (e.drone || e.vis > .6));
          const e = es[(Math.random() * es.length) | 0];
          if (e) { q = e.drone ? dronePos(e) : chest(e); what = 'enemy'; }
          else if (G.boss && (G.boss.state === 'run' || G.boss.vis > .6) && G.boss.state !== 'die' && G.boss.state !== 'sniped') { const P = bossPose(G.boss); q = [P.x, P.y + 120 * P.sc, P.z]; what = 'boss'; }
          else if (ch && ch.boss && ch.boss.state !== 'dead' && ch.boss.state !== 'arrive') { const P = Modes.bossP(); q = [P.x, P.y + 140, P.z]; what = 'boss'; }
          else if (ch) { const c = ch.cars.find(c => !c.boss && (c.state === 'pace' || c.state === 'come') && c.s - ch.s > 300); if (c) { const [x, z] = Modes.carPos(c); q = [x, 110, z]; what = 'car'; } }
        }
        if (!q) { if (window.__dbg && sim > 40 && (stat.dbg3 = (stat.dbg3 || 0) + 1) < 4) out.push('NOQ t' + sim.toFixed(1)); continue; }
        let [sx, sy, zc] = Cam.project(q[0], q[1], q[2]); if (zc < 0) { if (window.__dbg && sim > 40 && (stat.dbg4 = (stat.dbg4 || 0) + 1) < 4) out.push('BEHIND t' + sim.toFixed(1) + ' ' + what + ' ' + JSON.stringify(q.map(Math.round)) + ' cam ' + Math.round(G.cam.z) + ' picks ' + JSON.stringify(G.picks.map(k => [Math.round(k.t), k.life, Math.round(k.z)]))); continue; }
        if (Math.random() > acc) { sx += (Math.random() - .5) * 400; sy -= 150 + Math.random() * 200; }
        if (w) pl.wLeft--; else pl.ammo--;
        stat.shots++; if (what === 'boss') stat.bossShots++;
        const camsOn = G.enemies.filter(e => e.cam && e.on).length, nn = G.nades.length;
        const h0 = pl.hits, sh = shootScreen(sx, sy, 3); fire(pl, sx / VW, sy / VH, w);
        if (window.__dbg && sim > 40 && (stat.dbg2 = (stat.dbg2 || 0) + 1) < 10) out.push('SHOT t' + sim.toFixed(1) + ' ' + what + ' scr ' + Math.round(sx) + ',' + Math.round(sy) + ' zc ' + Math.round(zc) + ' -> ' + Object.keys(sh) + (sh.prop ? ':' + (sh.prop.t || sh.prop) : '') + ' hits ' + h0 + '>' + pl.hits);
        const key = what + (pl.hits > h0 ? '+' : '-'); stat[key] = (stat[key] || 0) + 1;
        if (pl.hits === h0 && G.phase === 'play' && window.__dbg && sim > 50 && (stat.dbgN = (stat.dbgN || 0) + 1) < 8) out.push('MISS t' + sim.toFixed(1) + ' scr ' + Math.round(sx) + ',' + Math.round(sy) + ' ' + what + ' w' + w + ' down' + pl.downT + ' cover' + pl.cover + ' shot=' + Modes.shot(pl, sx, sy) + ' sh=' + Object.keys(sh) + (sh.e ? ' e.state=' + sh.e.state + ' hp' + sh.e.hp + ' kind ' + sh.e.kind + ' at ' + Math.round(sh.e.fr.x) + ',' + Math.round(sh.e.fr.z - G.cam.z) + ' go ' + JSON.stringify(sh.e.go) + ' esc ' + JSON.stringify({ w: G.esc.wave, pend: G.esc.pend.length, run: !!G.esc.run }) : '') + ' ph ' + G.phase + ' paused ' + G.paused);
        if (pl.hits === h0 && G.phase === 'play') { const k2 = 'L' + G.stage + G.area + what + '>' + (sh.prop ? 'prop:' + (sh.prop.t || sh.prop) : sh.friend ? 'friend' : sh.e ? 'enemy' : sh.boss ? 'boss' : 'none'); stat[k2] = (stat[k2] || 0) + 1; }
        if (G.enemies.filter(e => e.cam && e.on).length < camsOn) stat.cams++;
        if (G.nades.length < nn) stat.nades++;
      }
      if (window.__dbg && step % 600 === 0 && G.esc) out.push('ESC t' + sim.toFixed(0) + ' ' + JSON.stringify({ w: G.esc.wave, pend: G.esc.pend.length, run: !!G.esc.run, gap: +G.esc.gap.toFixed(2), cz: Math.round(G.cam.z) }) + ' | ' + G.enemies.map(e => (e.kind || '?') + ':' + e.state + (e.fr ? '@' + Math.round(e.fr.x) + ',' + Math.round(e.fr.z - G.cam.z) : '')).join(' ') + ' | vis ' + G.enemies.map(e => e.vis.toFixed(2) + (e.K.civ ? 'C' : '') + (e.cam ? 'K' : '')).join(',') + ' bt ' + !!G.bt + ' ts ' + G.ts.toFixed(2) + ' | pls ' + pls.map(p => p.cover + '/' + p.downT.toFixed(1) + '/' + p.ammo + '/' + p.next.toFixed(1)).join(' '));
      if (G.ch) stat.road = [G.ch.obsN, G.ch.dodged, G.ch.smashed];
      const wasBoss = G.boss && G.boss.state;
      update(dt); Cam.set(G.cam);      // the page draws (and so places the camera) every frame; this loop has to do it itself
      if (G.boss && G.boss.state === 'sniped' && wasBoss !== 'sniped') stat.sniped++;
      const ar = G.stage + '.' + G.area;
      if (G.phase !== lastPhase || (G.phase === 'play' && ar !== lastArea)) {
        out.push(sim.toFixed(1).padStart(6) + 's  ' + (lastPhase || '-').padEnd(7) + ' -> ' + G.phase.padEnd(7) + ' L' + G.stage + ' A' + G.area + '  mission ' + fmtT(G.mission) + '  team ' + teamScore() + (G.phase === 'areaclr' && G.obj ? '  obj ' + JSON.stringify(objLines().map(l => l[1])) : ''));
        lastPhase = G.phase; lastArea = ar;
        if (G.phase === 'debrief') break;
      }
      if (['lvlclr'].includes(G.phase) && G.phaseT > 2) startPressed();
      if (G.phase === 'brief' && G.phaseT > 4) startPressed();
      if (G.phase === 'areaclr' && G.sn) stat.sneak = (stat.sneak || '') + (G.sn.alarm ? 'D' : 'U');
      if (G.phase === 'play' && G.st.areas[G.area].mode === 'breach' && G.bt) stat.bt = (stat.bt || 0) + 1;
    }
    const R = G.results || {};
    out.push('RESULT ' + JSON.stringify({ road: G.ch ? [G.ch.obsN, G.ch.dodged, G.ch.smashed] : (stat.road || null), route: G.route, rescued: G.rescued, detects: G.detects, rockets: G.obj && G.obj.rk, score: R.score, pct: R.pct && +R.pct.toFixed(1), grade: R.grade, acc: R.acc && +R.acc.toFixed(2), hvt: R.hvt, hostHits: R.hostHits, rank: R.rank, best: R.best, players: pls.map(p => [p.score, p.kills, p.shots ? Math.round(p.hits / p.shots * 100) : 0]) }));
    out.push('STATS ' + JSON.stringify(stat));

    return out;
  }, [nPl, acc, period, disc]);
  console.log(log.join('\n'));
  await host.waitForTimeout(1500);
  await host.screenshot({ path: __dirname + '/../shots/debrief.png' });
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
