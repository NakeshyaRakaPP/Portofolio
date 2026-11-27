import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { shouldShowStartGate, signalStartPressed } from '../Hero/heroBuildShared';
import {
  unlockHeroSounds,
  soundSceneTick,
  soundArmed,
  soundChargeRiser,
  soundChargeStop,
  soundPressConfirm,
  soundExitSting
} from '../Hero/heroSounds';

/*
 * Press-start splash, structured as a LOGO OPENER (the
 * genre of Raka's reference video — see the study in
 * goals/portfolio-site-updates/LOGO_OPENER_STUDY.md):
 *
 *   BUILD   — machine scenes work around a single brand
 *             seed: the amber dot, the period of "RAKA.".
 *             The logotype itself is WITHHELD.
 *     01 ORBIT · 02 DIAMOND · 03 PLATES · 04 FRAME
 *   GATHER  — the last 450ms of FRAME everything pulls
 *             in and dims: anticipation before the hit.
 *   REVEAL  — the construction of Raka's own mark
 *             (traced from his logo into layered paths):
 *             the letter blocks stamp in staggered, the
 *             slash wipes along its diagonal, the gold
 *             parallelogram rises, the seed flies home
 *             to become the dot, the tagline tracks in.
 *   SETTLE  — the lockup holds, calm; PRESS START rises.
 *
 * A press during the build jumps straight to the lockup
 * (opener convention); a press on the lockup enters:
 * the mark glitches out in slices and chroma ghosts
 * (v63 — the v61 flight home was cancelled). The navbar
 * brand materialises with the same glitch, but its
 * timing is no longer the gate's (v64): it follows the
 * headline landing + 1 s, coordinated in heroBuildShared
 * (whenBrandRevealDue) and consumed by the Navbar.
 */

const FLOW = [
  { name: 'ORBIT', ms: 2600 },
  { name: 'DIAMOND', ms: 1500 },
  { name: 'PLATES', ms: 900 },
  { name: 'FRAME', ms: 1600 },
  { name: 'REVEAL', ms: Infinity }
];
const GATHER_LEAD_MS = 450;
const READY_AFTER_REVEAL_MS = 1500;
const FLOW_TOTAL_MS =
  FLOW.slice(0, -1).reduce((sum, step) => sum + step.ms, 0) + READY_AFTER_REVEAL_MS;

const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
  const radius = 118 + (i % 3) * 22;
  return {
    tx: Math.round(Math.cos(angle) * radius),
    ty: Math.round(Math.sin(angle) * radius),
    delay: `${i * 18}ms`,
    amber: i % 3 === 0
  };
});

/* The slash wipe: a rotated rectangle (the band's own
   -45.87deg axis, tail to tip) expressed as a plain
   polygon in mark coordinates. It is attribute-driven
   from the reveal effect below — transforms on
   clipPath children are not painted by browsers, and
   neither are CSS/SMIL animations of them; attribute
   writes are. Start = rect parked off the tail,
   end = rect covering the whole band. */
const WIPE_START = [
  [-1281.6, 2269.4], [-97.9, 1049.2], [304.1, 1439.1], [-879.6, 2659.3]
];
const WIPE_END = [
  [-136.2, 1088.7], [1047.5, -131.5], [1449.4, 258.4], [265.8, 1478.6]
];
const wipePoints = pts => pts.map(([x, y]) => `${x},${y}`).join(' ');

/* v61's padded viewBox (-190 -190 1962 1916) stays:
   190 units of air on every side of the tight
   1582x1536 canvas, so the dot's halo and its bouncy
   pop are never clipped. (The constants that mapped
   the padded box back to the tight rect left with
   the flight v63 cancelled.) */

/* cubic-bezier(.5, 0, .2, 1) — the wipe's ease. */
function wipeEase(x) {
  const bx = t => 3 * (1 - t) * (1 - t) * t * 0.5 + 3 * (1 - t) * t * t * 0.2 + t * t * t;
  const by = t => 3 * (1 - t) * t * t * 1 + t * t * t;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 12; i += 1) {
    t = (lo + hi) / 2;
    if (bx(t) < x) lo = t; else hi = t;
  }
  return by(t);
}

function SceneOrbit() {
  return (
    <div className="ps-scene ps-scene--orbit">
      <svg className="ps-reticle" viewBox="0 0 400 400" aria-hidden="true">
        <circle className="ps-hairline" cx="200" cy="200" r="196" />
        <g className="ps-ring ps-ring--ticks">
          <circle className="ps-ticks" cx="200" cy="200" r="178" />
        </g>
        <g className="ps-ring ps-ring--dots">
          <circle className="ps-dotted" cx="200" cy="200" r="157" />
        </g>
        <g className="ps-ring ps-ring--arcs">
          <circle className="ps-arc ps-arc--main" cx="200" cy="200" r="138" />
          <circle className="ps-arc ps-arc--accent" cx="200" cy="200" r="138" />
        </g>
        <circle className="ps-hairline ps-core-line" cx="200" cy="200" r="116" />
        <g className="ps-orns" aria-hidden="true">
          <rect className="ps-orn ps-orn--accent" x="196.5" y="18.5" width="7" height="7" style={{ '--d': '0.28s' }} />
          <rect className="ps-orn" x="322.5" y="70.5" width="7" height="7" style={{ '--d': '0.35s' }} />
          <rect className="ps-orn" x="374.5" y="196.5" width="7" height="7" style={{ '--d': '0.42s' }} />
          <rect className="ps-orn" x="322.5" y="322.5" width="7" height="7" style={{ '--d': '0.49s' }} />
          <rect className="ps-orn" x="196.5" y="374.5" width="7" height="7" style={{ '--d': '0.56s' }} />
          <rect className="ps-orn" x="70.5" y="322.5" width="7" height="7" style={{ '--d': '0.63s' }} />
          <rect className="ps-orn" x="18.5" y="196.5" width="7" height="7" style={{ '--d': '0.70s' }} />
          <rect className="ps-orn" x="70.5" y="70.5" width="7" height="7" style={{ '--d': '0.77s' }} />
        </g>
      </svg>
      <span className="ps-flash" aria-hidden="true" />
      <span className="ps-pulse" aria-hidden="true" />
      <span className="ps-sweep" aria-hidden="true">
        <span className="ps-sweep-text">SYS.CHECK // OK</span>
      </span>
    </div>
  );
}

function SceneDiamond() {
  return (
    <div className="ps-scene ps-scene--diamond">
      <svg className="ps-dia-svg" viewBox="0 0 400 400" aria-hidden="true">
        <g className="ps-dia-rock">
          <polygon className="ps-dia-line" points="200,22 378,200 200,378 22,200" />
          <polygon className="ps-dia-line ps-dia-line--inner" points="200,64 336,200 200,336 64,200" />
          <line className="ps-dia-glow" x1="200" y1="22" x2="378" y2="200" />
          <line className="ps-dia-glow" x1="22" y1="200" x2="200" y2="378" />
          <g className="ps-dia-dots">
            <circle cx="14" cy="188" r="2.6" /><circle cx="26" cy="188" r="2.6" /><circle cx="38" cy="188" r="2.6" />
            <circle cx="14" cy="200" r="2.6" /><circle cx="26" cy="200" r="2.6" /><circle cx="38" cy="200" r="2.6" />
            <circle cx="14" cy="212" r="2.6" /><circle cx="26" cy="212" r="2.6" /><circle cx="38" cy="212" r="2.6" />
            <circle cx="362" cy="188" r="2.6" /><circle cx="374" cy="188" r="2.6" /><circle cx="386" cy="188" r="2.6" />
            <circle cx="362" cy="200" r="2.6" /><circle cx="374" cy="200" r="2.6" /><circle cx="386" cy="200" r="2.6" />
            <circle cx="362" cy="212" r="2.6" /><circle cx="374" cy="212" r="2.6" /><circle cx="386" cy="212" r="2.6" />
          </g>
        </g>
      </svg>
      <span className="ps-dia-rail ps-dia-rail--l" aria-hidden="true" />
      <span className="ps-dia-rail ps-dia-rail--r" aria-hidden="true" />
    </div>
  );
}

function ScenePlates() {
  return (
    <div className="ps-scene ps-scene--plates">
      <span className="ps-plate ps-plate--a" aria-hidden="true" />
      <span className="ps-plate ps-plate--b" aria-hidden="true" />
      <span className="ps-plate ps-plate--c" aria-hidden="true" />
      <span className="ps-diag ps-diag--a" aria-hidden="true" />
      <span className="ps-diag ps-diag--b" aria-hidden="true" />
    </div>
  );
}

function SceneFrame() {
  return (
    <div className="ps-scene ps-scene--frame">
      <span className="ps-fbracket ps-fbracket--tl" aria-hidden="true" />
      <span className="ps-fbracket ps-fbracket--tr" aria-hidden="true" />
      <span className="ps-fbracket ps-fbracket--bl" aria-hidden="true" />
      <span className="ps-fbracket ps-fbracket--br" aria-hidden="true" />
      <span className="ps-fhazard ps-fhazard--top" aria-hidden="true" />
      <span className="ps-fhazard ps-fhazard--bottom" aria-hidden="true" />
      <span className="ps-fdots" aria-hidden="true" />
    </div>
  );
}

function SceneBurst() {
  return (
    <div className="ps-scene ps-scene--burst">
      <span className="ps-flash ps-flash--reveal" aria-hidden="true" />
      <span className="ps-burst-ring" aria-hidden="true" />
      {SPARKS.map((spark, i) => (
        <span
          key={i}
          className="ps-spark"
          aria-hidden="true"
          style={{
            '--tx': `${spark.tx}px`,
            '--ty': `${spark.ty}px`,
            '--dl': spark.delay,
            background: spark.amber ? 'var(--accent-color)' : '#f5f8fc'
          }}
        />
      ))}
    </div>
  );
}

export default function PressStart() {
  const { t } = useLanguage();
  const [enabled] = useState(() => shouldShowStartGate());
  const [phase, setPhase] = useState('idle'); // idle | leaving | gone
  const [scene, setScene] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [gather, setGather] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [ready, setReady] = useState(false);
  const [pct, setPct] = useState(0);
  const buttonRef = useRef(null);
  const gateRef = useRef(null);
  const seedRef = useRef(null);
  const dotRef = useRef(null);
  const markRef = useRef(null);
  const markwrapRef = useRef(null);
  const wipePolyRef = useRef(null);
  const startRef = useRef(0);
  const sceneSeenRef = useRef(0);
  const skipJumpRef = useRef(false);
  const lastStartAtRef = useRef(0);

  /* The cyberpunk loading readout: a percentage swept
     across the whole opener, synced to the flow clock. */
  useEffect(() => {
    startRef.current = performance.now();
  }, []);

  useEffect(() => {
    if (!enabled || ready || phase !== 'idle') return undefined;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - startRef.current;
      setPct(Math.min(100, Math.floor((elapsed / FLOW_TOTAL_MS) * 100)));
    }, 90);
    return () => window.clearInterval(id);
  }, [enabled, ready, phase]);

  /* The gate locks body scroll only while it is on
     screen. This component never unmounts (it renders
     null once gone), so the class must be released by
     the phase change, not by an unmount cleanup: a
     leftover `overflow: hidden` on body silently kills
     every position: sticky scene further down the page
     (the About story, the Workbench intro) — they
     scroll straight through instead of dwelling. */
  useEffect(() => {
    if (!enabled || phase === 'gone') return undefined;
    document.body.classList.add('is-gated');
    return () => document.body.classList.remove('is-gated');
  }, [enabled, phase]);

  /* Measure the seed's flight path to the logo's period,
     from the live layout, right before the reveal. */
  const prepareReveal = useCallback(() => {
    const gate = gateRef.current;
    const seed = seedRef.current;
    const dot = dotRef.current;
    if (!gate || !seed || !dot) return;
    const s = seed.getBoundingClientRect();
    const d = dot.getBoundingClientRect();
    const dx = d.left + d.width / 2 - (s.left + s.width / 2);
    const dy = d.top + d.height / 2 - (s.top + s.height / 2);
    gate.style.setProperty('--dx', `${dx}px`);
    gate.style.setProperty('--dy', `${dy}px`);
  }, []);

  const jumpToReveal = useCallback(() => {
    prepareReveal();
    /* The loading bar sweeps its last stretch during
       the reveal instead of teleporting to 100. */
    startRef.current = performance.now() - FLOW_TOTAL_MS * 0.93;
    setGather(false);
    setSwitching(false);
    setScene(FLOW.length - 1);
    setReveal(true);
  }, [prepareReveal]);

  /* The directed opener flow. */
  useEffect(() => {
    if (!enabled || phase !== 'idle') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setScene(FLOW.length - 1);
      setReveal(true);
      setReady(true);
      return undefined;
    }
    if (scene < FLOW.length - 2) {
      const hold = FLOW[scene].ms;
      const tearTimer = window.setTimeout(() => setSwitching(true), hold - 300);
      const cutTimer = window.setTimeout(() => {
        setScene(scene + 1);
        setSwitching(false);
      }, hold);
      return () => {
        window.clearTimeout(tearTimer);
        window.clearTimeout(cutTimer);
      };
    }
    if (scene === FLOW.length - 2) {
      /* FRAME: gather (anticipation), tear, then reveal. */
      const hold = FLOW[scene].ms;
      const gatherTimer = window.setTimeout(() => setGather(true), hold - GATHER_LEAD_MS);
      const tearTimer = window.setTimeout(() => setSwitching(true), hold - 300);
      const cutTimer = window.setTimeout(() => {
        setGather(false);
        setSwitching(false);
        jumpToReveal();
      }, hold);
      return () => {
        window.clearTimeout(gatherTimer);
        window.clearTimeout(tearTimer);
        window.clearTimeout(cutTimer);
      };
    }
    const readyTimer = window.setTimeout(() => setReady(true), READY_AFTER_REVEAL_MS);
    return () => window.clearTimeout(readyTimer);
  }, [enabled, phase, scene, jumpToReveal]);

  /* The slash wipe driver: from 400ms into the
     reveal, walk the clip polygon from WIPE_START to
     WIPE_END over 500ms with the wipe ease, writing
     the points attribute per frame. Reduced motion
     seats the polygon at its end at once. */
  useEffect(() => {
    if (!enabled || !reveal) return undefined;
    const poly = wipePolyRef.current;
    if (!poly) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      poly.setAttribute('points', wipePoints(WIPE_END));
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now() + 400;
    const tick = now => {
      const raw = (now - t0) / 500;
      if (raw >= 1) {
        poly.setAttribute('points', wipePoints(WIPE_END));
        return;
      }
      if (raw > 0) {
        const e = wipeEase(raw);
        const pts = WIPE_START.map(([sx, sy], i) => [
          sx + (WIPE_END[i][0] - sx) * e,
          sy + (WIPE_END[i][1] - sy) * e
        ]);
        poly.setAttribute('points', wipePoints(pts));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled, reveal]);

  useEffect(() => {
    if (ready) buttonRef.current?.focus({ preventScroll: true });
  }, [ready]);

  /* The opener's own sound bed. The effects context can
     only start on a genuine gesture, so the first pointer
     or key press anywhere unlocks it — from then on the
     scene cuts can sound. The start press itself is also
     such a gesture; these listeners never trigger it. */
  useEffect(() => {
    if (!enabled) return undefined;
    const unlock = () => unlockHeroSounds();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [enabled]);

  /* A zap on every directed scene cut. The skip press
     also lands on the reveal scene, but it has its own
     sound (the press confirm) and must not stack this
     one — it marks the jump so this effect stays quiet. */
  useEffect(() => {
    if (!enabled || phase !== 'idle') return;
    if (scene > sceneSeenRef.current) {
      if (skipJumpRef.current) {
        skipJumpRef.current = false;
      } else {
        soundSceneTick();
      }
    }
    sceneSeenRef.current = scene;
  }, [enabled, phase, scene]);

  /* PRESS START is on screen: the armed confirm sounds
     and the charge riser starts swelling underneath the
     hold, spending itself over the next ~2.4 s whether
     or not the press comes. */
  useEffect(() => {
    if (!enabled || !ready || phase !== 'idle') return;
    soundArmed();
    soundChargeRiser();
  }, [enabled, ready, phase]);

  const start = useCallback(() => {
    if (phase !== 'idle') return;
    /* The button's click bubbles up to the gate's own
       click handler, so one physical press calls start()
       twice within the same event; the phase state has
       not committed yet at that point and cannot guard
       it. A short synchronous lock can: two calls from
       one press land in the same tick, while a genuine
       second press (skip, then enter) is always seconds
       later — the reveal needs its 1.5 s first. */
    const now = performance.now();
    if (now - lastStartAtRef.current < 400) return;
    lastStartAtRef.current = now;
    if (!reveal) {
      /* First press during the build: skip to the lockup.
         Only the press confirm sounds for this one. */
      skipJumpRef.current = true;
      unlockHeroSounds().then(() => soundPressConfirm());
      jumpToReveal();
      return;
    }
    soundChargeStop();
    unlockHeroSounds().then(() => {
      soundPressConfirm();
      soundExitSting();
    });
    setPhase('leaving');
    window.setTimeout(() => signalStartPressed(), 380);
    window.setTimeout(() => setPhase('gone'), 1050);
  }, [phase, reveal, jumpToReveal]);

  useEffect(() => {
    if (!enabled || phase !== 'idle') return undefined;
    const onKey = event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, phase, start]);

  if (!enabled || phase === 'gone') return null;

  const classes = [
    'press-start',
    phase === 'leaving' ? 'is-leaving' : '',
    switching ? 'is-switching' : '',
    gather ? 'is-gather' : '',
    reveal ? 'is-reveal' : '',
    ready ? 'is-ready' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={gateRef}
      className={classes}
      data-scene={scene}
      role="dialog"
      aria-modal="true"
      aria-label="Press start to enter the portfolio"
      onClick={start}
    >
      <div className="ps-smoke ps-smoke--a" aria-hidden="true" />
      <div className="ps-smoke ps-smoke--b" aria-hidden="true" />
      <div className="ps-smoke ps-smoke--c" aria-hidden="true" />

      <div className="ps-corner ps-corner--tl" aria-hidden="true">
        SYS.BOOT // PORTFOLIO
        <span className="ps-hazard" />
      </div>
      <div className="ps-corner ps-corner--tr" aria-hidden="true">EST. 2026</div>
      <div className="ps-corner ps-corner--bl" aria-hidden="true">JAKARTA, ID</div>
      <div className="ps-corner ps-corner--br" aria-hidden="true">{t('pressSound')}</div>

      <div className="ps-stage">
        <div className="ps-scenes">
          {scene === 0 && <SceneOrbit />}
          {scene === 1 && <SceneDiamond />}
          {scene === 2 && <ScenePlates />}
          {scene === 3 && <SceneFrame />}
          {scene === 4 && <SceneBurst />}
        </div>

        <div className="ps-seed" ref={seedRef} aria-hidden="true">
          <span className="ps-seed-cross ps-seed-cross--h" />
          <span className="ps-seed-cross ps-seed-cross--v" />
          <span className="ps-seed-dot" />
        </div>

        <div className="ps-core">
          <div className="ps-markwrap" ref={markwrapRef}>
            <svg className="ps-mark" ref={markRef} viewBox="-190 -190 1962 1916" role="img" aria-label="RAKA.">
              <defs>
                <radialGradient id="ps-dot-glow-grad">
                  <stop offset="0%" stopColor="#ffb800" stopOpacity=".55" />
                  <stop offset="55%" stopColor="#ffb800" stopOpacity=".18" />
                  <stop offset="100%" stopColor="#ffb800" stopOpacity="0" />
                </radialGradient>
                <clipPath id="ps-slash-clip">
                  <polygon ref={wipePolyRef} points={wipePoints(WIPE_START)} />
                </clipPath>
              </defs>
              <g className="ps-mk-ghost ps-mk-ghost--teal" aria-hidden="true">
                <use href="#ps-art-ltr0" /><use href="#ps-art-ltr1" /><use href="#ps-art-ltr2" /><use href="#ps-art-ltr3" /><use href="#ps-art-slash" /><use href="#ps-art-para" /><use href="#ps-art-dot" />
              </g>
              <g className="ps-mk-ghost ps-mk-ghost--amber" aria-hidden="true">
                <use href="#ps-art-ltr0" /><use href="#ps-art-ltr1" /><use href="#ps-art-ltr2" /><use href="#ps-art-ltr3" /><use href="#ps-art-slash" /><use href="#ps-art-para" /><use href="#ps-art-dot" />
              </g>
              <g className="ps-mk-ltr" style={{ '--i': 0 }}><path id="ps-art-ltr0" d="M0,0 L737,0 L735,4 L725,14 L718,22 L703,38 L691,51 L677,66 L665,79 L653,92 L639,107 L627,120 L613,135 L602,147 L588,162 L576,175 L562,190 L551,202 L537,217 L534,220 L283,220 L283,798 L271,811 L257,826 L243,841 L229,856 L217,869 L202,885 L192,896 L191,1177 L0,1177 Z " transform="translate(0.0 30.0)"/></g>
              <g className="ps-mk-ltr" style={{ '--i': 1 }}><path id="ps-art-ltr1" d="M0,0 L377,0 L371,7 L328,50 L320,57 L273,104 L265,111 L226,150 L218,157 L171,204 L163,211 L116,258 L108,265 L105,268 L19,269 L10,279 L-4,294 L-15,306 L-29,321 L-40,333 L-52,346 L-64,359 L-76,372 L-88,385 L-100,398 L-112,411 L-124,424 L-136,437 L-150,452 L-161,464 L-173,477 L-185,490 L-197,503 L-209,516 L-221,529 L-233,542 L-245,555 L-259,570 L-270,582 L-282,595 L-294,608 L-306,621 L-318,634 L-330,647 L-342,660 L-354,673 L-366,686 L-380,701 L-391,713 L-403,726 L-415,739 L-427,752 L-439,765 L-451,778 L-463,791 L-466,793 L-466,501 L-457,491 L-441,474 L-429,461 L-414,445 L-400,430 L-388,417 L-373,401 L-359,386 L-347,373 L-332,357 L-320,344 L-305,328 L-291,313 L-279,300 L-264,284 L-250,269 L-238,256 L-223,240 L-211,227 L-196,211 L-182,196 L-170,183 L-155,167 L-141,152 L-129,139 L-114,123 L-102,110 L-87,94 L-73,79 L-61,66 L-46,50 L-32,35 L-20,22 L-5,6 Z " transform="translate(769.0 30.0)"/></g>
              <g className="ps-mk-ltr" style={{ '--i': 2 }}><path id="ps-art-ltr2" d="M0,0 L1,0 L1,1007 L-25,1009 L-45,1014 L-61,1021 L-77,1031 L-89,1042 L-97,1050 L-104,1060 L-112,1074 L-118,1089 L-122,1106 L-123,1114 L-123,1136 L-120,1154 L-114,1172 L-105,1189 L-95,1202 L-92,1206 L-223,1206 L-224,566 L-231,573 L-238,581 L-253,597 L-264,609 L-278,624 L-289,636 L-301,649 L-313,662 L-327,677 L-338,689 L-350,702 L-364,717 L-375,729 L-387,742 L-399,755 L-413,770 L-424,782 L-436,795 L-450,810 L-461,822 L-473,835 L-485,848 L-499,863 L-510,875 L-505,881 L-497,888 L-480,904 L-467,916 L-452,930 L-439,942 L-426,954 L-411,968 L-398,980 L-397,982 L-749,982 L-763,968 L-770,960 L-792,938 L-799,930 L-820,909 L-827,901 L-849,879 L-856,871 L-878,849 L-880,844 L-871,835 L-864,827 L-852,815 L-845,807 L-834,796 L-827,788 L-816,777 L-809,769 L-798,758 L-791,750 L-780,739 L-773,731 L-762,720 L-755,712 L-743,700 L-736,692 L-725,681 L-724,679 L-720,681 L-712,689 L-704,696 L-687,712 L-685,714 L-681,713 L-667,698 L-656,687 L-649,679 L-634,664 L-627,656 L-613,642 L-606,634 L-592,620 L-585,612 L-570,597 L-563,589 L-549,575 L-542,567 L-528,553 L-521,545 L-507,531 L-500,523 L-485,508 L-478,500 L-464,486 L-457,478 L-443,464 L-436,456 L-422,442 L-415,434 L-400,419 L-393,411 L-379,397 L-372,389 L-358,375 L-351,367 L-337,353 L-330,345 L-315,330 L-308,322 L-294,308 L-287,300 L-273,286 L-266,278 L-251,263 L-244,255 L-230,241 L-223,233 L-209,219 L-202,211 L-188,197 L-181,189 L-166,174 L-159,166 L-145,152 L-138,144 L-124,130 L-117,122 L-103,108 L-96,100 L-81,85 L-74,77 L-60,63 L-53,55 L-39,41 L-32,33 L-18,19 L-11,11 Z " transform="translate(1507.0 1.0)"/></g>
              <g className="ps-mk-ltr" style={{ '--i': 3 }}><path id="ps-art-ltr3" d="M0,0 L484,0 L484,97 L475,91 L456,77 L437,63 L436,62 L60,61 L0,1 Z " transform="translate(770.0 996.0)"/></g>
              <g className="ps-mk-slash"><path id="ps-art-slash" d="M0,0 L260,0 L258,4 L243,19 L236,27 L224,39 L217,47 L206,58 L199,66 L188,77 L181,85 L170,96 L163,104 L152,115 L145,123 L134,134 L127,142 L115,154 L108,162 L97,173 L90,181 L79,192 L72,200 L61,211 L54,219 L43,230 L36,238 L24,250 L17,258 L6,269 L-1,277 L-12,288 L-19,296 L-30,307 L-37,315 L-48,326 L-55,334 L-66,345 L-73,353 L-85,365 L-92,373 L-103,384 L-110,392 L-121,403 L-128,411 L-139,422 L-146,430 L-157,441 L-164,449 L-175,460 L-182,468 L-194,480 L-201,488 L-212,499 L-219,507 L-230,518 L-237,526 L-251,540 L-258,548 L-269,559 L-276,567 L-287,578 L-294,586 L-305,597 L-312,605 L-324,617 L-331,625 L-342,636 L-349,644 L-360,655 L-367,663 L-378,674 L-385,682 L-396,693 L-403,701 L-412,710 L-419,718 L-430,729 L-437,737 L-448,748 L-455,756 L-466,767 L-473,775 L-484,786 L-491,794 L-503,806 L-510,814 L-521,825 L-528,833 L-539,844 L-546,852 L-557,863 L-564,871 L-575,882 L-582,890 L-594,902 L-601,910 L-612,921 L-619,929 L-630,940 L-637,948 L-648,959 L-655,967 L-666,978 L-673,986 L-684,997 L-691,1005 L-703,1017 L-710,1025 L-721,1036 L-728,1044 L-739,1055 L-746,1063 L-757,1074 L-764,1082 L-775,1093 L-782,1101 L-793,1112 L-800,1120 L-812,1132 L-819,1140 L-830,1151 L-834,1155 L-834,777 L-827,769 L-811,752 L-799,739 L-784,723 L-770,708 L-758,695 L-743,679 L-734,669 L-723,657 L-722,657 L-721,673 L-709,660 L-697,647 L-685,634 L-673,621 L-659,606 L-648,594 L-636,581 L-624,568 L-612,555 L-600,542 L-588,529 L-576,516 L-564,503 L-550,488 L-539,476 L-527,463 L-515,450 L-503,437 L-491,424 L-479,411 L-467,398 L-455,385 L-443,372 L-429,357 L-418,345 L-406,332 L-394,319 L-382,306 L-370,293 L-358,280 L-346,267 L-334,254 L-322,241 L-308,226 L-297,214 L-285,201 L-273,188 L-261,175 L-249,162 L-237,149 L-236,148 L-150,147 L-114,111 L-106,104 L-60,58 L-52,51 L-5,4 Z " transform="translate(1025.0 150.0)"/></g>
              <g className="ps-mk-para"><path id="ps-art-para" d="M0,0 L305,0 L322,17 L330,24 L349,43 L357,50 L376,69 L384,76 L403,95 L411,102 L429,120 L437,127 L456,146 L464,153 L483,172 L491,179 L510,198 L518,205 L537,224 L545,231 L564,250 L572,257 L591,276 L599,283 L618,302 L626,309 L645,328 L653,335 L672,354 L680,361 L699,380 L707,387 L726,406 L734,413 L753,432 L761,439 L780,458 L788,465 L801,478 L801,479 L471,479 L441,449 L434,441 L369,376 L362,368 L296,302 L289,294 L223,228 L216,220 L150,154 L143,146 L77,80 L70,72 L4,6 Z " transform="translate(462.0 1056.0)"/></g>
              <g className="ps-mk-dotwrap">
                <circle className="ps-mk-dotglow" cx="1501" cy="1126" r="130" fill="url(#ps-dot-glow-grad)" />
                <g className="ps-mk-dot" ref={dotRef}><path id="ps-art-dot" d="M0 0 C17.9 12.3 29.5 28 35.5 49 C40.4 67.9 37.6 87.6 29.3 105 C26.8 110 23.9 114.3 20.4 118.6 C20.1 119.1 19.7 119.5 19.4 119.9 C6.9 135 -9.9 145.3 -29.2 149 C-46.5 151.7 -64 149.4 -79.6 141.6 C-80.1 141.4 -80.6 141.2 -81.1 140.9 C-97.9 132.6 -110.7 118.1 -118.4 101.2 C-126.2 83 -126.9 62.7 -121.3 43.8 C-115.5 26.3 -103.8 10.3 -88.1 0.5 C-60.8 -15.9 -27.4 -17.4 0 0 Z " transform="translate(1544.6 1057.4)"/></g>
              </g>
            </svg>
            <span className="ps-shine" aria-hidden="true" />
            <span className="ps-mk-static" aria-hidden="true" />
          </div>
          <div className="ps-sub">SYSTEM&nbsp;THINKER</div>
        </div>
      </div>

      <div className="ps-under">
        {!ready && (
          <div className="ps-load" aria-hidden="true">
            <div className="ps-load-top">
              <span className="ps-load-label">LOADING</span>
              <span className="ps-load-pct">{pct}</span>
              <span className="ps-load-nums">
                {`SEQ 0${scene + 1}/05 · ${FLOW[scene].name}`}
              </span>
            </div>
            <div className="ps-load-main">
              <span className="ps-load-plus ps-load-plus--l">+</span>
              <div className="ps-load-track">
                <span className="ps-load-fill" style={{ width: `${pct}%` }} />
              </div>
              <span
                className="ps-load-tail"
                style={{ opacity: pct >= 99 ? 1 : 0.22 }}
              />
              <span className="ps-load-plus ps-load-plus--r">+</span>
              <span className="ps-load-deco ps-load-deco--1" />
              <span className="ps-load-deco ps-load-deco--2" />
              <span className="ps-load-deco ps-load-deco--3" />
              <span className="ps-load-deco ps-load-deco--4" />
              <span className="ps-load-deco ps-load-deco--5" />
              <span className="ps-load-deco ps-load-deco--6" />
            </div>
            <div className="ps-load-subrow">
              <span className="ps-load-cap">ANALYZE</span>
              <div className="ps-load-track2">
                <span className="ps-load-fill2" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
        )}

        <div className="ps-cta">
          <button
            ref={buttonRef}
            type="button"
            className="ps-button"
            tabIndex={ready ? 0 : -1}
            onClick={start}
          >
            <span className="ps-button-text">PRESS START</span>
            <span className="ps-button-caret" aria-hidden="true" />
          </button>
          <div className="ps-hint" aria-hidden="true">CLICK OR PRESS ENTER</div>
        </div>
      </div>
    </div>
  );
}
