const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function declareQueda\(\)\{[\s\S]*?\n\}/)[0];
const tenPlayed={id:'10♥',rank:'10',suit:'♥',v:10};
const tenReserve={id:'10♣',rank:'10',suit:'♣',v:10};
const build={id:'B10',kind:'build',v:10,cards:[{id:'4♦',rank:'4',suit:'♦',v:4},{id:'6♦',rank:'6',suit:'♦',v:6}],groups:[],owner:0,pendingOwner:0,reserveId:'10♣',locked:false};
const ctx={gameMode:'two',humanSeat:0,sameSide:(a,b)=>a===b,isHumanTurn:()=>ctx.turn===0,selectedBuild:'B10',selectedHand:'10♥',hands:[[tenPlayed,tenReserve],[]],table:[build],
 canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),
 isReservedCard:(id)=>id==='10♣',handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 log:()=>{},msg:s=>{ctx.notice=s},clearAfterMove:()=>{ctx.moved=true}};
ctx.containsPointCard=a=>(a||[]).some(c=>c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.declareQueda();
if(ctx.notice&&!ctx.notice.startsWith('¡QUEDA!'))throw new Error(ctx.notice);
if(!ctx.moved)throw new Error('Move did not finish');
if(ctx.hands[0].length!==1||ctx.hands[0][0].id!=='10♣')throw new Error('The remaining 10 must stay as reserve');
if(build.cards.length!==3||build.cards[2].id!=='10♥')throw new Error('Played 10 was not added to the 10 build');
if(build.v!==10||build.reserveId!=='10♣'||build.owner!==0)throw new Error('Build value/owner/reserve changed incorrectly');
console.log('PASS: with two 10s, one is added to own 10 build and the other remains reserved; no third 10 required');
