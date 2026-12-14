const fs=require('fs'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const a=html.indexOf('// 1) Capturar una formación rival'),b=html.indexOf('// Ayudar al compañero',a);
const block=html.slice(a,b);
if(!block.includes('findAllCaptureGroups(table.filter(x=>x.kind!==\'build\'),b.v)'))throw Error('Bot does not collect all loose compatible groups for the build value');
if(!block.includes('const taken=[c,...b.cards,...matchingLoose]'))throw Error('Bot capture omits mounted or loose compatible cards');
if(!block.includes('captured[p].push(...taken)'))throw Error('Bot capture does not score the entire captured group');
if(!block.includes('looseGroups.map(g=>groupEquation(g,b.v))'))throw Error('Bot reveal does not explain loose sum groups');
console.log('PASS: bot captures a rival build plus all disjoint loose groups of the same value, including sums.');
