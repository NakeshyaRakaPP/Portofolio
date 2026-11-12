import { useEffect, useRef, useState } from 'react';
import { assets } from '../../data/assets';
import TextRoll from '../common/TextRoll';
import Magnetic from '../common/Magnetic';
import HeroBuild from './HeroBuild';
import { smoothScrollTo } from '../../hooks/useSmoothScroll';
import BeatCircle from './BeatCircle';
import {
  unlockHeroSounds,
  setHeroSoundsMuted,
  isHeroSoundsMuted,
  isHeroSoundsReady,
  soundTick
} from './heroSounds';
import { shouldPlayHeroBuild } from './heroBuildShared';

const ROLES = [
  'SYSTEM ANALYST',
  'UI/UX ENGINEER',
  'VISUAL ARCHITECT',
  'LOGIC & ALGORITHMS',
  'CREATIVE TECHNOLOGIST'
];

function SlideToWork() {
  const trackRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const draggingRef = useRef(false);

  const clamp = value => Math.min(Math.max(value, 0), 1);

  const updateFromPointer = clientX => {
    const track = trackRef.current;
    if (!track) return;

    const rect = track.getBoundingClientRect();
    const knob = track.querySelector('.hero-slide-knob');
    const knobWidth = knob?.offsetWidth ?? 52;
    const travel = Math.max(rect.width - knobWidth - 12, 1);
    const x = clamp((clientX - rect.left - knobWidth / 2 - 6) / travel);
    setProgress(x);
  };

  const complete = () => {
    setProgress(1);
    window.setTimeout(() => {
      smoothScrollTo(document.getElementById('works'), {
        duration: 1.0
      });
      window.setTimeout(() => setProgress(0), 650);
    }, 140);
  };

  const handlePointerDown = event => {
    if (event.button !== 0) return;
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromPointer(event.clientX);
  };

  const handlePointerMove = event => {
    if (!draggingRef.current) return;
    updateFromPointer(event.clientX);
  };

  const handlePointerUp = event => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);

    if (progress >= 0.82) complete();
    else setProgress(0);
  };

  const handleKeyDown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      complete();
    }
  };

  return (
    <div
      ref={trackRef}
      className="hero-slide-cta"
      style={{ '--slide-progress': progress }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        draggingRef.current = false;
        setProgress(0);
      }}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label="Slide to see my work"
    >
      <span className="hero-slide-label">SLIDE TO SEE MY WORK</span>
      <span className="hero-slide-line" aria-hidden="true" />
      <span className="hero-slide-knob" aria-hidden="true">
        <i className="bi bi-arrow-right" />
      </span>
    </div>
  );
}

/* Speaker toggle for the hero's sound effects (swarm cursor
   sounds today, more later). Browsers keep web audio locked until
   a genuine gesture, so this button is also the deterministic
   unlock: one click arms the engine and answers with a soft tick.
   Once running, it simply flips the mute. */
function SoundToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const sync = () => setOn(isHeroSoundsReady() && !isHeroSoundsMuted());
    sync();
    window.addEventListener('hero-sounds-ready', sync);
    return () => window.removeEventListener('hero-sounds-ready', sync);
  }, []);

  const handleClick = () => {
    if (isHeroSoundsMuted()) {
      setHeroSoundsMuted(false);
      unlockHeroSounds().then(running => {
        setOn(running);
        if (running) soundTick(4);
      });
      return;
    }
    if (isHeroSoundsReady()) {
      setHeroSoundsMuted(true);
      setOn(false);
      return;
    }
    unlockHeroSounds().then(running => {
      setOn(running);
      if (running) soundTick(4);
    });
  };

  return (
    <button
      type="button"
      className={`hero-sound-toggle${on ? ' is-on' : ''}`}
      onClick={handleClick}
      aria-label={on ? 'Mute hero sounds' : 'Turn on hero sounds'}
      aria-pressed={on}
      title={on ? 'Sound on' : 'Sound off'}
    >
      <i
        className={on ? 'bi bi-volume-up-fill' : 'bi bi-volume-mute-fill'}
        aria-hidden="true"
      />
    </button>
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
  const headerRef = useRef(null);
  const badgeRef = useRef(null);
  const [building, setBuilding] = useState(() => shouldPlayHeroBuild());
  const wasBuildingRef = useRef(building);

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

        <div className="hero-kicker reveal in-left" data-delay="130" data-build>
          <span>IDEAS</span><i>/</i><span>SYSTEMS</span><i>/</i><span>BETTER TOMORROW</span>
        </div>

        <div className="hero-title-wrap" data-parallax="0.022" data-parallax-scroll="0.1">
          <h1 className="hero-title-big reveal in-zoom" data-delay="0" data-build>
            <span className="hero-title-solid"><TextRoll>SYSTEM</TextRoll></span>
            <span className="hero-title-outline"><TextRoll>THINKER</TextRoll></span>
          </h1>
        </div>

        <div className="hero-copy reveal in-left" data-delay="460" data-build>
          <p>
            I design systems, craft experiences, and turn ideas into meaningful digital solutions.
          </p>

          <SlideToWork />

          <Magnetic className="hero-cv-link" href="./cv-raka.pdf" download>
            <span>DOWNLOAD CV</span>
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
        </div>

        <div className="hero-identity-tag reveal in-left" data-delay="560" data-build>
          <span>RAKA_01</span>
          <strong>Nakeshya Raka Putra Priyatna</strong>
          <small>Visual System Architect &amp; UI/UX Engineer</small>
        </div>

        <div className="status-badge hero-status reveal in-right" data-delay="620" data-build>
          <span className="status-dot" />
          <span>Available for work</span>
        </div>

        <div className="hero-process" aria-hidden="true" data-build>
          <div><b>01</b><span>THINK</span></div>
          <div><b>02</b><span>DESIGN</span></div>
          <div><b>03</b><span>BUILD</span></div>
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

      <SoundToggle />

      {building && (
        <HeroBuild
          rootRef={headerRef}
          onDone={() => setBuilding(false)}
        />
      )}
    </header>
  );
}
