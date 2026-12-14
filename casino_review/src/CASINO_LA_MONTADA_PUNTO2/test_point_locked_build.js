const fs=require('fs');const html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function increaseBuild\(\)\{[\s\S]*?\n\}/)[0];
if(/isProtectedBuildCard|containsProtectedBuildCard/.test(fn))throw Error('Una carta de punto todavía bloquea el aumento');
if(!fn.includes('b.cards.length>=3'))throw Error('Debe conservarse el límite de tres cartas');
if(!fn.includes('if(b.queda)'))throw Error('QUEDA debe seguir protegida');
console.log('PASS: las cartas de punto no bloquean el aumento; QUEDA y máximo de tres cartas se conservan.');
