
const value=r=>r==='A'?1:r==='J'?11:r==='Q'?12:r==='K'?13:Number(r);
const canBack=(c,t)=>c.v===t||(c.rank==='A'&&t===14);
const isReservedCard=()=>false;
const containsPointCard=()=>false;
const table=[];
const card=(rank,suit)=>({id:rank+suit,rank,suit,v:value(rank)});
function partitionIntoGroups(items,target){
 // Cada carta se usa exactamente una vez. El As puede valer 1 o 14;
 // así 8+6 y un As independiente pueden formar dos grupos de 14.
 const groups=[],used=Array(items.length).fill(false),ordered=[...items];
 function solve(){
  const first=used.findIndex(v=>!v);if(first<0)return true;
  const current=[first];used[first]=true;
  function grow(pos,sum){
   if(sum===target){groups.push(current.map(i=>ordered[i]));if(solve())return true;groups.pop();return false}
   if(sum>target)return false;
   for(let i=pos+1;i<ordered.length;i++){
    if(used[i])continue;
    const c=ordered[i],vals=c.rank==='A'?[1,14]:[c.v];
    for(const val of vals){if(sum+val>target)continue;used[i]=true;current.push(i);if(grow(i,sum+val))return true;current.pop();used[i]=false;}
   }
   return false;
  }
  const firstCard=ordered[first],firstVals=firstCard.rank==='A'?[1,14]:[firstCard.v];
  for(const val of firstVals){if(val>target)continue;if(grow(first,val))return true}
  used[first]=false;return false;
 }
 return solve()?groups:null;
}
function findHumanBuildTarget(played,items,hand,player=0){
 // Forma clásica: las cartas de la mesa suman el valor de la carta elegida,
 // que permanece en la mano como respaldo.
 for(let target=1;target<=14;target++){
  if(!canBack(played,target))continue;
  const groups=partitionIntoGroups(items,target);
  if(!groups)continue;
  const existingBuild=table.find(b=>b.kind==='build'&&b.owner===player&&!b.locked&&!containsPointCard(b.cards)&&
   b.v===target&&b.reserveId&&hand.some(c=>c.id===b.reserveId&&canBack(c,target)));
  const reserve=existingBuild?hand.find(c=>c.id===existingBuild.reserveId):played;
  if(reserve&&canBack(reserve,target))return {target,reserve,groups,existingBuild:existingBuild||null,playedIncluded:false};
 }
 // Forma combinada: la carta seleccionada de la mano participa en la suma
 // con las cartas de la mesa; otra carta de la mano queda como respaldo.
 const pool=[played,...items];
 for(let target=1;target<=14;target++){
  const groups=partitionIntoGroups(pool,target);
  if(!groups||!groups.some(g=>g.some(c=>c.id===played.id)))continue;
  const existingBuild=table.find(b=>b.kind==='build'&&b.owner===player&&!b.locked&&!containsPointCard(b.cards)&&
   b.v===target&&b.reserveId&&hand.some(c=>c.id===b.reserveId&&c.id!==played.id&&canBack(c,target)));
  const reserve=existingBuild
   ?hand.find(c=>c.id===existingBuild.reserveId)
   :hand.find(c=>c.id!==played.id&&!isReservedCard(c.id,player)&&canBack(c,target));
  if(reserve&&reserve.id!==played.id)return {target,reserve,groups,existingBuild:existingBuild||null,playedIncluded:true};
 }
 return null;
}
const five=card('5','♠'), eight=card('8','♦'), three=card('3','♥');
const hand=[five,eight];
const result=findHumanBuildTarget(five,[three],hand,0);
if(!result)throw new Error('No encontró montada 5+3=8 con respaldo 8');
if(result.target!==8)throw new Error('Valor incorrecto: '+result.target);
if(result.playedIncluded!==true)throw new Error('No marcó que el 5 participa en la suma');
if(result.reserve.id!=='8♦')throw new Error('Respaldo incorrecto: '+result.reserve.id);
console.log('OK: 5♠ + 3♥ = 8; respaldo 8♦; carta jugada incluida en la montada.');
