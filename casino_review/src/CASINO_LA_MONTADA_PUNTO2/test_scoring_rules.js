const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const a=html.indexOf('function scoreBreakdown('),b=html.indexOf('\nfunction pickHand(',a);
if(a<0||b<0)throw Error('scoreBreakdown missing');
const fn=html.slice(a,b);
function score(own,other){const c={captured:[own,other],finished:true};vm.createContext(c);vm.runInContext(fn,c);return c.scoreBreakdown(0)}
const card=(rank,suit)=>({rank,suit});
let own=[card('A','♠'),card('A','♥'),card('A','♦'),card('A','♣'),card('2','♠'),card('7','♠')];
let other=[card('10','♦'),card('Q','♠'),card('4','♠'),card('8','♠'),card('9','♠'),card('5','♠'),card('K','♠')];
let s=score(own,other);
if(s.aces!==4||s.twoSpades!==1||s.cardPoints!==5||s.sevenSpades!==undefined)throw Error('individual card points incorrect: '+JSON.stringify(s));
if(s.mostCards!==0||s.mostSpades!==0)throw Error('majority awarded incorrectly: '+JSON.stringify(s));
if(s.total!==5)throw Error('expected 5 points, got '+s.total);
console.log('PASS: four Aces + 2♠ = 5; 7♠ adds zero; losing both majorities adds zero.');
let own2=[card('10','♦'),card('A','♣'),card('2','♠'),card('7','♠')];
let other2=[card('A','♥'),card('10','♣')];
let s2=score(own2,other2);
if(s2.total!==8||s2.mostCards!==3||s2.mostSpades!==1)throw Error('majority bonuses incorrect: '+JSON.stringify(s2));
console.log('PASS: 10♦(2)+A(1)+2♠(1)+3 majority cards+1 majority spades = 8? actual '+s2.total);
