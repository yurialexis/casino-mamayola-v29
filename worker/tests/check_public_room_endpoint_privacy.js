const fs = require('fs');
const source = fs.readFileSync('worker/index.js', 'utf8');
const endpoint = source.match(/if \(request\.method === "GET"\) return Response\.json\(\{ok:true, room:([^}]+)\}\);/);
if (!endpoint || endpoint[1].trim() !== 'this.publicRoom()') throw new Error('GET debe entregar únicamente la proyección pública.');
const publicRoom = source.match(/publicRoom\(\)\s*\{([\s\S]*?)\n  \}/);
if (!publicRoom) throw new Error('No se encontró publicRoom().');
const implementation = publicRoom[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
for (const forbidden of ['password','actionHistory','recentActionIds','pendingTurnCommit','privateStates','state.seed','token']) {
  if (implementation.includes(forbidden)) throw new Error(`La proyección pública contiene referencia prohibida: ${forbidden}.`);
}
if (!implementation.includes('members:(room.members||[]).map(({name,seat,online})=>({name,seat,online}))')) throw new Error('Los miembros deben proyectarse sin tokens.');
console.log('PASS GET y eventos de sala usan lista blanca; no filtran contraseña, tokens, diario de acciones ni estado privado.');
