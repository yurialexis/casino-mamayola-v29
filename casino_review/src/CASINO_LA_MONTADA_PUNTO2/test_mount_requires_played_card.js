const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const fn=html.match(/function findHumanBuildTarget\(played,items,hand,player=0,asQueda=false\)\{[\s\S]*?\n\}/)[0];
const value=r=>r==='A'?1:r==='J'?11:r==='Q'?12:r==='K'?13:Number(r);
const canBack=(c,t)=>c.v===t||(c.rank==='A'&&t===14);
const isReservedCard=()=>false, containsPointCard=()=>false;
function partitionIntoGroups(items,target){
 const groups=[],used=Array(items.length).fill(false);
 function solve(){const first=used.findIndex(v=>!v);if(first<0)return true;used[first]=true;const cur=[first];
  function grow(pos,sum){if(sum===target){groups.push(cur.map(i=>items[i]));if(solve())return true;groups.pop();return false;}for(let i=pos+1;i<items.length;i++){if(used[i])continue;const c=items[i];if(sum+c.v>target)continue;used[i]=true;cur.push(i);if(grow(i,sum+c.v))return true;cur.pop();used[i]=false;}return false;}
  if(grow(first,items[first].v))return true;used[first]=false;return false;}
 return solve()?groups:null;
}
const table=[];const ctx={partitionIntoGroups,canBack,isReservedCard,containsPointCard,table};vm.createContext(ctx);vm.runInContext(fn+';this.findHumanBuildTarget=findHumanBuildTarget;',ctx);
const c=(rank,suit)=>({id:rank+suit,rank,suit,v:value(rank)});
// K seleccionada + cartas 8 y 5: la suma 8+5 no puede crear una montada
// si el K jugado no participa en el grupo y no se consume.
const k=c('K','♠'), eight=c('8','♦'), five=c('5','♣'), backup=c('K','♥');
const bad=ctx.findHumanBuildTarget(k,[eight,five],[k,backup],0);
if(bad)throw new Error('Montada ilegal: permitió formar solo con 8+5 dejando el K sin jugar.');
// Jugada válida: 5 de mano + 3 de mesa = 8, con otro 8 de respaldo.
const fivePlayed=c('5','♦'), three=c('3','♥'), eightBackup=c('8','♠');
const good=ctx.findHumanBuildTarget(fivePlayed,[three],[fivePlayed,eightBackup],0);
if(!good||good.target!==8||good.playedIncluded!==true||good.reserve.id!==eightBackup.id)throw new Error('No reconoció la montada válida 5+3=8 con respaldo 8.');
console.log('PASS: Montar exige consumir la carta jugada; no permite montar solo cartas de mesa.');
console.log('PASS: conserva la montada válida con carta jugada + mesa + respaldo separado.');
