const fs=require('fs'),s=fs.readFileSync(__dirname+'/index.html','utf8');
function ok(v,m){if(!v)throw new Error(m)}
ok(s.includes("demo:{players:2,cards:5,openingCard:false}"),'Demo debe ser un 1 contra 1 con dos manos');
ok(s.includes("function isHumanTurn(){return gameMode==='demo'?true:"),'Ambos puestos deben ser manejados por el usuario en demo');
ok(s.includes("function activeHumanSeat(){return gameMode==='demo'?turn:"),'El motor debe seleccionar la mano del puesto activo');
ok(s.includes("function shouldScheduleBot(){return gameMode==='demo'?false:"),'En demo no se deben programar bots');
ok(s.includes("selectGameMode('demo')"),'Debe existir el selector del demo');
ok(s.includes("gameMode==='demo'?hands[1].map(c=>face(c)).join('')"),'La segunda mano debe mostrarse visible');
ok(s.includes("(gameMode==='double'||gameMode==='demo')?hands[0].map(face).join('')"),'La primera mano debe permanecer visible');
console.log('PASS: demo 1 vs 1 permite controlar las dos manos sin bots.');
