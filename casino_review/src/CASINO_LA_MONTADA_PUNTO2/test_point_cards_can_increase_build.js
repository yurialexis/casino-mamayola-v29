const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function increaseBuild\(\)\{[\s\S]*?\n\}/)[0];
function run(played,base,target,backupRank){
 const tableCard={id:'T',rank:String(base),suit:'♣',v:base};
 const b={id:'B',kind:'build',v:base,cards:[tableCard],groups:[[tableCard]],owner:1,locked:false,queda:false};
 const reserve={id:'R',rank:backupRank,suit:'♥',v:target};
 const ctx={isHumanTurn:()=>true,selectedHand:played.id,selectedBuild:'B',humanSeat:0,hands:[[played,reserve],[]],table:[b],isReservedCard:()=>false,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),saveUndo:()=>{},handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},log:()=>{},msg:m=>ctx.message=m,cardText:c=>c.rank+c.suit,clearAfterMove:()=>{ctx.cleared=true}};
 vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.increaseBuild();
 if(b.v!==target||b.cards.length!==2||!ctx.cleared)throw Error(`${played.rank}${played.suit} no aumentó ${base} a ${target}: ${ctx.message||'sin mensaje'}`);
}
run({id:'A',rank:'A',suit:'♥',v:1},7,8,'8');
run({id:'2S',rank:'2',suit:'♠',v:2},7,9,'9');
run({id:'10D',rank:'10',suit:'♦',v:10},4,14,'A');
const increaseDisabled=html.match(/increaseBtn'\)\.disabled=([^;]+);/)[1];
if(increaseDisabled.includes('isPointCard'))throw Error('La interfaz todavía desactiva Aumentar con cartas de punto');
console.log('PASS: As, 2♠ y 10♦ pueden aumentar formaciones; respaldo y validación de interfaz correctos.');
