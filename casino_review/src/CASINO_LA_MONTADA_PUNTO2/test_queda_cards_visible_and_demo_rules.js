const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const renderLine = script.split('\n').find(line => line.includes("document.getElementById('table').innerHTML="));
if (!renderLine || !renderLine.includes('(Array.isArray(x.cards)?x.cards:((x.groups||[]).flat()))')) {
  throw new Error('La mesa no representa todas las cartas canónicas de la formación (incluida la carta jugada en QUEDA).');
}
if (!html.includes('id="demoRulesControls"') || !html.includes('onclick="openRules()"') || !html.includes('id="rulesModal"')) {
  throw new Error('Falta el acceso a las reglas del juego desde Demo.');
}
if (!script.includes("document.getElementById('demoRulesControls').style.display=mode==='demo'?'block':'none'")) {
  throw new Error('El acceso a las reglas no está limitado a la modalidad Demo.');
}
if (!html.includes('La jugada permanece visible hasta la siguiente acción o el reinicio')) {
  throw new Error('La visualización de la última jugada no está configurada para permanecer visible.');
}
console.log('PASS: las formaciones renderizan todas sus cartas, el acceso a reglas aparece en Demo y la última jugada permanece visible.');
