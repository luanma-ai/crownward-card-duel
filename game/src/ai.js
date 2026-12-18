// The Regent's open-book AI: it plans a legal sequence from its visible hand,
// and the plan plus its incoming damage is shown to the player each turn.

import { RULES } from './config.js';
import { cardNumbers } from './cards.js';

export function nextTurnBudget(side) {
  return Math.min(RULES.maxEnergy, side.energy + 1);
}

export function planRegentTurn(state) {
  const regent = state.regent;
  const player = state.player;
  const budget = nextTurnBudget(regent);
  const hand = regent.hand;
  const regentLifeAfterBleed = Math.max(0, regent.life - regent.bleed);
  const missingLife = Math.max(0, regent.maxLife - regentLifeAfterBleed);
  let best = { ids: [], value: 0, raw: emptyRaw() };
  let nodes = 0;

  const explore = (mask, energy, lastSuit, seq, totals) => {
    nodes += 1;
    if (nodes > 60000) return;
    consider(seq, budget - energy, totals);
    for (let i = 0; i < hand.length; i += 1) {
      if (mask & (1 << i)) continue;
      const card = hand[i];
      if (card.cost > energy) continue;
      const resonant = lastSuit !== null && lastSuit === card.suit;
      const n = cardNumbers(card, resonant);
      seq.push(card.id);
      explore(
        mask | (1 << i),
        energy - card.cost,
        card.suit,
        seq,
        {
          strike: totals.strike + n.strike,
          ward: totals.ward + n.ward,
          mend: totals.mend + n.mend,
          draw: totals.draw + n.draw,
          sting: totals.sting + n.sting,
          bleed: totals.bleed + n.bleed,
        },
      );
      seq.pop();
    }
  };

  const consider = (seq, spent, totals) => {
    const absorbed = Math.min(player.guard, totals.strike);
    const through = totals.strike - absorbed;
    const lifeLoss = through + totals.sting + totals.bleed;
    const lethal = player.life > 0 && lifeLoss >= player.life;
    const heal = Math.min(totals.mend, missingLife);
    const value = lethal
      ? 5000 + totals.strike + lifeLoss - spent * 0.2 - seq.length * 0.1
      : lifeLoss * 12 + totals.ward * 2.4 + heal * 2.2 + totals.draw * 1.2 - spent * 0.2 + seq.length * 0.2;
    const better =
      value > best.value + 1e-9 ||
      (Math.abs(value - best.value) <= 1e-9 && (lifeLoss > best.raw.lifeLoss || (lifeLoss === best.raw.lifeLoss && spent < best.raw.spent)));
    if (better) {
      best = {
        ids: seq.slice(),
        value,
        raw: { ...totals, spent, absorbed, through, lifeLoss, lethal, heal },
      };
    }
  };

  explore(0, budget, null, [], emptyRaw());
  regent.plan = {
    ids: best.ids,
    budget,
    value: best.value,
    predicted: best.raw,
  };
  return regent.plan;
}

function emptyRaw() {
  return { strike: 0, ward: 0, mend: 0, draw: 0, sting: 0, bleed: 0, spent: 0, absorbed: 0, through: 0, lifeLoss: 0, lethal: false, heal: 0 };
}

// Re-simulates the stored plan against the player's current Guard, Vigor and
// Bleed so the INTENT panel drops live when the player raises a Crown Ward.
export function previewRegentPlan(state) {
  const plan = state.regent.plan || { ids: [], budget: nextTurnBudget(state.regent) };
  const entries = [];
  const totals = emptyRaw();
  let lastSuit = null;
  for (const id of plan.ids) {
    const card = state.regent.hand.find((c) => c.id === id);
    if (!card) continue;
    const resonant = lastSuit !== null && lastSuit === card.suit;
    const numbers = cardNumbers(card, resonant);
    entries.push({ card, resonant, numbers });
    totals.strike += numbers.strike;
    totals.ward += numbers.ward;
    totals.mend += numbers.mend;
    totals.draw += numbers.draw;
    totals.sting += numbers.sting;
    totals.bleed += numbers.bleed;
    totals.spent += card.cost;
    lastSuit = card.suit;
  }
  const guard = state.player.guard;
  const absorbed = Math.min(guard, totals.strike);
  const through = Math.max(0, totals.strike - absorbed);
  const existingBleed = state.player.bleed || 0;
  const bleed = existingBleed + totals.bleed;
  const incoming = through + totals.sting + bleed;
  const regentDiesFirst = state.regent.bleed > 0 && state.regent.bleed >= state.regent.life;
  const lethal = state.player.life > 0 && incoming >= state.player.life;
  return {
    entries,
    totals,
    absorbed,
    through,
    existingBleed,
    bleed,
    incoming,
    lifeAfter: state.player.life - incoming,
    lethal,
    regentDiesFirst,
    spent: totals.spent,
    budget: plan.budget,
  };
}
