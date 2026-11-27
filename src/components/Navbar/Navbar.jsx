import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { assets } from '../../data/assets';
import {
  shouldShowStartGate,
  whenBrandRevealDue
} from '../Hero/heroBuildShared';
import { soundBrandGlitch } from '../Hero/heroSounds';


function FlagGB() {
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true">
      <rect width="60" height="30" fill="#012169" />
      <path d="M0 0 L60 30 M60 0 L0 30" stroke="#fff" strokeWidth="6" />
      <path d="M0 0 L60 30 M60 0 L0 30" stroke="#C8102E" strokeWidth="2.4" />
      <path d="M30 0 V30 M0 15 H60" stroke="#fff" strokeWidth="10" />
      <path d="M30 0 V30 M0 15 H60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  );
}

function FlagID() {
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true">
      <rect width="60" height="15" fill="#E70011" />
      <rect y="15" width="60" height="15" fill="#fff" />
    </svg>
  );
}

function LangToggle({ lang, toggleLang, label }) {
  return (
    <button
      id="lang-toggle"
      type="button"
      role="switch"
      aria-checked={lang === 'id'}
      className={`lang-toggle-btn${lang === 'id' ? ' is-id' : ''}`}
      onClick={toggleLang}
      aria-label={label}
    >
      <span className={`lang-toggle-label${lang === 'en' ? ' is-active' : ''}`}>EN</span>
      <span className="lang-toggle-track" aria-hidden="true">
        <span className={`lang-toggle-flag${lang === 'en' ? ' is-on' : ''}`}><FlagGB /></span>
        <span className={`lang-toggle-flag${lang === 'id' ? ' is-on' : ''}`}><FlagID /></span>
        <span className="lang-toggle-knob" />
      </span>
      <span className={`lang-toggle-label${lang === 'id' ? ' is-active' : ''}`}>ID</span>
    </button>
  );
}

export default function Navbar({ subpage = false }) {
  const { lang, toggleLang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(subpage);
  const [active, setActive] = useState('about');
  const navRef = useRef(null);
  const indicatorRef = useRef(null);

  /* v64: the brand's glitch-in, retimed. While the gate
     is up the brand is held invisible (navbar.css keys a
     first hold on body.is-gated); v63 then materialised
     it as the gate lifted — where it lost the attention
     battle to the swarm build. Now the Navbar ARMS a
     second, longer hold (.brand-held) and the brand only
     materialises when heroBuildShared's coordination
     says it is due: one second after the SYSTEM/THINKER
     headline lands (whenBrandRevealDue — the landed
     signal, plus a 20 s failsafe off the start press, so
     a stalled build can never strand it).
     The hold is armed ONLY in a session where the gate
     actually runs and the visitor is not reduced-motion:
     subpages never arm it (a case study's brand is never
     held) and ?start=off never arms it. Reduced motion
     keeps v63's behaviour exactly — no extended hold,
     the brand appears plainly as the gate lifts, no
     glitch, no sound. With ?build=off the build never
     plays, so Hero counts the headline as landed from
     the first frame and the due moment collapses to the
     gate's exit — the brand stays held through the exit
     and glitches in on the same coordination.
     When due, the glitch gets its own voice first
     (soundBrandGlitch) and the visual follows ~80 ms
     later, so the ear leads the eye to the bar. Once
     only: the dataset flag is the never-again guard.
     Unmount cleanup strips the hold, so nothing can
     inherit it. */
  const brandRef = useRef(null);
  useEffect(() => {
    const brand = brandRef.current;
    if (!brand || subpage) return undefined;
    if (!shouldShowStartGate()) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    if (brand.dataset.glitchedIn) return undefined;
    brand.classList.add('brand-held');
    brand.classList.add('brand-text-held');
    let cancelled = false;
    let leadTimer = 0;
    let animTimer = 0;
    let textTimer = 0;
    let textAnimTimer = 0;
    whenBrandRevealDue().then(() => {
      if (cancelled || brand.dataset.glitchedIn) return;
      brand.dataset.glitchedIn = '1';
      soundBrandGlitch();
      leadTimer = window.setTimeout(() => {
        if (cancelled) return;
        brand.classList.remove('brand-held');
        brand.classList.add('brand-glitching');
        animTimer = window.setTimeout(
          () => brand.classList.remove('brand-glitching'),
          560
        );
      }, 80);
      /* v66: the RAKA. wordmark beside the mark gets the
         same glitch-in, half a second after the mark's
         own animation completes (80 ms sound lead + 500 ms
         mark animation + 500 ms pause). It stays held
         until its own moment, then materialises the same
         way — slices and chroma ghosts, no second sound. */
      textTimer = window.setTimeout(() => {
        if (cancelled) return;
        brand.classList.remove('brand-text-held');
        brand.classList.add('brand-text-glitching');
        textAnimTimer = window.setTimeout(
          () => brand.classList.remove('brand-text-glitching'),
          560
        );
      }, 80 + 500 + 500);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(leadTimer);
      window.clearTimeout(animTimer);
      window.clearTimeout(textTimer);
      window.clearTimeout(textAnimTimer);
      brand.classList.remove('brand-held');
      brand.classList.remove('brand-glitching');
      brand.classList.remove('brand-text-held');
      brand.classList.remove('brand-text-glitching');
    };
  }, [subpage]);

  useEffect(() => {
    if (subpage) return;
    const onScroll = () => setScrolled(window.scrollY > 100);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [subpage]);

  useEffect(() => {
    if (subpage) return;
    const sections = ['about', 'skills', 'works', 'contact']
      .map(id => document.getElementById(id))
      .filter(Boolean);

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });

    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [subpage]);

  useEffect(() => {
    if (subpage || window.innerWidth <= 991 || !indicatorRef.current || !navRef.current) return;
    const activeLink = navRef.current.querySelector(`[data-section="${active}"]`);
    if (!activeLink) return;
    indicatorRef.current.style.width = `${activeLink.offsetWidth}px`;
    indicatorRef.current.style.left = `${activeLink.offsetLeft}px`;
  }, [active, subpage, open, lang]);

  const homeHref = subpage ? 'index.html' : '#hero-section';

  if (subpage) {
    return (
      <nav className="navbar navbar-expand-lg fixed-top scrolled">
        <div className="container-fluid">
          <a className="navbar-brand fw-bold" href={homeHref} ref={brandRef} aria-label="RAKA.">
            <span className="brand-mark">
              <img className="navbar-brand-logo brand-logo-dark" src={assets.brandMark} alt="" />
              <img className="navbar-brand-logo brand-logo-light" src={assets.brandMarkLight} alt="" />
              <span className="brand-ghost brand-ghost--amber" aria-hidden="true" />
              <span className="brand-ghost brand-ghost--teal" aria-hidden="true" />
              <span className="brand-static" aria-hidden="true" />
            </span>
            <span className="brand-text" aria-hidden="true">RAKA<span className="brand-text-dot">.</span></span>
          </a>
          <div className="ms-auto">
            <LangToggle lang={lang} toggleLang={toggleLang} label={t('langToggle')} />
          </div>
        </div>
      </nav>
    );
  }

  const links = [
    ['about', t('navAbout')],
    ['skills', t('navToolkit')],
    ['works', t('navProjects')],
    ['contact', t('navContact')]
  ];

  return (
    <nav
      ref={navRef}
      className={`navbar navbar-expand-lg fixed-top ${scrolled ? 'scrolled' : ''}`}
    >
      <div className="container-fluid">
        <a className="navbar-brand fw-bold" href="#hero-section" onClick={() => setOpen(false)} ref={brandRef} aria-label="RAKA.">
          <span className="brand-mark">
            <img className="navbar-brand-logo brand-logo-dark" src={assets.brandMark} alt="" />
            <img className="navbar-brand-logo brand-logo-light" src={assets.brandMarkLight} alt="" />
            <span className="brand-ghost brand-ghost--amber" aria-hidden="true" />
            <span className="brand-ghost brand-ghost--teal" aria-hidden="true" />
            <span className="brand-static" aria-hidden="true" />
          </span>
          <span className="brand-text" aria-hidden="true">RAKA<span className="brand-text-dot">.</span></span>
        </a>

        <button
          className={`navbar-toggler ${open ? 'is-open' : ''}`}
          type="button"
          aria-controls="navbarNav"
          aria-expanded={open}
          aria-label={t('navToggle')}
          onClick={() => setOpen(value => !value)}
        >
          <span className="navbar-toggler-icon" aria-hidden="true">
            <span className="toggler-line toggler-line--top" />
            <span className="toggler-line toggler-line--bottom" />
          </span>
        </button>

        <div className={`collapse navbar-collapse ${open ? 'show' : ''}`} id="navbarNav">
          <ul className="navbar-nav ms-auto">
            {links.map(([section, label]) => (
              <li className="nav-item" key={section}>
                <a
                  className={`nav-link ${active === section ? 'active' : ''}`}
                  data-section={section}
                  href={`#${section}`}
                  onClick={() => setOpen(false)}
                >
                  {label}
                </a>
              </li>
            ))}
            <li className="nav-item ms-3">
              <LangToggle lang={lang} toggleLang={toggleLang} label={t('langToggle')} />
            </li>
            <div className="nav-indicator" ref={indicatorRef} aria-hidden="true" />
          </ul>
        </div>
      </div>
    </nav>
  );
}
