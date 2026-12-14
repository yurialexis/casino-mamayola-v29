const fs=require('fs');
const s=fs.readFileSync('worker/index.js','utf8');
const checks=[
 ['acciones exigen ID único',s.includes('if (!actionId)')],
 ['acciones duplicadas reciben ACK sin retransmitirse',s.includes('find(a=>a.actionId===actionId)')&&s.includes('duplicate:true,actionNo:prior.actionNo')],
 ['se conserva el ID de turno en cada acción',s.includes('turnId:this.room.turnClock.turnId')],
 ['estado público separado de manos privadas',s.includes('const publicState=msg.publicState')&&s.includes('const privateStates=msg.privateStates')],
 ['cada puesto recibe solo su estado privado',s.includes('privateStates[String(peerMember.seat)]??null')],
 ['se limita el tamaño del estado',s.includes('encoded.length>180000')]
];
for(const [name,ok] of checks){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1;}
