import { useEffect, useRef, useState } from 'react';
import { Bookmark, Ellipsis, Trash2 } from 'lucide-react';
import CloseButton from './CloseButton';

const HOLD_MS = 450;
const MOVE_TOLERANCE = 10;

export default function SavedCities({ cities, weatherData, activeKey, onSelect, onRemove, onTogglePin, onClose, tempUnit }) {
  const dialogRef = useRef(null);
  const pressRef = useRef(null);
  const heldKey = useRef(null);
  const [actionsKey, setActionsKey] = useState(null);

  function cancelHold() {
    clearTimeout(pressRef.current?.timer);
    pressRef.current = null;
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    return cancelHold;
  }, []);

  function startHold(event, key) {
    cancelHold();
    heldKey.current = null;
    if (event.pointerType !== 'touch') return;
    pressRef.current = {
      x: event.clientX,
      y: event.clientY,
      timer: setTimeout(() => {
        heldKey.current = key;
        setActionsKey(key);
      }, HOLD_MS),
    };
  }

  function moveHold(event) {
    const press = pressRef.current;
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > MOVE_TOLERANCE) {
      cancelHold();
    }
  }

  function selectCity(city) {
    dialogRef.current.close();
    onSelect(city);
  }

  return (
    <dialog
      ref={dialogRef}
      className="saved-cities-dialog"
      aria-labelledby="saved-cities-title"
      onClose={onClose}
      onPointerDownCapture={() => { heldKey.current = null; }}
      onKeyDownCapture={() => { heldKey.current = null; }}
      onClickCapture={(event) => {
        if (heldKey.current == null) return;
        heldKey.current = null;
        event.preventDefault();
        event.stopPropagation();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          dialogRef.current.close();
        }
      }}
    >
      <div className="saved-cities-panel">
        <header>
          <h2 id="saved-cities-title">Saved cities</h2>
          <CloseButton className="saved-cities-icon" label="Close saved cities" onClick={() => dialogRef.current.close()} />
        </header>
        {cities.length === 0 ? <p>No saved cities.</p> : (
          <ul className="saved-cities-list" role="list">
            {cities.map((city) => {
              const key = city.key ?? city.query;
              const weather = weatherData[city.key];
              const temp = weather ? Math.round(weather.current.temp[tempUnit]) : null;
              const qualifier = cities.some((other) => other !== city && other.name === city.name) && (city.region || city.country);
              const expanded = actionsKey === key;
              const active = city.key != null && activeKey === city.key;
              return (
                <li key={key} className="saved-city" data-active={active}>
                  <button
                    type="button"
                    className="saved-city-select"
                    aria-current={active ? 'true' : undefined}
                    onPointerDown={(event) => startHold(event, key)}
                    onPointerMove={moveHold}
                    onPointerUp={cancelHold}
                    onPointerCancel={cancelHold}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      if (pressRef.current) heldKey.current = key;
                      cancelHold();
                      setActionsKey(key);
                    }}
                    onClick={() => selectCity(city)}
                  >
                    <span className="saved-city-name">
                      {city.name}
                      {qualifier && <small>{qualifier}</small>}
                    </span>
                    <span className="saved-city-temp">{temp != null && `${temp}°`}</span>
                    {city.pinned && <Bookmark aria-label="Pinned" size={15} />}
                  </button>
                  <button
                    type="button"
                    className="saved-cities-icon"
                    aria-label={`Options for ${city.name}`}
                    aria-expanded={expanded}
                    onClick={() => setActionsKey(expanded ? null : key)}
                  >
                    <Ellipsis aria-hidden="true" />
                  </button>
                  {expanded && (
                    <div className="saved-city-actions">
                      <button type="button" onClick={() => onTogglePin(city)}>
                        <Bookmark aria-hidden="true" size={16} />{city.pinned ? 'Unpin' : 'Pin'}
                      </button>
                      <button type="button" onClick={() => {
                        dialogRef.current.querySelector('header button')?.focus();
                        onRemove(city);
                        setActionsKey(null);
                      }}>
                        <Trash2 aria-hidden="true" size={16} />Remove
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </dialog>
  );
}
