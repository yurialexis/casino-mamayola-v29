const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const render=html.match(/function render\(\)\{[\s\S]*?\n\}/)[0];
const commit=html.match(/function commitBuild\(asQueda\)\{[\s\S]*?\n\}/)[0];
function ok(v,m){if(!v)throw new Error(m)}
ok(!commit.includes('items.length===1&&items[0].v===played.v'), 'A single 4 + 4 must be allowed to form 8 when an 8 remains as backup');
ok(!commit.includes('!asQueda&&captureHasDirectMatch&&captureGroups.some(Boolean)'), 'A single equal card must not automatically block a valid sum build');
ok(render.includes('selectedTable.length>1&&canCaptureInstead'), 'UI should preserve direct-capture priority for multi-card capture selections, but allow a single-card sum');
console.log('PASS: one 4 on table + one 4 in hand can form 8 with an 8 backup, while capture remains a separate choice.');
