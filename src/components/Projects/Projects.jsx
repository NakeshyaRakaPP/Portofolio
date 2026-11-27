import { useEffect, useRef } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import LogoCoverflow from './LogoCoverflow';
import ProjectHighlight from './ProjectHighlight';
import { logoProjects, softwareProjects, featuredProject } from '../../data/projects';
import SceneChrome from '../common/SceneChrome';
import Magnetic from '../common/Magnetic';
import alurLogo from '../../img/alur/logo.png';
import pioWave from '../../img/alur/pio-wave.png';

export default function Projects() {
  const { t, lang } = useLanguage();
  const sectionRef = useRef(null);

  /* Card spotlight — an amber radial glow follows the cursor
     inside each project card, driven by CSS variables. */
  useEffect(() => {
    const section = sectionRef.current;

    if (!section) return undefined;

    if (
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return undefined;
    }

    const handlePointerMove = event => {
      const card = event.target.closest('.project-card');

      if (!card || !section.contains(card)) return;

      const rect = card.getBoundingClientRect();

      card.style.setProperty(
        '--spot-x',
        `${event.clientX - rect.left}px`
      );

      card.style.setProperty(
        '--spot-y',
        `${event.clientY - rect.top}px`
      );
    };

    section.addEventListener(
      'pointermove',
      handlePointerMove,
      { passive: true }
    );

    return () => {
      section.removeEventListener(
        'pointermove',
        handlePointerMove
      );
    };
  }, []);

  return (
    <section id="works" ref={sectionRef} className="works-section scene-section scene-projects">
      <SceneChrome
        index="03"
        label={t('worksChromeLabel')}
        meta={t('worksChromeMeta')}
      />

      <div className="container">
        <div className="scene-intro reveal in-up" data-delay="0">
          <div>
            <span className="scene-kicker">{t('worksKicker')}</span>
            <h2 className="scene-title">
              {t('worksTitleA')} <span className="outline">{t('worksTitleB')}</span>
            </h2>
          </div>
          <p className="scene-description">
{t('worksDesc')}
          </p>
        </div>

        <div className="project-category-block">
          <div className="project-category-header reveal in-left" data-delay="0">
            <span className="cat-num">{t('worksCat1')}</span>
            <h3>{t('worksCat1Title')}</h3>
          </div>

          <div className="reveal in-up" data-delay="100">
            <LogoCoverflow logos={logoProjects} />
          </div>
        </div>

        <div className="project-category-block">
          <div className="project-category-header reveal in-left" data-delay="0">
            <span className="cat-num">{t('worksCat2')}</span>
            <h3>{t('worksCat2Title')}</h3>
          </div>

          <ProjectHighlight project={featuredProject} />
        </div>

        <div className="project-category-block">
          <div className="project-category-header reveal in-left" data-delay="0">
            <span className="cat-num">{t('worksCat3')}</span>
            <h3>{t('worksCat3Title')}</h3>
          </div>

          <div className="row g-4">
            {softwareProjects.map(project => (
              <div className="col-md-6 reveal in-up" data-delay="0" key={project.id}>
                <a href={project.href} className={`project-card${project.game ? ' is-game' : ''}`}>
                  {project.pending ? (
                    <div className="project-card-media is-pending">
                      <i className="bi bi-image" aria-hidden="true" />
                      <span>{t('worksPending')}</span>
                    </div>
                  ) : (
                    <div className="project-card-media">
                      <img
                        src={project.image}
                        alt={project.imageAlt}
                        className="project-card-media-img"
                        loading="lazy"
                        decoding="async"
                      />
                      {project.game && (
                        <>
                          <span className="project-card-game-badge">
                            <img src={alurLogo} alt="" aria-hidden="true" loading="lazy" />
                            {t('worksPlayable')}
                          </span>
                          <img className="project-card-game-pio" src={pioWave} alt="" aria-hidden="true" loading="lazy" />
                        </>
                      )}
                    </div>
                  )}

                  <div className="project-card-overlay">
                    <div className="project-card-tags">
                      {project.tags.map(tag => <span className="project-tag" key={tag}>{tag}</span>)}
                    </div>
                    <h5 className="project-card-title">{lang === 'en' ? (project.titleEn ?? project.title) : project.title}</h5>
                    <p className="project-card-desc">{lang === 'en' ? (project.descriptionEn ?? project.description) : project.description}</p>
                    <Magnetic as="span" className="project-card-btn">
                      {t('worksCaseStudy')} <i className="bi bi-arrow-up-right" aria-hidden="true" />
                    </Magnetic>
                  </div>
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
