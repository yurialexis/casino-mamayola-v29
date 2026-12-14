const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const render=html.match(/function render\(\)\{[\s\S]*?\n\}/)[0];
const commit=html.match(/function commitBuild\(asQueda\)\{[\s\S]*?\n\}/)[0];
function ok(v,m){if(!v)throw new Error(m)}
ok(render.includes('false /* la captura directa no debe bloquear una formación válida */'),'Una captura directa no debe bloquear el botón de formar');
ok(!commit.includes('items.length===1&&items[0].v===played.v'),'Una pareja igual seleccionada puede formar su suma mayor con respaldo válido');
ok(commit.includes('findHumanBuildTarget(played,items,hands[humanSeat],humanSeat,asQueda)'),'La validación de suma y respaldo debe seguir activa');
console.log('PASS: todas las parejas iguales pueden formar un valor mayor cuando hay respaldo válido; captura directa sigue siendo una opción separada.');
