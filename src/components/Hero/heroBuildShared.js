/*
 * Hero swarm build — shared gate.
 *
 * The build plays on every fresh page load (no "once per session"
 * storage: a stored flag is exactly how a choreography like this
 * gets seen once by accident and then never again). The only
 * opt-outs are an explicit `?build=off` in the URL and visitors who
 * prefer reduced motion.
 *
 * Both the Hero (which renders the swarm) and useReveal (which must
 * keep its hands off the hero elements while the swarm owns them)
 * consult this same function, so they can never disagree within a
 * page load.
 */

export function shouldPlayHeroBuild() {
  if (typeof window === 'undefined') return false;

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('build') === 'off') return false;
  } catch {
    /* malformed URL — ignore and play */
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }

  return true;
}

/*
 * Press-start gate: the page opens behind a splash screen that
 * waits for a genuine "start" gesture (click / Enter) before
 * anything plays. The gesture doubles as the audio unlock —
 * browsers refuse WebAudio before one — so the swarm's sounds
 * can be live from the first tick. Opt out with `?start=off`.
 */
let startResolve = null;
let startPromise = null;
let startPressed = false;

export function shouldShowStartGate() {
  if (typeof window === 'undefined') return false;

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('start') === 'off') return false;
  } catch {
    /* malformed URL — ignore and show the gate */
  }

  return true;
}

export function signalStartPressed() {
  startPressed = true;
  if (startResolve) startResolve();
}

export function whenStartPressed() {
  if (!shouldShowStartGate() || startPressed) return Promise.resolve();
  if (!startPromise) {
    startPromise = new Promise(resolve => {
      startResolve = resolve;
    });
  }
  return startPromise;
}

/*
 * The page opens behind a full-screen loader (`body.is-loading`,
 * #loader). A build that starts on mount would play underneath it,
 * so the choreography waits until the loader has actually gone:
 * the body class is removed and the loader node is hidden/removed.
 * Resolves anyway after `timeoutMs` so the hero can never be held
 * hostage by a loader that fails to finish.
 */
export function whenLoaderDone(timeoutMs = 4500) {
  if (typeof window === 'undefined') return Promise.resolve();

  return new Promise(resolve => {
    const startedAt = Date.now();

    const check = () => {
      const loader = document.getElementById('loader');
      const loaderGone =
        !loader ||
        loader.classList.contains('loader-hidden') ||
        loader.getBoundingClientRect().height === 0;

      const bodyReady = !document.body.classList.contains('is-loading');

      if ((loaderGone && bodyReady) || Date.now() - startedAt > timeoutMs) {
        window.clearInterval(timer);
        resolve();
      }
    };

    const timer = window.setInterval(check, 100);
    check();
  });
}

/* The build may begin only when BOTH gates are open: the loader
   has finished and the visitor has pressed start. */
export function whenReadyToBuild(timeoutMs = 4500) {
  return Promise.all([whenLoaderDone(timeoutMs), whenStartPressed()]);
}

/*
 * Headline landed: the moment SYSTEM/THINKER are seated — the
 * natural finale's throw (where soundTextSnap fires), or the
 * moment finish() force-seats them on a skip / Esc / timeout,
 * or, when the build never plays (?build=off, reduced motion),
 * the moment Hero mounts with the words already in place.
 * Signalled from HeroBuild/Hero; consumed by the brand reveal
 * coordination below. Same promise-pair shape as the start
 * gate above.
 */
let headlineResolve = null;
let headlinePromise = null;
let headlineLanded = false;

export function signalHeadlineLanded() {
  headlineLanded = true;
  if (headlineResolve) headlineResolve();
}

export function whenHeadlineLanded() {
  if (headlineLanded) return Promise.resolve();
  if (!headlinePromise) {
    headlinePromise = new Promise(resolve => {
      headlineResolve = resolve;
    });
  }
  return headlinePromise;
}

/*
 * Brand reveal coordination (v64). The navbar brand's
 * glitch-in used to ride the gate's exit (PressStart, +550 ms);
 * Raka retimed it: at the exit the brand loses the attention
 * battle to the swarm build, so it now materialises one
 * second AFTER the headline lands — the eye is released, and
 * the bar sits right above the words it just watched land.
 *
 * Due = the start press has happened (the gate is on its way
 * out) AND the headline landed + BRAND_GLITCH_DELAY_MS.
 * Failsafe: BRAND_FAILSAFE_MS after the start press the brand
 * is due regardless — signalStartPressed fires as the gate's
 * exit begins (gone ≈ +670 ms later), so the failsafe lands
 * ≈19 s after the gate has fully lifted, inside the "never
 * later than ~20 s after gate exit" bound, and a stalled or
 * silenced build can never strand an invisible brand. (The
 * build's own force-finish is 22 s; the brand does not wait
 * for it.)
 */
export const BRAND_GLITCH_DELAY_MS = 1000;
export const BRAND_FAILSAFE_MS = 20000;

let brandDuePromise = null;

export function whenBrandRevealDue() {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!brandDuePromise) {
    brandDuePromise = new Promise(resolve => {
      let done = false;
      const fire = () => {
        if (done) return;
        done = true;
        resolve();
      };
      Promise.all([whenStartPressed(), whenHeadlineLanded()]).then(() => {
        window.setTimeout(fire, BRAND_GLITCH_DELAY_MS);
      });
      whenStartPressed().then(() => {
        window.setTimeout(fire, BRAND_FAILSAFE_MS);
      });
    });
  }
  return brandDuePromise;
}
