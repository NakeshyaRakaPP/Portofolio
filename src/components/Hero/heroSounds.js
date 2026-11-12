/*
 * heroSounds — synthesized sound effects for the swarm build.
 *
 * Every build agent owns one note of a C-major pentatonic ladder,
 * so ten cursors working at once sound like an ensemble instead of
 * a noise pile: selecting a target ticks, typing taps, placing an
 * element pops, and the finished build answers with a small chime
 * arpeggio across five of the agents' notes.
 *
 * No audio files: each blip is an oscillator with a short envelope,
 * a few milliseconds long and kept very quiet. Browsers refuse to
 * start an AudioContext before the visitor's first gesture, so the
 * engine stays inert until unlockHeroSounds() is called from a real
 * pointer/key event; HeroBuild registers that listener for the
 * duration of the build. A mute switch for the future toggle
 * button is exposed as setHeroSoundsMuted().
 */

const NOTES = [
  523.25, // C5 — Ada
  587.33, // D5 — Linus
  659.25, // E5 — Grace
  783.99, // G5 — Alan
  880.0, //  A5 — Mira
  1046.5, // C6 — Ken
  1174.66, // D6 — Hedy
  1318.51, // E6 — Tim
  1567.98, // G6 — Radia
  1760.0 //   A6 — Jean
];

let ctx = null;
let master = null;
let muted = false;
let lastAnyAt = 0;
const lastTypeAt = new Map();

function ensureContext() {
  if (ctx) return true;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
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

export function setHeroSoundsMuted(value) {
  muted = Boolean(value);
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

function blip({ freq, freqEnd = null, type = 'sine', dur = 0.06, gain = 0.05, delay = 0 }) {
  if (!ready()) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t0 + dur);
    }
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env);
    env.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    if (typeof window !== 'undefined') {
      window.__heroSoundCount = (window.__heroSoundCount || 0) + 1;
    }
  } catch {
    /* audio must never break the build */
  }
}

const noteOf = i => NOTES[Math.abs(i) % NOTES.length];

/* The agent lands on a target and frames it. */
export function soundTick(i) {
  if (!gate(30)) return;
  blip({ freq: noteOf(i) * 0.5, type: 'triangle', dur: 0.05, gain: 0.035 });
}

/* One keystroke of the agent's typing. Throttled per agent so a
   fast typist stays a soft patter, never a buzz. */
export function soundType(i) {
  const now = performance.now();
  if (now - (lastTypeAt.get(i) || 0) < 55) return;
  if (!gate(24)) return;
  lastTypeAt.set(i, now);
  const detune = 1 + (Math.random() - 0.5) * 0.02;
  blip({ freq: noteOf(i) * detune, type: 'sine', dur: 0.03, gain: 0.02 });
}

/* The element the agent was building lands in place. */
export function soundPop(i) {
  if (!gate(30)) return;
  const f = noteOf(i);
  blip({ freq: f, freqEnd: f * 0.72, type: 'sine', dur: 0.1, gain: 0.06 });
}

/* The headline's landing hit: a low thump with a hard little
   tick on top — the beat the entrance lands on. */
export function soundThump() {
  if (!gate(60)) return;
  blip({ freq: 132, freqEnd: 46, type: 'sine', dur: 0.3, gain: 0.17 });
  blip({ freq: 2400, type: 'square', dur: 0.025, gain: 0.028 });
}

/* Press start: a short rising power-up — the run begins. */
export function soundStart() {
  if (!gate(120)) return;
  blip({ freq: 523.25, type: 'sine', dur: 0.09, gain: 0.05 });
  blip({ freq: 783.99, type: 'sine', dur: 0.14, gain: 0.05, delay: 0.07 });
  blip({ freq: 2400, type: 'square', dur: 0.02, gain: 0.02, delay: 0.07 });
}

/* Build complete: five agents answer in ascending order. */
export function soundChime() {
  [0, 2, 4, 6, 9].forEach((agentIdx, k) => {
    blip({ freq: noteOf(agentIdx), type: 'sine', dur: 0.34, gain: 0.045, delay: k * 0.07 });
  });
}
