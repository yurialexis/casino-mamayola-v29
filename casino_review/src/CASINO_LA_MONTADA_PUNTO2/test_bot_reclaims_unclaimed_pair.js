const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const a=html.indexOf('function botTurn(){'),b=html.indexOf('\nfunction subsets',a),fn=html.slice(a,b);
const five1={id:'5♥',rank:'5',suit:'♥',v:5},five2={id:'5♣',rank:'5',suit:'♣',v:5},three={id:'3♦',rank:'3',suit:'♦',v:3};
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,turn:1,finished:false,missedCapture:{player:1,rank:'5',ids:['5♥','5♣']},sopladaNotice:'',
 table:[five1,five2],hands:[[],[three]],captured:[[],[]],lastCapturer:0,buildSeq:0,BOT_DELAY_MS:1,
 resolveMandatoryBuild:()=>false,isReservedCard:()=>false,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),
 handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 subsets:a=>{let out=[];for(let m=1;m<(1<<a.length);m++)out.push(a.filter((_,i)=>m>>i&1));return out},
 partitionIntoGroups:(a,t)=>a.reduce((s,c)=>s+c.v,0)===t?[a]:null,findBuildTarget:()=>null,
 log:s=>ctx.logs.push(s),logs:[],msg:s=>ctx.message=s,showPlayReveal:(l,c)=>ctx.revealed={l,c},render:()=>{},
 setTimeout:()=>{},nextDeal:()=>{ctx.nextDealCalled=true},pendingMandatoryBuild:()=>null};
ctx.isPointCard=c=>!!c&&(c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));ctx.containsPointCard=a=>(a||[]).some(ctx.isPointCard);ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.botTurn();
if(ctx.captured[1].length!==2||ctx.table.some(x=>x.rank==='5'))throw Error('Bot did not reclaim its unclaimed pair');
if(!ctx.logs.some(x=>x.includes('no reclamaste')))throw Error('Missing return/reclaim history');
console.log("PASS: bot reclaims its missed pair if the player ignores it.");
