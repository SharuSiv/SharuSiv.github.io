import { Link } from 'react-router-dom';

const CTA = () => {
  return (
    <section className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-ink-800 to-ink-900 p-8 md:flex-row md:items-center">
      <div>
        <p className="eyebrow">Next stop</p>
        <p className="mt-2 font-display text-2xl font-semibold text-white">
          Have a project or role in mind? Let&apos;s talk.
        </p>
      </div>
      <Link to="/contact" className="btn-primary">
        Get in touch
      </Link>
    </section>
  );
};

export default CTA;
