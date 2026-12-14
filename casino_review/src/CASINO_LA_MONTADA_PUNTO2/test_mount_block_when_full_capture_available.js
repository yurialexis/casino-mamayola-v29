const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const commit=html.match(/function commitBuild\(asQueda\)\{[\s\S]*?\n\}/)[0];
const render=html.match(/function render\(\)\{[\s\S]*?\n\}/)[0];
if(!commit.includes('if(!asQueda&&items.length>1)'))throw Error('commitBuild must retain direct-capture priority when multiple table cards are selected');
if(!commit.includes('para montar elige solo el grupo que forma la suma'))throw Error('multi-card capture priority message missing');
if(!render.includes('selectedTable.length>1&&canCaptureInstead'))throw Error('Mount button must preserve priority only for multi-card direct captures');
if(!render.includes('hasDirectCaptureMatch')||!render.includes('selectedLooseForBuild.some'))throw Error('UI guard must use the same full-capture condition');
console.log('PASS mount preserves direct-capture priority for multi-card selections while allowing a single equal-card sum');
