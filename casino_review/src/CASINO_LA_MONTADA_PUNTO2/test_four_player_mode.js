const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function fn(name){const m=html.match(new RegExp('function '+name+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'));if(!m)throw Error('Missing '+name);return m[0];}
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,gameMode:'four',openingCardPlaced:false,deck:Array.from({length:52},(_,i)=>({id:i,rank:String(i),suit:'x',v:i})),hands:[[],[],[],[]],table:[],dealNo:0,playerCount:()=>4,log:()=>{},GAME_MODES:{four:{cards:4,openingCard:false}}};
vm.createContext(ctx);vm.runInContext(fn('deal'),ctx);ctx.deal(4);
if(ctx.hands.some(h=>h.length!==4)||ctx.table.length!==0||ctx.deck.length!==36)throw Error('First four-player batch must deal four each without an opening table card');
ctx.hands.forEach(h=>h.length=0);ctx.deal(4);
if(ctx.hands.some(h=>h.length!==4)||ctx.deck.length!==20)throw Error('Second four-player batch must deal four each');
ctx.hands.forEach(h=>h.length=0);ctx.deal(5);
if(ctx.hands.some(h=>h.length!==5)||ctx.deck.length!==0)throw Error('Final four-player batch must deal five each');
console.log('PASS 4-player deal: 4, 4, then 5 cards each; no opening table card');
const sc={captured:[[],[],[],[]],finished:true};vm.createContext(sc);vm.runInContext(fn('scoreBreakdown'),sc);
if(sc.scoreBreakdown(0).mostCards!==0||sc.scoreBreakdown(0).mostSpades!==0)throw Error('Four-way tie must not award majority points');
console.log('PASS 4-player score compares against all three opponents');
if(!/id="p3"/.test(html)||!/id="modeFourBtn"/.test(html)||!/four:\{players:4,cards:4,openingCard:false\}/.test(html))throw Error('Fourth player UI or mode configuration missing');
console.log('PASS fourth seat and four-player mode selector exist');
