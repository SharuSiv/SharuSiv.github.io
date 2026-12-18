import { tourStops } from '../constants/tour';

// Remembers where the car was on the home tour, so leaving for a page and
// coming back puts it in the same spot. Kept for the browser session only.
const KEY = 'tour-state';
const wrap = (u) => ((u % 1) + 1) % 1;
const AT_STOP = 0.025;

export const loadTourState = () => {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY));
    return s && typeof s.progress === 'number' ? s : null;
  } catch {
    return null;
  }
};

const save = (s) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage can be unavailable (private mode); the tour just starts fresh.
  }
};

// Snapshot from a car position: at a stop, or parked between two.
export const saveTourPosition = (progress) => {
  const u = wrap(progress);
  let index = 0;
  let best = Infinity;
  tourStops.forEach((s, i) => {
    const d = Math.abs(((wrap(s.at - u) + 0.5) % 1) - 0.5);
    if (d < best) {
      best = d;
      index = i;
    }
  });
  save({ progress, index, atStop: best < AT_STOP });
};

// Used when a page is opened without visiting the tour first: put the car at
// that page's stop so "back" lands somewhere sensible.
export const ensureTourStateFor = (path) => {
  if (loadTourState()) return;
  const index = tourStops.findIndex((s) => s.link === path);
  if (index >= 0) save({ progress: tourStops[index].at, index, atStop: true });
};
