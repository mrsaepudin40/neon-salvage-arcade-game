// NEON SALVAGE — audio.js
// One job: every sound, generated with WebAudio — no audio files, no
// network. The context is created on the first user gesture; before
// that every call is a safe no-op, so staged screenshots stay silent.

export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch (err) {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || ctx.state === 'suspended') return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) {
      // Audio is garnish; a blocked context never breaks the game.
    }
  }

  function noise(dur, vol, filterFreq) {
    if (!ensure() || ctx.state === 'suspended') return;
    try {
      const t = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Deterministic pseudo-noise from a tiny LFSR: no Math.random(),
      // so the audio path stays reproducible like the rest of the game.
      let lfsr = 0xace1;
      for (let i = 0; i < len; i++) {
        const bit = ((lfsr >> 0) ^ (lfsr >> 2) ^ (lfsr >> 3) ^ (lfsr >> 5)) & 1;
        lfsr = (lfsr >> 1) | (bit << 15);
        data[i] = ((lfsr & 0xffff) / 32768 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq || 1200;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t);
    } catch (err) {
      // See above.
    }
  }

  return {
    // Call from any user gesture so later sounds are allowed to play.
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    // Catch blip: pitch climbs with the combo, gold orbs ring higher.
    catchBlip(combo, gold) {
      const base = 520 + combo * 70 + (gold ? 220 : 0);
      tone(base, 0.09, 'square', 0.5, base * 1.6);
    },
    nearMiss() {
      noise(0.18, 0.4, 2600);
    },
    dashShred() {
      noise(0.12, 0.5, 900);
      tone(180, 0.12, 'sawtooth', 0.35, 60);
    },
    dash() {
      noise(0.14, 0.35, 1800);
    },
    mineHit() {
      tone(160, 0.35, 'sawtooth', 0.7, 40);
      noise(0.3, 0.6, 300);
    },
    waveClear() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => {
        setTimeout(() => tone(f, 0.16, 'square', 0.45), i * 90);
      });
    },
    gameOver() {
      const notes = [392, 311, 233, 175];
      notes.forEach((f, i) => {
        setTimeout(() => tone(f, 0.28, 'triangle', 0.5), i * 160);
      });
    },
  };
}
