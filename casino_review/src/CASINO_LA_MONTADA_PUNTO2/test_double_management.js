const fs=require('fs'),vm=require('vm'),s=fs.readFileSync(__dirname+'/index.html','utf8');
function ok(v,m){if(!v)throw new Error(m)}
ok(s.includes("double:{players:4,cards:4,openingCard:false}"),'Doble Manejo debe ser modalidad independiente de cuatro puestos');
ok(s.includes("function isHumanTurn(){return gameMode==='demo'?true:gameMode==='double'?(turn===0||turn===2):turn===0}"),'Los puestos 1 y 3 deben ser turnos humanos solo en Doble Manejo');
ok(s.includes("function activeHumanSeat(){return gameMode==='demo'?turn:gameMode==='double'&&turn===2?2:0}"),'El puesto 3 debe resolverse como segunda mano humana');
ok(s.includes("function shouldScheduleBot(){return gameMode==='demo'?false:gameMode==='double'?!isHumanTurn():turn!==0}"),'Los puestos 2 y 4 deben ser bots rivales');
ok(s.includes('hands[humanSeat].map(face)'),'El panel inferior debe mostrar la mano activa');
ok(s.includes("onclick=\"selectGameMode('double')\">Doble manejo</button>"),'Debe existir un selector separado para Doble Manejo');
ok(s.includes("@media (orientation:landscape) and (max-height:650px)"),'Debe existir diseño panorámico');
const a=s.indexOf('function clearAfterMove(){'),b=s.indexOf('\nfunction revealCardHTML',a),fn=s.slice(a,b);
const ctx={gameMode:'double',hands:[[{id:'a'}],[{id:'b'}],[],[{id:'d'}]],starter:0,turn:2,humanSeat:2,nextPlayerIndex:p=>(p+1)%4,render:()=>{},shouldScheduleBot:()=>true,scheduleBot:()=>{ctx.scheduled=true},selectedHand:'x',selectedTable:['x'],selectedBuild:'B'};
vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.clearAfterMove();
ok(ctx.turn===3,'Después del turno humano 3 debe jugar el bot del puesto 4');
ok(ctx.scheduled===true,'Debe programarse el bot rival siguiente');
console.log('PASS: Doble Manejo independiente, puestos humanos 1 y 3, mismo panel y bots 2 y 4.');
