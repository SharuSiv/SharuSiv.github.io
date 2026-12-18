import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { ensureTourStateFor } from '../hooks/tourState';

// Returns to the home tour with the car where it was when you left.
const BackToTour = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    ensureTourStateFor(pathname);
  }, [pathname]);

  return (
    <Link
      to="/"
      className="group mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-ink-900/60 py-1.5 pl-2.5 pr-4 text-sm text-ink-300 backdrop-blur-md transition hover:border-accent/50 hover:text-white"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.06] transition group-hover:-translate-x-0.5 group-hover:bg-accent group-hover:text-ink-950">
        <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M16 10H4m0 0l5-5m-5 5l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      Back to tour
    </Link>
  );
};

export default BackToTour;
