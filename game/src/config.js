// CROWNWARD — shared constants, suit identities, balance knobs and palette.

export const WIDTH = 1280;
export const HEIGHT = 720;

export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
export const FONT_UI = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

export const RULES = {
  startLife: 24,
  maxEnergy: 5,
  startEnergy: 3,
  startHand: 5,
  handLimit: 7,
  resonanceBonus: 2,
  turnLimit: 30,
};

export const SUIT_ORDER = ['blade', 'crown', 'chalice', 'thorn'];

export const SUITS = {
  blade: {
    key: 'blade',
    name: 'Blade',
    title: 'Crimson Blade',
    effect: 'Strike',
    verb: 'Strike',
    color: '#ef4a57',
    bright: '#ff7b83',
    dark: '#7c1220',
    deep: '#3d0a12',
    light: '#ffd7d8',
    face: '#fcebe7',
    faceShade: '#efcfc8',
    glow: 'rgba(239, 74, 87, 0.65)',
    blurb: 'Strike first; Guard drinks the blow.',
  },
  crown: {
    key: 'crown',
    name: 'Crown',
    title: 'Gilded Crown',
    effect: 'Ward',
    verb: 'Ward',
    color: '#e9b93c',
    bright: '#ffe08a',
    dark: '#7e5710',
    deep: '#3f2a06',
    light: '#fff1c4',
    face: '#fbf4dd',
    faceShade: '#ecdfb9',
    glow: 'rgba(233, 185, 60, 0.65)',
    blurb: 'Raise Guard that swallows strikes.',
  },
  chalice: {
    key: 'chalice',
    name: 'Chalice',
    title: 'Tide Chalice',
    effect: 'Mend',
    verb: 'Mend',
    color: '#4fa6e8',
    bright: '#8fd0ff',
    dark: '#174c78',
    deep: '#0a263d',
    light: '#d7ecff',
    face: '#e9f3fc',
    faceShade: '#cde0f1',
    glow: 'rgba(79, 166, 232, 0.65)',
    blurb: 'Mend Vigor and draw deeper into your deck.',
  },
  thorn: {
    key: 'thorn',
    name: 'Thorn',
    title: 'Iron Thorn',
    effect: 'Bleed',
    verb: 'Sting',
    color: '#5bc172',
    bright: '#9ae8a8',
    dark: '#1d5a2d',
    deep: '#0c2b15',
    light: '#d8f4dc',
    face: '#ebf7e9',
    faceShade: '#d1e8ce',
    glow: 'rgba(91, 193, 114, 0.65)',
    blurb: 'Sting pierces Guard; Bleed strikes at dawn.',
  },
};

// Cost is read straight off the rank: 2-3 cost 1, 4-5 cost 2, 6-7 cost 3.
export function cardCost(rank) {
  if (rank <= 3) return 1;
  if (rank <= 5) return 2;
  return 3;
}

export const PALETTE = {
  ink: '#1c130b',
  parchment: '#f6ecd2',
  gold: '#e6bd55',
  goldBright: '#ffe7a4',
  goldDark: '#916a22',
  cream: '#f7f1df',
  muted: '#b9ad91',
  emerald: '#0f3a2c',
  emeraldDeep: '#06120e',
  crimson: '#b52a3a',
  danger: '#ff5a63',
  good: '#77e39a',
  arcane: '#8bd2ff',
};

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
