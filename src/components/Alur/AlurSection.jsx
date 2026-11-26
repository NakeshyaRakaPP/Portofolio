import { useCallback, useEffect, useRef, useState } from 'react';
import SceneChrome from '../common/SceneChrome';
import alurShot1 from '../../img/case/alur-1.webp';
import alurShot2 from '../../img/case/alur-2.webp';
import alurShot3 from '../../img/case/alur-3.webp';
import alurShot4 from '../../img/case/alur-4.webp';
import alurLogo from '../../img/alur/logo.png';
import pioWave from '../../img/alur/pio-wave.png';
import pioCheer from '../../img/alur/pio-cheer.png';
import nodeInput from '../../img/alur/node-input.png';
import nodeFilter from '../../img/alur/node-filter.png';
import nodeSplit from '../../img/alur/node-split.png';
import nodeOutput from '../../img/alur/node-output.png';
import tokenRed from '../../img/alur/token-red.png';
import tokenBlue from '../../img/alur/token-blue.png';
import tokenGreen from '../../img/alur/token-green.png';
import world1Bg from '../../img/alur/world1-bg.webp';
import world2Bg from '../../img/alur/world2-bg.webp';
import world3Bg from '../../img/alur/world3-bg.webp';
import world4Bg from '../../img/alur/world4-bg.webp';
import world5Bg from '../../img/alur/world5-bg.webp';
import world1Filter from '../../img/alur/world1-filter.png';
import world2Filter from '../../img/alur/world2-filter.png';
import world3Filter from '../../img/alur/world3-filter.png';
import world4Filter from '../../img/alur/world4-filter.png';
import world5Filter from '../../img/alur/world5-filter.png';
import '../../styles/alur-section.css';

const FULL_GAME_URL = 'https://nakeshyarakaPP.github.io/alur/';
const DEMO_URL = `${import.meta.env.BASE_URL}alur-demo/index.html`;

const features = [
  [nodeFilter, 'Place machines', 'Filters, splitters, buffers, sorters, mergers — every machine changes what the flow becomes.'],
  [nodeSplit, 'Connect belts', 'Route tokens with no collisions and no wasted space. One port, one colour, clean lines.'],
  [tokenRed, 'Run the flow', 'Hit the target output exactly. Clean systems earn three stars; leaks cap the score.']
];

const flowStrip = [
  [nodeInput, 'Input'],
  [nodeFilter, 'Filter'],
  [nodeSplit, 'Split'],
  [nodeOutput, 'Output']
];

const shots = [
  [alurShot1, 'Title screen'],
  [alurShot2, 'Gameplay — Level 1'],
  [alurShot3, 'Systems Notes'],
  [alurShot4, 'Level select']
];

const worlds = [
  ['01', 'The Bakery', 'Validation', 'Demo', world1Bg, world1Filter],
  ['02', 'The Parcel Hub', 'Routing', 'Full game', world2Bg, world2Filter],
  ['03', 'The Warehouse', 'Queues & stock', 'Full game', world3Bg, world3Filter],
  ['04', 'The Assembly Plant', 'Balanced inputs', 'Full game', world4Bg, world4Filter],
  ['05', 'The Airport', 'The full system', 'Full game', world5Bg, world5Filter]
];

const specs = [
  ['24', 'Levels'],
  ['5', 'Worlds'],
  ['23', 'Systems concepts'],
  ['3', 'Playable here']
];

export default function AlurSection() {
  const frameRef = useRef(null);
  const gameRef = useRef(null);
  const observerRef = useRef(null);
  const mergedCleanupRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [frameHeight, setFrameHeight] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fitFrame = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    try {
      const doc = game.contentDocument;
      if (!doc) return;
      const height = Math.max(
        doc.documentElement?.scrollHeight || 0,
        doc.body?.scrollHeight || 0
      );
      if (height > 0) setFrameHeight(Math.max(560, height));
    } catch {
      // Cross-origin or not ready yet: keep the CSS fallback height.
    }
  }, []);

  const handleLoad = useCallback(() => {
    setLoaded(true);
    fitFrame();
    const game = gameRef.current;
    try {
      const doc = game?.contentDocument;
      const win = game?.contentWindow;
      if (doc?.body && 'ResizeObserver' in window) {
        observerRef.current?.disconnect();
        observerRef.current = new ResizeObserver(fitFrame);
        observerRef.current.observe(doc.body);
      }
      win?.addEventListener('resize', fitFrame);

      // Merge the embedded game with the page: wheel input scrolls the
      // portfolio (the game itself never uses the wheel), touch scroll
      // chains to the page, and the portfolio cursor follows the pointer
      // inside the frame instead of freezing at its edge.
      if (doc && win) {
        doc.documentElement.style.overscrollBehavior = 'auto';
        if (doc.body) doc.body.style.overscrollBehavior = 'auto';

        if (document.body.classList.contains('custom-cursor-active')) {
          const style = doc.createElement('style');
          style.textContent = 'html, body, body * { cursor: none !important; }';
          doc.head?.appendChild(style);
        }

        const onWheel = event => {
          event.preventDefault();
          window.dispatchEvent(new WheelEvent('wheel', {
            deltaX: event.deltaX,
            deltaY: event.deltaY,
            deltaMode: event.deltaMode,
            bubbles: true,
            cancelable: true
          }));
        };

        const setCursorHover = active => {
          document.querySelector('.cursor-dot')?.classList.toggle('cursor-hover', active);
          document.querySelector('.cursor-outline')?.classList.toggle('cursor-hover', active);
        };

        const onPointerMove = event => {
          const rect = game.getBoundingClientRect();
          window.dispatchEvent(new MouseEvent('mousemove', {
            clientX: rect.left + event.clientX,
            clientY: rect.top + event.clientY,
            bubbles: true
          }));
          setCursorHover(Boolean(event.target?.closest?.('button, a, [role="button"]')));
        };

        const onMouseLeave = () => setCursorHover(false);

        win.addEventListener('wheel', onWheel, { passive: false });
        // pointermove (capture) is the reliable channel: the game cancels
        // pointerdown when a belt drag starts, which suppresses the
        // compatibility mousemove stream for the whole drag — forwarding
        // mousemove alone left the portfolio cursor frozen on the machine
        // while the belt trail kept moving.
        win.addEventListener('pointermove', onPointerMove, { passive: true, capture: true });
        win.addEventListener('mousemove', onPointerMove, { passive: true });
        win.addEventListener('mouseleave', onMouseLeave);
        mergedCleanupRef.current = () => {
          win.removeEventListener('wheel', onWheel);
          win.removeEventListener('pointermove', onPointerMove, { capture: true });
          win.removeEventListener('mousemove', onPointerMove);
          win.removeEventListener('mouseleave', onMouseLeave);
          setCursorHover(false);
        };
      }
    } catch {
      // Same-origin in production; fallback height still applies.
    }
  }, [fitFrame]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      window.setTimeout(fitFrame, 120);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      observerRef.current?.disconnect();
      mergedCleanupRef.current?.();
    };
  }, [fitFrame]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await frameRef.current?.requestFullscreen();
      try {
        await window.screen?.orientation?.lock?.('landscape');
      } catch {
        // Orientation lock is best-effort; fullscreen still applies.
      }
    } catch {
      // Fullscreen unavailable: the fitted frame remains playable inline.
    }
  }, []);

  return (
    <section id="playground" className="alur-section scene-section scene-alur">
      <SceneChrome
        index="04"
        label="PLAYABLE SYSTEM"
        meta="ALUR DEMO"
      />

      <div className="container">
        <header className="alur-hero reveal in-up" data-delay="0">
          <span className="alur-hero-badge">
            <span className="alur-frame-dot" aria-hidden="true" />
            Featured game — playable demo
          </span>
          <h2 className="alur-hero-title">
            <img className="alur-hero-logo" src={alurLogo} alt="ALUR" loading="lazy" />
          </h2>
          <img className="alur-hero-pio" src={pioWave} alt="" aria-hidden="true" loading="lazy" />
          <p className="alur-hero-tagline">Place machines. Connect belts. Run the flow.</p>
          <div className="alur-flow-strip" aria-hidden="true">
            {flowStrip.map(([src, label], index) => (
              <span className="alur-flow-step" key={label}>
                <img src={src} alt="" loading="lazy" />
                <span>{label}</span>
                {index < flowStrip.length - 1 && <span className="alur-flow-arrow">▸</span>}
              </span>
            ))}
            <span className="alur-flow-tokens">
              <img src={tokenRed} alt="" loading="lazy" />
              <img src={tokenBlue} alt="" loading="lazy" />
              <img src={tokenGreen} alt="" loading="lazy" />
            </span>
          </div>
          <p className="alur-hero-pitch">
            A system-flow puzzle about turning what comes in into what must come out.
            Build the line, watch the tokens run, and learn the real system behind every level —
            from a bakery queue to an airport floor. The first 3 levels run right here.
          </p>
          <div className="alur-genre-row" aria-label="Game details">
            <span>System-flow puzzle</span>
            <span>Educational</span>
            <span>Plays in browser</span>
            <span>No install</span>
          </div>
          <div className="alur-hero-cta">
            <a className="alur-cta alur-cta-primary" href={FULL_GAME_URL} target="_blank" rel="noreferrer">
              Play Full Game <i className="bi bi-play-fill" aria-hidden="true" />
            </a>
            <a className="alur-cta" href="case-study-alur.html">
              Case Study <i className="bi bi-arrow-up-right" aria-hidden="true" />
            </a>
          </div>
        </header>

        <div className="alur-frame reveal in-up" data-delay="100" ref={frameRef}>
          <div className="alur-frame-bar">
            <div className="alur-frame-title">
              <img className="alur-frame-logo" src={alurLogo} alt="" aria-hidden="true" loading="lazy" />
              <span>ALUR — 3-level demo</span>
              <span className="alur-frame-sub">Starts at Level 1 with Pio&apos;s tutorial</span>
            </div>
            <div className="alur-frame-actions">
              <button type="button" className="alur-frame-fullscreen" onClick={toggleFullscreen}>
                {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'} <i className="bi bi-arrows-fullscreen" aria-hidden="true" />
              </button>
              <a href={FULL_GAME_URL} target="_blank" rel="noreferrer">
                Full Game <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
              </a>
              <a href="case-study-alur.html">
                Case Study <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="alur-frame-stage">
            {!loaded && (
              <div className="alur-frame-loading" role="status">
                <span className="alur-frame-spinner" aria-hidden="true" />
                <span>Loading the demo…</span>
              </div>
            )}
            <iframe
              ref={gameRef}
              className="alur-frame-game"
              src={DEMO_URL}
              title="ALUR — playable 3-level demo"
              loading="lazy"
              allow="fullscreen"
              allowFullScreen
              onLoad={handleLoad}
              style={!isFullscreen && frameHeight ? { height: `${frameHeight}px` } : undefined}
            />
          </div>
          <p className="alur-frame-hint">On phones, fullscreen landscape gives the board the most room.</p>
        </div>

        <div className="alur-features reveal in-up" data-delay="0">
          {features.map(([sprite, title, text]) => (
            <article className="alur-feature" key={title}>
              <span className="alur-feature-icon"><img src={sprite} alt="" aria-hidden="true" loading="lazy" /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>

        <div className="alur-shots reveal in-up" data-delay="100">
          <div className="alur-panel-head">
            <span>Screenshots</span>
            <span>From the live build</span>
          </div>
          <div className="alur-shots-grid">
            {shots.map(([src, caption]) => (
              <figure className="alur-shot" key={caption}>
                <img src={src} alt={`ALUR — ${caption}`} loading="lazy" />
                <figcaption>{caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div className="alur-worlds reveal in-up" data-delay="0">
          <div className="alur-panel-head">
            <span>Five worlds</span>
            <span>Every level is a real system</span>
          </div>
          <div className="alur-worlds-grid">
            {worlds.map(([number, name, concept, state, bg, sprite]) => (
              <article className={`alur-world${state === 'Demo' ? ' is-demo' : ''}`} key={number}>
                <span className="alur-world-art">
                  <img className="alur-world-bg" src={bg} alt="" aria-hidden="true" loading="lazy" />
                  <img className="alur-world-sprite" src={sprite} alt="" aria-hidden="true" loading="lazy" />
                </span>
                <span className="alur-world-number">World {number}</span>
                <h3>{name}</h3>
                <p>{concept}</p>
                <span className="alur-world-state">
                  {state === 'Demo' ? <i className="bi bi-play-fill" aria-hidden="true" /> : <i className="bi bi-lock-fill" aria-hidden="true" />}
                  {state === 'Demo' ? 'Playable here' : 'Full game'}
                </span>
              </article>
            ))}
          </div>
        </div>

        <div className="alur-specs reveal in-up" data-delay="100">
          {specs.map(([value, label]) => (
            <div className="alur-spec" key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
          <a className="alur-cta alur-cta-primary alur-specs-cta" href={FULL_GAME_URL} target="_blank" rel="noreferrer">
            <img className="alur-specs-pio" src={pioCheer} alt="" aria-hidden="true" loading="lazy" />
            Continue in Full Game <i className="bi bi-play-fill" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
