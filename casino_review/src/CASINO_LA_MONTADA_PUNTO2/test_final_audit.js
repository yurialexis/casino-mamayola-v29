const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const f=html.slice(html.indexOf('function finalCardHTML'),html.indexOf('function render()'));
const cards=[
{id:'10d',rank:'10',suit:'♦',v:10},{id:'a',rank:'A',suit:'♣',v:1},
{id:'2s',rank:'2',suit:'♠',v:2},{id:'7s',rank:'7',suit:'♠',v:7},
{id:'ks',rank:'K',suit:'♠',v:13},{id:'4h',rank:'4',suit:'♥',v:4}
];
const ctx={gameMode:'two',isTeamMode:()=>false,humanSeat:0,isHumanTurn:()=>ctx.turn===0,captured:[cards,[]],finished:true,pointClass:c=>c.rank==='10'&&c.suit==='♦'?'double-point':(c.rank==='A'||(c.rank==='2'&&c.suit==='♠'))?'gold-point':c.suit==='♠'?'spade-point':'',
scoreBreakdown:p=>p===0?{total:5,spades:2,cardPoints:5,mostCards:0,mostSpades:0,aces:1,tenDiamonds:2,twoSpades:1,}: {total:0,spades:0,cardPoints:0,mostCards:0,mostSpades:0}};
ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext(f,ctx);
const out=ctx.finalPileHTML(0);
for(const term of ['TÚ','5 PUNTOS','10 DE ORO','ASES','2 DE ESPADAS','ESPADAS · CUENTAN PARA LA MAYORÍA (INCLUYE 7♠)','DEMÁS CARTAS','Total: 5 puntos'])if(!out.includes(term))throw new Error('Missing '+term);
if(!out.includes('ESP</span>'))throw new Error('7♠ should be shown as a spade, not a point');
if((out.match(/final-card /g)||[]).length!==6)throw new Error('Not all captured cards shown: '+(out.match(/final-card /g)||[]).length);
console.log('PASS: final audit shows all cards grouped by scoring category and exact point breakdown');
