import { useLanguage } from '../../i18n/LanguageContext';
import { useEffect, useRef } from 'react';
import SceneChrome from '../common/SceneChrome';
import poseStandImg from '../../img/fall/pose-stand.png';
import poseTipImg from '../../img/fall/pose-tip.png';
import poseFallImg from '../../img/fall/pose-fall.png';
import poseFall2Img from '../../img/fall/pose-fall2.png';
import '../../styles/about-scroll.css';

/*
 * About — "The Fall".
 * A scroll-driven fall through a faceted canyon: the figure appears at
 * the bottom of the screen, tips into a free-fall past three stations
 * (Who / Method / Why me) whose copy lights up word by word, and
 * impacts the boundary to the Workbench section with a burst of
 * geometric shards.
 * All motion is computed directly from scroll position (no timers), the
 * same engine as the approved standalone proof.
 */

const smooth = t => t * t * (3 - 2 * t);
const clamp01 = v => Math.min(1, Math.max(0, v));
const ss = (a, b, p) => smooth(clamp01((p - a) / (b - a)));

const keyframeTrack = keys => p => {
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1][0]) i += 1;
  const A = keys[i];
  const B = keys[i + 1];
  const t = smooth(clamp01((p - A[0]) / (B[0] - A[0])));
  return A[1] + (B[1] - A[1]) * t;
};

const scaleAt = keyframeTrack([[0, 1], [1, 1]]);
const rotateAt = keyframeTrack([
  [0, 0], [0.20, 0], [0.32, 3], [0.50, -3],
  [0.70, 2.5], [0.86, -2], [0.94, 0], [1, 0]
]);

const SHARD_COLORS = ['#3A465C', '#46536C', '#5A6B8A', '#2C3646', '#6E7FA0'];
const SHARD_CLIPS = [
  'polygon(50% 0, 100% 100%, 0 100%)',
  'polygon(0 0, 100% 22%, 62% 100%)',
  'polygon(18% 0, 100% 55%, 30% 100%, 0 60%)'
];

export default function AboutScroll() {
  const { t } = useLanguage();
  const renderPara = (text, strong) => {
    if (!strong || !text.includes(strong)) return text;
    const [before, after] = text.split(strong);
    return (<>{before}<strong>{strong}</strong>{after}</>);
  };
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const doc = root.querySelector('[data-doc]');
    const seg = root.querySelector('[data-entry-seg]');
    const entry = root.querySelector('.fall-entry');
    const entryInner = root.querySelector('.fall-entry-inner');
    const figure = root.querySelector('[data-figure]');
    const halo = root.querySelector('.fall-halo');
    const shaft = root.querySelector('[data-shaft]');
    const washAmber = root.querySelector('[data-wash="amber"]');
    const washSlate = root.querySelector('[data-wash="slate"]');
    const walls = Array.from(root.querySelectorAll('[data-wall]'));
    const tags = Array.from(root.querySelectorAll('[data-ftag]'));
    const ghosts = Array.from(root.querySelectorAll('[data-ghost]'));
    const cta = root.querySelector('[data-cta]');
    const burstBox = root.querySelector('[data-burst]');
    const streakBox = root.querySelector('[data-streaks]');
    const poses = {
      stand: root.querySelector('[data-pose="stand"]'),
      tip: root.querySelector('[data-pose="tip"]'),
      fall: root.querySelector('[data-pose="fall"]'),
      fall2: root.querySelector('[data-pose="fall2"]')
    };

    /* Split station copy into word spans for the word-by-word lighting. */
    const paras = Array.from(root.querySelectorAll('[data-words]')).map(para => {
      const words = [];
      if (para.dataset.split !== 'done') {
        para.dataset.split = 'done';
        Array.from(para.childNodes).forEach(node => {
          if (node.nodeType === 3) {
            const frag = document.createDocumentFragment();
            node.textContent.split(/(\s+)/).forEach(part => {
              if (!part) return;
              if (/^\s+$/.test(part)) {
                frag.appendChild(document.createTextNode(' '));
                return;
              }
              const s = document.createElement('span');
              s.className = 'fall-w';
              s.textContent = part;
              frag.appendChild(s);
              words.push(s);
            });
            para.replaceChild(frag, node);
          } else if (node.nodeType === 1) {
            node.classList.add('fall-w');
            words.push(node);
          }
        });
      }
      const station = para.closest('.fall-station');
      return {
        el: para,
        words,
        lit: -1,
        chips: station
          ? Array.from(station.querySelectorAll('.fall-chip'))
          : []
      };
    });

    /* Impact burst: faceted shards + two shockwave diamonds. */
    const shards = [];
    const shocks = [];
    for (let si = 0; si < 22; si += 1) {
      const sh = document.createElement('div');
      sh.className = 'fall-shard';
      const size = 13 + ((si * 29) % 42);
      sh.style.width = `${size}px`;
      sh.style.height = `${Math.round(size * (0.55 + ((si * 13) % 40) / 100))}px`;
      sh.style.background = si % 9 === 4 ? '#FFB800' : SHARD_COLORS[si % 5];
      sh.style.clipPath = SHARD_CLIPS[si % 3];
      burstBox.appendChild(sh);
      shards.push({
        el: sh,
        a: (-82 + 164 * (((si * 618) % 100) / 100)) * Math.PI / 180,
        d: 170 + ((si * 67) % 390),
        r: ((si * 47) % 160) - 80,
        dl: (si % 6) * 0.045
      });
    }
    for (let ki = 0; ki < 2; ki += 1) {
      const sk = document.createElement('div');
      sk.className = 'fall-shock';
      burstBox.appendChild(sk);
      shocks.push(sk);
    }

    /* Wind streaks that rush past while the figure is falling. */
    const streaks = [];
    for (let si = 0; si < 12; si += 1) {
      const sd = document.createElement('div');
      sd.className = 'fall-streak';
      sd.style.left = `${8 + Math.random() * 84}vw`;
      streakBox.appendChild(sd);
      streaks.push({ el: sd, off: Math.random(), sp: 0.9 + Math.random() * 1.5 });
    }

    const cleanupNodes = () => {
      burstBox.replaceChildren();
      streakBox.replaceChildren();
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('fall-static');
      paras.forEach(pr => pr.words.forEach(w => w.classList.add('lit')));
      return cleanupNodes;
    }

    let ticking = false;
    let lastSc = -1;

    /* Geometry is measured once (and on resize), never per frame:
       per-frame getBoundingClientRect calls interleaved with style
       writes force repeated layout on phones and make the fall
       stutter. Viewport-relative tops are derived from cached
       document-absolute positions minus scrollY. */
    let geo = null;
    function measure() {
      const sy = window.scrollY;
      const absTop = el => el.getBoundingClientRect().top + sy;
      geo = {
        docTopAbs: absTop(doc),
        docH: doc.offsetHeight,
        dwell: seg && entry
          ? Math.max(seg.offsetHeight - entry.offsetHeight, 0)
          : 0,
        figH: figure.offsetHeight || 340,
        paraTops: paras.map(pr => absTop(pr.el)),
        tagTops: tags.map(t => absTop(t)),
        ghostSecs: ghosts.map(g => {
          const r = g.parentElement.getBoundingClientRect();
          return { top: r.top + sy, height: r.height };
        }),
        ctaTop: cta ? absTop(cta) : 0
      };
    }
    measure();

    let wasInRange = true;
    let lastScrollY = -1;
    function update() {
      ticking = false;
      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      /* Far outside the section there is nothing to paint; run
         once more on exit so the fixed layers hide, then stop. */
      const inRange =
        scrollY + vh > geo.docTopAbs - 300 &&
        scrollY < geo.docTopAbs + geo.docH + 300;
      if (!inRange && !wasInRange) return;
      wasInRange = inRange;
      if (scrollY === lastScrollY) return;
      lastScrollY = scrollY;
      const docTopAbs = geo.docTopAbs;
      const docH = geo.docH;
      const docRectTop = docTopAbs - scrollY;
      const docRectBottom = docRectTop + docH;
      /* The entry dwells (sticky) for the first stretch of the doc;
         the fall's progress only starts once that dwell is spent, so
         every beat below keeps its approved pacing. */
      const dwell = geo.dwell;
      const max = docH - dwell - vh;
      const p = max > 0 ? clamp01((scrollY - docTopAbs - dwell) / max) : 0;
      /* Entry staging progress: 0 while the entry stage pins,
         1 when its dwell is spent and the fall takes over. */
      const e = dwell > 0 ? clamp01((scrollY - docTopAbs) / dwell) : 1;

      /* Fixed world layers must never leak past this section. */
      const presIn = clamp01((vh - docRectTop) / (vh * 0.25));
      const presOut = docRectBottom < -40 ? 0 : 1 - ss(0.94, 1.0, p);

      /* ---- entry staging: the opening copy fades in alone and
         rides the pinned stage; the figure then appears at the
         bottom of the screen; the pose swaps during a held
         beat; then he tips into the fall ---- */
      if (entryInner) {
        const txtIn = ss(0.03, 0.16, e);
        entryInner.style.opacity = String(txtIn);
        entryInner.style.transform =
          `translateY(${((1 - txtIn) * 16).toFixed(1)}px)`;
      }
      const figIn = ss(0.34, 0.48, e);
      if (halo) halo.style.opacity = String(figIn);

      /* ---- the fall ---- */
      const figH = geo.figH;
      /* The figure stands on the bottom edge of the screen
         itself: while the entry stage is pinned, his feet line
         sits at a fixed offset from the viewport's bottom edge,
         so in document coordinates it travels with the scroll
         until the stage releases, then stays where it was. */
      const ledgeAbs = docTopAbs + vh - 56
        + Math.min(Math.max(scrollY - docTopAbs, 0), dwell);
      const groundAbs = docTopAbs + docH + 30;
      const d = smooth(clamp01((p - 0.01) / 0.08));   /* detach factor */
      const l = smooth(clamp01((p - 0.90) / 0.10));   /* landing factor */
      const feetAbs = ledgeAbs * (1 - d) + (scrollY + vh * 0.66) * d;
      const feet = feetAbs * (1 - l) + groundAbs * l - docTopAbs;
      const sc = scaleAt(p) * (window.innerWidth < 821 ? 0.8 : 1);
      figure.style.transform =
        `translate(0px, ${feet - figH}px) rotate(${rotateAt(p)}deg)`;

      let wS;
      let wT;
      let wF;
      let wF2;
      if (e < 1) {
        /* Entry staging drives the poses: stand, then swap to the
           wide pose during the held beat. The fall poses stay out
           of the pinned stage entirely. */
        wS = 1 - ss(0.56, 0.66, e);
        wT = ss(0.56, 0.66, e);
        wF = 0;
        wF2 = 0;
      } else {
        /* The top-down fall pose only enters once the fall is
           actually moving: the wide pose hands over to it while
           the figure detaches, so he is never caught in a dive
           pose standing still. The tumbling pose follows after
           a stretch of scrolling. */
        wS = 0;
        wT = 1 - ss(0.0, 0.06, p);
        wF = ss(0.0, 0.06, p) * (1 - ss(0.05, 0.16, p));
        wF2 = ss(0.05, 0.16, p) * (1 - ss(0.955, 0.995, p));
      }
      poses.stand.style.opacity = String(wS * figIn);
      poses.tip.style.opacity = String(wT * figIn);
      poses.fall.style.opacity = String(wF * figIn);
      poses.fall2.style.opacity = String(wF2 * figIn);
      if (Math.abs(sc - lastSc) > 0.004) {
        lastSc = sc;
        poses.stand.style.width = `${70 * sc}px`;
        poses.tip.style.width = `${210 * sc}px`;
        poses.fall.style.width = `${210 * sc}px`;
        poses.fall2.style.width = `${110 * sc}px`;
      }

      /* ---- impact burst at the section boundary ---- */
      const bp = clamp01((scrollY - (docTopAbs + docH - vh - vh * 0.05)) / vh);
      shards.forEach(sq => {
        const bt = clamp01((bp - sq.dl) / Math.max(0.25, 1 - sq.dl));
        const be = 1 - Math.pow(1 - bt, 3);
        const bx = Math.sin(sq.a) * sq.d * be;
        const by = -Math.cos(sq.a) * sq.d * be + 60 * bt * bt;
        sq.el.style.transform =
          `translate(${bx}px, ${by}px) rotate(${sq.r * be}deg)`;
        sq.el.style.opacity = String(
          bt <= 0 ? 0
            : bt < 0.1 ? bt / 0.1
            : bt < 0.62 ? 1
            : Math.max(0, 1 - (bt - 0.62) / 0.38)
        );
      });
      shocks.forEach((sk, kj) => {
        const kt = clamp01(bp * 1.3 - kj * 0.22);
        const ks = 0.3 + kt * 3.4;
        sk.style.transform = `rotate(45deg) scale(${ks}, ${ks * 0.42})`;
        sk.style.opacity = String((1 - kt) * 0.55 * (kt > 0 ? 1 : 0));
      });

      /* ---- world: walls open + rush, shaft, streaks ---- */
      const open = smooth(clamp01((p - 0.07) / 0.09));
      walls.forEach(w => {
        const far = w.getAttribute('data-wall') === 'far';
        const sp = far ? 5 : 10;
        const inw = (1 - open) * (far ? 5 : 8);
        const right = w.getAttribute('data-side') === 'r';
        const base = right ? 'scaleX(-1) ' : '';
        const side = right ? inw : -inw;
        w.style.opacity = String(open * 0.88 * presOut);
        w.style.transform = `${base}translate(${side}vw, ${-p * sp}vh)`;
      });
      shaft.style.opacity = String(open * (0.55 + 0.45 * d) * presOut);
      const fallSpeed = Math.max(d * (1 - l), 0);
      streaks.forEach(st => {
        const y = ((p * st.sp * 2.6 + st.off) % 1.25) - 0.15;
        st.el.style.transform = `translate3d(0, ${y * 100}vh, 0)`;
        st.el.style.opacity = String(fallSpeed * 0.75 * presOut);
      });
      tags.forEach((t, ti) => {
        t.classList.toggle('is-on', geo.tagTops[ti] - scrollY < vh * 0.62);
      });

      /* ---- station copy lighting + chips ---- */
      paras.forEach((pr, pi) => {
        const top = geo.paraTops[pi] - scrollY;
        const start = vh * 0.92;
        const end = vh * (window.innerWidth < 821 ? 0.58 : 0.40);
        const local = clamp01((start - top) / (start - end));
        const count = Math.floor(local * 1.04 * pr.words.length);
        if (count !== pr.lit) {
          pr.words.forEach((w, wi) => w.classList.toggle('lit', wi < count));
          pr.lit = count;
        }
        const chipsOn = top < vh * 0.62;
        pr.chips.forEach(c => c.classList.toggle('is-on', chipsOn));
      });

      ghosts.forEach((g, gi) => {
        const sec = geo.ghostSecs[gi];
        const mid = (sec.top - scrollY + sec.height / 2 - vh / 2) / vh;
        g.style.transform = `translate3d(0, ${mid * -46}px, 0)`;
      });

      /* ---- chapter warmth ---- */
      const warm = p < 0.34
        ? 0.30 + (p / 0.34) * 0.30
        : p < 0.70
          ? 0.60 + ((p - 0.34) / 0.36) * 0.28
          : 0.88;
      washAmber.style.opacity = String(warm * presIn * presOut);
      washSlate.style.opacity = String(presIn * presOut);

      if (cta) {
        cta.classList.toggle(
          'is-on',
          geo.ctaTop - scrollY < vh * 0.88
        );
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    /* While the section is on screen, sample scrollY every frame
       instead of trusting scroll events: on phones, momentum
       scrolling can outrun scroll-event delivery, which makes
       the figure lag and jump. The loop stops off screen. */
    let loopRaf = 0;
    const loop = () => {
      loopRaf = requestAnimationFrame(loop);
      update();
    };
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (!loopRaf) loopRaf = requestAnimationFrame(loop);
        } else if (loopRaf) {
          cancelAnimationFrame(loopRaf);
          loopRaf = 0;
          update();
        }
      });
    }, { rootMargin: '300px 0px' });
    io.observe(doc);

    function onResize() {
      measure();
      onScroll();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    /* Late layout shifts (fonts, images above) move the cached
       geometry; remeasure once everything settles. */
    window.addEventListener('load', onResize);
    if (document.fonts?.ready) document.fonts.ready.then(onResize);
    const settleTimer = window.setTimeout(onResize, 1500);
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onResize);
      window.clearTimeout(settleTimer);
      io.disconnect();
      if (loopRaf) cancelAnimationFrame(loopRaf);
      cleanupNodes();
    };
  }, []);

  return (
    <section id="about" ref={rootRef} className="about-fall" aria-label="About me">
      <div className="fall-wash fall-wash-slate" data-wash="slate" aria-hidden="true" />
      <div className="fall-wash fall-wash-amber" data-wash="amber" aria-hidden="true" />
      <div className="fall-shaft" data-shaft aria-hidden="true" />
      <svg className="fall-wall fall-wall-l fall-far" data-side="l" data-wall="far" viewBox="0 0 300 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><polygon points="0,0 134,0 106,105" fill="rgb(34,37,43)"/><polygon points="0,0 106,105 0,105" fill="rgb(32,35,41)"/><polygon points="134,0 251,0 208,105" fill="rgb(33,35,41)"/><polygon points="134,0 208,105 106,105" fill="rgb(32,34,40)"/><polygon points="0,105 99,105 112,199" fill="rgb(28,30,35)"/><polygon points="0,105 112,199 0,199" fill="rgb(36,39,46)"/><polygon points="99,105 208,105 244,199" fill="rgb(26,29,33)"/><polygon points="99,105 244,199 112,199" fill="rgb(32,35,41)"/><polygon points="0,199 120,199 110,309" fill="rgb(26,29,33)"/><polygon points="0,199 110,309 0,309" fill="rgb(32,35,41)"/><polygon points="120,199 244,199 214,309" fill="rgb(28,30,35)"/><polygon points="120,199 214,309 110,309" fill="rgb(38,41,48)"/><polygon points="0,309 122,309 114,435" fill="rgb(33,36,42)"/><polygon points="0,309 114,435 0,435" fill="rgb(36,39,46)"/><polygon points="122,309 214,309 265,435" fill="rgb(37,40,46)"/><polygon points="122,309 265,435 114,435" fill="rgb(30,33,38)"/><polygon points="0,435 145,435 79,523" fill="rgb(27,29,34)"/><polygon points="0,435 79,523 0,523" fill="rgb(29,32,37)"/><polygon points="145,435 265,435 184,523" fill="rgb(47,51,59)"/><polygon points="145,435 184,523 79,523" fill="rgb(35,38,45)"/><polygon points="0,523 94,523 125,612" fill="rgb(31,34,40)"/><polygon points="0,523 125,612 0,612" fill="rgb(35,38,44)"/><polygon points="94,523 184,523 237,612" fill="rgb(38,41,47)"/><polygon points="94,523 237,612 125,612" fill="rgb(38,42,48)"/><polygon points="0,612 122,612 104,749" fill="rgb(28,31,36)"/><polygon points="0,612 104,749 0,749" fill="rgb(29,32,37)"/><polygon points="122,612 237,612 209,749" fill="rgb(35,39,45)"/><polygon points="122,612 209,749 104,749" fill="rgb(38,41,48)"/><polygon points="0,749 93,749 114,868" fill="rgb(29,32,37)"/><polygon points="0,749 114,868 0,868" fill="rgb(27,30,34)"/><polygon points="93,749 209,749 237,868" fill="rgb(31,34,39)"/><polygon points="93,749 237,868 114,868" fill="rgb(35,38,44)"/><polygon points="0,868 125,868 96,959" fill="rgb(28,31,36)"/><polygon points="0,868 96,959 0,959" fill="rgb(26,29,33)"/><polygon points="125,868 237,868 201,959" fill="rgb(27,30,35)"/><polygon points="125,868 201,959 96,959" fill="rgb(25,28,32)"/><polygon points="0,959 90,959 119,1067" fill="rgb(27,30,35)"/><polygon points="0,959 119,1067 0,1067" fill="rgb(33,36,41)"/><polygon points="90,959 201,959 257,1067" fill="rgb(34,37,43)"/><polygon points="90,959 257,1067 119,1067" fill="rgb(27,29,34)"/><polygon points="0,1067 147,1067 111,1189" fill="rgb(35,39,45)"/><polygon points="0,1067 111,1189 0,1189" fill="rgb(32,34,40)"/><polygon points="147,1067 257,1067 213,1189" fill="rgb(37,41,47)"/><polygon points="147,1067 213,1189 111,1189" fill="rgb(35,38,44)"/><polygon points="0,1189 103,1189 110,1200" fill="rgb(32,35,40)"/><polygon points="0,1189 110,1200 0,1200" fill="rgb(31,34,39)"/><polygon points="103,1189 213,1189 228,1200" fill="rgb(28,30,35)"/><polygon points="103,1189 228,1200 110,1200" fill="rgb(43,47,55)"/></svg>
      <svg className="fall-wall fall-wall-r fall-far" data-side="r" data-wall="far" viewBox="0 0 300 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><polygon points="0,0 134,0 106,105" fill="rgb(34,37,43)"/><polygon points="0,0 106,105 0,105" fill="rgb(32,35,41)"/><polygon points="134,0 251,0 208,105" fill="rgb(33,35,41)"/><polygon points="134,0 208,105 106,105" fill="rgb(32,34,40)"/><polygon points="0,105 99,105 112,199" fill="rgb(28,30,35)"/><polygon points="0,105 112,199 0,199" fill="rgb(36,39,46)"/><polygon points="99,105 208,105 244,199" fill="rgb(26,29,33)"/><polygon points="99,105 244,199 112,199" fill="rgb(32,35,41)"/><polygon points="0,199 120,199 110,309" fill="rgb(26,29,33)"/><polygon points="0,199 110,309 0,309" fill="rgb(32,35,41)"/><polygon points="120,199 244,199 214,309" fill="rgb(28,30,35)"/><polygon points="120,199 214,309 110,309" fill="rgb(38,41,48)"/><polygon points="0,309 122,309 114,435" fill="rgb(33,36,42)"/><polygon points="0,309 114,435 0,435" fill="rgb(36,39,46)"/><polygon points="122,309 214,309 265,435" fill="rgb(37,40,46)"/><polygon points="122,309 265,435 114,435" fill="rgb(30,33,38)"/><polygon points="0,435 145,435 79,523" fill="rgb(27,29,34)"/><polygon points="0,435 79,523 0,523" fill="rgb(29,32,37)"/><polygon points="145,435 265,435 184,523" fill="rgb(47,51,59)"/><polygon points="145,435 184,523 79,523" fill="rgb(35,38,45)"/><polygon points="0,523 94,523 125,612" fill="rgb(31,34,40)"/><polygon points="0,523 125,612 0,612" fill="rgb(35,38,44)"/><polygon points="94,523 184,523 237,612" fill="rgb(38,41,47)"/><polygon points="94,523 237,612 125,612" fill="rgb(38,42,48)"/><polygon points="0,612 122,612 104,749" fill="rgb(28,31,36)"/><polygon points="0,612 104,749 0,749" fill="rgb(29,32,37)"/><polygon points="122,612 237,612 209,749" fill="rgb(35,39,45)"/><polygon points="122,612 209,749 104,749" fill="rgb(38,41,48)"/><polygon points="0,749 93,749 114,868" fill="rgb(29,32,37)"/><polygon points="0,749 114,868 0,868" fill="rgb(27,30,34)"/><polygon points="93,749 209,749 237,868" fill="rgb(31,34,39)"/><polygon points="93,749 237,868 114,868" fill="rgb(35,38,44)"/><polygon points="0,868 125,868 96,959" fill="rgb(28,31,36)"/><polygon points="0,868 96,959 0,959" fill="rgb(26,29,33)"/><polygon points="125,868 237,868 201,959" fill="rgb(27,30,35)"/><polygon points="125,868 201,959 96,959" fill="rgb(25,28,32)"/><polygon points="0,959 90,959 119,1067" fill="rgb(27,30,35)"/><polygon points="0,959 119,1067 0,1067" fill="rgb(33,36,41)"/><polygon points="90,959 201,959 257,1067" fill="rgb(34,37,43)"/><polygon points="90,959 257,1067 119,1067" fill="rgb(27,29,34)"/><polygon points="0,1067 147,1067 111,1189" fill="rgb(35,39,45)"/><polygon points="0,1067 111,1189 0,1189" fill="rgb(32,34,40)"/><polygon points="147,1067 257,1067 213,1189" fill="rgb(37,41,47)"/><polygon points="147,1067 213,1189 111,1189" fill="rgb(35,38,44)"/><polygon points="0,1189 103,1189 110,1200" fill="rgb(32,35,40)"/><polygon points="0,1189 110,1200 0,1200" fill="rgb(31,34,39)"/><polygon points="103,1189 213,1189 228,1200" fill="rgb(28,30,35)"/><polygon points="103,1189 228,1200 110,1200" fill="rgb(43,47,55)"/></svg>
      <svg className="fall-wall fall-wall-l fall-near" data-side="l" data-wall="near" viewBox="0 0 300 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><polygon points="0,0 152,0 102,101" fill="rgb(20,22,25)"/><polygon points="0,0 102,101 0,101" fill="rgb(17,18,21)"/><polygon points="152,0 264,0 194,101" fill="rgb(17,18,21)"/><polygon points="152,0 194,101 102,101" fill="rgb(16,17,20)"/><polygon points="0,101 90,101 131,204" fill="rgb(16,18,21)"/><polygon points="0,101 131,204 0,204" fill="rgb(21,23,27)"/><polygon points="90,101 194,101 266,204" fill="rgb(14,15,18)"/><polygon points="90,101 266,204 131,204" fill="rgb(27,30,34)"/><polygon points="0,204 119,204 95,332" fill="rgb(13,14,16)"/><polygon points="0,204 95,332 0,332" fill="rgb(11,12,14)"/><polygon points="119,204 266,204 200,332" fill="rgb(12,13,15)"/><polygon points="119,204 200,332 95,332" fill="rgb(16,17,20)"/><polygon points="0,332 102,332 152,460" fill="rgb(17,19,22)"/><polygon points="0,332 152,460 0,460" fill="rgb(10,10,12)"/><polygon points="102,332 200,332 270,460" fill="rgb(14,15,17)"/><polygon points="102,332 270,460 152,460" fill="rgb(26,28,33)"/><polygon points="0,460 131,460 110,596" fill="rgb(11,12,14)"/><polygon points="0,460 110,596 0,596" fill="rgb(15,16,19)"/><polygon points="131,460 270,460 197,596" fill="rgb(17,19,22)"/><polygon points="131,460 197,596 110,596" fill="rgb(11,12,14)"/><polygon points="0,596 106,596 114,735" fill="rgb(18,20,23)"/><polygon points="0,596 114,735 0,735" fill="rgb(13,14,16)"/><polygon points="106,596 197,596 248,735" fill="rgb(18,19,22)"/><polygon points="106,596 248,735 114,735" fill="rgb(15,16,19)"/><polygon points="0,735 139,735 97,831" fill="rgb(11,12,14)"/><polygon points="0,735 97,831 0,831" fill="rgb(15,16,19)"/><polygon points="139,735 248,735 182,831" fill="rgb(32,34,40)"/><polygon points="139,735 182,831 97,831" fill="rgb(29,32,37)"/><polygon points="0,831 93,831 125,957" fill="rgb(10,11,13)"/><polygon points="0,831 125,957 0,957" fill="rgb(10,11,13)"/><polygon points="93,831 182,831 246,957" fill="rgb(19,20,24)"/><polygon points="93,831 246,957 125,957" fill="rgb(32,35,41)"/><polygon points="0,957 120,957 114,1056" fill="rgb(19,21,24)"/><polygon points="0,957 114,1056 0,1056" fill="rgb(17,19,22)"/><polygon points="120,957 246,957 221,1056" fill="rgb(21,23,27)"/><polygon points="120,957 221,1056 114,1056" fill="rgb(17,18,21)"/><polygon points="0,1056 97,1056 111,1183" fill="rgb(13,15,17)"/><polygon points="0,1056 111,1183 0,1183" fill="rgb(20,22,26)"/><polygon points="97,1056 221,1056 237,1183" fill="rgb(16,17,20)"/><polygon points="97,1056 237,1183 111,1183" fill="rgb(21,23,26)"/><polygon points="0,1183 132,1183 81,1200" fill="rgb(12,13,16)"/><polygon points="0,1183 81,1200 0,1200" fill="rgb(10,11,13)"/><polygon points="132,1183 237,1183 191,1200" fill="rgb(16,17,20)"/><polygon points="132,1183 191,1200 81,1200" fill="rgb(31,34,39)"/></svg>
      <svg className="fall-wall fall-wall-r fall-near" data-side="r" data-wall="near" viewBox="0 0 300 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><polygon points="0,0 152,0 102,101" fill="rgb(20,22,25)"/><polygon points="0,0 102,101 0,101" fill="rgb(17,18,21)"/><polygon points="152,0 264,0 194,101" fill="rgb(17,18,21)"/><polygon points="152,0 194,101 102,101" fill="rgb(16,17,20)"/><polygon points="0,101 90,101 131,204" fill="rgb(16,18,21)"/><polygon points="0,101 131,204 0,204" fill="rgb(21,23,27)"/><polygon points="90,101 194,101 266,204" fill="rgb(14,15,18)"/><polygon points="90,101 266,204 131,204" fill="rgb(27,30,34)"/><polygon points="0,204 119,204 95,332" fill="rgb(13,14,16)"/><polygon points="0,204 95,332 0,332" fill="rgb(11,12,14)"/><polygon points="119,204 266,204 200,332" fill="rgb(12,13,15)"/><polygon points="119,204 200,332 95,332" fill="rgb(16,17,20)"/><polygon points="0,332 102,332 152,460" fill="rgb(17,19,22)"/><polygon points="0,332 152,460 0,460" fill="rgb(10,10,12)"/><polygon points="102,332 200,332 270,460" fill="rgb(14,15,17)"/><polygon points="102,332 270,460 152,460" fill="rgb(26,28,33)"/><polygon points="0,460 131,460 110,596" fill="rgb(11,12,14)"/><polygon points="0,460 110,596 0,596" fill="rgb(15,16,19)"/><polygon points="131,460 270,460 197,596" fill="rgb(17,19,22)"/><polygon points="131,460 197,596 110,596" fill="rgb(11,12,14)"/><polygon points="0,596 106,596 114,735" fill="rgb(18,20,23)"/><polygon points="0,596 114,735 0,735" fill="rgb(13,14,16)"/><polygon points="106,596 197,596 248,735" fill="rgb(18,19,22)"/><polygon points="106,596 248,735 114,735" fill="rgb(15,16,19)"/><polygon points="0,735 139,735 97,831" fill="rgb(11,12,14)"/><polygon points="0,735 97,831 0,831" fill="rgb(15,16,19)"/><polygon points="139,735 248,735 182,831" fill="rgb(32,34,40)"/><polygon points="139,735 182,831 97,831" fill="rgb(29,32,37)"/><polygon points="0,831 93,831 125,957" fill="rgb(10,11,13)"/><polygon points="0,831 125,957 0,957" fill="rgb(10,11,13)"/><polygon points="93,831 182,831 246,957" fill="rgb(19,20,24)"/><polygon points="93,831 246,957 125,957" fill="rgb(32,35,41)"/><polygon points="0,957 120,957 114,1056" fill="rgb(19,21,24)"/><polygon points="0,957 114,1056 0,1056" fill="rgb(17,19,22)"/><polygon points="120,957 246,957 221,1056" fill="rgb(21,23,27)"/><polygon points="120,957 221,1056 114,1056" fill="rgb(17,18,21)"/><polygon points="0,1056 97,1056 111,1183" fill="rgb(13,15,17)"/><polygon points="0,1056 111,1183 0,1183" fill="rgb(20,22,26)"/><polygon points="97,1056 221,1056 237,1183" fill="rgb(16,17,20)"/><polygon points="97,1056 237,1183 111,1183" fill="rgb(21,23,26)"/><polygon points="0,1183 132,1183 81,1200" fill="rgb(12,13,16)"/><polygon points="0,1183 81,1200 0,1200" fill="rgb(10,11,13)"/><polygon points="132,1183 237,1183 191,1200" fill="rgb(16,17,20)"/><polygon points="132,1183 191,1200 81,1200" fill="rgb(31,34,39)"/></svg>
      <div data-streaks aria-hidden="true" />

      <div className="fall-doc" data-doc>
        <div className="fall-ticks" aria-hidden="true" />

        <div className="fall-figure" data-figure aria-hidden="true">
          <div className="fall-halo" />
          <img className="fall-pose fall-p-stand" data-pose="stand" src={poseStandImg} alt="" loading="lazy" />
          <img className="fall-pose fall-p-tip" data-pose="tip" src={poseTipImg} alt="" loading="lazy" />
          <img className="fall-pose fall-p-fall" data-pose="fall" src={poseFallImg} alt="" loading="lazy" />
          <img className="fall-pose fall-p-fall2" data-pose="fall2" src={poseFall2Img} alt="" loading="lazy" />
        </div>

        <div className="fall-entry-seg" data-entry-seg>
        <div className="fall-entry">
          <SceneChrome index="01" label={t('aboutChromeLabel')} meta={t('aboutChromeMeta')} />
          <div className="fall-entry-inner">
            <div className="fall-kicker">{t('aboutKicker')}</div>
            <h2 className="fall-h1">
              {t('aboutH1a')}
              <br />
              <span className="fall-mut">{t('aboutH1b')}</span>
            </h2>
            <div className="fall-entry-spec">{t('aboutSpec')}</div>
            <p>
              <span className="entry-full">{t('aboutEntry')}</span>
              <span className="entry-short" aria-hidden="true">{t('aboutEntryMobile')}</span>
            </p>
          </div>
        </div>
        </div>

        <div className="fall-station-sec fall-s1">
          <div className="fall-ghost" data-ghost style={{ top: '6%', left: '3%' }}>{t('aboutS1Ghost')}</div>
          <div className="fall-station">
            <div className="fall-bignum" aria-hidden="true">01</div>
            <div className="fall-spec-row">
              <span><b>Fig. 01</b> — {t('aboutS1Fig')}</span>
              <span>{t('aboutSheet')} 01/03</span>
            </div>
            <div className="fall-stag">{t('aboutS1Stag')}</div>
            <h3>{t('aboutS1H3a')}<br />{t('aboutS1H3b')}</h3>
            <p data-words>
{renderPara(t('aboutS1Para'), 'Raka')}
            </p>
            <div className="fall-chips">
              <span className="fall-chip fall-hot">Nakeshya Raka Putra Priyatna</span>
              <span className="fall-chip">Jakarta, ID</span>
              <span className="fall-chip">{t('aboutS1Chip')}</span>
            </div>
          </div>
        </div>

        <div className="fall-station-sec fall-s2">
          <div className="fall-ghost" data-ghost style={{ top: '4%', right: '2%' }}>{t('aboutS2Ghost')}</div>
          <div className="fall-station">
            <div className="fall-bignum" aria-hidden="true">02</div>
            <div className="fall-spec-row">
              <span><b>Fig. 02</b> — {t('aboutS2Fig')}</span>
              <span>{t('aboutSheet')} 02/03</span>
            </div>
            <div className="fall-stag">{t('aboutS2Stag')}</div>
            <h3>{t('aboutS2H3a')}<br />{t('aboutS2H3b')}</h3>
            <p data-words>
{renderPara(t('aboutS2Para'), t('aboutS2Strong'))}
            </p>
            <div className="fall-chips">
              <span className="fall-chip fall-hot">{t('aboutS2Chip1')}</span>
              <span className="fall-chip">{t('aboutS2Chip2')}</span>
              <span className="fall-chip">{t('aboutS2Chip3')}</span>
              <span className="fall-chip">{t('aboutS2Chip4')}</span>
            </div>
          </div>
          <div className="fall-ftag" data-ftag style={{ left: '48%', top: '24%' }}>{t('aboutS2Tag1')}</div>
          <div className="fall-ftag" data-ftag style={{ left: '55%', top: '47%' }}>{t('aboutS2Tag2')}</div>
          <div className="fall-ftag" data-ftag style={{ left: '44%', top: '70%' }}>{t('aboutS2Tag3')}</div>
        </div>

        <div className="fall-station-sec fall-s3">
          <div className="fall-ghost" data-ghost style={{ top: '6%', left: '4%' }}>{t('aboutS3Ghost')}</div>
          <div className="fall-station">
            <div className="fall-bignum" aria-hidden="true">03</div>
            <div className="fall-spec-row">
              <span><b>Fig. 03</b> — {t('aboutS3Fig')}</span>
              <span>{t('aboutSheet')} 03/03</span>
            </div>
            <div className="fall-stag">{t('aboutS3Stag')}</div>
            <h3>{t('aboutS3H3a')}<br />{t('aboutS3H3b')}</h3>
            <p data-words>
{renderPara(t('aboutS3Para'), t('aboutS3Strong'))}
            </p>
            <a className="fall-cta" data-cta href="#works">
              {t('aboutS3Cta')} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <div className="fall-endmark">{t('aboutEndmark')}</div>
        <div className="fall-burst" data-burst aria-hidden="true" />
      </div>
    </section>
  );
}
