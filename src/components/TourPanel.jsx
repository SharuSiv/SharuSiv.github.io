import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const Arrow = ({ dir = 'right', className = '' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={`w-4 h-4 ${className}`} aria-hidden="true">
    <path
      d={dir === 'right' ? 'M4 10h12m0 0l-5-5m5 5l-5 5' : 'M16 10H4m0 0l5-5m-5 5l5 5'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Pill = ({ pulse, children }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.25 }}
    className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-ink-900/70 px-4 py-2 text-sm text-ink-200 backdrop-blur-md"
  >
    <span className="relative flex h-2 w-2">
      {pulse && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${pulse ? 'bg-accent' : 'bg-ink-500'}`} />
    </span>
    {children}
  </motion.div>
);

// Arrow buttons: hold to drive, release to stop; a quick tap goes to the next stop.
const HoldArrow = ({ dir, onPress, onRelease, label }) => (
  <button
    type="button"
    aria-label={label}
    className="icon-btn select-none touch-none active:border-accent active:text-white"
    onPointerDown={(e) => {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onPress(dir);
    }}
    onPointerUp={onRelease}
    onPointerCancel={onRelease}
    onLostPointerCapture={onRelease}
    onContextMenu={(e) => e.preventDefault()}
    onClick={(e) => {
      // Keyboard activation (Enter/Space) has no pointer events: treat as a tap.
      if (e.detail === 0) {
        onPress(dir);
        onRelease();
      }
    }}
  >
    <Arrow dir={dir === 1 ? 'right' : 'left'} />
  </button>
);

const TourPanel = ({
  stops,
  index,
  nextIndex,
  status,
  onSelect,
  onNext,
  onPressArrow,
  onReleaseArrow,
}) => {
  const stop = stops[index];
  const moving = status === 'touring' || status === 'driving';

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end">
      {/* Stop card */}
      <div className="px-5 sm:px-10 lg:px-16 pb-4 sm:pb-6 max-w-7xl w-full mx-auto">
        <AnimatePresence mode="wait">
          {status === 'touring' ? (
            <Pill key="touring" pulse>
              Driving to <span className="font-semibold text-white">{stop.label}</span>
            </Pill>
          ) : status === 'driving' ? null : status === 'parked' ? (
            <motion.button
              key="parked"
              type="button"
              onClick={onNext}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-auto group inline-flex items-center gap-2 rounded-full border border-white/10 bg-ink-900/70 px-4 py-2 text-sm text-ink-200 backdrop-blur-md transition hover:border-accent/60 hover:text-white"
            >
              Continue to <span className="font-semibold text-white">{stops[nextIndex]?.label}</span>
              <Arrow className="transition group-hover:translate-x-0.5" />
            </motion.button>
          ) : (
            <motion.article
              key={stop.id}
              initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto max-w-md rounded-2xl border border-white/10 bg-ink-900/70 p-5 sm:p-7 shadow-panel backdrop-blur-xl"
            >
              <p className="font-mono text-xs tracking-[0.2em] text-accent uppercase">
                {String(index + 1).padStart(2, '0')} / {String(stops.length).padStart(2, '0')} · {stop.label}
              </p>
              <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold leading-tight text-white">
                {stop.title}
              </h1>
              <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-ink-300">{stop.body}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {stop.link ? (
                  <Link to={stop.link} className="btn-primary">
                    {stop.ctaText}
                    <Arrow />
                  </Link>
                ) : (
                  <button type="button" onClick={onNext} className="btn-primary">
                    Explore my work
                    <Arrow />
                  </button>
                )}
                {stop.link && (
                  <button type="button" onClick={onNext} className="btn-ghost">
                    Next stop
                  </button>
                )}
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      {/* Tour controls */}
      <nav
        aria-label="Tour stops"
        className="pointer-events-auto border-t border-white/[0.06] bg-ink-950/70 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 sm:px-10 lg:px-16 py-4">
          <HoldArrow dir={-1} label="Drive backward" onPress={onPressArrow} onRelease={onReleaseArrow} />

          <ol className="flex flex-1 items-stretch gap-2">
            {stops.map((s, i) => {
              const active = i === index;
              return (
                <li key={s.id} className="flex-1">
                  <button
                    type="button"
                    onClick={() => onSelect(i)}
                    aria-current={active ? 'step' : undefined}
                    className="group w-full text-left"
                  >
                    <span className="block h-[3px] w-full overflow-hidden rounded-full bg-white/10">
                      <motion.span
                        className="block h-full rounded-full bg-accent"
                        initial={false}
                        animate={{ width: active ? (status === 'arrived' ? '100%' : '45%') : '0%' }}
                        transition={{ duration: active && moving ? 1.6 : 0.35, ease: 'easeInOut' }}
                      />
                    </span>
                    <span
                      className={`mt-2 hidden sm:flex items-baseline gap-2 text-sm transition-colors ${
                        active ? 'text-white' : 'text-ink-400 group-hover:text-ink-200'
                      }`}
                    >
                      <span className="font-mono text-xs text-ink-500">0{i + 1}</span>
                      {s.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <HoldArrow dir={1} label="Drive forward" onPress={onPressArrow} onRelease={onReleaseArrow} />
        </div>
      </nav>
    </div>
  );
};

export default TourPanel;
