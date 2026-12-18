import { skills, education } from '../constants';
import CTA from '../components/CTA';
import BackToTour from '../components/BackToTour';

const About = () => {
  return (
    <section className="max-container">
      <BackToTour />
      <p className="eyebrow">02 · About</p>
      <h1 className="head-text">
        Hello, I&apos;m <span className="accent-text">Sharujan</span>
      </h1>

      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-400">
        Software Engineering student at Ontario Tech University and Lead Systems Analyst based in
        Ontario, Canada. I lead production support for public-sector financial systems, and I build
        software across the stack, from full-stack .NET apps to AI agents and IoT fault detection.
      </p>

      <div className="mt-16">
        <h2 className="subhead-text">Skills</h2>
        <p className="mt-2 text-ink-400">Languages, frameworks and tools I work with.</p>

        <div className="mt-10 grid grid-cols-3 gap-x-6 gap-y-10 sm:grid-cols-5">
          {skills.map((skill) => (
            <div key={skill.name} className="flex flex-col items-center gap-3">
              <div className="block-container w-20 h-20">
                <div className="btn-back rounded-xl" />
                <div className="btn-front rounded-xl flex justify-center items-center">
                  {skill.imageUrl ? (
                    <img src={skill.imageUrl} alt="" className="w-1/2 h-1/2 object-contain" />
                  ) : (
                    <span className="font-mono text-sm font-semibold text-ink-200">{skill.label}</span>
                  )}
                </div>
              </div>
              <span className="text-xs text-ink-400">{skill.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-20">
        <h2 className="subhead-text">Education</h2>
        <div className="card mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-white">{education.degree}</h3>
            <span className="font-mono text-xs text-ink-400">{education.date}</span>
          </div>
          <p className="mt-1 font-medium text-ink-200">{education.school}</p>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.15em] text-ink-500">
            Relevant coursework
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {education.coursework.map((c) => (
              <li
                key={c}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-ink-300"
              >
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <CTA />
    </section>
  );
};

export default About;
