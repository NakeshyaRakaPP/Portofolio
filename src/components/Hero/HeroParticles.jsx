import { useEffect, useRef } from 'react';

/*
 * HeroParticles — the ambient particle field behind the hero,
 * built on the recipe that makes this effect cheap (popularised
 * by nativewind.dev's hero):
 *
 * - Few particles (~200 max), but the canvas is never cleared.
 *   Each frame it is faded a little toward transparent instead,
 *   so every particle leaves a decaying trail and 200 dots read
 *   as a couple of thousand.
 * - Particles follow a cheap analytic flow field (angle from
 *   layered sine/cosine of position + time). No noise library,
 *   no per-particle physics, no shadowBlur.
 * - The pointer stirs the field: particles near it pick up a
 *   tangential push, which bends their trails into spiral wakes.
 * - The canvas renders at 1x CSS resolution (no devicePixelRatio
 *   upscale), is masked radially so it dissolves at the edges,
 *   and never receives pointer events.
 *
 * It also knows when to stop: the loop pauses while the tab is
 * hidden or the hero is off-screen, and visitors who prefer
 * reduced motion get no canvas at all.
 */

const MAX_PARTICLES = 185;
const TRAIL_FADE = 0.06;
const FLOW_SCALE = 0.0016;
const SWIRL_RADIUS = 185;
const MAX_SPEED = 3.4;

export default function HeroParticles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.closest('#hero-section');
    if (!canvas || !hero) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let raf = 0;
    let looping = false;
    let heroVisible = true;
    let particles = [];
    let resizeTimer = 0;

    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    let lastPointer = null;

    const countForArea = () =>
      Math.round(Math.min(MAX_PARTICLES, Math.max(55, (width * height) / 7000)));

    const spawn = p => {
      p.x = Math.random() * width;
      p.y = Math.random() * height;
      p.vx = 0;
      p.vy = 0;
      p.size = 0.7 + Math.random() * 1.5;
      p.life = 0;
      p.maxLife = 260 + Math.random() * 280;
      p.amber = Math.random() < 0.62;
      p.alpha = 0.16 + Math.random() * 0.3;
      return p;
    };

    const resize = () => {
      const rect = hero.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = width;
      canvas.height = height;
      const target = countForArea();
      if (particles.length !== target) {
        particles = Array.from({ length: target }, () => spawn({}));
      }
    };

    /* The pattern: a slow CLOCKWISE vortex centred on the
       portrait (0.69 / 0.60 is the measured centre of the
       photo frame). In canvas coordinates a clockwise tangent
       is the radial angle + 90 degrees, and tilting it a
       further +0.42 rad leans the motion inward, so trails
       wind into spiral arms that keep feeding the portrait;
       reaching the core respawns the particle. The layered
       sine/cosine survives only as a small perturbation
       (+-0.35 rad) so the arms feel organic, not mechanical. */
    const VORTEX_X = 0.69;
    const VORTEX_Y = 0.6;
    const angleAt = (x, y, t) => {
      const cx = width * VORTEX_X;
      const cy = height * VORTEX_Y;
      const vortex =
        Math.atan2(y - cy, x - cx) + Math.PI / 2 + 0.42;
      const wiggle =
        (Math.cos(x * FLOW_SCALE + t * 0.00021) +
          Math.sin(y * FLOW_SCALE * 1.18 - t * 0.00016)) *
        0.175;
      return vortex + wiggle;
    };

    const step = t => {
      if (!looping) return;

      /* Fade the previous frame toward transparent — this is
         what leaves the trails. (The opaque-canvas version of
         this trick paints translucent black; over this hero's
         layered background, destination-out is the equivalent
         that keeps the canvas itself transparent.) */
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0, 0, 0, ${TRAIL_FADE})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';

      /* The pointer's own momentum fades when it stops moving,
         so a resting cursor holds a calm orbit instead of a storm. */
      pointer.vx *= 0.88;
      pointer.vy *= 0.88;

      for (const p of particles) {
        const angle = angleAt(p.x, p.y, t);
        p.vx += Math.cos(angle) * 0.045;
        p.vy += Math.sin(angle) * 0.045;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < SWIRL_RADIUS * SWIRL_RADIUS && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const raw = 1 - dist / SWIRL_RADIUS;
            const falloff = raw * raw * (3 - 2 * raw);
            /* Orbital velocity around the pointer: tangential,
               faster in close, tilted inward so trails spiral
               in — and carrying a share of the pointer's own
               velocity, which is what bends the orbit into a
               wake behind a moving cursor. */
            const orbit = 2.7 * (0.35 + 0.65 * raw);
            const targetVx =
              (-dy / dist) * orbit -
              (dx / dist) * orbit * 0.18 +
              pointer.vx * 0.32;
            const targetVy =
              (dx / dist) * orbit -
              (dy / dist) * orbit * 0.18 +
              pointer.vy * 0.32;
            const blend = 0.3 * falloff;
            p.vx += (targetVx - p.vx) * blend;
            p.vy += (targetVy - p.vy) * blend;
          }
        }

        p.vx *= 0.92;
        p.vy *= 0.92;
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > MAX_SPEED) {
          p.vx = (p.vx / speed) * MAX_SPEED;
          p.vy = (p.vy / speed) * MAX_SPEED;
        }

        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.amber
          ? `rgba(255, 184, 0, ${p.alpha})`
          : `rgba(226, 232, 255, ${p.alpha * 0.8})`;
        ctx.fill();

        const coreDx = p.x - width * VORTEX_X;
        const coreDy = p.y - height * VORTEX_Y;
        if (
          p.life > p.maxLife ||
          coreDx * coreDx + coreDy * coreDy < 46 * 46 ||
          p.x < -24 ||
          p.x > width + 24 ||
          p.y < -24 ||
          p.y > height + 24
        ) {
          spawn(p);
        }
      }

      raf = requestAnimationFrame(step);
    };

    const start = () => {
      if (looping || !heroVisible || document.hidden) return;
      looping = true;
      raf = requestAnimationFrame(step);
    };

    const stop = () => {
      looping = false;
      cancelAnimationFrame(raf);
    };

    const handlePointerMove = event => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (lastPointer) {
        pointer.vx = pointer.vx * 0.55 + (x - lastPointer.x) * 0.45;
        pointer.vy = pointer.vy * 0.55 + (y - lastPointer.y) * 0.45;
      }
      lastPointer = { x, y };
      pointer.x = x;
      pointer.y = y;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
      lastPointer = null;
    };

    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    };

    const handleVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const observer = new IntersectionObserver(
      entries => {
        heroVisible = entries[0]?.isIntersecting ?? true;
        if (heroVisible) start();
        else stop();
      },
      { threshold: 0.02 }
    );
    observer.observe(hero);

    hero.addEventListener('pointermove', handlePointerMove, { passive: true });
    hero.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);

    resize();
    const fadeTimer = window.setTimeout(() => canvas.classList.add('is-on'), 200);
    start();

    return () => {
      stop();
      observer.disconnect();
      window.clearTimeout(resizeTimer);
      window.clearTimeout(fadeTimer);
      hero.removeEventListener('pointermove', handlePointerMove);
      hero.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-particles" aria-hidden="true" />;
}
