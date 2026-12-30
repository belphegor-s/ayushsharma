/* Types out /matrix and scores it. One timeline holds every key and every sound, and both
   read the same clock: letters appear once their time has passed, sounds are booked a
   moment ahead on the audio clock, corrected for how late the speakers really are. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('typing')) return;

  const events = JSON.parse(document.getElementById('events').textContent);
  const full = document.getElementById('full');
  const typed = document.getElementById('typed');
  const toggle = document.getElementById('sound');
  const out = typed.firstChild;
  const WORDS = events.length - 2;
  const BEAT = 800;

  /* ---------- timeline ---------- */

  const keys = []; // [ms, character]
  const cues = []; // [ms, sound, ...arguments]
  const cue = (at, ...sound) => cues.push([at, ...sound]);

  // D minor, climbing. The ninth word lands on the leading note, the tenth resolves it.
  const MELODY = [293.66, 349.23, 329.63, 440, 392, 466.16, 440, 523.25, 554.37, 587.33];
  events.slice(0, WORDS).forEach((event, i) => {
    const start = i * BEAT;
    cue(start, 'strike', MELODY[i], i / (WORDS - 1));
    // 32 keys to a beat, so the typing itself keeps time.
    let n = 0;
    for (const char of event) {
      const at = start + n * (BEAT / 32);
      keys.push([at, char]);
      if (char === '\n') continue;
      if (char !== ' ') cue(at, 'key', n % 4 === 0 ? 1 : char === '_' ? 0.35 : 0.6);
      n++;
    }
  });
  cue(0, 'drone', (WORDS * BEAT) / 1000);

  // A beat of nothing, then the punchline, delivered dry.
  let at = WORDS * BEAT + 500;
  const punchline = events[WORDS];
  const sting = punchline.indexOf('get a life');
  [...punchline].forEach((char, i) => {
    if (i === sting) at += 350;
    keys.push([at, char]);
    if (char === '\n') return;
    if (char !== ' ') cue(at, 'key', 0.6);
    at += 28;
  });
  cue(at + 60, 'deflate');
  at += 1300;

  // The explanation, warm again: one note of a D major chord to a line.
  const lines = events[WORDS + 1].trimEnd().split('\n');
  lines.forEach((line, l) => {
    cue(at, 'bell', [293.66, 369.99, 440, 587.33][l % 4]);
    [...line, '\n'].forEach((char, i) => {
      keys.push([at, char]);
      if (i % 4 === 0 && char !== ' ') cue(at, 'key', 0.25);
      at += 12;
    });
    at += 180;
  });
  cue(at, 'resolve');
  const END = at + 100;
  cues.sort((a, b) => a[0] - b[0]);

  /* ---------- sound ---------- */

  let ctx = null;
  let master, dry, wet, noise, drone;
  let muted = false;
  try {
    muted = localStorage.getItem('sound') === 'off';
  } catch {}

  function build() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    ctx = new Ctx({ latencyHint: 'interactive' });
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.18;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(limiter).connect(ctx.destination);

    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const grain = noise.getChannelData(0);
    for (let i = 0; i < grain.length; i++) grain[i] = Math.random() * 2 - 1;

    // A concrete room: two and a half seconds of decaying noise, a little different in each ear.
    const room = ctx.createBuffer(2, ctx.sampleRate * 2.5, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = room.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.5;
    }
    const reverb = ctx.createConvolver();
    reverb.buffer = room;
    dry = ctx.createGain();
    dry.connect(master);
    wet = ctx.createGain();
    wet.gain.value = 0.35;
    wet.connect(reverb).connect(master);
    ctx.onstatechange = label;
    return true;
  }

  function shape(t, peak, attack, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  }
  function tone(t, freq, peak, decay, { type = 'sine', to, glide = decay, attack = 0.003, room = true } = {}) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + glide);
    const g = shape(t, peak, attack, decay);
    osc.connect(g).connect(dry);
    if (room) g.connect(wet);
    osc.start(t);
    osc.stop(t + attack + decay + 0.05);
  }
  function hiss(t, freq, q, peak, decay, room) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = shape(t, peak, 0.001, decay);
    src.connect(filter).connect(g).connect(dry);
    if (room) g.connect(wet);
    src.start(t, Math.random() * 0.8);
    src.stop(t + decay + 0.05);
  }

  const SOUNDS = {
    // A mechanical key: a click and the small thud of it bottoming out. No two are alike.
    key(t, level) {
      const v = 0.9 + Math.random() * 0.2;
      hiss(t, 3600 * v, 2.5, 0.16 * level, 0.014);
      tone(t, 210 * v, 0.035 * level, 0.03, { room: false });
    },
    // Each word: a hit in the chest, then struck steel whose partials do not quite agree.
    strike(t, freq, tension) {
      tone(t, 118, 0.5 + tension * 0.2, 0.5, { to: 38, glide: 0.12 });
      hiss(t, 900, 0.7, 0.12, 0.06, true);
      tone(t, freq, 0.11, 1.5);
      tone(t, freq * 2.76, 0.035 + tension * 0.02, 0.7);
      tone(t, freq * 5.4, 0.012 + tension * 0.014, 0.3);
    },
    // Low D, swelling and brightening under the ten words, then cut dead.
    drone(t, length) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 3;
      filter.frequency.setValueAtTime(110, t);
      filter.frequency.exponentialRampToValueAtTime(1100, t + length);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.02, t + Math.min(1.5, length / 3));
      g.gain.exponentialRampToValueAtTime(0.085, t + length);
      g.gain.setTargetAtTime(0, t + length, 0.015);
      filter.connect(g).connect(dry);
      g.connect(wet);
      for (const freq of [73.42, 73.9, 110.3, 36.71]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        osc.connect(filter);
        osc.start(t);
        osc.stop(t + length + 0.2);
      }
    },
    // All that menace for nothing.
    deflate(t) {
      [233.08, 220, 207.65].forEach((freq, i) => tone(t + i * 0.2, freq, 0.12, i === 2 ? 0.7 : 0.17, { type: 'triangle', attack: 0.012, to: i === 2 ? 174.61 : undefined }));
    },
    bell(t, freq) {
      tone(t, freq, 0.1, 1.6, { attack: 0.006 });
      tone(t, freq * 2.001, 0.025, 0.8);
    },
    resolve(t) {
      [146.83, 293.66, 369.99, 440, 587.33].forEach((freq, i) => tone(t + i * 0.045, freq, 0.07, 2.6, { attack: 0.01 }));
    },
  };

  /* ---------- clock ---------- */

  const AHEAD = 150;
  let origin = null; // performance.now() at time zero
  let paused = null;
  let skew = null; // audio clock minus page clock, in seconds
  let nextKey = 0;
  let nextCue = 0;
  let droning = false;

  /* Where the audio clock stands at a given page time. getOutputTimestamp reports what is
     leaving the speakers right now, so output delay is already accounted for. The reading
     jitters by a few milliseconds; averaging it keeps the typing even. */
  function readSkew(now) {
    const stamp = ctx.getOutputTimestamp?.();
    return stamp?.performanceTime > 0 && stamp.contextTime > 0 ? stamp.contextTime - stamp.performanceTime / 1000 : ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - now / 1000;
  }
  function sync(now) {
    const reading = readSkew(now);
    skew = skew === null || Math.abs(reading - skew) > 0.06 ? reading : skew + (reading - skew) * 0.08;
  }

  /* A device that has just opened reports a wandering clock. Wait for a quarter second of
     readings that agree, but never keep the visitor longer than a second. */
  async function settle() {
    const deadline = performance.now() + 1000;
    let steady = 0;
    let before = null;
    while (steady < 12 && ctx.state === 'running' && performance.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      const reading = readSkew(performance.now());
      steady = before !== null && Math.abs(reading - before) < 0.012 ? steady + 1 : 0;
      before = reading;
    }
  }

  function schedule(now) {
    const live = ctx?.state === 'running';
    if (live) sync(now);
    const time = now - origin;
    while (nextCue < cues.length && cues[nextCue][0] <= time + AHEAD + (ctx?.outputLatency || 0) * 1000) {
      const [ms, name, ...args] = cues[nextCue++];
      if (!live) continue;
      const t = (origin + ms) / 1000 + skew;
      if (name === 'drone') droning = true;
      if (t > ctx.currentTime - 0.02) SOUNDS[name](Math.max(t, ctx.currentTime), ...args);
    }
    // Sound allowed part way through: bring the drone in from here.
    const left = (WORDS * BEAT - time) / 1000;
    if (live && !droning && time > 0) {
      droning = true;
      if (left > 0.5) SOUNDS.drone(ctx.currentTime + 0.02, left + skew + now / 1000 - ctx.currentTime - 0.02);
    }
  }

  function tick(now) {
    if (paused !== null) return;
    schedule(now);
    let text = '';
    while (nextKey < keys.length && keys[nextKey][0] <= now - origin) text += keys[nextKey++][1];
    if (text) {
      out.append(text);
      if (text.includes('\n') || nextKey === keys.length) scrollTo(0, document.body.scrollHeight);
    }
    if (now - origin < END) requestAnimationFrame(tick);
    else {
      // Swap the typed copy for the real text, whose link works.
      typed.remove();
      root.classList.remove('typing');
      setTimeout(() => {
        toggle.remove();
        ctx?.close();
      }, 4500);
    }
  }

  /* ---------- controls ---------- */

  function label() {
    const blocked = ctx && !muted && ctx.state !== 'running' && paused === null;
    toggle.textContent = blocked ? 'Tap for sound' : muted ? 'Sound off' : 'Sound on';
  }
  toggle.addEventListener('click', () => {
    if (!muted && ctx.state !== 'running') return void ctx.resume();
    muted = !muted;
    try {
      if (muted) localStorage.setItem('sound', 'off');
      else localStorage.removeItem('sound');
    } catch {}
    master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.02);
    ctx.resume();
    label();
  });
  // Browsers may refuse sound until the visitor does something; then anything will do.
  const unlock = (e) => {
    if (!toggle.contains(e.target) && !muted && paused === null && ctx.state === 'suspended') ctx.resume();
  };

  // A hidden tab stops painting, so the score waits with it.
  document.addEventListener('visibilitychange', () => {
    if (origin === null || nextKey === keys.length) return;
    if (document.hidden) {
      paused = performance.now();
      ctx?.suspend();
    } else if (paused !== null) {
      origin += performance.now() - paused;
      paused = null;
      skew = null;
      ctx?.resume();
      requestAnimationFrame(tick);
    }
  });

  async function begin() {
    if (build()) {
      toggle.hidden = false;
      ['pointerup', 'keydown'].forEach((type) => document.addEventListener(type, unlock));
      // Give the audio device a moment to open so the first strike is not lost.
      await Promise.race([ctx.resume(), new Promise((resolve) => setTimeout(resolve, 400))]);
      label();
      await settle();
    }
    origin = performance.now() + 250;
    requestAnimationFrame(tick);
  }
  if (document.hidden) document.addEventListener('visibilitychange', begin, { once: true });
  else begin();
})();
