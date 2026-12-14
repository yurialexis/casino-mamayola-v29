from pathlib import Path
p=Path('/mnt/data/mamayola_v2_base/index.html')
s=p.read_text()
# Add multi-color coach highlights
s=s.replace("#demoCoach .coach-points{font-size:11px;line-height:1.5;margin-top:8px;color:#e6eee7}","#demoCoach .coach-points{font-size:11px;line-height:1.5;margin-top:8px;color:#e6eee7}\n/* DEMO: cada combinación legal recibe un color propio. */\n.card.demo-play-0{outline:3px solid #f4c542!important;box-shadow:0 0 0 4px #f4c54255!important}\n.card.demo-play-1{outline:3px solid #42c5f5!important;box-shadow:0 0 0 4px #42c5f555!important}\n.card.demo-play-2{outline:3px solid #55d68b!important;box-shadow:0 0 0 4px #55d68b55!important}\n.card.demo-play-3{outline:3px solid #d58bff!important;box-shadow:0 0 0 4px #d58bff55!important}\n.card.demo-play-4{outline:3px solid #ff9875!important;box-shadow:0 0 0 4px #ff987555!important}\n.card.demo-play-selected{filter:brightness(1.12);transform:translateY(-4px)!important;border:3px solid #fff!important}")
# Replace results action row with dedicated dynamic controls
s=s.replace('<div class="row screen-results" id="newGameResult" style="justify-content:center"><button class="primary" onclick="newGame()">Nueva partida</button></div>', '<div class="row screen-results" id="newGameResult" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="primary" id="rematchBtn" onclick="requestRematch()">Pedir revancha</button><button id="declineRematchBtn" onclick="declineRematch()">Ahora no</button></div>')
# Global rematch state
s=s.replace("let gameMode='two',openingCardPlaced=false,humanSeat=0;", "let gameMode='two',openingCardPlaced=false,humanSeat=0;\nlet seriesStarter=null,rematchPending=false;")
# Ensure newGame clears rematch prompt state but does not reset series starter
# update newGame function end by replacing initial state assignment to retain starter separately
# Add rematch handlers before startGame
needle="function startGame(){if(gameStarted)return;"
insert="""function requestRematch(){
 if(!finished)return;
 rematchPending=true;
 log('Solicitaste una revancha. El bot acepta jugar otra partida.');
 startRematch();
}
function declineRematch(){
 rematchPending=false;
 document.getElementById('newGameResult').innerHTML='<button class=\"primary\" onclick=\"newGame()\">Volver al menú</button>';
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
function startGame(){if(gameStarted)return;"""
s=s.replace(needle,insert)
# chooseCoin captures first starter for a series
s=s.replace("function chooseCoin(){if(gameStarted)return;starter=Math.floor(Math.random()*playerCount());turn=starter;", "function chooseCoin(){if(gameStarted)return;starter=Math.floor(Math.random()*playerCount());seriesStarter=starter;turn=starter;")
# Add dynamic outcome and revancha UI in endGame before msg/render
old=" msg('Partida terminada.');\n render();\n}"
new=""" const humanWon=isTeamMode()?teamScore(0).total>teamScore(1).total:scoreBreakdown(0).total>Math.max(...captured.slice(1).map((_,i)=>scoreBreakdown(i+1).total));
 const tie=isTeamMode()?teamScore(0).total===teamScore(1).total:(()=>{const totals=captured.map((_,p)=>scoreBreakdown(p).total);return totals.every(v=>v===totals[0]);})();
 const action=document.getElementById('newGameResult');
 if(action){
  if(humanWon||tie){action.innerHTML=`<div style=\"width:100%;text-align:center;margin-bottom:6px\">${tie?'La partida terminó empatada.':'El bot solicita revancha.'} ¿Aceptas?</div><button class=\"primary\" id=\"rematchBtn\" onclick=\"requestRematch()\">Aceptar revancha</button><button id=\"declineRematchBtn\" onclick=\"declineRematch()\">Ahora no</button>`;}
  else{action.innerHTML='<div style=\"width:100%;text-align:center;margin-bottom:6px\">Perdiste. Puedes pedirle revancha al bot.</div><button class=\"primary\" id=\"rematchBtn\" onclick=\"requestRematch()\">Pedir revancha</button><button id=\"declineRematchBtn\" onclick=\"declineRematch()\">Ahora no</button>';}
 }
 msg('Partida terminada. Puedes solicitar o aceptar una revancha.');
 render();
}"""
if old not in s: raise SystemExit('endGame anchor missing')
s=s.replace(old,new)
# update coach: remove old demo glow classes and assign colors by legal play index
s=s.replace("document.querySelectorAll('.card.demo-glow').forEach(el=>el.classList.remove('demo-glow'));", "document.querySelectorAll('.card.demo-glow,.card[class*=\"demo-play-\"]').forEach(el=>{el.classList.remove('demo-glow','demo-play-0','demo-play-1','demo-play-2','demo-play-3','demo-play-4','demo-play-selected');});")
old=""" const glowHand=new Set(),glowTable=new Set();
 plays.forEach(x=>{glowHand.add(x.hand.id);x.group.forEach(c=>glowTable.add(c.id));});
 burlaPairs.forEach(pair=>pair.forEach(c=>glowTable.add(c.id)));
 hand.forEach(c=>{if(glowHand.has(c.id)){const el=[...document.querySelectorAll('#hand .card')].find(e=>e.getAttribute('onclick')===`pickHand('${c.id}')`);if(el)el.classList.add('demo-glow');}});
 loose.forEach(c=>{if(glowTable.has(c.id)){const el=[...document.querySelectorAll('#table .card')].find(e=>e.getAttribute('onclick')===`pickTable('${c.id}')`);if(el)el.classList.add('demo-glow');}});
 const chosen=selectedHand?hand.find(c=>c.id===selectedHand):null;
 const relevant=chosen?plays.filter(x=>x.hand.id===chosen.id):plays;"""
new=""" const chosen=selectedHand?hand.find(c=>c.id===selectedHand):null;
 const relevant=chosen?plays.filter(x=>x.hand.id===chosen.id):plays;
 const handColors=new Map(),tableColors=new Map();
 relevant.slice(0,5).forEach((play,index)=>{
  if(!handColors.has(play.hand.id))handColors.set(play.hand.id,index);
  play.group.forEach(c=>{if(!tableColors.has(c.id))tableColors.set(c.id,index);});
 });
 const findCard=(selector,id)=>[...document.querySelectorAll(selector)].find(e=>e.getAttribute('onclick')?.includes(`'${id}'`));
 handColors.forEach((color,id)=>{const el=findCard('#hand .card',id);if(el){el.classList.add(`demo-play-${color}`);if(chosen&&chosen.id===id)el.classList.add('demo-play-selected');}});
 tableColors.forEach((color,id)=>{const el=findCard('#table .card',id);if(el)el.classList.add(`demo-play-${color}`);});
 burlaPairs.forEach((pair,index)=>pair.forEach(c=>{const el=findCard('#table .card',c.id);if(el&&!el.classList.contains('demo-play-0'))el.classList.add(`demo-play-${index%5}`);}));"""
if old not in s: raise SystemExit('coach anchor missing')
s=s.replace(old,new)
# update coach wording to explain color coding
s=s.replace("'Analizaré toda tu mano y la mesa para mostrarte las jugadas legales, las combinaciones y los respaldos disponibles.'", "'Analizaré toda tu mano y la mesa. Cada combinación posible tendrá un color distinto; las cartas con el mismo color pertenecen a esa jugada.'")
s=s.replace("'Por ahora no encuentro una captura, formación, QUEDA o BURLA válida con las cartas actuales.", "'Los colores identifican combinaciones diferentes: amarillo, celeste, verde, violeta y naranja. Las cartas con el mismo color forman una misma opción. Por ahora no encuentro una captura, formación, QUEDA o BURLA válida con las cartas actuales.")
p.write_text(s)
