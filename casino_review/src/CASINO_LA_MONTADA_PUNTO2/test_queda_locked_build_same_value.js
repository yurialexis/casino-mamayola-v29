const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function declareQueda\(\)\{[\s\S]*?\n\}/)[0];
const mk=(id,rank,suit,v)=>({id,rank,suit,v});
const played=mk('5♠','5','♠',5),reserve=mk('5♥','5','♥',5);
const ace=mk('A♦','A','♦',1),four=mk('4♣','4','♣',4);
const build={id:'B5',kind:'build',v:5,cards:[ace,four],groups:[[ace,four]],owner:0,pendingOwner:0,reserveId:reserve.id,locked:true,queda:false};
const ctx={gameMode:'two',humanSeat:0,turn:0,isHumanTurn:()=>true,selectedBuild:'B5',selectedHand:played.id,
 hands:[[played,reserve],[],[],[]],table:[build],sameSide:(a,b)=>a===b,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),
 isReservedCard:(id)=>id===reserve.id,containsPointCard:a=>(a||[]).some(c=>c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦')),
 handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 saveUndo(){},log(){},msg(s){ctx.notice=s},clearAfterMove(){ctx.moved=true},cardText:c=>c.rank+c.suit,groupEquation:()=>''};
vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.declareQueda();
if(!ctx.moved)throw Error(ctx.notice||'QUEDA did not complete on a protected build');
if(build.v!==5||!build.locked||build.cards.length!==3||build.cards[2].id!==played.id)throw Error('QUEDA changed value/protection or failed to add played 5');
if(ctx.hands[0].length!==1||ctx.hands[0][0].id!==reserve.id||build.reserveId!==reserve.id)throw Error('The second 5 must remain as reserve');
console.log('PASS: QUEDA adds one matching 5 to a point-protected 5 build, keeps value 5 and retains the other 5 as reserve.');
