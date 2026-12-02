// audio.js — WebAudio synth effects, no audio files. A tiny oscillator
// helper plays a short note; each game sound is one named function.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Headless or locked audio: stay silent, never crash the game.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plant() { tone(520, 0.12, 'triangle', 0.14, 340); },
    water() { tone(880, 0.18, 'sine', 0.1, 420); tone(660, 0.22, 'sine', 0.07, 300); },
    harvest(tier) {
      const base = tier >= 3 ? 660 : 520;
      tone(base, 0.12, 'triangle', 0.14);
      setTimeout(() => tone(base * 1.5, 0.16, 'triangle', 0.14), 70);
    },
    shoo() { tone(300, 0.15, 'square', 0.08, 700); },
    hurt() { tone(220, 0.3, 'sawtooth', 0.1, 90); },
    season() { tone(392, 0.2, 'sine', 0.12); setTimeout(() => tone(523, 0.25, 'sine', 0.12), 120); },
    seed() { tone(980, 0.1, 'sine', 0.1, 1200); },
    gameOver() {
      tone(392, 0.3, 'triangle', 0.12);
      setTimeout(() => tone(311, 0.3, 'triangle', 0.12), 200);
      setTimeout(() => tone(233, 0.5, 'triangle', 0.12), 400);
    },
  };
}
