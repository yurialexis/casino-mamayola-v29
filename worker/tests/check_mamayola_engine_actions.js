import assert from 'node:assert/strict';
import { createInitialGameState, applyEngineAction } from '../mamayola-engine.js';

const base = createInitialGameState({ mode:'two', starter:0, seed:77 });
const original = structuredClone(base);
const card = base.hands[0][0];
const left = applyEngineAction(base, { actionName:'leave-card', seat:0, payload:{handCardId:card.id} });
assert.equal(left.turnCommitted, true);
assert.equal(left.state.hands[0].length, 4);
assert.equal(left.state.table.at(-1).id, card.id);
assert.equal(left.state.turn, 1);
assert.deepEqual(base, original, 'la acción no debe mutar el estado recibido');
assert.throws(() => applyEngineAction(base, { actionName:'leave-card', seat:0, payload:{handCardId:'NO_EXISTE'} }), /no está en tu mano/);

const burlaState = structuredClone(base);
burlaState.table = [
  {id:'5♠',rank:'5',suit:'♠',v:5},
  {id:'5♥',rank:'5',suit:'♥',v:5},
  {id:'7♣',rank:'7',suit:'♣',v:7}
];
const burla = applyEngineAction(burlaState, { actionName:'claim-soplada', seat:0, payload:{tableCardIds:['5♠','5♥']} });
assert.equal(burla.turnCommitted, false, 'BURLA conserva el turno');
assert.equal(burla.state.turn, 0);
assert.equal(burla.state.captured[0].length, 2);
assert.deepEqual(burla.state.table.map(c=>c.id), ['7♣']);
assert.throws(() => applyEngineAction(burlaState, { actionName:'claim-soplada', seat:0, payload:{tableCardIds:['5♠','7♣']} }), /mismo valor/);
console.log('OK: motor servidor aplica descarte y BURLA con IDs, conserva BURLA y no muta estado base.');
