
const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=(name)=>html.match(new RegExp('function '+name+'\\([^]*?\\n\\}'))[0];
const partition=fn('partitionIntoGroups'), helper=fn('findHumanBuildTarget'), commit=fn('commitBuild');
const canBack=(c,t)=>c.v===t||(c.rank==='A'&&t===14);
const isReservedCard=(id,p=0)=>false;
const containsPointCard=a=>(a||[]).some(c=>c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));
const mk=(rank,suit)=>({id:rank+suit,rank,suit,v:rank==='A'?1:rank==='J'?11:rank==='Q'?12:rank==='K'?13:Number(rank)});
function runCase(name, handCards, tableCards, expected){
 const hand=handCards.map(x=>mk(...x)), items=tableCards.map(x=>mk(...x));
 const played=hand[0];
 const table=items.slice();
 const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,table,turn:0,selectedHand:played.id,selectedTable:items.map(x=>x.id),selectedBuild:null,
   hands:[hand,[]],captured:[[],[]],buildSeq:0,finished:false,history:[],
   canBack,isReservedCard,containsPointCard,saveUndo(){},msg(s){this.message=s},log(s){this.logs=(this.logs||[]).concat(s)},
   clearAfterMove(){this.selectedHand=null;this.selectedTable=[];this.turn=1},
   cardText:c=>c.rank+c.suit,groupEquation:(g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t,
   showPlayReveal(){}};
 ctx.handCard=(p,id)=>{let i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]};
 vm.createContext(ctx);
 vm.runInContext(partition+'\n'+helper+'\nfunction selectedRawItems(){return selectedTable.map(id=>table.find(x=>x.id===id)).filter(Boolean)}\n'+commit,ctx);
 if(expected){
   ctx.commitBuild(false);
   const b=ctx.table.find(x=>x.kind==='build');
   if(!b)throw Error(name+': no creó montada ('+ctx.message+')');
   if(b.v!==expected.target)throw Error(name+': valor '+b.v+' esperado '+expected.target);
   if(b.cards.length!==expected.cardCount)throw Error(name+': cartas en montada '+b.cards.length+' esperado '+expected.cardCount);
   if(!ctx.hands[0].some(c=>c.id===expected.backup))throw Error(name+': respaldo no quedó en mano');
   if(b.reserveId!==expected.backup)throw Error(name+': reserveId incorrecto '+b.reserveId);
 }else{
   ctx.commitBuild(false);
   if(ctx.table.some(x=>x.kind==='build'))throw Error(name+': creó una montada inválida');
   if(ctx.hands[0].length!==hand.length)throw Error(name+': consumió cartas aunque la montada era inválida');
 }
 console.log('PASS '+name);
}
runCase('Combinada 5 mano + 3 mesa = 8, 8 respaldo',[['5','♠'],['8','♦']],[['3','♥']],{target:8,cardCount:2,backup:'8♦'});
runCase('No monta 4+7 dejando la J intacta como respaldo',[['J','♦'],['J','♠']],[['4','♣'],['7','♥']],null);
runCase('Combinada 7 mano + 6 mesa = 13, K respaldo',[['7','♣'],['K','♦']],[['6','♥']],{target:13,cardCount:2,backup:'K♦'});
runCase('As mano participa como 1: As + 7 = 8, 8 respaldo',[['A','♣'],['8','♠']],[['7','♥']],{target:8,cardCount:2,backup:'8♠'});
runCase('As mano participa como 1: As + 3 = 4, 4 respaldo',[['A','♣'],['4','♦']],[['3','♥']],{target:4,cardCount:2,backup:'4♦'});
runCase('As respalda montada alta: J + 3 = 14, As respaldo',[['J','♣'],['A','♦']],[['3','♥']],{target:14,cardCount:2,backup:'A♦'});
runCase('No monta solo cartas de mesa 2+3+3 dejando el 8 en mano',[['8','♦']],[['2','♠'],['3','♥'],['3','♣']],null);
runCase('Combinada dos grupos: 5 mano + 3 mesa y 4+4 mesa = dos grupos de 8, respaldo 8',[['5','♠'],['8','♦']],[['3','♥'],['4','♣'],['4','♦']],{target:8,cardCount:4,backup:'8♦'});
runCase('Combinada 10: 4 mano + 3+2+1 mesa = 10, 10 respaldo',[['4','♠'],['10','♣']],[['3','♥'],['2','♦'],['1','♣']],{target:10,cardCount:4,backup:'10♣'});
runCase('No monta sin respaldo',[['5','♠']],[['3','♥']],null);
runCase('No monta si suma no coincide con respaldo',[['8','♦'],['9','♣']],[['3','♥']],null);

runCase('Pareja igual 2+2 forma 4 con respaldo 4',[['2','♠'],['4','♦']],[['2','♥']],{target:4,cardCount:2,backup:'4♦'});
runCase('Pareja igual 4+4 forma 8 con respaldo 8',[['4','♠'],['8','♦']],[['4','♥']],{target:8,cardCount:2,backup:'8♦'});
runCase('Pareja igual 7+7 forma 14 con As de respaldo',[['7','♣'],['A','♦']],[['7','♥']],{target:14,cardCount:2,backup:'A♦'});
