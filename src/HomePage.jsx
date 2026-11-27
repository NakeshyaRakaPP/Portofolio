import { useEffect } from 'react';
import { useLanguage } from './i18n/LanguageContext';
import Navbar from './components/Navbar/Navbar';
import Hero from './components/Hero/Hero';
import Stats from './components/Stats/Stats';
import AboutScroll from './components/About/AboutScroll';
import ToolsSection from './components/Tools/ToolsSection';
import Projects from './components/Projects/Projects';
import AlurSection from './components/Alur/AlurSection';
import Contact from './components/Contact/Contact';
import CinematicFooter from './components/Footer/CinematicFooter';
import Loader from './components/common/Loader';
import PressStart from './components/common/PressStart';
import SoundToggle from './components/common/SoundToggle';
import {
  soundHoverLink,
  soundHoverButton,
  soundHoverCard,
  soundTextRoll,
} from './components/Hero/heroSounds';
import CustomCursor from './components/common/CustomCursor';
import { useReveal } from './hooks/useReveal';
import { useCounters } from './hooks/useCounters';
import { useCursor } from './hooks/useCursor';
import { useParallax } from './hooks/useParallax';
import { useMagneticText } from './hooks/useMagneticText';
import { useContactScrollGate } from './hooks/useContactScrollGate';
import { useSmoothScroll } from './hooks/useSmoothScroll';

export default function HomePage() {
  const { lang } = useLanguage();
  useEffect(() => {
    if (!window.location.hash) return;
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.querySelector(window.location.hash)?.scrollIntoView();
      });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  /* Hover SFX (v57; tiers re-cast v58) — ONE delegated
     pointerover listener for the whole page: every
     interactive element gets a hover voice from
     heroSounds. The selector
     covers the page's hoverable families — anchors
     (nav links, brand, DOWNLOAD CV, project cards,
     footer action/social pills), buttons (theme toggle,
     tool cards, coverflow cards/nav/dots, modal buttons,
     back-to-top, the swarm's skip) and the rolling
     headline words (.text-roll in hero + about) — so
     future elements in those families inherit the voice
     with no per-component wiring. Three tiers by element
     weight (v58 — Raka's picks from the singles board,
     cloned at hover scale in heroSounds): plain links
     get the armed voice, buttons and
     the CTA-class anchors (DOWNLOAD CV, footer pills,
     back-to-top) the start voice, and the big card
     surfaces (project cards, logo coverflow cards) the
     trimmed exit-sting voice.

     Rolling words left the link tier in v88 and were
     re-cast in v89 (Raka's pick after three audition
     rounds): every .text-roll hover gets four fingertips
     drumming up a table, pinky to index, fired 110 ms
     after entry — the letters roll for 0.55 s with a
     centre-out stagger of up to ~0.12 s, so the taps
     start once the whole word is in motion and the last,
     firmest tap lands as the word seats. Leaving the
     word before the delay elapses cancels the sound:
     no roll, no sound.

     Entry semantics: pointerover refires across an
     element's children, so the hovered element is
     tracked and a sound only plays on a genuine ENTRY
     (leaving to empty space re-arms it). Excluded: the
     sound toggle itself (it must stay silent about its
     own state), anything inside the PressStart gate,
     form controls, and disabled elements. Inert on
     touch (installed only under hover:hover +
     pointer:fine), and silent before the first gesture
     unlock / while muted via heroSounds' own gating. */
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (
      !window.matchMedia(
        '(hover: hover) and (pointer: fine)'
      ).matches
    ) {
      return undefined;
    }

    const SELECTOR = 'a[href], button, .text-roll';
    let currentEl = null;
    let rollTimer = null;
    let rollEl = null;
    const ROLL_SFX_DELAY_MS = 110;
    const cancelRoll = () => {
      if (rollTimer) {
        clearTimeout(rollTimer);
        rollTimer = null;
      }
      rollEl = null;
    };

    const isExcluded = el =>
      el.disabled ||
      el.getAttribute('aria-disabled') === 'true' ||
      el.closest(
        '.hero-sound-toggle, .press-start, input, textarea, select'
      ) !== null;

    const onPointerOver = event => {
      const target = event.target;
      const el =
        target && target.closest
          ? target.closest(SELECTOR)
          : null;

      if (el === currentEl) return;
      currentEl = el;
      cancelRoll();

      if (!el || isExcluded(el)) return;

      /* Rolling words: the finger-drum, delayed onto
         the roll (v89). Checked before the tiers — a
         .text-roll inside an anchor is the word's own
         entry, not the link's. */
      if (el.classList.contains('text-roll')) {
        rollEl = el;
        rollTimer = setTimeout(() => {
          rollTimer = null;
          soundTextRoll();
        }, ROLL_SFX_DELAY_MS);
        return;
      }

      /* Tier by element weight. Cards first: the logo
         cards are <button> elements wearing a card
         class, and they belong to the card voice. */
      if (
        el.classList.contains('project-card') ||
        el.classList.contains('logo-coverflow-card')
      ) {
        soundHoverCard();
      } else if (
        el.tagName === 'BUTTON' ||
        el.classList.contains('hero-cv-link') ||
        el.classList.contains('cinematic-footer-pill') ||
        el.classList.contains('cinematic-footer-top')
      ) {
        soundHoverButton();
      } else {
        soundHoverLink();
      }
    };

    const onPointerOut = event => {
      if (
        currentEl &&
        !currentEl.contains(event.relatedTarget)
      ) {
        currentEl = null;
      }
      if (rollEl && !rollEl.contains(event.relatedTarget)) {
        cancelRoll();
      }
    };

    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);

    return () => {
      cancelRoll();
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
    };
  }, []);

  useSmoothScroll();
  useReveal();
  useCounters();
  useCursor();
  useParallax(true);
  useMagneticText(true);
  useContactScrollGate();

  return (
    <>
      <PressStart />
      <Loader />
      <CustomCursor />
      <Navbar />
      <SoundToggle />
      <div className="portfolio-flow">
        <Hero />
        <Stats />
        <AboutScroll key={lang} />
        <ToolsSection />
        <Projects />
        <AlurSection />
        <Contact />
        <CinematicFooter />
      </div>
    </>
  );
}
