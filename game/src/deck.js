// Deterministic shuffling and drawing for both 24-card decks.

import { RULES } from './config.js';
import { createCard, DECK_SUITS, DECK_RANKS } from './cards.js';

export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleInPlace(list, rng) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

export function buildDeck(owner, rng) {
  const deck = [];
  for (const suit of DECK_SUITS) {
    for (const rank of DECK_RANKS) {
      deck.push(createCard(suit, rank, owner));
    }
  }
  return shuffleInPlace(deck, rng);
}

export function reshuffleDiscard(side, rng) {
  if (side.discard.length === 0) return;
  side.deck = shuffleInPlace(side.discard.splice(0, side.discard.length), rng);
}

// Draw one card into hand; a full hand burns the card into the discard pile.
export function drawCard(state, owner) {
  const side = state[owner];
  if (side.deck.length === 0) reshuffleDiscard(side, state.rng);
  if (side.deck.length === 0) return { card: null, burned: false };
  const card = side.deck.shift();
  if (side.hand.length < RULES.handLimit) {
    side.hand.push(card);
    return { card, burned: false };
  }
  side.discard.push(card);
  return { card, burned: true };
}

export function dealOpeningHands(state) {
  state.player.hand = [];
  state.regent.hand = [];
  state.player.deck = buildDeck('player', state.rng);
  state.regent.deck = buildDeck('regent', state.rng);
  // Shuffled decks alternate draws so opening hands are reproducible per seed.
  for (let i = 0; i < RULES.startHand; i += 1) {
    drawCard(state, 'player');
    drawCard(state, 'regent');
  }
}

export function putCardInHand(state, owner, card) {
  const side = state[owner];
  if (side.hand.length < RULES.handLimit) {
    side.hand.push(card);
    return true;
  }
  side.discard.push(card);
  return false;
}
