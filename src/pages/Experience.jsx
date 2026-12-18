import { VerticalTimeline, VerticalTimelineElement } from 'react-vertical-timeline-component';
import 'react-vertical-timeline-component/style.min.css';

import { experiences } from '../constants';
import CTA from '../components/CTA';
import BackToTour from '../components/BackToTour';

const Experience = () => {
  return (
    <section className="max-container">
      <BackToTour />
      <p className="eyebrow">03 · Experience</p>
      <h1 className="head-text">
        Work <span className="accent-text">experience</span>
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-400">
        Production support, systems analysis and software development across the public sector,
        startups and nonprofits.
      </p>

      {experiences.length > 0 && (
        <div className="mt-12 flex">
          <VerticalTimeline lineColor="rgba(255,255,255,0.08)">
            {experiences.map((experience) => (
              <VerticalTimelineElement
                key={`${experience.title}-${experience.date}`}
                date={experience.date}
                dateClassName="text-ink-400"
                icon={
                  <div className="flex justify-center items-center w-full h-full">
                    {experience.icon ? (
                      <img
                        src={experience.icon}
                        alt={experience.company_name}
                        className="w-[60%] h-[60%] object-contain"
                      />
                    ) : (
                      <span className="font-display text-sm font-bold tracking-wide text-accent-soft">
                        {experience.initials}
                      </span>
                    )}
                  </div>
                }
                iconStyle={{
                  background: experience.iconBg,
                  boxShadow: '0 0 0 4px #08090c, 0 0 0 5px rgba(255,255,255,0.08)',
                }}
                contentStyle={{
                  background: '#0f1116',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 16,
                  boxShadow: 'none',
                  color: '#d7dbe4',
                }}
                contentArrowStyle={{ borderRight: '7px solid #0f1116' }}
              >
                <h3 className="font-display text-xl font-semibold text-white">{experience.title}</h3>
                <p className="font-medium text-ink-200" style={{ margin: 0 }}>
                  {experience.company_name}
                </p>
                {experience.meta && (
                  <p className="mt-1 text-xs text-ink-500" style={{ margin: 0 }}>
                    {experience.meta}
                  </p>
                )}
                <ul className="my-5 list-disc ml-5 space-y-2">
                  {experience.points.map((point, index) => (
                    <li key={`experience-${index}`} className="pl-1 text-sm text-ink-300">
                      {point}
                    </li>
                  ))}
                </ul>
              </VerticalTimelineElement>
            ))}
          </VerticalTimeline>
        </div>
      )}

      <CTA />
    </section>
  );
};

export default Experience;
