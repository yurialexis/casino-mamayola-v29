import fs from 'node:fs';
import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('../index.js',import.meta.url),'utf8');
// BURLA debe quedar pendiente de aplicar como cualquier cambio de mesa.
assert.match(src,/this\.room\.pendingTurnCommit=\{actionNo:action\.actionNo,turnId:action\.turnId,seat:action\.seat,source:"player",turnCommitted,baseRevision:this\.room\.revision\}/);
assert.match(src,/this\.room\.pendingTurnCommit=\{actionNo:action\.actionNo,turnId:action\.turnId,seat:action\.seat,source:"assistant-bot",turnCommitted,baseRevision:this\.room\.revision\}/);
// Solo se avanza el reloj cuando la acción confirmada consume el turno.
assert.match(src,/if \(pending\.turnCommitted\) \{\s*await this\.advanceTurnClock\(pending\.seat\);\s*\} else \{/);
assert.match(src,/reason:"claim-soplada-committed"/);
assert.match(src,/turnCommitted:!!pending\.turnCommitted/);
// No anunciar que BURLA ya fue aplicada antes de recibir el nuevo estado.
assert.doesNotMatch(src,/else this\.broadcast\(\{type:"turn-preserved"/);
console.log('BURLA: 6 comprobaciones de aplicación, persistencia y conservación del reloj aprobadas.');
