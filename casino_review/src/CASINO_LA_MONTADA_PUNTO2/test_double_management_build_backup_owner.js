const fs=require('fs'),vm=require('vm'),s=fs.readFileSync(__dirname+'/index.html','utf8');
const start=s.indexOf('function collectFormation()');
const end=s.indexOf('\nfunction resolveMandatoryBuild',start);
if(start<0||end<0)throw new Error('collectFormation not found');
const fn=s.slice(start,end);
const build0={id:'B0',kind:'build',v:8,owner:0,pendingOwner:0,reserveId:'r8',cards:[{id:'c8'}],groups:[]};
const build2={id:'B2',kind:'build',v:12,owner:2,pendingOwner:2,reserveId:'r12',cards:[{id:'c12'}],groups:[]};
const calls=[];
const ctx={gameMode:'double',turn:2,humanSeat:2,finished:false,selectedHand:null,selectedTable:[],selectedBuild:null,
 isHumanTurn:()=>true,activeHumanSeat:()=>2,pendingMandatoryBuild:p=>{calls.push(p);return [build0,build2].find(b=>b.owner===p&&b.pendingOwner===p)||null},
 hands:[[{id:'r8',rank:'8',suit:'♣'}],[],[{id:'r12',rank:'Q',suit:'♦'}],[]],captured:[[],[],[],[]],table:[build0,build2],lastCapturer:null,
 saveUndo:()=>{},handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 log:()=>{},msg:m=>{ctx.message=m},showPlayReveal:()=>{},groupEquation:()=>'',cardText:c=>c.rank+c.suit,clearAfterMove:()=>{ctx.cleared=true}};
vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.collectFormation();
if(calls[0]!==2)throw new Error('Doble Manejo must query the active seat (2), not seat 0');
if(ctx.table.some(b=>b.id==='B2'))throw new Error('Must collect the active seat 2 formation');
if(!ctx.table.some(b=>b.id==='B0'))throw new Error('Must not collect seat 0 formation');
if(ctx.captured[2].length!==2||ctx.captured[0].length!==0)throw new Error('Backup and cards must be credited to active seat 2');
if(ctx.hands[2].length!==0||ctx.hands[0].length!==1)throw new Error('Must consume only active seat 2 backup');
console.log('PASS: Doble Manejo collects the active seat build and its own reserve (12), without touching seat 1 build (8).');
