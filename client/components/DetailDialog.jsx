import { useEffect, useId, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CloseButton from './CloseButton';

export default function DetailDialog({ title, contentTitleId, closeLabel, contentLabel = `${title} readings and forecast`, previous, next, onNavigate, onClose, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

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
      <header>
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
      <div key={title} className="detail-scroll" tabIndex={0} role="region" aria-label={contentLabel}>
        <div className="detail-content">{children}</div>
      </div>
    </dialog>
  );
}
