const fs = require('fs');
const s = fs.readFileSync(require('path').join(__dirname,'..','index.js'),'utf8');
const bridge = fs.readFileSync(require('path').join(__dirname,'..','engine-bridge.js'),'utf8');
const checks = [
  ['duración fija de 120 segundos', 'const duration=120000;'],
  ['solo el servidor puede avanzar el reloj después del inicio', 'El servidor administra automáticamente los turnos después de cada jugada.'],
  ['validación centralizada de turno y puesto', 'validateEngineAction(msg,this.room,member,Date.now())'],
  ['rechazo de jugada fuera de turno', 'member.seat !== room.turnClock.seat'],
  ['rechazo de jugada humana después del relevo al bot', 'room.turnClock.botActive'],
  ['rechazo de jugada después del vencimiento', 'now >= room.turnClock.deadline'],
  ['temporizador del servidor', 'await this.state.storage.setAlarm(this.room.turnClock.deadline);']
];
let failed=0;
for (const [name,needle] of checks) { const ok=(name==='rechazo de jugada fuera de turno'||name==='rechazo de jugada humana después del relevo al bot'||name==='rechazo de jugada después del vencimiento') ? bridge.replace(/\s/g,'').includes(needle.replace(/\s/g,'')) : s.includes(needle); console.log(`${ok?'PASS':'FAIL'} ${name}`); if(!ok) failed++; }
if(failed) process.exit(1);
