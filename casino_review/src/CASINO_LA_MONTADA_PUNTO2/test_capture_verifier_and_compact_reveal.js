const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function showPlayReveal\([\s\S]*?\n}/);
if(!fn)throw Error('showPlayReveal missing');
const body=fn[0];
for(const token of ['verifierSeat','isSeatHumanControlled(verifierSeat)','VERIFICA LA JUGADA Y TOCA PARA CONFIRMAR','VERIFICANDO LA JUGADA','JUGADA CORRECTA'])
  if(!body.includes(token))throw Error('Missing verifier behavior: '+token);
if(!html.includes("showPlayReveal('TÚ · CAPTURA DE MONTADA',[played,...b.cards,...looseTaken],lines,`Capturaste ${1+b.cards.length+looseTaken.length} cartas`,b.owner)"))
  throw Error('Human capture of a build must assign verification to the build owner');
if(!html.includes('`${botLabel} recogió ${taken.length} cartas`,verificationSeatForCapture(p,b.owner)'))
  throw Error('Bot capture of a build must assign verification to its owner, or the opponent when capturing its own build');
if(!html.includes('verificationSeatForCapture(activeSeat,b.owner)'))
  throw Error('Human collection of own formation must be verified by the bot opponent');
if(!html.includes('function verificationSeatForCapture(capturerSeat,formationOwnerSeat){return Number.isInteger(formationOwnerSeat)&&formationOwnerSeat!==capturerSeat?formationOwnerSeat:nextPlayerIndex(capturerSeat)}'))
  throw Error('Verification must never be assigned to the capturing seat when it owns the formation');
if(!html.includes('if(playReveal&&Number.isInteger(playReveal.verifierSeat)&&!playReveal.verifierHuman)return;'))
  throw Error('Capturing player must not dismiss a bot-owned verification');
const css=html.slice(html.lastIndexOf('<style id="verification-compact-fix">'));
for(const token of ['animation:verificationFade','width:34px!important','height:50px!important','animation:none!important','@keyframes verificationFade{from{opacity:.75}to{opacity:1}}'])
  if(!css.includes(token))throw Error('Missing compact/no-pop visual rule: '+token);
if(css.includes('scale(')||css.includes('translateY('))throw Error('Verification overlay must not jump/scale during opening');
console.log('PASS: formation owner verifies; bot verification is automatic; compact vertical cards open without minimize/pop animation.');
