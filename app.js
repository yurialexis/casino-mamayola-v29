
const suits=['♠','♥','♦','♣'], ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const value=r=>r==='A'?1:r==='J'?11:r==='Q'?12:r==='K'?13:Number(r);
// Un As puede respaldar una construcción de 14 además de valer 1.
const canBack=(c,target)=>c.v===target||(c.rank==='A'&&target===14);
// Cartas que otorgan puntos individuales; también pueden participar en formaciones.
const isPointCard=c=>!!c&&(c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));
// La primera carta que queda en la mesa no puede ser un punto directo.
function isOpeningLead(){return false;} // El jugador siempre puede iniciar con cualquier carta; la restricción solo aplica a la carta automática de la mesa en 3 jugadores.
function isReservedCard(cardId,player=0){return table.some(x=>x.kind==='build'&&x.owner===player&&x.pendingOwner===player&&x.reserveId===cardId)}
function findHumanBuildTarget(played,items,hand,player=0,asQueda=false){
 // QUEDA es la excepción: la carta jugada coincide con la suma ya existente
 // y otra carta igual queda como respaldo. QUEDA no crea un valor nuevo.
 if(asQueda){
  for(let target=1;target<=14;target++){
   if(!canBack(played,target))continue;
   const groups=partitionIntoGroups(items,target);
   if(!groups)continue;
   const existingBuild=table.find(b=>b.kind==='build'&&b.owner===player&&
    b.v===target&&b.reserveId&&hand.some(c=>c.id===b.reserveId&&c.id!==played.id&&canBack(c,target)));
   const reserve=existingBuild?hand.find(c=>c.id===existingBuild.reserveId):
    hand.find(c=>c.id!==played.id&&!isReservedCard(c.id,player)&&canBack(c,target));
   if(reserve&&reserve.id!==played.id)return {target,reserve,groups,existingBuild:existingBuild||null,playedIncluded:false};
  }
  return null;
 }
 // MONTAR siempre consume la carta elegida: debe participar en el mismo
 // grupo de suma que al menos una carta de la mesa. No se permite montar
 // solamente cartas de la mesa y dejar intacta la carta elegida en la mano.
 const pool=[played,...items];
 for(let target=1;target<=14;target++){
  const groups=partitionIntoGroups(pool,target);
  if(!groups||!groups.some(g=>g.some(c=>c.id===played.id)&&g.some(c=>c.id!==played.id)))continue;
  const existingBuild=table.find(b=>b.kind==='build'&&b.owner===player&&
   b.v===target&&b.reserveId&&hand.some(c=>c.id===b.reserveId&&c.id!==played.id&&canBack(c,target)));
  const reserve=existingBuild?hand.find(c=>c.id===existingBuild.reserveId):
   hand.find(c=>c.id!==played.id&&!isReservedCard(c.id,player)&&canBack(c,target));
  if(reserve&&reserve.id!==played.id)return {target,reserve,groups,existingBuild:existingBuild||null,playedIncluded:true};
 }
 return null;
}

function findBuildTarget(played,items,hand,player=0){
 // La suma se valida exclusivamente con la carta jugada y las cartas de mesa
 // seleccionadas. Las demás cartas sueltas y montadas de la mesa no participan.
 const pool=[played,...items];
 // Las cartas con punto pueden formar y aumentar formaciones; mantienen su puntuación individual.
 for(let target=1;target<=14;target++){
  const groups=partitionIntoGroups(pool,target);
  if(!groups||!groups.some(g=>g.some(c=>c.id===played.id)&&g.some(c=>c.id!==played.id)))continue;
  // Si ya existe una montada propia del mismo valor, su respaldo vigente
  // también respalda el conjunto ampliado. No se duplica ni se consume dos veces.
  const existingBuild=table.find(b=>b.kind==='build'&&b.owner===player&&
    b.v===target&&b.reserveId&&
    hand.some(c=>c.id===b.reserveId&&canBack(c,target)));
  const reserve=existingBuild
    ?hand.find(c=>c.id===existingBuild.reserveId)
    :hand.find(c=>c.id!==played.id&&!isReservedCard(c.id,player)&&canBack(c,target));
  if(reserve&&reserve.id!==played.id)return {target,reserve,groups,existingBuild:existingBuild||null};
 }
 return null;
}
const BOT_DELAY_MS=3900;
let deck=[],hands=[[],[]],table=[],captured=[[],[]],turn=0,starter=0,dealNo=0,history=[],selectedHand=null,selectedTable=[],selectedBuild=null,lastCapturer=null,gameStarted=false,finished=false,coinChoice=null,buildSeq=0,awaitingFive=null,missedCapture=null,sopladaNotice='',playReveal=null,playRevealTimer=null,playRevealQueue=[],undoStack=[],botTimer=null;

const GAME_MODES={two:{players:2,cards:5,openingCard:false},three:{players:3,cards:4,openingCard:true},four:{players:4,cards:4,openingCard:false},teams:{players:4,cards:4,openingCard:false},double:{players:4,cards:4,openingCard:false},demo:{players:2,cards:5,openingCard:false}};
let gameMode='two',openingCardPlaced=false,humanSeat=0;
let seriesStarter=null,rematchPending=false;
function isHumanTurn(){return gameMode==='double'?(turn===0||turn===2):turn===0}
function activeHumanSeat(){return gameMode==='double'&&turn===2?2:0}
function shouldScheduleBot(){return gameMode==='double'?!isHumanTurn():turn!==0}
function isSeatHumanControlled(seat){return gameMode==='double'?(seat===0||seat===2):seat===0}
function playerCount(){return GAME_MODES[gameMode].players}
function playerName(p){if(gameMode==='double')return p===0?'Tú':p===2?'Tu segundo puesto':`Contrincante ${p}`;return gameMode==='teams'?(p===0?'Tú':p===2?'Tu compañero':`Contrincante ${p}`):(p===0?'Tú':`Contrincante ${p}`)}
function teamOf(p){return p%2===0?0:1}
function sameSide(a,b){return isTeamMode()?teamOf(a)===teamOf(b):a===b}
function isTeamMode(){return gameMode==='teams'||gameMode==='double'}
function teamLabel(t){return t===0?'Tu equipo':'Equipo rival'}
function nextPlayerIndex(p){return (p+1)%playerCount()}
function allHandsEmpty(){return hands.every(h=>h.length===0)}

function card(r,s){return {id:r+s,rank:r,suit:s,v:value(r)}}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function log(t){history.unshift(t);history=history.slice(0,35);document.getElementById('history').innerHTML=history.map(x=>'• '+x).join('<br>')}
const UNDO_FIELDS=['deck','hands','table','captured','turn','starter','dealNo','history','lastCapturer','finished','buildSeq','awaitingFive','missedCapture','sopladaNotice'];
function cloneState(v){return JSON.parse(JSON.stringify(v));}
function saveUndo(label){
 const state={deck:cloneState(deck),hands:cloneState(hands),table:cloneState(table),captured:cloneState(captured),turn,starter,dealNo,history:cloneState(history),lastCapturer,finished,buildSeq,awaitingFive:cloneState(awaitingFive),missedCapture:cloneState(missedCapture),sopladaNotice};
 undoStack.push({label,state}); if(undoStack.length>80)undoStack.shift(); updateUndoButton();
}
function scheduleBot(){if(botTimer)clearTimeout(botTimer);const box=document.getElementById('lastMoveVisual');if(box&&box.classList.contains('show')){botTimer=null;return;}botTimer=setTimeout(()=>{botTimer=null;botTurn()},BOT_DELAY_MS)}
function updateUndoButton(){const b=document.getElementById('undoBtn');if(b)b.disabled=!undoStack.length;}
function undoLastMove(){
 if(!undoStack.length){msg('No hay jugadas anteriores para deshacer.');return;}
 if(playRevealTimer){clearTimeout(playRevealTimer);playRevealTimer=null;}
 if(botTimer){clearTimeout(botTimer);botTimer=null;}
 playReveal=null;playRevealQueue=[];const lm=document.getElementById('lastMoveVisual');if(lm){lm.classList.remove('show');lm.innerHTML='';}
 const item=undoStack.pop();
 deck=item.state.deck;hands=item.state.hands;table=item.state.table;captured=item.state.captured;turn=item.state.turn;starter=item.state.starter;dealNo=item.state.dealNo;history=item.state.history;lastCapturer=item.state.lastCapturer;finished=item.state.finished;buildSeq=item.state.buildSeq;awaitingFive=item.state.awaitingFive;missedCapture=item.state.missedCapture;sopladaNotice=item.state.sopladaNotice;
 selectedHand=null;selectedTable=[];selectedBuild=null;
 msg(`Deshecha la última jugada: ${item.label}. Puedes retroceder otra etapa si lo necesitas.`);
 updateUndoButton();document.getElementById('history').innerHTML=history.length?history.map(x=>'• '+x).join('<br>'):'La partida todavía no comienza.';render();
}
function openRules(){const modal=document.getElementById('rulesModal');if(modal)modal.classList.add('open')}
function closeRules(){const modal=document.getElementById('rulesModal');if(modal)modal.classList.remove('open')}
function selectGameMode(mode){
 if(gameStarted)return;
 if(!['two','three','four','teams','demo'].includes(mode))return;
 gameMode=mode;
 document.getElementById('demoRulesControls').style.display=mode==='demo'?'block':'none';
 document.getElementById('modeTwoBtn').classList.toggle('primary',mode==='two');
 document.getElementById('modeThreeBtn').classList.toggle('primary',mode==='three');
 document.getElementById('modeFourBtn').classList.toggle('primary',mode==='four');
 document.getElementById('modeTeamsBtn').classList.toggle('primary',mode==='teams');
 document.getElementById('modeDemoBtn').classList.toggle('primary',mode==='demo');
 document.getElementById('modeDescription').textContent=mode==='three'
  ?'Tres jugadores individuales: tú y dos contrincantes. Se reparten 4 cartas a cada uno y una carta inicial queda en la mesa.'
  :mode==='four'?'Cuatro jugadores individuales: tú y tres contrincantes. Cada uno tiene su propia mano y sus capturas. Reparto de 4, 4 y 5 cartas.'
  :mode==='teams'?'2 contra 2: tú juegas en el puesto 1 y tu compañero bot juega en el puesto 3. Los puestos 2 y 4 son bots rivales. Tú y tu compañero pueden ver sus cartas y cooperar; las capturas y el puntaje se suman por equipo.'
  :mode==='demo'?'Aprende jugando: tú contra el bot, con cartas iluminadas, explicaciones paso a paso y reparto normal de 5 y luego 4 cartas por tanda.'
  :'Modalidad clásica: tú contra un contrincante.';
 newGame();
}
function chooseCoin(){if(gameStarted)return;starter=Math.floor(Math.random()*playerCount());seriesStarter=starter;turn=starter;document.getElementById('coinResult').textContent=`El bot decidió quién comienza: ${playerName(starter)}.`;startGame()}
function newGame(){document.body.classList.remove('game-started');humanSeat=0;undoStack=[];if(botTimer){clearTimeout(botTimer);botTimer=null;}updateUndoButton();deck=[];hands=Array.from({length:playerCount()},()=>[]);table=[];captured=Array.from({length:playerCount()},()=>[]);openingCardPlaced=false;turn=0;starter=0;dealNo=0;history=[];selectedHand=null;selectedTable=[];selectedBuild=null;lastCapturer=null;gameStarted=false;finished=false;coinChoice=null;buildSeq=0;awaitingFive=null;missedCapture=null;sopladaNotice='';playReveal=null;playRevealQueue=[];dismissPlayReveal();if(playRevealTimer){clearTimeout(playRevealTimer);playRevealTimer=null}document.getElementById('sopladaAlert').classList.add('hidden');document.getElementById('sopladaAlert').textContent='';document.getElementById('setup').classList.remove('hidden');document.querySelectorAll('.screen-game').forEach(el=>el.style.display='none');document.getElementById('resultsScreen').style.display='none';document.getElementById('newGameResult').style.display='none';document.getElementById('coinDisplay').textContent='';document.getElementById('coinDisplay').classList.remove('animate');document.getElementById('coinResult').textContent='El bot decidirá quién comienza. No hay lanzamiento de moneda.';document.getElementById('turn').textContent='Esperando partida';document.getElementById('message').textContent='Pulsa Comenzar para aprender jugando.';document.querySelectorAll('#setup button').forEach(b=>b.disabled=false);render()}
function requestRematch(){
 if(!finished)return;
 rematchPending=true;
 log('Solicitaste una revancha. El bot acepta jugar otra partida.');
 startRematch();
}
function declineRematch(){
 rematchPending=false;
 document.getElementById('newGameResult').innerHTML='<button class="primary" onclick="newGame()">Volver al menú</button>';
 msg('La revancha fue rechazada. Puedes volver al menú cuando quieras.');
}
function startRematch(){
 const count=playerCount();
 const previous=Number.isInteger(seriesStarter)?seriesStarter:(Number.isInteger(starter)?starter:0);
 const next=(previous+1)%count;
 seriesStarter=next;
 newGame();
 starter=next;
 document.getElementById('coinResult').textContent=`Revancha: ahora comienza ${playerName(starter)}. El orden inicial rota una posición.`;
 startGame();
}
function startGame(){if(gameStarted)return;if(!Number.isInteger(starter))starter=Math.floor(Math.random()*playerCount());turn=starter;document.body.classList.add('game-started');document.getElementById('setup').classList.add('hidden');document.querySelectorAll('.screen-game').forEach(el=>el.style.display='block');deck=shuffle(suits.flatMap(s=>ranks.map(r=>card(r,s))));gameStarted=true;document.querySelectorAll('#setup button').forEach(b=>b.disabled=true);deal(GAME_MODES[gameMode].cards);log(`${playerName(starter)} comienza por decisión del bot.`);if(gameMode==='demo')log('TUTORIAL: juega contra el bot. El juego ilumina las cartas útiles y explica las jugadas. Reparto normal: 5 cartas y luego tandas de 4, con 5 en la última.');render();if(shouldScheduleBot())scheduleBot()}
function deal(n){
 for(let i=0;i<n;i++)for(let p=0;p<playerCount();p++)if(deck.length)hands[p].push(deck.pop());
 if(GAME_MODES[gameMode].openingCard&&!openingCardPlaced&&deck.length){
  // En 3 jugadores, la carta automática inicial de la mesa nunca puede ser punto.
  // Si sale un punto, se devuelve al centro de la baraja y se extrae otra.
  const deferredPoints=[];let openingCard=null;
  while(deck.length&&!openingCard){const candidate=deck.pop();if(isPointCard(candidate))deferredPoints.push(candidate);else openingCard=candidate;}
  if(deferredPoints.length){const middle=Math.floor(deck.length/2);deck.splice(middle,0,...deferredPoints);}
  if(openingCard){table.push(openingCard);openingCardPlaced=true;log('Se coloca una carta inicial sin punto en la mesa para la modalidad de tres jugadores.');}
 }
 dealNo++;log(`Reparto ${dealNo}: ${n} cartas por jugador.`);
}
function nextDeal(){
 if(hands.some(h=>h.length))return;
 if(deck.length){
  const n=(gameMode==='two'||gameMode==='demo')?(deck.length===10?5:4):gameMode==='three'?(deck.length===15?5:4):((gameMode==='four'||gameMode==='teams'||gameMode==='double')&&deck.length===20?5:4);
  if(n>0)deal(n);
  turn=starter;
  log(`Comienza la nueva tanda. Sale ${playerName(starter)}.`);
  render();
  if(shouldScheduleBot())scheduleBot();
 }else endGame();
}
function pointClass(c){if(c.rank==='10'&&c.suit==='♦')return 'double-point';if(c.rank==='A'||(c.rank==='2'&&c.suit==='♠'))return 'gold-point';if(c.suit==='♠')return 'spade-point';return ''}
function pointTag(c){if(c.rank==='10'&&c.suit==='♦')return '<span class="point-tag">2 PUNTOS</span>';if(c.rank==='A')return '<span class="point-tag">AS · PUNTO</span>';if(c.rank==='2'&&c.suit==='♠')return '<span class="point-tag">PATITO · 1 PT</span>';if(c.suit==='♠')return '<span class="point-tag">ESPADA</span>';return ''}
function face(c){return `<div class="card ${'♥♦'.includes(c.suit)?'red':''} ${pointClass(c)} ${selectedHand===c.id?'selected':''}" onclick="pickHand('${c.id}')"><small>${c.rank}</small><span class="suit">${c.suit}</span>${pointTag(c)}<small style="text-align:right">${c.rank}</small></div>`}
function facePreview(c){return `<div class="card ${'♥♦'.includes(c.suit)?'red':''} ${pointClass(c)}" aria-label="${c.rank} ${c.suit}"><small>${c.rank}</small><span class="suit">${c.suit}</span>${pointTag(c)}<small style="text-align:right">${c.rank}</small></div>`}
function tableFace(c){return `<div class="card ${'♥♦'.includes(c.suit)?'red':''} ${pointClass(c)} ${selectedTable.includes(c.id)?'selected':''}" onclick="pickTable('${c.id}')"><small>${c.rank}</small><span class="suit">${c.suit}</span>${pointTag(c)}<small style="text-align:right">${c.rank}</small></div>`}
function pendingMandatoryBuild(player){return table.find(x=>x.kind==='build'&&x.owner===player&&x.pendingOwner===player)||null}
function finalCardHTML(c){
 const cls=pointClass(c);
 const tag=c.rank==='10'&&c.suit==='♦'?'2 PT':c.rank==='A'?'1 PT':c.rank==='2'&&c.suit==='♠'?'1 PT':c.suit==='♠'?'ESP':'';
 return `<div class="final-card ${'♥♦'.includes(c.suit)?'red':''} ${cls}" title="${c.rank}${c.suit}${tag?' · '+tag:''}"><small>${c.rank}</small><span class="suit">${c.suit}</span>${tag?`<span class="tag">${tag}</span>`:''}<small style="text-align:right">${c.rank}</small></div>`;
}
function finalPileHTML(player){
 const cards=captured[player].slice();
 const tenDiamonds=cards.filter(c=>c.rank==='10'&&c.suit==='♦');
 const aces=cards.filter(c=>c.rank==='A');
 const twoSpades=cards.filter(c=>c.rank==='2'&&c.suit==='♠');
 const scoringIds=new Set([...tenDiamonds,...aces,...twoSpades].map(c=>c.id));
 const spades=cards.filter(c=>c.suit==='♠'&&!scoringIds.has(c.id));
 const other=cards.filter(c=>!scoringIds.has(c.id)&&c.suit!=='♠');
 const s=scoreBreakdown(player);
 const teamMode=isTeamMode();
 const individualCardPoints=s.cardPoints;
 const shownTotal=teamMode?individualCardPoints:s.total;
 const section=(title,arr,extra='')=>`<div class="final-section"><div class="final-section-title">${title}${extra}</div><div class="final-cards">${arr.length?arr.map(finalCardHTML).join(''):'<span class="final-empty">—</span>'}</div></div>`;
 const scoreDetail=teamMode
  ? `<div class="final-section"><div class="final-section-title">PUNTOS INDIVIDUALES (SIN MAYORÍAS)</div><div class="mini">Cartas con puntos: ${individualCardPoints}<br>Las mayorías se calculan una sola vez sumando las cartas de los dos compañeros en el marcador del equipo.</div></div>`
  : `<div class="final-section"><div class="final-section-title">DESGLOSE DEL PUNTAJE</div><div class="mini">Cartas con puntos: ${s.cardPoints}<br>Mayoría de cartas: ${s.mostCards}<br>Mayoría de espadas: ${s.mostSpades}<br><b>Total: ${s.total} puntos</b></div></div>`;
 return `<div class="final-side"><h3>${player===0?'TÚ':isTeamMode()&&player===2?'TU COMPAÑERO':`CONTRINCANTE ${player}`}</h3><div class="muted" style="font-size:12px">${cards.length} cartas capturadas · ${s.spades} espadas</div><div class="final-total">${shownTotal} ${teamMode?'PUNTOS INDIVIDUALES':'PUNTOS'}</div>
 ${section('10 DE ORO · 2 PUNTOS C/U',tenDiamonds)}
 ${section('ASES · 1 PUNTO C/U',aces)}
 ${section('2 DE ESPADAS · PATITO · 1 PUNTO',twoSpades)}
 ${section('ESPADAS · CUENTAN PARA LA MAYORÍA (INCLUYE 7♠)',spades)}
 ${section('DEMÁS CARTAS',other)}
 ${scoreDetail}</div>`;
}
function demoCombinations(items,maxSize=2){
 const out=[];
 for(let n=1;n<=Math.min(maxSize,items.length);n++){
  const walk=(at,chosen)=>{
   if(chosen.length===n){out.push(chosen.slice());return;}
   for(let i=at;i<items.length;i++){chosen.push(items[i]);walk(i+1,chosen);chosen.pop();}
  };
  walk(0,[]);
 }
 return out;
}
function demoCardValue(c){return c.rank==='A'?'As':cardText(c)}
function demoFindPlays(hand){
 const loose=table.filter(x=>x&&x.kind!=='build'),plays=[];
 for(const hc of hand){
  if(isReservedCard(hc.id,0))continue;
  const targets=hc.rank==='A'?[1,14]:[hc.v];
  for(const group of demoCombinations(loose,3)){
   const partition=targets.map(t=>partitionIntoGroups(group,t)).find(Boolean);
   if(partition){
    const direct=group.length===1&&(hc.rank==='A'?group[0].rank==='A':group[0].v===hc.v);
    plays.push({type:direct?'LLEVADA DIRECTA':'CAPTURA POR SUMA',hand:hc,group,detail:partition.map(g=>groupEquation(g,targets.find(t=>partitionIntoGroups(group,t)))).join(' · ')});
   }
  }
  for(const group of demoCombinations(loose,2)){
   const build=findHumanBuildTarget(hc,group,hand,0,false);
   if(build){
    const reserve=build.reserve;
    plays.push({type:'FORMACIÓN',hand:hc,group,detail:`${(build.groups||[]).map(g=>groupEquation(g,build.target)).join(' · ')}. Respaldo que conservas: ${cardText(reserve)}.`,target:build.target,reserve});
   }
   const queda=findHumanBuildTarget(hc,group,hand,0,true);
   if(queda){plays.push({type:'QUEDA',hand:hc,group,detail:`Fijas ${queda.target}; juegas ${cardText(hc)} y conservas ${cardText(queda.reserve)} como respaldo.`});}
  }
 }
 const unique=new Map();
 for(const x of plays){const key=[x.type,x.hand.id,x.group.map(c=>c.id).sort().join(','),x.target||''].join('|');if(!unique.has(key))unique.set(key,x);}
 return [...unique.values()];
}
function updateDemoCoach(){
 const panel=document.getElementById('demoCoach');if(!panel)return;
 if(gameMode!=='demo'){panel.style.display='none';return;}panel.style.display='block';
 const title=document.getElementById('demoCoachTitle'),copy=document.getElementById('demoCoachText');
 document.querySelectorAll('.card.demo-glow,.card[class*="demo-play-"]').forEach(el=>{el.classList.remove('demo-glow','demo-play-0','demo-play-1','demo-play-2','demo-play-3','demo-play-4','demo-play-selected');});
 if(!gameStarted){title.textContent='Aprende jugando';copy.textContent='Pulsa Comenzar. Analizaré toda tu mano y la mesa para mostrarte las jugadas legales, las combinaciones y los respaldos disponibles.';return;}
 if(!isHumanTurn()){title.textContent='Observa la jugada del bot';copy.textContent='El contrincante está jugando. Cuando termine, volveré a revisar todas tus cartas y las opciones reales de la mesa.';return;}
 const hand=hands[0]||[],plays=demoFindPlays(hand),burlaPairs=[];
 const loose=table.filter(x=>x&&x.kind!=='build');
 for(let i=0;i<loose.length;i++)for(let j=i+1;j<loose.length;j++)if(loose[i].rank===loose[j].rank)burlaPairs.push([loose[i],loose[j]]);
 const chosen=selectedHand?hand.find(c=>c.id===selectedHand):null;
 const relevant=chosen?plays.filter(x=>x.hand.id===chosen.id):plays;
 const handColors=new Map(),tableColors=new Map();
 relevant.slice(0,5).forEach((play,index)=>{
  if(!handColors.has(play.hand.id))handColors.set(play.hand.id,index);
  play.group.forEach(c=>{if(!tableColors.has(c.id))tableColors.set(c.id,index);});
 });
 const findCard=(selector,id)=>[...document.querySelectorAll(selector)].find(e=>e.getAttribute('onclick')?.includes(`'${id}'`));
 handColors.forEach((color,id)=>{const el=findCard('#hand .card',id);if(el){el.classList.add(`demo-play-${color}`);if(chosen&&chosen.id===id)el.classList.add('demo-play-selected');}});
 tableColors.forEach((color,id)=>{const el=findCard('#table .card',id);if(el)el.classList.add(`demo-play-${color}`);});
 burlaPairs.forEach((pair,index)=>pair.forEach(c=>{const el=findCard('#table .card',c.id);if(el&&!el.classList.contains('demo-play-0'))el.classList.add(`demo-play-${index%5}`);}));
 const lines=[];
 if(relevant.length){
  const shown=relevant.slice(0,4);
  shown.forEach(x=>lines.push(`${x.type}: usa ${cardText(x.hand)} con ${x.group.map(cardText).join(' + ')}. ${x.detail}`));
  if(relevant.length>shown.length)lines.push(`Hay ${relevant.length-shown.length} combinación(es) válida(s) más; selecciona una carta iluminada para ver sus opciones.`);
 }
 if(burlaPairs.length){const pair=burlaPairs[0];lines.push(`BURLA disponible: selecciona ${cardText(pair[0])} y ${cardText(pair[1])}, y pulsa BURla. Esta acción recoge solo esa pareja.`);}
 if(!chosen){
  title.textContent=plays.length||burlaPairs.length?'Análisis de toda tu mano':'Revisemos tu mano';
  copy.textContent=lines.length?lines.join(' '):'Los colores identifican combinaciones diferentes: amarillo, celeste, verde, violeta y naranja. Las cartas con el mismo color forman una misma opción. Por ahora no encuentro una captura, formación, QUEDA o BURLA válida con las cartas actuales. Puedes elegir una carta iluminada cuando aparezca una oportunidad o dejar una carta en la mesa.';
 }else{
  title.textContent=relevant.length||burlaPairs.length?'Opciones para '+cardText(chosen):'Sin jugada válida con '+cardText(chosen);
  copy.textContent=lines.length?lines.join(' '):`Con ${cardText(chosen)} no hay captura ni formación válida ahora. Elige otra carta de tu mano; te mostraré las combinaciones que sí puedes realizar.`;
 }
}
function render(){
 document.body.classList.toggle('mode-landscape',playerCount()>2);
 document.body.classList.toggle('mode-three',playerCount()===3);
 document.body.classList.toggle('mode-four',playerCount()===4);
 document.body.classList.toggle('mode-demo',gameMode==='demo');
 document.body.classList.toggle('mode-double',gameMode==='double');
 document.body.classList.toggle('mode-teams',gameMode==='teams');
 for(let p=2;p<4;p++){const panel=document.getElementById('p'+p);if(panel){panel.style.display=playerCount()>p?'block':'none';document.getElementById('p'+p+'info').textContent=`${hands[p]?.length||0} cartas · ${captured[p]?.length||0} capturadas`;if(isTeamMode()&&p===2){document.getElementById('opponentBacks'+p).innerHTML=hands[p].map(c=>gameMode==='double'?face(c).replace('onclick="pickHand','onclick="pickOtherHand'):facePreview(c)).join('');panel.querySelector('b').textContent=gameMode==='double'?'Tu segundo puesto · segunda mano':'Tu compañero · cartas visibles';}else{document.getElementById('opponentBacks'+p).innerHTML=Array.from({length:hands[p]?.length||0},()=>'<span class="back" aria-label="Carta oculta">♠</span>').join('');panel.querySelector('b').textContent=`Contrincante ${p} · cartas ocultas`;}}}

 humanSeat=activeHumanSeat();
 const alertBox=document.getElementById('sopladaAlert');
 if(alertBox){alertBox.textContent=sopladaNotice;alertBox.classList.toggle('hidden',!sopladaNotice)}
 document.getElementById('turn').textContent=finished?'Partida terminada':!gameStarted?'Esperando partida':isHumanTurn()?'Turno: Tú':`Turno: ${playerName(turn)}`;
 document.getElementById('p0').classList.toggle('active',turn===0&&gameStarted);document.getElementById('p1').classList.toggle('active',turn===1&&gameStarted);for(let p=2;p<4;p++)if(document.getElementById('p'+p))document.getElementById('p'+p).classList.toggle('active',turn===p&&gameStarted);
 document.getElementById('p0info').textContent=`${hands[0].length} cartas · ${captured[0].length} capturadas`;document.getElementById('p1info').textContent=`${hands[1].length} cartas · ${captured[1].length} capturadas`;
 document.getElementById('p1').querySelector('b').textContent=isTeamMode()?'Contrincante 1 · cartas ocultas':'Contrincante · cartas ocultas';
 document.querySelector('#p1 .opponent-hand-label').textContent='Cartas del contrincante · boca abajo';
 document.getElementById('opponentBacks').innerHTML=Array.from({length:hands[1].length},()=>'<span class="back" aria-label="Carta oculta">♠</span>').join('');
 document.getElementById('round').textContent=`Tanda ${dealNo}`;document.getElementById('deckInfo').textContent=`Mazo: ${deck.length}`;document.getElementById('handTitle').textContent=gameMode==='double'&&humanSeat===2?'Tu segundo puesto · tu turno':'Tu mano';document.getElementById('phase').textContent=finished?'Finalizada':isHumanTurn()?'Tu turno':`Turno de ${playerName(turn)}`;
 const doubleOther=document.getElementById('doubleOtherHand');
 if(doubleOther){
  const showBoth=gameMode==='double';doubleOther.classList.toggle('hidden',!showBoth);
  if(showBoth){
   // Puesto 3 permanece SIEMPRE arriba. Sus cartas solo se pueden seleccionar
   // cuando le corresponde actuar; se operan con los botones inferiores comunes.
   document.getElementById('doubleOtherTitle').textContent=turn===2?'▶ TURNO ACTIVO · PUESTO 3':'PUESTO 3 · SEGUNDA MANO';
   document.getElementById('doubleOtherCards').innerHTML=hands[2].map(c=>face(c).replace('onclick="pickHand', 'onclick="pickOtherHand')).join('');
   document.getElementById('doubleOtherHand').classList.toggle('double-hand-active',turn===2&&!finished);
   document.getElementById('handPanel').classList.toggle('double-bottom-active',turn===0&&!finished);
   document.getElementById('doubleOtherCards').setAttribute('aria-label',turn===2?'Selecciona aquí las cartas del puesto 3':'Cartas del puesto 3');
  } else {document.getElementById('doubleOtherCards').innerHTML='';document.getElementById('doubleOtherHand').classList.remove('double-hand-active');document.getElementById('handPanel').classList.remove('double-bottom-active');}
 }
 // Puesto 1 queda SIEMPRE abajo; no se sustituye por la mano del puesto 3.
 document.getElementById('hand').innerHTML=gameMode==='double'?hands[0].map(face).join(''):hands[humanSeat].map(face).join('');
 document.getElementById('handTitle').textContent=gameMode==='double'?(turn===0?'▶ TURNO ACTIVO · PUESTO 1':'PUESTO 1 · TU MANO'):'Tu mano';
 document.getElementById('table').innerHTML=table.map(x=>x.kind==='build'?`<div class="build ${x.v===14?'point14 ':''}${selectedBuild===x.id?'selected':''}" role="button" aria-pressed="${selectedBuild===x.id}" onclick="pickBuild('${x.id}')"><strong>Formación ${x.v}</strong><div class="build-faces">${(Array.isArray(x.cards)?x.cards:((x.groups||[]).flat())).map(c=>`<span class="build-mini-card ${'♥♦'.includes(c.suit)?'red':''}"><small>${c.rank}</small><span class="suit">${c.suit}</span></span>`).join('')}</div><div class="mini">Respaldo ${isTeamMode()?(teamOf(x.owner)===0?'de tu equipo':'del equipo rival'):(x.owner===0?'tuyo':'rival')}</div>${x.queda?'<div class="mini">QUEDA · respaldo activo</div>':''}</div>`:tableFace(x)).join('');
 const pendingBuilds=isHumanTurn()?table.filter(x=>x.kind==='build'&&x.owner===humanSeat&&x.pendingOwner===humanSeat):[];
 const forcedBuild=pendingBuilds[0]||null;
 const selectedIsReserved=selectedHand!==null&&isReservedCard(selectedHand,humanSeat);
 document.getElementById('captureBtn').textContent=selectedBuild?'Quitar montada':'Llevar selección';
 const selectedBuildObj=selectedBuild?table.find(x=>x.kind==='build'&&x.id===selectedBuild):null;
 const selectedHandCard=hands[humanSeat].find(c=>c.id===selectedHand);
 const helpingPartner=!!(selectedBuildObj&&selectedHandCard&&isTeamMode()&&selectedBuildObj.owner!==humanSeat&&sameSide(selectedBuildObj.owner,humanSeat)&&canBack(selectedHandCard,selectedBuildObj.v));
 const reservedForThisBuild=!!(selectedBuildObj&&selectedBuildObj.reserveId===selectedHand&&canBack(selectedHandCard||{},selectedBuildObj.v));
 document.getElementById('captureBtn').textContent=helpingPartner?'Ayudar compañero':'Llevar selección';
 document.getElementById('captureBtn').disabled=!isHumanTurn()||selectedHand===null||(selectedIsReserved&&!reservedForThisBuild)||(selectedTable.length===0&&selectedBuild===null);
 document.getElementById('collectBuildBtn').disabled=!isHumanTurn()||!forcedBuild;
 const selectedLooseForBuild=selectedSum().filter(x=>x.kind!=='build');
 const handForBuild=hands[humanSeat].find(c=>c.id===selectedHand);
 const handTargets=handForBuild?(handForBuild.rank==='A'?[1,14]:[handForBuild.v]):[];
 const capturePartitions=handTargets.map(t=>partitionIntoGroups(selectedLooseForBuild,t)).filter(Boolean);
 const hasDirectCaptureMatch=!!(handForBuild&&selectedLooseForBuild.some(x=>handForBuild.rank==='A'?x.rank==='A':x.v===handForBuild.v));
 const canCaptureInstead=!!(handForBuild&&hasDirectCaptureMatch&&capturePartitions.some(Boolean));
 document.getElementById('buildBtn').disabled=!isHumanTurn()||selectedHand===null||selectedIsReserved||selectedTable.length===0||false /* la captura directa no debe bloquear una formación válida */;
 document.getElementById('increaseBtn').disabled=!isHumanTurn()||selectedHand===null||selectedIsReserved||selectedBuild===null;
 const increaseCard=hands[humanSeat].find(c=>c.id===selectedHand),increaseTarget=table.find(x=>x.kind==='build'&&x.id===selectedBuild);
 document.getElementById('increaseBtn').textContent=increaseCard&&increaseTarget?`Aumentar a ${increaseTarget.v+increaseCard.v}`:'Aumentar';
 document.getElementById('quedaBtn').disabled=!isHumanTurn()||selectedHand===null||selectedIsReserved||(selectedBuild===null&&selectedTable.length===0);
 document.getElementById('leaveBtn').disabled=!isHumanTurn()||selectedHand===null||selectedIsReserved||pendingBuilds.length>0;
 const selectedBurla=selectedTable.map(id=>table.find(x=>x.id===id)).filter(Boolean);const burlaPairSelected=selectedBurla.length===2&&selectedBurla[0].kind!=='build'&&selectedBurla[1].kind!=='build'&&selectedBurla[0].rank===selectedBurla[1].rank;document.getElementById('claimBtn').disabled=!isHumanTurn()||finished||!burlaPairSelected;
 const reveal=document.getElementById('playReveal');if(reveal){reveal.classList.add('hidden');reveal.innerHTML=''}
 if(selectedBuild){const chosen=table.find(x=>x.kind==='build'&&x.id===selectedBuild);if(chosen){const hc=hands[humanSeat].find(c=>c.id===selectedHand);document.getElementById('message').textContent=hc?`Montada ${chosen.v} seleccionada. ${hc.v===chosen.v?'Puedes quitarla con esta carta. ':''}${!chosen.locked&&hands[humanSeat].some(c=>c.id!==hc.id&&canBack(c,chosen.v+hc.v))?'También puedes aumentarla a '+(chosen.v+hc.v)+' y conservar respaldo.':'Para aumentarla necesitas conservar una carta del nuevo valor.'}`:`Montada ${chosen.v} seleccionada. Elige una carta igual para quitarla o una carta que puedas aumentar con respaldo.`}}
 if(forcedBuild&&!selectedBuild)document.getElementById('message').textContent=`Tienes una montada pendiente de ${forcedBuild.v}. Puedes responder a la mesa con otra captura, otra montada o un aumento. No puedes descartar una carta. Tu respaldo está reservado. Si no haces otra jugada, pulsa Recoger formación.`;
 const scoreRows=captured.map((_,p)=>({p,s:scoreBreakdown(p)}));
 if(isTeamMode()){const teamTotals=[0,1].map(t=>teamScore(t));document.getElementById('score').innerHTML=teamTotals.map((v,t)=>`<b>${teamLabel(t)}: ${finished?v.total:v.cardPoints} puntos</b>${finished?`<div class=\"mini\">Mayoría de cartas ${v.cardsBonus} · Mayoría de espadas ${v.spadesBonus}</div>`:''}`).join(' · ');}
 else document.getElementById('score').innerHTML=finished
  ? scoreRows.map(({p,s})=>`<div><b>${playerName(p)}: ${s.total} puntos</b><div class="mini">Ases ${s.aces} · 10♦ ${s.tenDiamonds} · 2♠ ${s.twoSpades} · 7♠ ${s.sevenSpades} · mayoría cartas ${s.mostCards} · mayoría espadas ${s.mostSpades}</div></div>`).join('')
  : scoreRows.map(({p,s})=>`${playerName(p)}: ${s.cardPoints} puntos`).join(' · ');
 document.getElementById('capturedPiles').innerHTML=finished
  ? `<b>ACTA FINAL · CARTAS CAPTURADAS Y PUNTOS</b>${isTeamMode()?`<div class="mini team-final-summary"><b>${teamLabel(0)}:</b> ${teamScore(0).cardPoints} cartas con puntos + ${teamScore(0).cardsBonus} mayoría de cartas + ${teamScore(0).spadesBonus} mayoría de espadas = <b>${teamScore(0).total}</b> puntos · <b>${teamLabel(1)}:</b> ${teamScore(1).cardPoints} + ${teamScore(1).cardsBonus} + ${teamScore(1).spadesBonus} = <b>${teamScore(1).total}</b> puntos.</div>`:''}<div class="final-audit">${captured.map((_,p)=>finalPileHTML(p)).join('')}</div>`
  : `<b>Cartas capturadas</b>${captured.map((cards,p)=>`<div class="pileline">${playerName(p)}: ${cards.map(c=>c.rank+c.suit).join(' · ')||'Todavía ninguna'}</div>`).join('')}`;
 if(missedCapture)document.getElementById('message').textContent='¡SOPLADA disponible! El contrincante puede reclamar la captura omitida.';
 document.getElementById('tableHint').textContent=table.length?`${table.length} cartas/construcciones en la mesa compartida. Selecciona primero una carta de tu mano y luego las de la mesa.`:'La mesa compartida está vacía.';
 updateDemoCoach();
}
function points(p){return scoreBreakdown(p).cardPoints}
function teamScore(t){
 const members=captured.filter((_,p)=>teamOf(p)===t);
 const rivals=captured.filter((_,p)=>teamOf(p)!==t);
 const all=members.flat(),opp=rivals.flat();
 const cardPoints=all.filter(c=>c.rank==='A').length+all.filter(c=>c.rank==='10'&&c.suit==='♦').length*2+all.filter(c=>c.rank==='2'&&c.suit==='♠').length;
 const cardsBonus=finished&&all.length>opp.length?3:0;
 const spades=all.filter(c=>c.suit==='♠').length,oppSpades=opp.filter(c=>c.suit==='♠').length;
 const spadesBonus=finished&&spades>oppSpades?1:0;
 return {cardPoints,cardsBonus,spadesBonus,total:cardPoints+cardsBonus+spadesBonus,cards:all.length,spades};
}
function scoreBreakdown(p){
 const own=captured[p],others=captured.filter((_,i)=>i!==p);
 const aces=own.filter(c=>c.rank==='A').length;
 const tenDiamonds=own.filter(c=>c.rank==='10'&&c.suit==='♦').length*2;
 const twoSpades=own.filter(c=>c.rank==='2'&&c.suit==='♠').length;
 // El 7 de espadas no tiene punto individual; solo cuenta para la mayoría de espadas.
 const ownSpades=own.filter(c=>c.suit==='♠').length;
 const otherSpades=others.length?Math.max(...others.map(a=>a.filter(c=>c.suit==='♠').length)):0;
 const mostCards=finished&&others.length&&own.length>Math.max(...others.map(a=>a.length))?3:0;
 const mostSpades=finished&&ownSpades>otherSpades?1:0;
 const cardPoints=aces+tenDiamonds+twoSpades;
 return {aces,tenDiamonds,twoSpades,mostCards,mostSpades,cardPoints,total:cardPoints+mostCards+mostSpades,cards:own.length,spades:ownSpades};
}
function pickOtherHand(id){if(gameMode!=='double'||turn!==2||finished){if(gameMode==='double'&&isHumanTurn())msg('Ahora juega el puesto 1. Usa las cartas de abajo; la mano de arriba queda visible.');return;}pickHand(id)}
function pickHand(id){if(!isHumanTurn()||finished)return;const activeHand=hands[humanSeat]||[];if(!activeHand.some(c=>c.id===id)){if(gameMode==='double')msg(turn===0?'Ahora juega el puesto 1. Selecciona una carta de abajo.':'Ahora juega el puesto 3. Selecciona una carta de arriba.');return;}if(isReservedCard(id,humanSeat)){msg('Esa carta está reservada para recoger tu montada pendiente; no puedes usarla en otra jugada.');return}selectedHand=selectedHand===id?null:id;render()}
function pickTable(id){
 if(!isHumanTurn()||finished)return;
 const item=table.find(x=>x.id===id);
 if(item?.kind==='build'){
  selectedBuild=id;
  // Conserva las cartas sueltas ya elegidas: pueden recogerse junto con la montada
  // si forman una combinación válida del mismo valor.
 }else{
  // La selección de la mano nunca se reemplaza automáticamente al tocar
  // una carta de la mesa. Así el jugador puede elegir una carta para montar
  // y después seleccionar cartas del mismo valor sin que el juego cambie
  // su intención a una captura por igualdad.
  selectedTable=selectedTable.includes(id)
   ?selectedTable.filter(x=>x!==id)
   :[...selectedTable,id];
  // Si ya hay una montada seleccionada, conserva esa selección para poder
  // capturar la formación junto con cartas sueltas del mismo valor.
 }
 render();
}
function pickBuild(id){if(!isHumanTurn()||finished)return;selectedBuild=selectedBuild===id?null:id;const b=table.find(x=>x.kind==='build'&&x.id===selectedBuild);if(b)msg(`Montada ${b.v} seleccionada. Puedes recogerla con una carta de valor ${b.v}${b.v===14?' (también sirve el As)':''}; las cartas sueltas seleccionadas también deben formar ese valor.`);render()}
function clearSelection(){selectedHand=null;selectedTable=[];selectedBuild=null;render()}
function handCard(p,id){let i=hands[p].findIndex(c=>c.id===id);return i<0?null:hands[p].splice(i,1)[0]}
function assistPartnerBuild(player,build,played){
 // Cooperación entre compañeros: aportar una carta del mismo valor a una
 // formación existente del compañero. No suma cartas de mesa ni crea otra
 // formación; el respaldo original y su propietario permanecen intactos.
 if(!isTeamMode()||!build||build.kind!=='build'||build.owner===player||!sameSide(build.owner,player))return false;
 if(build.queda||build.cards.length>=3){msg('Esta formación está en QUEDA o ya tiene el máximo de 3 cartas.');return false;}
 if(!canBack(played,build.v)){msg(`Para ayudar a la montada ${build.v}, necesitas una carta del mismo valor. No se suman cartas nuevas.`);return false;}
 if(typeof saveUndo==='function')saveUndo('ayudar la montada del compañero');
 const donated=handCard(player,played.id);if(!donated)return false;
 build.cards.push(donated);
 if(!Array.isArray(build.groups))build.groups=[build.cards.slice(0,-1)];
 build.groups.push([donated]);
 build.locked=false;
 log(`${playerName(player)} ayuda a su compañero: aporta ${cardText(donated)} a la montada ${build.v}; el respaldo original no cambia.`);
 msg(`¡Ayuda de equipo! ${cardText(donated)} se incorpora a la montada ${build.v}. El respaldo original permanece reservado.`);
 showPlayReveal('AYUDA DE COMPAÑERO · MONTADA '+build.v,[donated,...build.cards.filter(c=>c.id!==donated.id)],[(build.groups||[]).map(g=>g.map(cardText).join(' + ')).join(' · '),'El respaldo original permanece reservado.'],'La formación sigue en la mesa');
 return true;
}
function selectedSum(){return selectedTable.map(id=>table.find(x=>x.id===id)).filter(Boolean)}
function capture(){
 if(!isHumanTurn())return;
 if(!selectedHand)return;
 let hc=hands[humanSeat].find(c=>c.id===selectedHand); if(!hc)return;
 if(selectedBuild){
  let b=table.find(x=>x.id===selectedBuild); if(!b){msg('Selecciona una montada válida.');return}
  if(typeof isTeamMode==='function'&&isTeamMode()&&b.owner!==humanSeat&&sameSide(b.owner,humanSeat)){
   if(!assistPartnerBuild(humanSeat,b,hc))return;
   clearAfterMove();return;
  }
  // El As vale 1 o 14. Si es el respaldo de esta misma montada,
  // se permite jugarlo para recogerla; no debe bloquearse como reservado.
  if(!canBack(hc,b.v)){msg(`La montada vale ${b.v}; necesitas una carta de valor ${b.v}${b.v===14?' (el As también vale 14)':''}.`);return}
  const selectedLoose=selectedTable.map(id=>table.find(x=>x.id===id)).filter(Boolean);
  if(selectedLoose.some(x=>x.kind==='build')){msg('Selecciona una sola montada; no mezcles dos formaciones.');return}
  let selectedGroups=[];
  if(selectedLoose.length){
   selectedGroups=partitionIntoGroups(selectedLoose,b.v);
   if(!selectedGroups){msg(`Las cartas sueltas seleccionadas deben formar ${b.v} para recogerlas junto con esta montada.`);return}
  }
  if(typeof saveUndo==='function')saveUndo('tu captura de montada');
  let played=handCard(humanSeat,selectedHand);
  // La captura respeta estrictamente la selección manual del jugador.
  // No se buscan ni se incorporan otras combinaciones de la mesa por cuenta propia.
  const looseGroups=selectedGroups;
  const looseTaken=looseGroups.flat();
  captured[humanSeat].push(played,...b.cards,...looseTaken);
  table.splice(table.indexOf(b),1);
  looseTaken.forEach(x=>{const ix=table.findIndex(y=>y.id===x.id);if(ix>=0)table.splice(ix,1)});
  lastCapturer=humanSeat;
  log(`Tú capturas la montada ${b.v} con ${played.rank}${played.suit}${looseTaken.length?` y recoges también ${looseTaken.map(x=>x.rank+x.suit).join(', ')} suelta(s)`:''}.`);
  const lines=(b.groups||[b.cards]).map(g=>groupEquation(g,b.v));
  lines.push(`${cardText(played)} = ${b.v} · carta que utilizas`);
  looseGroups.forEach(g=>lines.push(`También recoges ${groupEquation(g,b.v)}`));
  showPlayReveal('TÚ · CAPTURA DE MONTADA',[played,...b.cards,...looseTaken],lines,`Capturaste ${1+b.cards.length+looseTaken.length} cartas`,b.owner);
  clearAfterMove(); return;
 }
 if(isReservedCard(selectedHand,humanSeat)){msg('Esa carta está reservada para recoger su propia formación.');return;}
 let items=selectedSum(); if(!items.length)return;
 if(items.some(x=>x.kind==='build')){msg('Selecciona una montada individualmente.');return}
 // Permite seleccionar varios grupos independientes que formen el mismo valor.
 // Ejemplo: Q+2=14 y J+3=14; un As puede llevar ambos grupos.
 let targets=hc.rank==='A'?[1,14]:[hc.v];
 let partition=null, targetUsed=null;
 // Solo se consideran las cartas que el jugador seleccionó expresamente.
 // Las cartas compatibles que quedaron sin seleccionar permanecen en la mesa.
 for(const target of targets){
  const groups=partitionIntoGroups(items,target);
  if(groups&&(!partition||groups.flat().length>partition.flat().length)){partition=groups;targetUsed=target;}
 }
 if(!partition){msg(hc.rank==='A'?'No hay cartas sueltas que puedas recoger formando 1 o 14.':'No hay cartas sueltas que formen '+hc.v+'.');return}
 if(typeof saveUndo==='function')saveUndo('tu captura');
 let played=handCard(humanSeat,selectedHand); captured[humanSeat].push(played);
 const descriptions=[];
 partition.forEach(group=>{
  descriptions.push(group.map(x=>x.rank+x.suit).join(' + '));
  group.forEach(x=>{let idx=table.findIndex(y=>y.id===x.id);if(idx>=0)captured[humanSeat].push(table.splice(idx,1)[0])});
 });
 // No se recogen formaciones automáticamente. El jugador debe seleccionar
 // expresamente la formación que desea llevar; esta ruta solo captura las
 // cartas sueltas que seleccionó en la mesa.
 const matchingBuilds=[];
 lastCapturer=humanSeat;
 log(`Tú capturas ${descriptions.join(' y ')} con ${played.rank}${played.suit}${partition.length>1?' ('+partition.length+' grupos de '+targetUsed+')':''}.`);
 const equationLines=partition.map(g=>groupEquation(g,targetUsed));
 matchingBuilds.forEach(b=>equationLines.push(`Montada ${b.v} · también capturada`));
 equationLines.push(`${cardText(played)} = ${targetUsed} · tu carta de captura`);
 const capturedCards=[played,...partition.flat(),...matchingBuilds.flatMap(b=>b.cards||[])];
 showPlayReveal('TÚ · CAPTURA', capturedCards, equationLines,`Capturaste ${capturedCards.length} cartas`,(humanSeat===0?1:0));
 clearAfterMove();
}
function collectFormation(){
 if(!isHumanTurn())return;
 // Recoger una formación pendiente solo utiliza la formación y su respaldo.
 // Las demás cartas sueltas de la mesa nunca se agregan automáticamente:
 // el jugador debe seleccionarlas expresamente en una captura independiente.
 const activeSeat=activeHumanSeat();
 const b=pendingMandatoryBuild(activeSeat);
 if(!b){msg('No tienes una formación pendiente para recoger.');return}
 const reserve=hands[activeSeat].find(c=>c.id===b.reserveId);
 if(!reserve){msg(`Error: falta la carta de respaldo de la formación ${b.v}. No se consumirá otra carta.`);return}
 if(typeof saveUndo==='function')saveUndo('recoger tu formación');
 const played=handCard(activeSeat,reserve.id);
 captured[activeSeat].push(played,...b.cards);
 const buildIndex=table.findIndex(x=>x.id===b.id);if(buildIndex>=0)table.splice(buildIndex,1);
 lastCapturer=activeSeat;
 log(`Tú recoges la formación ${b.v} con ${reserve.rank}${reserve.suit}.`);
 const lines=(b.groups||[b.cards]).map(g=>groupEquation(g,b.v));
 lines.push(`${cardText(reserve)} = ${b.v} · respaldo utilizado`);
 showPlayReveal('TÚ · RECOGES TU FORMACIÓN',[played,...b.cards],lines,`Capturaste ${1+b.cards.length} cartas`,verificationSeatForCapture(activeSeat,b.owner));
 clearAfterMove();
}

function partitionIntoGroups(items,target){
 // Cada carta se usa exactamente una vez. El As puede valer 1 o 14;
 // así 8+6 y un As independiente pueden formar dos grupos de 14.
 const groups=[],used=Array(items.length).fill(false),ordered=[...items];
 function solve(){
  const first=used.findIndex(v=>!v);if(first<0)return true;
  const current=[first];used[first]=true;
  function grow(pos,sum){
   if(sum===target){groups.push(current.map(i=>ordered[i]));if(solve())return true;groups.pop();return false}
   if(sum>target)return false;
   for(let i=pos+1;i<ordered.length;i++){
    if(used[i])continue;
    const c=ordered[i],vals=c.rank==='A'?[1,14]:[c.v];
    for(const val of vals){if(sum+val>target)continue;used[i]=true;current.push(i);if(grow(i,sum+val))return true;current.pop();used[i]=false;}
   }
   return false;
  }
  const firstCard=ordered[first],firstVals=firstCard.rank==='A'?[1,14]:[firstCard.v];
  for(const val of firstVals){if(val>target)continue;if(grow(first,val))return true}
  used[first]=false;return false;
 }
 return solve()?groups:null;
}
// Encuentra todas las combinaciones completas del valor objetivo en la mesa.
// Cada carta se usa como máximo una vez; se elige el conjunto que recoge más
// cartas y permite varias combinaciones independientes en una sola captura.
function findAllCaptureGroups(items,target){
 const cards=(items||[]).filter(x=>x&&x.kind!=='build');
 const candidates=[];
 function makeCandidates(start,sum,chosen){
  if(sum===target){candidates.push(chosen.slice());return;}
  for(let i=start;i<cards.length;i++){
   const c=cards[i],v=c.rank==='A'?1:c.v;
   if(sum+v>target)continue;
   chosen.push(c);makeCandidates(i+1,sum+v,chosen);chosen.pop();
  }
 }
 makeCandidates(0,0,[]);
 // Backtracking para escoger combinaciones disjuntas maximizando cartas capturadas.
 let best=[],bestCount=0;
 function search(start,used,chosen,count){
  if(count>bestCount){bestCount=count;best=chosen.slice();}
  for(let i=start;i<candidates.length;i++){
   const group=candidates[i];if(group.some(c=>used.has(c.id)))continue;
   group.forEach(c=>used.add(c.id));chosen.push(group);
   search(i+1,used,chosen,count+group.length);
   chosen.pop();group.forEach(c=>used.delete(c.id));
  }
 }
 search(0,new Set(),[],0);
 return bestCount?best:null;
}
function selectedRawItems(){const a=selectedSum();return a.filter(x=>x.kind!=='build')}
function commitBuild(asQueda){
 if(!isHumanTurn()||!selectedHand||!selectedTable.length){msg('Selecciona una carta de tu mano y el grupo de la mesa.');return}
 const played=hands[humanSeat].find(c=>c.id===selectedHand),items=selectedRawItems();
 if(!played||!items.length||items.length!==selectedTable.length){msg('Selecciona solamente cartas sueltas de la mesa.');return}
 // MONTAR consume la carta elegida dentro de la suma y conserva otra como respaldo.
 // QUEDA se valida por separado y nunca crea una suma nueva.
 // Si la carta jugada ya permite capturar todos los grupos seleccionados,
 // no se permite convertir esa misma jugada en una montada sin consumirla.
 const captureTargets=played.rank==='A'?[1,14]:[played.v];
 const captureGroups=captureTargets.map(t=>partitionIntoGroups(items,t)).filter(Boolean);
 const captureHasDirectMatch=items.some(x=>played.rank==='A'?(x.rank==='A'):x.v===played.v);
 // Si la selección también permite una captura directa, no se bloquea MONTAR:
 // el jugador elige explícitamente entre capturar o formar un valor mayor.
 // La validación de suma, carta jugada y respaldo sigue siendo obligatoria.
 const build=findHumanBuildTarget(played,items,hands[humanSeat],humanSeat,asQueda);
 if(!build){
  if(asQueda){msg(`No puedes declarar QUEDA: necesitas dos cartas de valor ${played.rank==='A'?'1 o 14':played.v} en tu mano; una se juega y la otra queda como respaldo.`);return;}
  const tableSum=items.reduce((a,x)=>a+x.v,0);
  const values=played.rank==='A'?[1,14]:[played.v];
  msg(`Para MONTAR, la carta seleccionada debe participar en la suma con las cartas de la mesa y debes conservar otra carta de respaldo de valor ${values.join(' o ')}.`);
  return;
 }
 const {target,groups,existingBuild,playedIncluded}=build;
 // QUEDA solo conserva una formación cuyo valor ya coincide con la carta
 // que se juega (o con el As usado como 14). No puede crear un valor nuevo
 // sumando la carta jugada a la mesa: eso es MONTAR, no QUEDA.
 const playedMatchesTarget=canBack(played,target);
 let reserve=build.reserve;
 if(asQueda){
  if(!playedMatchesTarget||playedIncluded){
   msg(`QUEDA no suma valores nuevos. La carta jugada debe ser igual al valor de la formación (${target}); para sumar cartas utiliza MONTAR.`);
   return;
  }
  reserve=hands[humanSeat].find(c=>c.id!==played.id&&!isReservedCard(c.id,humanSeat)&&canBack(c,target));
  if(!reserve){msg(`No puedes declarar QUEDA de ${target}: necesitas dos cartas de valor ${target} en tu mano. Una se juega y la otra queda como respaldo.`);return;}
 }
 if(typeof saveUndo==='function')saveUndo(asQueda?'declarar queda':'montar');
 const cards=groups.flat();
 if(playedIncluded||asQueda){
  handCard(humanSeat,played.id);
  if(asQueda)cards.push(played);
 }
 items.forEach(x=>{const i=table.findIndex(y=>y.id===x.id);if(i>=0)table.splice(i,1)});
 // Si la carta seleccionada participó en la suma, se consume; el respaldo queda en mano.
 const locked=false;
 if(existingBuild){
  existingBuild.cards.push(...cards);
  if(!Array.isArray(existingBuild.groups))existingBuild.groups=[...groups];
  else existingBuild.groups.push(...groups);
  existingBuild.locked=false;
  existingBuild.queda=existingBuild.queda||!!asQueda;
  // Mantiene un solo respaldo válido para todos los grupos del mismo valor.
 }else{
  table.push({id:'B'+(++buildSeq),kind:'build',v:target,cards,groups,owner:humanSeat,locked,queda:!!asQueda,reserveId:reserve.id,pendingOwner:humanSeat});
 }
 const groupText=groups.map(g=>g.map(c=>c.rank+c.suit).join(' + ')).join(' ; ');
 log(`Tú ${asQueda?'declaras QUEDA':'montas'} ${target}: ${groupText}${existingBuild?' (se añade a tu montada existente)':''}; respaldo ${reserve.rank}${reserve.suit}.`);
 const equationLines=groups.map(g=>groupEquation(g,target));
 equationLines.push(`${playedIncluded?cardText(played)+' participa en la formación':'Respaldo seleccionado '+cardText(played)} · respaldo vigente ${cardText(reserve)}`);
 // Montar no es recoger cartas: el narrador se reserva para capturas.
 clearAfterMove();
}
function makeBuild(){commitBuild(false)}
function declareQueda(){
 if(selectedBuild){
  const b=table.find(x=>x.id===selectedBuild),played=hands[humanSeat].find(c=>c.id===selectedHand);
  if(!b||!played)return;
  // QUEDA puede reforzar una formación propia/de equipo ya existente aunque
  // esté protegida por contener una carta con punto. No cambia el valor ni
  // permite aumentarla: exige una carta igual y un respaldo independiente.
  // La protección sigue impidiendo AUMENTAR o cambiar la formación de dueño.
  if(!sameSide(b.owner,humanSeat)){
   msg('Solo puedes declarar QUEDA sobre una formación de tu propio equipo.');return;
  }
  if(!canBack(played,b.v)){msg(`La montada vale ${b.v}; para QUEDA necesitas una carta de valor ${b.v}.`);return}
  // Si la montada ya es tuya, su respaldo vigente sigue en tu mano y
  // puede continuar respaldándola. No exijas una tercera carta igual:
  // con dos dieces, uno se agrega a la montada y el otro sigue de respaldo.
  const existingReserve=b.owner===humanSeat&&b.reserveId
    ?hands[humanSeat].find(c=>c.id===b.reserveId&&canBack(c,b.v))
    :null;
  const reserve=existingReserve||hands[humanSeat].find(c=>c.id!==played.id&&!isReservedCard(c.id,humanSeat)&&canBack(c,b.v));
  if(!reserve){msg(`Debes conservar una carta de valor ${b.v} como respaldo.`);return}
  if(reserve.id===played.id){msg('Debes dejar otra carta como respaldo de esta montada.');return}
  if(typeof saveUndo==='function')saveUndo('añadir carta a montada con queda');
  handCard(humanSeat,played.id);b.cards.push(played);b.owner=humanSeat;b.queda=true;b.reserveId=reserve.id;b.pendingOwner=humanSeat;b.locked=true;
  log(`Tú agregas ${played.rank}${played.suit} y declaras QUEDA sobre la montada ${b.v}; mantienes ${reserve.rank}${reserve.suit} como respaldo.`);
  msg(`¡QUEDA! Agregaste ${played.rank}${played.suit} a la montada ${b.v}; ${reserve.rank}${reserve.suit} sigue como respaldo.`);
  const lines=[...(b.groups||[b.cards]).map(g=>groupEquation(g,b.v)),`${cardText(played)} se agrega a la montada · respaldo ${cardText(reserve)}`];
  // Queda/aumento no es una captura: el narrador solo aparece al recoger cartas.
  clearAfterMove();return;
 }
 commitBuild(true);
}
function increaseBuild(){
 if(!isHumanTurn()||!selectedHand||!selectedBuild)return;
 let b=table.find(x=>x.kind==='build'&&x.id===selectedBuild);
 let played=hands[humanSeat].find(c=>c.id===selectedHand);
 if(!b||!played)return;
 if(isReservedCard(played.id,humanSeat)){msg('Esa carta está reservada para otra formación pendiente.');return}
  if(b.queda){msg(`Esta es una QUEDA de ${b.v}: no se puede aumentar ni cambiar de valor. Solo se recoge con una carta de valor ${b.v}.`);return}
 
 if(!Array.isArray(b.cards)||b.cards.length>=3){msg('La montada ya tiene el máximo de 3 cartas. No se puede aumentar.');return}
 const oldValue=b.v;
 const newVal=oldValue+played.v;
 const oldOwner=b.owner;
 const backing=hands[humanSeat].find(c=>c.id!==played.id&&!isReservedCard(c.id,humanSeat)&&canBack(c,newVal));
 if(!backing){msg(`Para aumentar ${b.v} con ${played.v} y formar ${newVal}, debes conservar una carta de valor ${newVal} como respaldo (el As vale 14).`);return}
 // La carta jugada pasa a formar parte de la construcción y queda visible
 // como un nuevo componente del grupo, no solo en el total interno.
 if(typeof saveUndo==='function')saveUndo('aumentar montada');
 handCard(humanSeat,played.id);
 b.cards.push(played);
 if(!Array.isArray(b.groups))b.groups=[b.cards.slice(0,-1)];
 b.groups.push([played]);
 // Si aumentas una formación rival, la nueva formación pasa a ser tuya.
 // El respaldo anterior del rival no se consume: permanece en su mano.
 b.v=newVal;
 b.owner=humanSeat;
 b.pendingOwner=humanSeat;
 b.reserveId=backing.id;
 // Una ampliación normal no convierte la formación en QUEDA.
 // Los puntos de las cartas no bloquean las formaciones ni sus aumentos.
 b.locked=false;
 log(`Tú aumentas la montada ${oldOwner===1?'del contrincante ':''}a ${newVal} con ${played.rank}${played.suit}; queda tuya y conservas ${backing.rank}${backing.suit} como respaldo.`);
 msg(`¡Formación aumentada! Ahora es tu montada de ${newVal}. Conserva ${backing.rank}${backing.suit}; el contrincante puede intentar quitártela.`);
 const lines=[`Montada anterior: ${oldValue}`,`${oldValue} + ${played.v} = ${newVal}`,`Respaldo: ${cardText(backing)}`];
 // Aumentar no es una captura: no abre el narrador de recogidas.
 clearAfterMove();
}
function leaveCard(){if(!isHumanTurn()||!selectedHand)return;if(table.some(x=>x.kind==='build'&&x.owner===humanSeat&&x.pendingOwner===humanSeat)){msg('No puedes descartar mientras tengas una montada pendiente. Responde a la mesa o recoge tu formación.');return}if(isReservedCard(selectedHand,humanSeat))return;const chosen=hands[humanSeat].find(x=>x.id===selectedHand);if(isOpeningLead()&&isPointCard(chosen)){msg('La primera carta de la mesa no puede ser un punto directo (As, 10♦ o 2♠). Elige una carta normal.');return}if(typeof saveUndo==='function')saveUndo('dejar carta');let c=handCard(humanSeat,selectedHand);const missed=table.find(x=>x.kind!=='build'&&x.rank===c.rank);table.push(c);if(missed){missedCapture={player:humanSeat,rank:c.rank,ids:[missed.id,c.id]};log(`¡SOPLADA! Dejaste ${c.rank}${c.suit} sin recoger una carta igual; el contrincante puede reclamarla.`);}else{log(`Tú dejas ${c.rank}${c.suit} en la mesa.`);}clearAfterMove()}
function resolveMandatoryBuild(player){
 const b=pendingMandatoryBuild(player);
 if(!b)return false;
 const reserve=hands[player].find(c=>c.id===b.reserveId);
 if(!reserve){log(`ERROR: falta la carta de respaldo reservada para la montada ${b.v}; no se consumió otra carta.`);return false}
 handCard(player,reserve.id);
 captured[player].push(reserve,...b.cards);
 table.splice(table.indexOf(b),1);
 lastCapturer=player;
 log(`${player===0?'Tú':'Contrincante'} recoge obligatoriamente la montada ${b.v} con ${reserve.rank}${reserve.suit}; el rival no la capturó.`);
 if(player!==0){const label=`${player===1?'CONTRINCANTE':`CONTRINCANTE ${player}`} RECOGIÓ SU MONTADA ${b.v} CON ${reserve.rank}${reserve.suit}`;msg(label);showPlayReveal(label,[reserve,...b.cards],(b.groups||[b.cards]).map(g=>groupEquation(g,b.v)).concat(`${cardText(reserve)} = ${b.v} · respaldo utilizado`),`${player===1?'Contrincante':`Contrincante ${player}`} capturó ${1+b.cards.length} cartas`,verificationSeatForCapture(player,b.owner));}
 return true;
}
function clearAfterMove(){selectedHand=null;selectedTable=[];selectedBuild=null;if(hands.every(hand=>hand.length===0)){turn=starter;render();nextDeal();return;}turn=nextPlayerIndex(humanSeat);render();if(shouldScheduleBot())scheduleBot();}
function revealCardHTML(c){return `<div class="reveal-card ${'♥♦'.includes(c.suit)?'red':''}"><small>${c.rank}</small><span class="suit">${c.suit}</span><small style="text-align:right">${c.rank}</small></div>`}
function cardText(c){return `${c.rank}${c.suit}`}
function groupEquation(group,target){return `${group.map(cardText).join(' + ')} = ${target}`}
function replayCardHTML(c){return `<div class="card ${'♥♦'.includes(c.suit)?'red':''}"><small>${c.rank}</small><span class="suit">${c.suit}</span><small style="text-align:right">${c.rank}</small></div>`}
function verificationSeatForCapture(capturerSeat,formationOwnerSeat){return Number.isInteger(formationOwnerSeat)&&formationOwnerSeat!==capturerSeat?formationOwnerSeat:nextPlayerIndex(capturerSeat)}
function showPlayReveal(label,cards,lines=[],result='Jugada realizada',verifierSeat=null){
 const box=document.getElementById('lastMoveVisual');
 if(!box)return;
 if(playRevealTimer){clearTimeout(playRevealTimer);playRevealTimer=null;}
 const safeCards=(cards||[]).filter(Boolean);
 const safeLines=(lines||[]).filter(Boolean);
 const compactLabel=(label||'JUGADA').replace(/^TÚ · /,'').replace(/^CONTRINCANTE[^·]*· /,'');
 const explanation=safeLines.join('  |  ');
 const hasVerifier=Number.isInteger(verifierSeat);
 const verifierHuman=hasVerifier&&isSeatHumanControlled(verifierSeat);
 const verifierText=hasVerifier
   ?(verifierHuman?`${playerName(verifierSeat)} · VERIFICA LA JUGADA Y TOCA PARA CONFIRMAR`:`${playerName(verifierSeat)} · VERIFICANDO LA JUGADA...`)
   :'Toca esta jugada para continuar';
 box.innerHTML=`<div class="move-toast-title">${compactLabel}</div><div class="move-toast-detail">${explanation||result}</div><div class="last-move-cards">${safeCards.map((c,i)=>replayCardHTML(c).replace('class="card ',`class="card ${i===0?'capture-used ':''}`)).join('')}</div><div class="move-toast-dismiss">${verifierText}</div>`;
 box.classList.add('show');
 box.setAttribute('role',verifierHuman||!hasVerifier?'button':'status');
 box.setAttribute('aria-label',verifierHuman?`Puesto ${verifierSeat+1} debe verificar la jugada`:hasVerifier?'El contrincante verifica la jugada':'Verificar jugada y continuar');
 playReveal={label,cards:safeCards,lines:safeLines,result,verifierSeat,verifierHuman};
 // Si quien pierde la formación es un bot, el motor verifica automáticamente.
 // Si es un puesto humano (incluido Demo), espera su toque antes de continuar.
 if(hasVerifier&&!verifierHuman){
  playRevealTimer=setTimeout(()=>{
   if(!playReveal)return;
   const detail=box.querySelector('.move-toast-dismiss');
   if(detail)detail.textContent=`${playerName(verifierSeat)} · JUGADA CORRECTA`;
   playRevealTimer=setTimeout(()=>{
    dismissPlayReveal();
    if(shouldScheduleBot()&&!botTimer)scheduleBot();
   },450);
  },850);
 }
}
function displayNextPlayReveal(){/* Las jugadas se muestran directamente sobre la mesa. */}
function dismissPlayReveal(){
 if(playRevealTimer){clearTimeout(playRevealTimer);playRevealTimer=null;}
 playReveal=null;playRevealQueue=[];
 const box=document.getElementById('lastMoveVisual');
 if(box){box.classList.remove('show');box.innerHTML='';}
}
document.addEventListener('click',function(e){
 const box=document.getElementById('lastMoveVisual');
 if(box&&box.classList.contains('show')&&box.contains(e.target)){
  // Si verifica un bot, la confirmación es automática; el capturador no puede saltársela.
  if(playReveal&&Number.isInteger(playReveal.verifierSeat)&&!playReveal.verifierHuman)return;
  dismissPlayReveal();
  if(shouldScheduleBot()&&!botTimer)scheduleBot();
 }
});
function claimSoplada(){
 if(!isHumanTurn()||finished)return;
 const pair=selectedTable.map(id=>table.find(x=>x.id===id)).filter(Boolean);
 if(pair.length!==2||pair.some(x=>!x||x.kind==='build')||pair[0].rank!==pair[1].rank){
  msg('Para hacer BURLA, selecciona exactamente dos cartas descubiertas del mismo valor. No se aceptan sumas ni formaciones.');render();return;
 }
 if(typeof saveUndo==='function')saveUndo('BURla de pareja igual');
 captured[humanSeat].push(...pair);
 pair.forEach(x=>table.splice(table.indexOf(x),1));
 lastCapturer=humanSeat;
 const stolen=pair.map(c=>c.rank+c.suit).join(' y ');
 log(`¡BURLA / SOPLADA! El puesto ${humanSeat+1} reconoció la pareja ${stolen} que seguía en la mesa y la capturó.`);
 sopladaNotice=`¡BURLA! Capturaste ${stolen}.`;
 if(missedCapture&&missedCapture.ids.every(id=>pair.some(c=>c.id===id)))missedCapture=null;
 selectedTable=[];selectedHand=null;selectedBuild=null;
 msg('¡BURLA! Capturaste exactamente las dos cartas iguales. Conservas tu turno.');
 showPlayReveal('BURLA · PAREJA IGUAL',pair,[`${cardText(pair[0])} + ${cardText(pair[1])} · mismo valor`],'Capturaste las dos cartas',(humanSeat===0?1:0));
 render();
}

function msg(t){document.getElementById('message').textContent=t}
function botTurn(){
 const p=turn,botLabel=p===1?'Contrincante':`Contrincante ${p}`;
 if((gameMode==='double'?(p===0||p===2):p===0)||p>=hands.length||finished)return;
 if(typeof saveUndo==='function')saveUndo('jugada del contrincante');
 // Recoger una montada pendiente es la jugada de este turno: no se permite
 // que el bot use otra carta inmediatamente después.
 if(resolveMandatoryBuild(p)){ // Para el bot clásico de dos jugadores: resolveMandatoryBuild(1).
  if(hands.every(hand=>hand.length===0)){turn=0;render();nextDeal();return}
  if(!hands[0].length&&hands[p].length){turn=(p+1)%hands.length;render();if(shouldScheduleBot())scheduleBot();return}
  turn=(p+1)%hands.length;render();if(shouldScheduleBot())scheduleBot();return;
 }
 let h=hands[p];
 if(!h.length){turn=(p+1)%hands.length;if(!shouldScheduleBot())nextDeal();else scheduleBot();return}
 let moved=false;
 if(missedCapture&&missedCapture.player!==p){
  const pair=missedCapture.ids.map(id=>table.find(x=>x.id===id)).filter(Boolean);
  if(pair.length===2){
   captured[p].push(...pair);pair.forEach(x=>table.splice(table.indexOf(x),1));
   lastCapturer=p;
   const stolen=`${pair[0].rank}${pair[0].suit} y ${pair[1].rank}${pair[1].suit}`;
   log(`¡JUGADA ROBADA! ${botLabel} te sopló ${stolen}.`);
   sopladaNotice=`¡JUGADA ROBADA! El contrincante te sopló ${stolen}. Esas cartas pasan a sus capturadas.`;
   const label=`¡SOPLADA! CONTRINCANTE RECLAMÓ ${stolen}`;
   msg(`${label}. Ahora juega su carta.`);
   showPlayReveal(label,pair,[`${cardText(pair[0])} + ${cardText(pair[1])} · pareja olvidada`],'El contrincante reclamó las dos cartas',humanSeat);
   missedCapture=null;
   moved=false;
  }
 }
 // Si el jugador no reclamó la soplada que dejó el bot, el bot puede recuperarla
 // cuando vuelve a jugar, igual que ocurre en la mesa real.
 if(missedCapture&&missedCapture.player===p){
  const pair=missedCapture.ids.map(id=>table.find(x=>x.id===id)).filter(Boolean);
  if(pair.length===2){
   captured[p].push(...pair);pair.forEach(x=>table.splice(table.indexOf(x),1));
   lastCapturer=p;
   const stolen=pair.map(x=>x.rank+x.suit).join(' y ');
   log(`${botLabel} recupera ${stolen}: no reclamaste la soplada en tu turno.`);
   const label=`CONTRINCANTE RECUPERA ${stolen}`;
   msg(label);showPlayReveal(label,pair,[`${cardText(pair[0])} + ${cardText(pair[1])} · pareja olvidada`],'El contrincante reclamó las dos cartas',humanSeat);
  }
  missedCapture=null;
 }
 // 1) Capturar una formación rival cuando el bot tiene el valor anunciado.
 if(!moved){
  for(const c of h){
   // Compatibilidad de dos jugadores: x.kind==='build'&&x.owner!==1&&canBack(c,x.v).
   const b=table.find(x=>x.kind==='build'&&!sameSide(x.owner,p)&&canBack(c,x.v));
   if(b){
    handCard(p,c.id);
    // El bot aplica la misma captura completa que el jugador: montada
    // objetivo + todas las combinaciones sueltas disjuntas del mismo valor.
    const looseGroups=findAllCaptureGroups(table.filter(x=>x.kind!=='build'),b.v)||[];
    const matchingLoose=looseGroups.flat();
    const taken=[c,...b.cards,...matchingLoose];
    captured[p].push(...taken); // En modo de dos jugadores equivale a captured[1].push(...taken).
    table.splice(table.indexOf(b),1);
    matchingLoose.forEach(x=>{const ix=table.indexOf(x);if(ix>=0)table.splice(ix,1)});
    lastCapturer=p;log(`${botLabel} captura la montada ${b.v} con ${c.rank}${c.suit}${matchingLoose.length?` y recoge también ${matchingLoose.map(x=>x.rank+x.suit).join(', ')} suelto`:''}.`);
    const label=`CONTRINCANTE USÓ ${c.rank}${c.suit} Y CAPTURÓ LA MONTADA ${b.v}${matchingLoose.length?` + ${matchingLoose.map(x=>x.rank+x.suit).join(' + ')}`:''}`;
    const revealLines=[...(b.groups||[b.cards]).map(g=>groupEquation(g,b.v)),...looseGroups.map(g=>groupEquation(g,b.v)),`${cardText(c)} = ${b.v} · carta utilizada`];
    msg(label);showPlayReveal(label,[c,...matchingLoose,...b.cards],revealLines,`${botLabel} recogió ${taken.length} cartas`,verificationSeatForCapture(p,b.owner));
    moved=true;break;
   }
  }
 }
 // Ayudar al compañero: aportar una carta del mismo valor a una
 // formación existente del otro puesto del equipo. No suma cartas de mesa,
 // no crea montadas nuevas y conserva el respaldo original.
 if(!moved&&typeof isTeamMode==='function'&&isTeamMode()){
  outerAssist:for(const c of h){
   if(isReservedCard(c.id,p))continue;
   const partnerBuild=table.find(x=>x.kind==='build'&&x.owner!==p&&sameSide(x.owner,p)&&Array.isArray(x.cards)&&x.cards.length<3&&canBack(c,x.v));
   if(partnerBuild){
    const donated=handCard(p,c.id);partnerBuild.cards.push(donated);
    if(!Array.isArray(partnerBuild.groups))partnerBuild.groups=[partnerBuild.cards.slice(0,-1)];
    partnerBuild.groups.push([donated]);partnerBuild.locked=false;
    log(`${botLabel} ayuda a su compañero: aporta ${cardText(donated)} a la montada ${partnerBuild.v}; conserva el respaldo original.`);
    const label=`${botLabel.toUpperCase()} AYUDA A SU COMPAÑERO CON ${cardText(donated)} EN LA MONTADA ${partnerBuild.v}`;
    msg(label);showPlayReveal(label,[donated,...partnerBuild.cards.filter(x=>x.id!==donated.id)],[(partnerBuild.groups||[]).map(g=>g.map(cardText).join(' + ')).join(' · '),'El respaldo original permanece reservado.'],'La formación sigue en la mesa');
    moved=true;break outerAssist;
   }
  }
 }
 // 2) Capturar cartas sueltas por igualdad/suma, agrupando combinaciones del mismo valor.
 if(!moved){
  outerCapture:for(const c of h){
   const singles=table.filter(x=>x.kind!=='build');
   const targets=c.rank==='A'?[1,14]:[c.v];
   for(const target of targets){
    const combos=subsets(singles).filter(a=>partitionIntoGroups(a,target));
    if(combos.length){
     const best=combos.sort((a,b)=>b.length-a.length)[0],groups=partitionIntoGroups(best,target);
     handCard(p,c.id);captured[p].push(c);
     groups.flat().forEach(x=>{const ix=table.indexOf(x);if(ix>=0)captured[p].push(table.splice(ix,1)[0])});
     lastCapturer=p;
     log(`${botLabel} captura ${groups.length} grupo(s) de ${target} con ${c.rank}${c.suit}.`);
     const takenCards=[c,...groups.flat()];
     const label=`CONTRINCANTE USÓ ${c.rank}${c.suit} Y CAPTURÓ ${groups.flat().map(x=>x.rank+x.suit).join(', ')}`;
     msg(label);showPlayReveal(label,takenCards,groups.map(g=>groupEquation(g,target)).concat(`${cardText(c)} = ${target} · carta utilizada`),`${botLabel} recogió ${takenCards.length} cartas`,humanSeat);
     moved=true;break outerCapture;
    }
   }
  }
 }
 // 3) Aumentar una montada rival no bloqueada si conserva respaldo del nuevo valor.
 if(!moved){
  for(const b of table.filter(x=>x.kind==='build'&&!x.queda&&!sameSide(x.owner,p)&&Array.isArray(x.cards)&&x.cards.length<3)){
   for(const c of h){
    
    const newValue=b.v+c.v;
    const reserve=h.find(x=>x.id!==c.id&&!isReservedCard(x.id,p)&&canBack(x,newValue));
    if(reserve){
     handCard(p,c.id);b.cards.push(c);b.groups=[...(b.groups||[b.cards.slice(0,-1)]),[c]];
     b.v=newValue;b.owner=p;b.pendingOwner=p;b.reserveId=reserve.id;b.locked=false;
     // Mensaje clásico: Contrincante aumenta tu formación a ${newValue}.
     log(`${botLabel} aumenta tu formación a ${newValue} con ${c.rank}${c.suit}; respaldo ${reserve.rank}${reserve.suit}.`);
     const label=`CONTRINCANTE USÓ ${c.rank}${c.suit} Y AUMENTÓ LA FORMACIÓN A ${newValue}`;
     msg(label); // Aumentar no captura cartas; no mostrar narrador.
     moved=true;break;
    }
   }
   if(moved)break;
  }
 }
 // 4) Crear una formación nueva a partir de cartas de mesa, usando la misma regla que el jugador.
 if(!moved){
  const singles=table.filter(x=>x.kind!=='build');
  outerBuild:for(const c of h){
   if(isReservedCard(c.id,p))continue;
   const candidateSets=subsets(singles).sort((a,b)=>b.length-a.length);
   for(const items of candidateSets){
    const build=findBuildTarget(c,items,h,p);
    if(!build)continue;
    const cards=build.groups.flat();
    // Regla de protección: el bot solo puede crear una montada de hasta 3 cartas.
    // Si la formación ya tiene 3 o más cartas, no puede ampliarla ni montarla.
    if(cards.length>3)continue;
    items.forEach(x=>{const ix=table.indexOf(x);if(ix>=0)table.splice(ix,1)});
    handCard(p,c.id);
    if(build.existingBuild){
     build.existingBuild.cards.push(...cards);
     if(!Array.isArray(build.existingBuild.groups))build.existingBuild.groups=[...build.groups];
     else build.existingBuild.groups.push(...build.groups);
     build.existingBuild.locked=false;
    }else{
     table.push({id:'B'+(++buildSeq),kind:'build',v:build.target,cards,groups:build.groups,owner:p,locked:false,queda:false,reserveId:build.reserve.id,pendingOwner:p});
    }
    // Mensaje original de dos jugadores: Contrincante monta ${build.target}.
    log(`${botLabel} monta ${build.target}: ${build.groups.map(g=>g.map(x=>x.rank+x.suit).join(' + ')).join(' ; ')}${build.existingBuild?' (añade a su montada existente)':''}; respaldo ${build.reserve.rank}${build.reserve.suit}.`);
    const label=`CONTRINCANTE USÓ ${c.rank}${c.suit} Y FORMÓ UNA MONTADA DE ${build.target}`;
    msg(label); // Montada del bot: no es una captura.
    moved=true;break outerBuild;
   }
  }
 }
 // 5) Si no tiene captura ni formación válida, deja una carta.
 if(!moved){
  const available=h.filter(x=>!isReservedCard(x.id,p));
  let c=null;
  
  c=c||available.find(x=>!isPointCard(x))||available[0]||h[0];
  const missed=table.find(x=>x.kind!=='build'&&x.rank===c.rank);
  handCard(p,c.id);table.push(c);
  if(missed){
   missedCapture={player:p,rank:c.rank,ids:[missed.id,c.id]};
   log(`¡SOPLADA DISPONIBLE! ${botLabel} dejó ${c.rank}${c.suit} junto a otra igual sin recogerlas; puedes reclamar ambas con BURla.`);
   sopladaNotice=`¡OPORTUNIDAD DE SOPLADA! El contrincante dejó ${c.rank}${c.suit} sin recoger la igual. Pulsa BURla para reclamar las dos.`;
   msg(`${botLabel} olvidó recoger ${c.rank}${c.suit}. ¡Puedes soplarle la jugada!`);
  }else{
   log(`${botLabel} deja ${c.rank}${c.suit} en la mesa.`);
   msg(`JUGADA DEL CONTRINCANTE: dejó ${c.rank}${c.suit} en la mesa.`);
  }
  // Descarte del bot: no mostrar narrador de captura.
 }
 if(hands.every(hand=>hand.length===0)){turn=0;render();nextDeal();return}
 if(!hands[0].length&&hands[p].length){turn=(p+1)%hands.length;render();if(shouldScheduleBot())scheduleBot();return}
 turn=(p+1)%hands.length;
 render();
 if(shouldScheduleBot())scheduleBot();
}
function subsets(arr){let out=[];for(let mask=1;mask<(1<<arr.length);mask++){let a=arr.filter((x,i)=>mask>>i&1);out.push(a)}return out}
function endGame(){
 if(lastCapturer!==null&&table.length){
  for(const x of table){if(x.kind==='build')captured[lastCapturer].push(...x.cards);else captured[lastCapturer].push(x)}
  table=[];
 }
 finished=true;
 document.querySelectorAll('.screen-game').forEach(el=>el.style.display='none');document.getElementById('resultsScreen').style.display='block';document.getElementById('newGameResult').style.display='flex';
 if(isTeamMode()){const totals=[0,1].map(t=>teamScore(t).total);const max=Math.max(...totals),winners=totals.map((v,i)=>v===max?i:-1).filter(i=>i>=0);document.getElementById('scoreStatus').textContent=winners.length>1?'Empate':winners[0]===0?'¡Ganó tu equipo!':'Ganó el equipo rival';log(winners.length>1?'La partida terminó empatada.':winners[0]===0?'¡Ganó tu equipo!':'Ganó el equipo rival.');}
 else{const totals=captured.map((_,p)=>scoreBreakdown(p).total),max=Math.max(...totals),winners=totals.map((v,i)=>v===max?i:-1).filter(i=>i>=0);document.getElementById('scoreStatus').textContent=winners.length>1?'Empate':winners[0]===0?'Ganaste':playerName(winners[0])+' ganó';log(winners.length>1?'La partida terminó empatada.':winners[0]===0?'¡Ganaste la partida!':playerName(winners[0])+' ganó la partida.');}
 const humanWon=isTeamMode()?teamScore(0).total>teamScore(1).total:scoreBreakdown(0).total>Math.max(...captured.slice(1).map((_,i)=>scoreBreakdown(i+1).total));
 const tie=isTeamMode()?teamScore(0).total===teamScore(1).total:(()=>{const totals=captured.map((_,p)=>scoreBreakdown(p).total);return totals.every(v=>v===totals[0]);})();
 const action=document.getElementById('newGameResult');
 if(action){
  if(humanWon||tie){action.innerHTML=`<div style="width:100%;text-align:center;margin-bottom:6px">${tie?'La partida terminó empatada.':'El bot solicita revancha.'} ¿Aceptas?</div><button class="primary" id="rematchBtn" onclick="requestRematch()">Aceptar revancha</button><button id="declineRematchBtn" onclick="declineRematch()">Ahora no</button>`;}
  else{action.innerHTML='<div style="width:100%;text-align:center;margin-bottom:6px">Perdiste. Puedes pedirle revancha al bot.</div><button class="primary" id="rematchBtn" onclick="requestRematch()">Pedir revancha</button><button id="declineRematchBtn" onclick="declineRematch()">Ahora no</button>';}
 }
 msg('Partida terminada. Puedes solicitar o aceptar una revancha.');
 render();
}
updateUndoButton();render();
