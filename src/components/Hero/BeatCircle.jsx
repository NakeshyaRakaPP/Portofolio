import { useEffect, useRef } from 'react';

/* BeatCircle — a solid light disc seated exactly behind the portrait's
   head, ringed by a two-layer fluid fringe that surges on every beat
   (150 BPM) and settles between hits, like the solid cousin of a music
   visualizer ring, plus a sparse particle spectrum orbiting just
   outside the fringe. The whole assembly also breathes slowly (see
   the beat-napas keyframes in hero.css). All geometry is percentage-
   based on the profile zone, so the disc stays glued to the head at
   any viewport: the head centre of the portrait asset sits at
   44.38% / 23.79% of the zone box. */

const BEAT_MS = 400; // 150 BPM
const TAU = Math.PI * 2;
const PARTICLE_COUNT = 56;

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
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const particleRefs = useRef([]);

  useEffect(() => {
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
      });
    };

    const draw = (t, env) => {
      backRef.current?.setAttribute('d', ringPath(352, t, env * 0.85, 2.1));
      frontRef.current?.setAttribute('d', ringPath(330, t, env, 0));
      drawParticles(t, env);
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(900, 0.55);
      return undefined;
    }

    /* Finale surge: when the build's montage reaches the
       portrait's second rise, it shouts on a window event and
       the ring fringe + particle spectrum flare for a beat. */
    let surgeUntil = 0;
    const onSurge = () => {
      surgeUntil = performance.now() + 650;
    };
    window.addEventListener('hero-beat-surge', onSurge);

    let raf = 0;
    const frame = now => {
      const phase = (now % BEAT_MS) / BEAT_MS;
      let env = 0.38 + Math.exp(-phase * 5.2) * 0.95;
      if (now < surgeUntil) env *= 1.85;
      draw(now, env);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('hero-beat-surge', onSurge);
    };
  }, []);

  return (
    <div
      className={`beat-circle${active ? ' is-active' : ''}`}
      data-build
      data-parallax="0.055"
      data-parallax-scroll="0.24"
      aria-hidden="true"
    >
      <div className="beat-halo" />
      <svg className="beat-fluid" viewBox="0 0 1000 1000" focusable="false">
        <defs>
          <radialGradient id="beat-fluid-gradient" cx="50%" cy="50%" r="50%">
            <stop offset="62%" stopColor="#fff3da" />
            <stop offset="85%" stopColor="#ffe3ae" />
            <stop offset="100%" stopColor="#ffd489" />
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
