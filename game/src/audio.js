// Tiny WebAudio synth so every card, ward, wound and victory has its own sound.

export function createAudio() {
  let ctx = null;

  function unlock() {
    if (!ctx && typeof AudioContext !== 'undefined') {
      try {
        ctx = new AudioContext();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration, type = 'sine', gain = 0.045, slideTo = null, delay = 0) {
    const c = unlock();
    if (!c) return;
    try {
      const start = c.currentTime + delay;
      const osc = c.createOscillator();
      const amp = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + duration);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.02, duration * 0.25));
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp).connect(c.destination);
      osc.start(start);
      osc.stop(start + duration + 0.04);
    } catch {
      // audio is decorative; never break the duel for it
    }
  }

  return {
    unlock,
    play(name) {
      switch (name) {
        case 'card':
          tone(540, 0.08, 'triangle', 0.04, 300);
          break;
        case 'blade':
          tone(220, 0.16, 'sawtooth', 0.055, 70);
          tone(880, 0.07, 'square', 0.025, 320, 0.01);
          break;
        case 'crown':
          tone(520, 0.16, 'sine', 0.045, 820);
          tone(780, 0.18, 'sine', 0.03, 1040, 0.08);
          break;
        case 'chalice':
          tone(440, 0.14, 'sine', 0.04, 660);
          tone(660, 0.18, 'sine', 0.032, 880, 0.1);
          break;
        case 'thorn':
          tone(320, 0.18, 'triangle', 0.048, 140);
          break;
        case 'bleed':
          tone(180, 0.2, 'sine', 0.04, 90);
          break;
        case 'turn':
          tone(240, 0.12, 'triangle', 0.035, 180);
          break;
        case 'error':
          tone(150, 0.12, 'square', 0.03, 120);
          break;
        case 'win':
          [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.26, 'triangle', 0.05, null, i * 0.1));
          tone(131, 0.5, 'sine', 0.04, null, 0.05);
          break;
        case 'loss':
          [330, 262, 196, 147].forEach((f, i) => tone(f, 0.32, 'sine', 0.045, null, i * 0.14));
          break;
        default:
          tone(440, 0.08, 'sine', 0.03);
      }
    },
  };
}
