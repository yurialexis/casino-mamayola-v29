const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function fn(name){const m=html.match(new RegExp('function '+name+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'));if(!m)throw Error('Missing '+name);return m[0];}
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,gameMode:'three',openingCardPlaced:false,deck:Array.from({length:52},(_,i)=>({id:i,rank:String(i),suit:'x',v:i})),hands:[[],[],[]],table:[],dealNo:0,playerCount:()=>3,log:()=>{},GAME_MODES:{three:{cards:4,openingCard:true}},captured:[[],[],[]],finished:false,isPointCard:c=>!!c&&(c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'))};
vm.createContext(ctx);vm.runInContext(fn('deal'),ctx);ctx.deal(4);
if(ctx.hands.some(h=>h.length!==4))throw Error('Three players must receive four cards each');
if(ctx.table.length!==1||ctx.deck.length!==39)throw Error('Three-player opening table card not dealt correctly');
// Reparto: cuatro por jugador en las tandas normales y cinco en la última.
for(let round=0;round<2;round++){ctx.hands.forEach(h=>h.length=0);ctx.deal(4);}
ctx.hands.forEach(h=>h.length=0);ctx.deal(5);
if(ctx.hands.some(h=>h.length!==5)||ctx.deck.length!==0)throw Error('Final three-player batch must give five cards each');
console.log('PASS 3-player deal: 4, 4, 4, then 5 cards each; one opening table card');
const score=fn('scoreBreakdown');const sc={captured:[[{rank:'A',suit:'♠'}],[{rank:'K',suit:'♠'}],[{rank:'Q',suit:'♠'}]],finished:true};vm.createContext(sc);vm.runInContext(score,sc);
if(sc.scoreBreakdown(0).mostCards!==0||sc.scoreBreakdown(1).mostSpades!==0)throw Error('Three-way ties must not award majority points');
console.log('PASS 3-player scoring compares against both opponents and awards no tied majority');
if(!/function nextPlayerIndex\(p\)\{return \(p\+1\)%playerCount\(\)\}/.test(html))throw Error('Turn rotation helper missing');
if(!/id="p2"/.test(html)||!/id="modeThreeBtn"/.test(html))throw Error('Third player UI or mode selector missing');
console.log('PASS third seat, mode selector and circular turn order exist');
