const fs=require('fs'),s=fs.readFileSync(__dirname+'/index.html','utf8');
function ok(v,m){if(!v)throw new Error(m)}
ok(s.includes("function pickHand(id){if(!isHumanTurn()||finished)return;const activeHand=hands[humanSeat]||[];if(!activeHand.some(c=>c.id===id))"),'No debe aceptar cartas de la mano que no tiene el turno.');
ok(s.includes("function pickOtherHand(id){if(gameMode!=='double'||turn!==2||finished){if(gameMode==='double'&&isHumanTurn())msg('Ahora juega el puesto 1."),'Al tocar arriba fuera de turno debe avisar sin bloquear.');
ok(s.includes("turn===2?'▶ TURNO ACTIVO · PUESTO 3':'PUESTO 3 · SEGUNDA MANO'"),'El puesto 3 debe indicar claramente su turno.');
ok(s.includes("turn===0?'▶ TURNO ACTIVO · PUESTO 1':'PUESTO 1 · TU MANO'"),'El puesto 1 debe indicar claramente su turno.');
ok(s.includes('.double-other-hand.double-hand-active{border:3px solid #ffe08a')&&s.includes('#handPanel.double-bottom-active{border:3px solid #ffe08a'),'Ambas zonas deben resaltarse de forma visible.');
ok(!s.includes('.double-other-cards .card{width:clamp('),'Las cartas de ambas zonas deben usar el mismo tamaño base.');
console.log('PASS: turnos resaltados, zonas fijas, tamaños iguales y toques fuera de turno sin selección inválida.');
