import { projects } from '../constants';
import CTA from '../components/CTA';
import BackToTour from '../components/BackToTour';

const Projects = () => {
  return (
    <section className="max-container">
      <BackToTour />
      <p className="eyebrow">04 · Projects</p>
      <h1 className="head-text">
        Selected <span className="accent-text">projects</span>
      </h1>

      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-400">
        Hackathon and case competition builds, coursework at Ontario Tech, and ideas I built on my
        own. Most are open to collaboration and further improvement.
      </p>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        {projects.map((project, i) => (
          <article
            key={project.name}
            className="card group relative flex flex-col transition hover:border-accent/40 hover:bg-ink-900"
          >
            <div className="flex items-start justify-between">
              <div className="block-container w-14 h-14">
                <div className={`btn-back rounded-xl ${project.theme}`} />
                <div className="btn-front rounded-xl flex justify-center items-center">
                  <img src={project.iconUrl} alt="" className="w-1/2 h-1/2 object-contain" />
                </div>
              </div>
              <span className="font-mono text-xs text-ink-500">{String(i + 1).padStart(2, '0')}</span>
            </div>

            {project.award && (
              <p className="mt-6 inline-flex items-center gap-2 self-start rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent-soft">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M10 1.5l2.47 5 5.53.8-4 3.9.94 5.5L10 14.1l-4.94 2.6.94-5.5-4-3.9 5.53-.8L10 1.5z" />
                </svg>
                {project.award}
              </p>
            )}
            <h2 className={`${project.award ? 'mt-3' : 'mt-6'} font-display text-xl font-semibold text-white`}>
              {project.name}
            </h2>
            <p className="mt-2 flex-1 leading-relaxed text-ink-400">{project.description}</p>

            {project.tags && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {project.tags.map((t) => (
                  <li key={t} className="rounded-full bg-white/[0.04] px-2.5 py-1 text-xs text-ink-300">
                    {t}
                  </li>
                ))}
              </ul>
            )}

            {(project.link || project.repo) && (
              <div className="mt-6 flex flex-wrap items-center gap-5 text-sm font-semibold">
                {project.link && (
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-accent after:absolute after:inset-0 after:rounded-2xl after:content-['']"
                  >
                    {project.linkText || 'View on GitHub'}
                    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true">
                      <path d="M4 10h12m0 0l-5-5m5 5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </a>
                )}
                {project.repo && (
                  <a
                    href={project.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative z-10 text-ink-300 transition hover:text-white"
                  >
                    Source code
                  </a>
                )}
              </div>
            )}
          </article>
        ))}
      </div>

      <CTA />
    </section>
  );
};

export default Projects;
