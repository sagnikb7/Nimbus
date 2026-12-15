import { useEffect, useRef } from 'react';

export default function useDashboardHeader(activeKey) {
  const scrollerRef = useRef(null);
  const headerRef = useRef(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const header = headerRef.current;
    const hero = scroller?.querySelector('.current-weather');
    if (!scroller || !header || !hero) return;

    let frame = 0;
    let midpoint = 0;
    let travel = 1;

    function update() {
      frame = 0;
      const progress = Math.min(1, Math.max(0, (scroller.scrollTop - midpoint) / travel));
      const eased = progress * progress * (3 - 2 * progress);
      header.style.setProperty('--header-offset', `${-100 * eased}%`);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function measure() {
      // The card's midpoint crosses the bottom edge of the pinned header.
      midpoint = hero.offsetTop + hero.offsetHeight / 2 - header.offsetHeight;
      travel = Math.max(96, header.offsetHeight);
      schedule();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    observer.observe(header);
    observer.observe(hero);
    observer.observe(hero.closest('.weather-content'));
    scroller.addEventListener('scroll', schedule, { passive: true });
    measure();

    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      header.style.removeProperty('--header-offset');
    };
  }, [activeKey]);

  return { scrollerRef, headerRef };
}
