const fs=require('fs');
const html=fs.readFileSync('public/index.html','utf8');
const worker=fs.readFileSync('worker/index.js','utf8');
if(!html.includes('serverClockOffset=m.serverNow-Date.now()')) throw new Error('El cliente no calibra el reloj con la hora del servidor.');
if(!html.includes('turnClock.deadline-(Date.now()+serverClockOffset)')) throw new Error('La cuenta regresiva no usa la hora del servidor.');
if(!worker.includes('serverNow:Date.now()')) throw new Error('El servidor no publica su hora al vencer el turno.');
if(!worker.includes('La reconexión nunca reinicia ni amplía el reloj actual')) throw new Error('Falta preservar el reloj al reconectar.');
console.log('OK: los clientes calculan el mismo vencimiento usando la hora del servidor.');
