import { useEffect, useRef } from 'react';

/* Featured-system highlight: copy on the left, a live
   demo reel on the right. The video only plays while
   the panel is on screen (IntersectionObserver) — off
   screen it pauses, so a looping demo never burns
   cycles or battery below the fold. */
export default function ProjectHighlight({ project }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <div className="highlight-panel reveal in-up" data-delay="100">
      <div className="highlight-copy">
        <span className="highlight-eyebrow">
          <span className="highlight-live-dot" aria-hidden="true" />
          Featured System — Live Demo
        </span>
        <h4 className="highlight-title">{project.title}</h4>
        <p className="highlight-desc">{project.description}</p>
        <ul className="highlight-points">
          {project.points.map(point => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <div className="highlight-tags">
          {project.tags.map(tag => (
            <span className="project-tag" key={tag}>{tag}</span>
          ))}
        </div>
        <p className="highlight-role">{project.role}</p>
        <a className="highlight-cta" href={project.href}>
          View Case Study <i className="bi bi-arrow-up-right" aria-hidden="true" />
        </a>
      </div>

      <div className="highlight-media">
        <div className="highlight-frame">
          <div className="highlight-frame-bar">
            <span className="highlight-frame-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="highlight-frame-label">{project.frameLabel}</span>
            <span className="highlight-frame-chip">Demo</span>
          </div>
          <video
            ref={videoRef}
            className="highlight-video"
            src={`${import.meta.env.BASE_URL}${project.video}`}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={project.videoAlt}
          />
        </div>
      </div>
    </div>
  );
}
