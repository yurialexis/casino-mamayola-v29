const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const start=html.indexOf('function botTurn(){'),end=html.indexOf('\nfunction subsets',start),fn=html.slice(start,end);
const sixH={id:'6♥',rank:'6',suit:'♥',v:6},sixS={id:'6♠',rank:'6',suit:'♠',v:6};
const last={id:'3♣',rank:'3',suit:'♣',v:3},tableCard={id:'3♦',rank:'3',suit:'♦',v:3};
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,turn:1,finished:false,missedCapture:{player:0,rank:'6',ids:['6♥','6♠']},sopladaNotice:'',
 table:[sixH,sixS,tableCard],hands:[[],[last]],captured:[[],[]],lastCapturer:0,buildSeq:0,BOT_DELAY_MS:1,
 resolveMandatoryBuild:()=>false,showPlayReveal:()=>{},isReservedCard:()=>false,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),
 handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 subsets:a=>{let out=[];for(let m=1;m<(1<<a.length);m++)out.push(a.filter((_,i)=>m>>i&1));return out},
 partitionIntoGroups:(a,target)=>a.reduce((s,c)=>s+c.v,0)===target?[a]:null,
 findBuildTarget:()=>null,log:s=>ctx.history.push(s),history:[],msg:s=>ctx.message=s,render:()=>{ctx.rendered=true},
 setTimeout:fn=>fn(),nextDeal:()=>{ctx.nextDealCalled=true},pendingMandatoryBuild:()=>null};
ctx.isPointCard=c=>!!c&&(c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));ctx.containsPointCard=a=>(a||[]).some(ctx.isPointCard);ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.botTurn();
if(!ctx.captured[1].some(c=>c.id==='6♥')||!ctx.captured[1].some(c=>c.id==='6♠'))throw new Error('Soplada pair not captured by opponent: '+ctx.captured[1].map(c=>c.id));
if(ctx.sopladaNotice!=='¡JUGADA ROBADA! El contrincante te sopló 6♥ y 6♠. Esas cartas pasan a sus capturadas.')throw new Error('Persistent theft notice missing: '+ctx.sopladaNotice);
if(ctx.hands[1].length!==0)throw new Error('Bot did not play its remaining card');
if(!ctx.nextDealCalled)throw new Error('Round did not advance after both hands emptied');
if(!ctx.history.some(x=>x.includes('JUGADA ROBADA')))throw new Error('History missing stolen-play record');
console.log('PASS: bot claims missed pair, shows theft notice, plays remaining card, then advances round');
