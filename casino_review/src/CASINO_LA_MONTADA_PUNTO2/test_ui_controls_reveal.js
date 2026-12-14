const fs=require('fs'),html=fs.readFileSync(__dirname+'/index.html','utf8');
if(!html.includes('class="action-strip"'))throw Error('Compact action grid missing');
if(!html.includes('grid-template-columns:repeat(4,minmax(0,1fr))')||!html.includes('overflow:visible'))throw Error('Actions must remain visible in a compact four-column grid without horizontal scrolling');
if(!html.includes('id="claimBtn"')||!html.includes('onclick="claimSoplada()"'))throw Error('BURla button missing');
if(!html.includes('id="playReveal"'))throw Error('Opponent play reveal panel missing');
if(!html.includes("selectedBuild?'Quitar montada':'Llevar selección'"))throw Error('Quitar montada action label missing');
console.log('PASS: compact visible action grid, BURla action, opponent reveal, and Quitar montada label.');
