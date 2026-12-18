// Board geometry shared by the renderer, the pointer hit-tests and the effect anchors.

export const BOARD = {
  topbar: { x: 0, y: 0, w: 1280, h: 56 },
  left: {
    x: 28,
    w: 312,
    regent: { x: 28, y: 66, w: 312, h: 190 },
    laws: { x: 28, y: 268, w: 312, h: 170 },
    player: { x: 28, y: 450, w: 312, h: 242 },
  },
  center: { x: 352, y: 56, w: 624, h: 664 },
  right: {
    x: 988,
    w: 264,
    plan: { x: 988, y: 66, w: 264, h: 196 },
    log: { x: 988, y: 270, w: 264, h: 172 },
    legend: { x: 988, y: 450, w: 264, h: 118 },
    endButton: { x: 1004, y: 582, w: 232, h: 66 },
    deckInfo: { x: 1004, y: 660 },
  },
  regentHand: { y: 84, w: 108, h: 150, cx: 664, labelY: 70, maxWidth: 528 },
  playerHand: { y: 496, w: 128, h: 184, cx: 664, labelY: 474, maxWidth: 624 },
  tableau: { cy: 354, leftX: 474, rightX: 854, centerX: 664, cardW: 88, cardH: 124 },
  portraits: { regent: { x: 78, y: 136, r: 38 }, player: { x: 78, y: 516, r: 38 } },
  anchors: { player: { x: 168, y: 566 }, regent: { x: 168, y: 186 } },
};

export function handBoxes(state, side) {
  const hand = state[side].hand;
  const spec = side === 'player' ? BOARD.playerHand : BOARD.regentHand;
  const n = hand.length;
  if (n === 0) return [];
  const gap = n > 1 ? Math.min(side === 'player' ? 124 : 104, (spec.maxWidth - spec.w) / (n - 1)) : 0;
  const total = spec.w + gap * (n - 1);
  const x0 = spec.cx - total / 2;
  const mid = (n - 1) / 2;
  const boxes = [];
  for (let i = 0; i < n; i += 1) {
    const offset = i - mid;
    const rot = offset * (side === 'player' ? 0.032 : 0.024);
    const arch = Math.abs(offset) * (side === 'player' ? 4.5 : 2.5);
    const cx = x0 + gap * i + spec.w / 2;
    const cy = spec.y + spec.h / 2 + arch;
    boxes.push({
      index: i,
      card: hand[i],
      x: x0 + gap * i,
      y: spec.y + arch,
      w: spec.w,
      h: spec.h,
      cx,
      cy,
      rot,
    });
  }
  return boxes;
}

export function pointInBox(px, py, box) {
  const dx = px - box.cx;
  const dy = py - box.cy;
  const cos = Math.cos(-box.rot);
  const sin = Math.sin(-box.rot);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) <= box.w / 2 && Math.abs(ly) <= box.h / 2;
}

export function hitHandCard(state, side, px, py) {
  const boxes = handBoxes(state, side);
  for (let i = boxes.length - 1; i >= 0; i -= 1) {
    if (pointInBox(px, py, boxes[i])) return boxes[i].index;
  }
  return -1;
}

export function hitEndButton(px, py) {
  const b = BOARD.right.endButton;
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}
