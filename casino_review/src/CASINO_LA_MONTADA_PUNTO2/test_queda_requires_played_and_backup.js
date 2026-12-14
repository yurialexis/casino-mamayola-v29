const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=n=>html.match(new RegExp('function '+n+'\\([^]*?\\n\\}'))[0];
const source=[fn('partitionIntoGroups'),fn('findHumanBuildTarget'),fn('commitBuild')].join('\n');
const mk=(id,rank,suit)=>({id,rank,suit,v:rank==='A'?1:rank==='J'?11:rank==='Q'?12:rank==='K'?13:Number(rank)});
function run(hand,expectBuild){
 const played=hand[0],tableCard=mk('table-2','2','♣');
 const ctx={gameMode:'two',humanSeat:0,turn:0,isHumanTurn:()=>true,selectedHand:played.id,selectedTable:[tableCard.id],selectedBuild:null,
  hands:[hand,[ ]],table:[tableCard],buildSeq:0,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),isReservedCard:()=>false,
  containsPointCard:a=>(a||[]).some(c=>c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦')),
  saveUndo(){},msg(s){ctx.message=s},log(){},clearAfterMove(){ctx.moved=true},cardText:c=>c.rank+c.suit,groupEquation:()=>'',handCard(p,id){const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]}};
 ctx.selectedRawItems=()=>ctx.selectedTable.map(id=>ctx.table.find(c=>c.id===id)).filter(Boolean);
 vm.createContext(ctx);vm.runInContext(source+';this.commitBuild=commitBuild;',ctx);ctx.commitBuild(true);
 const b=ctx.table.find(x=>x.kind==='build');
 if(expectBuild){if(!b||b.cards.length!==2||ctx.hands[0].length!==1||ctx.hands[0][0].id!=='reserve-2')throw Error('QUEDA válida no consumió una carta y conservó la otra como respaldo');}
 else if(b||ctx.hands[0].length!==1||!ctx.message.includes('dos cartas'))throw Error('Permitió QUEDA sin dos cartas en mano o no explicó el requisito');
}
run([mk('played-2','2','♥')],false);
run([mk('played-2','2','♥'),mk('reserve-2','2','♦')],true);
console.log('PASS: QUEDA exige dos cartas del mismo valor en mano; una se juega y la otra queda de respaldo.');
