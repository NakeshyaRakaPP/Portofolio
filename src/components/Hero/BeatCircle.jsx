import { useEffect, useRef, useState } from 'react';
import {
  getBeatClock,
  getHeroMusicBass,
  isHeroMusicPlaying
} from './heroMusic';

/* BeatCircle — a solid light disc seated exactly behind the portrait's
   head, ringed by a two-layer fluid fringe that pulses on the beat
   and settles between hits, like the solid cousin of a music
   visualizer ring, plus a sparse particle spectrum orbiting just
   outside the fringe. The whole assembly also breathes slowly (see
   the beat-napas keyframes in hero.css). All geometry is percentage-
   based on the profile zone, so the disc stays glued to the head at
   any viewport: the head centre of the portrait asset sits at
   44.38% / 23.79% of the zone box.
   Pulse timing: while the track plays, the pulse is locked to the
   music engine's measured beat clock — each pulse is scheduled on a
   PREDICTED onset (last detected beat + a whole number of measured
   intervals), so its peak lands on the kick instead of trailing the
   detection the way a purely reactive flare would. When there is no
   fresh beat grid (no music, a muted or stalled stream), the fringe
   falls back to the fixed 150 BPM breathing clock it has always had. */

const BEAT_MS = 400; // 150 BPM
const TAU = Math.PI * 2;
const PARTICLE_COUNT = 56;

/* Two palettes: the resting cream the circle has always worn,
   and the deeper amber "gold mode" it shifts into when the
   finale's S-Rank moment lands (the portrait's resume). The
   draw loop cross-fades between them per frame. */
const PALETTE_NEUTRAL = {
  back: '#ffc978',
  stops: ['#fff3da', '#ffe3ae', '#ffd489'],
  particle: '#ffe9c4'
};
const PALETTE_GOLD = {
  back: '#ffab2e',
  stops: ['#ffe9b8', '#ffcf6e', '#ffa02e'],
  particle: '#ffd166'
};

const hexRgb = h => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16)
];

function lerpColor(a, b, k) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * k)).join(',')})`;
}

// Deterministic pseudo-random per particle, so every load draws the
// same constellation.
const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const rand = n => {
    const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    angle: (i / PARTICLE_COUNT) * TAU + rand(1) * 0.35,
    baseRadius: 362 + rand(2) * 62,
    size: 1.6 + rand(3) * 2.1,
    seed: rand(4) * TAU
  };
});

function ringPath(radius, t, env, seed) {
  let d = '';
  for (let i = 0; i <= 120; i += 1) {
    const th = (i / 120) * TAU;
    const w =
      Math.sin(3 * th + t * 0.0011 + seed) * 0.45 +
      Math.sin(5 * th - t * 0.0017 + seed * 2) * 0.32 +
      Math.sin(9 * th + t * 0.0026 + seed * 3) * 0.23;
    const r = radius * (1 + w * 0.085 * env);
    const x = 500 + Math.cos(th) * r;
    const y = 500 + Math.sin(th) * r;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d}Z`;
}

export default function BeatCircle({ active = true }) {
  /* Gold mode is React state, not an imperative class: the
     `active` prop flips when the build hands over, and that
     re-render would wipe any class the draw loop added by
     hand. */
  const [gold, setGold] = useState(false);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const stopRefs = useRef([]);
  const particleRefs = useRef([]);

  useEffect(() => {
    let particleFill = PALETTE_NEUTRAL.particle;

    const drawParticles = (t, env) => {
      PARTICLES.forEach((pt, i) => {
        const el = particleRefs.current[i];
        if (!el) return;
        // Spectrum-style amplitude: each particle owns a frequency
        // slot, so neighbours crest at different moments.
        const amp =
          0.5 +
          0.5 *
            Math.sin(i * 1.93 + pt.seed + t * 0.0021) *
            Math.sin(i * 0.71 - t * 0.0013);
        const r = pt.baseRadius + amp * 40 * env;
        el.setAttribute('cx', (500 + Math.cos(pt.angle) * r).toFixed(1));
        el.setAttribute('cy', (500 + Math.sin(pt.angle) * r).toFixed(1));
        el.setAttribute('fill-opacity', (0.16 + amp * 0.5 * env).toFixed(2));
        el.setAttribute('fill', particleFill);
      });
    };

    const draw = (t, env, goldK, kick = 0) => {
      /* The beat kick scales both ring radii together (peak
         ×1.10 at the onset, gone in ~250 ms), so the whole
         fluid ring visibly swells on the beat while the env
         keeps driving its fluid wobble as before. */
      const rs = 1 + 0.1 * kick;
      backRef.current?.setAttribute(
        'd',
        ringPath(352 * rs, t, env * 0.85, 2.1)
      );
      frontRef.current?.setAttribute('d', ringPath(330 * rs, t, env, 0));
      backRef.current?.setAttribute(
        'fill',
        lerpColor(PALETTE_NEUTRAL.back, PALETTE_GOLD.back, goldK)
      );
      stopRefs.current.forEach((stop, i) => {
        stop?.setAttribute(
          'stop-color',
          lerpColor(PALETTE_NEUTRAL.stops[i], PALETTE_GOLD.stops[i], goldK)
        );
      });
      particleFill = lerpColor(
        PALETTE_NEUTRAL.particle,
        PALETTE_GOLD.particle,
        goldK
      );
      drawParticles(t, env);
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(900, 0.55, 0);
      return undefined;
    }

    /* Finale surge: when the build's montage reaches the
       portrait's second rise, it shouts on a window event and
       the ring fringe + particle spectrum flare for a beat. */
    let surgeUntil = 0;
    let surgeScale = 1.85;
    const onSurge = event => {
      const detail = event?.detail || {};
      surgeScale =
        typeof detail.scale === 'number' ? detail.scale : 1.85;
      surgeUntil =
        performance.now() +
        (typeof detail.ms === 'number' ? detail.ms : 650);
    };
    window.addEventListener('hero-beat-surge', onSurge);

    /* Gold mode: the build calls it at the portrait's resume —
       the finale's rarity-confirmation moment. The is-gold
       class gives the DOM layers (halo, disc) their deeper
       amber treatment in CSS; the SVG palette cross-fades
       in the draw loop. */
    let goldOn = false;
    let goldK = 0;
    const onGold = () => {
      goldOn = true;
      setGold(true);
    };
    window.addEventListener('hero-beat-gold', onGold);

    let raf = 0;
    let musicEnv = 0;
    /* Beat-locked pulse state: the page-time of the latest
       predicted onset the pulse has fired on. Pulses are
       scheduled from the music engine's beat clock — the
       same measured grid the build's finale quantization
       reads — so the peak is placed on the predicted onset
       itself, ahead of any detection latency. */
    let pulseStart = -Infinity;
    const frame = now => {
      if (goldOn && goldK < 1) goldK = Math.min(1, goldK + 0.03);

      let env;
      let pulseEnv = 0;
      const clock = getBeatClock();
      if (clock) {
        /* The track is live and its grid is fresh: fire one
           pulse per predicted onset. The latest onset at or
           before this frame re-arms the envelope; between
           onsets it decays exponentially (~250 ms tail). */
        const { lastBeatAt, intervalMs } = clock;
        const steps = Math.max(0, Math.floor((now - lastBeatAt) / intervalMs));
        const onset = lastBeatAt + steps * intervalMs;
        if (onset > pulseStart) pulseStart = onset;
        const since = now - pulseStart;
        pulseEnv = since < 450 ? Math.exp(-since / 92) : 0;
        /* A gentle bass swell stays on as the base so the
           fringe never goes dead between kicks; the pulse
           rides on top of it. */
        const target = Math.min(1, getHeroMusicBass() * 1.3);
        musicEnv += (target - musicEnv) * 0.3;
        env = 0.34 + musicEnv * 0.45;
      } else if (isHeroMusicPlaying()) {
        /* The track is live: the fringe breathes with the
           measured bass instead of the fixed 150 BPM clock.
           Smoothed so the ring swells and settles like a
           visualizer, not a strobe. */
        const target = Math.min(1, getHeroMusicBass() * 1.3);
        musicEnv += (target - musicEnv) * 0.3;
        env = 0.3 + musicEnv * 0.9;
      } else {
        const phase = (now % BEAT_MS) / BEAT_MS;
        env = 0.38 + Math.exp(-phase * 5.2) * 0.95;
      }
      /* One envelope, two impact sources, never stacked:
         the finale/telegraph surge and the per-beat pulse
         take the MAX, so a beat landing inside a surge
         window adds nothing on top of it. */
      const beatMul = 1 + 0.45 * pulseEnv;
      env *= now < surgeUntil ? Math.max(surgeScale, beatMul) : beatMul;
      draw(now, env, goldK, pulseEnv);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('hero-beat-surge', onSurge);
      window.removeEventListener('hero-beat-gold', onGold);
    };
  }, []);

  return (
    <div
      className={`beat-circle${active ? ' is-active' : ''}${gold ? ' is-gold' : ''}`}
      data-build
      data-parallax="0.055"
      data-parallax-scroll="0.24"
      aria-hidden="true"
    >
      <div className="beat-halo" />
      <svg className="beat-fluid" viewBox="0 0 1000 1000" focusable="false">
        <defs>
          <radialGradient id="beat-fluid-gradient" cx="50%" cy="50%" r="50%">
            <stop
              offset="62%"
              stopColor="#fff3da"
              ref={el => {
                stopRefs.current[0] = el;
              }}
            />
            <stop
              offset="85%"
              stopColor="#ffe3ae"
              ref={el => {
                stopRefs.current[1] = el;
              }}
            />
            <stop
              offset="100%"
              stopColor="#ffd489"
              ref={el => {
                stopRefs.current[2] = el;
              }}
            />
          </radialGradient>
        </defs>
        <path ref={backRef} fill="#ffc978" fillOpacity=".5" d="" />
        <path ref={frontRef} fill="url(#beat-fluid-gradient)" fillOpacity=".95" d="" />
        <g className="beat-particles">
          {PARTICLES.map((pt, i) => (
            <circle
              key={i}
              ref={el => {
                particleRefs.current[i] = el;
              }}
              r={pt.size}
              fill="#ffe9c4"
              fillOpacity=".3"
              cx="500"
              cy="140"
            />
          ))}
        </g>
      </svg>
      <div className="beat-disc" />
    </div>
  );
}
