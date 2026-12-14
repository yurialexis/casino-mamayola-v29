const fs=require('fs'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const captureActions=['capture','collectFormation','claimSoplada'];
for(const name of captureActions){const re=new RegExp('function '+name+'\\([\\s\\S]*?\\n}');const m=html.match(re);if(!m||!m[0].includes('showPlayReveal('))throw Error('Capture action missing on-table explanation: '+name);}
if(html.includes('id="moveReplay"'))throw Error('Unwanted full-screen replay modal remains');
if(!html.includes('id="lastMoveVisual"')||!html.includes('function showPlayReveal('))throw Error('Inline table move display is missing');
if(!html.includes('last-move-cards')||!html.includes('function groupEquation(group,target)'))throw Error('Cards or equation display is missing');
if(!html.includes('Toca esta jugada para continuar')||!html.includes('verifierSeat'))throw Error('Inline move display must retain verification ownership and wait for confirmation');
const leave=html.match(/function leaveCard\([^\n]*/);if(!leave||leave[0].includes('showPlayReveal('))throw Error('Discard should not show a capture explanation');
const build=html.match(/function commitBuild\([\s\S]*?\nfunction makeBuild/);if(!build||build[0].includes('showPlayReveal('))throw Error('Building should not show a capture explanation');
console.log('PASS: capture explanation appears inline on the table; no full-screen modal; verification ownership is retained.');
