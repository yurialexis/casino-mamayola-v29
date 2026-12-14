const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=n=>html.match(new RegExp('function '+n+'\\([^]*?\\n\\}'))[0];
const source=[fn('partitionIntoGroups'),fn('findHumanBuildTarget'),fn('commitBuild')].join('\n');
const mk=(id,rank,suit)=>({id,rank,suit,v:rank==='A'?1:rank==='J'?11:rank==='Q'?12:rank==='K'?13:Number(rank)});
const played=mk('played-6','6','♦'), reserve=mk('reserve-7','7','♣');
const one=mk('table-A','A','♥'), six=mk('table-6','6','♠');
const ctx={gameMode:'two',humanSeat:0,turn:0,isHumanTurn:()=>true,selectedHand:played.id,selectedTable:[one.id,six.id],selectedBuild:null,
 hands:[[played,reserve],[]],table:[one,six],buildSeq:0,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),isReservedCard:()=>false,
 containsPointCard:a=>(a||[]).some(c=>c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦')),
 saveUndo(){},msg(s){ctx.message=s},log(){},clearAfterMove(){ctx.moved=true},cardText:c=>c.rank+c.suit,groupEquation:()=>'',
 handCard(p,id){const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},selectedRawItems(){return ctx.selectedTable.map(id=>ctx.table.find(c=>c.id===id)).filter(Boolean)}};
vm.createContext(ctx);vm.runInContext(source+';this.commitBuild=commitBuild;',ctx);ctx.commitBuild(true);
if(ctx.moved)throw Error('QUEDA incorrectly accepted a new sum involving the played card');
if(ctx.table.length!==2||ctx.hands[0].length!==2)throw Error('Rejected QUEDA changed cards or table');
if(!ctx.message)throw Error('Missing explanation for invalid QUEDA');
console.log('PASS: QUEDA cannot turn A+6+played 6 into a new 7/13 build; no cards are consumed');
