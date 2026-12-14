// Motor autoritativo Mamayola: inicializacion, barajado y repartos.
// Portado de la distribucion de la base V3 sin cambiar sus cantidades ni orden.
const SUITS = ['♠','♥','♦','♣'];
const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const MODES = {
  two:    { players: 2, cards: 5, openingCard: false },
  three:  { players: 3, cards: 4, openingCard: true },
  four:   { players: 4, cards: 4, openingCard: false },
  teams:  { players: 4, cards: 4, openingCard: false },
  double: { players: 4, cards: 4, openingCard: false },
  demo:   { players: 2, cards: 5, openingCard: false }
};

const cardValue = rank => rank === 'A' ? 1 : rank === 'J' ? 11 : rank === 'Q' ? 12 : rank === 'K' ? 13 : Number(rank);
const isPointCard = card => !!card && (card.rank === 'A' || (card.rank === '2' && card.suit === '♠') || (card.rank === '10' && card.suit === '♦'));

// PRNG reproducible para que el Durable Object sea el único que baraja.
function seededRandom(seed) {
  let state = (Number(seed) >>> 0) || 0x6d2b79f5;
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffleInPlace(cards, random) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
function makeDeck(random) {
  const deck = SUITS.flatMap(suit => RANKS.map(rank => ({ id: rank + suit, rank, suit, v: cardValue(rank) })));
  return shuffleInPlace(deck, random);
}
function dealCards(state, count) {
  for (let i = 0; i < count; i++) {
    for (let seat = 0; seat < state.playerCount; seat++) {
      if (state.deck.length) state.hands[seat].push(state.deck.pop());
    }
  }
  if (state.modeRules.openingCard && !state.openingCardPlaced && state.deck.length) {
    const deferredPoints = [];
    let openingCard = null;
    while (state.deck.length && !openingCard) {
      const candidate = state.deck.pop();
      if (isPointCard(candidate)) deferredPoints.push(candidate);
      else openingCard = candidate;
    }
    if (deferredPoints.length) {
      const middle = Math.floor(state.deck.length / 2);
      state.deck.splice(middle, 0, ...deferredPoints);
    }
    if (openingCard) {
      state.table.push(openingCard);
      state.openingCardPlaced = true;
    }
  }
  state.dealNo += 1;
  return state;
}

export function createInitialGameState({ mode = 'two', starter, seed } = {}) {
  const rules = MODES[mode];
  if (!rules) throw new Error(`Modalidad no válida: ${mode}`);
  if (!Number.isInteger(starter) || starter < 0 || starter >= rules.players)
    throw new Error('El servidor debe proporcionar un puesto inicial válido decidido por el bot.');
  const random = seededRandom(seed);
  const state = {
    schema: 1,
    mode,
    modeRules: { ...rules },
    playerCount: rules.players,
    deck: makeDeck(random),
    hands: Array.from({ length: rules.players }, () => []),
    table: [],
    captured: Array.from({ length: rules.players }, () => []),
    turn: starter,
    starter,
    dealNo: 0,
    openingCardPlaced: false,
    buildSeq: 0,
    lastCapturer: null,
    missedCapture: null,
    awaitingFive: null,
    finished: false,
    seed: Number(seed) >>> 0
  };
  dealCards(state, rules.cards);
  return state;
}

export function dealNextRound(state) {
  if (!state || !Array.isArray(state.hands) || !Array.isArray(state.deck)) throw new Error('Estado de partida inválido.');
  if (state.hands.some(hand => hand.length)) throw new Error('No se puede repartir: todavía quedan cartas en manos.');
  if (!state.deck.length) return { state, finished: true };
  let count;
  if (state.mode === 'two' || state.mode === 'demo') count = state.deck.length === 10 ? 5 : 4;
  else if (state.mode === 'three') count = state.deck.length === 15 ? 5 : 4;
  else count = state.deck.length === 20 ? 5 : 4;
  dealCards(state, count);
  state.turn = state.starter;
  return { state, finished: false };
}

export function getModeRules(mode) {
  const rules = MODES[mode];
  return rules ? { ...rules } : null;
}

// Proyecciones de red: la mesa y los conteos son comunes; cada puesto recibe
// exclusivamente su propia mano. Nunca devolver el estado interno completo.
export function projectPublicState(state) {
  if (!state || !Array.isArray(state.hands) || !Array.isArray(state.table))
    throw new Error('Estado de partida inválido.');
  return {
    schema: state.schema,
    mode: state.mode,
    playerCount: state.playerCount,
    table: state.table.map(card => ({ ...card })),
    handCounts: state.hands.map(hand => hand.length),
    capturedCounts: state.captured.map(cards => cards.length),
    turn: state.turn,
    starter: state.starter,
    dealNo: state.dealNo,
    finished: !!state.finished,
    lastCapturer: state.lastCapturer,
    missedCapture: state.missedCapture ? structuredClone(state.missedCapture) : null,
    awaitingFive: state.awaitingFive ? structuredClone(state.awaitingFive) : null
  };
}

export function projectPrivateState(state, seat) {
  if (!state || !Array.isArray(state.hands) || !Number.isInteger(seat) || seat < 0 || seat >= state.hands.length)
    throw new Error('Puesto privado inválido.');
  return { seat, hand: state.hands[seat].map(card => ({ ...card })) };
}

export function projectForSeat(state, seat) {
  return { publicState: projectPublicState(state), privateState: projectPrivateState(state, seat) };
}

// Aplicador inicial de acciones puras del servidor. Las cartas se identifican
// por ID; el cliente nunca envía cartas completas ni un snapshot para imponer.
function findCard(cards, id) { return cards.find(card => card.id === String(id)); }
function removeById(cards, id) {
  const index = cards.findIndex(card => card.id === String(id));
  return index < 0 ? null : cards.splice(index, 1)[0];
}
function nextSeat(state, seat) { return (Number(seat) + 1) % state.playerCount; }
function hasPendingBuild(state, seat) {
  return state.table.some(item => item.kind === 'build' && item.owner === seat && item.pendingOwner === seat);
}
function isReserved(state, cardId, seat) {
  return state.table.some(item => item.kind === 'build' && item.owner === seat && item.reserveId === String(cardId));
}

/**
 * Aplica jugadas básicas cuya semántica está claramente definida en la V3.
 * Retorna una copia nueva: { state, turnCommitted, event }. No altera el
 * estado original si la acción es inválida.
 */
export function applyEngineAction(current, action) {
  if (!current || !Array.isArray(current.hands) || !Array.isArray(current.table))
    throw new Error('Estado de partida inválido.');
  if (!action || !Number.isInteger(action.seat) || action.seat !== current.turn)
    throw new Error('La acción no corresponde al puesto cuyo turno está activo.');
  const state = structuredClone(current);
  const seat = action.seat;
  const payload = action.payload || {};
  const handId = String(payload.handCardId || '');
  const hand = state.hands[seat];

  if (action.actionName === 'leave-card') {
    if (!handId) throw new Error('Falta seleccionar la carta de la mano.');
    if (hasPendingBuild(state, seat)) throw new Error('No puedes descartar mientras tengas una montada pendiente.');
    if (isReserved(state, handId, seat)) throw new Error('Esa carta está reservada para recoger su formación.');
    const chosen = findCard(hand, handId);
    if (!chosen) throw new Error('La carta seleccionada no está en tu mano.');
    const played = removeById(hand, handId);
    const missed = state.table.find(card => card.kind !== 'build' && card.rank === played.rank);
    state.table.push(played);
    if (missed) state.missedCapture = { player: seat, rank: played.rank, ids: [missed.id, played.id] };
    else if (state.missedCapture?.player === seat) state.missedCapture = null;
    state.turn = nextSeat(state, seat);
    return { state, turnCommitted: true, event: { type: 'card-left', seat, cardId: played.id, missedCapture: !!missed } };
  }

  if (action.actionName === 'claim-soplada') {
    const ids = Array.isArray(payload.tableCardIds) ? payload.tableCardIds.map(String) : [];
    if (ids.length !== 2 || ids[0] === ids[1]) throw new Error('BURLA requiere exactamente dos cartas distintas.');
    const pair = ids.map(id => findCard(state.table, id));
    if (pair.some(card => !card || card.kind === 'build') || pair[0].rank !== pair[1].rank)
      throw new Error('BURLA solo permite capturar dos cartas descubiertas del mismo valor.');
    for (const id of ids) state.captured[seat].push(removeById(state.table, id));
    state.lastCapturer = seat;
    if (state.missedCapture && ids.every(id => state.missedCapture.ids.includes(id))) state.missedCapture = null;
    // BURLA modifica mesa/capturas pero conserva puesto y turno.
    return { state, turnCommitted: false, event: { type: 'soplada-claimed', seat, cardIds: ids } };
  }

  throw new Error(`Acción aún no implementada en el motor autoritativo: ${action.actionName}`);
}
