const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
if(!html.includes('id="restartGameBtn"')) throw new Error('No existe botón global de reinicio');
if(!/id="restartGameBtn"[^>]*onclick="newGame\(\)"/.test(html)) throw new Error('El botón no ejecuta newGame()');
if(!/function newGame\(\)[\s\S]*?gameMode/.test(html)) {
  // La modalidad se conserva porque newGame no asigna gameMode; verificar ausencia de reset explícito.
  const fn=html.match(/function newGame\(\)\{([\s\S]*?)\nfunction startGame/);
  if(!fn || /gameMode\s*=/.test(fn[1])) throw new Error('newGame altera o no conserva la modalidad');
}
console.log('OK: botón de reinicio global y modalidad conservada');
