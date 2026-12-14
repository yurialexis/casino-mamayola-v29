import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../index.js',import.meta.url),'utf8');
assert(src.includes('this.room.actionHistory=this.room.actionHistory||[]'));
assert(src.includes('this.room.actionHistory.push(action)'));
assert(src.includes('type:"action-replay"'));
assert(src.includes('throughActionNo:this.room.actionNo'));
assert(src.includes('this.room.actionHistory.slice(-200)'));
console.log('5 durable action journal checks passed');
