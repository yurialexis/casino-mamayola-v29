const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function ok(v,m){if(!v)throw new Error(m)}
const bot=html.slice(html.indexOf('function botTurn(){'),html.indexOf('\nfunction subsets',html.indexOf('function botTurn(){')));
const increase=bot.slice(bot.indexOf('// 3) Aumentar una montada rival'),bot.indexOf('// 4) Crear una formación nueva'));
const create=bot.slice(bot.indexOf('// 4) Crear una formación nueva'),bot.indexOf('// 5) Si no tiene captura'));
const assist=bot.slice(bot.indexOf('// Ayudar al compañero'),bot.indexOf('// 2) Capturar cartas sueltas'));
ok(increase.includes('Array.isArray(x.cards)&&x.cards.length<3'),
  'El bot no debe aumentar montadas rivales que ya tengan 3 o más cartas.');
ok(assist.includes('Array.isArray(x.cards)&&x.cards.length<3'),
  'La ayuda del compañero no debe ampliar una formación de 3 o más cartas.');
ok(create.includes('if(cards.length>3)continue;'),
  'El bot no debe crear una montada con más de 3 cartas.');
ok(!increase.includes('containsPointCard(x.cards)'),
  'Las cartas con punto no deben bloquear el aumento del bot.');
console.log('PASS: bot solo aumenta montadas rivales de 1 o 2 cartas, hasta un máximo de 3.');
console.log('PASS: bot no crea formaciones de más de 3 cartas.');
console.log('PASS: las cartas con punto no bloquean aumentos del bot.');
