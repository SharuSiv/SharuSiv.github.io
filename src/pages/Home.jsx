import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';

import Loader from '../components/Loader';
import TourPanel from '../components/TourPanel';
import TourWorld, { stopU } from '../models/TourWorld';
import { tourStops } from '../constants/tour';
import { loadTourState, saveTourPosition } from '../hooks/tourState';

const wrap = (u) => ((u % 1) + 1) % 1;
// Signed shortest distance from a to b around the loop (-0.5..0.5).
const loopDelta = (a, b) => {
  const d = wrap(b - a);
  return d > 0.5 ? d - 1 : d;
};
// Within this distance of a stop the car counts as "at" it.
const AT_STOP = 0.025;
// A press shorter than this is a tap: drive to the next stop instead.
const TAP_MS = 220;

const useCompact = () => {
  const [compact, setCompact] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const onResize = () => setCompact(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return compact;
};

const Home = () => {
  const compact = useCompact();
  // Coming back from a page? Put the car exactly where it was.
  const [restored] = useState(loadTourState);
  // `progress` is an unbounded position along the loop (1 = one full lap).
  // `tween` false means "the car is already here" (it parked by itself).
  const [target, setTarget] = useState(() =>
    restored
      ? {
          index: restored.index,
          progress: restored.progress,
          tween: false,
          parkedAt: restored.atStop ? null : restored.progress,
        }
      : { index: 0, progress: stopU[0], tween: true }
  );
  const [arrivedIndex, setArrivedIndex] = useState(() =>
    restored ? (restored.atStop ? restored.index : null) : 0
  );
  // 'arrived' | 'touring' (auto-driving to a stop) | 'driving' (arrow held) | 'parked'
  const [status, setStatus] = useState(() =>
    restored && !restored.atStop ? 'parked' : 'arrived'
  );

  const drive = useRef(0); // -1, 0 or 1 while an arrow is held
  const carState = useRef({ progress: restored ? restored.progress : stopU[0] });

  // Remember the car's position whenever it settles, and when leaving the page
  // (even mid-drive), so "Back to tour" returns to the same spot.
  useEffect(() => {
    if (status === 'arrived' || status === 'parked') saveTourPosition(carState.current.progress);
  }, [status, target]);
  useEffect(() => () => saveTourPosition(carState.current.progress), []);
  const press = useRef(null); // { dir, at }
  const lastNav = useRef(0);

  // Auto-drive to a stop. With a direction, always go that way round.
  const goTo = useCallback((index, direction) => {
    const from = carState.current.progress;
    let delta = loopDelta(from, stopU[index]);
    if (direction === 1 && delta <= 0) delta += 1;
    if (direction === -1 && delta >= 0) delta -= 1;
    if (Math.abs(delta) < 1e-4) return;
    drive.current = 0;
    setTarget({ index, progress: from + delta, tween: true });
    setArrivedIndex(null);
    setStatus('touring');
    lastNav.current = performance.now();
  }, []);

  // The next stop ahead of the car in a direction (skipping one it is sitting at).
  const stopInDirection = useCallback((dir) => {
    const u = carState.current.progress;
    let best = null;
    let bestD = Infinity;
    stopU.forEach((s, i) => {
      let d = wrap((s - u) * dir);
      if (d < AT_STOP) d += 1;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }, []);

  const next = useCallback(() => goTo(stopInDirection(1), 1), [goTo, stopInDirection]);
  const prev = useCallback(() => goTo(stopInDirection(-1), -1), [goTo, stopInDirection]);

  // Hold an arrow to drive; release to brake and stop.
  const startDrive = useCallback((dir) => {
    if (press.current) return;
    press.current = { dir, at: performance.now() };
    drive.current = dir;
    setArrivedIndex(null);
    setStatus('driving');
  }, []);

  const endDrive = useCallback(() => {
    const p = press.current;
    if (!p) return;
    press.current = null;
    drive.current = 0;
    // A quick tap keeps the old behaviour: drive to the next stop.
    if (performance.now() - p.at < TAP_MS) {
      p.dir === 1 ? next() : prev();
    }
  }, [next, prev]);

  // Called by the car once it has braked to a stop after manual driving.
  const onPark = useCallback((progress) => {
    const u = wrap(progress);
    let nearest = 0;
    let nearestD = Infinity;
    stopU.forEach((s, i) => {
      const d = Math.abs(loopDelta(u, s));
      if (d < nearestD) {
        nearestD = d;
        nearest = i;
      }
    });
    const atStop = nearestD < AT_STOP;
    setTarget({ index: nearest, progress, tween: false, parkedAt: atStop ? null : u });
    setArrivedIndex(atStop ? nearest : null);
    setStatus(atStop ? 'arrived' : 'parked');
  }, []);

  const onArrive = useCallback((index) => {
    setArrivedIndex(index);
    setStatus('arrived');
  }, []);

  // Keyboard (hold to drive), wheel and swipe navigation
  useEffect(() => {
    const ready = () => performance.now() - lastNav.current > 900;
    const dirFor = (key) =>
      key === 'ArrowRight' || key === 'ArrowUp' ? 1 : key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : 0;

    const onKeyDown = (e) => {
      const dir = dirFor(e.key);
      if (!dir) return;
      e.preventDefault();
      if (e.repeat) return;
      startDrive(dir);
    };
    const onKeyUp = (e) => {
      const dir = dirFor(e.key);
      if (dir && press.current?.dir === dir) endDrive();
    };
    const onBlur = () => {
      // Releasing a key outside the window must still stop the car.
      press.current = null;
      drive.current = 0;
    };
    const onWheel = (e) => {
      if (!ready() || Math.abs(e.deltaY) < 25 || press.current) return;
      e.deltaY > 0 ? next() : prev();
    };
    let touchX = null;
    const onTouchStart = (e) => (touchX = e.touches[0].clientX);
    const onTouchEnd = (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50 && ready() && !press.current) dx < 0 ? next() : prev();
      touchX = null;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [next, prev, startDrive, endDrive]);

  return (
    <section className="relative w-full h-screen overflow-hidden bg-ink-950">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: compact ? 55 : 42, near: 0.1, far: 200, position: [0, 9, 22] }}
        className="!absolute inset-0"
      >
        <Suspense fallback={<Loader />}>
          <TourWorld
            target={target}
            arrivedIndex={arrivedIndex}
            onArrive={onArrive}
            onPark={onPark}
            drive={drive}
            carState={carState}
            snapCamera={Boolean(restored)}
            compact={compact}
          />
        </Suspense>
      </Canvas>

      {/* Soft vignette so the UI reads cleanly over the scene */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(5,6,9,0.75)_100%)]" />

      <TourPanel
        stops={tourStops}
        index={target.index}
        status={status}
        nextIndex={status === 'parked' ? stopInDirection(1) : null}
        onSelect={(i) => goTo(i)}
        onNext={next}
        onPressArrow={startDrive}
        onReleaseArrow={endDrive}
      />
    </section>
  );
};

export default Home;
