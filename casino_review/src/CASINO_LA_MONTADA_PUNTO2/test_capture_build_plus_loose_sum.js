const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function capture\(\)\{[\s\S]*?\n\}/)[0];
const played={id:'K♣',rank:'K',suit:'♣',v:13};
const buildCards=[{id:'8♥',rank:'8',suit:'♥',v:8},{id:'5♦',rank:'5',suit:'♦',v:5}];
const ten={id:'10♠',rank:'10',suit:'♠',v:10},three={id:'3♥',rank:'3',suit:'♥',v:3};
const build={id:'B13',kind:'build',v:13,cards:buildCards,groups:[buildCards],owner:1,pendingOwner:1,reserveId:'K♦',locked:false};
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>true,turn:0,finished:false,selectedHand:played.id,selectedBuild:build.id,selectedTable:[ten.id,three.id],hands:[[played],[]],table:[build,ten,three],captured:[[],[]],lastCapturer:null,
 canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),isReservedCard:()=>false,
 handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 partitionIntoGroups:(items,target)=>{const sum=items.reduce((n,c)=>n+c.v,0);return sum===target?[items]:null},
 findAllCaptureGroups:(items,target)=>{const groups=[];for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)if(items[i].v+items[j].v===target)groups.push([items[i],items[j]]);for(const c of items)if(c.v===target)groups.push([c]);return groups.length?[groups.sort((a,b)=>b.length-a.length)[0]]:null},
 log:()=>{},clearAfterMove:()=>{ctx.done=true},msg:m=>{ctx.message=m},saveUndo:()=>{},cardText:c=>c.rank+c.suit,groupEquation:(g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t,showPlayReveal:()=>{}};
vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.capture();
if(ctx.message)throw Error(ctx.message);
for(const id of ['K♣','8♥','5♦','10♠','3♥'])if(!ctx.captured[0].some(c=>c.id===id))throw Error('Missing captured card '+id);
if(ctx.captured[0].length!==5)throw Error('Expected K + mounted 8+5 + loose 10+3 exactly once');
if(ctx.table.length!==0)throw Error('Montada and loose 10+3 must all leave the table');
console.log('PASS: captures mounted 13 plus loose 10+3 in the same play');
