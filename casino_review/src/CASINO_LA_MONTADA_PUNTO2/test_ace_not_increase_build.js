const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function increaseBuild\(\)\{[\s\S]*?\n\}/)[0];
const ace={id:'A♥',rank:'A',suit:'♥',v:1},backup={id:'8♣',rank:'8',suit:'♣',v:8};
const seven={id:'7♦',rank:'7',suit:'♦',v:7};
const build={id:'B1',kind:'build',v:7,cards:[seven],groups:[[seven]],owner:1,locked:false,queda:false,reserveId:'7♣'};
const ctx={isHumanTurn:()=>true,selectedHand:ace.id,selectedBuild:build.id,humanSeat:0,hands:[[ace,backup],[]],table:[build],isReservedCard:()=>false,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),saveUndo:()=>{},handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},log:()=>{},msg:m=>ctx.message=m,cardText:c=>c.rank+c.suit,clearAfterMove:()=>{ctx.cleared=true}};
vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.increaseBuild();
if(build.v!==8||build.cards.length!==2||build.cards[1].rank!=='A'||build.owner!==0||!ctx.cleared)throw Error('As no aumentó la formación de 7 a 8 con respaldo 8');
console.log('PASS: el As aumenta 7 a 8 y conserva el 8 como respaldo.');
