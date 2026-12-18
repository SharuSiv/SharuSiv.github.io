import { Link, useLocation } from 'react-router-dom';

import { socialLinks } from '../constants';

const Footer = () => {
  const { pathname } = useLocation();
  // The home page is a full-screen tour with its own controls.
  if (pathname === '/') return null;

  return (
    <footer className="mx-auto max-w-5xl px-6 sm:px-16 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-6 border-t border-white/[0.08] pt-6 text-sm text-ink-400">
        <p>
          © {new Date().getFullYear()} <span className="text-ink-200">Sharujan Sivanandam</span>
        </p>

        <div className="flex items-center gap-2">
          {socialLinks.map((link) => (
            <Link
              key={link.name}
              to={link.link}
              target={link.link.startsWith('http') ? '_blank' : undefined}
              rel="noopener noreferrer"
              aria-label={link.name}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/90 transition hover:bg-white"
            >
              <img src={link.iconUrl} alt="" className="h-4 w-4 object-contain" />
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
