import { useEffect, useRef } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import SceneChrome from '../common/SceneChrome';

const clamp01 = value => Math.max(0, Math.min(1, value));

const smoothstep = (start, end, value) => {
  if (start === end) return value >= end ? 1 : 0;
  const t = clamp01((value - start) / (end - start));
  return t * t * (3 - 2 * t);
};

const mix = (from, to, progress) =>
  from + (to - from) * progress;

const SCATTER_DESKTOP = [
  [-0.37, -0.26, -7],
  [-0.13, -0.34, 4],
  [0.14, -0.3, -4],
  [0.35, -0.15, 6],
  [0.38, 0.08, -4],
  [0.24, 0.29, 4],
  [0.01, 0.33, -3],
  [-0.24, 0.28, 5],
  [-0.38, 0.07, -5],
  [-0.28, -0.1, 4],
  [0.08, -0.02, -2]
];

const SCATTER_COMPACT = [
  [-0.21, -0.138, -6, 0.72],
  [-0.444, 0.251, -8, 0.76],
  [-0.39, -0.222, -9, 0.76],
  [0.455, -0.191, 7, 0.65],
  [-0.439, -0.008, -13, 0.72],
  [0.286, -0.318, 8, 0.6],
  [-0.34, -0.089, -6, 0.43],
  [-0.004, -0.244, -7, 0.72],
  [0.427, 0.273, 13, 1.06],
  [0.173, -0.169, 7, 0.67],
  [0.227, -0.099, 8, 0.98]
];

export default function ToolWorkbenchIntro({
  tools,
  anchorRefs,
  sceneRef
}) {
  const { t } = useLanguage();
  const wrapRef = useRef(null);
  const stickyRef = useRef(null);
  const cardRefs = useRef([]);
  const titleRef = useRef(null);
  const subtitleRef = useRef(null);
  const hintRef = useRef(null);
  const railRef = useRef(null);
  const progressRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const sticky = stickyRef.current;

    if (!wrap || !sticky) return undefined;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    let rafId = null;
    let lastFlight = -1;

    const paint = () => {
      rafId = null;

      const rect = wrap.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      // One timeline with the fall above: flight starts at the exact
      // moment the About burst fires — this section's top edge (the
      // impact line) crossing the bottom of the viewport — and
      // completes as the line reaches the top of the viewport. The
      // cards scatter as part of the impact itself, not after the
      // workbench has arrived.
      const flight = reduceMotion.matches
        ? 1
        : clamp01(
            (viewportHeight - rect.top) / (viewportHeight * 0.92)
          );

      /* Outside the flight window the scene is static; skip the
         per-card writes until scroll brings it back. */
      if (flight === lastFlight && (rect.bottom < -100 || rect.top > viewportHeight + 100)) return;
      lastFlight = flight;

      const compact =
        window.innerWidth <= 767 ||
        window.matchMedia('(pointer: coarse)').matches;

      const width = sticky.clientWidth;
      const height = sticky.clientHeight;
      const contentWidth = Math.min(width * 0.86, 1320);

      const scatterPoints = compact
        ? SCATTER_COMPACT
        : SCATTER_DESKTOP;

      // The stack starts piled on the impact point — the scene's top
      // edge, the exact line where the About fall ends in its
      // geometric burst — and every card flies straight from the pile
      // to its own scattered position, staggered like the burst's
      // shards and eased out hard so the launch reads as an explosion,
      // not a glide. The visible ToolCards are controlled by
      // ToolsSection and use these anchors as their real source
      // positions; scrolling back up reverses the whole route.
      const impactX = 0;
      const impactY = compact ? -height / 2 + 4 : -height / 2 + 108;

      cardRefs.current.forEach((anchor, index) => {
        if (!anchor) return;

        const scatter = scatterPoints[index] || [0, 0, 0];

        const scatterX = scatter[0] * contentWidth;
        const scatterY = scatter[1] * height;

        // Deterministic per-card jitter so the pile has a little body
        // instead of stacking into a single point.
        const pileX = impactX + ((index % 3) - 1) * 12;
        const pileY = impactY + (Math.floor(index / 3) % 3) * 9;

        const localFlight = clamp01((flight - index * 0.028) / 0.6);
        const flightEase = 1 - Math.pow(1 - localFlight, 3);

        const x = mix(pileX, scatterX, flightEase);
        const y = mix(pileY, scatterY, flightEase);
        const rotation = mix(0, scatter[2], flightEase);
        const scale = mix(
          0.45,
          compact ? (scatter[3] ?? 0.82) : 1,
          flightEase
        );

        anchor.style.transform = `
          translate3d(
            calc(-50% + ${x}px),
            calc(-50% + ${y}px),
            0
          )
          rotate(${rotation}deg)
          scale(${scale})
        `;

        // Expose the exact scene coordinates to the single, portaled ToolCard
        // actor layer. This lets the same card travel from stack -> scatter ->
        // grid and reverse on upward scroll without visual cloning.
        /* Attribute writes only when the value actually moved:
           66 dataset writes per frame churn style recalc. */
        const ds = anchor.dataset;
        const nx = Math.round(x * 2) / 2;
        const ny = Math.round(y * 2) / 2;
        if (ds.actorX !== String(nx)) ds.actorX = String(nx);
        if (ds.actorY !== String(ny)) ds.actorY = String(ny);
        const nr = Math.round(rotation * 10) / 10;
        if (ds.actorRotation !== String(nr)) ds.actorRotation = String(nr);
        const ns = Math.round(scale * 1000) / 1000;
        if (ds.actorScale !== String(ns)) ds.actorScale = String(ns);
        const nsp = Math.round(flightEase * 1000) / 1000;
        if (ds.actorSpread !== String(nsp)) ds.actorSpread = String(nsp);
        const ni = Math.round(clamp01(localFlight / (compact ? 0.12 : 0.3)) * 1000) / 1000;
        if (ds.actorImpact !== String(ni)) ds.actorImpact = String(ni);
      });

      const copyIn = smoothstep(0.3, 0.75, flight);

      if (titleRef.current) {
        titleRef.current.style.opacity = String(copyIn);
        titleRef.current.style.transform = `
          translate3d(0, ${mix(22, 0, copyIn)}px, 0)
          scale(${mix(0.9, 1, copyIn)})
        `;
      }

      if (subtitleRef.current) {
        subtitleRef.current.style.opacity = String(copyIn * 0.72);
      }

      if (hintRef.current) {
        hintRef.current.style.opacity = String(
          1 - smoothstep(0.5, 0.8, flight)
        );
      }

      const scattered = flight >= 0.9;
      wrap.classList.toggle('is-scattered', scattered);

      if (railRef.current) {
        railRef.current.style.transform = `scaleX(${flight})`;
      }

      if (progressRef.current) {
        progressRef.current.textContent = `${String(
          Math.round(flight * 100)
        ).padStart(2, '0')}%`;
      }
    };

    const requestPaint = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(paint);
    };

    paint();

    window.addEventListener('scroll', requestPaint, {
      passive: true
    });
    window.addEventListener('resize', requestPaint);
    reduceMotion.addEventListener('change', requestPaint);

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }

      window.removeEventListener('scroll', requestPaint);
      window.removeEventListener('resize', requestPaint);
      reduceMotion.removeEventListener('change', requestPaint);
    };
  }, [tools.length]);

  return (
    <div ref={wrapRef} className="workbench-intro" aria-hidden="true">
      <div
        ref={node => {
          stickyRef.current = node;
          if (sceneRef) sceneRef.current = node;
        }}
        className="workbench-intro-sticky"
      >
        <SceneChrome
          index="02"
          label={t('toolsChromeLabel')}
          meta={t('toolsChromeMeta')}
        />

        <div className="workbench-intro-grid" />
        <div className="workbench-intro-glow" />

        <div className="workbench-intro-copy">
          <span className="workbench-intro-kicker">
            {t('toolsKicker')}
          </span>

          <h2 ref={titleRef} className="workbench-intro-title">
            {t('toolsTitleA')} <span>{t('toolsTitleB')}</span>
          </h2>

          <p ref={subtitleRef} className="workbench-intro-subtitle">
            {t('toolsSubtitle')}
          </p>
        </div>

        <div className="workbench-intro-cards">
          {tools.map((tool, index) => (
            <div
              key={tool.id}
              ref={node => {
                cardRefs.current[index] = node;

                if (anchorRefs) {
                  anchorRefs.current[tool.id] = node;
                }
              }}
              className="workbench-intro-card-anchor"
              data-tool-id={tool.id}
            />
          ))}
        </div>

        <div ref={hintRef} className="workbench-intro-hint">
          <span>Scroll to unpack the stack</span>
          <i className="bi bi-arrow-down" />
        </div>

        <div className="workbench-intro-progress">
          <span className="workbench-intro-progress-track">
            <span ref={railRef} />
          </span>
          <span ref={progressRef}>00%</span>
        </div>
      </div>
    </div>
  );
}
