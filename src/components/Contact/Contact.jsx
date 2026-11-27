import SceneChrome from '../common/SceneChrome';
import { useLanguage } from '../../i18n/LanguageContext';
import '../../styles/contact-intro.css';

export default function Contact() {
  const { t } = useLanguage();
  return (
    <section
      id="contact"
      className="contact-intro scene-contact"
    >
      <SceneChrome
        index="05"
        label={t('contactChromeLabel')}
        meta={t('contactChromeMeta')}
      />

      <div className="contact-intro-inner">

        <div
          className="contact-intro-eyebrow"
          aria-hidden="true"
        >
          <span />
          {t('contactEyebrow')}
          <span />
        </div>

        <h2 className="contact-intro-title">
          {t('contactTitleA')}
          <br />
          <span>{t('contactTitleB')}</span>
        </h2>

        <div
          className="contact-scroll-cue"
          aria-hidden="true"
        >
          <span className="contact-scroll-label">
            {t('contactScroll')}
          </span>

          <div className="contact-scroll-line">
            <span />
          </div>

          <i className="bi bi-arrow-down" />
        </div>

      </div>
    </section>
  );
}