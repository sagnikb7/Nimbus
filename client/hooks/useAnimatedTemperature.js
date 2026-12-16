import { useEffect, useRef, useState } from 'react';

// Lives above the keyed city dashboard so city switches can use the last reading.
export default function useAnimatedTemperature(value, unit) {
  const target = Number.isFinite(value) ? Math.round(value) : null;
  const [display, setDisplay] = useState(target);
  const reading = useRef(target);
  const previousUnit = useRef(unit);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const from = reading.current;
    const snap = () => {
      cancelAnimationFrame(frame);
      reading.current = target;
      setDisplay(target);
    };
    const unitChanged = previousUnit.current !== unit;
    previousUnit.current = unit;

    if (target === null || from === null || from === target || unitChanged || motion.matches) {
      snap();
    } else {
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / 650);
        const eased = progress * progress * (3 - 2 * progress);
        reading.current = from + (target - from) * eased;
        setDisplay(Math.round(reading.current));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }

    const onMotionChange = () => { if (motion.matches) snap(); };
    motion.addEventListener('change', onMotionChange);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', onMotionChange);
    };
  }, [target, unit]);

  // No stale reading on first load or during a unit conversion.
  return reading.current === null || previousUnit.current !== unit ? target : display;
}
