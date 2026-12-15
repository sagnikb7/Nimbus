import { useMemo, useState } from 'react';
import DetailReading from './DetailReading';
import MoonPhaseIcon from './MoonPhaseIcon';
import { getMoonMonth, getUpcomingMoonEvents, getUpcomingMoonRiseSet, moonDateKey, resolveMoonTimeZone } from '../utils/moon';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthFormat = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const dateFormat = new Intl.DateTimeFormat('en', { timeZone: 'UTC', dateStyle: 'full' });

function EventTime({ event, formatter }) {
  return <time dateTime={event.date.toISOString()}>{formatter.format(event.date)}</time>;
}

export default function MoonDetail({ city, latitude, longitude, timeZone, now, moon }) {
  const zone = resolveMoonTimeZone(timeZone);
  const today = moonDateKey(now, zone);
  const currentMonth = today.slice(0, 7);
  const [monthOverride, setMonthOverride] = useState(null);
  const [selectedKey, setSelectedKey] = useState(null);
  const monthKey = monthOverride && monthOverride > currentMonth ? monthOverride : currentMonth;
  const month = useMemo(() => getMoonMonth(monthKey, zone), [monthKey, zone]);
  const eventFormatter = useMemo(() => new Intl.DateTimeFormat('en', {
    timeZone: zone, weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }), [zone]);
  const upcoming = useMemo(() => getUpcomingMoonEvents(now), [now]);
  const horizon = useMemo(() => getUpcomingMoonRiseSet(now, latitude, longitude), [now, latitude, longitude]);
  const selected = month.days.find(({ key }) => key === (selectedKey ?? today)) ?? month.days[0];

  function navigateMonth(amount) {
    const [year, month] = monthKey.split('-').map(Number);
    const next = new Date(Date.UTC(year, month - 1 + amount, 1)).toISOString().slice(0, 7);
    setMonthOverride(next);
    setSelectedKey(null);
  }

  return (
    <>
      <DetailReading
        kind="moon"
        label={`Now in ${city}`}
        value={moon.phase}
        status={`${Math.round(moon.illumination)}% illuminated · ${moon.trend}`}
        graphic={<MoonPhaseIcon {...moon} className="moon-hero-icon" />}
      />

      {horizon && (
        <section className="detail-card moon-card moon-horizon" aria-labelledby="moon-horizon-title">
          <h3 id="moon-horizon-title">Moonrise &amp; moonset</h3>
          <p className="moon-horizon-status">
            {horizon.aboveHorizon === null ? 'Horizon status unavailable'
              : `Moon ${horizon.aboveHorizon ? 'above' : 'below'} the horizon now`}
          </p>
          <dl>
            <div className={horizon.next === 'rise' ? 'moon-next-full' : undefined}>
              <dt>Next moonrise</dt>
              <dd>{horizon.rise ? <time dateTime={horizon.rise.toISOString()}>{eventFormatter.format(horizon.rise)}</time> : 'No rise in the next 7 days'}</dd>
            </div>
            <div className={horizon.next === 'set' ? 'moon-next-full' : undefined}>
              <dt>Next moonset</dt>
              <dd>{horizon.set ? <time dateTime={horizon.set.toISOString()}>{eventFormatter.format(horizon.set)}</time> : 'No set in the next 7 days'}</dd>
            </div>
          </dl>
          <p className="moon-caption moon-horizon-note">Astronomical horizon times; clouds can hide the Moon.</p>
        </section>
      )}

      <section className="detail-card moon-card moon-upcoming" aria-labelledby="moon-upcoming-title">
        <h3 id="moon-upcoming-title">Coming up</h3>
        <dl>
          <div className="moon-next-full">
            <dt>Next full moon</dt>
            <dd><EventTime event={upcoming.full} formatter={eventFormatter} /></dd>
          </div>
          {upcoming.next !== upcoming.full && upcoming.next !== upcoming.new && (
            <div>
              <dt>Next phase · {upcoming.next.phase}</dt>
              <dd><EventTime event={upcoming.next} formatter={eventFormatter} /></dd>
            </div>
          )}
          <div>
            <dt>Next new moon</dt>
            <dd><EventTime event={upcoming.new} formatter={eventFormatter} /></dd>
          </div>
        </dl>
      </section>

      <section className="detail-card moon-card moon-calendar weather-detail-wide" aria-labelledby="moon-calendar-title">
        <h3 id="moon-calendar-title">Moon calendar</h3>
        <div className="moon-month-nav">
          <button className="moon-control" aria-label="Previous month" disabled={monthKey === currentMonth} onClick={() => navigateMonth(-1)}>‹</button>
          <h4 aria-live="polite">{monthFormat.format(month.days[0].day)}</h4>
          <button className="moon-control" aria-label="Next month" onClick={() => navigateMonth(1)}>›</button>
        </div>
        <div className="moon-days">
          {WEEKDAYS.map((day) => <span className="moon-weekday" key={day}>{day}</span>)}
          {Array.from({ length: month.firstWeekday }, (_, i) => <span aria-hidden="true" key={`spacer-${i}`} />)}
          {month.days.map((day) => (
            <button
              className="moon-day"
              key={day.key}
              aria-current={day.key === today ? 'date' : undefined}
              aria-pressed={day.key === selected.key}
              aria-label={`${dateFormat.format(day.day)}, ${day.phase}`}
              data-quarter={day.event ? '' : undefined}
              onClick={() => setSelectedKey(day.key)}
            >
              <span>{day.day.getUTCDate()}</span>
              <MoonPhaseIcon {...day} className="moon-day-icon" />
              {day.event && <span className="moon-event-dot" aria-hidden="true" />}
            </button>
          ))}
        </div>
        <p className="moon-caption moon-legend"><span className="moon-event-dot" aria-hidden="true" /> Main phase event</p>
        <div className="moon-selected" aria-live="polite">
          <div>
            <p className="moon-caption">{dateFormat.format(selected.day)}</p>
            <strong>{selected.phase}</strong>
          </div>
          <div>
            <p>{Math.round(selected.illumination)}% illuminated</p>
            {selected.event && <EventTime event={selected.event} formatter={eventFormatter} />}
          </div>
        </div>
      </section>
    </>
  );
}
