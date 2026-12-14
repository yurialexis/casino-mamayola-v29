const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function capture\(\)\{[\s\S]*?\n\}/)[0];
const q={id:'Q♣',rank:'Q',suit:'♣',v:12},buildCards=[{id:'8♥',rank:'8',suit:'♥',v:8},{id:'4♦',rank:'4',suit:'♦',v:4}],loose={id:'Q♥',rank:'Q',suit:'♥',v:12};
const build={id:'B1',kind:'build',v:12,cards:buildCards,groups:[buildCards],owner:1,pendingOwner:1,reserveId:'Q♦',locked:false};
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,turn:0,finished:false,selectedHand:q.id,selectedBuild:build.id,selectedTable:[loose.id],hands:[[q],[]],table:[build,loose],captured:[[],[]],lastCapturer:null,
 canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),isReservedCard:()=>false,handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 partitionIntoGroups:(items,target)=>items.reduce((n,c)=>n+c.v,0)===target?[items]:null,log:()=>{},clearAfterMove:()=>{ctx.done=true},msg:m=>{ctx.message=m}};
ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);const helper=html.match(/function findAllCaptureGroups\([\s\S]*?\n\}/)[0];vm.runInContext(helper,ctx);vm.runInContext(fn,ctx);ctx.capture();
if(ctx.message)throw Error(ctx.message);
for(const id of ['Q♣','8♥','4♦','Q♥'])if(!ctx.captured[0].some(c=>c.id===id))throw Error('Missing captured card '+id);
if(ctx.captured[0].length!==4)throw Error('Selected loose Q must not be captured twice');
if(ctx.table.length!==0)throw Error('Build and selected matching loose Q should both be removed');
console.log('PASS: captures a 12-build and selected loose Q together without duplicate cards');
