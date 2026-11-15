import { useEffect, useState } from 'react';
import {
  unlockHeroSounds,
  setHeroSoundsMuted,
  isHeroSoundsMuted,
  soundTick
} from '../Hero/heroSounds';
import { setHeroMusicMuted } from '../Hero/heroMusic';

/* Speaker toggle for everything the page can play — the
   swarm's sound effects and the music alike; the two
   engines share one mute. The glyph follows the shared
   muted flag in heroSounds, the single source of truth:
   'hero-mute-change' announces every flip, so the icon
   mirrors the engines' ACTUAL muted state — unmuted at
   first load (nothing is muted yet), unmuted while the
   music plays, muted only once a click has muted both
   engines. (The glyph once derived its state from the
   effects engine's READINESS instead, and readiness is
   not mutedness — see the v54 notes.) A click here mutes
   both engines (or, when muted, unmutes them and re-arms
   the effects engine, answering with a soft tick).

   Since v56 the toggle lives here, mounted once at the
   page root as a fixed overlay, instead of inside the
   hero: the music and effects outlive the hero viewport,
   so their mute has to stay reachable from every section.
   The control itself is unchanged — same button, same
   class, same corner it always occupied in the hero. */
export default function SoundToggle() {
  const [muted, setMuted] = useState(() => isHeroSoundsMuted());

  useEffect(() => {
    const sync = () => setMuted(isHeroSoundsMuted());
    sync();
    window.addEventListener('hero-mute-change', sync);
    return () => window.removeEventListener('hero-mute-change', sync);
  }, []);

  const handleClick = () => {
    if (isHeroSoundsMuted()) {
      setHeroSoundsMuted(false);
      setHeroMusicMuted(false);
      unlockHeroSounds().then(running => {
        if (running) soundTick(4);
      });
      return;
    }
    setHeroSoundsMuted(true);
    setHeroMusicMuted(true);
  };

  const on = !muted;

  return (
    <button
      type="button"
      className={`hero-sound-toggle${on ? ' is-on' : ''}`}
      onClick={handleClick}
      aria-label={on ? 'Mute hero sounds' : 'Turn on hero sounds'}
      aria-pressed={on}
      title={on ? 'Sound on' : 'Sound off'}
    >
      <i
        className={on ? 'bi bi-volume-up-fill' : 'bi bi-volume-mute-fill'}
        aria-hidden="true"
      />
    </button>
  );
}
