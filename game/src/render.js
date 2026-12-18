// Low-level canvas primitives: table, cards, heraldic glyphs, panels, bars and buttons.

import { SUITS, PALETTE, FONT_DISPLAY, FONT_UI, WIDTH, HEIGHT, clamp } from './config.js';
import { cardEffectLine } from './cards.js';

export function pathRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function withAlpha(hex, alpha) {
  if (hex.startsWith('rgba')) return hex;
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function wrapLines(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawEmblem(ctx, suitKey, cx, cy, r, glow = 0) {
  const suit = SUITS[suitKey];
  ctx.save();
  if (glow > 0) {
    ctx.shadowColor = suit.glow;
    ctx.shadowBlur = glow;
  }
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.15, cx, cy, r);
  g.addColorStop(0, suit.dark);
  g.addColorStop(0.62, suit.deep);
  g.addColorStop(1, '#0b0907');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = suit.bright;
  ctx.lineWidth = Math.max(1.2, r * 0.09);
  ctx.beginPath();
  ctx.arc(cx, cy, r - ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(suit.light, 0.35);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
  ctx.stroke();
  drawSuitGlyph(ctx, suitKey, cx, cy, r * 1.32, suit.light);
  ctx.restore();
}

export function drawSuitGlyph(ctx, suitKey, cx, cy, size, color) {
  const u = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  if (suitKey === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-0.86 * u, 0.26 * u);
    ctx.lineTo(-0.86 * u, -0.26 * u);
    ctx.lineTo(-0.52 * u, 0.1 * u);
    ctx.lineTo(-0.3 * u, -0.72 * u);
    ctx.lineTo(0, 0.02 * u);
    ctx.lineTo(0.3 * u, -0.72 * u);
    ctx.lineTo(0.52 * u, 0.1 * u);
    ctx.lineTo(0.86 * u, -0.26 * u);
    ctx.lineTo(0.86 * u, 0.26 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-0.86 * u, 0.34 * u, 1.72 * u, 0.26 * u);
    for (const [px, py] of [[-0.3, -0.84], [0.3, -0.84], [0, -0.12]]) {
      ctx.beginPath();
      ctx.arc(px * u, py * u, 0.13 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (suitKey === 'blade') {
    ctx.beginPath();
    ctx.moveTo(0, -0.98 * u);
    ctx.lineTo(0.3 * u, -0.5 * u);
    ctx.lineTo(0.24 * u, 0.26 * u);
    ctx.lineTo(-0.24 * u, 0.26 * u);
    ctx.lineTo(-0.3 * u, -0.5 * u);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-0.7 * u, 0.28 * u);
    ctx.lineTo(0.7 * u, 0.28 * u);
    ctx.lineTo(0.6 * u, 0.46 * u);
    ctx.lineTo(-0.6 * u, 0.46 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-0.11 * u, 0.44 * u, 0.22 * u, 0.36 * u);
    ctx.beginPath();
    ctx.arc(0, 0.88 * u, 0.16 * u, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitKey === 'chalice') {
    ctx.beginPath();
    ctx.moveTo(-0.72 * u, -0.78 * u);
    ctx.lineTo(0.72 * u, -0.78 * u);
    ctx.quadraticCurveTo(0.7 * u, -0.04 * u, 0.2 * u, 0.16 * u);
    ctx.lineTo(-0.2 * u, 0.16 * u);
    ctx.quadraticCurveTo(-0.7 * u, -0.04 * u, -0.72 * u, -0.78 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-0.14 * u, 0.1 * u, 0.28 * u, 0.52 * u);
    pathRoundRect(ctx, -0.56 * u, 0.58 * u, 1.12 * u, 0.26 * u, 0.1 * u);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -0.34 * u, 0.16 * u, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.fill();
  } else {
    // Thorn: a briar leaf with two sharp side thorns.
    ctx.beginPath();
    ctx.moveTo(0, -0.92 * u);
    ctx.quadraticCurveTo(0.78 * u, -0.42 * u, 0.34 * u, 0.44 * u);
    ctx.lineTo(0, 0.96 * u);
    ctx.lineTo(-0.34 * u, 0.44 * u);
    ctx.quadraticCurveTo(-0.78 * u, -0.42 * u, 0, -0.92 * u);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0.42 * u, -0.18 * u);
    ctx.lineTo(0.92 * u, -0.34 * u);
    ctx.lineTo(0.54 * u, 0.06 * u);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-0.42 * u, 0.16 * u);
    ctx.lineTo(-0.92 * u, 0.34 * u);
    ctx.lineTo(-0.52 * u, 0.46 * u);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,40,18,0.45)';
    ctx.lineWidth = Math.max(1, 0.08 * u);
    ctx.beginPath();
    ctx.moveTo(0, -0.7 * u);
    ctx.lineTo(0, 0.8 * u);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEmber(ctx, cx, cy, r, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  if (filled) {
    ctx.shadowColor = 'rgba(255, 158, 64, 0.9)';
    ctx.shadowBlur = r * 1.4;
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#ffe9a6');
    g.addColorStop(0.45, '#ffbe4d');
    g.addColorStop(1, '#e9662b');
    ctx.fillStyle = g;
    ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = Math.max(1, r * 0.16);
    ctx.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
  } else {
    ctx.fillStyle = 'rgba(18, 16, 12, 0.78)';
    ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    ctx.strokeStyle = 'rgba(176, 146, 82, 0.55)';
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
  }
  ctx.restore();
}

export function drawGuardBadge(ctx, x, y, value) {
  const active = value > 0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.lineTo(x + 20, y + 3);
  ctx.lineTo(x + 20, y + 12);
  ctx.quadraticCurveTo(x + 19, y + 20, x + 10, y + 24);
  ctx.quadraticCurveTo(x + 1, y + 20, x, y + 12);
  ctx.lineTo(x, y + 3);
  ctx.closePath();
  const g = ctx.createLinearGradient(x, y, x + 20, y + 24);
  if (active) {
    g.addColorStop(0, '#fff0bd');
    g.addColorStop(1, '#c8973b');
  } else {
    g.addColorStop(0, '#39413f');
    g.addColorStop(1, '#1d2523');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = active ? '#fff4cf' : 'rgba(201,162,74,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = `bold 12px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = active ? PALETTE.goldBright : 'rgba(185,173,145,0.65)';
  ctx.fillText('GUARD', x + 26, y + 7);
  ctx.font = `bold 17px ${FONT_UI}`;
  ctx.fillStyle = active ? PALETTE.cream : 'rgba(185,173,145,0.65)';
  ctx.fillText(String(value), x + 76, y + 16);
  ctx.restore();
}

export function drawBleedBadge(ctx, x, y, value) {
  ctx.save();
  // blood-drop icon
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.bezierCurveTo(x + 15, y + 9, x + 17, y + 13, x + 17, y + 17);
  ctx.arc(x + 8, y + 17, 9, 0, Math.PI, false);
  ctx.bezierCurveTo(x - 1, y + 13, x + 1, y + 9, x + 8, y);
  ctx.closePath();
  ctx.fillStyle = value > 0 ? '#ef4f5e' : 'rgba(120,70,74,0.45)';
  ctx.fill();
  ctx.font = `bold 12px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = value > 0 ? '#ffb1b8' : 'rgba(185,173,145,0.4)';
  ctx.fillText('BLEED', x + 23, y + 13);
  ctx.font = `bold 17px ${FONT_UI}`;
  ctx.fillStyle = value > 0 ? '#ffd7da' : 'rgba(185,173,145,0.4)';
  ctx.fillText(String(value), x + 72, y + 13);
  ctx.restore();
}

export function drawLifeBar(ctx, x, y, w, h, value, max, colorA, colorB) {
  ctx.save();
  pathRoundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(8, 10, 9, 0.85)';
  ctx.fill();
  const pct = clamp(value / max, 0, 1);
  if (pct > 0) {
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, colorB);
    g.addColorStop(1, colorA);
    pathRoundRect(ctx, x + 1.5, y + 1.5, Math.max(2, (w - 3) * pct), h - 3, (h - 3) / 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    pathRoundRect(ctx, x + 4, y + 3, Math.max(2, (w - 8) * pct), Math.max(1.5, h * 0.22), 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.55)';
  ctx.lineWidth = 1.6;
  pathRoundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  // one tick every 4 Vigor
  ctx.strokeStyle = 'rgba(6, 10, 8, 0.75)';
  ctx.lineWidth = 1.5;
  for (let v = 4; v < max; v += 4) {
    const tx = x + (w * v) / max;
    ctx.beginPath();
    ctx.moveTo(tx, y + 2);
    ctx.lineTo(tx, y + h - 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPanel(ctx, rect, title, accent = PALETTE.gold) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  pathRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  g.addColorStop(0, 'rgba(12, 30, 25, 0.92)');
  g.addColorStop(1, 'rgba(5, 14, 12, 0.94)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = withAlpha(accent, 0.42);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  pathRoundRect(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 7);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // corner ticks
  ctx.strokeStyle = withAlpha(accent, 0.7);
  ctx.lineWidth = 1.6;
  const t = 10;
  for (const [cx, cy, sx, sy] of [
    [rect.x + 7, rect.y + 7, 1, 1],
    [rect.x + rect.w - 7, rect.y + 7, -1, 1],
    [rect.x + 7, rect.y + rect.h - 7, 1, -1],
    [rect.x + rect.w - 7, rect.y + rect.h - 7, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * t, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * t);
    ctx.stroke();
  }
  if (title) {
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.fillText(title.toUpperCase(), rect.x + 14, rect.y + 20);
  }
  ctx.restore();
}

export function spaced(text, extra = ' ') {
  return String(text).split('').join(extra).replace(/\s+/g, ' ').trim();
}

export function drawPortrait(ctx, cx, cy, r, who) {
  ctx.save();
  // ring
  const ring = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  if (who === 'regent') {
    ring.addColorStop(0, '#d9dde3');
    ring.addColorStop(0.5, '#7d8a98');
    ring.addColorStop(1, '#e7c879');
  } else {
    ring.addColorStop(0, '#ffe29a');
    ring.addColorStop(0.5, '#b38535');
    ring.addColorStop(1, '#fff0c2');
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = ring;
  ctx.fill();
  const bg = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.3, 2, cx, cy, r);
  if (who === 'regent') {
    bg.addColorStop(0, '#4a2028');
    bg.addColorStop(1, '#120b10');
  } else {
    bg.addColorStop(0, '#1f4d3f');
    bg.addColorStop(1, '#07130f');
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.clip();
  if (who === 'regent') {
    // iron crown and masked visage
    ctx.fillStyle = '#20262e';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.62, cy + r * 0.8);
    ctx.quadraticCurveTo(cx - r * 0.5, cy - r * 0.05, cx, cy - r * 0.18);
    ctx.quadraticCurveTo(cx + r * 0.5, cy - r * 0.05, cx + r * 0.62, cy + r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8bec7';
    drawSuitGlyph(ctx, 'crown', cx, cy - r * 0.42, r * 1.05, '#d6b25e');
    ctx.fillStyle = '#0b0b0d';
    ctx.fillRect(cx - r * 0.36, cy - r * 0.05, r * 0.26, r * 0.12);
    ctx.fillRect(cx + r * 0.1, cy - r * 0.05, r * 0.26, r * 0.12);
    ctx.fillStyle = '#ff5a63';
    ctx.shadowColor = '#ff5a63';
    ctx.shadowBlur = 6;
    ctx.fillRect(cx - r * 0.3, cy - r * 0.02, r * 0.14, r * 0.05);
    ctx.fillRect(cx + r * 0.16, cy - r * 0.02, r * 0.14, r * 0.05);
    ctx.shadowBlur = 0;
  } else {
    // hooded claimant with a circlet
    ctx.fillStyle = '#163a2f';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.68, cy + r * 0.85);
    ctx.quadraticCurveTo(cx - r * 0.62, cy - r * 0.28, cx, cy - r * 0.62);
    ctx.quadraticCurveTo(cx + r * 0.62, cy - r * 0.28, cx + r * 0.68, cy + r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a5a48';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.2, r * 0.4, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0c965';
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.06, r * 0.4, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.fillStyle = '#ffe5a0';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.46, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cde7d8';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.16, cy + r * 0.12, r * 0.07, r * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.16, cy + r * 0.12, r * 0.07, r * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

export function drawButton(ctx, rect, label, sublabel, options = {}) {
  const { pulse = 0, disabled = false, tone = 'gold' } = options;
  ctx.save();
  const glow = disabled ? 0 : 10 + pulse * 12;
  if (!disabled) {
    ctx.shadowColor = tone === 'gold' ? 'rgba(255, 206, 100, 0.75)' : 'rgba(255, 110, 120, 0.7)';
    ctx.shadowBlur = glow;
    ctx.shadowOffsetY = 2;
  }
  pathRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (disabled) {
    g.addColorStop(0, '#3a3d38');
    g.addColorStop(1, '#232622');
  } else if (tone === 'gold') {
    g.addColorStop(0, '#ffe9a6');
    g.addColorStop(0.45, '#e7ba54');
    g.addColorStop(1, '#a97825');
  } else {
    g.addColorStop(0, '#ffb3b9');
    g.addColorStop(0.5, '#d95d67');
    g.addColorStop(1, '#8f2430');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = disabled ? 'rgba(150,140,115,0.35)' : '#fff1c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = disabled ? 'rgba(230,220,200,0.45)' : '#24170a';
  ctx.font = `bold ${sublabel ? 21 : 24}px ${FONT_DISPLAY}`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sublabel ? 7 : 1));
  if (sublabel) {
    ctx.font = `bold 10px ${FONT_UI}`;
    ctx.fillStyle = disabled ? 'rgba(230,220,200,0.4)' : 'rgba(46, 30, 10, 0.78)';
    ctx.fillText(sublabel, rect.x + rect.w / 2, rect.y + rect.h / 2 + 14);
  }
  ctx.restore();
}

export function drawCard(ctx, card, box, options = {}) {
  const {
    resonant = false,
    hovered = false,
    affordable = true,
    scale = 1,
    alpha = 1,
    glowColor = null,
    showBack = false,
  } = options;
  const suit = SUITS[card.suit];
  const w = box.w;
  const h = box.h;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(box.cx, box.cy);
  ctx.rotate(box.rot || 0);
  ctx.scale(scale, scale);
  const x = -w / 2;
  const y = -h / 2;
  const radius = w * 0.075;

  // shadow / glow
  ctx.save();
  if (hovered || resonant || glowColor) {
    ctx.shadowColor = glowColor || (resonant ? 'rgba(255, 214, 110, 0.95)' : suit.glow);
    ctx.shadowBlur = hovered ? 26 : resonant ? 18 : 12;
  } else {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
  }
  pathRoundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = suit.face;
  ctx.fill();
  ctx.restore();

  // parchment face
  const faceGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  faceGrad.addColorStop(0, suit.face);
  faceGrad.addColorStop(0.55, '#f4ecd6');
  faceGrad.addColorStop(1, suit.faceShade);
  pathRoundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.save();
  pathRoundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  // subtle suit-tinted corner wash
  const wash = ctx.createRadialGradient(x + w * 0.5, y + h * 0.46, w * 0.1, x + w * 0.5, y + h * 0.46, w * 0.9);
  wash.addColorStop(0, withAlpha(suit.color, 0.16));
  wash.addColorStop(1, withAlpha(suit.color, 0.02));
  ctx.fillStyle = wash;
  ctx.fillRect(x, y, w, h);
  // top band
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, h * 0.026 + 2);
  // left ribbon
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w * 0.028, h);
  ctx.restore();

  // border
  pathRoundRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, radius - 1);
  ctx.strokeStyle = suit.dark;
  ctx.lineWidth = Math.max(1.5, w * 0.014);
  ctx.stroke();
  pathRoundRect(ctx, x + 6, y + 6, w - 12, h - 12, radius - 2);
  ctx.strokeStyle = withAlpha(suit.color, 0.55);
  ctx.lineWidth = 1;
  ctx.stroke();

  // rank top-left
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = suit.deep;
  ctx.font = `bold ${Math.round(w * 0.3)}px ${FONT_DISPLAY}`;
  ctx.fillText(String(card.rank), x + w * 0.1, y + h * 0.245);
  // tiny suit under rank
  drawSuitGlyph(ctx, card.suit, x + w * 0.19, y + h * 0.315, w * 0.15, suit.dark);

  // cost badge top-right (the Ember cost read off the rank)
  const costR = w * 0.125;
  const costCx = x + w - w * 0.17;
  const costCy = y + h * 0.14;
  ctx.beginPath();
  ctx.arc(costCx, costCy, costR, 0, Math.PI * 2);
  const cg = ctx.createRadialGradient(costCx - costR * 0.3, costCy - costR * 0.3, 1, costCx, costCy, costR);
  cg.addColorStop(0, '#4a3217');
  cg.addColorStop(1, '#1a1006');
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.strokeStyle = affordable ? '#f3c65f' : '#d04a4a';
  ctx.lineWidth = Math.max(1.4, w * 0.018);
  ctx.stroke();
  ctx.fillStyle = '#ffb647';
  ctx.beginPath();
  ctx.moveTo(costCx, costCy - costR * 0.82);
  ctx.lineTo(costCx + costR * 0.5, costCy);
  ctx.lineTo(costCx, costCy + costR * 0.82);
  ctx.lineTo(costCx - costR * 0.5, costCy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a1808';
  ctx.font = `bold ${Math.round(w * 0.13)}px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.cost), costCx, costCy + costR * 0.06);

  // central emblem
  const embR = w * 0.225;
  const embCy = y + h * 0.455;
  drawEmblem(ctx, card.suit, x + w / 2, embCy, embR, hovered ? 14 : 5);

  // card name
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = suit.deep;
  ctx.font = `bold ${Math.max(10, Math.round(w * 0.102))}px ${FONT_UI}`;
  ctx.fillText(card.name.toUpperCase(), x + w / 2, y + h * 0.705);

  // divider
  ctx.strokeStyle = withAlpha(suit.dark, 0.35);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.16, y + h * 0.742);
  ctx.lineTo(x + w * 0.84, y + h * 0.742);
  ctx.stroke();
  // small center diamond on divider
  ctx.save();
  ctx.translate(x + w / 2, y + h * 0.742);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = suit.color;
  ctx.fillRect(-2.6, -2.6, 5.2, 5.2);
  ctx.restore();

  // effect line
  const effect = cardEffectLine(card, resonant);
  const effectSize = Math.max(9.5, Math.round(w * 0.094));
  let fontPx = effectSize;
  ctx.font = `bold ${fontPx}px ${FONT_UI}`;
  while (ctx.measureText(effect).width > w * 0.86 && fontPx > 8) {
    fontPx -= 0.5;
    ctx.font = `bold ${fontPx}px ${FONT_UI}`;
  }
  ctx.fillStyle = resonant ? '#7a4a00' : suit.deep;
  ctx.fillText(effect, x + w / 2, y + h * 0.825);

  // watermark glyph bottom-right
  ctx.globalAlpha *= 0.18;
  drawSuitGlyph(ctx, card.suit, x + w - w * 0.18, y + h - h * 0.09, w * 0.16, suit.dark);
  ctx.globalAlpha /= 0.18;

  // resonance ribbon
  if (resonant) {
    const rw = w * 0.66;
    const rh = Math.max(14, h * 0.075);
    pathRoundRect(ctx, x + (w - rw) / 2, y + h * 0.028, rw, rh, rh / 2);
    const rg = ctx.createLinearGradient(x, y, x + w, y);
    rg.addColorStop(0, '#b8862f');
    rg.addColorStop(0.5, '#ffe28e');
    rg.addColorStop(1, '#b8862f');
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = '#6d4a12';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#3a2508';
    ctx.font = `bold ${Math.max(8.5, Math.round(w * 0.068))}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RESONANCE +2', x + w / 2, y + h * 0.028 + rh / 2 + 0.5);
  }

  // unaffordable veil
  if (!affordable) {
    pathRoundRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = 'rgba(6, 9, 8, 0.48)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 90, 99, 0.55)';
    ctx.lineWidth = 2;
    pathRoundRect(ctx, x + 2, y + 2, w - 4, h - 4, radius - 1);
    ctx.stroke();
  }

  // hover highlight ring
  if (hovered) {
    pathRoundRect(ctx, x - 2, y - 2, w + 4, h + 4, radius + 2);
    ctx.strokeStyle = '#fff0b8';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

export const FLOATER_TONES = {
  damage: '#ff7078',
  guard: '#ffe08a',
  heal: '#8fe3a5',
  pierce: '#f2b6ff',
  bleed: '#ff7a84',
  draw: '#8bd2ff',
  info: '#fff3cf',
};

export function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    const t = 1 - f.life / f.maxLife;
    const alpha = f.life < 0.35 ? f.life / 0.35 : 1;
    const y = f.y - t * 38;
    const big = f.text.length <= 5;
    const size = big ? 25 : 15;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${size}px ${FONT_UI}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8, 6, 4, 0.85)';
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = FLOATER_TONES[f.tone] || FLOATER_TONES.info;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = clamp(p.life / Math.min(0.5, p.maxLife), 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === 'shard') {
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.5, p.size * 0.6);
      ctx.lineTo(-p.size * 0.5, p.size * 0.4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
    }
    ctx.restore();
  }
}

export function drawBackground(ctx, time = 0, mood = 'table') {
  ctx.save();
  const deep = mood === 'title' ? ['#1b5444', '#0c2a22', '#05100d', '#020706'] : ['#174a3c', '#0c2d24', '#061510', '#030b09'];
  const g = ctx.createRadialGradient(640, 330, 60, 640, 360, 830);
  g.addColorStop(0, deep[0]);
  g.addColorStop(0.42, deep[1]);
  g.addColorStop(0.78, deep[2]);
  g.addColorStop(1, deep[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // velvet rings and gold inlay
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.10)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(640, 340, 585, 305, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.07)';
  ctx.beginPath();
  ctx.ellipse(640, 340, 540, 275, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.ellipse(640, 340, 150 + i * 74, 76 + i * 40, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // subtle radial rays from centre
  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.translate(640, 330);
  for (let i = 0; i < 24; i += 1) {
    ctx.rotate((Math.PI * 2) / 24);
    const rg = ctx.createLinearGradient(0, 0, 780, 0);
    rg.addColorStop(0, '#ffe9ad');
    rg.addColorStop(1, 'rgba(255,233,173,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(30, -16);
    ctx.lineTo(780, -60);
    ctx.lineTo(780, 60);
    ctx.lineTo(30, 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // drifting embers
  for (let i = 0; i < 34; i += 1) {
    const seed = i * 12.9898;
    const bx = ((Math.sin(seed) * 0.5 + 0.5) * WIDTH + Math.sin(time * 0.35 + i) * 28) % WIDTH;
    const by = HEIGHT - (((time * (9 + (i % 7) * 2.2) + i * 47) % (HEIGHT + 60)) - 30);
    const size = 1.1 + (i % 4) * 0.75;
    const a = 0.18 + 0.24 * (0.5 + 0.5 * Math.sin(time * 1.7 + i * 2.1));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = i % 5 === 0 ? '#ffd98a' : '#ff9d4a';
    ctx.shadowColor = '#ffb455';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(bx, by, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // wooden/gilded table frame
  ctx.strokeStyle = '#1b1108';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, WIDTH - 18, HEIGHT - 18);
  ctx.strokeStyle = 'rgba(212, 170, 86, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, WIDTH - 36, HEIGHT - 36);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(22, 22, WIDTH - 44, HEIGHT - 44);

  // corner ornaments
  ctx.strokeStyle = 'rgba(230, 189, 85, 0.55)';
  ctx.lineWidth = 2;
  for (const [cx, cy, sx, sy] of [
    [28, 28, 1, 1],
    [WIDTH - 28, 28, -1, 1],
    [28, HEIGHT - 28, 1, -1],
    [WIDTH - 28, HEIGHT - 28, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * 54, cy);
    ctx.lineTo(cx + sx * 10, cy);
    ctx.lineTo(cx, cy + sy * 10);
    ctx.lineTo(cx, cy + sy * 54);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx + sx * 30, cy + sy * 30);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(230, 189, 85, 0.5)';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }

  // vignette
  const v = ctx.createRadialGradient(640, 350, 260, 640, 350, 790);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(0.72, 'rgba(0,0,0,0.28)');
  v.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

export { PALETTE, FONT_DISPLAY, FONT_UI };
