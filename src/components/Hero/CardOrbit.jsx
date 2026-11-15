import { useEffect, useRef } from 'react';
import '../../styles/card-orbit.css';

/* CardOrbit — paper-thin cards riding a shallow cylinder arc
   around the portrait's head: the Focus / Ideas / Plan pills.
   Each card is seven vertical strips on a local cylinder, so it
   bends like paper — real front and back faces, zero thickness.
   The whole constellation only sways a few degrees with the
   cursor; it never orbits behind the portrait on its own.

   Seating: the wrapper hangs on the portrait asset's head anchor
   (44.4% / 25.2% of the profile-zone box) inside
   .hero-profile-zone. Internally everything is laid out in a
   960px reference space and scaled to the zone by a
   ResizeObserver, so the approved proportions hold at any
   viewport. Both scene wrappers carry the portrait image's own
   data-parallax values, so the parallax engine moves cards and
   portrait in lockstep and the anchor never drifts.

   Two layers, one scene (v85): the constellation is rendered
   twice — a back layer at z-index 1 (below the portrait image
   at z-index 2, above the glow disc it ties with and follows
   in DOM order) and the front layer at z-index 3. The portrait
   is sandwiched between them, so a card travelling the back
   arc is genuinely occluded by the portrait and only emerges
   as it rounds the side. Per frame, each card is visible in
   exactly one layer, chosen by its live world angle. The
   orbit tracks live only in the front layer (no double-draw).

   Entrance (v83 design, v85 mechanics): each card wraps in
   around the ring's cylinder — a sheet of paper circling a
   bottle. It starts at a ring angle behind the portrait
   (a0, where its printed back faces the viewer) and sweeps
   along the arc to its seat angle (a), overshooting slightly
   past the seat on an easeOutBack curve before settling
   back. The flight is driven by the sway loop below (not CSS
   keyframes) so the layer gating can follow the live angle.
   Entrance order is Raka's: Plan first, then Focus, then
   Ideas, half a second apart (v84), starting when `active`
   flips — the old fade-in's trigger and timing slot.

   v86 tried gating the back layer by the portrait's alpha
   silhouette (opacity following how much of the card sat
   inside the body's shadow); on Raka's machine the backs
   still showed. v87 is his call, and it is absolute: while
   a card is on the back arc it is not drawn at all — in
   either layer. It appears as it rounds the side into the
   front arc and sweeps to its seat. The back layer remains
   in the DOM (stacking sandwich unchanged) but the flight
   never shows a card in it.

   v66: the cards themselves were halved (98 x 42 in reference
   space) at Raka's call — the ring radius and the cards'
   seats are unchanged.
   v67: cards grew ~30% and widened from 21:9 to 24:9
   (144 x 54), every inner element rescaled by the same factor.
   v76: Raka pulled the constellation to a pose he liked with
   his cursor (ring sway about -7 deg) and asked for that pose
   as the default, so the -7 is baked into the card angles;
   the sway now centres on this pose. The two photo cards
   were removed in v75. */

const W = 144;
const N = 7;
const SW = W / N;
const R = 285;
const DEMO_W = 960;
const ENTER_MS = 900;

/* The entrance easing — cubic-bezier(0.34, 1.4, 0.64, 1),
   evaluated in JS so the flight and the layer gating share
   one clock. y can exceed 1 mid-curve: that overshoot is the
   settle-past-the-seat Raka asked for. */
function easeFlight(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const x1 = 0.34;
  const y1 = 1.4;
  const x2 = 0.64;
  const y2 = 1;
  let t = x;
  for (let i = 0; i < 5; i += 1) {
    const cx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
    const dx = 3 * (1 - t) * (1 - t) * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(dx) < 1e-6) break;
    t += (x - cx) / dx;
    t = Math.min(1, Math.max(0, t));
  }
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
}

const CARDS = [
  { a: -13, a0: -168, y: 159, kind: 'text', icon: 'bi-bullseye', chipCls: 'amber', title: 'Focus', sub: 'Deep work, bigger systems', enterDelay: 0.85 },
  { a: -4, a0: -184, y: 243, kind: 'text', icon: 'bi-lightbulb', chipCls: 'amber', title: 'Ideas', sub: 'Capture everything', enterDelay: 1.35 },
  { a: 30, a0: -152, y: 158, kind: 'text', icon: 'bi-clock-history', chipCls: 'orange', title: 'Plan', sub: 'Ship on schedule', enterDelay: 0.35 }
];

const BASE = import.meta.env.BASE_URL;

function CardFront({ card }) {
  if (card.kind === 'text') {
    return (
      <div className="co-front">
        <div className="co-row">
          <div className={`co-chip ${card.chipCls}`}>
            <i className={`bi ${card.icon}`} aria-hidden="true" />
          </div>
          <div>
            <h3>{card.title}</h3>
            <p>{card.sub}</p>
          </div>
        </div>
      </div>
    );
  }
  const src = card.kind === 'jakarta'
    ? `${BASE}images/orbit-jakarta.jpg`
    : `${BASE}images/orbit-workspace.webp`;
  return (
    <div className={`co-art co-photo co-${card.kind}`}>
      <img src={src} alt="" draggable="false" />
      <div className="co-photo-tint" />
    </div>
  );
}

function PaperCard({ card, hidden = false }) {
  return (
    <div
      className="co-card"
      data-angle={card.a}
      style={{
        transform: `translate(-50%,-50%) translateY(${card.y}px) rotateY(${card.a}deg) translateZ(${R}px)`,
        ...(hidden ? { visibility: 'hidden' } : null)
      }}
    >
      <div className="co-bend">
        {Array.from({ length: N }, (_, i) => (
          <div className="co-strip" key={i}>
            <div className="co-face co-front-face">
              <div className="co-slice" style={{ transform: `translateX(${-i * SW}px)` }}>
                <CardFront card={card} />
              </div>
              <div className="co-shade" />
            </div>
            <div className="co-face co-back-face">
              <div className="co-back-strip">
                <div className="co-back-diamond" />
              </div>
              <div className="co-shade" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function OrbitScene({ layer, active, register }) {
  const back = layer === 'back';
  return (
    <div
      ref={el => register(layer, 'root', el)}
      className={`card-orbit${back ? ' card-orbit--back' : ''}${active ? ' is-active' : ''}`}
      data-parallax="0.055"
      data-parallax-scroll="0.24"
      aria-hidden="true"
    >
      <div className="co-scale" ref={el => register(layer, 'scale', el)}>
        <div className="co-world">
          <div className="co-tilt" ref={el => register(layer, 'tilt', el)}>
            {!back && <div className="co-track" />}
            {!back && <div className="co-track co-t2" />}
            <div className="co-ring" ref={el => register(layer, 'ring', el)}>
              {CARDS.map(card => (
                <PaperCard card={card} key={`${card.kind}-${card.a}`} hidden={back} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CardOrbit({ active = false }) {
  const scenesRef = useRef({ back: {}, front: {} });
  const enterStartRef = useRef(null);

  const register = (layer, key, el) => {
    if (el) scenesRef.current[layer][key] = el;
  };

  /* The entrance clock starts when the build hands over —
     the same flip that starts the root fade. */
  useEffect(() => {
    if (active && enterStartRef.current === null) {
      enterStartRef.current = performance.now();
    }
  }, [active]);

  /* Scale the demo space to the profile zone's rendered
     width — one observer, both layers. */
  useEffect(() => {
    const scenes = scenesRef.current;
    const zone = scenes.front.root?.offsetParent;
    if (!zone) return undefined;
    const apply = () => {
      const s = zone.clientWidth / DEMO_W;
      [scenes.back.scale, scenes.front.scale].forEach(el => {
        if (el) el.style.transform = `scale(${s.toFixed(4)})`;
      });
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(zone);
    return () => ro.disconnect();
  }, []);

  /* Sway + breathing bend + per-strip shading + the
     entrance flight with its layer gating. */
  useEffect(() => {
    const scenes = scenesRef.current;
    const layers = ['back', 'front'].map(name => {
      const parts = scenes[name];
      if (!parts.root || !parts.ring || !parts.tilt) return null;
      return {
        name,
        ring: parts.ring,
        tilt: parts.tilt,
        cards: [...parts.root.querySelectorAll('.co-card')].map(cardEl => ({
          el: cardEl,
          bend: cardEl.querySelector('.co-bend'),
          strips: [...cardEl.querySelectorAll('.co-strip')].map(st => ({
            el: st,
            shades: st.querySelectorAll('.co-shade')
          }))
        }))
      };
    }).filter(Boolean);
    if (!layers.length) return undefined;

    const angles = CARDS.map(c => c.a);
    const seatTransform = ci => {
      const c = CARDS[ci];
      return `translate(-50%,-50%) translateY(${c.y}px) rotateY(${c.a}deg) translateZ(${R}px)`;
    };

    const render = (now, theta) => {
      const t = now / 1000;
      layers.forEach(({ cards }) => {
        cards.forEach((card, ci) => {
          const phase = ci * 1.37;
          const B = 26 + 4.5 * Math.sin(t * 0.6 + phase);
          const half = (B / 2) * (Math.PI / 180);
          const rho = (W / 2) / Math.sin(half);
          if (card.bend) card.bend.style.transform = `translateZ(${(-rho + 2).toFixed(2)}px)`;
          card.strips.forEach((s, i) => {
            const phi = -B / 2 + (i + 0.5) * (B / N);
            s.el.style.transform = `rotateY(${phi.toFixed(3)}deg) translateZ(${rho.toFixed(2)}px)`;
            const facing = Math.cos(((theta + angles[ci] + phi) * Math.PI) / 180);
            const shade = facing > 0 ? (1 - facing) * 0.3 : 0.3 + -facing * 0.22;
            s.shades.forEach(sh => { sh.style.opacity = shade.toFixed(3); });
          });
        });
      });
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      layers.forEach(({ tilt }) => { tilt.style.transform = 'rotateX(8deg)'; });
      render(0, 0);
      return undefined;
    }

    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;
    let theta = 0;
    let raf = 0;
    let visible = true;
    let enterDone = false;

    const onMouse = e => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('mousemove', onMouse, { passive: true });

    const hero = document.getElementById('hero-section');
    let io = null;
    if (hero && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(entries => {
        visible = entries[0]?.isIntersecting ?? true;
      }, { threshold: 0.02 });
      io.observe(hero);
    }

    /* One frame of the entrance: advance every card's angle
       along its arc and show each card in the one layer its
       world angle belongs to. Returns true once every card
       has landed. */
    const runEntrance = now => {
      const start = enterStartRef.current;
      if (start === null) return false;
      let allDone = true;
      CARDS.forEach((c, ci) => {
        const local = now - start - c.enterDelay * 1000;
        let ang;
        if (local < 0) {
          ang = c.a0;
          allDone = false;
        } else if (local >= ENTER_MS) {
          ang = c.a;
        } else {
          ang = c.a0 + (c.a - c.a0) * easeFlight(local / ENTER_MS);
          allDone = false;
        }
        angles[ci] = ang;
        const frontArc = Math.cos(((ang + theta) * Math.PI) / 180) >= 0;
        layers.forEach(({ name, cards }) => {
          const el = cards[ci]?.el;
          if (!el) return;
          el.style.transform = `translate(-50%,-50%) translateY(${c.y}px) rotateY(${ang.toFixed(3)}deg) translateZ(${R}px)`;
          /* v87: a card shows only on the front arc, and only
             in the front layer. On the back arc it is hidden
             in both layers — no back panel ever floats beside
             the portrait. */
          el.style.visibility = name === 'front' && frontArc ? 'visible' : 'hidden';
          if (name === 'back') el.style.opacity = '';
        });
      });
      if (allDone) {
        layers.forEach(({ name, cards }) => {
          cards.forEach((card, ci) => {
            card.el.style.transform = seatTransform(ci);
            card.el.style.visibility = name === 'front' ? 'visible' : 'hidden';
            if (name === 'back') card.el.style.opacity = '';
          });
        });
        CARDS.forEach((c, ci) => { angles[ci] = c.a; });
      }
      return allDone;
    };

    const frame = now => {
      if (visible) {
        const target = mx * 16 + Math.sin((now / 1000) * 0.25) * 2;
        theta += (target - theta) * 0.05;
        mx += (tx - mx) * 0.045;
        my += (ty - my) * 0.045;
        layers.forEach(({ ring, tilt }) => {
          ring.style.transform = `rotateY(${theta.toFixed(3)}deg)`;
          tilt.style.transform = `rotateX(${(8 + my * -3).toFixed(3)}deg)`;
        });
        if (!enterDone) enterDone = runEntrance(now);
        render(now, theta);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMouse);
      if (io) io.disconnect();
    };
  }, []);

  return (
    <>
      <OrbitScene layer="back" active={active} register={register} />
      <OrbitScene layer="front" active={active} register={register} />
    </>
  );
}
