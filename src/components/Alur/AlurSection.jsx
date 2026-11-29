import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import SceneChrome from '../common/SceneChrome';
import alurShot1 from '../../img/case/alur-1.webp';
import alurPoster from '../../img/thumbnail-alur.webp';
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

const featureSprites = [nodeFilter, nodeSplit, tokenRed];

const flowStrip = [
  [nodeInput, 'Input'],
  [nodeFilter, 'Filter'],
  [nodeSplit, 'Split'],
  [nodeOutput, 'Output']
];

const shotImages = [alurShot1, alurShot2, alurShot3, alurShot4];

const worldAssets = [
  ['01', 'The Bakery', world1Bg, world1Filter],
  ['02', 'The Parcel Hub', world2Bg, world2Filter],
  ['03', 'The Warehouse', world3Bg, world3Filter],
  ['04', 'The Assembly Plant', world4Bg, world4Filter],
  ['05', 'The Airport', world5Bg, world5Filter]
];

const specValues = ['24', '5', '23', '3'];

export default function AlurSection() {
  const { t } = useLanguage();
  const features = featureSprites.map((sprite, i) => [
    sprite,
    t(`alurFeat${i + 1}Title`),
    t(`alurFeat${i + 1}Body`)
  ]);
  const shots = shotImages.map((src, i) => [src, t(`alurShot${i + 1}`)]);
  const worlds = worldAssets.map(([number, name, bg, sprite], i) => [
    number,
    name,
    t(`alurWorld${i + 1}`),
    i === 0 ? t('alurWorldDemo') : t('alurWorldFull'),
    bg,
    sprite
  ]);
  const specs = specValues.map((value, i) => [
    value,
    t(['alurSpecLevels', 'alurSpecWorlds', 'alurSpecConcepts', 'alurSpecHere'][i])
  ]);
  const frameRef = useRef(null);
  const gameRef = useRef(null);
  const observerRef = useRef(null);
  const mergedCleanupRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const videoRef = useRef(null);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  );

  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)');
    const onChange = event => setIsMobile(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  // Mobile shows a gameplay video instead of the playable demo:
  // the game is a landscape board, so on a portrait phone the
  // embed plays badly. The video only runs while visible.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) video.play().catch(() => {});
          else video.pause();
        });
      },
      { threshold: 0.35 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, [isMobile]);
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
        label={t('alurChromeLabel')}
        meta={t('alurChromeMeta')}
      />

      <div className="container">
        <header className="alur-hero reveal in-up" data-delay="0">
          <span className="alur-hero-badge">
            <span className="alur-frame-dot" aria-hidden="true" />
            {t('alurBadge')}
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
{isMobile ? t('alurPitchMobile') : t('alurPitch')}
          </p>
          <div className="alur-genre-row" aria-label="Game details">
            <span>{t('alurChip1')}</span>
            <span>{t('alurChip2')}</span>
            <span>{t('alurChip3')}</span>
            <span>{t('alurChip4')}</span>
          </div>
          <div className="alur-hero-cta">
            <a className="alur-cta alur-cta-primary" href={FULL_GAME_URL} target="_blank" rel="noreferrer">
              {t('alurPlayFull')} <i className="bi bi-play-fill" aria-hidden="true" />
            </a>
            <a className="alur-cta" href="case-study-alur.html">
              {t('alurCaseStudy')} <i className="bi bi-arrow-up-right" aria-hidden="true" />
            </a>
          </div>
        </header>

        {/* Mobile: frame demo/video ditahan dulu sampai ada referensi
            video yang cocok; desktop tetap playable seperti semula. */}
        {!isMobile && (
        <div className="alur-frame reveal in-up" data-delay="100" ref={frameRef}>
          <div className="alur-frame-bar">
            <div className="alur-frame-title">
              <img className="alur-frame-logo" src={alurLogo} alt="" aria-hidden="true" loading="lazy" />
              <span>{isMobile ? t('alurFrameLabelMobile') : t('alurFrameLabel')}</span>
              {!isMobile && <span className="alur-frame-sub">{t('alurFrameSub')}</span>}
            </div>
            <div className="alur-frame-actions">
              {!isMobile && (
                <button type="button" className="alur-frame-fullscreen" onClick={toggleFullscreen}>
                  {isFullscreen ? t('alurExitFullscreen') : t('alurFullscreen')} <i className="bi bi-arrows-fullscreen" aria-hidden="true" />
                </button>
              )}
              <a href={FULL_GAME_URL} target="_blank" rel="noreferrer">
                {t('alurFullGame')} <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
              </a>
              <a href="case-study-alur.html">
                {t('alurCaseStudy')} <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="alur-frame-stage">
            {isMobile ? (
              <video
                ref={videoRef}
                className="alur-frame-video"
                src={`${import.meta.env.BASE_URL}videos/alur-demo.mp4`}
                poster={alurPoster}
                muted
                loop
                playsInline
                preload="metadata"
                aria-label="ALUR gameplay video"
              />
            ) : (
              <>
            {!loaded && (
              <div className="alur-frame-loading" role="status">
                <span className="alur-frame-spinner" aria-hidden="true" />
                <span>{t('alurLoading')}</span>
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
              </>
            )}
          </div>
          {!isMobile && <p className="alur-frame-hint">{t('alurPhoneHint')}</p>}
        </div>
        )}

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
            <span>{t('alurShotsTitle')}</span>
            <span>{t('alurShotsSub')}</span>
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
            <span>{t('alurWorldsTitle')}</span>
            <span>{t('alurWorldsSub')}</span>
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
            {t('alurCtaPlay')} <i className="bi bi-play-fill" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
