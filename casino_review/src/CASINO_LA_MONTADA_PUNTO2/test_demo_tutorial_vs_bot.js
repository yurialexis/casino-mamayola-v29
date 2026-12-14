const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
for(const token of [
 "demo:{players:2,cards:5,openingCard:false}",
 "function isHumanTurn(){return gameMode==='double'?(turn===0||turn===2):turn===0}",
 "function shouldScheduleBot(){return gameMode==='double'?!isHumanTurn():turn!==0}",
 "function activeHumanSeat(){return gameMode==='double'&&turn===2?2:0}",
 "function verificationSeatForCapture(capturerSeat,formationOwnerSeat)",
 "function updateDemoCoach()",
 "Reparto normal: 5 cartas y luego tandas de 4, con 5 en la última.",
 "function startGame()",
 "if(gameMode==='demo')log('TUTORIAL: juega contra el bot.",
 "function nextDeal()"
]) if(!script.includes(token)) throw Error('Missing tutorial behavior: '+token);
if(script.includes("if(gameMode==='demo'){endGame();return;}"))throw Error('Tutorial must continue through normal deals, not end after the first hand.');
if(html.includes('onclick="chooseCoin(\'cara\')"')||html.includes('onclick="chooseCoin(\'sello\')"'))throw Error('Coin toss controls must be removed.');
if(!html.includes('id="demoCoach"')||!html.includes('10♦ = 2')||!html.includes('mayoría de espadas = 1'))throw Error('Tutorial explanation panel or scoring guide missing.');
console.log('PASS: tutorial is one human vs bot, normal 5/4 deal sequence, guided highlights, scoring guide, and no coin toss.');
