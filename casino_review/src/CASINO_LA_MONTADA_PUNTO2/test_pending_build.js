const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const checks=[
 ['Hay botón separado para recoger la formación pendiente', /id="collectBuildBtn" onclick="collectFormation\(\)"/.test(html)],
 ['Las acciones de captura y montar no quedan bloqueadas por tener una formación pendiente', /document\.getElementById\('buildBtn'\)\.disabled=!isHumanTurn\(\)\|\|selectedHand===null/.test(html)],
 ['Descartar sigue bloqueado mientras exista una formación pendiente', /pendingBuilds\.length>0/.test(html) && /No puedes descartar mientras tengas una montada pendiente/.test(html)],
 ['El respaldo reservado no se puede seleccionar para otra jugada', /isReservedCard\(id,humanSeat\)/.test(html)],
 ['La formación pendiente puede recogerse explícitamente', /function collectFormation\(\)/.test(html) && /const activeSeat=activeHumanSeat\(\);\s*const b=pendingMandatoryBuild\(activeSeat,selectedBuild\)/.test(html) && /const looseGroups=findAllCaptureGroups\(table\.filter\(x=>x\.kind!=='build'\),b\.v\)\|\|\[\]/.test(html) && /captured\[activeSeat\]\.push\(played,\.\.\.b\.cards,\.\.\.looseTaken\)/.test(html)],
 ['Las montadas nuevas reservan una carta de respaldo', /reserveId:reserve\.id,pendingOwner:humanSeat/.test(html)],
 ['El bot conserva su resolución de montadas pendientes', /resolveMandatoryBuild\(1\)/.test(html)]
];
let failed=0; for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}
if(failed)process.exit(1);
