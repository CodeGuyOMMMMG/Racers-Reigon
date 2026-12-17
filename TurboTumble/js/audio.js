/* ============================================================
   Turbo Tumble - tiny WebAudio sound effects
   ============================================================ */
const SFX = (() => {
  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function noise() {
    const c = ensure();
    if (!c) return null;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 1, c.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    return src;
  }

  function tone({ freq = 440, freq2 = null, dur = 0.12, type = 'square', vol = 0.16, delay = 0 }) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freq2 !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function whoosh({ dur = 0.4, vol = 0.2, delay = 0, highpass = 300 } = {}) {
    const c = ensure();
    if (!c || muted) return;
    const src = noise();
    if (!src) return;
    const t0 = c.currentTime + delay;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(highpass, t0);
    filter.frequency.exponentialRampToValueAtTime(highpass * 5, t0 + dur);
    filter.Q.value = 0.8;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  const api = {
    unlock() { ensure(); },
    click() { tone({ freq: 660, freq2: 880, dur: 0.07, type: 'triangle', vol: 0.1 }); },
    pickup() {
      tone({ freq: 520, dur: 0.08, type: 'square', vol: 0.1 });
      tone({ freq: 780, dur: 0.1, type: 'square', vol: 0.1, delay: 0.07 });
      tone({ freq: 1040, dur: 0.14, type: 'square', vol: 0.09, delay: 0.15 });
    },
    roulette() { tone({ freq: 900 + Math.random() * 300, dur: 0.035, type: 'square', vol: 0.05 }); },
    itemGet() {
      tone({ freq: 660, dur: 0.09, type: 'triangle', vol: 0.13 });
      tone({ freq: 990, dur: 0.16, type: 'triangle', vol: 0.12, delay: 0.08 });
    },
    boost() { whoosh({ dur: 0.45, vol: 0.22, highpass: 260 }); tone({ freq: 180, freq2: 420, dur: 0.35, type: 'sawtooth', vol: 0.07 }); },
    hit() {
      whoosh({ dur: 0.22, vol: 0.24, highpass: 120 });
      tone({ freq: 160, freq2: 50, dur: 0.28, type: 'sawtooth', vol: 0.2 });
    },
    drop() { tone({ freq: 300, freq2: 160, dur: 0.12, type: 'triangle', vol: 0.12 }); },
    shield() {
      tone({ freq: 500, freq2: 1000, dur: 0.25, type: 'sine', vol: 0.14 });
      tone({ freq: 750, freq2: 1500, dur: 0.3, type: 'sine', vol: 0.08, delay: 0.05 });
    },
    shieldPop() { tone({ freq: 900, freq2: 200, dur: 0.25, type: 'sine', vol: 0.16 }); },
    countdown() { tone({ freq: 440, dur: 0.16, type: 'square', vol: 0.14 }); },
    go() {
      tone({ freq: 880, dur: 0.4, type: 'square', vol: 0.16 });
      tone({ freq: 1320, dur: 0.5, type: 'triangle', vol: 0.1, delay: 0.02 });
    },
    lap() {
      tone({ freq: 880, dur: 0.1, type: 'triangle', vol: 0.12 });
      tone({ freq: 1174, dur: 0.16, type: 'triangle', vol: 0.12, delay: 0.1 });
    },
    finalLap() {
      tone({ freq: 988, dur: 0.1, type: 'square', vol: 0.11 });
      tone({ freq: 1318, dur: 0.1, type: 'square', vol: 0.11, delay: 0.1 });
      tone({ freq: 1568, dur: 0.22, type: 'square', vol: 0.11, delay: 0.2 });
    },
    finish() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, i) => tone({ freq: f, dur: i === 3 ? 0.5 : 0.14, type: 'triangle', vol: 0.14, delay: i * 0.12 }));
    },
    bumper() { tone({ freq: 120, freq2: 70, dur: 0.08, type: 'square', vol: 0.08 }); },
  };

  api.toggleMute = () => { muted = !muted; return muted; };
  api.isMuted = () => muted;

  return api;
})();
