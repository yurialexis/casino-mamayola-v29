const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function collectFormation\(\)\{[\s\S]*?\n\}/)[0];
const reserve={id:'K♠',rank:'K',suit:'♠',v:13};
const buildCards=[{id:'8♥',rank:'8',suit:'♥',v:8},{id:'5♦',rank:'5',suit:'♦',v:5}];
const nine={id:'9♣',rank:'9',suit:'♣',v:9},four={id:'4♠',rank:'4',suit:'♠',v:4};
const build={id:'B13',kind:'build',v:13,cards:buildCards,groups:[buildCards],owner:2,pendingOwner:2,reserveId:reserve.id};
const ctx={gameMode:'double',humanSeat:0,turn:2,selectedBuild:null,isHumanTurn:()=>true,activeHumanSeat:()=>2,
 table:[build,nine,four],hands:[[],[],[reserve]],captured:[[],[],[]],lastCapturer:null,
 pendingMandatoryBuild:seat=>ctx.table.find(x=>x.kind==='build'&&x.owner===seat&&x.pendingOwner===seat)||null,
 findAllCaptureGroups:(items,target)=>{const groups=[];for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)if(items[i].v+items[j].v===target)groups.push([items[i],items[j]]);return groups.length?[groups[0]]:null},
 handCard:(seat,id)=>{const i=ctx.hands[seat].findIndex(c=>c.id===id);return i<0?null:ctx.hands[seat].splice(i,1)[0]},
 saveUndo:()=>{},log:()=>{},msg:m=>{ctx.message=m},cardText:c=>c.rank+c.suit,
 groupEquation:(g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t,
 showPlayReveal:(label,cards,lines)=>{ctx.reveal={label,cards,lines}},clearAfterMove:()=>{ctx.cleared=true}};
vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.collectFormation();
if(ctx.message)throw Error(ctx.message);
const got=ctx.captured[2].map(c=>c.id).sort();
const expected=['4♠','5♦','8♥','9♣','K♠'].sort();
if(JSON.stringify(got)!==JSON.stringify(expected))throw Error('Expected reserve + mounted cards + loose 9+4; got '+got.join(','));
if(ctx.table.length!==0)throw Error('Expected mounted formation and loose 9+4 removed from table');
if(!ctx.cleared)throw Error('Turn should advance normally');
console.log('PASS: forced collect captures mounted 13 plus loose 9+4 in double-management active seat');
