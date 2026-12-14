const fs=require('fs'),vm=require('vm'),assert=require('assert');
const s=fs.readFileSync(__dirname+'/index.html','utf8');
const a=s.indexOf('function clearAfterMove(){'),b=s.indexOf('\nfunction revealCardHTML',a),fn=s.slice(a,b);
const ctx={selectedHand:'x',selectedTable:['x'],selectedBuild:'B',hands:[[],[]],starter:1,turn:0,humanSeat:0,gameMode:'demo',render:()=>{ctx.rendered=true},nextDeal:()=>{ctx.dealt=true},nextPlayerIndex:p=>(p+1)%2,shouldScheduleBot:()=>false,scheduleBot:()=>{throw Error('No bot in demo')}};
vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.clearAfterMove();
assert.strictEqual(ctx.dealt,true,'Next deal should start when both demo hands are empty');
assert.strictEqual(ctx.turn,1,'Starter should lead the next deal');
console.log('PASS: demo advances to the next deal after both hands empty.');
