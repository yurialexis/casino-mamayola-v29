const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const ra=html.indexOf('function resolveMandatoryBuild('),rb=html.indexOf('\nfunction clearAfterMove',ra);
const resolveFn=html.slice(ra,rb);
const a=html.indexOf('function botTurn(){'),b=html.indexOf('\nfunction subsets',a),botFn=html.slice(a,b);
const reserve={id:'Q♦',rank:'Q',suit:'♦',v:12};
const extra={id:'6♣',rank:'6',suit:'♣',v:6};
const build={id:'B1',kind:'build',v:12,owner:1,pendingOwner:1,reserveId:'Q♦',cards:[{id:'K♥',rank:'K',suit:'♥',v:13}]};
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,shouldScheduleBot:()=>ctx.turn!==0,turn:1,finished:false,hands:[[{id:'4♣',rank:'4',suit:'♣',v:4}],[reserve,extra]],table:[build],captured:[[],[]],lastCapturer:null,
 pendingMandatoryBuild:p=>ctx.table.find(x=>x.kind==='build'&&x.owner===p&&x.pendingOwner===p)||null,
 handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 log:()=>{},msg:s=>ctx.message=s,showPlayReveal:(l,c)=>ctx.reveal={l,c},render:()=>{},
 nextDeal:()=>{ctx.dealt=true},setTimeout:()=>{ctx.scheduled=true},BOT_DELAY_MS:1,
 isReservedCard:()=>false,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),subsets:()=>[],partitionIntoGroups:()=>null,findBuildTarget:()=>null};
ctx.isPointCard=c=>!!c&&(c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));ctx.containsPointCard=a=>(a||[]).some(ctx.isPointCard);ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext(resolveFn+'\n'+botFn,ctx);ctx.botTurn();
if(ctx.turn!==0)throw Error('Bot did not pass the turn after mandatory build collection');
if(ctx.hands[1].length!==1||ctx.hands[1][0].id!=='6♣')throw Error('Bot consumed a second card in the same turn');
if(ctx.captured[1].length!==2)throw Error('Mandatory collection did not capture the reserve and build cards');
if(!ctx.reveal||ctx.reveal.c.length!==2)throw Error('The bot cards used to collect its build were not revealed');
console.log('PASS: mandatory build collection consumes the bot turn; no second card is played and the cards are revealed.');
