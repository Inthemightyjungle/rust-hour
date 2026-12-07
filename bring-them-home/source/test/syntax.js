// every inline script in both builds must at least parse
const fs = require('fs'); let bad = 0;
for (const f of ['dist/index.html', 'standalone/index.html']) {
  const h = fs.readFileSync(__dirname + '/../' + f, 'utf8'), m = h.match(/<script>([\s\S]*?)<\/script>/g) || [];
  for (const b of m) { try { new Function(b.replace(/^<script>/, '').replace(/<\/script>$/, '')); } catch (e) { bad++; console.log('SYNTAX ERROR in', f, e.message); } }
}
console.log(bad ? 'FAILED' : 'syntax ok');
