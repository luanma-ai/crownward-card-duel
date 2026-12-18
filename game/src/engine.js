// CROWNWARD's rules engine: turns, Guard, Bleed, Resonance, Regent resolution, scoring.

import { RULES, SUITS } from './config.js';
import { cardNumbers, describeCard, cardEffectLine } from './cards.js';
import { mulberry32, dealOpeningHands, drawCard } from './deck.js';
import { planRegentTurn, previewRegentPlan } from './ai.js';

export function createGame(seed = 20261218) {
  return {
    seed,
    phase: 'title',
    winner: null,
    turn: 0,
    active: 'player',
    player: makeSide('player', 'YOU · THE CLAIMANT', 'CLAIMANT'),
    regent: makeSide('regent', 'THE REGENT', 'REGENT'),
    lastSuit: null,
    regentLastSuit: null,
    lastPlayed: { player: null, regent: null },
    stats: makeStats(),
    log: [],
    fxQueue: [],
    floaters: [],
    particles: [],
    rng: mulberry32(seed),
    startedAt: 0,
  };
}

function makeSide(owner, name, shortName) {
  return {
    owner,
    name,
    shortName,
    life: RULES.startLife,
    maxLife: RULES.startLife,
    guard: 0,
    energy: RULES.startEnergy,
    maxEnergy: RULES.maxEnergy,
    bleed: 0,
    deck: [],
    hand: [],
    discard: [],
  };
}

function makeStats() {
  return {
    player: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, healed: 0, guardGained: 0, guardBlocked: 0, bleedsApplied: 0 },
    regent: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, healed: 0, guardGained: 0, guardBlocked: 0, bleedsApplied: 0 },
  };
}

function resetSide(side, owner) {
  side.owner = owner;
  side.life = RULES.startLife;
  side.maxLife = RULES.startLife;
  side.guard = 0;
  side.energy = RULES.startEnergy;
  side.maxEnergy = RULES.maxEnergy;
  side.bleed = 0;
  side.deck = [];
  side.hand = [];
  side.discard = [];
}

export function logLine(state, side, tone, text, fx = []) {
  state.log.push({ turn: state.turn, side, tone: tone || 'system', text });
  if (state.log.length > 80) state.log.shift();
  for (const item of fx) state.fxQueue.push(item);
}

export function startGame(state, seed = state.seed || 20261218) {
  state.seed = seed >>> 0;
  state.phase = 'player';
  state.winner = null;
  state.turn = 1;
  state.active = 'player';
  state.lastSuit = null;
  state.regentLastSuit = null;
  state.lastPlayed = { player: null, regent: null };
  state.stats = makeStats();
  state.log = [];
  state.fxQueue = [];
  state.floaters = [];
  state.particles = [];
  state.rng = mulberry32(state.seed);
  resetSide(state.player, 'player');
  resetSide(state.regent, 'regent');
  dealOpeningHands(state);
  logLine(state, 'system', null, 'The Hollow Court falls silent. Claim the crown before the Regent takes your head.');
  logLine(state, 'player', null, 'YOUR MOVE — turn 1. Play cards, then end your turn.');
  state.regent.plan = planRegentTurn(state);
  state.startedAt = 1;
  return state;
}

export function playCard(state, side, cardIdOrIndex) {
  if (state.phase === 'win' || state.phase === 'loss') return { ok: false, reason: 'The duel is over' };
  if (side === 'player' && (state.phase !== 'player' || state.active !== 'player')) return { ok: false, reason: 'Not your move' };
  if (side === 'regent' && state.active !== 'regent') return { ok: false, reason: 'The Regent is not acting' };
  const actor = state[side];
  const index = typeof cardIdOrIndex === 'number'
    ? cardIdOrIndex
    : actor.hand.findIndex((c) => c.id === cardIdOrIndex);
  if (index < 0 || index >= actor.hand.length) return { ok: false, reason: 'No such card in hand' };
  const card = actor.hand[index];
  if (actor.energy < card.cost) return { ok: false, reason: `Needs ${costWord(card.cost)} embers` };

  actor.energy -= card.cost;
  actor.hand.splice(index, 1);
  actor.discard.push(card);
  const priorSuit = side === 'player' ? state.lastSuit : state.regentLastSuit;
  const resonant = priorSuit !== null && priorSuit === card.suit;
  const numbers = cardNumbers(card, resonant);
  if (side === 'player') state.lastSuit = card.suit;
  else state.regentLastSuit = card.suit;
  state.lastPlayed[side] = { card, resonant, numbers };
  state.stats[side].cardsPlayed += 1;

  const effect = applyCardEffect(state, side, card, numbers, resonant);
  const speaker = side === 'player' ? 'You' : 'The Regent';
  const chain = resonant ? ' · RESONANCE +2!' : '';
  logLine(state, side, card.suit, `${speaker} played ${describeCard(card)}${chain} — ${effect.summary}`, effect.fx);

  if (state[otherSide(side)].life <= 0) finishGame(state, side);
  return { ok: true, card, resonant, numbers, phase: state.phase, winner: state.winner };
}

function costWord(cost) {
  return cost === 1 ? '1' : String(cost);
}

function otherSide(side) {
  return side === 'player' ? 'regent' : 'player';
}

function applyCardEffect(state, source, card, numbers, resonant) {
  const actor = state[source];
  const targetKey = otherSide(source);
  const target = state[targetKey];
  const fx = [];
  const parts = [];

  if (card.suit === 'blade') {
    const absorbed = Math.min(target.guard, numbers.strike);
    target.guard -= absorbed;
    const through = numbers.strike - absorbed;
    target.life = Math.max(0, target.life - through);
    state.stats[source].damageDealt += through;
    state.stats[source].guardBlocked += absorbed;
    state.stats[targetKey].damageTaken += through;
    parts.push(absorbed > 0 ? `Strike ${numbers.strike} (${absorbed} blocked, ${through} through)` : `Strike ${numbers.strike} for ${through} damage`);
    if (absorbed > 0) fx.push({ target: targetKey, text: `GUARD -${absorbed}`, tone: 'guard' });
    fx.push({ target: targetKey, text: through > 0 ? `-${through}` : 'BLOCKED', tone: through > 0 ? 'damage' : 'guard' });
  } else if (card.suit === 'crown') {
    actor.guard += numbers.ward;
    state.stats[source].guardGained += numbers.ward;
    parts.push(`Ward ${numbers.ward} raised`);
    fx.push({ target: source, text: `+${numbers.ward} GUARD`, tone: 'guard' });
  } else if (card.suit === 'chalice') {
    const before = actor.life;
    actor.life = Math.min(actor.maxLife, actor.life + numbers.mend);
    const healed = actor.life - before;
    state.stats[source].healed += healed;
    const drew = drawCard(state, source);
    parts.push(`Mend ${healed}${numbers.mend > healed ? ` (of ${numbers.mend})` : ''} · Draw 1${drew.burned ? ' (hand full)' : ''}`);
    if (healed > 0) fx.push({ target: source, text: `+${healed} VIGOR`, tone: 'heal' });
    if (drew.card) fx.push({ target: source, text: 'DREW 1', tone: 'draw' });
  } else if (card.suit === 'thorn') {
    const pierce = numbers.sting;
    target.life = Math.max(0, target.life - pierce);
    target.bleed += numbers.bleed;
    state.stats[source].damageDealt += pierce;
    state.stats[targetKey].damageTaken += pierce;
    state.stats[source].bleedsApplied += numbers.bleed;
    parts.push(`Sting ${pierce} pierces Guard · Bleed ${numbers.bleed} applied`);
    fx.push({ target: targetKey, text: `-${pierce} PIERCE`, tone: 'pierce' });
    fx.push({ target: targetKey, text: `BLEED +${numbers.bleed}`, tone: 'bleed' });
  }
  return { summary: parts.join(' · '), fx };
}

function finishGame(state, winner) {
  if (state.phase === 'win' || state.phase === 'loss') return;
  state.winner = winner;
  state.phase = winner === 'player' ? 'win' : 'loss';
  state.active = 'player';
  if (winner === 'player') {
    logLine(state, 'system', 'crown', "The Regent's crown fractures. The Hollow Court bows — VICTORY!", []);
  } else {
    logLine(state, 'system', 'blade', 'Your Vigor gives out. The Regent prevails.', []);
  }
}

export function endPlayerTurn(state) {
  if (state.phase !== 'player' || state.active !== 'player') return { ok: false, reason: 'Not your move' };
  state.active = 'regent';
  state.regentLastSuit = null;
  // The Regent wakes: its old Guard falls away and it takes one Ember and one card.
  state.regent.guard = 0;
  state.regent.energy = Math.min(state.regent.maxEnergy, state.regent.energy + 1);
  logLine(state, 'system', null, `— THE REGENT'S TURN (turn ${state.turn}) —`);

  if (state.regent.bleed > 0) {
    const bleed = state.regent.bleed;
    state.regent.bleed = 0;
    state.regent.life = Math.max(0, state.regent.life - bleed);
    state.stats.player.damageDealt += bleed;
    state.stats.regent.damageTaken += bleed;
    logLine(state, 'player', 'thorn', `Bleed burns the Regent for ${bleed} before it can act (ignores Guard).`, [
      { target: 'regent', text: `-${bleed} BLEED`, tone: 'bleed' },
    ]);
    if (state.regent.life <= 0) {
      finishGame(state, 'player');
      return { ok: true, phase: state.phase };
    }
  }

  const planned = state.regent.plan && Array.isArray(state.regent.plan.ids) ? state.regent.plan.ids.slice() : [];
  for (const id of planned) {
    if (state.phase !== 'player') break;
    playCard(state, 'regent', id);
  }
  if (state.phase !== 'player') return { ok: true, phase: state.phase };

  drawCard(state, 'regent');

  // Begin the Claimant's next turn.
  state.turn += 1;
  state.active = 'player';
  state.player.guard = 0;
  state.lastSuit = null;

  if (state.player.bleed > 0) {
    const bleed = state.player.bleed;
    state.player.bleed = 0;
    state.player.life = Math.max(0, state.player.life - bleed);
    state.stats.regent.damageDealt += bleed;
    state.stats.player.damageTaken += bleed;
    logLine(state, 'regent', 'thorn', `The Regent's Iron Thorn drains you for ${bleed} at the start of your turn (ignores Guard).`, [
      { target: 'player', text: `-${bleed} BLEED`, tone: 'bleed' },
    ]);
    if (state.player.life <= 0) {
      finishGame(state, 'regent');
      return { ok: true, phase: state.phase };
    }
  }

  state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 1);
  drawCard(state, 'player');
  logLine(state, 'system', null, `YOUR MOVE — turn ${state.turn}.`);
  state.regent.plan = planRegentTurn(state);
  return { ok: true, phase: state.phase };
}

export function computeScore(state) {
  const s = state.stats.player;
  const winBonus = state.phase === 'win' ? 2000 + Math.max(0, 12 - state.turn) * 150 : 0;
  return Math.round(s.damageDealt * 45 + s.cardsPlayed * 20 + state.player.life * 15 + s.healed * 10 + winBonus);
}

export function scoreParts(state) {
  const s = state.stats.player;
  const winBonus = state.phase === 'win' ? 2000 + Math.max(0, 12 - state.turn) * 150 : 0;
  return {
    damage: s.damageDealt * 45,
    cards: s.cardsPlayed * 20,
    vigor: state.player.life * 15,
    mend: s.healed * 10,
    victory: winBonus,
    total: computeScore(state),
  };
}

export function summarizeState(state) {
  const plan = previewRegentPlan(state);
  return {
    phase: state.phase,
    winner: state.winner,
    turn: state.turn,
    active: state.active,
    score: computeScore(state),
    player: {
      life: state.player.life,
      guard: state.player.guard,
      energy: state.player.energy,
      bleed: state.player.bleed,
      hand: state.player.hand.map((c) => `${c.suit}:${c.rank}`),
      deck: state.player.deck.length,
      discard: state.player.discard.length,
    },
    regent: {
      life: state.regent.life,
      guard: state.regent.guard,
      energy: state.regent.energy,
      bleed: state.regent.bleed,
      hand: state.regent.hand.map((c) => `${c.suit}:${c.rank}`),
      deck: state.regent.deck.length,
      discard: state.regent.discard.length,
    },
    lastSuit: state.lastSuit,
    plan: {
      entries: plan.entries.map((e) => `${e.card.suit}:${e.card.rank}${e.resonant ? '!' : ''}`),
      incoming: plan.incoming,
      lethal: plan.lethal,
      budget: plan.budget,
      spent: plan.spent,
    },
    stats: JSON.parse(JSON.stringify(state.stats)),
    logCount: state.log.length,
    lastLogs: state.log.slice(-5).map((l) => l.text),
  };
}

export function previewIntent(state) {
  return previewRegentPlan(state);
}

export function cardTextFor(card, resonant) {
  return cardEffectLine(card, resonant);
}
