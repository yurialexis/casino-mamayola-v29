const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/index.html','utf8');
function ok(v,m){if(!v)throw new Error(m)}
const helper=html.match(/function assistPartnerBuild\([\s\S]*?\n\}/)?.[0];
ok(helper,'Partner assist helper is missing');
const build={id:'B13',kind:'build',v:13,owner:0,pendingOwner:0,reserveId:'K♦',cards:[{id:'9♥',rank:'9',suit:'♥',v:9},{id:'4♣',rank:'4',suit:'♣',v:4}],groups:[[{id:'9♥',rank:'9',suit:'♥',v:9},{id:'4♣',rank:'4',suit:'♣',v:4}]],locked:false};
const king={id:'K♠',rank:'K',suit:'♠',v:13},reserve={id:'K♦',rank:'K',suit:'♦',v:13};
const ctx={gameMode:'double',hands:[[],[],[king,reserve],[]],table:[build],humanSeat:2,
 isTeamMode:()=>true,sameSide:(a,b)=>a%2===b%2,canBack:(c,v)=>c.v===v||(c.rank==='A'&&v===14),containsPointCard:()=>false,isPointCard:()=>false,
 saveUndo:()=>{},handCard:(p,id)=>{const i=ctx.hands[p].findIndex(c=>c.id===id);return i<0?null:ctx.hands[p].splice(i,1)[0]},
 playerName:p=>'Puesto '+p,cardText:c=>c.rank+c.suit,log:()=>{},msg:m=>ctx.message=m,showPlayReveal:()=>{}};
vm.createContext(ctx);vm.runInContext(helper,ctx);
ok(ctx.assistPartnerBuild(2,build,king),'Double-management teammate must be able to add a matching K to partner 13 build');
ok(build.cards.length===3&&build.cards[2].id==='K♠','Donated K must be added to the existing build');
ok(build.v===13&&build.owner===0&&build.pendingOwner===0,'Build value and original owner/pending owner must remain unchanged');
ok(build.reserveId==='K♦'&&ctx.hands[2].length===1&&ctx.hands[2][0].id==='K♦','Original reserve must remain in original owner hand; helper card only is consumed');
const noTeam={...ctx,gameMode:'four',isTeamMode:()=>false};vm.createContext(noTeam);vm.runInContext(helper,noTeam);
ok(noTeam.assistPartnerBuild(2,build,{id:'Kx',rank:'K',suit:'♠',v:13})===false,'Individual modes must not enable teammate assistance');
const botBlock=html.slice(html.indexOf('// Ayudar al compañero: aportar una carta del mismo valor'),html.indexOf('// 2) Capturar cartas sueltas por igualdad/suma'));
ok(botBlock.includes('sameSide(x.owner,p)')&&botBlock.includes('canBack(c,x.v)'),'Bot teammate assistance must be limited to own-team exact-value builds');
ok(botBlock.includes('partnerBuild.cards.push(donated)')&&botBlock.includes('El respaldo original permanece reservado.'),'Bot must add only the donated card and preserve original reserve');
ok(html.includes("helpingPartner?'Ayudar compañero':'Llevar selección'"),'UI must label same-team matching build action as Ayudar compañero');
console.log('PASS: human Doble Manejo can donate same-value card to partner build; reserve/owner stay intact; bots can assist in 2v2; individual modes stay unchanged.');
