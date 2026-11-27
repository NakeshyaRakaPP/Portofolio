import { useEffect, useRef, useState } from 'react';
import { assets } from '../../data/assets';
import TextRoll from '../common/TextRoll';
import Magnetic from '../common/Magnetic';
import HeroBuild from './HeroBuild';
import { smoothScrollTo } from '../../hooks/useSmoothScroll';
import BeatCircle from './BeatCircle';
import CardOrbit from './CardOrbit';
import {
  initHeroMusic,
  destroyHeroMusic
} from './heroMusic';
import { shouldPlayHeroBuild, signalHeadlineLanded } from './heroBuildShared';
import { soundStart, soundChime } from './heroSounds';
import { useLanguage } from '../../i18n/LanguageContext';

function useRoles() {
  const { t } = useLanguage();
  return t('heroRoles');
}

function SlideToWork() {
  const { t, lang } = useLanguage();
  const trackRef = useRef(null);
  const canvasRef = useRef(null);
  const knobRef = useRef(null);
  const fillRef = useRef(null);
  const imgRef = useRef(null);
  const completeRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    const canvas = canvasRef.current;
    const knob = knobRef.current;
    const fill = fillRef.current;
    const img = imgRef.current;
    if (!track || !canvas || !knob || !fill || !img) return undefined;
    const ctx = canvas.getContext('2d');

    const WORD_A = t('heroCtaA');
    const WORD_B = t('heroCtaB');
    const PAD = 6;

    let progress = 0;
    let done = false;
    let dragging = false;
    let interacted = false;
    let anim = null;
    let visible = true;
    let dotsA = [];
    let dotsB = [];
    const timers = new Set();
    const later = (fn, ms) => {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
      return id;
    };
    const clearTimers = () => { timers.forEach(id => clearTimeout(id)); timers.clear(); };

    const dims = () => {
      const W = track.clientWidth;
      const H = track.clientHeight;
      const KNOB = H - 12;
      return { W, H, KNOB, R: KNOB / 2, S: H / 96, travel: Math.max(W - KNOB - PAD * 2, 1) };
    };

    /* ----- dot-matrix text (coverage sampling, Poppins 800) ----- */
    const buildSet = (word, anchorX, centerY) => {
      const { W, H, KNOB, S } = dims();
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const o = off.getContext('2d');
      let size = 64;
      o.textAlign = 'center';
      o.textBaseline = 'middle';
      const setFont = v => { o.font = '800 ' + v + 'px Poppins, "Arial Black", sans-serif'; };
      setFont(size);
      const maxW = W - KNOB - 90 * S;
      while (o.measureText(word).width > maxW && size > 12) { size -= 2; setFont(size); }
      try { o.letterSpacing = (6 * S).toFixed(1) + 'px'; } catch (e) { /* older engines */ }
      o.fillStyle = '#fff';
      const yBase = H / 2 + 2 * S;
      o.fillText(word, anchorX, yBase);
      /* measured ink-box centring on both axes, half-px precision */
      let imgData = o.getImageData(0, 0, W, H);
      let minR = H, maxR = -1, minC = W, maxC = -1;
      const px = imgData.data;
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          if (px[((y * W) + x) * 4 + 3] > 110) {
            if (y < minR) minR = y;
            if (y > maxR) maxR = y;
            if (x < minC) minC = x;
            if (x > maxC) maxC = x;
          }
        }
      }
      if (maxR >= 0) {
        const dx = Math.round((anchorX - (minC + maxC) / 2) * 2) / 2;
        const dy = Math.round((centerY - (minR + maxR) / 2) * 2) / 2;
        if (dx !== 0 || dy !== 0) {
          o.clearRect(0, 0, W, H);
          o.fillText(word, anchorX + dx, yBase + dy);
          imgData = o.getImageData(0, 0, W, H);
        }
      }
      const data = imgData.data;
      const pitch = 7 * S;
      const MIN_COV = 0.30;
      const out = [];
      for (let cy = 0; cy < H; cy += pitch) {
        for (let cx = 0; cx < W; cx += pitch) {
          let sum = 0;
          let cnt = 0;
          const yEnd = Math.min(cy + pitch, H);
          const xEnd = Math.min(cx + pitch, W);
          for (let y = Math.floor(cy); y < yEnd; y += 1) {
            for (let x = Math.floor(cx); x < xEnd; x += 1) {
              sum += data[((y * W) + x) * 4 + 3];
              cnt += 1;
            }
          }
          if (cnt && (sum / cnt) / 255 > MIN_COV) out.push({ x: cx + pitch / 2, y: cy + pitch / 2 });
        }
      }
      return out;
    };

    const buildDots = () => {
      const { W, H, KNOB, S } = dims();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dotsA = buildSet(WORD_A, (W + KNOB) / 2 - 6 * S, H / 2);
      dotsB = buildSet(WORD_B, (W - KNOB - PAD) / 2 + 5 * S, H / 2 - 4 * S);
    };

    /* ----- idle light sweep ----- */
    const SWEEP_MS = 2500;
    const SWEEP_GAP = 1400;
    const sweepX = now => {
      const cycle = SWEEP_MS + SWEEP_GAP;
      const t = now % cycle;
      if (t > SWEEP_MS) return null;
      const { W } = dims();
      return -80 + (W + 160) * (t / SWEEP_MS);
    };

    const render = now => {
      const { W, H, R, S, travel } = dims();
      const knobCX = PAD + R + progress * travel;
      const sx = (!done && !dragging) ? sweepX(now || 0) : null;
      ctx.clearRect(0, 0, W, H);
      const drawDot = (d, r, style) => {
        ctx.beginPath();
        ctx.fillStyle = style;
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctx.fill();
      };
      for (const d of dotsB) {
        if (done || d.x <= knobCX) drawDot(d, 2.3 * S, 'rgba(20,16,10,0.88)');
      }
      if (!done) {
        for (const d of dotsA) {
          if (d.x <= knobCX) continue;
          let r = 1.6 * S;
          let style;
          if (sx !== null) {
            const dist = Math.abs(d.x - sx);
            const glow = Math.max(0, 1 - dist / (90 * S));
            const alpha = 0.13 + 0.75 * glow * glow;
            r = (1.6 + 0.8 * glow) * S;
            style = 'rgba(255,' + Math.round(184 + 40 * glow) + ',' + Math.round(30 * glow) + ',' + alpha.toFixed(3) + ')';
          } else {
            style = 'rgba(245,247,251,0.13)';
          }
          drawDot(d, r, style);
        }
      }
      knob.style.transform = 'translateX(' + (progress * travel).toFixed(1) + 'px)';
      const rollDeg = (progress * travel / R) * (180 / Math.PI);
      img.style.transform = 'rotate(' + rollDeg.toFixed(1) + 'deg)';
      if (done) {
        fill.style.clipPath = 'inset(0px 0px 0px 0px round ' + (45 * S) + 'px)';
        fill.style.opacity = '1';
      } else {
        const right = Math.max(0, W - (knobCX + 45 * S));
        fill.style.clipPath = 'inset(' + (3 * S) + 'px ' + right.toFixed(1) + 'px ' + (3 * S) + 'px 0px round ' + (45 * S) + 'px)';
        fill.style.opacity = Math.min(1, (progress * travel) / (8 * S)).toFixed(3);
      }
      track.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
    };

    let raf = 0;
    const loop = now => {
      if (visible && !document.hidden) render(now);
      raf = requestAnimationFrame(loop);
    };

    const setProgress = p => { progress = Math.min(1, Math.max(0, p)); };
    const easeOut = k => 1 - Math.pow(1 - k, 3);
    const easeSpring = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
    const animateTo = (target, ms, ease, then) => {
      if (anim) cancelAnimationFrame(anim);
      const from = progress;
      const t0 = performance.now();
      const step = now2 => {
        const k = Math.min(1, (now2 - t0) / ms);
        setProgress(from + (target - from) * ease(k));
        if (k < 1) anim = requestAnimationFrame(step);
        else { anim = null; if (then) then(); }
      };
      anim = requestAnimationFrame(step);
    };

    const reset = () => {
      clearTimers();
      done = false;
      track.classList.remove('is-done');
      animateTo(0, 420, easeSpring);
    };

    const complete = () => {
      if (done) return;
      track.classList.add('is-pressed');
      later(() => { if (!dragging) track.classList.remove('is-pressed'); }, 480);
      animateTo(1, 200, easeOut, () => {
        done = true;
        soundChime();
        track.classList.add('is-done');
        later(() => {
          smoothScrollTo(document.getElementById('works'), { duration: 1.0 });
          later(reset, 1600);
        }, 750);
      });
    };
    completeRef.current = complete;

    /* ----- drag ----- */
    let startX = 0;
    let startP = 0;
    const onDown = e => {
      if (e.button !== undefined && e.button !== 0) return;
      interacted = true;
      track.classList.add('is-pressed');
      if (done) { reset(); return; }
      soundStart();
      dragging = true;
      startX = e.clientX;
      startP = progress;
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      track.setPointerCapture?.(e.pointerId);
    };
    const onMove = e => {
      if (!dragging) return;
      setProgress(startP + (e.clientX - startX) / dims().travel);
    };
    const endDrag = () => {
      track.classList.remove('is-pressed');
      if (!dragging) return;
      dragging = false;
      if (progress >= 0.88) complete();
      else animateTo(0, 460, easeSpring);
    };
    const onUp = () => { endDrag(); track.classList.remove('is-pressed'); };
    track.addEventListener('pointerdown', onDown);
    track.addEventListener('pointermove', onMove);
    track.addEventListener('pointerup', onUp);
    track.addEventListener('pointercancel', endDrag);

    /* ----- idle hint: the knob nudges right and springs back ----- */
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hintCycle = () => {
      if (interacted || done || dragging || reducedMotion) return;
      if (document.hidden) { later(hintCycle, 2000); return; }
      track.classList.add('is-pressed');
      animateTo(0.11, 420, easeOut, () => {
        if (interacted) return;
        later(() => {
          if (interacted) return;
          track.classList.remove('is-pressed');
          animateTo(0, 560, easeSpring, () => { if (!interacted) later(hintCycle, 3400); });
        }, 130);
      });
    };
    later(hintCycle, 1500);

    const io = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? true;
    }, { threshold: 0.05 });
    io.observe(track);

    const ro = new ResizeObserver(() => buildDots());
    ro.observe(track);
    if (document.fonts?.ready) document.fonts.ready.then(() => buildDots());

    buildDots();
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      if (anim) cancelAnimationFrame(anim);
      clearTimers();
      io.disconnect();
      ro.disconnect();
      track.removeEventListener('pointerdown', onDown);
      track.removeEventListener('pointermove', onMove);
      track.removeEventListener('pointerup', onUp);
      track.removeEventListener('pointercancel', endDrag);
    };
  }, [lang]);

  const handleKeyDown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      completeRef.current?.();
    }
  };

  return (
    <div
      ref={trackRef}
      className="hero-slide-cta hero-slide-cta--dots"
      onKeyDown={handleKeyDown}
      role="slider"
      tabIndex={0}
      aria-label="Slide to see my work"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <div className="hsd-fill" ref={fillRef} aria-hidden="true" />
      <canvas className="hsd-dots" ref={canvasRef} aria-hidden="true" />
      <div className="hsd-knob" ref={knobRef} aria-hidden="true">
        <svg className="hsd-ring" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" />
        </svg>
        <img ref={imgRef} src={assets.brandMark} alt="" draggable="false" />
      </div>
    </div>
  );
}

/* Perspective warp for the headline words. Solves a 4-point
   homography from a source quad to a target quad and returns
   it as a CSS matrix3d string. Both quads are expressed in
   the element's centre-origin frame, matching how CSS
   applies `transform` alongside the element's own
   translate/rotate properties. */
function homographyMatrix(src, dst) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = src[i];
    const [X, Y] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]);
    b.push(X);
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]);
    b.push(Y);
  }
  for (let c = 0; c < 8; c += 1) {
    let piv = c;
    for (let r = c + 1; r < 8; r += 1) {
      if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    }
    [A[c], A[piv]] = [A[piv], A[c]];
    [b[c], b[piv]] = [b[piv], b[c]];
    for (let r = 0; r < 8; r += 1) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 8; k += 1) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const [a, bb, c2, d, e, f2, g, hh] = b.map((v, i) => v / A[i][i]);
  return `matrix3d(${a},${d},0,${g}, ${bb},${e},0,${hh}, 0,0,1,0, ${c2},${f2},0,1)`;
}

export default function Hero() {
  const { t } = useLanguage();
  const ROLES = useRoles();
  const headerRef = useRef(null);
  const badgeRef = useRef(null);
  const [building, setBuilding] = useState(() => shouldPlayHeroBuild());
  const wasBuildingRef = useRef(building);

  /* Hero music: arms the engine (it starts on the
     'hero-sounds-ready' unlock signal) and tears it down
     when the home page unmounts. */
  useEffect(() => {
    initHeroMusic();
    return () => destroyHeroMusic();
  }, []);

  /* When the build never plays (?build=off, reduced
     motion), HeroBuild never mounts and the headline is
     simply standing in its seats from the first frame —
     that IS its landed moment for the brand reveal
     coordination (v64). When the build does play,
     HeroBuild signals the real landing itself. */
  const buildPlaysRef = useRef(building);
  useEffect(() => {
    if (!buildPlaysRef.current) signalHeadlineLanded();
  }, []);

  /* Warp both headline words in perspective, anchored to
     the MEASURED GLYPH BOX (the letters' own ink box, read
     via a Range over the first TextRoll layer) rather than
     the element box: under a homography only the anchored
     line stays truly level, so the glyph box's bottom edge
     is the anchor — the letters' feet themselves land on
     one flat baseline. The tall end is pulled high (SYSTEM:
     top-left, THINKER: top-right) at 2.05x the glyph height;
     the short end rises 1.0x — a taper ratio near 2:1.
     SYSTEM's corners stretch 12% past its glyph box; that
     stretched width is the shared target — THINKER (7
     letters to SYSTEM's 6) is squeezed inward to the exact
     same width, so the pair reads as two equal blocks.
     Desktop poster only; recomputed on resize and once
     fonts land. */
  useEffect(() => {
    const TALL = 2.05;
    const SHORT = 1.0;
    const STRETCH = 1.12;
    const targets = [
      { el: headerRef.current?.querySelector('.hero-title-solid'), word: 'SYSTEM', tallLeft: true },
      { el: headerRef.current?.querySelector('.hero-title-outline'), word: 'THINKER', tallLeft: false }
    ].filter(t => t.el);
    if (!targets.length) return undefined;
    /* Track each word's hover-roll settle time for the
       apply() guard: while the mouse is on the word its
       settle time is pinned far in the future; when the
       mouse leaves, the 0.9s guard window starts. */
    targets.forEach(t => {
      t.hoverSettledAt = 0;
      t.onHoverIn = () => { t.hoverSettledAt = Number.MAX_SAFE_INTEGER; };
      t.onHoverOut = () => { t.hoverSettledAt = Date.now(); };
      t.el.addEventListener('mouseenter', t.onHoverIn);
      t.el.addEventListener('mouseleave', t.onHoverOut);
    });

    const measureGlyphBox = el => {
      /* Always the base layer — applyOne() refuses to run
         while the word is hovered, so its letters are at
         rest here. Never touch the letters' own transforms
         while measuring either: forcing them (even inside
         one synchronous pass) restarts their roll transition
         and makes the alt layer flicker in and out for as
         long as the poll runs (the v20/v21 kedip bug). */
      const layer = el.querySelector('.text-roll-layer:not(.text-roll-layer--alt)');
      if (!layer) return null;
      const prev = el.style.transform;
      el.style.transform = '';
      const elRect = el.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(layer);
      const r = range.getBoundingClientRect();
      el.style.transform = prev;
      if (!r.width || !r.height) return null;
      /* Normalise out any ancestor scale (the h1 sits at
         scale(1.18) while its zoom reveal is still pending,
         which is most of the swarm build): differences and
         sizes all scale uniformly, so dividing by the span's
         own visual-to-layout ratio returns the glyph box in
         the layout space applyOne() works in. Without this,
         a matrix baked mid-build is ~18% too large and the
         words jump when the post-build pass recomputes it. */
      const s = el.offsetWidth ? elRect.width / el.offsetWidth : 1;
      return {
        x: (r.left - elRect.left) / s,
        y: (r.top - elRect.top) / s,
        w: r.width / s,
        h: r.height / s
      };
    };

    const applyOne = (t, g, targetW) => {
      const cx = t.el.offsetWidth / 2;
      const cy = t.el.offsetHeight / 2;
      const src = [
        [g.x - cx, g.y - cy],
        [g.x + g.w - cx, g.y - cy],
        [g.x + g.w - cx, g.y + g.h - cy],
        [g.x - cx, g.y + g.h - cy]
      ];
      const xL = g.x - cx;
      const xR = g.x + targetW - cx;
      const yB = g.y + g.h - cy;
      const dst = t.tallLeft
        ? [[xL, yB - TALL * g.h], [xR, yB - SHORT * g.h], [xR, yB], [xL, yB]]
        : [[xL, yB - SHORT * g.h], [xR, yB - TALL * g.h], [xR, yB], [xL, yB]];
      t.el.style.transform = homographyMatrix(src, dst);
      return true;
    };
    const sameGlyph = (a, b) => a && b
      && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5
      && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5;
    const apply = () => {
      if (!window.matchMedia('(min-width: 768px)').matches) {
        targets.forEach(t => { t.el.style.transform = ''; });
        return true;
      }
      /* Never re-warp while a word's hover roll is in
         flight — hovered right now, or for ~0.9s after the
         mouse leaves, while the letters are still rolling
         back. Mid-roll letters have no stable box: a matrix
         baked from one shifts the word until the next pass
         corrects it, which reads as an up-down flicker on
         every hover exit. The poll retries once everything
         has settled; the warp simply holds still meanwhile. */
      if (targets.some(t => t.el.matches(':hover') || Date.now() - (t.hoverSettledAt || 0) < 900)) return false;
      /* Same story during the build's finale, while the words
         glide out of the centre to their seats: their glyph
         boxes are travelling, so there is nothing stable to
         measure. HeroBuild flags the window on the root. */
      if (headerRef.current?.classList.contains('hero-finale')) return false;
      /* During the swarm build the headline's letters are
         stashed and retyped, which collapses the words'
         boxes; only measure once both full words are back
         in place. */
      if (!targets.every(t => t.el.textContent.replace(/\s/g, '').includes(t.word))) return false;
      const glyphs = targets.map(t => measureGlyphBox(t.el));
      if (glyphs.some(g => !g)) return false;
      glyphs.forEach((g, i) => { targets[i].glyph = g; });
      const sysGlyph = glyphs[targets.findIndex(t => t.word === 'SYSTEM')];
      targets.forEach((t, i) => {
        /* One shared target width: SYSTEM's stretched
           width. THINKER's extra letter is absorbed by
           squeezing its quad inward to match. */
        const targetW = sysGlyph ? STRETCH * sysGlyph.w : STRETCH * glyphs[i].w;
        applyOne(t, glyphs[i], targetW);
      });
      return true;
    };
    /* Poll until every word is typed AND its measured glyph
       box has been stable for ~3s of passes. Early metrics
       can drift slowly (fonts landing, intro motion scaling
       the stage), and a homography baked from a drifting
       measurement leaves the baseline tilted — so keep
       re-applying while anything still moves. */
    let prev = null;
    let stable = 0;
    const iv = setInterval(() => {
      if (!apply()) { prev = null; stable = 0; return; }
      const now = targets.map(t => t.glyph);
      stable = prev && now.every((g, i) => sameGlyph(g, prev[i])) ? stable + 1 : 0;
      prev = now;
      if (stable >= 10) clearInterval(iv);
    }, 300);
    setTimeout(() => clearInterval(iv), 20000);
    document.fonts?.ready.then(() => apply());
    window.addEventListener('resize', apply);
    return () => {
      clearInterval(iv);
      window.removeEventListener('resize', apply);
      targets.forEach(t => {
        t.el.removeEventListener('mouseenter', t.onHoverIn);
        t.el.removeEventListener('mouseleave', t.onHoverOut);
      });
    };
    /* Re-run when the swarm build flips to done: the final
       warp is then always measured from settled, post-build
       metrics, never from a stale mid-build measurement. */
  }, [building]);

  /* The ring badge is the hero's LAST arrival. Once the build
     (or the plain reveal, when the build is off) has fully
     settled, it fades in on the orbit line directly above
     SYSTEM — clear of the word — then drifts slowly along the
     orbit, passing behind the beat circle, and fades out
     before it can reach THINKER. A second later it reappears
     at the start and goes again. */
  useEffect(() => {
    if (building) return undefined;
    const badge = badgeRef.current;
    const root = headerRef.current;
    if (!badge || !root) return undefined;
    if (window.matchMedia('(max-width: 767px)').matches) return undefined;
    const shell = badge.parentElement;
    if (!shell) return undefined;

    const R = 53;     /* half the badge box */
    const SPEED = 16; /* px per second along the orbit */
    const FADE = 900; /* ms, in and out */
    const WAIT = 1000;/* ms gone before reappearing */
    /* Quiet before the first fade-in — and, more importantly,
       the moment the path is (re)measured. When a build
       played, the headline is long settled by the time it
       ends, so 500ms is plenty. When the build was off, the
       reveal zoom and the warp are still settling at mount
       — measuring then anchors the badge to a half-warped
       title (it spawned low and clipped SYSTEM), so the
       loop waits 1800ms and measures fresh. */
    const PRE = wasBuildingRef.current ? 500 : 1800;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let pts = [];
    let total = 0;

    const buildPath = () => {
      const sr = shell.getBoundingClientRect();
      pts = [];
      total = 0;
      if (sr.width < 10) return;
      const px = t => ((720 + 605 * Math.cos(t)) / 1440) * sr.width;
      const py = t => ((435 - 245 * Math.sin(t)) / 846) * sr.height;
      /* The two spots are Raka's own, marked on a screenshot
         of his screen: fade IN above SYSTEM at 25.5% of the
         shell's width, fade OUT above THINKER at 76% — both
         on the orbit arc. Fractions of the shell, so the
         same spots land on any screen size.
         The start is used EXACTLY as marked. An earlier
         version walked it toward the arc top until the
         badge cleared SYSTEM's tallest glyph — on Raka's
         screen that condition can never be met (his wedge
         top sits above the whole arc), so the walk ran
         away to the top centre and the badge faded in
         behind the white disc. The only safety left is a
         disc-collision check, which steps the start away
         from the disc along the arc and never fires on a
         sane layout. */
      const START_X = 0.255;
      const END_X = 0.76;
      const tFromX = fx => Math.acos(Math.min(1, Math.max(-1, (fx * 1440 - 720) / 605)));
      let t0 = tFromX(START_X);
      const disc = root.querySelector('.beat-disc');
      if (disc) {
        const dr = disc.getBoundingClientRect();
        const dcx = dr.left + dr.width / 2 - sr.left;
        const dcy = dr.top + dr.height / 2 - sr.top;
        const dRad = dr.width / 2;
        let guard = 0;
        while (
          Math.hypot(px(t0) - dcx, py(t0) - dcy) < dRad + R * 0.5 &&
          guard < 60
        ) {
          t0 += 0.01;
          guard += 1;
        }
      }
      const tEnd = tFromX(END_X);
      let prev = null;
      for (let t = t0; t > tEnd; t -= 0.004) {
        const x = px(t);
        const y = py(t);
        if (prev) total += Math.hypot(x - prev.x, y - prev.y);
        pts.push({ x, y, s: total });
        prev = { x, y };
      }
      if (pts.length < 2) { pts = []; total = 0; }
    };

    const render = (x, y, o) => {
      badge.style.transform = `translate3d(${(x - R).toFixed(1)}px, ${(y - R).toFixed(1)}px, 0)`;
      badge.style.opacity = o.toFixed(3);
    };
    const at = d => {
      const target = Math.min(d, total);
      let i = 0;
      while (i < pts.length - 1 && pts[i + 1].s < target) i += 1;
      const a = pts[i];
      const b = pts[Math.min(i + 1, pts.length - 1)];
      const span = (b.s - a.s) || 1;
      const k = Math.min(1, Math.max(0, (target - a.s) / span));
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    };

    buildPath();
    if (!pts.length) return undefined;
    if (reduced) {
      render(pts[0].x, pts[0].y, 1);
      const settleTimer = setTimeout(() => {
        buildPath();
        if (pts.length) render(pts[0].x, pts[0].y, 1);
      }, 1800);
      return () => clearTimeout(settleTimer);
    }

    let raf = 0;
    let last = performance.now();
    let phase = 'pre';
    let phaseT = 0;
    let dist = 0;
    const tick = now => {
      const dt = Math.min(100, now - last);
      last = now;
      phaseT += dt;
      if (!pts.length) { raf = requestAnimationFrame(tick); return; }
      if (phase === 'pre') {
        badge.style.opacity = '0';
        if (phaseT >= PRE) {
          buildPath();
          phase = pts.length ? 'fadein' : 'pre';
          phaseT = 0;
        }
      } else if (phase === 'fadein') {
        const p = at(0);
        render(p.x, p.y, Math.min(1, phaseT / FADE));
        if (phaseT >= FADE) { phase = 'travel'; phaseT = 0; }
      } else if (phase === 'travel') {
        dist += (SPEED * dt) / 1000;
        const p = at(dist);
        render(p.x, p.y, 1);
        if (dist >= total) { phase = 'fadeout'; phaseT = 0; }
      } else if (phase === 'fadeout') {
        const p = at(total);
        render(p.x, p.y, 1 - Math.min(1, phaseT / FADE));
        if (phaseT >= FADE) { phase = 'wait'; phaseT = 0; }
      } else {
        badge.style.opacity = '0';
        if (phaseT >= WAIT) {
          buildPath();
          phase = 'fadein';
          phaseT = 0;
          dist = 0;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onResize = () => {
      const oldTotal = total || 1;
      const ratio = dist / oldTotal;
      buildPath();
      dist = ratio * (total || 0);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [building]);

  return (
    <header
      id="hero-section"
      ref={headerRef}
      className={`hero-system hero-centered hero-poster${building ? ' hero-building' : ''}`}
    >
      <div
        className="hero-bg-layer"
        data-parallax="0.012"
        data-parallax-scroll="0.04"
        aria-hidden="true"
      />
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-glow" aria-hidden="true" />

      <div className="hero-system-shell">
        {/* Adopted composition garnish: a thin orbit ellipse
            threads the stage behind the figure, and the copy /
            identity cards ride its line; a rotating text ring and
            a corner micro-note complete the poster. */}
        <svg
          className="hero-orbit"
          viewBox="0 0 1440 846"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <ellipse cx="720" cy="435" rx="605" ry="245" />
        </svg>

        <div className="hero-ring-badge" ref={badgeRef} aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <defs>
              <path
                id="hero-ring"
                d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"
              />
            </defs>
            <text>
              <textPath href="#hero-ring">
                SYSTEM THINKER • JAKARTA, ID • SYSTEM THINKER •
              </textPath>
            </text>
          </svg>
          <span className="hero-ring-badge-star">✦</span>
        </div>

        <p className="hero-micro-note reveal" data-build aria-hidden="true">
          <span className="hero-micro-plus">+</span>
          Ideas in.
          <br />
          Systems out.
        </p>

        <div className="hero-entry-meta reveal in-left" data-delay="90" data-build>
          <span>// ENTRY POINT</span>
          <b>RAKA / 2026</b>
        </div>

        <div className="hero-kicker reveal in-left" data-delay="130" data-build data-parallax="0.022" data-parallax-scroll="0.1" data-parallax-translate="1">
          <span>{t('heroKicker1')}</span><i>/</i><span>{t('heroKicker2')}</span><i>/</i><span>{t('heroKicker3')}</span>
        </div>

        <div className="hero-title-wrap" data-parallax="0.022" data-parallax-scroll="0.1">
          <h1 className="hero-title-big reveal in-zoom" data-delay="0" data-build>
            <span className="hero-title-solid"><TextRoll>SYSTEM</TextRoll></span>
            <span className="hero-title-outline"><TextRoll>THINKER</TextRoll></span>
          </h1>
        </div>

        <div className="hero-copy reveal in-left" data-delay="460" data-build>
          <p>
            {t('heroCopy')}
          </p>

          <SlideToWork />

          <Magnetic className="hero-cv-link" href="./cv-raka.pdf" download>
            <span>{t('heroCv')}</span>
            <i className="bi bi-arrow-down-right" aria-hidden="true" />
          </Magnetic>
        </div>

        <div className="hero-profile-zone reveal in-up" data-delay="160" data-build>
          <BeatCircle active={!building} />
          <div className="hero-photo-frame" aria-hidden="true" />
          <img
            src={assets.heroGlow}
            alt="Raka — portrait in a blue blazer with a warm glow outline, chin raised"
            className="hero-profile-img"
            fetchPriority="high"
            data-parallax="0.055"
            data-parallax-scroll="0.24"
          />
          <CardOrbit active={!building} />
        </div>

        <div className="hero-identity-tag reveal in-left" data-delay="560" data-build>
          <span>RAKA_01</span>
          <strong>Nakeshya Raka Putra Priyatna</strong>
          <small>{t('heroRole')}</small>
        </div>

        <div className="status-badge hero-status reveal in-right" data-delay="620" data-build data-parallax="0.022" data-parallax-scroll="0.1" data-parallax-translate="1">
          <span className="status-dot" />
          <span>{t('heroStatus')}</span>
        </div>

        <div className="hero-process" aria-hidden="true" data-build>
          <div><b>01</b><span>{t('heroProcess1')}</span></div>
          <div><b>02</b><span>{t('heroProcess2')}</span></div>
          <div><b>03</b><span>{t('heroProcess3')}</span></div>
        </div>

        <div className="hero-coordinate hero-coordinate-a" aria-hidden="true">A / 01</div>
        <div className="hero-coordinate hero-coordinate-b" aria-hidden="true">B / 04</div>
      </div>

      <div className="marquee-wrapper" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map(group => (
            <div className="marquee-group" key={group}>
              {ROLES.map(role => (
                <span className="hero-marquee-pair" key={`${group}-${role}`}>
                  <span>{role}</span>
                  <span className="marquee-dot">•</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>


      {building && (
        <HeroBuild
          rootRef={headerRef}
          onDone={() => setBuilding(false)}
        />
      )}
    </header>
  );
}
