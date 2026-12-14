import assert from 'node:assert/strict';
import { createInitialGameState, dealNextRound } from '../mamayola-engine.js';

function playAllDeals(mode, starter = 0) {
  const state = createInitialGameState({ mode, starter, seed: 20261213 });
  const ids = [...state.deck, ...state.table, ...state.hands.flat()].map(c => c.id);
  assert.equal(ids.length, 52, `${mode}: deben existir 52 cartas tras el reparto inicial`);
  assert.equal(new Set(ids).size, 52, `${mode}: no debe duplicar cartas`);
  const initial = state.mode === 'two' || state.mode === 'demo' ? 5 : 4;
  assert(state.hands.every(hand => hand.length === initial));
  if (mode === 'three') {
    assert.equal(state.table.length, 1, '3 jugadores: una carta inicial en mesa');
    assert.equal(state.deck.length, 39);
    assert.equal(state.table[0].rank === 'A' || (state.table[0].rank === '2' && state.table[0].suit === '♠') || (state.table[0].rank === '10' && state.table[0].suit === '♦'), false, 'la carta inicial no puede ser punto');
  }
  const batches = [initial];
  while (state.deck.length) {
    state.hands.forEach(hand => hand.splice(0)); // simula que todos jugaron sus cartas
    const result = dealNextRound(state);
    assert.equal(result.finished, false);
    batches.push(state.hands[0].length);
  }
  assert.equal(state.deck.length, 0);
  return batches;
}
assert.deepEqual(playAllDeals('two'), [5,4,4,4,4,5]);
assert.deepEqual(playAllDeals('demo'), [5,4,4,4,4,5]);
assert.deepEqual(playAllDeals('three'), [4,4,4,5]);
assert.deepEqual(playAllDeals('four'), [4,4,5]);
assert.deepEqual(playAllDeals('teams'), [4,4,5]);
assert.deepEqual(playAllDeals('double'), [4,4,5]);
const a = createInitialGameState({ mode:'two', starter:0, seed:12345 });
const b = createInitialGameState({ mode:'two', starter:0, seed:12345 });
assert.deepEqual(a.deck, b.deck, 'misma semilla debe producir reparto reproducible');
assert.throws(() => createInitialGameState({ mode:'two', starter:2, seed:1 }));
console.log('OK: reparto autoritativo, 52 cartas únicas, semilla reproducible y secuencias V3 2/3/4 jugadores.');
