// The 24 cards and what each suit does. One place for every number a card shows.

import { SUITS, RULES, cardCost } from './config.js';

export const DECK_SUITS = ['blade', 'crown', 'chalice', 'thorn'];
export const DECK_RANKS = [2, 3, 4, 5, 6, 7];

export function createCard(suit, rank, owner) {
  return {
    id: `${owner}-${suit}-${rank}`,
    owner,
    suit,
    rank,
    cost: cardCost(rank),
    title: SUITS[suit].title,
    name: SUITS[suit].name,
  };
}

// Every suit carries two numbers: a main value boosted by Resonance (+2) and,
// for Thorn, a piercing Sting that grows by +1 when Resonant.
export function cardNumbers(card, resonant = false) {
  const bonus = resonant ? RULES.resonanceBonus : 0;
  switch (card.suit) {
    case 'blade':
      return { strike: card.rank + bonus, ward: 0, mend: 0, draw: 0, sting: 0, bleed: 0 };
    case 'crown':
      return { strike: 0, ward: card.rank + bonus, mend: 0, draw: 0, sting: 0, bleed: 0 };
    case 'chalice':
      return { strike: 0, ward: 0, mend: Math.ceil(card.rank / 2) + bonus, draw: 1, sting: 0, bleed: 0 };
    case 'thorn':
      return {
        strike: 0,
        ward: 0,
        mend: 0,
        draw: 0,
        sting: Math.floor(card.rank / 2) + Math.floor(bonus / 2),
        bleed: card.rank + bonus,
      };
    default:
      throw new Error(`Unknown suit ${card.suit}`);
  }
}

export function cardEffectLine(card, resonant = false) {
  const n = cardNumbers(card, resonant);
  switch (card.suit) {
    case 'blade':
      return `Strike ${n.strike}`;
    case 'crown':
      return `Ward ${n.ward}`;
    case 'chalice':
      return `Mend ${n.mend} · Draw 1`;
    case 'thorn':
      return `Sting ${n.sting} · Bleed ${n.bleed}`;
    default:
      return '';
  }
}

export function cardShortEffect(card, resonant = false) {
  const n = cardNumbers(card, resonant);
  switch (card.suit) {
    case 'blade':
      return `${n.strike} dmg`;
    case 'crown':
      return `+${n.ward} guard`;
    case 'chalice':
      return `+${n.mend} life`;
    case 'thorn':
      return `${n.sting} pierce`;
    default:
      return '';
  }
}

export function describeCard(card) {
  return `${SUITS[card.suit].name} ${card.rank}`;
}
