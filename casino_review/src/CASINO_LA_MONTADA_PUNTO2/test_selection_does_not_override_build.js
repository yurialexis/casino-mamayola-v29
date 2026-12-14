const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function pickTable\(id\)\{[\s\S]*?\n\}/)[0];
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,turn:0,finished:false,selectedHand:'8♦',selectedTable:[],selectedBuild:null,
 table:[{id:'2♥',kind:'card',rank:'2'},{id:'6♠',kind:'card',rank:'6'},{id:'8♣',kind:'card',rank:'8'}],
 render(){this.rendered=true}};
ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext(fn+';this.pickTable=pickTable;',ctx);
ctx.pickTable('2♥');
if(ctx.selectedHand!=='8♦')throw Error('Selecting a same-value table card overwrote the chosen hand card');
ctx.pickTable('6♠');
if(ctx.selectedHand!=='8♦')throw Error('Selecting the second table card overwrote the chosen hand card');
if(ctx.selectedTable.join(',')!=='2♥,6♠')throw Error('The two intended table cards were not kept selected');
console.log('PASS: selecting 2 and 6 on the table keeps the chosen 8 in hand; intended build selection is preserved.');
