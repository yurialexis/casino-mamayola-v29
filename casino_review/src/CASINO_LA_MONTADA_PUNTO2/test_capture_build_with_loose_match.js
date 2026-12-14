const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const a=html.indexOf('function capture(){'),b=html.indexOf('\nfunction collectFormation(',a),fn=html.slice(a,b);
const used={id:'10♣',rank:'10',suit:'♣',v:10},buildCards=[{id:'8♥',rank:'8',suit:'♥',v:8},{id:'2♦',rank:'2',suit:'♦',v:2}],loose={id:'10♦',rank:'10',suit:'♦',v:10};
const build={id:'B1',kind:'build',v:10,cards:buildCards,owner:1,reserveId:'10♠'};
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,turn:0,finished:false,selectedHand:used.id,selectedBuild:build.id,selectedTable:[],hands:[[used],[]],table:[build,loose],captured:[[],[]],lastCapturer:null,
 canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),isReservedCard:()=>false,handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 log:s=>ctx.logs.push(s),logs:[],clearAfterMove:()=>{},msg:s=>ctx.message=s,selectedSum:()=>[]};
ctx.isPointCard=c=>!!c&&(c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));ctx.containsPointCard=a=>(a||[]).some(ctx.isPointCard);ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);const helper=html.match(/function findAllCaptureGroups\([\s\S]*?\n\}/)[0];vm.runInContext(helper,ctx);vm.runInContext(fn,ctx);ctx.capture();
for(const id of ['10♣','8♥','2♦'])if(!ctx.captured[0].some(c=>c.id===id))throw Error('Missing captured card '+id);
if(ctx.table.length!==1||ctx.table[0].id!=='10♦')throw Error('Unselected loose 10 must remain on the table');
console.log('PASS: capture of a 10-build leaves unselected loose 10 on the table.');
