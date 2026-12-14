// Comprobaciones estáticas del tutor DEMO V2.
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const checks = [
  ['análisis global de mano', html.includes('function demoFindPlays(hand)')],
  ['captura por suma', html.includes("'CAPTURA POR SUMA'")],
  ['formación con respaldo', html.includes('Respaldo que conservas:')],
  ['QUEDA', html.includes("type:'QUEDA'")],
  ['BURLA', html.includes('BURLA disponible:')],
  ['filtrado por carta elegida', html.includes('plays.filter(x=>x.hand.id===chosen.id)')],
  ['colores diferenciados por combinación', html.includes('demo-play-0') && html.includes('demo-play-1') && html.includes('tableColors.forEach')]
];
for (const [name, ok] of checks) console.log((ok ? 'OK ' : 'FALTA ') + name);
if (checks.some(([, ok]) => !ok)) process.exit(1);
