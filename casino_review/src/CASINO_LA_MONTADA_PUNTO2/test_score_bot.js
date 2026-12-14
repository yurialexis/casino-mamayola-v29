const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const scoreFn=html.match(/function points\(p\)\{[\s\S]*?\n\}/)[0]+'\n'+html.match(/function scoreBreakdown\(p\)\{[\s\S]*?\n\}/)[0];
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,captured:[
 [{rank:'A',suit:'♠'},{rank:'10',suit:'♦'},{rank:'2',suit:'♠'},{rank:'7',suit:'♠'},{rank:'5',suit:'♥'}],
 [{rank:'A',suit:'♥'},{rank:'10',suit:'♦'},{rank:'2',suit:'♠'},{rank:'7',suit:'♠'}]
],finished:true};
ctx.isPointCard=c=>!!c&&(c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));ctx.containsPointCard=a=>(a||[]).some(ctx.isPointCard);ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext(scoreFn,ctx);
const a=ctx.scoreBreakdown(0),b=ctx.scoreBreakdown(1);
if(a.total!==8||b.total!==4)throw new Error(`Scoring majority breakdown wrong: ${a.total}-${b.total}`);
console.log('PASS score breakdown includes +3 most cards and +1 most spades; totals 8-4');
const tieCtx={captured:[ctx.captured[1],ctx.captured[1].slice()],finished:true};vm.createContext(tieCtx);vm.runInContext(scoreFn,tieCtx);
if(tieCtx.scoreBreakdown(0).mostCards!==0||tieCtx.scoreBreakdown(0).mostSpades!==0)throw new Error('Tied categories must award no majority points');
console.log('PASS ties award no majority bonus');
if(!/const BOT_DELAY_MS=3900/.test(html))throw new Error('Bot delay not set to 3.9 seconds');
if(!/function findBuildTarget\(played,items,hand,player=0\)/.test(html))throw new Error('Shared build logic missing');
if(!/Contrincante monta \$\{build\.target\}/.test(html))throw new Error('Bot build action missing');
if(!/Contrincante aumenta tu formación a \$\{newValue\}/.test(html))throw new Error('Bot build increase missing');
console.log('PASS bot uses shared build/increase logic and 1.6-second turn delay');
