import { useEffect, useRef, useState } from 'react';

export default function HeaderActions({ hasWeather, refreshing, onRefresh, onShare, onSettings }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
    };
  }, [open]);

  function closeMenu() {
    if (open) {
      setOpen(false);
      toggleRef.current?.focus();
    }
  }

  function runAction(action) {
    closeMenu();
    action();
  }

  return (
    <div
      className="header-actions"
      ref={containerRef}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') closeMenu();
      }}
    >
      <button
        type="button"
        className="header-more"
        ref={toggleRef}
        aria-label="More actions"
        aria-expanded={open}
        aria-controls="header-action-panel"
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>

      <div className="header-action-panel" id="header-action-panel">
        {hasWeather && (
          <>
            <button
              className={`refresh-btn${refreshing ? ' spinning' : ''}`}
              onClick={() => runAction(onRefresh)}
              disabled={refreshing}
              title="Refresh weather"
              aria-label="Refresh weather"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
              <span>Refresh weather</span>
            </button>
            <button
              className="share-btn"
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true });
                runAction(onShare);
              }}
              aria-haspopup="dialog"
              title="Share weather"
              aria-label="Share weather"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
              <span>Share weather</span>
            </button>
          </>
        )}
        <button
          className="settings-btn"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            runAction(onSettings);
          }}
          title="Settings"
          aria-label="Settings"
          aria-haspopup="dialog"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Settings</span>
        </button>
      </div>
    </div>
  );
}
