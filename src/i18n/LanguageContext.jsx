import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { translations } from './translations';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'portfolio-lang';
const TRANSITION_MS = 1650;
const SWITCH_AT_MS = 720;

function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // Storage unavailable: fall through to the default.
  }
  return 'en';
}

function FlagGB() {
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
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
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="60" height="15" fill="#E70011" />
      <rect y="15" width="60" height="15" fill="#fff" />
    </svg>
  );
}

function makeParticles() {
  const count = typeof window !== 'undefined' && window.innerWidth < 768 ? 10 : 20;
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
    const dist = 110 + Math.random() * 150;
    return {
      x: `${Math.cos(angle) * dist}px`,
      y: `${Math.sin(angle) * dist}px`,
      r: `${140 + Math.random() * 260}deg`,
      d: `${430 + Math.random() * 160}ms`,
      s: `${5 + Math.random() * 7}px`,
      c: i % 3 === 0 ? '#f5f7fb' : '#ffb800'
    };
  });
}

function LanguageTransition({ next, particles }) {
  const names = { en: 'English', id: 'Bahasa Indonesia' };
  return (
    <div className="lang-transition" aria-hidden="true">
      <div className="lang-transition-panel" />
      <div className="lang-transition-bars">
        {[0, 1, 2, 3, 4, 5].map(i => <span key={i} style={{ '--i': i }} />)}
      </div>
      <div className="lang-transition-hbars"><span className="is-top" /><span className="is-bottom" /></div>
      <div className="lang-transition-iris" />
      <div className="lang-transition-edge" />
      <div className="lang-transition-ring" />
      <div className="lang-transition-ring is-second" />
      <span className="lang-transition-shard is-a" />
      <span className="lang-transition-shard is-b" />
      <span className="lang-transition-shard is-c" />
      <span className="lang-transition-shard is-d" />
      <div className="lang-transition-particles">
        {particles.map((p, i) => (
          <span
            key={i}
            className="lang-transition-particle"
            style={{ '--x': p.x, '--y': p.y, '--r': p.r, '--d': p.d, '--s': p.s, '--c': p.c }}
          />
        ))}
      </div>
      <div className="lang-transition-center">
        <div className="lang-transition-emblem">{next === 'id' ? <FlagID /> : <FlagGB />}</div>
        <div className="lang-transition-band"><i /></div>
        <div>
          <div className="lang-transition-caption">
            {next.toUpperCase().split('').map((ch, i) => <span key={i} style={{ '--i': i }}>{ch}</span>)}
          </div>
          <div className="lang-transition-sub">{names[next]}</div>
        </div>
      </div>
      <div className="lang-transition-slash" />
      <div className="lang-transition-slash-back" />
    </div>
  );
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(initialLang);
  const [transition, setTransition] = useState(null);
  const timers = useRef([]);

  useEffect(() => {
    document.documentElement.lang = lang === 'id' ? 'id' : 'en';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage unavailable: the choice simply will not persist.
    }
  }, [lang]);

  useEffect(() => () => {
    timers.current.forEach(id => window.clearTimeout(id));
  }, []);

  const toggleLang = useCallback(() => {
    if (transition) return;
    const next = lang === 'en' ? 'id' : 'en';
    const reduced = typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setLang(next);
      return;
    }
    setTransition({ next, particles: makeParticles() });
    timers.current = [
      window.setTimeout(() => setLang(next), SWITCH_AT_MS),
      window.setTimeout(() => setTransition(null), TRANSITION_MS + 30)
    ];
  }, [lang, transition]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: key => translations[lang][key] ?? translations.en[key] ?? key
    }),
    [lang, toggleLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
      {transition && <LanguageTransition next={transition.next} particles={transition.particles} />}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
