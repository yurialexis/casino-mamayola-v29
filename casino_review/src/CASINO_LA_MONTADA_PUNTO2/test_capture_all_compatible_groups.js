const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const match=html.match(/function findAllCaptureGroups\([\s\S]*?\n}\n/);
assert(match,'findAllCaptureGroups must exist');
const ctx={gameMode:'two',humanSeat:0,isHumanTurn:()=>ctx.turn===0,};vm.createContext(ctx);vm.runInContext(match[0]+';this.findAllCaptureGroups=findAllCaptureGroups;',ctx);
const cards=[
 {id:'a',rank:'K',v:13},{id:'b',rank:'10',v:10},{id:'c',rank:'3',v:3},
 {id:'d',rank:'8',v:8},{id:'e',rank:'5',v:5},{id:'f',rank:'7',v:7},{id:'g',rank:'6',v:6},
 {id:'h',rank:'2',v:2},{id:'i',rank:'J',v:11}
];
const groups=ctx.findAllCaptureGroups(cards,13);
assert(groups,'13 should find capture groups');
const ids=groups.flat().map(c=>c.id);
for(const id of ['a','b','c','d','e','f','g'])assert(ids.includes(id),`must collect compatible card ${id}`);
assert.strictEqual(new Set(ids).size,ids.length,'no card may be collected twice');
assert(groups.every(g=>g.reduce((n,c)=>n+c.v,0)===13),'every group must equal target');
console.log('OK: all compatible 13 groups collected in one capture');
for (const [target, ranks] of [[8,['8','5','3','6','2','4','3','1']],[10,['10','6','4','7','3','5','3','2']],[12,['Q','8','4','9','3','7','5','6','4','2']]]) {
 const pool=ranks.map((r,i)=>({id:`${target}-${i}`,rank:r,v:r==='Q'?12:Number(r)}));
 const found=ctx.findAllCaptureGroups(pool,target);
 assert(found,`must find compatible groups for ${target}`);
 assert(found.every(g=>g.reduce((n,c)=>n+(c.rank==='A'?1:c.v),0)===target));
}
