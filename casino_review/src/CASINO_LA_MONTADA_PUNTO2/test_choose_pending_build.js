const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const pendingFn=html.match(/function pendingMandatoryBuild\(player,preferredId=null\)\{[\s\S]*?\n\}/)?.[0];
if(!pendingFn)throw new Error('No se encontró pendingMandatoryBuild');
const vm=require('vm');
const state={table:[
 {id:'B12',kind:'build',owner:0,pendingOwner:0,v:12},
 {id:'B10',kind:'build',owner:0,pendingOwner:0,v:10}
]};
vm.createContext(state);vm.runInContext(pendingFn,state);
if(state.pendingMandatoryBuild(0,'B10')?.v!==10)throw new Error('No prioriza la montada 10 seleccionada');
if(state.pendingMandatoryBuild(0,null)?.v!==12)throw new Error('No conserva la primera opción cuando no hay selección');
const checks=[
 ['La función admite una formación preferida', /function pendingMandatoryBuild\(player,preferredId=null\)/.test(html)],
 ['La formación seleccionada tiene prioridad', /pending\.find\(x=>x\.id===preferredId\)/.test(html)],
 ['Recoger formación usa la selección actual del jugador', /const b=pendingMandatoryBuild\(activeSeat,selectedBuild\)/.test(html)],
 ['El botón identifica el valor de la formación elegida', /collectBuildBtn'\)\.textContent=forcedBuild\?`Recoger formación \$\{forcedBuild\.v\}`/.test(html)],
 ['Si no hay selección, conserva una opción de respaldo', /\|\|pending\[0\]\|\|null/.test(html)]
];
let failed=0; for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}
if(failed)process.exit(1);
