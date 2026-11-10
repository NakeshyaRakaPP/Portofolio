import { useEffect, useRef } from 'react';
import { whenLoaderDone } from './heroBuildShared';

/*
 * HeroBuild — a swarm of multiplayer-style cursors that rebuilds
 * the hero live on page load, the way a design team would in a
 * design tool: rulers slide in, ten agents fan out from the centre,
 * boxes are crosshair-drawn with a live W x H badge, the photo
 * sweeps in, guides are dragged out of the rulers — and every text
 * is genuinely typed, character by character, with an I-beam agent
 * and a blinking caret that follows the real text caret (including
 * line wraps). Punctuation breathes, spaces hesitate, so the whole
 * build takes its time: it is the hook, not a loading spinner.
 *
 * Choreography notes:
 * - The build waits for the page loader to leave first. Starting on
 *   mount would play the whole show underneath it.
 * - It plays on every load. There is no storage gate.
 * - The only ways out are the Skip button and Esc. Ordinary input
 *   (scroll, clicks elsewhere) must not kill it by accident.
 * - Text is prepared by stashing every text node and emptying it
 *   (frames keep their measured height, so nothing reflows); the
 *   original copy is restored verbatim if the build is cut short.
 * - A hard timeout and a resize guard guarantee the hero can never
 *   stay hidden or misaligned if anything goes wrong.
 */

const AGENTS = [
  { name: 'Ada', color: '#FF5C38', dark: false, cps: 40 },
  { name: 'Linus', color: '#1ABCFE', dark: false, cps: 40 },
  { name: 'Grace', color: '#A259FF', dark: false, cps: 36 },
  { name: 'Alan', color: '#0ACF83', dark: false, cps: 44 },
  { name: 'Mira', color: '#FFC700', dark: true, cps: 39 },
  { name: 'Ken', color: '#E8467C', dark: false, cps: 42 },
  { name: 'Hedy', color: '#FF8A00', dark: false, cps: 38 },
  { name: 'Tim', color: '#00B5CE', dark: false, cps: 43 },
  { name: 'Radia', color: '#0D99FF', dark: false, cps: 40 },
  { name: 'Jean', color: '#B388FF', dark: false, cps: 40 }
];

const TOTAL_LAYERS = 10;
const FORCE_FINISH_MS = 22000;

function ArrowSvg({ color }) {
  return (
    <svg className="svg-arrow" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      <path
        d="M4.5 2.8 L20.2 12.2 L12.6 13.8 L9.4 21.2 Z"
        fill={color}
        stroke="#fff"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CrossSvg({ color }) {
  return (
    <svg className="svg-cross" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      <g strokeLinecap="round">
        <path d="M12 3.5 V20.5 M3.5 12 H20.5" stroke="#fff" strokeWidth="3.6" />
        <path d="M12 3.5 V20.5 M3.5 12 H20.5" stroke={color} strokeWidth="1.5" />
      </g>
    </svg>
  );
}

function IBeamSvg({ color }) {
  const d =
    'M8.5 4.5 H10.5 Q12 4.5 12 6 Q12 4.5 13.5 4.5 H15.5 M12 6 V18 M8.5 19.5 H10.5 Q12 19.5 12 18 Q12 19.5 13.5 19.5 H15.5';
  return (
    <svg className="svg-ibeam" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        <path d={d} stroke="#fff" strokeWidth="3.6" />
        <path d={d} stroke={color} strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export default function HeroBuild({ rootRef, onDone }) {
  const layerRef = useRef(null);
  const guideRef = useRef(null);
  const guideYRef = useRef(null);
  const hudTextRef = useRef(null);
  const agentRefs = useRef([]);
  const selectionRefs = useRef([]);
  const ringRefs = useRef([]);
  const caretRefs = useRef([]);
  const skipRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;

    if (!root || !layer) {
      onDone();
      return undefined;
    }

    let stopped = false;
    let finished = false;
    let layersDone = 0;
    const timers = new Set();
    const startWidth = window.innerWidth;

    const later = (fn, ms) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    };

    const wait = ms => new Promise(resolve => later(resolve, ms));
    const rand = (a, b) => a + Math.random() * (b - a);

    /* ------------------------------------------------ text prep
       Every typed target is emptied up front (behind the loader,
       while the reveal system still hides it) and its frame height
       is pinned, so the layout the swarm measures is the layout
       the visitor gets. Originals are stashed for instant restore. */

    const stashedNodes = [];
    const pinnedFrames = [];

    const pinFrame = el => {
      const r = el.getBoundingClientRect();
      if (r.height > 0) {
        el.style.minHeight = `${r.height}px`;
        pinnedFrames.push(el);
      }
      /* Shrink-to-fit frames (the kicker, the badges) also keep
         their width, so a selection box hugs the finished text,
         not the empty box it started as. */
      if (r.width > 0) {
        el.style.minWidth = `${r.width}px`;
        if (!pinnedFrames.includes(el)) pinnedFrames.push(el);
      }
    };

    const collectText = scope => {
      const nodes = [];
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
        acceptNode: node =>
          node.nodeValue && node.nodeValue.trim()
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT
      });
      let current;
      while ((current = walker.nextNode())) {
        nodes.push({ node: current, text: current.nodeValue });
      }
      return nodes;
    };

    const prepText = el => {
      if (!el) return [];
      pinFrame(el);
      const nodes = collectText(el);
      nodes.forEach(item => {
        stashedNodes.push(item);
        item.node.nodeValue = '';
      });
      return nodes;
    };

    const $ = selector => root.querySelector(selector);

    const metaEl = $('.hero-entry-meta');
    const kickerEl = $('.hero-kicker');
    const titleEl = $('.hero-title-big');
    const copyEl = $('.hero-copy');
    const copyParaEl = copyEl?.querySelector('p');
    const identityEl = $('.hero-identity-tag');
    const statusEl = $('.hero-status');
    const processEl = $('.hero-process');
    const coordEls = [...root.querySelectorAll('.hero-coordinate')];

    const metaNodes = prepText(metaEl);
    const kickerNodes = prepText(kickerEl);
    const identityNodes = prepText(identityEl);
    const statusNodes = prepText(statusEl);
    const coordNodes = coordEls.map(el => prepText(el));

    /* Copy is typed by two agents: Alan takes the paragraph,
       Jean takes the slide CTA and the CV link after him. */
    let copyParaNodes = [];
    let copyActionNodes = [];
    if (copyEl) {
      pinFrame(copyEl);
      const all = collectText(copyEl);
      const paraSet = new Set(copyParaEl ? collectText(copyParaEl).map(x => x.node) : []);
      all.forEach(item => {
        stashedNodes.push(item);
        item.node.nodeValue = '';
        if (paraSet.has(item.node)) copyParaNodes.push(item);
        else copyActionNodes.push(item);
      });
    }

    /* Process steps are typed one by one. */
    const processSteps = processEl
      ? [...processEl.children].map(child => ({ el: child, nodes: prepText(child) }))
      : [];
    if (processEl) pinFrame(processEl);

    /* The headline is special: TextRoll duplicates every letter
       into a second (roll-over) layer, so its letters are stashed
       per index and retyped into both layers at once. */
    const titleJobs = [];
    if (titleEl) {
      pinFrame(titleEl);
      titleEl.querySelectorAll('.text-roll').forEach(roll => {
        const layers = [...roll.querySelectorAll('.text-roll-layer')];
        if (!layers.length) return;
        const firstLetters = [...layers[0].querySelectorAll('.text-roll-letter')];
        const chars = firstLetters.map(span =>
          span.firstChild ? span.firstChild.nodeValue : ''
        );
        layers.forEach(l =>
          l.querySelectorAll('.text-roll-letter').forEach(span => {
            if (span.firstChild) {
              stashedNodes.push({ node: span.firstChild, text: span.firstChild.nodeValue });
              span.firstChild.nodeValue = '';
            }
          })
        );
        titleJobs.push({ layers, chars });
      });
    }

    const restoreText = () => {
      stashedNodes.forEach(({ node, text }) => {
        node.nodeValue = text;
      });
      pinnedFrames.forEach(el => {
        el.style.minHeight = '';
        el.style.minWidth = '';
      });
    };

    /* ------------------------------------------------ finish */

    const revealAll = () => {
      restoreText();
      root.querySelectorAll('.reveal').forEach(el => {
        el.style.transitionDelay = '0ms';
        el.style.clipPath = '';
        el.classList.add('is-visible');
      });
      root
        .querySelectorAll('[data-build]:not(.reveal)')
        .forEach(el => el.classList.add('is-built'));
      coordEls.forEach(el => el.classList.add('is-built'));
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      stopped = true;

      timers.forEach(id => window.clearTimeout(id));
      timers.clear();

      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);

      revealAll();
      onDone();
    };
    skipRef.current = finish;

    function handleKey(event) {
      if (event.key === 'Escape') finish();
    }

    function handleResize() {
      if (Math.abs(window.innerWidth - startWidth) > 40) finish();
    }

    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleResize);
    later(finish, FORCE_FINISH_MS);

    /* ------------------------------------------------ helpers */

    const rectOf = el => {
      const rootRect = root.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return {
        x: r.left - rootRect.left,
        y: r.top - rootRect.top,
        w: r.width,
        h: r.height
      };
    };

    const setShape = (i, shape) => {
      const agent = agentRefs.current[i];
      if (agent) agent.dataset.shape = shape;
    };

    const moveAgent = (i, x, y, ms) => {
      const agent = agentRefs.current[i];
      if (!agent) return;
      agent.style.transitionDuration = `${ms}ms, 250ms`;
      agent.style.transform = `translate(${x}px, ${y}px)`;
    };

    const placeSelection = (i, rect) => {
      const box = selectionRefs.current[i];
      if (!box) return;
      box.style.left = `${rect.x - 6}px`;
      box.style.top = `${rect.y - 6}px`;
      box.style.width = `${rect.w + 12}px`;
      box.style.height = `${rect.h + 12}px`;
    };

    const showSelection = (i, rect, label) => {
      const box = selectionRefs.current[i];
      if (!box) return;
      placeSelection(i, rect);
      const tag = box.querySelector('.swarm-selection-tag');
      if (tag) tag.textContent = label;
      box.classList.add('is-on');
    };

    const hideSelection = i => {
      selectionRefs.current[i]?.classList.remove('is-on');
    };

    const showRing = (i, x, y) => {
      const ring = ringRefs.current[i];
      if (!ring) return;
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      ring.classList.remove('is-on');
      void ring.offsetWidth;
      ring.classList.add('is-on');
    };

    const countLayer = () => {
      layersDone += 1;
      if (hudTextRef.current) {
        hudTextRef.current.textContent = `${AGENTS.length} agents · ${layersDone}/${TOTAL_LAYERS} layers`;
      }
    };

    const revealTarget = el => {
      if (el.classList.contains('reveal')) {
        el.style.transitionDelay = '0ms';
        el.classList.add('is-visible');
      } else {
        el.classList.add('is-built');
      }
      countLayer();
    };

    /* Keep a selection box glued to its element while the element's
       own reveal transform settles, so the box never lags behind. */
    const trackSelection = (i, el, ms) =>
      new Promise(resolve => {
        const startedAt = performance.now();
        const tick = now => {
          if (stopped) return resolve();
          placeSelection(i, rectOf(el));
          if (now - startedAt < ms) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });

    /* ------------------------------------------------ typing */

    /* Position agent i's caret at the real text caret: a collapsed
       Range at the current offset. Returns hero-space coords. */
    const caretPoint = (node, offset) => {
      try {
        const range = document.createRange();
        range.setStart(node, offset);
        range.collapse(true);
        const rects = range.getClientRects();
        const r = rects[rects.length - 1];
        if (!r || (r.width === 0 && r.height === 0)) return null;
        const rootRect = root.getBoundingClientRect();
        return {
          x: r.right - rootRect.left,
          y: r.top - rootRect.top,
          h: r.height
        };
      } catch {
        return null;
      }
    };

    const placeCaret = (i, point) => {
      const caret = caretRefs.current[i];
      if (!caret || !point) return;
      caret.style.left = `${point.x}px`;
      caret.style.top = `${point.y - 1}px`;
      caret.style.height = `${point.h + 2}px`;
      caret.classList.add('is-on');
    };

    const hideCaret = i => caretRefs.current[i]?.classList.remove('is-on');

    /* Type a set of stashed text nodes back, one character at a
       time, the agent's I-beam riding the real caret. */
    const typeNodes = async (i, nodes) => {
      const cps = AGENTS[i].cps;
      setShape(i, 'ibeam');
      for (const item of nodes) {
        const { node, text } = item;
        for (let k = 1; k <= text.length; k += 1) {
          if (stopped) return;
          node.nodeValue = text.slice(0, k);
          const point = caretPoint(node, k);
          if (point) {
            placeCaret(i, point);
            moveAgent(i, point.x + 5, point.y + point.h / 2, 55);
          }
          const ch = text[k - 1];
          let delay = 1000 / cps + rand(0, 14);
          if (ch === ' ') delay += 8;
          if ('.,;:'.includes(ch)) delay += 65;
          if (ch === '/') delay += 35;
          await wait(delay);
        }
        await wait(40);
      }
      hideCaret(i);
    };

    const unpin = el => {
      if (el) {
        el.style.minHeight = '';
        el.style.minWidth = '';
      }
    };

    /* A typing task: fly in, frame the (still empty) text box,
       reveal it, type it full, hand the frame back. */
    const typeTask = async (i, el, nodes, label) => {
      if (!el || stopped) return;
      const rect = rectOf(el);
      moveAgent(i, rect.x + 2, rect.y + rect.h / 2, 340);
      await wait(340);
      if (stopped) return;

      showSelection(i, rect, label);
      revealTarget(el);
      await trackSelection(i, el, 400);
      if (stopped) return;

      await typeNodes(i, nodes);
      unpin(el);
      hideSelection(i);
      setShape(i, 'arrow');
    };

    /* ------------------------------------------------ draw tasks */

    const drawTask = async (i, selector, label, { media = false, drawMs = 650 } = {}) => {
      const target = $(selector);
      if (!target || stopped) return;

      setShape(i, 'cross');
      const rect = rectOf(target);
      moveAgent(i, rect.x, rect.y, 340);
      await wait(340);
      if (stopped) return;

      /* Crosshair drag: the box grows from the top-left corner and
         the badge counts its live size, then the fill lands. */
      const box = selectionRefs.current[i];
      const badge = box?.querySelector('.swarm-badge');
      showSelection(i, { ...rect, w: 0, h: 0 }, label);
      if (badge) badge.textContent = '0 × 0';

      const drawStart = performance.now();
      await new Promise(resolve => {
        const tick = now => {
          if (stopped) return resolve();
          const p = Math.min((now - drawStart) / drawMs, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          if (box) {
            box.style.width = `${rect.w * eased + 12}px`;
            box.style.height = `${rect.h * eased + 12}px`;
          }
          if (badge) {
            badge.textContent = `${Math.round(rect.w * eased)} × ${Math.round(rect.h * eased)}`;
          }
          if (p < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      if (stopped) return;

      if (media) {
        const img = target.querySelector('img');
        if (img) {
          img.style.clipPath = 'inset(0 0 100% 0)';
          img.style.transition = 'clip-path 700ms ease';
        }
        revealTarget(target);
        requestAnimationFrame(() => {
          if (img) img.style.clipPath = 'inset(0 0 0% 0)';
        });
        later(() => {
          if (img) {
            img.style.clipPath = '';
            img.style.transition = '';
          }
        }, 850);
      } else {
        revealTarget(target);
      }

      await trackSelection(i, target, 460);
      hideSelection(i);
      setShape(i, 'arrow');
    };

    const selectTask = async (i, selector, label, { ring = false } = {}) => {
      const target = $(selector);
      if (!target || stopped) return;

      setShape(i, 'arrow');
      const rect = rectOf(target);
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;
      moveAgent(i, cx, cy, 320);
      await wait(320);
      if (stopped) return;

      showSelection(i, rect, label);
      if (ring) showRing(i, cx, cy);
      revealTarget(target);
      await trackSelection(i, target, 520);
      hideSelection(i);
    };

    /* A finished agent drifts down to a standby spot to watch the
       rest of the build, instead of freezing mid-hero. */
    const parkAgent = i => {
      const rootRect = root.getBoundingClientRect();
      const cx = rootRect.width * 0.5;
      moveAgent(i, cx + (i - (AGENTS.length - 1) / 2) * 52, rootRect.height - 148, 800);
    };

    /* ------------------------------------------------ plans */

    let resolveCopyPara;
    const copyParaDone = new Promise(resolve => {
      resolveCopyPara = resolve;
    });

    const plans = [
      /* Ada — headline: draw the text box, then type both words
         into both TextRoll layers at once, letter by letter. */
      async i => {
        await drawTask(i, '.hero-title-big', 'Text · Headline', { drawMs: 540 });
        if (stopped || !titleEl) return;
        setShape(i, 'ibeam');
        for (const job of titleJobs) {
          for (let k = 0; k < job.chars.length; k += 1) {
            if (stopped) return;
            job.layers.forEach(l => {
              const span = l.querySelectorAll('.text-roll-letter')[k];
              if (span?.firstChild) span.firstChild.nodeValue = job.chars[k];
            });
            const baseSpan = job.layers[0].querySelectorAll('.text-roll-letter')[k];
            if (baseSpan) {
              const r = rectOf(baseSpan);
              placeCaret(i, { x: r.x + r.w, y: r.y, h: r.h });
              moveAgent(i, r.x + r.w + 5, r.y + r.h / 2, 70);
            }
            await wait(72 + rand(0, 26));
          }
          await wait(120);
        }
        hideCaret(i);
        unpin(titleEl);
        setShape(i, 'arrow');
      },

      /* Linus — the photo, drawn slowly, then swept in. */
      async i => {
        await drawTask(i, '.hero-profile-zone', 'Image · Profile', { media: true, drawMs: 640 });
      },

      /* Grace — drags the red guide out, types the kicker onto it,
         then hops to the corner coordinates and types those too. */
      async i => {
        if (kickerEl && guideRef.current) {
          const kr = rectOf(kickerEl);
          const guideY = Math.max(kr.y - 12, 24);
          guideRef.current.style.top = `${guideY}px`;
          guideRef.current.classList.add('is-on');
          moveAgent(i, kr.x + kr.w * 0.4, guideY, 320);
          await wait(320);
          if (stopped) return;
        }
        await typeTask(i, kickerEl, kickerNodes, 'Text · Kicker');
        if (stopped) return;
        for (let c = 0; c < coordEls.length; c += 1) {
          if (stopped) return;
          const el = coordEls[c];
          const rect = rectOf(el);
          moveAgent(i, rect.x + 2, rect.y + rect.h / 2, 300);
          await wait(300);
          if (stopped) return;
          showSelection(i, rect, 'Coordinate');
          el.classList.add('is-built');
          if (c === coordEls.length - 1) countLayer();
          await typeNodes(i, coordNodes[c]);
          unpin(el);
          hideSelection(i);
          setShape(i, 'arrow');
        }
      },

      /* Alan — the copy paragraph, the longest text on the hero. */
      async i => {
        if (!copyEl) return resolveCopyPara();
        const rect = rectOf(copyEl);
        const paraRect = copyParaEl ? rectOf(copyParaEl) : rect;
        moveAgent(i, paraRect.x + 2, paraRect.y + paraRect.h / 2, 340);
        await wait(340);
        if (stopped) return resolveCopyPara();
        showSelection(i, rect, 'Text · Copy');
        revealTarget(copyEl);
        await trackSelection(i, copyEl, 400);
        if (stopped) return resolveCopyPara();
        await typeNodes(i, copyParaNodes);
        hideSelection(i);
        setShape(i, 'arrow');
        resolveCopyPara();
      },

      /* Mira — entry meta, top left. */
      async i => {
        await typeTask(i, metaEl, metaNodes, 'Meta · Entry');
      },

      /* Ken — the process strip, one typed step at a time. */
      async i => {
        if (!processEl || stopped) return;
        setShape(i, 'arrow');
        for (let s = 0; s < processSteps.length; s += 1) {
          if (stopped) return;
          const step = processSteps[s];
          const rect = rectOf(step.el);
          moveAgent(i, rect.x + rect.w / 2, rect.y + rect.h / 2, 300);
          await wait(300);
          if (stopped) return;
          showSelection(i, rect, `Step 0${s + 1}`);
          if (s === 0) revealTarget(processEl);
          await typeNodes(i, step.nodes);
          unpin(step.el);
          hideSelection(i);
          setShape(i, 'arrow');
          await wait(80);
        }
        unpin(processEl);
      },

      /* Hedy — the identity tag: code name, full name, role. */
      async i => {
        await typeTask(i, identityEl, identityNodes, 'Identity');
      },

      /* Tim — the status badge, typed, with a click ring at the
         end like someone just toggled it on. */
      async i => {
        if (!statusEl || stopped) return;
        const rect = rectOf(statusEl);
        moveAgent(i, rect.x + 2, rect.y + rect.h / 2, 340);
        await wait(340);
        if (stopped) return;
        showSelection(i, rect, 'Status');
        revealTarget(statusEl);
        await trackSelection(i, statusEl, 400);
        if (stopped) return;
        await typeNodes(i, statusNodes);
        unpin(statusEl);
        showRing(i, rect.x + 14, rect.y + rect.h / 2);
        hideSelection(i);
        setShape(i, 'arrow');
      },

      /* Radia — drags a vertical guide down the headline's left
         edge, then reviews Ada's finished title with a flash. */
      async i => {
        if (titleEl && guideYRef.current) {
          const tr = rectOf(titleEl);
          const guideX = Math.max(tr.x - 14, 22);
          guideYRef.current.style.left = `${guideX}px`;
          await wait(30);
          if (stopped) return;
          guideYRef.current.classList.add('is-on');
          moveAgent(i, guideX, tr.y + 10, 420);
          await wait(200);
          if (stopped) return;
          moveAgent(i, guideX, tr.y + tr.h - 10, 620);
          await wait(700);
          if (stopped) return;
        }
        await wait(950);
        if (stopped || !titleEl) return;
        const rect = rectOf(titleEl);
        moveAgent(i, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5, 420);
        await wait(420);
        if (stopped) return;
        showSelection(i, rect, 'Review · Headline');
        await wait(480);
        hideSelection(i);
      },

      /* Jean — waits for Alan's paragraph, then types the slide
         CTA and the CV link underneath it. */
      async i => {
        await copyParaDone;
        if (stopped || !copyEl) return;
        const rect = rectOf(copyEl);
        moveAgent(i, rect.x + rect.w * 0.4, rect.y + rect.h - 16, 360);
        await wait(360);
        if (stopped) return;
        showSelection(i, rect, 'Text · CTA');
        countLayer();
        await typeNodes(i, copyActionNodes);
        unpin(copyEl);
        hideSelection(i);
        setShape(i, 'arrow');
      }
    ];

    /* ------------------------------------------------ choreography */

    const run = async () => {
      await whenLoaderDone();
      if (stopped) return;

      layer.classList.add('is-active');

      const rootRect = root.getBoundingClientRect();
      const cx = rootRect.width * 0.5;
      const cy = rootRect.height * 0.52;

      /* Spawn at the centre, then orbit briefly like a swarm
         gathering before work starts. */
      AGENTS.forEach((agent, i) => {
        const el = agentRefs.current[i];
        if (!el) return;
        el.style.transition = 'none';
        el.style.transform = `translate(${cx}px, ${cy}px)`;
      });
      await wait(40);
      if (stopped) return;

      const orbit = [
        [-120, -42],
        [-60, -72],
        [0, -86],
        [60, -72],
        [120, -42],
        [-132, 30],
        [-72, 66],
        [0, 80],
        [72, 66],
        [132, 30]
      ];
      AGENTS.forEach((agent, i) => {
        const el = agentRefs.current[i];
        if (!el) return;
        el.style.transition = '';
        el.classList.add('is-in');
        moveAgent(i, cx + orbit[i][0], cy + orbit[i][1], 460);
      });
      await wait(580);
      if (stopped) return;

      await Promise.all(
        plans.map(async (plan, i) => {
          await wait(i * 80);
          if (!stopped) {
            await plan(i);
            if (!stopped) parkAgent(i);
          }
        })
      );
      if (stopped) return;

      guideRef.current?.classList.remove('is-on');
      guideYRef.current?.classList.remove('is-on');
      if (hudTextRef.current) {
        hudTextRef.current.textContent = `Build complete · ${TOTAL_LAYERS} layers`;
      }

      /* Finale: flock to the bottom centre, hold a beat so the
         finished hero can be read, then fade out. */
      AGENTS.forEach((agent, i) => {
        moveAgent(i, cx + (i - (AGENTS.length - 1) / 2) * 42, rootRect.height - 84, 520);
      });
      await wait(680);
      if (stopped) return;

      AGENTS.forEach((agent, i) => agentRefs.current[i]?.classList.remove('is-in'));
      layer.classList.remove('is-active');
      await wait(280);
      if (stopped) return;

      finish();
    };

    run();

    return () => {
      stopped = true;
      timers.forEach(id => window.clearTimeout(id));
      timers.clear();
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="swarm-layer" ref={layerRef}>
      <div className="swarm-ruler swarm-ruler-x" />
      <div className="swarm-ruler swarm-ruler-y" />
      <div className="swarm-guide" ref={guideRef} />
      <div className="swarm-guide-y" ref={guideYRef} />

      {AGENTS.map((agent, i) => (
        <div className="swarm-unit" key={agent.name}>
          <div
            className="swarm-selection"
            ref={el => {
              selectionRefs.current[i] = el;
            }}
            style={{ borderColor: agent.color }}
          >
            <span
              className="swarm-selection-tag"
              style={{
                background: agent.color,
                color: agent.dark ? '#16130a' : '#fff'
              }}
            />
            <span className="swarm-badge" />
          </div>

          <div
            className="swarm-ring"
            ref={el => {
              ringRefs.current[i] = el;
            }}
            style={{ borderColor: agent.color }}
          />

          <div
            className="swarm-caret"
            ref={el => {
              caretRefs.current[i] = el;
            }}
            style={{ background: agent.color }}
          />

          <div
            className="swarm-agent"
            data-shape="arrow"
            ref={el => {
              agentRefs.current[i] = el;
            }}
          >
            <span className="swarm-cursor">
              <ArrowSvg color={agent.color} />
              <CrossSvg color={agent.color} />
              <IBeamSvg color={agent.color} />
            </span>
            <span
              className="swarm-name"
              style={{
                background: agent.color,
                color: agent.dark ? '#16130a' : '#fff'
              }}
            >
              {agent.name}
            </span>
          </div>
        </div>
      ))}

      <div className="swarm-hud">
        <span className="swarm-hud-dot" />
        <span ref={hudTextRef}>{AGENTS.length} agents · building hero</span>
        <button
          type="button"
          className="swarm-hud-skip"
          onClick={() => skipRef.current?.()}
        >
          Skip
        </button>
      </div>
    </div>
  );
}
