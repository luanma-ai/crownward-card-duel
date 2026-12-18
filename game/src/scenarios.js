// Reproducible mid-duel and endgame setups used by the screenshot harness and tests.

import { createCard, cardNumbers } from './cards.js';
import { buildDeck } from './deck.js';
import { startGame, computeScore } from './engine.js';
import { planRegentTurn } from './ai.js';

function setupSide(state, owner, handSpecs, discardSpecs) {
  const pool = buildDeck(owner, state.rng);
  const take = (suit, rank) => {
    const idx = pool.findIndex((c) => c.suit === suit && c.rank === rank);
    return idx >= 0 ? pool.splice(idx, 1)[0] : createCard(suit, rank, owner);
  };
  state[owner].hand = handSpecs.map(([suit, rank]) => take(suit, rank));
  state[owner].discard = discardSpecs.map(([suit, rank]) => take(suit, rank));
  state[owner].deck = pool;
}

function resetEffects(state) {
  state.floaters = [];
  state.particles = [];
  state.fxQueue = [];
}

function statBlock() {
  return {
    player: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, healed: 0, guardGained: 0, guardBlocked: 0, bleedsApplied: 0 },
    regent: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, healed: 0, guardGained: 0, guardBlocked: 0, bleedsApplied: 0 },
  };
}

export function stageTitle(state) {
  startGame(state, 20261218);
  state.phase = 'title';
  state.turn = 0;
  state.winner = null;
  state.log = [];
  resetEffects(state);
  return state;
}

export function stageDuel(state) {
  startGame(state, 20261218);
  resetEffects(state);
  state.phase = 'player';
  state.active = 'player';
  state.winner = null;
  state.turn = 5;

  setupSide(
    state,
    'player',
    [['blade', 5], ['blade', 3], ['crown', 4], ['chalice', 6], ['thorn', 5]],
    [['blade', 2], ['crown', 3], ['chalice', 4], ['thorn', 2]],
  );
  setupSide(
    state,
    'regent',
    [['blade', 6], ['blade', 3], ['crown', 5], ['thorn', 4], ['chalice', 2]],
    [['blade', 4], ['crown', 7], ['chalice', 6], ['thorn', 6]],
  );

  state.player.life = 18;
  state.player.guard = 4;
  state.player.energy = 4;
  state.player.bleed = 0;
  state.regent.life = 16;
  state.regent.guard = 4;
  state.regent.energy = 3;
  state.regent.bleed = 0;
  state.lastSuit = 'blade';
  state.regentLastSuit = null;

  const lastBlade = state.player.discard.find((c) => c.suit === 'blade' && c.rank === 2) || createCard('blade', 2, 'player');
  state.lastPlayed.player = { card: lastBlade, resonant: false, numbers: cardNumbers(lastBlade, false) };
  const lastChalice = state.regent.discard.find((c) => c.suit === 'chalice' && c.rank === 6) || createCard('chalice', 6, 'regent');
  state.lastPlayed.regent = { card: lastChalice, resonant: false, numbers: cardNumbers(lastChalice, false) };

  state.stats = statBlock();
  Object.assign(state.stats.player, { cardsPlayed: 7, damageDealt: 22, damageTaken: 10, healed: 4, guardGained: 12, guardBlocked: 5, bleedsApplied: 6 });
  Object.assign(state.stats.regent, { cardsPlayed: 6, damageDealt: 10, damageTaken: 22, healed: 6, guardGained: 10, guardBlocked: 4, bleedsApplied: 0 });

  state.log = [
    { turn: 4, side: 'player', tone: 'thorn', text: 'You played Iron Thorn 5 — Sting 2 pierces Guard · Bleed 5 applied.' },
    { turn: 4, side: 'regent', tone: 'crown', text: 'The Regent played Gilded Crown 5 — Ward 5 raised.' },
    { turn: 4, side: 'regent', tone: 'chalice', text: 'The Regent played Tide Chalice 6 — Mend 3 · Draw 1.' },
    { turn: 5, side: 'system', tone: 'system', text: 'YOUR MOVE — turn 5.' },
    { turn: 5, side: 'player', tone: 'blade', text: 'You played Crimson Blade 2 — Strike 2 (2 blocked by Guard, 0 through).' },
  ];
  state.regent.plan = planRegentTurn(state);
  return state;
}

export function stageWinReady(state) {
  startGame(state, 77731);
  resetEffects(state);
  state.phase = 'player';
  state.active = 'player';
  state.winner = null;
  state.turn = 7;

  setupSide(
    state,
    'player',
    [['blade', 3], ['crown', 5], ['chalice', 4], ['thorn', 6]],
    [['blade', 5], ['crown', 2], ['chalice', 7], ['thorn', 3], ['blade', 2]],
  );
  setupSide(
    state,
    'regent',
    [['crown', 4], ['thorn', 2], ['chalice', 3], ['blade', 4]],
    [['blade', 6], ['crown', 6], ['chalice', 5], ['thorn', 5]],
  );

  state.player.life = 16;
  state.player.guard = 2;
  state.player.energy = 4;
  state.player.bleed = 0;
  state.regent.life = 3;
  state.regent.guard = 0;
  state.regent.energy = 3;
  state.regent.bleed = 0;
  state.lastSuit = null;
  state.regentLastSuit = null;
  state.lastPlayed.player = { card: state.player.discard.find((c) => c.suit === 'blade' && c.rank === 5), resonant: false, numbers: cardNumbers(state.player.discard.find((c) => c.suit === 'blade' && c.rank === 5), false) };
  state.lastPlayed.regent = { card: state.regent.discard.find((c) => c.suit === 'crown' && c.rank === 6), resonant: false, numbers: cardNumbers(state.regent.discard.find((c) => c.suit === 'crown' && c.rank === 6), false) };

  state.stats = statBlock();
  Object.assign(state.stats.player, { cardsPlayed: 8, damageDealt: 28, damageTaken: 8, healed: 4, guardGained: 14, guardBlocked: 6, bleedsApplied: 5 });
  Object.assign(state.stats.regent, { cardsPlayed: 7, damageDealt: 8, damageTaken: 28, healed: 5, guardGained: 9, guardBlocked: 3, bleedsApplied: 2 });

  state.log = [
    { turn: 6, side: 'player', tone: 'blade', text: 'You played Crimson Blade 5 — Strike 5 (2 blocked, 3 through).' },
    { turn: 6, side: 'regent', tone: 'chalice', text: 'The Regent played Tide Chalice 5 — Mend 3 · Draw 1.' },
    { turn: 7, side: 'system', tone: 'system', text: 'YOUR MOVE — turn 7.' },
  ];
  state.regent.plan = planRegentTurn(state);
  return state;
}

export function stageLossReady(state) {
  startGame(state, 55109);
  resetEffects(state);
  state.phase = 'player';
  state.active = 'player';
  state.winner = null;
  state.turn = 8;

  setupSide(
    state,
    'player',
    [['crown', 4], ['chalice', 3], ['thorn', 5], ['blade', 2]],
    [['blade', 6], ['crown', 5], ['chalice', 6], ['thorn', 4]],
  );
  setupSide(
    state,
    'regent',
    [['blade', 6], ['blade', 4], ['crown', 3], ['thorn', 2], ['chalice', 5]],
    [['blade', 5], ['crown', 6], ['chalice', 4], ['thorn', 5]],
  );

  state.player.life = 5;
  state.player.guard = 0;
  state.player.energy = 3;
  state.player.bleed = 0;
  state.regent.life = 9;
  state.regent.guard = 0;
  state.regent.energy = 4;
  state.regent.bleed = 0;
  state.lastSuit = null;
  state.regentLastSuit = null;
  state.lastPlayed.player = { card: state.player.discard.find((c) => c.suit === 'thorn' && c.rank === 4), resonant: false, numbers: cardNumbers(state.player.discard.find((c) => c.suit === 'thorn' && c.rank === 4), false) };
  state.lastPlayed.regent = { card: state.regent.discard.find((c) => c.suit === 'chalice' && c.rank === 4), resonant: false, numbers: cardNumbers(state.regent.discard.find((c) => c.suit === 'chalice' && c.rank === 4), false) };

  state.stats = statBlock();
  Object.assign(state.stats.player, { cardsPlayed: 10, damageDealt: 15, damageTaken: 19, healed: 3, guardGained: 16, guardBlocked: 8, bleedsApplied: 4 });
  Object.assign(state.stats.regent, { cardsPlayed: 9, damageDealt: 19, damageTaken: 15, healed: 6, guardGained: 11, guardBlocked: 7, bleedsApplied: 5 });

  state.log = [
    { turn: 7, side: 'player', tone: 'blade', text: 'You played Crimson Blade 6 — Strike 6 (3 blocked, 3 through).' },
    { turn: 7, side: 'regent', tone: 'thorn', text: 'The Regent played Iron Thorn 5 — Sting 2 pierces Guard · Bleed 5 applied.' },
    { turn: 8, side: 'system', tone: 'system', text: 'YOUR MOVE — turn 8.' },
  ];
  state.regent.plan = planRegentTurn(state);
  return state;
}

export function stageScenario(state, name) {
  switch (name) {
    case 'title':
      return stageTitle(state);
    case 'duel':
      return stageDuel(state);
    case 'win-ready':
      return stageWinReady(state);
    case 'loss-ready':
      return stageLossReady(state);
    default:
      throw new Error(`Unknown scenario ${name}`);
  }
}

export function scenarioScore(state) {
  return computeScore(state);
}
