import { isHeroSoundsMuted, soundTelegraph } from './heroSounds';
import {
  whenReadyToBuild,
  shouldPlayHeroBuild
} from './heroBuildShared';

/*
 * Hero music — "Golden Sign" by Sān-Z STUDIO / HOYO-MiX
 * (Zenless Zone Zero), the Signal Search theme, in two
 * phases over one shared analyser:
 *
 *   Phase A — the splash bed. While the press-start gate
 *   is up, the track's own instrumental stretch loops
 *   underneath: public/audio/golden-sign-instrumental-
 *   loop.mp3 is the album cut's vocal-free full-energy
 *   passage (album 3.751–7.084 s, exactly 2 bars), found
 *   by cross-correlating the _m and _f album versions —
 *   where the two singers agree sample-for-sample, only
 *   the shared instrumental is playing. Browsers refuse
 *   audio before a gesture, so the bed starts on the
 *   visitor's first pointer/key press anywhere (or is
 *   attempted at mount and retried on that gesture).
 *
 *   Phase B — the hero. The bed spans the gate AND the
 *   whole swarm build; the full track (golden-sign.mp3,
 *   the complete 188 s version: male rap, female rap,
 *   then the two in duet) enters at the build's
 *   reveal beat — the moment Linus, the last cursor,
 *   starts drawing the white circle (HeroBuild
 *   broadcasts 'hero-circle-build-start'). If the build
 *   is skipped or never plays, the track starts at the
 *   finish moment instead; the hero is never left
 *   music-less. (Until 2026-11-14 phase B was a 20 s
 *   refrain loop; Raka asked for the whole song.) The
 *   switch stays bar-quantized on the shared measured
 *   144 BPM grid (bar = 80000 samples at 48 kHz): it
 *   waits for the bed's next downbeat, then starts the
 *   track from its top with a short crossfade — the bed
 *   loops the track's own opening passage, so the grid
 *   never stumbles, there is no silence gap, and the
 *   song simply continues into itself. The track loops
 *   whole when it ends. One beat before that downbeat,
 *   a single telegraphed accent (soundTelegraph + a
 *   small surge pre-pulse) marks the escalation, the
 *   way the broadcast flashes its warning before the
 *   S-rank lands. If the bed never started, the vocal
 *   loop starts directly, as before.
 *
 * One AnalyserNode watches whichever phase is live, so
 * the beat detector, the beat clock and the BeatCircle's
 * bass envelope sail through the switch untouched. Every
 * genuine bass hit updates the beat clock (lastBeatAt /
 * intervalMs) and is broadcast as 'hero-music-beat'
 * (detail.energy 0..1). The BeatCircle no longer flares
 * in reaction to that broadcast — a reaction can only
 * trail the kick it answers — it schedules its own pulse
 * on the clock's PREDICTED onsets instead (see
 * BeatCircle.jsx); 'hero-beat-surge' is reserved for the
 * build's choreographed accents (finale surge, telegraph
 * pre-pulse).
 *
 * Mixing: the bus gain carries the fade-in and the mute;
 * a separate duck gain in front of it dips the music
 * ≈ −5 dB for a beat when a key sound effect fires, so
 * the effects always cut through the track (the effects
 * engine announces those moments on 'hero-duck-music').
 *
 * The speaker toggle mutes and unmutes both phases
 * together (see SoundToggle in Hero.jsx). If a file is
 * absent the module fails silently and the hero behaves
 * exactly as it did without music.
 */

const MUSIC_VOLUME = 0.32;
const BED_GAIN_RATIO = 0.45;
const FADE_IN_S = 2.5;
const SWITCH_FADE_S = 0.2;
const BEAT_REFRACTORY_MS = 240;

/* Album-timeline anchors of the two loops, in seconds,
   and the bar length — all measured from the album
   files (both loops are whole bars on one grid). */
const BED_ALBUM_START_S = 180054 / 48000;
const BAR_S = 80000 / 48000;

let bedAudio = null;
let vocalAudio = null;
let ctx = null;
let analyser = null;
let busGain = null;
let duckGain = null;
let bedGain = null;
let vocalGain = null;
let raf = 0;
let phase = 'idle'; // idle | bed | switching | vocal
let failed = false;
let bedDead = false;
let muted = false;
let busFadedIn = false;
let listenersBound = false;
let standaloneBound = false;
let sessionTimer = 0;

/* Cross-page session (v95). The site is a multi-page
   build: leaving for a case study unloads this document
   and its audio with it. The playback state (phase,
   position, mute) is therefore mirrored into
   sessionStorage — on pagehide and every couple of
   seconds while playing — so the case study page can
   pick the song up where the hero left it, and a
   back/forward-cache restore can be told apart from a
   cold start. Session storage only: the handoff dies
   with the tab, exactly like the visit itself. */
const SESSION_KEY = 'hero-music-session';

function saveMusicSession() {
  try {
    const el = phase === 'vocal' ? vocalAudio : bedAudio;
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        phase,
        t: el ? el.currentTime : 0,
        playing: startedPlaying(),
        muted,
        ts: Date.now()
      })
    );
  } catch {
    /* storage unavailable — the handoff simply won't happen */
  }
}

function readMusicSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function startSessionSaver() {
  window.addEventListener('pagehide', saveMusicSession);
  if (sessionTimer) return;
  sessionTimer = window.setInterval(() => {
    if (startedPlaying()) saveMusicSession();
  }, 2000);
}

/* Bring the live phase back to audibility: resume a
   suspended context (a frozen back/forward-cache page
   wakes with its context suspended and its elements
   claiming to play into the void) and re-press play on
   an element the browser paused along the way. */
function ensurePlaying() {
  if (failed || muted || musicDisabled()) return;
  if (ctx && ctx.state === 'suspended') ctx.resume();
  if (phase === 'vocal' && vocalAudio && vocalAudio.paused) {
    const p = vocalAudio.play();
    if (p) p.catch(() => bindGestureRetry());
  } else if (phase === 'bed' && bedAudio && bedAudio.paused && !bedDead) {
    const p = bedAudio.play();
    if (p) p.catch(() => bindGestureRetry());
  }
}

function onPageShow() {
  ensurePlaying();
}

function onVisibilityReturn() {
  if (!document.hidden) ensurePlaying();
}

/* Live snapshot for choreography consumers. bass is the
   latest bass-band level (0..1); lastBeatAt / intervalMs
   describe the measured beat grid (performance.now based). */
const musicState = { bass: 0, lastBeatAt: 0, intervalMs: 0 };

function musicDisabled() {
  if (typeof window === 'undefined') return true;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('music') === 'off') return true;
  } catch {
    /* malformed URL — ignore */
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function buildGraph() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  ctx = new Ctor();

  analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.4;

  duckGain = ctx.createGain();
  duckGain.gain.value = 1;
  busGain = ctx.createGain();
  busGain.gain.value = 0;

  analyser.connect(duckGain);
  duckGain.connect(busGain);
  busGain.connect(ctx.destination);

  const makePhase = (file, onError) => {
    const el = new Audio();
    el.src = `${import.meta.env.BASE_URL}audio/${file}`;
    el.loop = true;
    el.preload = 'auto';
    const src = ctx.createMediaElementSource(el);
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(g);
    g.connect(analyser);
    el.addEventListener('error', onError);
    return { el, g };
  };

  /* A missing bed file must not take the vocal phase
     down with it: the bed simply reads as unavailable
     and the switch routes straight to the vocal loop.
     A missing vocal file is fatal to the module, as
     before — silence, and the hero behaves as it did. */
  const bed = makePhase('golden-sign-instrumental-loop.mp3', () => {
    bedDead = true;
  });
  bedAudio = bed.el;
  bedGain = bed.g;
  const vocal = makePhase('golden-sign.mp3', () => {
    failed = true;
    stopBeatLoop();
  });
  vocalAudio = vocal.el;
  vocalGain = vocal.g;
}

function fadeBusIn() {
  if (busFadedIn || !ctx || !busGain) return;
  busFadedIn = true;
  if (ctx.state === 'suspended') ctx.resume();
  const now = ctx.currentTime;
  busGain.gain.cancelScheduledValues(now);
  busGain.gain.setValueAtTime(busGain.gain.value, now);
  busGain.gain.linearRampToValueAtTime(
    muted ? 0 : MUSIC_VOLUME,
    now + FADE_IN_S
  );
}

function stopBeatLoop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

function runBeatLoop() {
  if (raf) return;
  const bins = new Uint8Array(analyser.frequencyBinCount);
  let bassSlow = 0;
  let bassFloor = null;
  let bassCeil = null;
  let lastBeatAt = 0;
  let lastFrameAt = performance.now();
  const history = [];

  const heroEl = document.getElementById('hero-section');
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (muted || failed) {
      musicState.bass = 0;
      return;
    }
    /* The beat only drives the hero circle; skip the analyser
       work while the hero is scrolled away. */
    if (heroEl && window.scrollY > heroEl.offsetTop + heroEl.offsetHeight + 100) {
      musicState.bass = 0;
      return;
    }

    const now = performance.now();
    const dt = Math.min(0.1, (now - lastFrameAt) / 1000) || 0.016;
    lastFrameAt = now;

    analyser.getByteFrequencyData(bins);
    /* Bins 1..3 of a 1024 FFT ≈ 45–190 Hz: the kick / bass
       body of the track. */
    const bass = (bins[1] + bins[2] + bins[3]) / 3 / 255;
    musicState.bass = bass;

    /* Beat = transient, not level — and on this track the
       transient has to be measured on a normalised scale.
       "Golden Sign" is mastered hot and flat (−7.9 LUFS,
       LRA 2.3): its bass band pins the analyser's byte
       scale (median ≈ 0.97 of full scale, measured), so a
       fixed margin over a slow baseline — the original
       design — fires a handful of beats while the baseline
       converges and then starves for good; the song's real
       kicks only lift the band ~0.05 above its own floor.
       The detector therefore tracks slow floor/ceiling
       followers (τ ≈ 6 s) and asks where the current bass
       sits inside that living range: a kick is a fast rise
       into the top half of the range, a pad alone never
       moves within it. Validated against the real file:
       ≈21 beats per 10 s sustained across full loop
       repetitions, median interval ≈ the song's grid. */
    const slowAlpha = 1 - Math.exp(-dt / 2.2);
    bassSlow += (bass - bassSlow) * slowAlpha;

    if (bassFloor === null) {
      bassFloor = bass;
      bassCeil = bass;
    }
    const followAlpha = 1 - Math.exp(-dt / 6);
    bassFloor =
      bass < bassFloor
        ? bass
        : bassFloor + (bass - bassFloor) * followAlpha;
    bassCeil =
      bass > bassCeil ? bass : bassCeil + (bass - bassCeil) * followAlpha;
    const bassNorm =
      (bass - bassFloor) / Math.max(0.04, bassCeil - bassFloor);

    history.push([now, bass]);
    while (history.length > 2 && now - history[0][0] > 140) {
      history.shift();
    }
    const rising = bass - history[0][1];

    if (
      bass > 0.25 &&
      bassNorm > 0.5 &&
      rising > 0.03 &&
      now - lastBeatAt > BEAT_REFRACTORY_MS
    ) {
      lastBeatAt = now;
      /* Feed the beat clock: keep a running average of the
         gaps between onsets, ignoring outliers (a missed
         detection doubles a gap; a pad thump halves one). */
      if (musicState.lastBeatAt) {
        const gap = now - musicState.lastBeatAt;
        if (gap > 200 && gap < 1500) {
          musicState.intervalMs = musicState.intervalMs
            ? musicState.intervalMs * 0.6 + gap * 0.4
            : gap;
        }
      }
      musicState.lastBeatAt = now;
      const energy = Math.min(1, Math.max(0, (bass - bassSlow) * 2.2));
      window.dispatchEvent(
        new CustomEvent('hero-music-beat', { detail: { energy } })
      );
    }
  };
  raf = requestAnimationFrame(frame);
}

/* The current musical position of the bed, expressed on
   the album timeline. The bed element loops, so its
   position within the current cycle is all we need —
   both loops are whole bars on the same grid. */
function bedAlbumPosition() {
  if (!bedAudio || !bedAudio.duration) return null;
  return BED_ALBUM_START_S + bedAudio.currentTime;
}

function playVocalDirect() {
  phase = 'vocal';
  vocalGain.gain.value = 1;
  const p = vocalAudio.play();
  if (p) p.catch(() => bindGestureRetry());
  fadeBusIn();
  runBeatLoop();
  syncProbe();
}

let switchTimer = 0;
let telegraphTimer = 0;
let lastSwitch = null;

function switchToVocal() {
  if (failed || musicDisabled() || phase === 'vocal' || phase === 'switching')
    return;
  if (!ctx) {
    /* No graph yet: build one and go straight to the
       vocal loop (the bed never existed). */
    try {
      buildGraph();
    } catch {
      failed = true;
      return;
    }
    playVocalDirect();
    return;
  }
  if (phase === 'idle' || bedAudio.paused || !bedAudio.duration) {
    playVocalDirect();
    return;
  }

  /* Phase A → B, bar-quantized: wait out the remainder
     of the bed's current bar, then crossfade at the
     downbeat with the full track starting from its top.
     The cue is applied in the same task as the play()
     call — a seek parked on a paused element long
     before play is not reliably honoured. */
  phase = 'switching';
  const posNow = bedAlbumPosition();
  const intoBar = ((posNow % BAR_S) + BAR_S) % BAR_S;
  const waitS = intoBar < 0.03 ? 0 : BAR_S - intoBar;
  lastSwitch = { waitS, cuePos: null, corrected: false, verified: false };

  const atCtx = ctx.currentTime + waitS;

  /* The telegraph: exactly one accentuated beat, one
     grid beat (a quarter bar) before the crossfade
     opens — the escalation is announced, never sprung.
     Voiced by the effects engine (a reinforced tick that
     sits above the mix) plus a small one-shot surge
     pre-pulse on the BeatCircle through the same event
     the track's own beats use. If the bar wait is
     shorter than one beat, the accent fires immediately
     instead — still singular, still ahead of the fade. */
  const telegraphAt = Math.max(ctx.currentTime + 0.02, atCtx - BAR_S / 4);
  lastSwitch.telegraphInS = telegraphAt - ctx.currentTime;
  telegraphTimer = window.setTimeout(
    () => {
      telegraphTimer = 0;
      if (failed) return;
      if (lastSwitch)
        lastSwitch.telegraphFiredAt = ctx ? ctx.currentTime : null;
      try {
        soundTelegraph();
      } catch {
        /* the accent is a garnish — never break the switch */
      }
      window.dispatchEvent(
        new CustomEvent('hero-beat-surge', {
          detail: { scale: 1.1, ms: 260 }
        })
      );
      syncProbe();
    },
    Math.max(0, (telegraphAt - ctx.currentTime) * 1000 - 10)
  );

  vocalGain.gain.cancelScheduledValues(atCtx);
  vocalGain.gain.setValueAtTime(0, atCtx);
  vocalGain.gain.linearRampToValueAtTime(1, atCtx + SWITCH_FADE_S);
  bedGain.gain.cancelScheduledValues(atCtx);
  bedGain.gain.setValueAtTime(BED_GAIN_RATIO, atCtx);
  bedGain.gain.linearRampToValueAtTime(0, atCtx + SWITCH_FADE_S);

  switchTimer = window.setTimeout(
    () => {
      if (phase !== 'switching') return;
      /* Play first, then seek while playing: a seek
         parked on the paused element just before play
         proved unreliable in the field (the position
         silently stayed at 0), while a seek on a rolling
         element always lands. The vocal gain is still 0
         until the downbeat, so the few milliseconds of
         wrong-position audio are never heard. A verify
         pass just after the crossfade opens re-seats the
         position if it drifted anyway. */
      const p = vocalAudio.play();
      if (p) p.catch(() => bindGestureRetry());
      if (vocalAudio.readyState >= 1) {
        try {
          lastSwitch.cuePos = 0;
          vocalAudio.currentTime = 0;
        } catch {
          /* metadata race — the switch still lands on-grid */
        }
      }
      phase = 'vocal';
      syncProbe();
      /* Verify passes across the crossfade and just
         beyond: the first check whose drift is inside
         tolerance ends the sequence; a drifted position
         is re-seated on the spot (the earliest checks run
         while the vocal gain is still near zero). The
         later passes exist for slow starts: a play()
         that takes its time, or metadata that arrives
         after the downbeat (the cue is then taken as
         bookkeeping first and applied by the drift check
         once the element is actually rolling). */
      [60, 160, 300, 700, 1400].forEach(delay => {
        window.setTimeout(() => {
          if (lastSwitch.verified) return;
          if (phase !== 'vocal' || !vocalAudio) return;
          if (!vocalAudio.duration) return;
          if (lastSwitch.cuePos === null) {
            lastSwitch.cuePos = 0;
          }
          if (vocalAudio.paused) return;
          const dur = vocalAudio.duration;
          const expected =
            (((lastSwitch.cuePos + (ctx.currentTime - atCtx)) % dur) +
              dur) %
            dur;
          let drift = Math.abs(vocalAudio.currentTime - expected);
          drift = Math.min(drift, Math.abs(dur - drift));
          if (drift <= 0.35) {
            lastSwitch.verified = true;
            return;
          }
          try {
            vocalAudio.currentTime = expected;
            lastSwitch.corrected = true;
          } catch {
            /* best effort — the grid is shared either way */
          }
        }, delay);
      });
    },
    Math.max(0, waitS * 1000 - 30)
  );
  window.setTimeout(() => {
    if (!bedAudio.paused) bedAudio.pause();
  }, (waitS + SWITCH_FADE_S + 0.15) * 1000);
  syncProbe();
}

/* Phase A: the instrumental bed under the splash. */
function startBed() {
  if (failed || bedDead || musicDisabled() || phase !== 'idle') return;
  if (isHeroSoundsMuted()) return;
  try {
    if (!ctx) buildGraph();
  } catch {
    failed = true;
    return;
  }
  if (bedDead) return;
  if (ctx.state === 'suspended') ctx.resume();
  bedGain.gain.value = BED_GAIN_RATIO;
  phase = 'bed';
  const p = bedAudio.play();
  if (p) {
    p.catch(() => {
      /* Refused — no gesture on record yet. Stay in the
         bed phase claim but re-arm: the first genuine
         gesture retries the play. */
      bindGestureRetry();
    });
  }
  fadeBusIn();
  runBeatLoop();
  syncProbe();
}

/* The gesture door, kept under its old name. It never
   switches phases any more: the vocal's entrance belongs
   to the circle-build signal (or, when no build plays,
   to the gate release). A gesture while the build is in
   play only ever starts — or re-arms — the bed. */
export function startHeroMusic() {
  if (!shouldPlayHeroBuild()) {
    switchToVocal();
  } else if (phase === 'idle') {
    startBed();
  }
}

/* The vocal's entrance cue: HeroBuild broadcasts this
   when Linus starts on the white circle — and from its
   finish() when the build ends before he ever could. */
function onCircleBuildStart() {
  switchToVocal();
}

let gestureRetryBound = false;

function bindGestureRetry() {
  if (gestureRetryBound) return;
  gestureRetryBound = true;
  const handler = () => {
    gestureRetryBound = false;
    window.removeEventListener('pointerdown', handler);
    window.removeEventListener('keydown', handler);
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (phase === 'bed' && bedAudio && bedAudio.paused && !failed) {
      const p = bedAudio.play();
      if (p) p.catch(() => {});
      if (ctx && ctx.state === 'suspended') ctx.resume();
    } else if (phase === 'vocal' && vocalAudio && vocalAudio.paused) {
      const p = vocalAudio.play();
      if (p) p.catch(() => {});
    } else if (phase === 'idle') {
      startHeroMusic();
    }
  };
  window.addEventListener('pointerdown', handler);
  window.addEventListener('keydown', handler);
}

/* Dip the music under a key sound effect. The effects
   engine fires 'hero-duck-music' with { depthDb, ms };
   only the duck gain moves, so the fade-in and the mute
   (which own the bus gain) never fight it. */
function onDuckEvent(event) {
  if (!ctx || !duckGain || failed) return;
  const detail = event.detail || {};
  const depthDb = detail.depthDb ?? 5;
  const holdMs = detail.ms ?? 200;
  const target = Math.pow(10, -depthDb / 20);
  const t = ctx.currentTime;
  const g = duckGain.gain;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(target, t + 0.025);
  g.setValueAtTime(target, t + holdMs / 1000);
  g.linearRampToValueAtTime(1, t + holdMs / 1000 + 0.14);
}

function syncProbe() {
  if (typeof window === 'undefined') return;
  window.__heroMusicProbe = () => ({
    phase,
    bedPlaying: Boolean(bedAudio && !bedAudio.paused),
    bedT: bedAudio ? bedAudio.currentTime : null,
    vocalPlaying: Boolean(vocalAudio && !vocalAudio.paused),
    vocalT: vocalAudio ? vocalAudio.currentTime : null,
    busGain: busGain ? busGain.gain.value : null,
    duckGain: duckGain ? duckGain.gain.value : null,
    vocalReady: vocalAudio ? vocalAudio.readyState : null,
    lastSwitch,
    lastBeatAt: musicState.lastBeatAt,
    intervalMs: musicState.intervalMs
  });
}

export function setHeroMusicMuted(value) {
  muted = value;
  /* Unmuting from the speaker toggle is itself a gesture —
     if the engine never got to start, this is its moment;
     if it started but was paused along the way (a frozen
     page restore, a refused cross-page start), the unmute
     press is also the moment that revives it. */
  if (!value && !failed) {
    if (phase === 'idle') startHeroMusic();
    else ensurePlaying();
  }
  if (!ctx || !busGain) return;
  busFadedIn = true;
  const now = ctx.currentTime;
  busGain.gain.cancelScheduledValues(now);
  busGain.gain.setValueAtTime(busGain.gain.value, now);
  busGain.gain.linearRampToValueAtTime(
    value ? 0 : MUSIC_VOLUME,
    now + 0.35
  );
}

/* True only while a phase is genuinely audible: started,
   not failed, not muted, and its element is not paused. */
export function isHeroMusicPlaying() {
  if (!startedPlaying()) return false;
  return !muted;
}

function startedPlaying() {
  if (failed) return false;
  if (phase === 'bed' || phase === 'switching') {
    return Boolean(bedAudio && !bedAudio.paused);
  }
  if (phase === 'vocal') return Boolean(vocalAudio && !vocalAudio.paused);
  return false;
}

/* The measured beat grid, or null when there is no fresh
   grid to speak of (no track, or the last onset is more
   than ~2.5 intervals old — a paused or pad-only stretch
   must not quantize anything). */
export function getBeatClock() {
  if (!isHeroMusicPlaying()) return null;
  if (!musicState.lastBeatAt || !musicState.intervalMs) return null;
  if (
    performance.now() - musicState.lastBeatAt >
    musicState.intervalMs * 2.5
  ) {
    return null;
  }
  return {
    lastBeatAt: musicState.lastBeatAt,
    intervalMs: musicState.intervalMs
  };
}

/* Current bass-band level (0..1) while playing, else 0.
   The BeatCircle uses this as its pulse envelope so the
   ring breathes with the track instead of a fixed clock. */
export function getHeroMusicBass() {
  return isHeroMusicPlaying() ? musicState.bass : 0;
}

export function initHeroMusic() {
  if (musicDisabled() || listenersBound) return;
  listenersBound = true;
  syncProbe();

  window.addEventListener('hero-duck-music', onDuckEvent);

  /* Phase A doors: attempt the bed at mount (the browser
     will refuse until a gesture exists — that refusal is
     expected and simply re-arms the retry), and start it
     for real on the first gesture anywhere. Gestures
     never switch phases — the bed spans the gate and
     the whole build, however long the visitor takes. */
  startBed();
  const firstGesture = () => {
    if (phase === 'idle') {
      startHeroMusic();
    } else if (
      phase === 'bed' &&
      bedAudio &&
      bedAudio.paused &&
      !failed &&
      !bedDead
    ) {
      const p = bedAudio.play();
      if (p) p.catch(() => {});
      if (ctx && ctx.state === 'suspended') ctx.resume();
    }
  };
  window.addEventListener('pointerdown', firstGesture);
  window.addEventListener('keydown', firstGesture);
  initHeroMusic._firstGesture = firstGesture;

  /* The sounds engine's unlock broadcast (fires at the
     press, when its context had to resume) comes through
     the same gesture door — it starts the bed, never the
     switch. */
  window.addEventListener('hero-sounds-ready', startHeroMusic);

  /* Phase B door: the circle-build signal from the
     build itself. */
  window.addEventListener('hero-circle-build-start', onCircleBuildStart);

  /* Revival doors (v95): a back/forward-cache restore
     (the browser Back button after reading a case study)
     thaws this exact document — React never remounts, the
     gate never replays, and the AudioContext stays
     suspended where the freeze left it, so without these
     listeners the song reads as dead even though every
     element claims to be playing. The same revival covers
     returning to a tab the browser put to sleep. */
  window.addEventListener('pageshow', onPageShow);
  document.addEventListener('visibilitychange', onVisibilityReturn);
  startSessionSaver();

  /* The one press-side route to the vocal that remains:
     when no build will play at all (?build=off), there
     is no circle moment to wait for, so the gate release
     (loader done + start pressed) is the finish moment
     and the vocal starts there, as it did before. */
  whenReadyToBuild().then(() => {
    if (!shouldPlayHeroBuild()) switchToVocal();
  });
}

/* The case study pages' door (v95). Those pages have no
   gate, no build and no BeatCircle — only the song,
   continued. The vocal phase starts from the position
   the hero handed over, advanced by the wall-clock gap
   so the track feels uninterrupted rather than rewound.
   A fresh document holds no user activation, so the
   browser may refuse the first play() until the reader
   clicks or presses a key anywhere — the gesture retry
   is armed for exactly that, and the speaker toggle on
   the page can revive it too. The mute the visitor chose
   on the hero is honoured from the same handoff. */
export function initStandaloneMusic() {
  if (musicDisabled() || standaloneBound || listenersBound) return;
  standaloneBound = true;
  syncProbe();

  const saved = readMusicSession();
  if (saved && saved.muted) muted = true;
  if (isHeroSoundsMuted()) muted = true;

  try {
    buildGraph();
  } catch {
    failed = true;
    return;
  }
  phase = 'vocal';
  vocalGain.gain.value = 1;

  let startAt = 0;
  if (saved && saved.phase === 'vocal' && saved.t) {
    startAt =
      saved.t +
      (saved.playing ? (Date.now() - (saved.ts || Date.now())) / 1000 : 0);
  }
  const seek = () => {
    if (!vocalAudio.duration || !startAt) return;
    try {
      vocalAudio.currentTime = startAt % vocalAudio.duration;
    } catch {
      /* metadata race — starting at 0 is an acceptable miss */
    }
  };
  if (vocalAudio.readyState >= 1) seek();
  else vocalAudio.addEventListener('loadedmetadata', seek, { once: true });

  if (!muted) {
    const p = vocalAudio.play();
    if (p) p.catch(() => bindGestureRetry());
    fadeBusIn();
  } else {
    /* Parked muted: the bus stays at 0 and the toggle's
       unmute press starts the element via ensurePlaying. */
    busFadedIn = true;
  }
  window.addEventListener('pageshow', onPageShow);
  startSessionSaver();
  syncProbe();
}

export function destroyHeroMusic() {
  window.removeEventListener('hero-sounds-ready', startHeroMusic);
  window.removeEventListener('hero-duck-music', onDuckEvent);
  window.removeEventListener('hero-circle-build-start', onCircleBuildStart);
  window.removeEventListener('pageshow', onPageShow);
  document.removeEventListener('visibilitychange', onVisibilityReturn);
  window.removeEventListener('pagehide', saveMusicSession);
  if (sessionTimer) window.clearInterval(sessionTimer);
  sessionTimer = 0;
  saveMusicSession();
  standaloneBound = false;
  if (initHeroMusic._firstGesture) {
    window.removeEventListener('pointerdown', initHeroMusic._firstGesture);
    window.removeEventListener('keydown', initHeroMusic._firstGesture);
    initHeroMusic._firstGesture = null;
  }
  listenersBound = false;
  if (switchTimer) window.clearTimeout(switchTimer);
  switchTimer = 0;
  if (telegraphTimer) window.clearTimeout(telegraphTimer);
  telegraphTimer = 0;
  lastSwitch = null;
  stopBeatLoop();
  [bedAudio, vocalAudio].forEach(el => {
    if (!el) return;
    el.pause();
    el.removeAttribute('src');
  });
  bedAudio = null;
  vocalAudio = null;
  if (ctx) {
    ctx.close().catch(() => {});
    ctx = null;
  }
  analyser = null;
  busGain = null;
  duckGain = null;
  bedGain = null;
  vocalGain = null;
  phase = 'idle';
  bedDead = false;
  busFadedIn = false;
  musicState.bass = 0;
  musicState.lastBeatAt = 0;
  musicState.intervalMs = 0;
}
