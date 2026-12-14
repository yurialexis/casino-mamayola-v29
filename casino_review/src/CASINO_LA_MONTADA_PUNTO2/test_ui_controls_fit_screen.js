const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
if(!html.includes('.action-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))'))throw Error('Compact piano controls must use a four-column grid');
if(!html.includes('overflow:visible'))throw Error('Action controls must not require horizontal scrolling');
if(!html.includes('min-width:0;min-height:48px'))throw Error('Action buttons must shrink to fit the phone width');
for(const id of ['captureBtn','collectBuildBtn','buildBtn','increaseBtn','quedaBtn','leaveBtn','claimBtn'])if(!html.includes(`id="${id}"`))throw Error(`Missing action ${id}`);
if(!html.includes("selectedBuild?'Quitar montada':'Llevar selección'"))throw Error('Quitar montada action missing');
console.log('PASS: compact mobile four-column piano controls fit screen without horizontal scrolling; all actions retained.');
