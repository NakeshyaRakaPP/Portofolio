import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import LogoDetailModal from './LogoDetailModal';
import {
  soundLockIn,
  soundSettle,
  soundSwipe
} from '../Hero/heroSounds';
import '../../styles/logo-coverflow.css';

const clamp = (value, min, max) =>
  Math.max(min, Math.min(max, value));

export default function LogoCoverflow({
  logos,
  rotate = 30,
  depth = 0.45,
  perspective = 3.6,
  falloff = 0.6,
  fade = 0.09,
  gap = 0.1
}) {
  const count = logos.length;
  const initialIndex = Math.floor(count / 2);

  const frameRef = useRef(null);
  const rootRef = useRef(null);
  const cardRefs = useRef([]);
  const widthRef = useRef(0);
  const rafRef = useRef(null);

  const posRef = useRef(initialIndex);
  const targetRef = useRef(initialIndex);

  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  const [selected, setSelected] = useState(initialIndex);
  const [openLogo, setOpenLogo] = useState(null);

  const indexAt = useCallback(
    position => {
      if (!count) return 0;

      return (
        (Math.round(position) % count + count) %
        count
      );
    },
    [count]
  );

  const clampPosition = useCallback(
    position => position,
    []
  );

  const paint = useCallback(() => {
    const width = widthRef.current;

    if (!width || !count) return;

    const pitch = width * (1 + gap);
    const position = posRef.current;

    cardRefs.current.forEach((card, index) => {
      if (!card) return;

      let offset = index - position;

      offset =
        ((offset % count) + count) %
        count;

      if (offset > count / 2) {
        offset -= count;
      }

      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, falloff);

      const tilt =
        Math.min(rotate * ramp, 76) *
        Math.sign(offset);

      const edge =
        Math.min(
          1,
          Math.max(
            0,
            count / 2 - distance + 0.15
          )
        );

      const opacity =
        Math.max(
          0,
          1 - fade * distance
        ) * edge;

      card.style.transform = `
        translate3d(
          calc(-50% + ${offset * pitch}px),
          -50%,
          ${-depth * width * ramp}px
        )
        rotateY(${-tilt}deg)
      `;

      card.style.opacity =
        String(opacity);

      card.style.zIndex =
        String(
          100 -
          Math.round(distance * 10)
        );

      card.style.pointerEvents =
        opacity < 0.12
          ? 'none'
          : 'auto';
    });

  }, [
    count,
    depth,
    fade,
    falloff,
    gap,
    indexAt,
    rotate
  ]);

  const settle = useCallback(
    target => {
      if (!count) return;

      if (rafRef.current !== null) {
        cancelAnimationFrame(
          rafRef.current
        );
      }

      targetRef.current =
        clampPosition(target);

      /* The settle completion is where the roster
         cursor lands: remember where this settle
         started, and if the row genuinely travelled,
         the landing gets its soft clack (v57). An
         interrupted settle never reaches this branch,
         so it never pretends it landed. */
      const fromPos = posRef.current;

      const step = () => {
        const remaining =
          targetRef.current -
          posRef.current;

        if (
          Math.abs(remaining) <
          0.0004
        ) {
          posRef.current =
            targetRef.current;

          paint();

          rafRef.current = null;

          if (
            Math.abs(
              targetRef.current - fromPos
            ) >= 0.02
          ) {
            soundSettle();
          }

          return;
        }

        posRef.current +=
          remaining * 0.16;

        paint();

        rafRef.current =
          requestAnimationFrame(step);
      };

      rafRef.current =
        requestAnimationFrame(step);
    },
    [
      clampPosition,
      count,
      paint
    ]
  );

  const goTo = useCallback(
    index => {
      if (!count) return;

      /* A committed shift toward a DIFFERENT card
         sweeps (v57) — buttons, keys, pagination and
         the entry demo all pass through here. A goTo
         onto the card already targeted stays silent. */
      if (index !== indexAt(targetRef.current)) {
        soundSwipe();
      }

      const target =
        index +
        Math.round(
          (
            targetRef.current -
            index
          ) / count
        ) *
        count;

      settle(target);
    },
    [count, indexAt, settle]
  );

  const nudge = useCallback(
    amount => {
      if (!count) return;

      const nextIndex =
        (selected + amount + count) %
        count;

      setSelected(nextIndex);
      goTo(nextIndex);
    },
    [
      count,
      selected,
      goTo
    ]
  );

  const handlePointerDown = event => {
    if (
      event.pointerType === 'mouse' &&
      event.button !== 0
    ) {
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(
        rafRef.current
      );

      rafRef.current = null;
    }

    targetRef.current =
      posRef.current;

    dragRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      x: event.clientX,
      position: posRef.current,
      velocity: 0,
      time: performance.now(),
      moved: false
    };
  };

  const handlePointerMove = event => {
    const drag = dragRef.current;

    if (
      !drag ||
      drag.id !== event.pointerId
    ) {
      return;
    }

    const delta =
      event.clientX -
      drag.startX;

    if (
      !drag.moved &&
      Math.abs(delta) > 6
    ) {
      drag.moved = true;

      try {
        event.currentTarget
          .setPointerCapture(
            event.pointerId
          );
      } catch {
        // Pointer capture is only an enhancement.
      }
    }

    if (!drag.moved) return;

    const width = widthRef.current;
    const pitch =
      width * (1 + gap);

    if (!pitch) return;

    const now =
      performance.now();

    const previous =
      posRef.current;

    posRef.current =
      drag.position -
      delta / pitch;

    drag.velocity =
      (
        (
          posRef.current -
          previous
        ) /
        Math.max(
          now - drag.time,
          1
        )
      ) * 1000;

    drag.time = now;

    paint();
  };

  const finishDrag = (
    event,
    cancelled = false
  ) => {
    const drag = dragRef.current;

    if (
      !drag ||
      drag.id !== event.pointerId
    ) {
      return;
    }

    dragRef.current = null;

    try {
      if (
        event.currentTarget
          .hasPointerCapture(
            event.pointerId
          )
      ) {
        event.currentTarget
          .releasePointerCapture(
            event.pointerId
          );
      }
    } catch {
      // Safe fallback.
    }

    if (!drag.moved) return;

    suppressClickRef.current = true;

    const carried = cancelled
      ? 0
      : clamp(
          drag.velocity * 0.16,
          -1.75,
          1.75
        );

    const finalPosition =
      Math.round(
        posRef.current +
        carried
      );

    /* A drag that commits to a different card is a
       roster move too (v57); a drag that falls back
       to the card it started on stays whoosh-less —
       the settle's landing tick covers it. */
    if (
      indexAt(finalPosition) !==
      indexAt(targetRef.current)
    ) {
      soundSwipe();
    }

    setSelected(
      indexAt(finalPosition)
    );

    settle(finalPosition);

    window.setTimeout(() => {
      suppressClickRef.current =
        false;
    }, 0);
  };

  const handleCardClick = index => {
    if (
      suppressClickRef.current ||
      index !== selected
    ) {
      return;
    }

    /* Picking the active identity locks in (v57).
       Drags never reach this line — their click is
       suppressed by finishDrag — so a move can never
       masquerade as a pick. */
    soundLockIn();

    setOpenLogo(logos[index]);
  };

  useLayoutEffect(() => {
    const frame =
      frameRef.current;

    if (!frame || !count) {
      return undefined;
    }

    const measure = () => {
      const card =
        cardRefs.current[0];

      if (!card) return;

      widthRef.current =
        card.offsetWidth;

      paint();
    };

    measure();

    const observer =
      new ResizeObserver(measure);

    observer.observe(frame);

    return () =>
      observer.disconnect();
  }, [count, paint]);

  useEffect(
    () => () => {
      if (
        rafRef.current !== null
      ) {
        cancelAnimationFrame(
          rafRef.current
        );
      }
    },
    []
  );

  /* Entry demo — an affordance nudge. Every time the
     coverflow comes into view it waits a clear beat, then
     shifts one card over, pauses, and shifts BACK onto
     the card it started on (v57 — there and back, so the
     demo never steals the visitor's place), purely to
     show a visitor the row can be swapped; after that
     it never touches the cards again until the coverflow
     has substantially left the viewport and come back.
     The shifts go through the carousel's own goTo/settle
     machinery (never a foreign transform), so a demo shift
     eases exactly like a visitor's own navigation.

     Any interaction with the coverflow — pointer down,
     wheel over it, a key press — cancels the pending or
     running demo for that entry. A shift caught mid-flight
     is settled onto the nearest card (on pointerup, once
     the frame's own pointer handlers have had their say,
     or immediately for wheel/keys/leaving), so the row
     never rests between cards. Reduced motion: no demo. */
  useEffect(() => {
    const root = rootRef.current;

    if (!root || !count) {
      return undefined;
    }

    if (
      window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
    ) {
      return undefined;
    }

    const ENTRY_DELAY_MS = 800;
    const SHIFT_MS = 850;
    const PAUSE_MS = 525;

    const demo = {
      phase: 'idle',
      inView: false,
      needsLand: false,
      timers: []
    };

    const clearTimers = () => {
      demo.timers.forEach(id =>
        window.clearTimeout(id)
      );

      demo.timers = [];
    };

    const later = (fn, ms) => {
      demo.timers.push(
        window.setTimeout(fn, ms)
      );
    };

    const landCleanly = () => {
      settle(
        Math.round(posRef.current)
      );
    };

    const shiftOnce = () => {
      const nextIndex = indexAt(
        targetRef.current + 1
      );

      setSelected(nextIndex);
      goTo(nextIndex);
    };

    const shiftBack = () => {
      const prevIndex = indexAt(
        targetRef.current - 1
      );

      setSelected(prevIndex);
      goTo(prevIndex);
    };

    const startDemo = () => {
      demo.phase = 'waiting';
      demo.needsLand = false;

      later(() => {
        demo.phase = 'shifting';
        shiftOnce();

        /* There and back (v57): the second shift
           RETURNS to the card the entry started
           on — the demo borrows a neighbour to
           prove the row moves, then puts it back.
           The return waits for the first glide to
           actually LAND (the settle is rAF-driven,
           so slow frames stretch it past the fixed
           allowance; on a fast machine the allowance
           alone governs and the pacing is exactly
           the approved one), then the pause, then
           the shift back — so the landing and its
           settle clack always complete before the
           row turns around. */
        const awaitLand = waited => {
          if (demo.phase !== 'shifting') return;

          if (
            rafRef.current === null ||
            waited >= 2600
          ) {
            later(() => {
              if (demo.phase !== 'shifting') return;

              shiftBack();

              later(() => {
                demo.phase = 'done';
                demo.timers = [];
              }, SHIFT_MS);
            }, PAUSE_MS);
          } else {
            later(
              () => awaitLand(waited + 50),
              50
            );
          }
        };

        later(
          () => awaitLand(0),
          SHIFT_MS
        );
      }, ENTRY_DELAY_MS);
    };

    const cancelDemo = landViaUp => {
      if (demo.phase === 'waiting') {
        clearTimers();
        demo.phase = 'done';
      } else if (
        demo.phase === 'shifting'
      ) {
        clearTimers();
        demo.phase = 'done';

        if (landViaUp) {
          /* The frame's pointer handler is
             about to freeze the in-flight
             settle; land on the nearest card
             once the press resolves instead. */
          demo.needsLand = true;

          later(() => {
            if (
              demo.needsLand &&
              !dragRef.current
            ) {
              demo.needsLand = false;
              landCleanly();
            }
          }, 600);
        } else {
          landCleanly();
        }
      } else if (
        demo.phase === 'idle' &&
        demo.inView
      ) {
        demo.phase = 'done';
      }
    };

    const onPointerDown = () =>
      cancelDemo(true);

    const onPointerUp = () => {
      if (demo.needsLand) {
        demo.needsLand = false;
        landCleanly();
      }
    };

    const onWheel = () =>
      cancelDemo(false);

    const onKeyDown = () =>
      cancelDemo(false);

    const leaveView = () => {
      demo.inView = false;

      if (
        demo.phase === 'waiting' ||
        demo.phase === 'shifting'
      ) {
        clearTimers();

        if (
          demo.phase === 'shifting'
        ) {
          landCleanly();
        }
      }

      demo.phase = 'idle';
      demo.needsLand = false;
    };

    const observer =
      new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (
              entry.intersectionRatio >=
              0.4
            ) {
              demo.inView = true;

              if (
                demo.phase === 'idle'
              ) {
                startDemo();
              }
            } else if (
              entry.intersectionRatio <
              0.12
            ) {
              leaveView();
            }
          });
        },
        {
          threshold: [0, 0.12, 0.4]
        }
      );

    observer.observe(root);

    root.addEventListener(
      'pointerdown',
      onPointerDown
    );

    root.addEventListener(
      'pointerup',
      onPointerUp
    );

    root.addEventListener(
      'wheel',
      onWheel,
      { passive: true }
    );

    root.addEventListener(
      'keydown',
      onKeyDown
    );

    return () => {
      observer.disconnect();
      clearTimers();

      root.removeEventListener(
        'pointerdown',
        onPointerDown
      );

      root.removeEventListener(
        'pointerup',
        onPointerUp
      );

      root.removeEventListener(
        'wheel',
        onWheel
      );

      root.removeEventListener(
        'keydown',
        onKeyDown
      );
    };
  }, [count, goTo, indexAt, settle]);

  if (!count) return null;

  const activeLogo =
    logos[selected];

  return (
    <>
      <div
        ref={rootRef}
        className="logo-coverflow"
        style={{
          '--logo-perspective':
            perspective
        }}
      >
        <div className="logo-coverflow-viewport">
          <div
            ref={frameRef}
            className="logo-coverflow-frame"
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Logo design gallery"
          onPointerDown={
            handlePointerDown
          }
          onPointerMove={
            handlePointerMove
          }
          onPointerUp={event =>
            finishDrag(event)
          }
          onPointerCancel={event =>
            finishDrag(
              event,
              true
            )
          }
          onKeyDown={event => {
            if (
              event.key ===
              'ArrowLeft'
            ) {
              event.preventDefault();
              nudge(-1);
            }

            if (
              event.key ===
              'ArrowRight'
            ) {
              event.preventDefault();
              nudge(1);
            }
          }}
        >
          <div className="logo-coverflow-stage">
            <p className="logo-coverflow-hint">
              Slow down and explore
            </p>

            {logos.map(
              (logo, index) => {
                const isActive =
                  index === selected;

                return (
                  <button
                    key={logo.id}
                    ref={node => {
                      cardRefs.current[
                        index
                      ] = node;
                    }}
                    type="button"
                    className={[
                      'logo-coverflow-card',
                      isActive
                        ? 'is-active'
                        : ''
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      '--logo-accent':
                        logo.hoverColor ||
                        'var(--accent-color)'
                    }}
                    onClick={() =>
                      handleCardClick(
                        index
                      )
                    }
                    tabIndex={isActive ? 0 : -1}
                    aria-label={
                      isActive
                        ? `Open details for ${logo.name}`
                        : `${logo.name} logo`
                    }
                    aria-current={
                      isActive
                        ? 'true'
                        : undefined
                    }
                  >
                    <span className="logo-coverflow-image">
                      <img
                        src={
                          logo.image
                        }
                        alt={`Logo ${logo.name}`}
                        draggable="false"
                        loading="lazy"
                        decoding="async"
                      />
                    </span>

                    <span className="logo-coverflow-card-index">
                      {String(
                        index + 1
                      ).padStart(
                        2,
                        '0'
                      )}
                    </span>

                    <span className="logo-coverflow-open">
                      EXPLORE
                      <i
                        className="bi bi-arrow-up-right"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                );
              }
            )}
            </div>
          </div>

          <button
            type="button"
            className="logo-coverflow-nav logo-coverflow-nav--prev"
            onClick={() => nudge(-1)}
            aria-label="Previous logo"
          >
            <i
              className="bi bi-chevron-left"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className="logo-coverflow-nav logo-coverflow-nav--next"
            onClick={() => nudge(1)}
            aria-label="Next logo"
          >
            <i
              className="bi bi-chevron-right"
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="logo-coverflow-info">
          <div className="logo-coverflow-info-copy">
            <span className="logo-coverflow-eyebrow">
              SELECTED IDENTITY
            </span>

            <h4>
              {activeLogo.name}
            </h4>

            <p>
              Click the active
              identity to explore
              the project.
            </p>
          </div>

          <div
            className="logo-coverflow-pagination"
            aria-label="Select logo"
          >
            {logos.map(
              (logo, index) => (
                <button
                  type="button"
                  key={logo.id}
                  className={
                    index === selected
                      ? 'is-active'
                      : ''
                  }
                  onClick={() => {
                    setSelected(index);
                    goTo(index);
                  }}
                  aria-label={`Show ${logo.name}`}
                  aria-current={
                    index === selected
                      ? 'true'
                      : undefined
                  }
                />
              )
            )}
          </div>
        </div>
      </div>

      {openLogo && (
        <LogoDetailModal
          logo={openLogo}
          onClose={() =>
            setOpenLogo(null)
          }
        />
      )}
    </>
  );
}
