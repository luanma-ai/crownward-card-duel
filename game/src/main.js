// CROWNWARD boot: canvas loop, pointer/keyboard input, floating combat text and the test hooks.

import { WIDTH, HEIGHT, SUITS, clamp } from './config.js';
import { mulberry32 } from './deck.js';
import { createGame, startGame, playCard, endPlayerTurn, summarizeState, computeScore } from './engine.js';
import { stageScenario } from './scenarios.js';
import { drawScreen, titleHitButton, endHitButton } from './screens.js';
import { hitHandCard, hitEndButton } from './layout.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('table');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const state = createGame(20261218);
const view = {
  time: 0,
  hoverIndex: -1,
  hoverButton: false,
  mouseX: -1,
  mouseY: -1,
  lastPhase: 'title',
  shake: 0,
  shakeX: 0,
  shakeY: 0,
};
const floatRng = mulberry32(99173);

function beginRun(seed) {
  audio.unlock();
  const nextSeed = typeof seed === 'number' ? seed >>> 0 : ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 1;
  startGame(state, nextSeed);
  view.hoverIndex = -1;
  view.hoverButton = false;
  view.lastPhase = 'player';
  view.shake = 0;
  audio.play('turn');
  drainEffects();
}

function attemptPlay(index) {
  if (state.phase !== 'player') return false;
  if (index < 0 || index >= state.player.hand.length) return false;
  const card = state.player.hand[index];
  if (state.player.energy < card.cost) {
    spawnFloater('player', `NEED ${card.cost} EMBERS`, 'info');
    audio.play('error');
    return false;
  }
  const res = playCard(state, 'player', index);
  if (!res.ok) return false;
  audio.play(card.suit === 'blade' ? 'blade' : card.suit === 'crown' ? 'crown' : card.suit === 'chalice' ? 'chalice' : 'thorn');
  view.hoverIndex = -1;
  drainEffects();
  syncPhase();
  return true;
}

function finishTurn() {
  if (state.phase !== 'player') return false;
  audio.play('turn');
  endPlayerTurn(state);
  drainEffects();
  syncPhase();
  view.hoverIndex = -1;
  return true;
}

function syncPhase() {
  const phase = state.phase;
  if (phase !== view.lastPhase) {
    if (phase === 'win') {
      spawnConfetti(state, 150);
      view.shake = 13;
      audio.play('win');
    } else if (phase === 'loss') {
      spawnShards(state, 42);
      view.shake = 10;
      audio.play('loss');
    }
    view.lastPhase = phase;
  }
}

function spawnFloater(target, text, tone) {
  const anchors = { player: { x: 168, y: 566 }, regent: { x: 168, y: 186 } };
  const base = anchors[target] || anchors.player;
  const activeAt = state.floaters.filter((f) => f.target === target).length;
  if (state.floaters.length > 16) state.floaters.shift();
  state.floaters.push({
    target,
    x: base.x + (activeAt % 2 === 0 ? -1 : 1) * (8 + activeAt * 3),
    y: base.y - activeAt * 17,
    text,
    tone,
    life: 1.05,
    maxLife: 1.05,
  });
}

function drainEffects() {
  while (state.fxQueue.length > 0) {
    const item = state.fxQueue.shift();
    spawnFloater(item.target, item.text, item.tone);
    if (item.tone === 'pierce' || item.tone === 'bleed') audio.play('bleed');
  }
  state.fxQueue = [];
}

function spawnConfetti(engineState, count) {
  const rng = mulberry32(9001 + engineState.turn * 13);
  const colors = ['#ffd76e', '#f6e7bd', '#ef6b76', '#5bd18a', '#63b4f0', '#e9b93c', '#ffffff'];
  for (let i = 0; i < count; i += 1) {
    engineState.particles.push({
      x: 90 + rng() * (WIDTH - 180),
      y: -30 - rng() * 260,
      vx: (rng() - 0.5) * 110,
      vy: 170 + rng() * 190,
      gravity: 150,
      size: 4 + rng() * 5.5,
      rot: rng() * Math.PI * 2,
      vr: (rng() - 0.5) * 9,
      color: colors[Math.floor(rng() * colors.length)],
      shape: 'strip',
      life: 3.2,
      maxLife: 3.2,
    });
  }
}

function spawnShards(engineState, count) {
  const rng = mulberry32(4407 + engineState.turn * 7);
  const colors = ['#b52a3a', '#7f1d2a', '#e06f7a', '#f0b7bc', '#3b0a10'];
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (rng() - 0.5) * 1.8;
    const speed = 160 + rng() * 280;
    engineState.particles.push({
      x: 640 + (rng() - 0.5) * 160,
      y: 320 + (rng() - 0.5) * 80,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: 560,
      size: 4 + rng() * 5,
      rot: rng() * Math.PI * 2,
      vr: (rng() - 0.5) * 10,
      color: colors[Math.floor(rng() * colors.length)],
      shape: 'shard',
      life: 1.6,
      maxLife: 1.6,
    });
  }
}

function updateEffects(dt) {
  for (const f of state.floaters) f.life -= dt;
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const p of state.particles) {
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < HEIGHT + 80);
  if (view.shake > 0.2) {
    view.shake *= Math.pow(0.02, dt);
    view.shakeX = Math.sin(view.time * 91) * view.shake * 0.55;
    view.shakeY = Math.cos(view.time * 117) * view.shake * 0.45;
  } else {
    view.shake = 0;
    view.shakeX = 0;
    view.shakeY = 0;
  }
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
  const y = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  return { x, y };
}

function updateHover(px, py) {
  view.mouseX = px;
  view.mouseY = py;
  if (state.phase === 'player') {
    view.hoverIndex = hitHandCard(state, 'player', px, py);
    view.hoverButton = hitEndButton(px, py);
  } else if (state.phase === 'title') {
    view.hoverIndex = -1;
    view.hoverButton = titleHitButton(px, py);
  } else {
    view.hoverIndex = -1;
    view.hoverButton = endHitButton(px, py);
  }
  canvas.style.cursor = view.hoverIndex >= 0 || view.hoverButton ? 'pointer' : 'default';
}

function handleClick(px, py) {
  audio.unlock();
  if (state.phase === 'title') {
    beginRun();
    return;
  }
  if (state.phase === 'win' || state.phase === 'loss') {
    beginRun();
    return;
  }
  if (state.phase === 'player') {
    if (hitEndButton(px, py)) {
      finishTurn();
      return;
    }
    const idx = hitHandCard(state, 'player', px, py);
    if (idx >= 0) attemptPlay(idx);
  }
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  updateHover(p.x, p.y);
});
canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const p = canvasPoint(event);
  updateHover(p.x, p.y);
  handleClick(p.x, p.y);
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key;
  if (key === 'Enter') {
    event.preventDefault();
    audio.unlock();
    if (state.phase === 'title' || state.phase === 'win' || state.phase === 'loss') beginRun();
    else if (state.phase === 'player') finishTurn();
    return;
  }
  if (key === ' ' || key === 'Spacebar') {
    event.preventDefault();
    if (state.phase === 'player') finishTurn();
    else if (state.phase === 'title' || state.phase === 'win' || state.phase === 'loss') beginRun();
    return;
  }
  if (/^[1-7]$/.test(key) && state.phase === 'player') {
    attemptPlay(Number(key) - 1);
  }
});

let lastTs = 0;
function frame(ts) {
  const now = ts / 1000;
  const dt = lastTs ? Math.min(0.05, now - lastTs) : 0.016;
  lastTs = now;
  view.time = now;
  updateEffects(dt);
  if (state.fxQueue.length > 0) drainEffects();
  syncPhase();
  ctx.save();
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.translate(view.shakeX, view.shakeY);
  drawScreen(ctx, state, view);
  ctx.restore();
  requestAnimationFrame(frame);
}

// Test / screenshot hooks: the same engine and renderer the player drives.
window.__crownward = {
  get: () => summarizeState(state),
  start: (seed) => {
    beginRun(seed);
    return summarizeState(state);
  },
  play: (index) => attemptPlay(index),
  endTurn: () => finishTurn(),
  stage: (name) => {
    stageScenario(state, name);
    view.hoverIndex = -1;
    view.hoverButton = false;
    view.lastPhase = state.phase;
    view.shake = 0;
    drainEffects();
    return summarizeState(state);
  },
  hover: (index) => {
    view.hoverIndex = index;
  },
  hoverButton: (on) => {
    view.hoverButton = Boolean(on);
  },
  state: () => state,
  view: () => view,
  score: () => computeScore(state),
  version: 1,
};

function applyQueryScenario() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  if (shot === 'title') {
    stageScenario(state, 'title');
  } else if (shot === 'duel') {
    stageScenario(state, 'duel');
    const hover = Number(params.get('hover') ?? '1');
    if (Number.isFinite(hover) && hover >= 0) view.hoverIndex = hover;
  } else if (shot === 'win') {
    stageScenario(state, 'win-ready');
    playCard(state, 'player', 0);
    state.fxQueue = [];
    spawnConfetti(state, 150);
    view.shake = 13;
    view.lastPhase = 'win';
  } else if (shot === 'loss') {
    stageScenario(state, 'loss-ready');
    endPlayerTurn(state);
    state.fxQueue = [];
    spawnShards(state, 42);
    view.shake = 10;
    view.lastPhase = 'loss';
  }
  view.lastPhase = state.phase;
  drainEffects();
}

applyQueryScenario();
requestAnimationFrame(frame);
