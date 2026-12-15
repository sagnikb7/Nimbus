import { useEffect, useRef } from 'react';

export default function useDashboardHeader(activeKey) {
  const scrollerRef = useRef(null);
  const headerRef = useRef(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const header = headerRef.current;
    const content = scroller?.querySelector('.weather-content');
    const hero = content?.querySelector('.current-weather');
    if (!scroller || !header || !content || !hero) return;

    let frame = 0;
    let collision = 0;
    let travel = 1;

    function update() {
      frame = 0;
      const progress = Math.min(1, Math.max(0, (scroller.scrollTop - collision) / travel));
      const eased = progress * progress * (3 - 2 * progress);
      header.style.setProperty('--header-offset', `${-100 * eased}%`);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function measure() {
      // Start lifting when the top of the current card reaches the header.
      const headerHeight = header.getBoundingClientRect().height;
      scroller.style.setProperty('--dashboard-header-height', `${headerHeight}px`);
      collision = Math.max(0, hero.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - headerHeight);
      travel = Math.max(96, headerHeight);
      schedule();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    observer.observe(header);
    observer.observe(hero);
    observer.observe(content);
    scroller.addEventListener('scroll', schedule, { passive: true });
    measure();

    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      header.style.removeProperty('--header-offset');
      scroller.style.removeProperty('--dashboard-header-height');
    };
  }, [activeKey]);

  return { scrollerRef, headerRef };
}
