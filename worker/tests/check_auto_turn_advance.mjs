import fs from 'node:fs';
const s=fs.readFileSync(new URL('../index.js', import.meta.url),'utf8');
const checks=[
  ['server clock helper exists', s.includes('async advanceTurnClock(completedSeat)')],
  ['human action waits for engine state commit', s.includes('source:"player",turnCommitted,baseRevision:this.room.revision') && s.includes('type:"turn-awaiting-state"')],
  ['bot action waits for engine state commit', s.includes('source:"assistant-bot",turnCommitted,baseRevision:this.room.revision') && s.includes('type:"turn-awaiting-state"')],
  ['host confirms exact action and turn', s.includes('msg.type==="commit-action"') && s.includes('Number(msg.actionNo)!==pending.actionNo') && s.includes('Number(msg.turnId)!==pending.turnId')],
  ['commit requires a newer published state revision', s.includes('Number(msg.stateRevision)!==Number(this.room.revision)') && s.includes('Number(this.room.revision)<=Number(pending.baseRevision)')],
  ['only confirmed action advances clock', /this\.room\.pendingTurnCommit=null;[\s\S]*?await this\.advanceTurnClock\(pending\.seat\)/.test(s)],
  ['BURLA preserves same turn and clock', s.includes('reason:"claim-soplada-committed"') && s.includes('if (pending.turnCommitted)')],
  ['fixed 120 second deadline', s.includes('deadline: now + 120000')],
];
for (const [name,ok] of checks) console.log(`${ok?'PASS':'FAIL'} ${name}`);
if (checks.some(x=>!x[1])) process.exit(1);
