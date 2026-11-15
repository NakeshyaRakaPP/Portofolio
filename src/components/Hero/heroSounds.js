/*
 * heroSounds — synthesized sound effects for the swarm build.
 *
 * v55 re-voices the whole family to the palette Raka picked by
 * ear from the audition reels: the "F" fusion — boom-bap drum
 * one-shots wearing dirty-analogue broadcast texture. Cursor
 * ticks are hi-hats layered with a plastic remote clack (plus a
 * 15.7 kHz flyback kiss), typing alternates rimshot and muted
 * snare under VHS jitter, placements land as a small kick +
 * clap crowned by the warbled two-tone "signal locked" blip,
 * zaps surf the channel (static + a falling saw + a tracking
 * tear + a vinyl scratch), the thump is a degauss collapse in
 * front of an 808 body with a tape-stop sag tail, and the gold
 * confirm is a static crescendo into a kick and a detuned saw
 * brass stab, answered by tiered sparkle pings. Pitched
 * elements ride a slow tape-warble LFO (±1–2%) — the glue.
 *
 * The SYSTEM/THINKER headline entrance has its own trio in
 * the same language (Part 2, wired in HeroBuild): a stutter
 * voice of micro tracking tears at the ghosts' jump-cuts, a
 * surf-and-scratch throw that resolves into a hard clack as
 * the words seat, and a low sub-thock judder skinned over
 * the landing thump for the 150 ms tremor.
 *
 * No audio files: everything is oscillators, shaped noise and
 * envelopes. Browsers refuse to start an AudioContext before
 * the visitor's first gesture, so the engine stays inert until
 * unlockHeroSounds() is called from a real pointer/key event.
 * The shared mute for both hero audio engines lives here as
 * setHeroSoundsMuted() — it broadcasts 'hero-mute-change' on
 * every flip, and the speaker toggle's glyph subscribes to
 * that flag (v54).
 *
 * Mix rule (v53, re-measured for v55): the effects sit ABOVE
 * the music, never under it. The bus runs master → +4 dB lift
 * → DynamicsCompressor → destination; per-sound gains are set
 * so key sounds measure ≥ +6 dB over the vocal phase's RMS at
 * the destination and the build patter sits above it too,
 * while the compressor — not a lower fader — absorbs the
 * moments ten cursors stack at once. The finale's key sounds
 * additionally duck the music ≈ −6.5 dB for a beat (see
 * duckMusic), so the margin at the moments that matter is
 * larger still.
 */

/* Per-cursor clack/hat multipliers — the F recipe's pitch
   variation across the ten agents (cursor order). */
const CURSOR_MULT = [1.0, 1.14, 0.9, 1.22, 1.06, 0.95, 1.18, 0.86, 1.1, 1.26];

let ctx = null;
let master = null;
let muted = false;
let lastAnyAt = 0;
const lastTypeAt = new Map();
const typeCount = new Map();

/* The v53 loudness bus: master feeds a +4 dB lift, the lift
   feeds a gentle mastering compressor, the compressor feeds
   the destination. */
const SFX_BUS_GAIN = 1.6;

function ensureContext() {
  if (ctx) return true;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.9;
    const bus = ctx.createGain();
    bus.gain.value = SFX_BUS_GAIN;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -15;
    comp.knee.value = 20;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    master.connect(bus);
    bus.connect(comp);
    comp.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

/* Call from a genuine user gesture (pointerdown / keydown). Safe to
   call repeatedly; later calls just keep the context resumed.
   Resolves once the context is actually running, and broadcasts a
   'hero-sounds-ready' window event so UI (the speaker toggle) can
   reflect the unlocked state. */
export function unlockHeroSounds() {
  if (!ensureContext()) return Promise.resolve(false);
  if (ctx.state === 'running') return Promise.resolve(true);
  return ctx
    .resume()
    .then(() => {
      const running = ctx.state === 'running';
      if (running && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('hero-sounds-ready'));
      }
      return running;
    })
    .catch(() => false);
}

/* The shared muted flag for BOTH hero audio engines —
   the music module consults it before starting, and the
   speaker toggle flips the two engines together through
   here. Every actual change is broadcast as a
   'hero-mute-change' window event, so UI that mirrors
   the flag subscribes to the flag itself instead of
   inferring state from side channels like engine
   readiness. */
export function setHeroSoundsMuted(value) {
  const next = Boolean(value);
  if (next === muted) return;
  muted = next;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('hero-mute-change', { detail: { muted } })
    );
  }
}

export function isHeroSoundsMuted() {
  return muted;
}

export function isHeroSoundsReady() {
  return ctx !== null && ctx.state === 'running';
}

function ready() {
  return !muted && ctx !== null && ctx.state === 'running';
}

/* Global rate limit: the swarm may never become a drum machine. */
function gate(minGapMs) {
  const now = performance.now();
  if (now - lastAnyAt < minGapMs) return false;
  lastAnyAt = now;
  return true;
}

/* Per-name tallies for the palette, on the same window
   counter the build's probes read. A name only ever
   increments when its sound genuinely played (context
   running, unmuted), never when it was throttled or
   muted away. */
function countSfx(name) {
  if (typeof window === 'undefined') return;
  if (!window.__heroSfxCounts) window.__heroSfxCounts = {};
  const counts = window.__heroSfxCounts;
  counts[name] = (counts[name] || 0) + 1;
}

function bumpTotal() {
  if (typeof window !== 'undefined') {
    window.__heroSoundCount = (window.__heroSoundCount || 0) + 1;
  }
}

/* Ask the music engine to dip under a key effect. A
   window event keeps the two engines decoupled — the
   music module owns its duck gain and hears about the
   moment here. Simultaneous ducks are harmless: the
   music side re-triggers its dip. */
function duckMusic(depthDb, ms) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('hero-duck-music', { detail: { depthDb, ms } })
  );
}

/* Shared white-noise buffer, built once: the raw material
   for the analogue half of the palette. */
let noiseBuffer = null;

function getNoiseBuffer() {
  if (noiseBuffer) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate);
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

/* Tape warble: a slow LFO on an oscillator's detune —
   the ±1–2% pitch wobble that glues the F palette.
   Returns the LFO so callers can stop it with the note. */
function warbleOsc(osc, cents, rate = 4.7, t0 = null, t1 = null) {
  try {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const g = ctx.createGain();
    g.gain.value = cents;
    lfo.connect(g);
    g.connect(osc.detune);
    lfo.start(t0 !== null ? t0 : ctx.currentTime);
    if (t1 !== null) lfo.stop(t1);
    return lfo;
  } catch {
    return null;
  }
}

/* Percussion envelope: 3 ms attack, exponential settle
   with time constant tau. The env owns the master
   connection for oscHit / noiseHit voices. */
function percEnv(t0, peak, tau) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(peak, t0 + 0.003);
  env.gain.setTargetAtTime(0, t0 + 0.003, tau);
  env.connect(master);
  return env;
}

/* One oscillator hit with a pitch glide and a percussion
   envelope, optionally through a filter/shaper chain
   (a single node or an array, connected in order). */
function oscHit({ freq, freqEnd = null, freqTau = null, type = 'sine', peak, tau, dur, delay = 0, thru = null, warble = 0, warbleRate = 4.7, bag = null }) {
  if (!ready()) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(freq, 1), t0);
    if (freqEnd !== null) {
      if (freqTau !== null) osc.frequency.setTargetAtTime(Math.max(freqEnd, 1), t0, freqTau);
      else osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t0 + dur);
    }
    let lfo = null;
    if (warble) lfo = warbleOsc(osc, warble, warbleRate, t0, t0 + dur + 0.05);
    const env = percEnv(t0, peak, tau);
    if (bag) bag.add(env);
    if (thru) {
      const chain = Array.isArray(thru) ? thru : [thru];
      let head = osc;
      chain.forEach(node => {
        head.connect(node);
        head = node;
      });
      head.connect(env);
    } else {
      osc.connect(env);
    }
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    bumpTotal();
  } catch {
    /* audio must never break the build */
  }
}

/* One noise hit through a filter chain with a percussion
   envelope — the shaped-static primitive. */
function noiseHit({ peak, tau, dur, delay = 0, filters = [], bag = null }) {
  if (!ready()) return;
  try {
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer();
    src.loop = true;
    let head = src;
    filters.forEach(f => {
      const node = ctx.createBiquadFilter();
      node.type = f.type;
      node.frequency.value = f.freq;
      node.Q.value = f.q !== undefined ? f.q : 0.8;
      head.connect(node);
      head = node;
    });
    const env = percEnv(t0, peak, tau);
    if (bag) bag.add(env);
    head.connect(env);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.05);
    bumpTotal();
  } catch {
    /* audio must never break the build */
  }
}

/* Analogue colour: a soft tanh clipper (the 808's
   warmth) and a coarse bit-crusher (the chirp ghosts'
   grit). A FRESH shaper per voice, never a shared one:
   two sources routed through a single WaveShaper at
   staggered times misrender in Chromium's offline
   graph — the second connection silently unbounds
   the first voice's envelope (measured: a 0.05-peak
   chirp rendering at 1.2). Shapers are cheap; sharing
   them is not. */
function makeClipper() {
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = (i / 511.5) - 1;
    curve[i] = Math.tanh(1.5 * x);
  }
  shaper.curve = curve;
  shaper.oversample = '2x';
  return shaper;
}

function makeCrusher() {
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = (i / 511.5) - 1;
    curve[i] = Math.round(x * 2) / 2;
  }
  shaper.curve = curve;
  return shaper;
}

/* The classic blip — kept for the palette's pure-tone
   sparkles and the flyback kiss. Gains a detune
   multiplier and optional warble for the F voicing. */
function blip({ freq, freqEnd = null, type = 'sine', dur = 0.06, gain = 0.05, delay = 0, detune = 1, warble = 0 }) {
  if (!ready()) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * detune, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd * detune, 1), t0 + dur);
    }
    if (warble) warbleOsc(osc, warble, 4.7, t0, t0 + dur + 0.05);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env);
    env.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    bumpTotal();
  } catch {
    /* audio must never break the build */
  }
}

/* One burst of noise through a sweeping filter — kept
   from the v54 palette for the exit sting's sweep. */
function noiseBurst({ dur = 0.1, gain = 0.05, type = 'bandpass', freq = 1800, freqEnd = null, q = 0.9, delay = 0 }) {
  if (!ready()) return;
  try {
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer();
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 10), t0 + dur);
    }
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(master);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.05);
    bumpTotal();
  } catch {
    /* audio must never break the build */
  }
}

/* The "signal locked" atom: two oscillators a few cents
   apart singing one pitch through the warble — the
   crown on the complete gesture, the armed confirm,
   the sting's steps. */
function tonePair(freq, { gain = 0.08, dur = 0.15, delay = 0, warble = 26 } = {}) {
  [-3, 3].forEach(cents => {
    blip({ freq, type: 'sine', dur, gain, delay, detune: Math.pow(2, cents / 1200), warble });
  });
}

/* Kick: a sine dropping two-plus octaves fast, with an
   optional click transient on its head. */
function kickHit({ f0, f1, peak, tau, dur, delay = 0, clickPeak = 0 }) {
  oscHit({ freq: f0, freqEnd: f1, freqTau: 0.012, peak, tau, dur, delay });
  if (clickPeak > 0) {
    noiseHit({ peak: clickPeak, tau: 0.006, dur: 0.025, delay, filters: [{ type: 'highpass', freq: 1200, q: 0.7 }] });
  }
}

/* Clap: three noise bursts a few ms apart through a
   bandpass — hands, not a tone. */
function clapHit(peak, delay = 0) {
  noiseHit({ peak, tau: 0.012, dur: 0.05, delay, filters: [{ type: 'bandpass', freq: 1100, q: 1 }] });
  noiseHit({ peak: peak * 0.75, tau: 0.012, dur: 0.05, delay: delay + 0.019, filters: [{ type: 'bandpass', freq: 1100, q: 1 }] });
  noiseHit({ peak: peak * 0.55, tau: 0.05, dur: 0.16, delay: delay + 0.038, filters: [{ type: 'bandpass', freq: 1100, q: 1 }] });
}

/* The plastic remote clack: a bandpassed snap, a low
   knock under it, and a high-frequency kiss. The
   per-cursor multiplier retunes all three together. */
function clackHit(mult, { snapPeak = 0.22, knockPeak = 0.14, delay = 0, bag = null } = {}) {
  noiseHit({ peak: snapPeak, tau: 0.008, dur: 0.05, delay, bag, filters: [{ type: 'bandpass', freq: 2900 * mult, q: 0.7 }] });
  oscHit({ freq: 235 * mult, peak: knockPeak, tau: 0.02, dur: 0.07, delay, bag });
  noiseHit({ peak: 0.05, tau: 0.006, dur: 0.03, delay, bag, filters: [{ type: 'highpass', freq: 9000, q: 0.7 }] });
}

/* VHS tracking tear: bandpassed noise with a ragged
   gain curve while its pitch rips downward — the
   picture slipping its tracking for a few frames. */
function tearHit({ delay = 0, dur = 0.05, peak = 0.13, ripFrom = 3400, ripTo = 1300, bag = null } = {}) {
  if (!ready()) return;
  try {
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer();
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(ripFrom, t0);
    bp.frequency.exponentialRampToValueAtTime(Math.max(ripTo, 10), t0 + dur);
    const env = ctx.createGain();
    const curve = [0.9, 0.15, 1, 0.3, 0.85, 0.1, 0.7, 0].map(v => v * peak);
    env.gain.setValueCurveAtTime(curve, t0, dur);
    src.connect(bp);
    bp.connect(env);
    env.connect(master);
    if (bag) bag.add(env);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.05);
    bumpTotal();
  } catch {
    /* audio must never break the build */
  }
}

/* Vinyl scratch: a saw swept up-down-up through a
   bandpass — a hand on the record, woven into the
   surf voices. */
function scratchHit({ delay = 0, peak = 0.1 } = {}) {
  if (!ready()) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, t0);
    osc.frequency.linearRampToValueAtTime(1180, t0 + 0.05);
    osc.frequency.linearRampToValueAtTime(300, t0 + 0.11);
    osc.frequency.linearRampToValueAtTime(980, t0 + 0.17);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 0.8;
    const env = percEnv(t0, peak, 0.05);
    osc.connect(bp);
    bp.connect(env);
    osc.start(t0);
    osc.stop(t0 + 0.22);
    bumpTotal();
  } catch {
    /* audio must never break the build */
  }
}

/* The brass stab: eight detuned saws (ratios 1, 1.25,
   1.5, 2, ±6 cents, warbled) summed through a 0.25
   stack gain — the WebAudio mirror of the reel
   recipe's divide-by-the-stack normalization — into a
   lowpass that slams shut. */
function stabHit(base, peak, delay = 0) {
  if (!ready()) return;
  try {
    const t0 = ctx.currentTime + delay;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(3900, t0);
    filter.frequency.setTargetAtTime(700, t0, 0.07);
    const env = percEnv(t0, peak, 0.13);
    const stack = ctx.createGain();
    stack.gain.value = 0.25;
    stack.connect(filter);
    filter.connect(env);
    [1, 1.25, 1.5, 2].forEach(ratio => {
      [-6, 6].forEach(cents => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = base * ratio;
        osc.detune.value = cents;
        warbleOsc(osc, 20, 4.7, t0, t0 + 0.55);
        osc.connect(stack);
        osc.start(t0);
        osc.stop(t0 + 0.55);
      });
    });
    bumpTotal();
  } catch {
    /* audio must never break the build */
  }
}

/* The channel-surf voice shared by the zap family: a
   saw falling 2100→160 Hz through a bandpass, a breath
   of bandpassed static, a tracking tear at +85 ms and
   a scratch woven in at +50 ms. */
function zapVoice({ sawPeak, staticPeak, tearPeak, scratchPeak, dur }) {
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1000;
  bp.Q.value = 0.6;
  oscHit({ freq: 2100, freqEnd: 160, freqTau: 0.1, type: 'sawtooth', peak: sawPeak, tau: 0.16, dur, thru: bp });
  noiseHit({ peak: staticPeak, tau: 0.09, dur, filters: [{ type: 'bandpass', freq: 1600, q: 0.35 }] });
  tearHit({ delay: 0.085, dur: 0.09, peak: tearPeak, ripFrom: 3600, ripTo: 900 });
  scratchHit({ delay: 0.05, peak: scratchPeak });
}

const multOf = i => CURSOR_MULT[Math.abs(i) % CURSOR_MULT.length];

/* The agent lands on a target and frames it: a hat
   tick wearing the remote clack, tuned per cursor,
   with the CRT's 15.7 kHz flyback ghost on top. */
export function soundTick(i) {
  if (!gate(30)) return;
  if (!ready()) return;
  countSfx('tick');
  const m = multOf(i);
  noiseHit({ peak: 0.13, tau: 0.014, dur: 0.06, filters: [{ type: 'highpass', freq: 6800 * m, q: 0.7 }] });
  clackHit(m, {});
  blip({ freq: 15700, type: 'sine', dur: 0.03, gain: 0.004, delay: 0.002 });
}

/* One keystroke of the agent's typing: rimshot and
   muted snare alternating per agent, each keystroke
   landed with VHS jitter (0–12 ms) and a ±1.5% detune
   drift; every third keystroke ghosts a bit-crushed
   chirp. Throttled per agent so a fast typist stays a
   soft patter, never a buzz. */
export function soundType(i) {
  const now = performance.now();
  if (now - (lastTypeAt.get(i) || 0) < 55) return;
  if (!gate(24)) return;
  lastTypeAt.set(i, now);
  if (!ready()) return;
  countSfx('type');
  const n = (typeCount.get(i) || 0) + 1;
  typeCount.set(i, n);
  const m = multOf(i);
  const jitter = Math.random() * 0.012;
  const drift = 1 + (Math.random() - 0.5) * 0.03;
  if (n % 2 === 1) {
    /* rimshot: a bright band click with a ringing body */
    noiseHit({ peak: 0.17, tau: 0.01, dur: 0.05, delay: jitter, filters: [{ type: 'bandpass', freq: 1775 * m * drift, q: 2.2 }] });
    oscHit({ freq: 1720 * m * drift, peak: 0.05, tau: 0.015, dur: 0.05, delay: jitter });
  } else {
    /* muted snare: a duller band burst with a low body */
    noiseHit({ peak: 0.13, tau: 0.02, dur: 0.08, delay: jitter, filters: [{ type: 'bandpass', freq: 1900 * m * drift, q: 1.2 }] });
    oscHit({ freq: 190 * drift, peak: 0.06, tau: 0.03, dur: 0.08, delay: jitter });
  }
  if (n % 3 === 2) {
    const crusher = makeCrusher();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2100;
    bp.Q.value = 0.5;
    oscHit({ freq: 1900 + Math.random() * 1000, type: 'square', peak: 0.045, tau: 0.012, dur: 0.045, delay: jitter, thru: [crusher, bp] });
  }
}

/* The element the agent was building lands in place:
   the complete gesture in miniature — a small kick and
   clap crowned by the signal-locked blip at the
   cursor's own multiplier. */
export function soundPop(i) {
  if (!gate(30)) return;
  if (!ready()) return;
  countSfx('pop');
  const m = multOf(i);
  kickHit({ f0: 120, f1: 46, peak: 0.18, tau: 0.09, dur: 0.22, clickPeak: 0.08 });
  clapHit(0.1, 0.012);
  tonePair(880 * m, { gain: 0.055, dur: 0.12 });
}

/* The headline's landing hit: the degauss bwomp
   collapse (192→42 Hz) as the front, its harmonic
   above it, an 808 sub body through the clipper, a
   lowpassed thud, and a tape-stop sag tail behind —
   the beat the entrance lands on. */
export function soundThump() {
  if (!gate(60)) return;
  if (!ready()) return;
  countSfx('thump');
  duckMusic(6.5, 220);
  oscHit({ freq: 192, freqEnd: 42, freqTau: 0.085, peak: 0.24, tau: 0.16, dur: 0.55 });
  oscHit({ freq: 384, freqEnd: 84, freqTau: 0.085, peak: 0.11, tau: 0.1, dur: 0.4 });
  oscHit({ freq: 115, freqEnd: 40, freqTau: 0.06, peak: 0.26, tau: 0.3, dur: 0.85, thru: makeClipper() });
  noiseHit({ peak: 0.15, tau: 0.03, dur: 0.1, filters: [{ type: 'lowpass', freq: 320, q: 0.5 }] });
  oscHit({ freq: 88, freqEnd: 18, freqTau: 0.05, peak: 0.07, tau: 0.12, dur: 0.3, delay: 0.38 });
}

/* Press start (legacy call): a clack and the two-tone
   lock climbing — the run begins. */
export function soundStart() {
  if (!gate(120)) return;
  if (!ready()) return;
  clackHit(1.0, { snapPeak: 0.2 });
  tonePair(880, { gain: 0.07, dur: 0.1 });
  tonePair(1318.5, { gain: 0.07, dur: 0.16, delay: 0.08 });
}

/* Build complete: the signal-locked ladder — five
   warbled tone pairs climbing 880→1318.5 Hz's octave
   family, soft kicks under the first and last steps,
   a low stab crowning the top and one sparkle ping
   above it. The complete gesture, written large. */
export function soundChime() {
  if (!ready()) return;
  countSfx('chime');
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, k) => {
    tonePair(f, { gain: 0.085, dur: 0.3, delay: k * 0.07 });
  });
  kickHit({ f0: 120, f1: 46, peak: 0.1, tau: 0.09, dur: 0.22 });
  kickHit({ f0: 120, f1: 46, peak: 0.1, tau: 0.09, dur: 0.22, delay: 0.28 });
  stabHit(261.63, 0.1, 0.28);
  blip({ freq: 2637, type: 'sine', dur: 0.4, gain: 0.04, delay: 0.36 });
}

/* Finale palette: the broadcast dressing on the build's
   last act, voiced to cut through the vocal phase — the
   music ducks ≈ −6 dB under each of them (see the
   duckMusic calls), so the finale reads over the track,
   never beneath it. */

/* CRT static: warm static — noise banded between a
   lowpass and a highpass so it breathes instead of
   hissing, with the thin 50/100/150 Hz mains hum of a
   real tube set humming under it. */
export function soundStaticBurst() {
  if (!ready()) return;
  countSfx('static');
  duckMusic(6, 300);
  noiseHit({ peak: 0.11, tau: 0.16, dur: 0.52, filters: [{ type: 'lowpass', freq: 3800, q: 0.4 }, { type: 'highpass', freq: 280, q: 0.4 }] });
  oscHit({ freq: 50, peak: 0.006, tau: 0.2, dur: 0.52 });
  oscHit({ freq: 100, peak: 0.004, tau: 0.2, dur: 0.52 });
  oscHit({ freq: 150, peak: 0.0025, tau: 0.2, dur: 0.52 });
}

let roomIn = null;

/* A small generated room, built lazily and shared — the
   finger taps below were auditioned with this exact tail
   (a 0.45 s decaying-noise impulse, low-passed, wet at
   0.22), so the shipped sound carries it too. Only
   soundTextRoll sends into it. */
function getRoomIn() {
  if (!roomIn) {
    const len = Math.floor(ctx.sampleRate * 0.45);
    const ir = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = ir.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.8);
    }
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3600;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    roomIn = ctx.createGain();
    roomIn.connect(conv);
    conv.connect(lp);
    lp.connect(wet);
    wet.connect(master);
  }
  return roomIn;
}

/* One fingertip on a wooden table: a soft body knock
   whose pitch sags as the finger's weight settles, a
   woody ring at 2.6x, a faint table thump under it and
   a whisper of nail. Body and ring also feed the room.
   Built raw (not via oscHit) so the envelope can fan
   out to the room send. */
function fingerTap(delay, f0, weight) {
  if (!ready()) return;
  try {
    const room = getRoomIn();
    /* v90: overall level trimmed to 0.75 — Raka asked for
       the Roll Up a touch quieter, batched with v90. */
    const LEVEL = 0.75;
    const t0 = ctx.currentTime + delay;
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(f0, t0);
    body.frequency.exponentialRampToValueAtTime(f0 * 0.72, t0 + 0.035);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1900;
    const env = percEnv(t0, 0.155 * weight * LEVEL, 0.027);
    body.connect(lp);
    lp.connect(env);
    env.connect(room);
    body.start(t0);
    body.stop(t0 + 0.25);
    const ringOsc = ctx.createOscillator();
    ringOsc.type = 'sine';
    ringOsc.frequency.value = f0 * 2.6;
    const ringEnv = percEnv(t0, 0.026 * weight * LEVEL, 0.038);
    ringOsc.connect(ringEnv);
    ringEnv.connect(room);
    ringOsc.start(t0);
    ringOsc.stop(t0 + 0.2);
    oscHit({ freq: 192, peak: 0.034 * weight * LEVEL, tau: 0.05, dur: 0.2, delay });
    noiseHit({ peak: 0.016 * LEVEL, tau: 0.004, dur: 0.03, delay, filters: [{ type: 'highpass', freq: 3800, q: 0.4 }] });
  } catch {
    /* audio must never break the build */
  }
}

let lastTextRollAt = 0;

/* Text-roll hover (v89, Raka's pick after three audition
   rounds): four fingertips drumming up a table — pinky
   to index, each tap higher and heavier, the last one
   landing the word. It replaces the v88 static burst,
   which read as a heavy finale wash against a light,
   precise letter motion. Self-throttled at 280 ms so a
   re-hover mid-sequence restarts cleanly instead of
   doubling the taps. No music duck — this is a hover,
   not an event. */
export function soundTextRoll() {
  const now = performance.now();
  if (now - lastTextRollAt < 280) return;
  lastTextRollAt = now;
  if (!ready()) return;
  countSfx('textRoll');
  const freqs = [458, 500, 548, 612];
  const weights = [0.8, 0.88, 0.96, 1.08];
  const times = [0, 0.108, 0.208, 0.3];
  freqs.forEach((f, i) => fingerTap(times[i], f, weights[i]));
}


let lastZapAt = 0;

/* Channel-change zap: the full surf — static burst,
   the falling saw, a tracking tear and a scratch
   woven through. Throttled on its own clock (never
   closer than 170ms), so it can ride the channel-zap's
   blink ticks without becoming a buzz and never
   starves the gate the landing thump depends on. */
export function soundZap() {
  const now = performance.now();
  if (now - lastZapAt < 170) return;
  lastZapAt = now;
  if (!ready()) return;
  countSfx('zap');
  duckMusic(6, 170);
  zapVoice({ sawPeak: 0.11, staticPeak: 0.17, tearPeak: 0.13, scratchPeak: 0.1, dur: 0.32 });
}

/* Gold confirm: the rarity lands. A quarter-second
   static crescendo slams into a kick and the big
   detuned brass stab, answered by tiered sparkle
   pings. Fired once, at the exact tick the beat
   circle turns gold; like soundChime it needs no
   gate, because its call site can only happen once
   per build. */
export function soundGoldConfirm() {
  if (!ready()) return;
  countSfx('gold');
  duckMusic(6.5, 260);
  try {
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer();
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 0.35;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.004, t0);
    env.gain.linearRampToValueAtTime(0.05, t0 + 0.15);
    env.gain.linearRampToValueAtTime(0.17, t0 + 0.25);
    env.gain.setTargetAtTime(0, t0 + 0.25, 0.05);
    src.connect(bp);
    bp.connect(env);
    env.connect(master);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + 0.6);
    bumpTotal();
  } catch {
    /* audio must never break the build */
  }
  kickHit({ f0: 140, f1: 42, peak: 0.34, tau: 0.14, dur: 0.42, delay: 0.25, clickPeak: 0.14 });
  stabHit(261.63, 0.27, 0.25);
  [2093, 2637, 3136, 4186].forEach((f, k) => {
    blip({ freq: f, type: 'sine', dur: 0.3, gain: 0.045, delay: 0.35 + k * 0.055 });
  });
}

/* Telegraph accent: ONE reinforced beat on the last
   beat before the vocal switch's crossfade — the
   broadcast's warning flash before the S-rank lands.
   The music engine owns the grid math and calls this
   exactly once per switch; the voice is the remote
   clack at the highest cursor multiplier, a bright
   hat edge, and the signal-locked tone at G6 with
   its octave ghost — pitched above the build patter
   so it can never be mistaken for it. */
export function soundTelegraph() {
  if (!ready()) return;
  countSfx('telegraph');
  clackHit(1.22, { snapPeak: 0.28, knockPeak: 0.2 });
  noiseHit({ peak: 0.15, tau: 0.016, dur: 0.07, filters: [{ type: 'highpass', freq: 8300, q: 0.7 }] });
  tonePair(1567.98, { gain: 0.11, dur: 0.14 });
  blip({ freq: 3135.96, type: 'sine', dur: 0.1, gain: 0.04, delay: 0.01 });
}

/* Headline-text trio (v55): the SYSTEM/THINKER
   entrance speaks in the same F language. All three
   obey the shared mute through ready(), count on the
   same probe, and duck the music a light −5.5…−6 dB
   through the existing path. */

/* The stutter's envelopes, gathered so a skip can cut
   them mid-tear: soundTextGlitchStop ramps the whole
   bag to silence. The bag self-clears a second later
   in the normal run of things. */
const textGlitchBag = new Set();

/* (1) The anticipation stutter: three micro tracking
   tears torn at the ghost jump-cut offsets (0.22 /
   0.45 / 0.68 of the 400 ms stutter), bit-crushed
   chirps riding the first and third. The tears are
   scheduled from this one call, which HeroBuild makes
   in the same breath as the stutter animations —
   they share the choreography's clock, not a loop. */
export function soundTextGlitch() {
  if (!ready()) return;
  countSfx('textGlitch');
  duckMusic(5.5, 340);
  textGlitchBag.clear();
  [0.088, 0.18, 0.272].forEach((delay, k) => {
    tearHit({ delay, dur: 0.05, peak: 0.13, ripFrom: 3400, ripTo: 1300, bag: textGlitchBag });
    if (k !== 1) {
      const crusher = makeCrusher();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2100;
      bp.Q.value = 0.5;
      oscHit({ freq: 2300, type: 'square', peak: 0.05, tau: 0.012, dur: 0.04, delay, thru: [crusher, bp], bag: textGlitchBag });
    }
  });
  window.setTimeout(() => textGlitchBag.clear(), 900);
}

/* Cut the stutter voice's scheduled tails — called
   from the finale's cleanup list, which the skip
   path (finish → revealAll) runs. */
export function soundTextGlitchStop() {
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    textGlitchBag.forEach(env => {
      try {
        env.gain.cancelScheduledValues(t);
        env.gain.setTargetAtTime(0, t, 0.015);
      } catch {
        /* already spent */
      }
    });
  } catch {
    /* audio must never break the build */
  }
  textGlitchBag.clear();
}

/* (2) The arrival throw: one decisive surf zap with
   the scratch in it, resolving at +240 ms into a
   hard clack and a small kick as the words reach
   their seats. */
export function soundTextSnap() {
  if (!ready()) return;
  countSfx('textSnap');
  duckMusic(6, 220);
  zapVoice({ sawPeak: 0.14, staticPeak: 0.19, tearPeak: 0.14, scratchPeak: 0.14, dur: 0.3 });
  clackHit(1.0, { snapPeak: 0.34, knockPeak: 0.24, delay: 0.24 });
  kickHit({ f0: 120, f1: 46, peak: 0.16, tau: 0.08, dur: 0.2, delay: 0.24 });
}

/* (3) The landing tremor: four fast sub thocks
   stepping down across the shake's 150 ms, with a
   warbled degauss shudder underneath — the thump's
   textural skin. It fires WITH soundThump at the
   hit; the thump stays the beat anchor, untouched. */
export function soundTextTremor() {
  if (!ready()) return;
  countSfx('textTremor');
  duckMusic(5.5, 200);
  [0.17, 0.14, 0.11, 0.09].forEach((peak, k) => {
    oscHit({ freq: 96, freqEnd: 50, freqTau: 0.02, peak, tau: 0.03, dur: 0.09, delay: k * 0.04 });
  });
  oscHit({ freq: 160, freqEnd: 45, freqTau: 0.06, peak: 0.09, tau: 0.08, dur: 0.22, warble: 34, warbleRate: 13 });
}

/* Splash palette: the opener gets its own broadcast set,
   voiced noticeably louder than the build palette — it
   plays against the music bed, and the mix rule of the
   whole page is that effects cut through the track,
   never the other way round. All of it obeys the same
   ready() gate, so nothing sounds before the visitor's
   first gesture has unlocked the context. */

let lastSceneTickAt = 0;

/* Scene-change zap for the opener's cuts (ORBIT →
   DIAMOND → PLATES → FRAME → REVEAL): the surf voice
   at scene length. Own throttle, so an impatient skip
   can never stack two. */
export function soundSceneTick() {
  const now = performance.now();
  if (now - lastSceneTickAt < 150) return;
  lastSceneTickAt = now;
  if (!ready()) return;
  countSfx('scene');
  zapVoice({ sawPeak: 0.11, staticPeak: 0.16, tearPeak: 0.11, scratchPeak: 0.09, dur: 0.22 });
}

/* The "armed" confirm, the moment PRESS START appears:
   a soft clack and the signal-locked tone climbing
   880→1318.5 Hz — the machine is ready and waiting
   for the visitor's hand. */
export function soundArmed() {
  if (!ready()) return;
  countSfx('armed');
  clackHit(1.0, { snapPeak: 0.18, knockPeak: 0.1 });
  tonePair(880, { gain: 0.09, dur: 0.14 });
  tonePair(1318.5, { gain: 0.095, dur: 0.2, delay: 0.085 });
}

let chargeNodes = null;

/* Charge riser under the HOLD: a sawtooth climbing
   through a lowpass, swelling for ~2.4 s while the
   finished lockup breathes and waits — now with the
   tape warble on its pitch and a bandpassed noise
   whisper climbing beside it. One-shot — it spends
   itself whether or not the press comes — and
   soundChargeStop() cuts it the instant the press
   lands, so it never talks over the exit. */
export function soundChargeRiser() {
  if (!ready()) return;
  countSfx('charge');
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(82, t0);
    osc.frequency.exponentialRampToValueAtTime(330, t0 + 2.3);
    const lfo = warbleOsc(osc, 18, 4.7, t0, t0 + 2.5);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, t0);
    filter.frequency.exponentialRampToValueAtTime(2600, t0 + 2.3);
    filter.Q.value = 1.1;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(0.11, t0 + 1.5);
    env.gain.linearRampToValueAtTime(0.13, t0 + 2.3);
    env.gain.linearRampToValueAtTime(0, t0 + 2.45);
    osc.connect(filter);
    filter.connect(env);
    env.connect(master);
    osc.start(t0);
    osc.stop(t0 + 2.5);
    const nsrc = ctx.createBufferSource();
    nsrc.buffer = getNoiseBuffer();
    nsrc.loop = true;
    const nbp = ctx.createBiquadFilter();
    nbp.type = 'bandpass';
    nbp.Q.value = 0.8;
    nbp.frequency.setValueAtTime(500, t0);
    nbp.frequency.exponentialRampToValueAtTime(2400, t0 + 2.3);
    const nenv = ctx.createGain();
    nenv.gain.setValueAtTime(0, t0);
    nenv.gain.linearRampToValueAtTime(0.03, t0 + 1.8);
    nenv.gain.linearRampToValueAtTime(0, t0 + 2.45);
    nsrc.connect(nbp);
    nbp.connect(nenv);
    nenv.connect(master);
    nsrc.start(t0, Math.random() * 0.5);
    nsrc.stop(t0 + 2.5);
    chargeNodes = { osc, env, nsrc, nenv, lfo };
    bumpTotal();
  } catch {
    /* audio must never break the gate */
  }
}

export function soundChargeStop() {
  if (!chargeNodes || !ctx) return;
  try {
    const t = ctx.currentTime;
    chargeNodes.env.gain.cancelScheduledValues(t);
    chargeNodes.env.gain.setValueAtTime(chargeNodes.env.gain.value, t);
    chargeNodes.env.gain.linearRampToValueAtTime(0, t + 0.06);
    chargeNodes.osc.stop(t + 0.1);
    if (chargeNodes.nenv) {
      chargeNodes.nenv.gain.cancelScheduledValues(t);
      chargeNodes.nenv.gain.setValueAtTime(chargeNodes.nenv.gain.value, t);
      chargeNodes.nenv.gain.linearRampToValueAtTime(0, t + 0.06);
    }
    if (chargeNodes.nsrc) chargeNodes.nsrc.stop(t + 0.1);
    if (chargeNodes.lfo) chargeNodes.lfo.stop(t + 0.1);
  } catch {
    /* already spent */
  }
  chargeNodes = null;
}

/* The press itself: the Master Tape deck engaging —
   a heavy clunk with a second head-engage thock, the
   transport whir spinning up, a rising engage blip —
   answered at +300 ms by the kick, clap and a short
   stab, the music ducked out of its way. Used for
   both press flavours (skip-to-lockup and enter); the
   exit adds its sting on top of this, never instead
   of it. */
export function soundPressConfirm() {
  if (!ready()) return;
  countSfx('press');
  duckMusic(6, 240);
  oscHit({ freq: 118, peak: 0.24, tau: 0.02, dur: 0.08 });
  noiseHit({ peak: 0.15, tau: 0.008, dur: 0.03, filters: [{ type: 'lowpass', freq: 900, q: 0.5 }] });
  oscHit({ freq: 92, peak: 0.18, tau: 0.02, dur: 0.07, delay: 0.07 });
  noiseHit({ peak: 0.05, tau: 0.05, dur: 0.12, delay: 0.07, filters: [{ type: 'bandpass', freq: 1400, q: 0.8 }] });
  noiseHit({ peak: 0.04, tau: 0.05, dur: 0.12, delay: 0.16, filters: [{ type: 'bandpass', freq: 2100, q: 0.8 }] });
  blip({ freq: 280, freqEnd: 540, type: 'sine', dur: 0.14, gain: 0.035, delay: 0.05 });
  kickHit({ f0: 128, f1: 44, peak: 0.3, tau: 0.115, dur: 0.3, delay: 0.3 });
  clapHit(0.16, 0.3);
  stabHit(261.63, 0.15, 0.3);
}

/* Exit sting: the gate lets go — a rising noise sweep
   under the signal-locked ladder climbing away, with
   a sparkle on top: the hand-over to the hero. */
export function soundExitSting() {
  if (!ready()) return;
  countSfx('sting');
  noiseBurst({ dur: 0.42, gain: 0.11, freq: 500, freqEnd: 3400, q: 0.9 });
  tonePair(659.25, { gain: 0.08, dur: 0.3, delay: 0.05 });
  tonePair(987.77, { gain: 0.08, dur: 0.34, delay: 0.14 });
  tonePair(1318.5, { gain: 0.075, dur: 0.4, delay: 0.23 });
  blip({ freq: 2637, type: 'sine', dur: 0.5, gain: 0.04, delay: 0.32 });
}

/* ——— v57 interface voices: the page beyond the build ———
   The grammar Raka named is a CHARACTER SELECT screen:
   hovering an element moves the select cursor (a tick),
   shifting the logo roster sweeps and lands (a whoosh
   and a settle clack), and picking the active identity
   locks in (a decisive little stab). All four live far
   below the finale's key sounds in the mix — presence,
   not punctuation — and all obey the same shared mute
   and ready() gating as the rest of the family.
   v58: the hover tick is re-cast into three tier
   voices of Raka's own choosing — see below. */

/* ——— v58: the hover voices are Raka's own picks ———
   He auditioned the whole palette one sound at a time
   (the singles soundboard) and chose three of the
   site's existing voices to carry the hover tiers.
   Each voice below CLONES its donor's synthesis at
   hover scale — the donors keep their own roles, their
   own counters and their own throttles untouched:
   soundArmed still belongs to the splash, soundExit-
   Sting to the gate's exit, soundStart to the legacy
   shelf (its recipe simply also works here now). The
   clones count on hoverLink / hoverButton / hoverCard,
   throttle on their own clocks — never the shared
   gate, so hovers can't starve the finale — and sit
   at the very bottom of the mix ladder: links ≈ +1 dB,
   buttons ≈ +3 dB, cards ≈ +4 dB over the vocal RMS.
   Presence, never punctuation. */

let lastHoverLinkAt = 0;
let lastHoverButtonAt = 0;
let lastHoverCardAt = 0;

/* Link tier — plain anchors and the rolling words:
   the ARMED recipe (a soft clack and the signal-locked
   pair climbing 880→1318.5 Hz under the tape warble)
   at half voice. */
export function soundHoverLink() {
  const now = performance.now();
  if (now - lastHoverLinkAt < 60) return;
  lastHoverLinkAt = now;
  if (!ready()) return;
  countSfx('hoverLink');
  clackHit(1.0, { snapPeak: 0.09, knockPeak: 0.05 });
  tonePair(880, { gain: 0.045, dur: 0.14 });
  tonePair(1318.5, { gain: 0.048, dur: 0.2, delay: 0.085 });
}

/* Button tier — buttons proper and the CTA-class
   anchors (DOWNLOAD CV, the footer pills, back-to-
   top): the START recipe (a clack and the two-tone
   lock climbing) at nine-tenths voice — the legacy
   power-up finally has a day job. */
export function soundHoverButton() {
  const now = performance.now();
  if (now - lastHoverButtonAt < 60) return;
  lastHoverButtonAt = now;
  if (!ready()) return;
  countSfx('hoverButton');
  clackHit(1.0, { snapPeak: 0.18, knockPeak: 0.126 });
  tonePair(880, { gain: 0.063, dur: 0.1 });
  tonePair(1318.5, { gain: 0.063, dur: 0.16, delay: 0.08 });
}

/* Card tier — the big hoverable surfaces (project
   cards, logo coverflow cards): the EXIT STING recipe
   trimmed for hover duty — the rising sweep and the
   first two signal-locked steps (659.25 / 987.77 Hz)
   with a hint of the sparkle on top, ≈0.5 s all-in
   (the donor's third step and its long sparkle tail
   stay with the gate). Its own slower throttle
   (250 ms): the sting is long, and sweeping a row of
   cards must never stack it. */
export function soundHoverCard() {
  const now = performance.now();
  if (now - lastHoverCardAt < 250) return;
  lastHoverCardAt = now;
  if (!ready()) return;
  countSfx('hoverCard');
  noiseBurst({ dur: 0.34, gain: 0.077, freq: 500, freqEnd: 3400, q: 0.9 });
  tonePair(659.25, { gain: 0.056, dur: 0.26, delay: 0.05 });
  tonePair(987.77, { gain: 0.056, dur: 0.3, delay: 0.14 });
  blip({ freq: 2637, type: 'sine', dur: 0.22, gain: 0.028, delay: 0.3 });
}

/* The roster move: a bandpassed noise sweep climbing
   like a hand dragging across the row, a second sweep
   turning over behind it (the tape changing direction)
   and a whisper of vinyl scratch woven through —
   ~300 ms, fired once when a coverflow shift commits
   toward a different card. */
export function soundSwipe() {
  if (!ready()) return;
  countSfx('swipe');
  noiseBurst({ dur: 0.3, gain: 1.05, type: 'bandpass', freq: 620, freqEnd: 2700, q: 1.1 });
  noiseBurst({ dur: 0.2, gain: 0.3, type: 'bandpass', freq: 2300, freqEnd: 640, q: 1, delay: 0.09 });
  scratchHit({ delay: 0.05, peak: 0.2 });
}

/* The cursor lands: a softened remote clack with a
   hat kiss — the coverflow settling onto its card.
   Fired by the settle loop's own completion, so a
   shift that gets interrupted mid-flight never
   pretends it landed. */
export function soundSettle() {
  if (!ready()) return;
  countSfx('settle');
  clackHit(1.0, { snapPeak: 0.42, knockPeak: 0.32 });
  noiseHit({ peak: 0.17, tau: 0.01, dur: 0.04, filters: [{ type: 'highpass', freq: 7600, q: 0.7 }] });
}

/* Lock-in: picking the active identity — a decisive
   F stab in miniature: kick, clap and a short brass
   stab crowned by the signal-locked pair. Bigger
   than the settle clack it follows, deliberately
   shorter than the Master Tape press confirm (no
   second act at +300 ms). */
export function soundLockIn() {
  if (!ready()) return;
  countSfx('lockin');
  kickHit({ f0: 132, f1: 44, peak: 0.34, tau: 0.1, dur: 0.28, clickPeak: 0.11 });
  clapHit(0.2, 0.012);
  stabHit(523.25, 0.2, 0.012);
  tonePair(1318.5, { gain: 0.07, dur: 0.2, delay: 0.02 });
}

/* Brand glitch (v64): the navbar logo's materialisation
   gets a voice of its own, deliberately cast as an
   attention hook — the ear hears a glitch, the eye hunts
   for the source, and finds the brand tearing itself
   into existence above the headline it just watched
   land. It starts ~80 ms BEFORE the visual (Navbar owns
   that offset), so the eye arrives mid-glitch.
   Recipe, in the F language: a static tick on the head,
   three tracking tears stepping down (bit-crushed chirps
   riding the first and third, the text-glitch grammar),
   and at the tail the warbled signal-locked pair — the
   sound itself locks as the ghosts collapse into
   registration, answered by one sparkle. ≈500 ms, the
   zap/static tier. Fired exactly once per glitch-in by
   the Navbar's reveal coordination; like every voice
   here it obeys ready(), so mute and pre-gesture stay
   silent and the counter only moves when it played. */
export function soundBrandGlitch() {
  if (!ready()) return;
  countSfx('brandGlitch');
  duckMusic(5.5, 380);
  noiseHit({ peak: 0.19, tau: 0.012, dur: 0.05, filters: [{ type: 'bandpass', freq: 2500, q: 0.6 }] });
  [0.05, 0.19, 0.32].forEach((delay, k) => {
    tearHit({ delay, dur: 0.055, peak: 0.19 - k * 0.02, ripFrom: 3600, ripTo: 1150 });
    if (k !== 1) {
      const crusher = makeCrusher();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2100;
      bp.Q.value = 0.5;
      oscHit({ freq: 2300, type: 'square', peak: 0.05, tau: 0.012, dur: 0.04, delay, thru: [crusher, bp] });
    }
  });
  tonePair(1318.5, { gain: 0.095, dur: 0.16, delay: 0.38 });
  blip({ freq: 2637, type: 'sine', dur: 0.12, gain: 0.035, delay: 0.41 });
}
