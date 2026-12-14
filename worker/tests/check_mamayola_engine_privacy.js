import assert from 'node:assert/strict';
import { createInitialGameState, projectForSeat, projectPublicState, projectPrivateState } from '../mamayola-engine.js';
const state = createInitialGameState({ mode:'four', starter:2, seed:20261213 });
const pub = projectPublicState(state);
assert.equal(pub.handCounts.length, 4);
assert.deepEqual(pub.handCounts, [4,4,4,4]);
assert.equal('hands' in pub, false, 'el estado público no debe filtrar manos');
assert.equal('deck' in pub, false, 'el estado público no debe filtrar el mazo');
assert.equal('captured' in pub, false, 'el estado público no debe filtrar cartas capturadas');
for (let seat=0; seat<4; seat++) {
  const view = projectForSeat(state, seat);
  assert.equal(view.privateState.seat, seat);
  assert.deepEqual(view.privateState.hand, state.hands[seat]);
  assert.equal(view.privateState.hand.length, 4);
  assert.equal(JSON.stringify(view).includes('privateStates'), false);
}
assert.throws(() => projectPrivateState(state, 4));
assert.throws(() => projectPrivateState(state, -1));
console.log('OK: proyección pública sin mazo/manos y mano privada aislada por puesto.');
