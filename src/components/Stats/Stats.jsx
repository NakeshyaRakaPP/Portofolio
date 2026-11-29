import { useLanguage } from '../../i18n/LanguageContext';

export default function Stats() {
  const { t } = useLanguage();
  const stats = [
    { value: 10, suffix: '+', label: t('statsProjects') },
    { value: 5, suffix: '+', label: t('statsYears') },
    { value: 5, suffix: '+', label: t('statsLogos') }
  ];
  return (
    <section id="stats" className="stats-section">
      <div className="container">
        <div className="row g-4">
          {stats.map((stat, index) => (
            /* Key by index, not label: the label changes with the
               language, and a label key remounts the item — the
               counter's DOM node (and its animated value) dies
               with it. */
            <div className="col-6 col-md-3" key={index}>
              <div className="stat-item text-center reveal in-up" data-delay={index * 100}>
                <h3 className="stat-number"><span className="stat-count" data-count={stat.value}>{stat.value}</span><span className="stat-suffix">{stat.suffix}</span></h3>
                <p className="stat-label">{stat.label}</p>
              </div>
            </div>
          ))}
          <div className="col-6 col-md-3">
            <div className="stat-item stat-tags text-center reveal in-up" data-delay="300">
              <h3 className="stat-number">{t('statsTags')}</h3>
              <p className="stat-label">{t('statsFocus')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
