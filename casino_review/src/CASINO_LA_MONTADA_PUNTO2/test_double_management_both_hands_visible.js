const fs=require('fs'),s=fs.readFileSync(__dirname+'/index.html','utf8');
function ok(v,m){if(!v)throw new Error(m)}
ok(s.includes('id="doubleOtherHand"'),'Debe existir una zona fija superior para la mano del puesto 3');
ok(s.includes("const showBoth=gameMode==='double'"),'El panel superior solo se muestra en Doble Manejo');
ok(s.includes("turn===2?'▶ TURNO ACTIVO · PUESTO 3':'PUESTO 3 · SEGUNDA MANO'"),'La zona superior debe permanecer asignada al puesto 3');
ok(s.includes("hands[2].map(c=>face(c).replace('onclick=\"pickHand', 'onclick=\"pickOtherHand')).join('')"),'Las cartas superiores deben ser seleccionables en el turno del puesto 3');
ok(s.includes("document.getElementById('hand').innerHTML=(gameMode==='double'||gameMode==='demo')?hands[0].map(face).join(''):hands[humanSeat].map(face).join('')"),'La zona inferior debe permanecer asignada al puesto 1');
ok(s.includes("function pickOtherHand(id){if(gameMode!=='double'||turn!==2||finished){if(gameMode==='double'&&isHumanTurn())msg("),'La mano superior solo se puede manipular cuando juega el puesto 3');
ok(s.includes('.double-other-cards .card{cursor:pointer}'),'La mano superior debe permitir selección en su turno y usar el tamaño común');
console.log('PASS: Doble Manejo mantiene puesto 3 fijo arriba y puesto 1 fijo abajo; ambas manos visibles y seleccionables por turno.');
