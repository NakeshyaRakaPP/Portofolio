import { useEffect, useRef } from 'react';
import { whenReadyToBuild, signalHeadlineLanded } from './heroBuildShared';
import { unlockHeroSounds, soundTick, soundType, soundPop, soundChime, soundThump, soundZap, soundStaticBurst, soundGoldConfirm, soundTextGlitch, soundTextGlitchStop, soundTextSnap, soundTextTremor } from './heroSounds';
import { getBeatClock, isHeroMusicPlaying } from './heroMusic';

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
 *
 * Finale choreography (the poster's centre trio is exempt from
 * the parallel build):
 * - The beat circle is the LAST cursor job: after every other
 *   plan has landed, one agent draws it like any other shape.
 * - The portrait then rises in from below — no cursor.
 * - The headline words glide out of the centre to their seats,
 *   SYSTEM to the left and THINKER to the right, together — no
 *   cursor either. Their text is never stashed or typed.
 *
 * Over that montage sits the gacha layer (the finale read as
 * one S-Rank pull): channel-zap tuning on the meta print
 * while the portrait climbs, a CRT static burst in its sag,
 * the beat circle's gold mode at the resume, a materialize
 * texture at the landing, and a sequential lock-in as it
 * settles. When the hero
 * music is playing, the landing and the headline hit are
 * quantized onto the song's measured beat grid.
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
    const finaleAnims = [];
    const finaleGhosts = [];
    /* Idempotent tidy-up hooks for finale layers that own
       timers, intervals or DOM state (channel-zap, the CRT
       burst). revealAll runs them all,
       so any exit — skip, timeout, unmount — lands every
       layer in its clean final state. */
    const finaleCleanups = [];
    const timers = new Set();
    let startWidth = window.innerWidth;
    let guardsArmed = false;
    let finaleStarted = false;
    let resizeSettleId = 0;

    /* The vocal entrance cue for the music engine: the
       duet loop takes over from the instrumental bed at
       the exact moment Linus starts drawing the white
       circle — the finale's reveal beat. Signalled once,
       from whichever comes first: the circle task itself,
       or finish() (a skip/timeout before the finale must
       still land the vocal — the hero is never left
       music-less). */
    let circleBuildSignalled = false;
    const signalCircleBuildStart = () => {
      if (circleBuildSignalled) return;
      circleBuildSignalled = true;
      window.dispatchEvent(new CustomEvent('hero-circle-build-start'));
    };

    /* The headline-landed beat for the brand reveal
       coordination (v64): the navbar brand materialises one
       second after SYSTEM/THINKER seat. Signalled once, from
       whichever comes first: the finale's throw (the breath
       soundTextSnap fires in), or finish() — a skip/Esc/
       timeout force-seats the words, and that seating is
       their landing. Same shape as the circle cue above. */
    let headlineLandedSignalled = false;
    const signalHeadlineLandedOnce = () => {
      if (headlineLandedSignalled) return;
      headlineLandedSignalled = true;
      signalHeadlineLanded();
    };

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
    const orbitEl = $('.hero-orbit');
    const microNoteEl = $('.hero-micro-note');

    const metaNodes = prepText(metaEl);
    const kickerNodes = prepText(kickerEl);
    const identityNodes = prepText(identityEl);
    const statusNodes = prepText(statusEl);
    const coordNodes = coordEls.map(el => prepText(el));

    /* The copy card is typed by THREE agents in parallel, one
       per element: Alan takes the paragraph, Jean the slide
       CTA, Ada the CV link — classified by ancestor. */
    let copyParaNodes = [];
    let copySlideNodes = [];
    let copyCvNodes = [];
    if (copyEl) {
      pinFrame(copyEl);
      const all = collectText(copyEl);
      const paraSet = new Set(copyParaEl ? collectText(copyParaEl).map(x => x.node) : []);
      all.forEach(item => {
        stashedNodes.push(item);
        item.node.nodeValue = '';
        const host = item.node.parentElement;
        if (paraSet.has(item.node)) copyParaNodes.push(item);
        else if (host?.closest('.hero-slide-cta')) copySlideNodes.push(item);
        else if (host?.closest('.hero-cv-link')) copyCvNodes.push(item);
        else copyParaNodes.push(item);
      });
    }

    /* Process steps are typed one by one. */
    const processSteps = processEl
      ? [...processEl.children].map(child => ({ el: child, nodes: prepText(child) }))
      : [];
    if (processEl) pinFrame(processEl);

    /* The headline is NOT typed any more: its words arrive in
       the finale with a centre-out glide (see run()). The
       letters stay in the DOM from the start — which also lets
       the headline warp measure the real glyphs immediately. */

    /* The portrait waits below its seat for the finale rise;
       the profile zone itself stays reveal-hidden until then,
       so this offset is invisible while the swarm works. The
       offset rides the CSS translate property, NOT transform:
       the page parallax owns the img's transform and rewrites
       it every frame, but translate composes on top of it. */
    const profileImg = $('.hero-profile-img');
    if (profileImg) {
      profileImg.style.translate = '0px 76px';
      profileImg.style.opacity = '0';
    }
    const titleWords = titleEl
      ? [...titleEl.querySelectorAll('.hero-title-solid, .hero-title-outline')]
      : [];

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
      finaleCleanups.forEach(fn => {
        try {
          fn();
        } catch {
          /* a layer already cleaned itself up */
        }
      });
      finaleCleanups.length = 0;
      /* Clear every finale inline state, so a skip or timeout
         mid-finale still lands on the exact finished hero. */
      finaleAnims.forEach(anim => {
        try {
          anim.cancel();
        } catch {
          /* already finished — nothing to cancel */
        }
      });
      finaleGhosts.forEach(g => g.remove());
      finaleGhosts.length = 0;
      root.classList.remove('hero-finale');
      if (profileImg) {
        profileImg.style.translate = '';
        profileImg.style.opacity = '';
        profileImg.style.transition = '';
      }
      titleWords.forEach(el => {
        el.style.translate = '';
        el.style.scale = '';
        el.style.opacity = '';
        el.style.transition = '';
      });
      const beatElAny = $('.beat-circle');
      if (beatElAny) {
        beatElAny.style.scale = '';
        beatElAny.style.transition = '';
      }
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

      /* If the build is ending before Linus ever reached
         the circle (skip, resize, failsafe), this is the
         vocal's start moment instead. */
      signalCircleBuildStart();

      /* finish() seats the headline (revealAll below), so
         this is its landed moment for the brand reveal —
         a no-op if the natural throw already signalled. */
      signalHeadlineLandedOnce();

      timers.forEach(id => window.clearTimeout(id));
      timers.clear();
      window.clearTimeout(resizeSettleId);

      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);

      revealAll();
      onDone();
    };
    skipRef.current = finish;

    function handleKey(event) {
      if (event.key === 'Escape') finish();
    }

    /* A resize only counts once it settles — a window
       drag, a returning scrollbar, or a snap gesture in
       flight must not kill the show — and it never counts
       during the finale: the finale rides a resize out,
       snapping it would be the worse outcome. */
    function handleResize() {
      if (finaleStarted) return;
      window.clearTimeout(resizeSettleId);
      resizeSettleId = window.setTimeout(() => {
        if (Math.abs(window.innerWidth - startWidth) > 40) finish();
      }, 350);
    }

    /* The force-finish is a failsafe for a stalled build,
       not a wall clock to race: while the tab is hidden
       the build's animations pause, so the deadline
       politely waits with them. */
    const forceFinishCheck = () => {
      if (finished) return;
      if (document.hidden) {
        later(forceFinishCheck, 3000);
        return;
      }
      finish();
    };

    /* The guards arm when the build actually starts, not
       at page load. While the press-start gate is up the
       visitor may resize the window, linger on the lockup
       admiring it, or press Escape — none of that may
       pre-finish a build that has not begun. (This was
       the intermittent "the hero is just THERE, with no
       entrance animation" bug: the 22s clock and the
       resize guard used to run during the gate.) */
    const armFinishGuards = () => {
      if (guardsArmed) return;
      guardsArmed = true;
      startWidth = window.innerWidth;
      window.addEventListener('keydown', handleKey);
      window.addEventListener('resize', handleResize);
      later(forceFinishCheck, FORCE_FINISH_MS);
    };

    /* Cursor sounds can only start after a genuine user gesture;
       the first pointer/key press anywhere arms the engine. The
       speaker toggle is exempt: it runs its own unlock, and a
       generic pointerdown landing a moment earlier would flip the
       engine to ready just in time for the toggle's click handler
       to mistake "just unlocked" for "please mute". */
    const unlockAudio = event => {
      if (event?.target?.closest?.('.hero-sound-toggle')) return;
      unlockHeroSounds();
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    window.addEventListener('touchend', unlockAudio);
    window.addEventListener('click', unlockAudio);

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

    /* Some poster-era pieces (the process strip, the floating
       coordinates) are display:none in the centered layout.
       Building them anyway sends agents typing into the void
       with a collapsed selection box in the corner — tasks
       only run on elements that are actually rendered. */
    const isRendered = el => !!el && el.getClientRects().length > 0;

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
      soundTick(i);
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

    /* The layer total counts only work that is actually
       rendered in this layout: the hidden process strip and
       coordinates no longer pad the count, and the headline's
       finale arrival takes their place as a counted layer. */
    const totalLayers =
      TOTAL_LAYERS -
      (isRendered(processEl) ? 0 : 1) -
      (coordEls.some(el => isRendered(el)) ? 0 : 1) +
      1;

    const countLayer = () => {
      layersDone += 1;
      if (hudTextRef.current) {
        hudTextRef.current.textContent = `${AGENTS.length} agents · ${layersDone}/${totalLayers} layers`;
      }
    };

    const revealTarget = (el, i) => {
      if (el.classList.contains('reveal')) {
        el.style.transitionDelay = '0ms';
        el.classList.add('is-visible');
      } else {
        el.classList.add('is-built');
      }
      soundPop(i);
      countLayer();
    };

    /* Garnish reveal: the poster's decorative pieces land the
       same way, but they are not counted layers — the HUD total
       stays at TOTAL_LAYERS. */
    const revealExtra = (el, i) => {
      if (!el) return;
      if (el.classList.contains('reveal')) {
        el.style.transitionDelay = '0ms';
        el.classList.add('is-visible');
      } else {
        el.classList.add('is-built');
      }
      soundPop(i);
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

    /* Type while the selection box stays glued to the element's
       LIVE box. Stashed text leaves elements collapsed (a
       paragraph at zero height, an inline span at zero size),
       so a box fitted before typing frames an empty strip
       while the words spill outside it. Refit every frame
       until the typing settles. */
    const typeWithSelection = async (i, el, nodes) => {
      const typing = typeNodes(i, nodes);
      if (!el) return typing;
      let done = false;
      typing.then(() => { done = true; });
      while (!done && !stopped) {
        placeSelection(i, rectOf(el));
        await wait(40);
      }
      if (!stopped) placeSelection(i, rectOf(el));
      return typing;
    };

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
          soundType(i);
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
      revealTarget(el, i);
      await trackSelection(i, el, 400);
      if (stopped) return;

      await typeWithSelection(i, el, nodes);
      unpin(el);
      hideSelection(i);
      setShape(i, 'arrow');
    };

    /* ------------------------------------------------ draw tasks */

    const drawTask = async (i, selector, label, { media = false, drawMs = 650, frameSel = null } = {}) => {
      const target = $(selector);
      if (!target || stopped) return;
      /* The outline can frame a different element than the one
         being built: the beat circle's root box spans the whole
         zone (particles and all), so Linus frames the white
         disc itself while the root is what gets revealed. */
      const frameEl = frameSel ? ($(frameSel) || target) : target;

      setShape(i, 'cross');
      const rect = rectOf(frameEl);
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
        revealTarget(target, i);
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
        revealTarget(target, i);
      }

      await trackSelection(i, frameEl, 460);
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
      revealTarget(target, i);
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

    /* Resolved by Alan the moment the copy card is revealed,
       so Ada and Jean can start typing their elements in
       parallel with his paragraph instead of after it. */
    let resolveCopyRevealed;
    const copyRevealed = new Promise(resolve => {
      resolveCopyRevealed = resolve;
    });

    const plans = [
      /* Ada — the CV link: the copy card's third hand. She
         starts before Alan, so she flies in first and waits
         for him to open the card, then types in parallel. */
      async i => {
        const cvEl = $('.hero-cv-link');
        if (!cvEl || stopped) return;
        const rect = rectOf(cvEl);
        moveAgent(i, rect.x + 2, rect.y + rect.h / 2, 340);
        await copyRevealed;
        if (stopped) return;
        showSelection(i, rectOf(cvEl), 'Link · CV');
        await trackSelection(i, cvEl, 400);
        if (stopped) return;
        await typeWithSelection(i, cvEl, copyCvNodes);
        hideSelection(i);
        setShape(i, 'arrow');
      },

      /* Linus — standby too; his real job is the finale's beat
         circle, which must land after every parallel plan. */
      async () => {},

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
          if (!isRendered(el)) continue;
          const rect = rectOf(el);
          moveAgent(i, rect.x + 2, rect.y + rect.h / 2, 300);
          await wait(300);
          if (stopped) return;
          showSelection(i, rect, 'Coordinate');
          el.classList.add('is-built');
          if (c === coordEls.length - 1) countLayer();
          await typeWithSelection(i, el, coordNodes[c]);
          unpin(el);
          hideSelection(i);
          setShape(i, 'arrow');
        }
      },

      /* Alan — the copy paragraph, the longest text on the
         hero. He opens the card; Ada and Jean type their
         elements alongside him from that moment. */
      async i => {
        if (!copyEl) return resolveCopyRevealed();
        const rect = rectOf(copyEl);
        const paraRect = copyParaEl ? rectOf(copyParaEl) : rect;
        moveAgent(i, paraRect.x + 2, paraRect.y + paraRect.h / 2, 340);
        await wait(340);
        if (stopped) return resolveCopyRevealed();
        showSelection(i, paraRect, 'Text · Copy');
        revealTarget(copyEl, i);
        resolveCopyRevealed();
        await trackSelection(i, copyParaEl || copyEl, 400);
        if (stopped) return;
        await typeWithSelection(i, copyParaEl || copyEl, copyParaNodes);
        hideSelection(i);
        setShape(i, 'arrow');
      },

      /* Mira — entry meta, top left. */
      async i => {
        await typeTask(i, metaEl, metaNodes, 'Meta · Entry');
      },

      /* Ken — the process strip, one typed step at a time.
         (Skipped where the strip is not rendered, as in the
         centered layout — Ken then simply parks early.) */
      async i => {
        if (!processEl || stopped || !isRendered(processEl)) return;
        setShape(i, 'arrow');
        for (let s = 0; s < processSteps.length; s += 1) {
          if (stopped) return;
          const step = processSteps[s];
          const rect = rectOf(step.el);
          moveAgent(i, rect.x + rect.w / 2, rect.y + rect.h / 2, 300);
          await wait(300);
          if (stopped) return;
          showSelection(i, rect, `Step 0${s + 1}`);
          if (s === 0) revealTarget(processEl, i);
          await typeWithSelection(i, step.el, step.nodes);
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
        revealTarget(statusEl, i);
        await trackSelection(i, statusEl, 400);
        if (stopped) return;
        await typeWithSelection(i, statusEl, statusNodes);
        unpin(statusEl);
        showRing(i, rect.x + 14, rect.y + rect.h / 2);
        hideSelection(i);
        setShape(i, 'arrow');
      },

      /* Radia — hangs the poster's garnish: the orbit line
         fades in. (Her old headline guide and review flash
         are retired — the headline belongs to the finale
         now — and the ring badge is no longer hers to hang:
         it arrives on its own after the whole build ends
         and then travels the orbit; see Hero.jsx.) */
      async i => {
        await wait(950);
        if (stopped) return;
        revealExtra(orbitEl, i);
      },

      /* Jean — the slide CTA, typed in parallel with Alan's
         paragraph and Ada's CV link; then the corner
         micro-note signs the poster. */
      async i => {
        const slideEl = $('.hero-slide-cta');
        if (slideEl && !stopped) {
          const rect = rectOf(slideEl);
          moveAgent(i, rect.x + 2, rect.y + rect.h / 2, 360);
          await copyRevealed;
          if (!stopped) {
            showSelection(i, rectOf(slideEl), 'Slide · CTA');
            countLayer();
            await trackSelection(i, slideEl, 400);
            if (!stopped) {
              await typeWithSelection(i, slideEl, copySlideNodes);
              hideSelection(i);
              setShape(i, 'arrow');
            }
          }
        }
        if (stopped) return;
        /* Last touch: the corner micro-note signs the poster. */
        revealExtra(microNoteEl, i);
      }
    ];

    /* ------------------------------------------------ choreography */

    const run = async () => {
      await whenReadyToBuild();
      if (stopped) return;

      armFinishGuards();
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

      /* ------------------------------------------------ finale
         The centre trio as a montage: the beat circle by
         cursor (the swarm's last job), the portrait rising
         from below, and the headline words bursting out of
         the centre to their seats — each act starting before
         the previous one has finished. The hero-finale class
         tells the headline warp to hold still meanwhile. */
      finaleStarted = true;
      root.classList.add('hero-finale');

      /* LIGHT SHAKE — a short, small tremor on the stage
         shell when the headline lands. Deliberately light:
         an earlier heavy
         full-section shake (20px, 460ms) felt DELAYED on
         Raka's machine — repainting the whole hero (backdrop
         blur, the big portrait) every frame made the shake
         trail the hit. This 150ms / ±4px shell tremor is the
         weight that felt right. (A flash overlay was also
         tried and cancelled by Raka — no light effects.)
         Registered in finaleAnims so a skip cancels it. */
      const stageEl = root.querySelector('.hero-system-shell');
      const lightShake = () => {
        if (!stageEl) return;
        finaleAnims.push(
          stageEl.animate(
            [
              { transform: 'translate(0px, 0px)' },
              { transform: 'translate(-4px, 2px)', offset: 0.25 },
              { transform: 'translate(3px, -2px)', offset: 0.55 },
              { transform: 'translate(-1px, 0px)', offset: 0.8 },
              { transform: 'translate(0px, 0px)', offset: 1 }
            ],
            { duration: 150, fill: 'none' }
          )
        );
      };

      /* ------------------------------------------ gacha layer
         The finale read as one S-Rank pull. While the
         portrait rises, the hero's small print tunes like a
         bank of TV screens (channel-zap); the sag in the
         rise is filled with a whisper of CRT static and one
         scanline sweep — the broadcast not yet locked; at
         the resume the beat circle confirms the rarity in
         gold; the landing wears a materialize texture; and
         the settle locks every meta element in, one by one,
         like a results grid filling. Nothing here shakes
         the portrait and nothing flashes the screen — those
         stay retired. The whole layer stands down for
         reduced-motion visitors (their build never runs,
         so this guard is a second lock on the same door). */
      const gachaFx =
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      /* The song's measured beat grid, when the hero music
         is genuinely playing; null otherwise. The interval
         sanity band keeps a mis-measured grid (a pad-only
         stretch, a doubled gap) from ever bending the
         choreography. */
      const beatGrid = () => {
        if (!isHeroMusicPlaying()) return null;
        const clock = getBeatClock();
        if (!clock) return null;
        if (clock.intervalMs < 200 || clock.intervalMs > 1200) return null;
        return clock;
      };
      const gridOnsetAfter = (absTime, clock) => {
        const k = Math.ceil((absTime - clock.lastBeatAt) / clock.intervalMs);
        return clock.lastBeatAt + k * clock.intervalMs;
      };

      /* Channel-zap: while the portrait climbs its first
         act, the meta elements blink in turns — dim snaps
         and amber-lit holds, the blink interval breathing
         300ms → 60ms → 300ms like a roulette wheel spinning
         up and settling — and the small print occasionally
         scrambles into signal glyphs. Scrambles write to
         the elements' own first text nodes and are always
         restored; the build's stash/restore writes those
         same nodes, so the two systems never fight. */
      const startChannelZap = () => {
        const targets = [
          metaEl,
          kickerEl,
          identityEl,
          statusEl,
          microNoteEl,
          ...coordEls
        ].filter(el => isRendered(el));
        if (!targets.length) return () => {};
        const GLYPHS = 'ABCDEFGHJKMNPRSTUVXYZ0123456789/#';
        const textHosts = [metaEl, statusEl, identityEl].filter(el =>
          isRendered(el)
        );
        const saved = [];
        const scrambleOne = () => {
          const host = textHosts[Math.floor(Math.random() * textHosts.length)];
          if (!host) return;
          const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, {
            acceptNode: node =>
              node.nodeValue && node.nodeValue.trim()
                ? NodeFilter.FILTER_ACCEPT
                : NodeFilter.FILTER_REJECT
          });
          const node = walker.nextNode();
          if (!node) return;
          if (!saved.some(s => s.node === node)) {
            saved.push({ node, text: node.nodeValue });
          }
          node.nodeValue = node.nodeValue.replace(/[A-Z0-9]/gi, ch =>
            Math.random() < 0.55
              ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
              : ch
          );
        };
        let zapStopped = false;
        let zapTimer = 0;
        const zapStartedAt = performance.now();
        const tick = () => {
          if (zapStopped || stopped) return;
          const picks = [...targets]
            .sort(() => Math.random() - 0.5)
            .slice(0, 1 + Math.floor(Math.random() * 3));
          picks.forEach(el => {
            finaleAnims.push(
              el.animate(
                [
                  { opacity: '1', filter: 'brightness(1)' },
                  { opacity: '0.15', filter: 'brightness(1.7)', offset: 0.4 },
                  { opacity: '1', filter: 'brightness(1)' }
                ],
                { duration: 140, fill: 'none' }
              )
            );
          });
          if (Math.random() < 0.75 && textHosts.length) scrambleOne();
          /* The tuning is audible too — a zap crackle rides
             the ticks; soundZap throttles itself, so only a
             few of the blinks actually speak. */
          soundZap();
          const t = Math.min(1, (performance.now() - zapStartedAt) / 1100);
          const interval = 300 - Math.sin(Math.PI * t) * 240;
          zapTimer = window.setTimeout(tick, interval);
          timers.add(zapTimer);
        };
        tick();
        const stopZap = () => {
          if (zapStopped) return;
          zapStopped = true;
          window.clearTimeout(zapTimer);
          saved.forEach(({ node, text }) => {
            node.nodeValue = text;
          });
          saved.length = 0;
        };
        finaleCleanups.push(stopZap);
        return stopZap;
      };

      /* CRT burst: a canvas of analogue noise at whisper
         opacity over the portrait zone, with a single
         scanline sweeping through it — the ~500ms the
         portrait sags mid-rise, the broadcast still
         hunting for its lock. */
      const fireStaticBurst = () => {
        const zone = $('.hero-profile-zone');
        if (!zone || !profileImg) return;
        /* The visible static gets its audible twin: a soft
           noise bed under the same half-second. */
        soundStaticBurst();
        const wrap = document.createElement('div');
        wrap.className = 'hero-crt';
        wrap.setAttribute('aria-hidden', 'true');
        const canvas = document.createElement('canvas');
        canvas.className = 'hero-crt-noise';
        canvas.width = 144;
        canvas.height = 160;
        const scan = document.createElement('div');
        scan.className = 'hero-crt-scan';
        wrap.appendChild(canvas);
        wrap.appendChild(scan);
        zone.appendChild(wrap);

        const nctx = canvas.getContext('2d');
        let burstStopped = false;
        const drawNoise = () => {
          if (!nctx) return;
          const img = nctx.createImageData(canvas.width, canvas.height);
          const data = img.data;
          for (let p = 0; p < data.length; p += 4) {
            const v = Math.floor(Math.random() * 255);
            data[p] = v;
            data[p + 1] = v;
            data[p + 2] = v;
            data[p + 3] = 255;
          }
          nctx.putImageData(img, 0, 0);
        };
        const noiseLoop = () => {
          if (burstStopped || stopped) return;
          drawNoise();
          requestAnimationFrame(noiseLoop);
        };
        drawNoise();
        requestAnimationFrame(noiseLoop);

        finaleAnims.push(
          wrap.animate(
            [
              { opacity: '0' },
              { opacity: '1', offset: 0.12 },
              { opacity: '1', offset: 0.82 },
              { opacity: '0', offset: 1 }
            ],
            { duration: 520, fill: 'none' }
          ),
          scan.animate(
            [
              { transform: 'translateY(-110%)' },
              { transform: 'translateY(480%)' }
            ],
            { duration: 500, easing: 'ease-in-out', fill: 'none' }
          )
        );
        const stopBurst = () => {
          burstStopped = true;
          wrap.remove();
        };
        finaleCleanups.push(stopBurst);
        later(stopBurst, 560);
      };

      /* Montage rhythm: the circle draw starts the moment
         the stage opens (its selection box tracks the zone
         while it settles) and the portrait starts rising
         while Linus is still finishing the circle. But the
         words do NOT race the portrait — they wait for it
         to land, plus a half-second of stillness, and only
         then take their entrance. Each hit lands roughly on
         the build's 150 BPM pulse. */
      const beatEl = $('.beat-circle');
      revealExtra($('.hero-profile-zone'), 1);
      if (beatEl) beatEl.style.scale = '0.9';

      /* 1 — the beat circle, drawn by Linus like any shape.
         His first stroke is also the music's escalation:
         the vocal loop enters here (the music engine hears
         the signal and switches bar-quantized, so the rap
         layers in on the grid the bed has been keeping). */
      signalCircleBuildStart();
      const circleJob = drawTask(1, '.beat-circle', 'Shape · Beat Circle', { drawMs: 560, frameSel: '.beat-disc' });
      await wait(1000);
      if (stopped) return;

      /* 2 — the portrait rises from below, mid-draw. No
         cursor. The headline is revealed alongside, its
         words held invisible individually, so the h1's zoom
         reveal settles before the glide is measured; the
         circle pops to full size as it lands. */
      if (titleEl && titleWords.length === 2) {
        titleWords.forEach(el => {
          el.style.transition = 'none';
          el.style.opacity = '0';
        });
        revealExtra(titleEl, 0);
      }
      let photoStartedAt = performance.now();
      let stopZap = null;
      if (profileImg) {
        /* Quantization, part one: with the song playing,
           hold the rise for the fraction of a beat that
           makes its LANDING (start + 1900ms) fall on the
           next predicted onset — never more than one
           interval, and nothing at all without a live grid,
           so a songless finale keeps today's exact timing. */
        const clock0 = gachaFx ? beatGrid() : null;
        if (clock0) {
          const plannedLanding = performance.now() + 1900;
          const shift = gridOnsetAfter(plannedLanding, clock0) - plannedLanding;
          if (shift > 0) {
            await wait(shift);
            if (stopped) return;
          }
        }
        /* The rise is a three-act move, not a slide: up to
           the middle, a half-second hold that sags a touch
           back down, then the climb home. Keyframed with the
           Web Animations API; the inline translate already
           holds the final seat underneath, so the animation
           can simply be dropped when it ends. */
        photoStartedAt = performance.now();
        /* The disc rides under the portrait for the whole
           rise, so it must be fully lit before the first
           frame of it: Linus's reveal starts the root's
           .9s CSS fade, which would still be mid-fade here.
           Complete the fade instantly at the rise's start —
           the build's construction show is untouched, only
           the finale never sees the disc below opacity 1.
           The inline props are swept by the finale cleanup
           so the handover returns the root to pure CSS
           control (where .is-active holds it at 1 anyway). */
        if (beatEl) {
          beatEl.style.transition = 'none';
          beatEl.style.opacity = '1';
          finaleCleanups.push(() => {
            beatEl.style.removeProperty('opacity');
            beatEl.style.removeProperty('transition');
          });
        }
        profileImg.style.transition = 'opacity 640ms ease';
        profileImg.style.opacity = '1';
        profileImg.style.translate = '0px 0px';
        finaleAnims.push(
          profileImg.animate(
            [
              { translate: '0px 76px', easing: 'cubic-bezier(.22,.9,.28,1)' },
              { translate: '0px 36px', offset: 0.34, easing: 'ease-in-out' },
              { translate: '0px 45px', offset: 0.6, easing: 'cubic-bezier(.22,.9,.28,1)' },
              { translate: '0px 0px', offset: 1 }
            ],
            { duration: 1900, fill: 'none' }
          )
        );
        soundPop(1);
        countLayer();
        /* The broadcast starts tuning as the portrait
           climbs, and the static burst is timed into the
           sag (the rise's 0.34 → 0.60 stretch, ≈ start +
           646ms). */
        if (gachaFx) {
          stopZap = startChannelZap();
          const toSag = 646 - (performance.now() - photoStartedAt);
          later(() => {
            if (!stopped) fireStaticBurst();
          }, Math.max(0, toSag));
        }
      }
      if (beatEl) {
        beatEl.style.transition = 'scale 620ms cubic-bezier(.22,1.3,.36,1)';
        beatEl.style.scale = '1';
      }
      await circleJob;
      if (stopped) return;
      /* Linus's job is done — like every finished agent he
         drifts down to the standby row instead of freezing
         at the circle while the portrait and the headline
         perform without him. */
      parkAgent(1);
      /* The portrait's second climb gets its surge: fire it
         at the resume point of the rise (start + 1140ms),
         anchored to the portrait's own clock. */
      const toResume = 1140 - (performance.now() - photoStartedAt);
      if (toResume > 0) await wait(toResume);
      if (stopped) return;
      window.dispatchEvent(new CustomEvent('hero-beat-surge'));
      /* The resume is the rarity confirmation: the tuning
         stops (the screens have locked) and the beat circle
         takes its gold treatment from here on. */
      if (stopZap) stopZap();
      if (gachaFx) {
        window.dispatchEvent(new CustomEvent('hero-beat-gold'));
        /* The confirmation is a sound as much as a colour:
           the gold arpeggio lands on this exact tick. */
        soundGoldConfirm();
      }
      if (beatEl) {
        finaleAnims.push(
          beatEl.animate(
            [
              { scale: '1' },
              { scale: '1.055', offset: 0.35 },
              { scale: '1', offset: 1 }
            ],
            { duration: 620, easing: 'ease-out', fill: 'none' }
          )
        );
      }
      /* The portrait LANDS at the end of its rise (start +
         1900ms): the thump marks the arrival. */
      const toLand = 1900 - (performance.now() - photoStartedAt);
      if (toLand > 0) await wait(toLand);
      if (stopped) return;
      /* No shake at the portrait's landing (Raka: it still
         read as delayed) — only the thump stays. The light
         tremor now belongs to the headline's hit alone. */
      soundThump();
      /* The landing itself wears the reveal's texture: for
         a few frames the portrait materializes — a chroma
         copy splits ±6px and rejoins, two horizontal slices
         shear and settle. Displacement of the IMAGE, not a
         jolt of the element: the portrait's own transform
         and translate are never touched, and there is no
         flash. The copies ride finaleGhosts, so a skip
         sweeps them away with the headline's ghosts. */
      if (gachaFx && profileImg) {
        const zone = $('.hero-profile-zone');
        if (zone) {
          const mkCopy = (cls, clip) => {
            const c = profileImg.cloneNode();
            c.removeAttribute('id');
            c.removeAttribute('data-parallax');
            c.removeAttribute('data-parallax-scroll');
            c.removeAttribute('data-build');
            c.classList.add('hero-materialize-copy', cls);
            if (clip) c.style.clipPath = clip;
            c.alt = '';
            c.setAttribute('aria-hidden', 'true');
            zone.appendChild(c);
            finaleGhosts.push(c);
            return c;
          };
          const chroma = mkCopy('hero-materialize-copy--chroma', null);
          const sliceA = mkCopy('hero-materialize-copy--slice', 'inset(16% 0 66% 0)');
          const sliceB = mkCopy('hero-materialize-copy--slice', 'inset(57% 0 21% 0)');
          finaleAnims.push(
            chroma.animate(
              [
                { translate: '6px 0px', opacity: '0.55' },
                { translate: '0px 0px', opacity: '0' }
              ],
              { duration: 240, easing: 'ease-out', fill: 'none' }
            ),
            sliceA.animate(
              [
                { translate: '-8px 0px', opacity: '0.85' },
                { translate: '0px 0px', opacity: '0' }
              ],
              { duration: 200, easing: 'ease-out', fill: 'none' }
            ),
            sliceB.animate(
              [
                { translate: '9px 0px', opacity: '0.85' },
                { translate: '0px 0px', opacity: '0' }
              ],
              { duration: 215, easing: 'ease-out', fill: 'none' }
            )
          );
          later(() => {
            chroma.remove();
            sliceA.remove();
            sliceB.remove();
          }, 340);
        }
      }
      /* Patience: the words do NOT race the portrait. They
         wait until it has fully landed, plus a half-second
         of stillness, and only then start. Quantization,
         part two: the headline hit is the anchor beat of
         the whole finale, so its schedule wins — the wait
         is centred on the predicted onset grid (the hit
         itself lands 430 + 480ms of choreography after the
         words start), still within one interval either way.
         The portrait's landing was aligned by its start;
         if the two ever disagree, this one takes it. */
      let toWords = 1900 + 500 - (performance.now() - photoStartedAt);
      const clock1 = gachaFx ? beatGrid() : null;
      if (clock1) {
        const hitAbs = photoStartedAt + 2400 + 910;
        const k = Math.round((hitAbs - clock1.lastBeatAt) / clock1.intervalMs);
        const onset = clock1.lastBeatAt + k * clock1.intervalMs;
        const delta = onset - hitAbs;
        if (Math.abs(delta) <= clock1.intervalMs) toWords += delta;
      }
      if (toWords > 0) await wait(toWords);
      if (stopped) return;
      /* No surge at the start any more: the beat now lands
         WITH the words, at their impact (see the hit below). */

      /* 3 — the headline: both words start stacked below the
         stage centre — the offset is solved through each
         word's own warp matrix, so the start point is exact —
         and ease in to their seats together. No cursor. */
      if (titleEl && titleWords.length === 2) {
        const stage = root.getBoundingClientRect();
        const heroCx = stage.left + stage.width / 2;
        /* The stack point sits BELOW the stage centre, over
           the portrait's chest — dead centre read as floating
           in empty space between the two seats. */
        const heroCy = stage.top + stage.height / 2 + 84;
        titleWords.forEach(el => {
          const r = el.getBoundingClientRect();
          let a = 1;
          let b = 0;
          let c = 0;
          let d = 1;
          const cs = getComputedStyle(el).transform;
          if (cs && cs.startsWith('matrix3d')) {
            const v = cs.slice(9, -1).split(',').map(Number);
            a = v[0];
            b = v[1];
            c = v[4];
            d = v[5];
          } else if (cs && cs.startsWith('matrix(')) {
            const v = cs.slice(7, -1).split(',').map(Number);
            a = v[0];
            b = v[1];
            c = v[2];
            d = v[3];
          }
          const sx = heroCx - (r.left + r.width / 2);
          const sy = heroCy - (r.top + r.height / 2);
          const det = a * d - b * c || 1;
          let lx = (d * sx - c * sy) / det;
          let ly = (-b * sx + a * sy) / det;
          el.style.transition = 'none';
          el.style.translate = `${lx}px ${ly}px`;
          el.style.scale = '0.94';
          el.style.opacity = '0';
          /* One correction pass: the 2x2 solve ignores the
             warp's perspective terms, which drift the start
             point a few dozen px off centre at this offset.
             Measure where the word actually landed and nudge
             by the residual, so both words truly stack on
             the centre before they burst out. */
          const r2 = el.getBoundingClientRect();
          const rx = heroCx - (r2.left + r2.width / 2);
          const ry = heroCy - (r2.top + r2.height / 2);
          lx += (d * rx - c * ry) / det;
          ly += (-b * rx + a * ry) / det;
          el.style.translate = `${lx}px ${ly}px`;
        });
        void root.offsetWidth;
        /* ===== The entrance, ZZZ-style: three hits =====
           The style does not change — same words, same warp,
           same colours. Only the animation and the beat do.
           (1) ANTICIPATION: one beat (400ms) of signal
           stutter at the stack — the words flicker like a
           TV catching its channel while slice ghosts jitter
           sideways. (2) THE THROW: a fast snap to the seats.
           (3) THE HIT: the landing lands ON the beat — the
           circle surges, a low thump sounds, the words punch
           scale for a few frames, the ghosts split off the
           seats and die, and the stage shakes a few pixels.
           The ghosts are clones of the words themselves
           (same layout box, same warp matrix, same letters),
           tinted amber and white and clipped to horizontal
           bands; they live only for this sequence. All
           animations are fill:'none' and the hand-offs are
           synchronous, so the inline styles underneath always
           hold the resting state. */
        const shellEl = root.querySelector('.hero-system-shell');
        const relToShell = el => {
          let x = 0;
          let y = 0;
          let n = el;
          while (n && n !== shellEl) {
            x += n.offsetLeft;
            y += n.offsetTop;
            n = n.offsetParent;
          }
          return { x, y };
        };
        const ghostOf = [];
        if (shellEl) {
          titleWords.forEach((el, wi) => {
            const pos = relToShell(el);
            const warp = getComputedStyle(el).transform;
            ['a', 'b'].forEach(kind => {
              const g = el.cloneNode(true);
              g.classList.add('hero-glitch-ghost', `hero-glitch-ghost--${kind}`);
              g.style.position = 'absolute';
              g.style.left = `${pos.x}px`;
              g.style.top = `${pos.y}px`;
              g.style.width = `${el.offsetWidth}px`;
              g.style.height = `${el.offsetHeight}px`;
              g.style.transform = warp;
              g.style.translate = el.style.translate;
              g.style.opacity = '0';
              g.style.margin = '0';
              g.style.pointerEvents = 'none';
              g.style.zIndex = '30';
              shellEl.appendChild(g);
              finaleGhosts.push(g);
              ghostOf.push({ g, wi, kind });
            });
          });
        }
        const stackOf = titleWords.map(el => {
          const parts = el.style.translate.split(' ').map(parseFloat);
          return { x: parts[0] || 0, y: parts[1] || 0 };
        });

        /* (1) anticipation — one beat of signal stutter */
        const stutterAnims = [];
        titleWords.forEach((el, wi) => {
          const { x, y } = stackOf[wi];
          el.style.transition = '';
          el.style.scale = '0.94';
          stutterAnims.push(
            el.animate(
              [
                { translate: `${x}px ${y}px`, opacity: '0' },
                { translate: `${x + 7}px ${y}px`, opacity: '0.85', offset: 0.18 },
                { translate: `${x - 6}px ${y}px`, opacity: '0.2', offset: 0.38 },
                { translate: `${x + 3}px ${y}px`, opacity: '0.9', offset: 0.58 },
                { translate: `${x - 2}px ${y}px`, opacity: '0.35', offset: 0.78 },
                { translate: `${x}px ${y}px`, opacity: '1', offset: 1 }
              ],
              { duration: 400, fill: 'none' }
            )
          );
        });
        ghostOf.forEach(({ g, wi, kind }) => {
          const { x, y } = stackOf[wi];
          const dir = kind === 'a' ? 1 : -1;
          /* The ghosts are a channel that has not locked:
             their slices do not drift, they ZAP — jump-cut
             steps (steps(1) easing between keyframes) at
             jittered offsets, until the throw locks them. */
          const j = () => dir * rand(7, 16);
          stutterAnims.push(
            g.animate(
              [
                { translate: `${x + j()}px ${y}px`, opacity: '0', easing: 'steps(1, jump-end)' },
                { translate: `${x + j()}px ${y}px`, opacity: '0.55', offset: 0.22, easing: 'steps(1, jump-end)' },
                { translate: `${x - j()}px ${y}px`, opacity: '0.12', offset: 0.45, easing: 'steps(1, jump-end)' },
                { translate: `${x + j()}px ${y}px`, opacity: '0.5', offset: 0.68, easing: 'steps(1, jump-end)' },
                { translate: `${x}px ${y}px`, opacity: '0', offset: 1 }
              ],
              { duration: 400, fill: 'none' }
            )
          );
        });
        finaleAnims.push(...stutterAnims);
        soundTick(1);
        /* The stutter speaks in its own voice: micro VHS
           tracking tears torn inside the sound at the
           ghosts' jump-cut offsets. Its stop hook joins
           the finale cleanups, so a skip mid-stutter cuts
           the tears' scheduled tails instead of letting
           them play out over the revealed hero. */
        soundTextGlitch();
        finaleCleanups.push(soundTextGlitchStop);
        await wait(430);
        if (stopped) return;
        stutterAnims.forEach(anim => {
          try {
            anim.cancel();
          } catch {
            /* already finished */
          }
        });

        /* (2) the throw — a fast snap to the seats */
        ghostOf.forEach(({ g }) => {
          g.style.opacity = '0';
        });
        titleWords.forEach((el, wi) => {
          const { x, y } = stackOf[wi];
          el.style.translate = '0px 0px';
          el.style.scale = '1';
          el.style.opacity = '1';
          finaleAnims.push(
            el.animate(
              [
                { translate: `${x}px ${y}px`, scale: '0.94' },
                { translate: '0px 0px', scale: '1' }
              ],
              { duration: 460, easing: 'cubic-bezier(.22,1.15,.36,1)', fill: 'none' }
            )
          );
        });
        /* The throw has a voice too: a decisive surf zap
           with a scratch in it, resolving into a hard
           clack as the words reach their seats. */
        soundTextSnap();
        /* The words are seating — the brand reveal's
           one-second clock starts in this same breath. */
        signalHeadlineLandedOnce();
        await wait(480);
        if (stopped) return;

        /* (3) the hit — everything lands on the beat */
        window.dispatchEvent(new CustomEvent('hero-beat-surge'));
        soundThump();
        /* The tremor's skin: a low judder of sub thocks
           across the shake's 150 ms, layered on the thump
           (the anchor itself is untouched). */
        soundTextTremor();
        countLayer();
        if (beatEl) {
          finaleAnims.push(
            beatEl.animate(
              [
                { scale: '1' },
                { scale: '1.055', offset: 0.35 },
                { scale: '1', offset: 1 }
              ],
              { duration: 620, easing: 'ease-out', fill: 'none' }
            )
          );
        }
        /* The stage takes this hit too — the same light
           tremor as the portrait's landing. */
        lightShake();
        titleWords.forEach(el => {
          finaleAnims.push(
            el.animate(
              [
                { scale: '1', filter: 'brightness(1)' },
                { scale: '1.035', filter: 'brightness(1.3)', offset: 0.3 },
                { scale: '1', filter: 'brightness(1)', offset: 1 }
              ],
              { duration: 200, easing: 'ease-out', fill: 'none' }
            )
          );
        });
        ghostOf.forEach(({ g, kind }) => {
          const dir = kind === 'a' ? 1 : -1;
          g.style.translate = '0px 0px';
          finaleAnims.push(
            g.animate(
              [
                { translate: `${dir * 11}px 0px`, opacity: '0.55' },
                { translate: '0px 0px', opacity: '0' }
              ],
              { duration: 210, easing: 'ease-out', fill: 'none' }
            )
          );
        });
        await wait(300);
        if (stopped) return;
        finaleGhosts.forEach(g => g.remove());
        finaleGhosts.length = 0;
        ghostOf.length = 0;
        titleWords.forEach(el => {
          el.style.translate = '';
          el.style.scale = '';
          el.style.opacity = '';
          el.style.transition = '';
        });

        /* Settle — the results grid filling in: every meta
           element blinks its lock-in, one after another at
           an 80ms stagger, and the hero is handed over in
           its finished state. */
        if (gachaFx) {
          const lockTargets = [
            metaEl,
            kickerEl,
            identityEl,
            statusEl,
            microNoteEl,
            ...coordEls
          ].filter(el => isRendered(el));
          lockTargets.forEach((el, idx) => {
            finaleAnims.push(
              el.animate(
                [
                  { opacity: '1' },
                  { opacity: '0.2', offset: 0.45 },
                  { opacity: '1' }
                ],
                { duration: 170, delay: idx * 80, fill: 'none' }
              )
            );
          });
          if (lockTargets.length) {
            await wait(lockTargets.length * 80 + 190);
            if (stopped) return;
          }
        }
      }
      root.classList.remove('hero-finale');

      guideRef.current?.classList.remove('is-on');
      guideYRef.current?.classList.remove('is-on');
      if (hudTextRef.current) {
        hudTextRef.current.textContent = `Build complete · ${totalLayers} layers`;
      }
      soundChime();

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
      window.clearTimeout(resizeSettleId);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('touchend', unlockAudio);
      window.removeEventListener('click', unlockAudio);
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
