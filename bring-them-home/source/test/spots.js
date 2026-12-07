// Every hiding place must be on screen from its camera, and a shot at its chest and head must reach it.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 800, height: 343 } });
  await ctx.addInitScript(fs.readFileSync(__dirname + '/mock-peer.js', 'utf8'));
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('http://localhost:8770/standalone/index.html'); await p.waitForTimeout(1200);
  console.log(await p.evaluate(() => { const o = []; STAGES.forEach((st, si) => st.areas.forEach((A, ai) => { setCam(A.cx, A.cz); A.spots.forEach((s, k) => { const e = { spot: s, vis: 1 }; const [x, y, z] = Cam.project(...chest(e)); const tag = si + '.' + ai + ' spot' + k + ' ' + s.prop.t + ':' + s.side + ' -> ' + (x / VW).toFixed(2) + ',' + (y / VH).toFixed(2) + ' depth ' + z.toFixed(0); if (x < 60 || x > VW - 60 || y < 120 || y > VH - 120) o.push('BAD ' + tag); }); })); return o.join('\n') || 'all spots on screen'; }));
  console.log(await p.evaluate(() => {
    const o = [];
    for (let si = 1; si < STAGES.length; si++) { startStage(si); STAGES[si].areas.forEach((A, ai) => {
      G.area = ai; setCam(A.cx, A.cz); G.friends = []; G.lead = null; G.boss = null; G.bus = null;
      A.spots.forEach((s, k) => {
        const e = { spot: s, vis: 1, state: 'up', K: KIND.g, kind: 'g', hp: 1, flash: 0 }; G.enemies = [e];
        const res = []; for (const [nm, q] of [['chest', chest(e)], ['head', headOf(e)]]) { const [sx, sy] = Cam.project(...q), r = shootScreen(sx, sy, 0); res.push(r.e === e ? nm + ':ok' : nm + ':BLOCKED by ' + (r.prop ? (r.prop.t || r.prop) : Object.keys(r).join('/'))); }
        if (res.some(r => r.includes('BLOCKED'))) o.push(si + '.' + ai + ' spot' + k + ' ' + s.prop.t + ':' + s.side + (s.o !== undefined ? ':' + s.o : '') + '  ' + res.join('  '));
      });
      if (A.boss) A.boss.covers.forEach((ci, k) => { const b = { covers: A.boss.covers.map(i => A.props[i]), sc: 1.06, state: 'idle', vis: 1 }; Object.assign(b, bossSpot(b, k)); G.boss = b; G.enemies = []; const P = bossPose(b); for (const [nm, y] of [['chest', 120], ['head', 163]]) { const [sx, sy] = Cam.project(P.x, P.y + y * P.sc, P.z), r = shootScreen(sx, sy, 0); if (!r.boss) o.push(si + '.' + ai + ' BOSS cover' + k + ' ' + A.props[ci].t + ' ' + nm + ' BLOCKED by ' + (r.prop ? (r.prop.t || r.prop) : Object.keys(r).join('/'))); } G.boss = null; });
    }); }
    return o.join('\n') || 'every spot can be hit';
  }));
  await b.close();
})();
