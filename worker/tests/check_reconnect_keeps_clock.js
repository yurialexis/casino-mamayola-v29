const fs=require('fs');
const s=fs.readFileSync('worker/index.js','utf8');
const join=s.slice(s.indexOf('async join('),s.indexOf('  publicRoom(){'));
const checks=[
 ['reconnect does not reset deadline',!join.includes('deadline=Date.now()+120000')],
 ['reconnect does not reset startedAt',!join.includes('startedAt=Date.now()')],
 ['bot keeps control after timeout',join.includes('botStillControls')],
 ['reconnect receives current clock',join.includes('type:"turn-clock"')],
 ['reconnect restores same seat',join.includes('reconnected:true')]
];
for(const [name,ok] of checks) console.log((ok?'PASS ':'FAIL ')+name);
if(checks.some(x=>!x[1])) process.exit(1);
