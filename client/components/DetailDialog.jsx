import { useEffect, useId, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CloseButton from './CloseButton';

export default function DetailDialog({ title, contentTitleId, closeLabel, contentLabel = `${title} readings and forecast`, previous, next, onNavigate, onClose, children }) {
  const dialogRef = useRef(null);
  const headerRef = useRef(null);
  const scrollRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    const scroller = scrollRef.current;
    if (!header || !scroller) return;
    let frame = 0;
    let headerHeight = header.getBoundingClientRect().height;
    const update = () => {
      frame = 0;
      dialogRef.current?.style.setProperty('--detail-dialog-header-height', `${headerHeight}px`);
      const progress = Math.min(1, Math.max(0, scroller.scrollTop / Math.max(96, headerHeight)));
      const eased = progress * progress * (3 - 2 * progress);
      header.style.setProperty('--dialog-header-offset', `${-100 * eased}%`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(() => {
      headerHeight = header.getBoundingClientRect().height;
      dialogRef.current?.style.setProperty('--detail-dialog-header-height', `${headerHeight}px`);
      schedule();
    });
    dialogRef.current?.style.setProperty('--detail-dialog-header-height', `${headerHeight}px`);
    observer.observe(header);
    scroller.addEventListener('scroll', schedule, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      header.style.removeProperty('--dialog-header-offset');
    };
  }, [title]);

  function close() {
    dialogRef.current.close();
    onClose();
  }

  return (
    <dialog
      className="weather-detail detail-dialog"
      ref={dialogRef}
      aria-labelledby={contentTitleId ?? titleId}
      onCancel={(event) => { event.preventDefault(); close(); }}
    >
      <header ref={headerRef}>
        <div className="detail-dialog-heading">
          {previous && next && (
            <nav className="detail-dialog-nav" aria-label="Browse weather details">
              <button type="button" aria-label={`Previous detail: ${previous.title}`} onClick={() => onNavigate(previous.id)}>
                <ChevronLeft aria-hidden="true" />
              </button>
              <button type="button" aria-label={`Next detail: ${next.title}`} onClick={() => onNavigate(next.id)}>
                <ChevronRight aria-hidden="true" />
              </button>
            </nav>
          )}
          {!contentTitleId && <h2 id={titleId} aria-live="polite">{title}</h2>}
        </div>
        <CloseButton className="detail-dialog-close" onClick={close} label={closeLabel} />
      </header>
      <div key={title} ref={scrollRef} className="detail-scroll" tabIndex={0} role="region" aria-label={contentLabel}>
        <div className="detail-content">{children}</div>
      </div>
    </dialog>
  );
}
