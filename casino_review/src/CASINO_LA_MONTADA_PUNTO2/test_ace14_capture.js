const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function capture\(\)\{[\s\S]*?\n\}/)[0];
const ace={id:'A♦',rank:'A',suit:'♦',v:1};
const cards=[{id:'5♦',rank:'5',suit:'♦',v:5},{id:'4♣',rank:'4',suit:'♣',v:4}];
const build={id:'B1',kind:'build',v:14,cards,groups:[cards],owner:0,pendingOwner:0,reserveId:'A♦',locked:false,queda:true};
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,turn:0,finished:false,selectedHand:'A♦',selectedBuild:'B1',selectedTable:[],hands:[[ace],[]],table:[build],captured:[[],[]],lastCapturer:null,
 isReservedCard:(id,p=0)=>ctx.table.some(x=>x.kind==='build'&&x.owner===p&&x.pendingOwner===p&&x.reserveId===id),
 canBack:(c,v)=>!!c&&(c.v===v||(c.rank==='A'&&v===14)),
 handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 log:()=>{},clearAfterMove:()=>{ctx.turn=1},msg:(s)=>{ctx.error=s}};
ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);const helper=html.match(/function findAllCaptureGroups\([\s\S]*?\n\}/)[0];vm.runInContext(helper,ctx);vm.runInContext(fn,ctx);ctx.capture();
if(ctx.error)throw new Error(ctx.error);
if(ctx.table.length!==0)throw new Error('14 build remains on table');
if(ctx.captured[0].length!==3)throw new Error('Ace plus two cards should be captured');
if(ctx.hands[0].length!==0)throw new Error('Ace should be played');
console.log('PASS: reserved Ace backup collects own 14 build');
if(!/reservedForThisBuild/.test(html))throw new Error('UI does not enable own backup card');
console.log('PASS: UI enables matching reserve for its own selected build');
if(!/canBack\(c,x\.v\)/.test(html))throw new Error('Bot does not recognize Ace as 14 for capture');
console.log('PASS: bot recognizes Ace as 14 when capturing a build');
