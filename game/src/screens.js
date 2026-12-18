// Composes the table, the title screen and the win/loss screens from render primitives.

import { WIDTH, HEIGHT, SUITS, SUIT_ORDER, PALETTE, FONT_DISPLAY, FONT_UI, clamp } from './config.js';
import { cardShortEffect } from './cards.js';
import { computeScore } from './engine.js';
import { previewRegentPlan } from './ai.js';
import { BOARD, handBoxes } from './layout.js';
import {
  drawBackground, drawPanel, drawCard, drawEmblem, drawSuitGlyph, drawEmber,
  drawGuardBadge, drawBleedBadge, drawLifeBar, drawPortrait, drawButton,
  drawFloaters, drawParticles, pathRoundRect, wrapLines, withAlpha,
} from './render.js';

export function drawScreen(ctx, state, view) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (state.phase === 'title') {
    drawBackground(ctx, view.time, 'title');
    drawTitleScreen(ctx, state, view);
    return;
  }
  drawBackground(ctx, view.time, 'table');
  drawBoard(ctx, state, view);
  if (state.phase === 'win' || state.phase === 'loss') {
    drawEndOverlay(ctx, state, view, state.phase);
  }
  drawFloaters(ctx, state);
  drawParticles(ctx, state);
}

function drawBoard(ctx, state, view) {
  drawTopBar(ctx, state);
  drawHudSide(ctx, state, 'regent');
  drawHudSide(ctx, state, 'player');
  drawLawsPanel(ctx, state);
  drawHands(ctx, state, view);
  drawTableau(ctx, state, view);
  drawPlanPanel(ctx, state, view);
  drawLogPanel(ctx, state);
  drawLegendPanel(ctx);
  drawDeckRow(ctx, state, view);
  drawHandLabels(ctx, state);
}

function drawTopBar(ctx, state) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, 56);
  g.addColorStop(0, 'rgba(4, 12, 10, 0.94)');
  g.addColorStop(1, 'rgba(6, 16, 13, 0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, 56);
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(20, 56);
  ctx.lineTo(WIDTH - 20, 56);
  ctx.stroke();

  drawSuitGlyph(ctx, 'crown', 44, 28, 30, PALETTE.goldBright);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 23px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillText('CROWNWARD', 68, 25);
  ctx.font = `bold 8.5px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(230, 210, 160, 0.68)';
  ctx.fillText('T H E   H O L L O W   C O U R T', 70, 43);

  // centre turn pill
  const label = state.phase === 'win' || state.phase === 'loss'
    ? 'DUEL COMPLETE'
    : state.turn <= 1 ? 'TURN 1 · YOUR MOVE' : `TURN ${state.turn} · YOUR MOVE`;
  ctx.font = `bold 13px ${FONT_UI}`;
  const tw = ctx.measureText(label).width + 44;
  pathRoundRect(ctx, 640 - tw / 2, 12, tw, 32, 16);
  ctx.fillStyle = 'rgba(22, 18, 11, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.goldBright;
  ctx.textAlign = 'center';
  ctx.font = `bold 13px ${FONT_UI}`;
  ctx.fillText(label, 640, 29);

  // right: renown score
  ctx.textAlign = 'right';
  ctx.font = `bold 20px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillText(computeScore(state).toLocaleString('en-US'), WIDTH - 34, 25);
  ctx.font = `bold 8.5px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(230, 210, 160, 0.68)';
  ctx.fillText('R E N O W N', WIDTH - 34, 43);
  ctx.restore();
}

function drawHandLabels(ctx, state) {
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = `bold 10px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(236, 211, 150, 0.75)';
  ctx.textAlign = 'center';
  ctx.fillText(`T H E   R E G E N T ' S   H A N D   ·   ${state.regent.hand.length}`, BOARD.regentHand.cx, BOARD.regentHand.labelY);
  ctx.textAlign = 'left';
  ctx.fillText(`Y O U R   H A N D   ·   ${state.player.hand.length}`, BOARD.center.x + 2, BOARD.playerHand.labelY);
  ctx.restore();
}

function drawHudSide(ctx, state, side) {
  const rect = BOARD.left[side];
  const actor = state[side];
  drawPanel(ctx, rect, null);
  const port = BOARD.portraits[side];
  drawPortrait(ctx, port.x, port.y, port.r, side);
  const tx = 130;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold 15px ${FONT_UI}`;
  ctx.fillStyle = side === 'regent' ? '#ffd7d9' : '#fff3cf';
  ctx.fillText(actor.name, tx, rect.y + 27);
  ctx.font = `bold 8px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(220, 205, 170, 0.6)';
  ctx.fillText(side === 'regent' ? 'KEEPER OF THE HOLLOW CROWN' : 'CHALLENGER FOR THE HOLLOW CROWN', tx, rect.y + 41);

  // Vigor number + bar
  ctx.font = `bold 33px ${FONT_DISPLAY}`;
  ctx.fillStyle = actor.life <= 6 ? '#ff7d85' : side === 'regent' ? '#ffdada' : '#f7f0dc';
  ctx.fillText(String(actor.life), tx, rect.y + 78);
  const lw = ctx.measureText(String(actor.life)).width;
  ctx.font = `bold 15px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(222, 205, 166, 0.72)';
  ctx.fillText(`/ ${actor.maxLife}`, tx + lw + 6, rect.y + 76);
  ctx.font = `bold 8.5px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(222, 205, 166, 0.65)';
  ctx.textAlign = 'right';
  ctx.fillText('V I G O R', tx + 188, rect.y + 58);
  ctx.textAlign = 'left';
  const lifeA = side === 'regent' ? '#ef5a67' : '#69dfa0';
  const lifeB = side === 'regent' ? '#8a1624' : '#1f7d56';
  drawLifeBar(ctx, tx, rect.y + 86, 190, 15, actor.life, actor.maxLife, lifeA, lifeB);

  // badges row: guard + embers
  const rowY = rect.y + 110;
  drawGuardBadge(ctx, tx, rowY, actor.guard);
  const energyX = tx + 116;
  for (let i = 0; i < actor.maxEnergy; i += 1) {
    drawEmber(ctx, energyX + i * 17, rowY + 12, 6.2, i < actor.energy);
  }
  ctx.font = `bold 8px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(222, 205, 166, 0.55)';
  ctx.textAlign = 'center';
  ctx.fillText('E M B E R S', energyX + 34, rowY - 1);
  ctx.textAlign = 'left';

  // bleed + piles
  const row2 = rect.y + 142;
  drawBleedBadge(ctx, tx, row2, actor.bleed);
  ctx.font = `bold 9.5px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(222, 205, 166, 0.62)';
  ctx.textAlign = 'right';
  ctx.fillText(`DECK ${actor.deck.length} · DISCARD ${actor.discard.length}`, tx + 190, row2 + 13);
  ctx.textAlign = 'left';

  if (side === 'player') {
    ctx.font = `bold 9.5px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(230, 189, 85, 0.72)';
    ctx.fillText('R E N O W N', tx, rect.y + 186);
    ctx.font = `bold 27px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillText(computeScore(state).toLocaleString('en-US'), tx, rect.y + 214);
    ctx.textAlign = 'right';
    ctx.font = `bold 10px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(222, 205, 166, 0.62)';
    ctx.fillText(`TURN ${Math.max(1, state.turn)}`, tx + 190, rect.y + 212);
    ctx.textAlign = 'left';
  } else {
    ctx.font = `bold 8.5px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(230, 189, 85, 0.68)';
    ctx.fillText('O P E N  H A N D  ·  P L A N  R E V E A L E D', tx, rect.y + 178);
  }
  ctx.restore();
}

function drawLawsPanel(ctx, state) {
  const rect = BOARD.left.laws;
  drawPanel(ctx, rect, 'LAWS OF THE COURT');
  const rows = [
    ['blade', 'Strike — Guard takes the first blow'],
    ['crown', 'Ward — Guard soaks every strike'],
    ['chalice', 'Mend — heal, then draw a card'],
    ['thorn', 'Sting pierces; Bleed burns next dawn'],
  ];
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  rows.forEach(([suitKey, text], i) => {
    const y = rect.y + 44 + i * 23;
    const suit = SUITS[suitKey];
    ctx.fillStyle = withAlpha(suit.color, 0.2);
    ctx.beginPath();
    ctx.arc(rect.x + 24, y, 9, 0, Math.PI * 2);
    ctx.fill();
    drawSuitGlyph(ctx, suitKey, rect.x + 24, y, 12, suit.bright);
    ctx.font = `bold 10.5px ${FONT_UI}`;
    ctx.fillStyle = suit.bright;
    ctx.fillText(suit.name.toUpperCase(), rect.x + 39, y);
    ctx.font = `9.5px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(238, 229, 208, 0.82)';
    ctx.fillText(text, rect.x + 82, y);
  });
  // resonance ribbon
  pathRoundRect(ctx, rect.x + 14, rect.y + 131, rect.w - 28, 26, 13);
  ctx.fillStyle = 'rgba(230, 189, 85, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = `bold 9.5px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.textAlign = 'center';
  ctx.fillText('SAME SUIT TWICE IN A TURN · RESONANCE +2', rect.x + rect.w / 2, rect.y + 145);
  ctx.restore();
}

function drawHands(ctx, state, view) {
  // Regent's open hand, drawn face-up and slightly smaller.
  const regentBoxes = handBoxes(state, 'regent');
  for (const box of regentBoxes) {
    drawCard(ctx, box.card, box, { affordable: true });
  }
  // Player's hand with hover lift.
  const boxes = handBoxes(state, 'player');
  const hover = view.hoverIndex;
  const drawOne = (box) => {
    const isHover = box.index === hover && state.phase === 'player';
    const resonant = state.lastSuit !== null && box.card.suit === state.lastSuit;
    const drawBox = isHover
      ? { ...box, cy: box.cy - 22, rot: 0 }
      : box;
    drawCard(ctx, box.card, drawBox, {
      resonant,
      hovered: isHover,
      affordable: state.player.energy >= box.card.cost,
      scale: isHover ? 1.04 : 1,
    });
  };
  for (const box of boxes) if (box.index !== hover) drawOne(box);
  if (hover >= 0 && hover < boxes.length) drawOne(boxes[hover]);
}

function drawTableau(ctx, state, view) {
  const t = BOARD.tableau;
  ctx.save();
  const lastP = state.lastPlayed.player;
  const lastR = state.lastPlayed.regent;
  const cy = t.cy;
  // subtle stage glow
  const glow = ctx.createRadialGradient(t.centerX, cy, 20, t.centerX, cy, 210);
  glow.addColorStop(0, 'rgba(230, 189, 85, 0.10)');
  glow.addColorStop(1, 'rgba(230, 189, 85, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(340, 264, 648, 168);

  // played cards
  const drawPlayed = (played, label, x, rot, sideKey) => {
    ctx.font = `bold 8.5px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(230, 210, 165, 0.68)';
    ctx.fillText(label, x, 282);
    if (!played) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      pathRoundRect(ctx, x - 44, cy - 62, 88, 124, 7);
      ctx.strokeStyle = 'rgba(230, 205, 150, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `9px ${FONT_UI}`;
      ctx.fillStyle = 'rgba(230, 205, 150, 0.3)';
      ctx.fillText('awaiting a card', x, cy);
      ctx.restore();
      return;
    }
    const box = { card: played.card, x: x - 44, y: cy - 62, w: 88, h: 124, cx: x, cy, rot };
    drawCard(ctx, played.card, box, {
      resonant: played.resonant,
      affordable: true,
      scale: 1,
      glowColor: played.resonant ? 'rgba(255, 214, 110, 0.9)' : sideKey === 'player' ? 'rgba(120, 220, 170, 0.35)' : 'rgba(255, 120, 130, 0.35)',
    });
  };
  drawPlayed(lastP, 'Y O U   P L A Y E D', t.leftX, -0.065, 'player');
  drawPlayed(lastR, 'R E G E N T   P L A Y E D', t.rightX, 0.065, 'regent');

  // central resonance medallion
  const mx = t.centerX;
  const my = cy + 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.beginPath();
  ctx.arc(mx, my, 46, 0, Math.PI * 2);
  const ring = ctx.createLinearGradient(mx - 46, my - 46, mx + 46, my + 46);
  ring.addColorStop(0, '#f3d27d');
  ring.addColorStop(0.5, '#7b5a20');
  ring.addColorStop(1, '#f7e2a1');
  ctx.strokeStyle = ring;
  ctx.lineWidth = 3;
  ctx.stroke();
  const disc = ctx.createRadialGradient(mx - 12, my - 16, 3, mx, my, 44);
  disc.addColorStop(0, '#163b30');
  disc.addColorStop(1, '#07130f');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(mx, my, 43, 0, Math.PI * 2);
  ctx.fill();
  if (state.lastSuit) {
    const suit = SUITS[state.lastSuit];
    ctx.save();
    ctx.shadowColor = suit.glow;
    ctx.shadowBlur = 16;
    drawEmblem(ctx, state.lastSuit, mx, my - 4, 27, 0);
    ctx.restore();
    ctx.font = `bold 8.5px ${FONT_UI}`;
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillText('R E S O N A N C E', mx, 306);
    ctx.font = `bold 10px ${FONT_UI}`;
    ctx.fillStyle = suit.bright;
    ctx.fillText(`${suit.name.toUpperCase()} CHAIN · +2`, mx, 412);
  } else {
    drawSuitGlyph(ctx, 'crown', mx, my - 3, 34, 'rgba(230, 189, 85, 0.55)');
    ctx.font = `bold 8.5px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(230, 189, 85, 0.7)';
    ctx.fillText('R E S O N A N C E', mx, 306);
    ctx.font = `9.5px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(230, 210, 165, 0.55)';
    ctx.fillText('MATCH THE PREVIOUS SUIT', mx, 412);
  }
  ctx.restore();
  ctx.restore();
}

function drawPlanPanel(ctx, state, view) {
  const rect = BOARD.right.plan;
  const intent = previewRegentPlan(state);
  const urgent = intent.lethal && !intent.regentDiesFirst;
  drawPanel(ctx, rect, "THE REGENT'S PLAN", urgent ? '#ff6b73' : PALETTE.gold);

  ctx.save();
  // planned card chips, two columns
  const entries = intent.entries;
  if (entries.length === 0) {
    ctx.font = `italic 11px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(230, 216, 190, 0.6)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('The Regent holds its breath.', rect.x + 16, rect.y + 48);
  } else {
    const shown = entries.slice(0, 6);
    shown.forEach((entry, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = rect.x + 14 + col * 120;
      const cy = rect.y + 40 + row * 24;
      pathRoundRect(ctx, cx, cy, 116, 21, 6);
      ctx.fillStyle = entry.resonant ? 'rgba(230, 189, 85, 0.16)' : 'rgba(255, 255, 255, 0.045)';
      ctx.fill();
      ctx.strokeStyle = entry.resonant ? 'rgba(230, 189, 85, 0.65)' : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
      const suit = SUITS[entry.card.suit];
      ctx.beginPath();
      ctx.arc(cx + 13, cy + 11, 8, 0, Math.PI * 2);
      ctx.fillStyle = suit.dark;
      ctx.fill();
      drawSuitGlyph(ctx, entry.card.suit, cx + 13, cy + 11, 11, suit.bright);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 10.5px ${FONT_UI}`;
      ctx.fillStyle = suit.bright;
      ctx.fillText(`${entry.card.name} ${entry.card.rank}`, cx + 26, cy + 11);
      if (entry.resonant) {
        ctx.textAlign = 'right';
        ctx.fillStyle = PALETTE.goldBright;
        ctx.font = `bold 9px ${FONT_UI}`;
        ctx.fillText('+2', cx + 111, cy + 11);
      }
    });
  }

  ctx.strokeStyle = 'rgba(230, 189, 85, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rect.x + 14, rect.y + 122);
  ctx.lineTo(rect.x + rect.w - 14, rect.y + 122);
  ctx.stroke();

  // incoming line
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const flash = 0.65 + 0.35 * Math.sin(view.time * 6);
  ctx.font = `bold 29px ${FONT_DISPLAY}`;
  ctx.fillStyle = intent.regentDiesFirst ? PALETTE.good : urgent ? `rgba(255, 92, 102, ${flash})` : '#ffe9b8';
  ctx.fillText(`INCOMING ${intent.incoming}`, rect.x + 14, rect.y + 154);

  if (intent.regentDiesFirst) {
    ctx.textAlign = 'right';
    ctx.font = `bold 9px ${FONT_UI}`;
    ctx.fillStyle = PALETTE.good;
    ctx.fillText('REGENT BLEEDS OUT', rect.x + rect.w - 14, rect.y + 132);
  } else if (intent.lethal) {
    ctx.textAlign = 'right';
    ctx.font = `bold 10px ${FONT_UI}`;
    ctx.fillStyle = `rgba(255, 110, 118, ${flash})`;
    ctx.fillText('L E T H A L', rect.x + rect.w - 14, rect.y + 134);
  }

  // breakdown
  const bits = [];
  if (intent.totals.strike > 0) bits.push(`STRIKE ${intent.totals.strike} − GUARD ${intent.absorbed} = ${intent.through}`);
  if (intent.totals.sting > 0) bits.push(`STING ${intent.totals.sting}`);
  if (intent.bleed > 0) bits.push(`BLEED ${intent.bleed}`);
  if (bits.length === 0) bits.push('NO DAMAGE — IT BUILDS ITS WALL');
  ctx.textAlign = 'left';
  ctx.font = `bold 9px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(238, 222, 190, 0.78)';
  ctx.fillText(bits.join(' · '), rect.x + 14, rect.y + 173);

  const parts = [`PLAN COST ${intent.spent} / ${intent.budget} EMBERS`];
  if (state.regent.bleed > 0) parts.push(`REGENT BLEED ${state.regent.bleed}`);
  ctx.font = `bold 8.5px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(230, 189, 85, 0.72)';
  ctx.fillText(parts.join(' · '), rect.x + 14, rect.y + 188);
  ctx.restore();
}

function drawLogPanel(ctx, state) {
  const rect = BOARD.right.log;
  drawPanel(ctx, rect, 'COMBAT LOG');
  ctx.save();
  const entries = state.log.slice(-7);
  let y = rect.y + 42;
  const bottom = rect.y + rect.h - 10;
  const drawn = [];
  for (let i = entries.length - 1; i >= 0 && drawn.length < 5; i -= 1) {
    const entry = entries[i];
    if (entry.side === 'system' && entries.length > 1 && drawn.length >= 1) {
      // keep system lines only as short separators
      drawn.push({ entry, lines: [entry.text.slice(0, 44)] });
      continue;
    }
    drawn.push({ entry, lines: null });
  }
  drawn.reverse();
  ctx.font = `10px ${FONT_UI}`;
  for (const item of drawn) {
    const { entry } = item;
    const tone = entry.tone && SUITS[entry.tone] ? SUITS[entry.tone].bright : entry.side === 'player' ? '#f2e3b8' : entry.side === 'regent' ? '#f0aeb2' : '#d9c07a';
    const maxWidth = rect.w - 42;
    const lines = wrapLines(ctx, entry.text, maxWidth).slice(0, 2);
    const color = entry.side === 'system' ? 'rgba(220, 200, 150, 0.72)' : entry.side === 'player' ? '#f2ecd9' : '#efd2cf';
    const blockH = lines.length * 12 + 4;
    if (y + blockH > bottom && drawn.length > 2) break;
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.arc(rect.x + 16, y - 3.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = entry.side === 'system' ? `italic 9.5px ${FONT_UI}` : `10px ${FONT_UI}`;
    ctx.fillStyle = color;
    lines.forEach((line, li) => {
      let text = line;
      if (li === 1 && wrapLines(ctx, entry.text, maxWidth).length > 2) {
        text = `${line.slice(0, Math.max(0, line.length - 1))}…`;
      }
      ctx.fillText(text, rect.x + 24, y + li * 12);
    });
    y += blockH + 3;
  }
  ctx.restore();
}

function drawLegendPanel(ctx) {
  const rect = BOARD.right.legend;
  drawPanel(ctx, rect, 'SUITS & SIGILS');
  const rows = [
    ['blade', 'Strike · guard first'],
    ['crown', 'Ward · blocks strikes'],
    ['chalice', 'Mend · draw a card'],
    ['thorn', 'Sting · Bleed at dawn'],
  ];
  ctx.save();
  rows.forEach(([suitKey, text], i) => {
    const y = rect.y + 41 + i * 18;
    const suit = SUITS[suitKey];
    ctx.beginPath();
    ctx.arc(rect.x + 24, y, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = suit.deep;
    ctx.fill();
    ctx.strokeStyle = withAlpha(suit.color, 0.7);
    ctx.lineWidth = 1;
    ctx.stroke();
    drawSuitGlyph(ctx, suitKey, rect.x + 24, y, 11, suit.bright);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 10px ${FONT_UI}`;
    ctx.fillStyle = suit.bright;
    ctx.fillText(suit.name.toUpperCase(), rect.x + 38, y);
    ctx.textAlign = 'right';
    ctx.font = `9.5px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(236, 226, 204, 0.78)';
    ctx.fillText(text, rect.x + rect.w - 12, y);
  });
  ctx.textAlign = 'center';
  ctx.font = `bold 8.5px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(230, 189, 85, 0.78)';
  ctx.fillText('MATCHING SUIT TWICE = RESONANCE +2', rect.x + rect.w / 2, rect.y + rect.h - 9);
  ctx.restore();
}

function drawDeckRow(ctx, state, view) {
  const btn = BOARD.right.endButton;
  const enabled = state.phase === 'player';
  const pulse = 0.5 + 0.5 * Math.sin(view.time * 3.2);
  drawButton(ctx, btn, 'END TURN', 'SPACE / ENTER', {
    disabled: !enabled,
    pulse: enabled ? pulse : 0,
  });
  if (enabled && view.hoverButton) {
    pathRoundRect(ctx, btn.x - 2, btn.y - 2, btn.w + 4, btn.h + 4, 14);
    ctx.strokeStyle = 'rgba(255, 250, 225, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 9.5px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(236, 224, 198, 0.72)';
  ctx.fillText(`YOUR DECK ${state.player.deck.length} · DISCARD ${state.player.discard.length}`, BOARD.right.deckInfo.x, BOARD.right.deckInfo.y);
  ctx.textAlign = 'right';
  ctx.fillText(`REGENT DECK ${state.regent.deck.length}`, BOARD.right.deckInfo.x + BOARD.right.endButton.w, BOARD.right.deckInfo.y);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(230, 208, 160, 0.5)';
  ctx.font = `8.5px ${FONT_UI}`;
  ctx.fillText('CLICK A CARD OR PRESS 1–7 TO PLAY IT · SPACE ENDS YOUR TURN', 640, 700);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Title screen
// ---------------------------------------------------------------------------

export function drawTitleScreen(ctx, state, view) {
  const time = view.time;
  ctx.save();
  // golden halo behind the title
  const halo = ctx.createRadialGradient(640, 170, 20, 640, 170, 430);
  halo.addColorStop(0, 'rgba(255, 214, 120, 0.26)');
  halo.addColorStop(0.5, 'rgba(230, 170, 70, 0.08)');
  halo.addColorStop(1, 'rgba(230, 170, 70, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // crest
  ctx.save();
  ctx.translate(640, 114);
  ctx.shadowColor = 'rgba(255, 210, 110, 0.8)';
  ctx.shadowBlur = 26;
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  drawSuitGlyph(ctx, 'crown', 0, 0, 58, '#ffe6a2');
  ctx.restore();

  // title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.save();
  ctx.shadowColor = 'rgba(255, 190, 80, 0.55)';
  ctx.shadowBlur = 30;
  const titleGrad = ctx.createLinearGradient(0, 152, 0, 246);
  titleGrad.addColorStop(0, '#fff6d8');
  titleGrad.addColorStop(0.42, '#f0c765');
  titleGrad.addColorStop(0.75, '#c08b2f');
  titleGrad.addColorStop(1, '#8b5c1a');
  ctx.font = `bold 112px ${FONT_DISPLAY}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(28, 16, 5, 0.9)';
  ctx.strokeText('CROWNWARD', 640, 240);
  ctx.fillStyle = titleGrad;
  ctx.fillText('CROWNWARD', 640, 240);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();

  // subtitle with flanking rules
  ctx.font = `bold 14px ${FONT_UI}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  ctx.fillStyle = '#f4dfa8';
  ctx.fillText('A DUEL OF CROWNS, BLADES, CHALICES & THORNS', 640, 278);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.5)';
  ctx.lineWidth = 1.2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(640 + dir * 250, 273);
    ctx.lineTo(640 + dir * 380, 273);
    ctx.stroke();
    ctx.save();
    ctx.translate(640 + dir * 390, 273);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(230, 189, 85, 0.7)';
    ctx.fillRect(-3.5, -3.5, 7, 7);
    ctx.restore();
  }

  // the four suit cards fanned across the table
  const fan = [
    { suit: 'blade', rank: 6, x: 430, y: 432, rot: -0.2, order: 0 },
    { suit: 'crown', rank: 5, x: 568, y: 408, rot: -0.07, order: 1 },
    { suit: 'chalice', rank: 6, x: 712, y: 408, rot: 0.07, order: 2 },
    { suit: 'thorn', rank: 5, x: 850, y: 432, rot: 0.2, order: 3 },
  ];
  const bob = Math.sin(time * 1.4) * 2;
  for (const item of fan) {
    const w = 150;
    const h = 208;
    const card = { suit: item.suit, rank: item.rank, cost: item.rank <= 3 ? 1 : item.rank <= 5 ? 2 : 3, name: SUITS[item.suit].name, title: SUITS[item.suit].title };
    const box = { card, x: item.x - w / 2, y: item.y - h / 2, w, h, cx: item.x, cy: item.y + bob, rot: item.rot };
    drawCard(ctx, card, box, { affordable: true, glowColor: SUITS[item.suit].glow });
  }

  // side legend around the fan
  const legend = [
    { suit: 'blade', x: 98, y: 362, side: 'left' },
    { suit: 'crown', x: 98, y: 446, side: 'left' },
    { suit: 'chalice', x: 1182, y: 362, side: 'right' },
    { suit: 'thorn', x: 1182, y: 446, side: 'right' },
  ];
  for (const item of legend) {
    const suit = SUITS[item.suit];
    const iconX = item.side === 'left' ? item.x : item.x;
    const textX = item.side === 'left' ? item.x + 34 : item.x - 34;
    drawEmblem(ctx, item.suit, iconX, item.y, 23, 8);
    ctx.textAlign = item.side === 'left' ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 14px ${FONT_UI}`;
    ctx.fillStyle = suit.bright;
    ctx.fillText(suit.name.toUpperCase(), textX, item.y - 10);
    ctx.font = `10px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(240, 232, 212, 0.8)';
    const desc = item.suit === 'blade' ? 'Strike through Guard' : item.suit === 'crown' ? 'Ward soaks every blow' : item.suit === 'chalice' ? 'Mend Vigor · Draw 1' : 'Sting pierces · Bleed burns';
    ctx.fillText(desc, textX, item.y + 10);
  }

  // call to action
  const btn = { x: 420, y: 566, w: 440, h: 64 };
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
  drawButton(ctx, btn, 'CLAIM YOUR SEAT', 'CLICK OR PRESS ENTER', { pulse });
  if (view.hoverButton) {
    pathRoundRect(ctx, btn.x - 2, btn.y - 2, btn.w + 4, btn.h + 4, 14);
    ctx.strokeStyle = 'rgba(255, 250, 225, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 11px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(244, 223, 168, 0.85)';
  ctx.fillText('24 VIGOR  ·  5 EMBERS  ·  4 SUITS  ·  ONE HOLLOW CROWN', 640, 654);
  ctx.font = `10px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(236, 226, 204, 0.62)';
  ctx.fillText('CLICK CARDS TO PLAY  ·  SPACE ENDS YOUR TURN  ·  MATCHING SUITS TRIGGER RESONANCE +2', 640, 676);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Victory / defeat overlays
// ---------------------------------------------------------------------------

function drawEndOverlay(ctx, state, view, kind) {
  const time = view.time;
  const win = kind === 'win';
  ctx.save();
  if (win) {
    const g = ctx.createRadialGradient(640, 150, 30, 640, 330, 720);
    g.addColorStop(0, 'rgba(255, 205, 90, 0.24)');
    g.addColorStop(0.45, 'rgba(8, 14, 10, 0.74)');
    g.addColorStop(1, 'rgba(3, 7, 5, 0.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // sweeping light rays
    ctx.save();
    ctx.translate(640, 140);
    for (let i = 0; i < 18; i += 1) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 18 + time * 0.12);
      const rg = ctx.createLinearGradient(0, 0, 640, 0);
      rg.addColorStop(0, 'rgba(255, 224, 150, 0.22)');
      rg.addColorStop(1, 'rgba(255, 224, 150, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(20, -14);
      ctx.lineTo(680, -74);
      ctx.lineTo(680, 74);
      ctx.lineTo(20, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else {
    const g = ctx.createRadialGradient(640, 320, 40, 640, 360, 760);
    g.addColorStop(0, 'rgba(120, 22, 30, 0.28)');
    g.addColorStop(0.5, 'rgba(14, 5, 7, 0.82)');
    g.addColorStop(1, 'rgba(3, 2, 3, 0.94)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  // crown crest
  ctx.save();
  ctx.translate(640, 122);
  ctx.shadowColor = win ? 'rgba(255, 210, 110, 0.95)' : 'rgba(180, 40, 55, 0.6)';
  ctx.shadowBlur = 28;
  ctx.rotate(win ? 0 : -0.12);
  drawSuitGlyph(ctx, 'crown', 0, 0, win ? 96 : 88, win ? '#ffe6a2' : '#b9858b');
  if (!win) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(28, 8, 10, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, -42);
    ctx.lineTo(6, -12);
    ctx.lineTo(-8, 8);
    ctx.lineTo(12, 34);
    ctx.stroke();
  }
  ctx.restore();

  // headline
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.save();
  if (win) {
    ctx.shadowColor = 'rgba(255, 190, 80, 0.65)';
    ctx.shadowBlur = 26;
    const tg = ctx.createLinearGradient(0, 174, 0, 256);
    tg.addColorStop(0, '#fff7dc');
    tg.addColorStop(0.45, '#f2cb6c');
    tg.addColorStop(1, '#b07a25');
    ctx.font = `bold 104px ${FONT_DISPLAY}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(26, 14, 4, 0.9)';
    ctx.strokeText(win ? 'VICTORY' : 'DEFEAT', 640, 252);
    ctx.fillStyle = tg;
    ctx.fillText('VICTORY', 640, 252);
  } else {
    ctx.shadowColor = 'rgba(160, 30, 45, 0.6)';
    ctx.shadowBlur = 24;
    const tg = ctx.createLinearGradient(0, 174, 0, 256);
    tg.addColorStop(0, '#ffd9dc');
    tg.addColorStop(0.45, '#e06f7a');
    tg.addColorStop(1, '#7f1d2a');
    ctx.font = `bold 104px ${FONT_DISPLAY}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20, 4, 6, 0.92)';
    ctx.strokeText('DEFEAT', 640, 252);
    ctx.fillStyle = tg;
    ctx.fillText('DEFEAT', 640, 252);
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();

  ctx.font = `bold 21px ${FONT_UI}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
  ctx.fillStyle = win ? '#ffeab4' : '#e7b7bc';
  ctx.fillText(win ? 'THE CROWN IS YOURS' : 'THE REGENT PREVAILS', 640, 298);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  // record panel
  const panel = { x: 380, y: 330, w: 520, h: 200 };
  drawPanel(ctx, panel, win ? 'THE RECORD OF THE DUEL' : 'WHAT THE COURT REMEMBERS');
  const ps = state.stats.player;
  const rows = win
    ? [
        ['TURNS TAKEN', String(state.turn)],
        ['CARDS PLAYED', String(ps.cardsPlayed)],
        ['DAMAGE TO THE REGENT', String(ps.damageDealt)],
        ['VIGOR REMAINING', `${state.player.life} / ${state.player.maxLife}`],
      ]
    : [
        ['TURNS SURVIVED', String(state.turn)],
        ['CARDS PLAYED', String(ps.cardsPlayed)],
        ['DAMAGE TO THE REGENT', String(ps.damageDealt)],
        ['THE REGENT KEEPS', `${state.regent.life} / ${state.regent.maxLife} VIGOR`],
      ];
  ctx.save();
  rows.forEach(([label, value], i) => {
    const y = panel.y + 48 + i * 27;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 10.5px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(236, 224, 198, 0.72)';
    ctx.fillText(label, panel.x + 26, y);
    ctx.textAlign = 'right';
    ctx.font = `bold 15px ${FONT_UI}`;
    ctx.fillStyle = '#fff1c9';
    ctx.fillText(value, panel.x + panel.w - 26, y);
  });
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panel.x + 24, panel.y + 152);
  ctx.lineTo(panel.x + panel.w - 24, panel.y + 152);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `bold 10px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(230, 189, 85, 0.85)';
  ctx.fillText('R E N O W N   S C O R E', panel.x + 26, panel.y + 176);
  ctx.textAlign = 'right';
  ctx.font = `bold 30px ${FONT_DISPLAY}`;
  ctx.fillStyle = win ? '#ffe9ac' : '#f2d7bd';
  ctx.fillText(computeScore(state).toLocaleString('en-US'), panel.x + panel.w - 26, panel.y + 176);
  ctx.restore();

  // action button
  const btn = { x: 440, y: 556, w: 400, h: 62 };
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
  drawButton(ctx, btn, win ? 'DUEL AGAIN' : 'TRY AGAIN', 'ENTER OR CLICK', { pulse, tone: win ? 'gold' : 'crimson' });
  if (view.hoverButton) {
    pathRoundRect(ctx, btn.x - 2, btn.y - 2, btn.w + 4, btn.h + 4, 14);
    ctx.strokeStyle = 'rgba(255, 250, 225, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 12px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(236, 226, 204, 0.62)';
  ctx.fillText(win ? 'The Hollow Court remembers your name.' : 'The throne stays cold — for now.', 640, 644);
  ctx.restore();
}

export function titleHitButton(x, y) {
  return x >= 420 && x <= 860 && y >= 566 && y <= 630;
}

export function endHitButton(x, y) {
  return x >= 440 && x <= 840 && y >= 556 && y <= 618;
}
