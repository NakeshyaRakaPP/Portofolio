import { useCallback, useEffect, useRef, useState } from 'react';
import { shouldShowStartGate, signalStartPressed } from '../Hero/heroBuildShared';
import { unlockHeroSounds, soundStart } from '../Hero/heroSounds';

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
 *   REVEAL  — the construction of the logo itself: a ring
 *             draws around the seed, the seed flies to
 *             become the period, the letters slam in
 *             staggered, the tagline tracks in after.
 *   SETTLE  — the lockup holds, calm; PRESS START rises.
 *
 * A press during the build jumps straight to the lockup
 * (opener convention); a press on the lockup enters.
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
  const startRef = useRef(0);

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

  useEffect(() => {
    if (ready) buttonRef.current?.focus({ preventScroll: true });
  }, [ready]);

  const start = useCallback(() => {
    if (phase !== 'idle') return;
    if (!reveal) {
      /* First press during the build: skip to the lockup. */
      jumpToReveal();
      return;
    }
    unlockHeroSounds().then(() => soundStart());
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
      <div className="ps-corner ps-corner--br" aria-hidden="true">SOUND STARTS WITH YOU</div>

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
          <div className="ps-lockup">
            <svg className="ps-lock-svg" viewBox="0 0 250 250" aria-hidden="true">
              <circle className="ps-lock-ring" cx="125" cy="125" r="112" />
              <circle className="ps-lock-ring ps-lock-ring--ghost" cx="125" cy="125" r="121" />
            </svg>
            <div className="ps-logo">
              <span className="ps-ch" style={{ '--i': 0 }}>R</span>
              <span className="ps-ch" style={{ '--i': 1 }}>A</span>
              <span className="ps-ch" style={{ '--i': 2 }}>K</span>
              <span className="ps-ch" style={{ '--i': 3 }}>A</span>
              <span className="ps-logo-dot" ref={dotRef}>.</span>
            </div>
            <span className="ps-shine" aria-hidden="true" />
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
