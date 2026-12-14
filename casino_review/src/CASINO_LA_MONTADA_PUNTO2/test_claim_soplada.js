const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const a=html.indexOf('function claimSoplada(){'),b=html.indexOf('\nfunction msg(',a),fn=html.slice(a,b);
const c1={id:'5♥',rank:'5',suit:'♥',v:5},c2={id:'5♣',rank:'5',suit:'♣',v:5};
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,turn:0,finished:false,missedCapture:{player:1,rank:'5',ids:['5♥','5♣']},table:[c1,c2],selectedTable:['5♥','5♣'],captured:[[],[]],lastCapturer:null,
 log:s=>ctx.logs.push(s),logs:[],msg:s=>ctx.message=s,render:()=>{ctx.rendered=true}};
ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.claimSoplada();
if(ctx.captured[0].length!==2||ctx.table.length!==0||ctx.missedCapture!==null)throw Error('Human claim failed');
if(!ctx.logs[0].includes('SOPLADA'))throw Error('Missing history notice');
console.log('PASS: human can claim opponent-missed equal pair using the BURla button.');
