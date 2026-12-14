const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const a=html.indexOf('function capture(){'),b=html.indexOf('\nfunction collectFormation(',a),fn=html.slice(a,b);
const played={id:'11H',rank:'J',suit:'♥',v:11};
const chosen1={id:'11D',rank:'J',suit:'♦',v:11},chosen2={id:'11S',rank:'J',suit:'♠',v:11};
const ignored9={id:'9C',rank:'9',suit:'♣',v:9},ignored2={id:'2D',rank:'2',suit:'♦',v:2};
const ctx={gameMode:'demo',humanSeat:0,turn:0,isHumanTurn:()=>true,finished:false,selectedHand:played.id,selectedBuild:null,selectedTable:[chosen1.id,chosen2.id],hands:[[played],[]],table:[chosen1,chosen2,ignored9,ignored2],captured:[[],[]],lastCapturer:null,
 isReservedCard:()=>false,handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 selectedSum:()=>ctx.selectedTable.map(id=>ctx.table.find(x=>x.id===id)).filter(Boolean),
 partitionIntoGroups:(items,target)=>items.every(c=>c.v===target)?items.map(c=>[c]):null,
 log:()=>{},clearAfterMove:()=>{},msg:m=>{ctx.message=m},saveUndo:()=>{},cardText:c=>c.rank+c.suit,groupEquation:(g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t,showPlayReveal:()=>{},
 };
vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.capture();
assert.deepStrictEqual(ctx.captured[0].map(c=>c.id).sort(),['11H','11D','11S'].sort());
assert.deepStrictEqual(ctx.table.map(c=>c.id).sort(),['9C','2D'].sort());
console.log('PASS: capture collects only selected cards; unselected 9 and 2 remain on table.');
