const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const part=html.match(/function partitionIntoGroups\(items,target\)\{[\s\S]*?\n\}/)[0];
const build=html.match(/function findBuildTarget\(played,items,hand,player=0\)\{[\s\S]*?\n\}/)[0];
const canBack=html.match(/const canBack=\(c,target\)=>[^;]+;/)[0];
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,table:[]};ctx.isPointCard=c=>!!c&&(c.rank==='A'||(c.rank==='2'&&c.suit==='♠')||(c.rank==='10'&&c.suit==='♦'));ctx.containsPointCard=a=>(a||[]).some(ctx.isPointCard);ctx.cardText=ctx.cardText||((c)=>c.rank+c.suit);ctx.groupEquation=ctx.groupEquation||((g,t)=>g.map(c=>c.rank+c.suit).join(' + ')+' = '+t);ctx.showPlayReveal=ctx.showPlayReveal||(()=>{});vm.createContext(ctx);vm.runInContext('function isReservedCard(id,player=0){return table.some(x=>x.kind===\"build\"&&x.owner===player&&x.pendingOwner===player&&x.reserveId===id)};'+canBack+';'+part+';'+build+';this.partitionIntoGroups=partitionIntoGroups;this.findBuildTarget=findBuildTarget;',ctx);
const mk=(rank,v,id)=>({rank,v,id});let failed=0;
const cases=[
 {name:'7+6 =13 con K respaldo',played:mk('7',7,'7'),items:[mk('6',6,'6')],hand:[mk('7',7,'7'),mk('K',13,'k')],target:13},
 {name:'J+3 =14 con As respaldo',played:mk('J',11,'j'),items:[mk('3',3,'3')],hand:[mk('J',11,'j'),mk('A',1,'a')],target:14},
 {name:'8+6 y As(14) como grupo independiente; respaldo As',played:mk('8',8,'8'),items:[mk('6',6,'6'),mk('A',1,'tableAce')],hand:[mk('8',8,'8'),mk('A',1,'reserve')],target:14,groups:2},
 {name:'4+3+As(1)+2=10 con 10 respaldo',played:mk('4',4,'4'),items:[mk('3',3,'3'),mk('A',1,'a'),mk('2',2,'2')],hand:[mk('4',4,'4'),mk('10',10,'reserve')],target:10},
];
for(const t of cases){const got=ctx.findBuildTarget(t.played,t.items,t.hand);const pass=!!got&&got.target===t.target&&(!t.groups||got.groups.length===t.groups);console.log(`${pass?'PASS':'FAIL'} ${t.name}`);if(!pass){failed++;console.log(got)}}
const groups=ctx.partitionIntoGroups([mk('Q',12,'q'),mk('2',2,'2'),mk('J',11,'j'),mk('3',3,'3')],14);
const pass=groups&&groups.length===2;console.log(`${pass?'PASS':'FAIL'} dos grupos independientes de 14`);if(!pass)failed++;
if(failed)process.exit(1);
