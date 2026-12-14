const fs=require('fs');
const s=fs.readFileSync(__dirname+'/index.html','utf8');
function ok(v,m){if(!v)throw new Error(m)}
ok(s.includes("teams:{players:4,cards:4,openingCard:false}"),'2 contra 2 debe conservar cuatro puestos y reparto de cuatro cartas');
ok(s.includes("onclick=\"selectGameMode('teams')\">2 contra 2</button>"),'Debe existir el selector independiente 2 contra 2');
ok(s.includes("function isHumanTurn(){return gameMode==='demo'?true:gameMode==='double'?(turn===0||turn===2):turn===0}"),'En 2 contra 2 el usuario solo juega el puesto 1; el compañero bot juega el puesto 3');
ok(s.includes("function shouldScheduleBot(){return gameMode==='demo'?false:gameMode==='double'?!isHumanTurn():turn!==0}"),'En 2 contra 2 se programan bots para los puestos 2, 3 y 4');
ok(s.includes("function isTeamMode(){return gameMode==='teams'||gameMode==='double'}"),'Ambos modos conservan la lógica de equipos y puntuación compartida');
ok(s.includes("gameMode==='teams'?(p===0?'Tú':p===2?'Tu compañero':`Contrincante ${p}`)"),'El puesto 3 se identifica como compañero en 2 contra 2');
ok(s.includes("gameMode==='double'?(p===0||p===2):p===0"),'El modo de bots no omite el turno del compañero bot');
console.log('PASS: 2 contra 2 restaurado con compañero bot cooperativo y rivales bots; separado de Doble Manejo.');
