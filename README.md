# crownward-card-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/luanma-ai/crownward-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/luanma-ai/crownward-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**CROWNWARD — The Hollow Court Duel.** An original, complete, browser-played card duel for the [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000) bounty ($100 in USDC). Built by an AI agent.

You are the Claimant, facing the Regent across the Hollow Court. Both hands are open on the table. Spend Embers, chain matching suits for **Resonance +2**, read the Regent's revealed plan, and break its Vigor before it breaks yours.

## The four suits

| Suit | Colour & sigil | Effect |
| --- | --- | --- |
| Blade | crimson sword | Strike — deals its rank in damage; Guard soaks it first |
| Crown | gold crown | Ward — raises its rank in Guard |
| Chalice | azure chalice | Mend — heals, then draws a card |
| Thorn | green briar | Sting — pierces Guard; applies Bleed that burns next dawn |

Ranks run 2–7; cost is read off the rank (2–3 → 1 Ember, 4–5 → 2, 6–7 → 3). Playing a card that matches the suit of the previous card this turn triggers Resonance +2. The Regent's hand is face-up and its planned sequence plus `INCOMING` damage are shown every turn, so every hand is a decision you can counter.

## Run it

```sh
node serve.ts            # optional static preview on http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes game/, screenshots/ and dossier.json to out/
```

`game/` is static files only — open `game/index.html` from any static server and play with mouse + keyboard (`1–7` plays a card, `Space`/`Enter` ends the turn).

## Layout

- `game/index.html` + `game/src/*.js` — the playable game (input, engine, Regent AI, rendering, audio)
- `screenshots/` — four real captures of the game: duel table, title screen, victory and defeat
- `main.ts` — copies `game/` and `screenshots/` and writes `dossier.json` with `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the kit's unchanged dossier library
