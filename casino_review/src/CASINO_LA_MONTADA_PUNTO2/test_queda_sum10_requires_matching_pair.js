const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=n=>html.match(new RegExp('function '+n+'\\([^]*?\\n\\}'))[0];
const source=[fn('partitionIntoGroups'),fn('findHumanBuildTarget'),fn('commitBuild')].join('\n');
const mk=(id,rank,suit)=>({id,rank,suit,v:rank==='A'?1:rank==='J'?11:rank==='Q'?12:rank==='K'?13:Number(rank)});
const played=mk('played-10','10','♥'),reserve=mk('reserve-10','10','♣');
const fiveA=mk('five-a','5','♦'),fiveB=mk('five-b','5','♠');
const ctx={gameMode:'two',humanSeat:0,turn:0,isHumanTurn:()=>true,selectedHand:played.id,selectedTable:[fiveA.id,fiveB.id],selectedBuild:null,
 hands:[[played,reserve],[]],table:[fiveA,fiveB],buildSeq:0,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),isReservedCard:()=>false,
 containsPointCard:a=>(a||[]).some(c=>c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦')),
 saveUndo(){},msg(s){ctx.message=s},log(){},clearAfterMove(){ctx.moved=true},cardText:c=>c.rank+c.suit,groupEquation:()=>'',
 handCard(p,id){const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},selectedRawItems(){return ctx.selectedTable.map(id=>ctx.table.find(c=>c.id===id)).filter(Boolean)}};
vm.createContext(ctx);vm.runInContext(source+';this.commitBuild=commitBuild;',ctx);ctx.commitBuild(true);
const b=ctx.table.find(x=>x.kind==='build');
if(!ctx.moved||!b||b.v!==10)throw Error(ctx.message||'Valid QUEDA of 5+5 to 10 was rejected');
if(b.cards.length!==3||!b.cards.some(c=>c.id===played.id))throw Error('Played 10 was not added to the formation');
if(ctx.hands[0].length!==1||ctx.hands[0][0].id!==reserve.id||b.reserveId!==reserve.id)throw Error('Second 10 must remain as reserve');
console.log('PASS: QUEDA on 5+5=10 consumes one 10 and keeps the other 10 as reserve');
