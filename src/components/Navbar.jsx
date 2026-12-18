import { NavLink } from 'react-router-dom';

const links = [
  { to: '/about', label: 'About' },
  { to: '/experience', label: 'Experience' },
  { to: '/projects', label: 'Projects' },
  { to: '/contact', label: 'Contact' },
];

const Navbar = () => {
  return (
    <header className="header">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-10 lg:px-16 py-5">
        <NavLink to="/" className="group flex items-center gap-3" aria-label="Home — start the tour">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-ink-900/80 font-display text-sm font-bold text-white backdrop-blur-md transition group-hover:border-accent/60">
            SS
          </span>
          <span className="hidden sm:block leading-tight">
            <span className="block font-display text-sm font-semibold text-white">Sharujan Sivanandam</span>
            <span className="block text-xs text-ink-400">Lead Systems Analyst</span>
          </span>
        </NavLink>

        <nav className="flex items-center gap-1 rounded-full border border-white/10 bg-ink-900/70 p-1 backdrop-blur-md">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-full px-3 sm:px-4 py-1.5 text-sm font-medium transition ${
                  isActive ? 'bg-white text-ink-950' : 'text-ink-300 hover:text-white'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
