const fs = require('fs');
const s = fs.readFileSync('casino_review/src/CASINO_LA_MONTADA_PUNTO2/index.html','utf8');
const checks = [
  ['human increase rejects QUEDA', /if\(b\.queda\)\{msg\(`Esta es una QUEDA/.test(s)],
  ['bot rival increase excludes QUEDA', /x=>x\.kind==='build'&&!x\.queda&&!sameSide\(x\.owner,p\)/.test(s)],
  ['new bot builds explicitly are not QUEDA', /queda:false,reserveId:build\.reserve\.id/.test(s)],
  ['normal bot increase does not set QUEDA', /b\.v=newValue;b\.owner=p;b\.pendingOwner=p;b\.reserveId=reserve\.id;b\.locked=false/.test(s)]
];
for (const [name,ok] of checks) { console.log((ok?'PASS ':'FAIL ')+name); if(!ok) process.exitCode=1; }
