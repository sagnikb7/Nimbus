import { useState, useEffect, useRef, useMemo } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Bookmark } from 'lucide-react';
import SavedCities from './components/SavedCities';
import SearchBar from './components/SearchBar';
import HeaderActions from './components/HeaderActions';
import CurrentWeather from './components/CurrentWeather';
import OutdoorWindow from './components/OutdoorWindow';
import AlertsBanner from './components/AlertsBanner';
import SunriseSunset from './components/SunriseSunset';
import WeatherDetails from './components/WeatherDetails';
import Forecast from './components/Forecast';
import HourlyForecast from './components/HourlyForecast';
import WeatherParticles from './components/WeatherParticles';
import SharePanel from './components/SharePanel';
import WeatherDetailPanel from './components/WeatherDetailPanel';
import { getWeatherDetailPages } from './utils/weatherDetailPages';
import SettingsPanel from './components/SettingsPanel';
import usePWA from './hooks/usePWA';
import useMinuteClock from './hooks/useMinuteClock';
import useAnimatedTemperature from './hooks/useAnimatedTemperature';
import useAutoRefresh from './hooks/useAutoRefresh';
import { getRetryAfterMs } from './utils/refreshPolicy';
import useDashboardHeader from './hooks/useDashboardHeader';
import { getMoonState } from './utils/moon';
import { getWeatherMood } from './utils/weatherMood';
import { getPeriod, getPrecipIntensity } from './utils/atmosphere';
import { getSharedCityQuery } from './utils/shareUtils';
import { getCached, getCachedByQuery, setCache, removeCache, partitionCities, getLocationKey } from './utils/weatherCache';
import './App.css';

function FreshnessLabel({ cacheKey, providerId, providerLabel }) {
  const [, tick] = useState(0);

  // Re-render every 60s to keep the relative time current
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  if (!cacheKey) return null;
  const hit = getCached(cacheKey, providerId);
  if (!hit) return null;

  const secs = Math.floor((Date.now() - hit.ts) / 1000);
  let text;
  if (secs < 60) text = 'just now';
  else {
    const mins = Math.floor(secs / 60);
    if (mins < 60) text = `${mins} min${mins > 1 ? 's' : ''} ago`;
    else {
      const hours = Math.floor(mins / 60);
      text = `${hours} hour${hours > 1 ? 's' : ''} ago`;
    }
  }

  return (
    <span className="freshness-label">
      Updated {text}{providerLabel ? ` · ${providerLabel}` : ''}
    </span>
  );
}

// Service-worker lifecycle toast: prompts a reload when a new version is
// waiting, and briefly confirms offline-readiness after first install.
function UpdateToast() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  // Auto-dismiss the "offline ready" confirmation after a few seconds.
  useEffect(() => {
    if (!offlineReady) return;
    const id = setTimeout(() => setOfflineReady(false), 5000);
    return () => clearTimeout(id);
  }, [offlineReady, setOfflineReady]);

  if (!offlineReady && !needRefresh) return null;

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <div className="pwa-toast" role="status" aria-live="polite">
      <span className="pwa-toast-text">
        {needRefresh ? 'A new version of Nimbus is available.' : "Nimbus is ready to work offline."}
      </span>
      <div className="pwa-toast-actions">
        {needRefresh && (
          <button className="pwa-toast-btn" onClick={() => updateServiceWorker(true)}>
            Reload
          </button>
        )}
        <button className="pwa-toast-btn pwa-toast-btn-ghost" onClick={close}>
          {needRefresh ? 'Later' : 'Dismiss'}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  // Saved cities are objects keyed by stable location identity:
  //   { key, name, region, country, lat, lon, query, pinned }
  // Auto-added on search; FIFO-evicted from oldest unpinned at cap 5.
  // Pinned cities never evict. Legacy entries migrate as pinned (they were
  // explicitly saved under the old bookmark model).
  const [savedCities, setSavedCities] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('savedCities') || '[]');
      return raw.map((c) => {
        if (typeof c === 'string') return { key: null, name: c, query: c, pinned: true };
        return c.pinned === undefined ? { ...c, pinned: true } : c;
      });
    } catch {
      return [];
    }
  });
  const [savedWeather, setSavedWeather] = useState({});
  const [activeWeather, setActiveWeather] = useState(null);
  const [sharedQuery] = useState(() => getSharedCityQuery(window.location.search));
  const [loading, setLoading] = useState(Boolean(sharedQuery));
  const [error, setError] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const refreshRequestRef = useRef(null);
  const refreshSelectionRef = useRef(null);
  const [sharePreview, setSharePreview] = useState(null);
  const [weatherDetail, setWeatherDetail] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savedCitiesOpen, setSavedCitiesOpen] = useState(false);
  const savedCitiesButtonRef = useRef(null);

  // PWA install state (drives the Settings → About install control).
  const pwa = usePWA();

  const [tempUnit, setTempUnit] = useState(() => {
    return localStorage.getItem('tempUnit') || 'c';
  });

  // Weather data provider — defaults to WeatherAPI and can be changed in
  // Settings. Keep the chosen provider with each request and cached result.
  const [weatherProvider, setWeatherProvider] = useState(() => {
    return localStorage.getItem('weatherProvider') || 'weatherapi';
  });
  refreshSelectionRef.current = { key: getLocationKey(activeWeather?.location), provider: weatherProvider };

  const [providers, setProviders] = useState([]);
  const [providerSwitching, setProviderSwitching] = useState(false);

  // Theme preference (light | dark | system) vs the resolved value applied to
  // <html data-theme>. "system" follows the OS and updates live.
  const [themePref, setThemePref] = useState(() => localStorage.getItem('theme') || 'dark');
  const [systemTheme, setSystemTheme] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemTheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme = themePref === 'system' ? systemTheme : themePref;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    const background = getComputedStyle(root).getPropertyValue('--bg').trim();
    // Both startup tags must follow Nimbus when its appearance overrides the OS.
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.content = background;
    });
  }, [resolvedTheme]);

  useEffect(() => {
    localStorage.setItem('theme', themePref);
  }, [themePref]);

  useEffect(() => {
    localStorage.setItem('tempUnit', tempUnit);
  }, [tempUnit]);

  useEffect(() => {
    localStorage.setItem('weatherProvider', weatherProvider);
  }, [weatherProvider]);

  // Provider capability list (for the Settings selector) + self-heal: if the
  // stored provider isn't available (e.g. its key was removed), fall back to
  // Open-Meteo so requests don't 400.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetch('/api/providers', { signal })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((list) => {
        if (signal.aborted) return;
        const usable = list?.some((p) => p.id === weatherProvider && p.available);
        if (list) {
          setProviders(list);
          if (!usable) setWeatherProvider('open-meteo');
        }
        if (sharedQuery) handleSearch(sharedQuery, { save: false, provider: usable ? weatherProvider : 'open-meteo', signal });
      });
    return () => controller.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Manifest app-shortcuts (long-press / right-click the installed icon) launch
  // with ?action=… — handle it once on mount, then strip the param so a refresh
  // doesn't re-trigger it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (!sharedQuery && action === 'locate') {
      handleGeolocation();
    } else if (!sharedQuery && action === 'search') {
      document.querySelector('.search-bar input')?.focus();
    }
    if (action || params.has('source')) {
      params.delete('action');
      params.delete('source');
      const qs = params.toString();
      window.history.replaceState({}, '', qs ? `/?${qs}` : '/');
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Build a /api/weather URL carrying the active provider.
  const weatherUrl = (query, provider = weatherProvider) =>
    `/api/weather?city=${encodeURIComponent(query)}&provider=${encodeURIComponent(provider)}`;

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('savedCities', JSON.stringify(savedCities));
  }, [savedCities]);

  // Load weather for saved cities — serve cached data instantly, fetch stale/missing in background
  useEffect(() => {
    if (savedCities.length === 0) return;

    const lastQuery = localStorage.getItem('lastActiveCityQuery');
    const startupCity = savedCities.find((city) => city.query === lastQuery) ?? savedCities[0];
    const { cached, toFetch } = partitionCities(savedCities, weatherProvider);

    // Show all cached data immediately (fresh stays as-is, stale gets SWR below)
    if (Object.keys(cached).length > 0) {
      setSavedWeather(cached);
      if (!sharedQuery && startupCity.key && cached[startupCity.key]) {
        setActiveWeather(cached[startupCity.key]);
      }
    }

    // Everything is fresh — no API calls needed
    if (toFetch.length === 0) return;

    // Background-fetch stale + missing cities (and unresolved legacy entries)
    Promise.all(
      toFetch.map((c) =>
        fetch(weatherUrl(c.query))
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    ).then((results) => {
      const newWeather = {};
      const resolved = new Map(); // original saved-city object → resolved object

      results.forEach((data, i) => {
        if (!data) return;
        const c = toFetch[i];
        const key = setCache(data, c.query);
        newWeather[key] = data;

        // Resolve the cache key without replacing the saved place label.
        if (c.key !== key) {
          resolved.set(c, {
            name: data.location.name,
            region: data.location.region,
            country: data.location.country,
            lat: data.location.lat,
            lon: data.location.lon,
            ...c,
            key,
          });
        }
      });

      if (Object.keys(newWeather).length === 0) return;

      // Replace any newly-resolved legacy entries (matched by object identity)
      if (resolved.size > 0) {
        setSavedCities((prev) => prev.map((c) => resolved.get(c) || c));
      }

      setSavedWeather((prev) => ({ ...prev, ...newWeather }));

      // SWR: silently refresh active weather if it was stale
      setActiveWeather((prev) => {
        if (sharedQuery) return prev;
        const previousKey = getLocationKey(prev?.location);
        const key = !prev || previousKey === startupCity.key
          ? resolved.get(startupCity)?.key ?? startupCity.key
          : previousKey;
        return newWeather[key] ?? prev;
      });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSearch(query, { save = true, provider = weatherProvider, signal, savedCity } = {}) {
    setError('');

    // Always update the weather cache and add the city to the saved list.
    // (FIFO-evicts oldest unpinned when at cap 5; silently skips if all pinned).
    const upsertCity = (key, data) => {
      if (!save) return;
      setSavedWeather((prev) => ({ ...prev, [key]: data }));
      setSavedCities((prev) => {
        if (savedCity) {
          return prev.map((c) => (c === savedCity && c.key !== key ? { ...c, key } : c));
        }
        if (prev.some((c) => c.key === key)) return prev;
        const loc = data.location;
        const entry = {
          key,
          name: loc.name,
          region: loc.region,
          country: loc.country,
          lat: loc.lat,
          lon: loc.lon,
          query: `${loc.lat},${loc.lon}`,
          pinned: false,
        };
        const unresolved = prev.find((c) => !c.key && c.query === query);
        if (unresolved) return prev.map((c) => c === unresolved ? { ...entry, pinned: c.pinned } : c);
        if (prev.length < 5) return [...prev, entry];
        const evictIdx = prev.findIndex((c) => !c.pinned);
        if (evictIdx === -1) return prev; // all pinned — silently skip
        removeCache(prev[evictIdx].key);
        return [...prev.slice(0, evictIdx), ...prev.slice(evictIdx + 1), entry];
      });
    };

    const hit = getCachedByQuery(query, provider);

    // --- Cache-hit path: fresh data → no API call ---
    if (hit?.fresh) {
      setLoading(false);
      setActiveWeather(hit.data);
      upsertCity(getLocationKey(hit.data.location), hit.data);
      return;
    }

    // --- SWR path: stale data → show immediately, refresh in background ---
    if (hit) {
      setLoading(false);
      setActiveWeather(hit.data);
      upsertCity(getLocationKey(hit.data.location), hit.data);
      // Silent background refresh (no loading spinner)
      fetch(weatherUrl(query, provider), { signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data || signal?.aborted) return;
          const key = setCache(data, query);
          setActiveWeather((prev) =>
            prev && getLocationKey(prev.location) === key ? data : prev
          );
          upsertCity(key, data);
        })
        .catch(() => {});
      return;
    }

    // --- Miss path: no cache → fetch with loading spinner ---
    setLoading(true);
    try {
      const res = await fetch(weatherUrl(query, provider), { signal });
      const data = await res.json();
      if (signal?.aborted) return;
      if (!res.ok) throw new Error(data.error || 'City not found');

      setActiveWeather(data);
      upsertCity(setCache(data, query), data);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err.message);
      setActiveWeather(null);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  // Autocomplete selection — resolve by coordinates so same-named cities
  // (e.g. multiple "Gopalpur"s) fetch the exact place the user picked.
  function handleSelectPlace(place) {
    handleSearch(`${place.lat},${place.lon}`);
  }

  function handleTogglePin(city) {
    setSavedCities((prev) =>
      prev.map((c) => (c === city ? { ...c, pinned: !c.pinned } : c))
    );
  }

  function handleRemove(city) {
    const { key } = city;
    setSavedCities((prev) => prev.filter((c) => c !== city));
    setSavedWeather((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    removeCache(key);
    if (activeWeather && getLocationKey(activeWeather.location) === key) {
      setActiveWeather(null);
    }
  }

  function handleSelectCity(city) {
    const data = savedWeather[city.key];
    if (data) {
      setActiveWeather(data);
      setError('');
    } else {
      handleSearch(city.query, { savedCity: city });
    }
  }

  function handleGeolocation() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }
    setGeoLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        await handleSearch(`${latitude.toFixed(4)},${longitude.toFixed(4)}`);
        setGeoLoading(false);
      },
      (err) => {
        setGeoLoading(false);
        const messages = {
          1: 'Location permission denied',
          2: 'Location unavailable',
          3: 'Location request timed out',
        };
        setError(messages[err.code] || 'Unable to get location');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  }

  function handleRefresh({ automatic = false } = {}) {
    if (refreshRequestRef.current) return refreshRequestRef.current.promise;
    if (!activeWeather || loading || providerSwitching) return Promise.resolve({ cancelled: true });
    const key = getLocationKey(activeWeather.location);
    const provider = weatherProvider;
    const { lat, lon } = activeWeather.location;
    const query = `${lat},${lon}`;
    const controller = new AbortController();
    const request = { controller, key, provider, startedAt: Date.now(), promise: null };
    refreshRequestRef.current = request;
    setRefreshing(true);
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 15_000);
    request.promise = (async () => {
      let retryAfterMs = 0;
      let outcome = { cancelled: true };
      try {
        const res = await fetch(weatherUrl(query, provider), { signal: controller.signal });
        retryAfterMs = getRetryAfterMs(res.headers.get('Retry-After'));
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Couldn’t update weather.');
        const selected = refreshSelectionRef.current;
        if (selected.key !== key || selected.provider !== provider) return outcome;
        setCache(data, query);
        setActiveWeather(prev => getLocationKey(prev?.location) === key && prev?.provider === provider ? data : prev);
        setSavedWeather(prev => key in prev ? { ...prev, [key]: data } : prev);
        setError('');
        outcome = { ok: true };
        return outcome;
      } catch (err) {
        const selected = refreshSelectionRef.current;
        const cancelled = (controller.signal.aborted && !timedOut)
          || selected.key !== key || selected.provider !== provider;
        if (!automatic && !cancelled) setError(timedOut ? 'Weather update timed out.' : err.message);
        outcome = { ok: false, cancelled, retryAfterMs };
        return outcome;
      } finally {
        clearTimeout(timeout);
        refreshRequestRef.current = null;
        recordRefreshResult({ key, provider, startedAt: request.startedAt, ...outcome });
        setRefreshing(false);
      }
    })();
    return request.promise;
  }

  useEffect(() => () => refreshRequestRef.current?.controller.abort(), []);

  // Switch the data provider and re-pull every saved city from the new source in
  // the background. A location's identity (name|region|country) can differ
  // between providers, so we MIGRATE each saved city's key to the new provider's
  // key — otherwise savedWeather/activeWeather would look up under a stale key
  // and keep showing the old provider's data (e.g. 3-day vs 7-day forecast).
  async function handleProviderChange(next) {
    if (next === weatherProvider || providerSwitching) return;
    setWeatherProvider(next);
    const prevActiveKey = activeWeather ? getLocationKey(activeWeather.location) : null;
    const unsaved = activeWeather && !savedCities.some((city) => city.key === prevActiveKey);
    const cities = unsaved ? [...savedCities, {
      key: prevActiveKey,
      query: `${activeWeather.location.lat},${activeWeather.location.lon}`,
    }] : savedCities;
    if (cities.length === 0) return;
    setProviderSwitching(true);
    try {
      const results = await Promise.all(
        cities.map((c) =>
          fetch(`/api/weather?city=${encodeURIComponent(c.query)}&provider=${next}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        )
      );

      const newWeather = {};
      const remap = new Map(); // oldKey → { newKey, data }
      results.forEach((data, i) => {
        if (!data) return;
        const c = cities[i];
        const newKey = setCache(data, c.query); // getLocationKey(data.location)
        newWeather[newKey] = data;
        remap.set(c.key, { newKey, data });
        if (c.key && c.key !== newKey) removeCache(c.key); // prune stale entry
      });
      if (remap.size === 0) return;

      // Re-point saved cities at their new-provider keys
      setSavedCities((prev) =>
        prev.map((c) => {
          const r = remap.get(c.key);
          return r && r.newKey !== c.key ? { ...c, key: r.newKey } : c;
        })
      );
      // Replace (not merge) so no city keeps the previous provider's data — any
      // that failed to refetch drop to "…" and get re-pulled later.
      setSavedWeather(newWeather);

      const activeRemap = prevActiveKey && remap.get(prevActiveKey);
      setActiveWeather((prev) => prev && getLocationKey(prev.location) === prevActiveKey && activeRemap ? activeRemap.data : prev);
    } finally {
      setProviderSwitching(false);
    }
  }

  // Weather signals for the accent tokens + particle layer (mood color,
  // day/night, precip intensity, wind lean). The background itself is a simple
  // fixed accent glow per theme — not derived from any of this.
  const atmosphere = useMemo(() => {
    if (!activeWeather) return null;
    const { current, daily } = activeWeather;
    const mood = getWeatherMood(current.condition.id);
    const period = getPeriod(current.is_day);
    const intensity = getPrecipIntensity(mood, {
      precip_mm: current.precip_mm,
      chance_of_rain: daily?.[0]?.chance_of_rain,
    });
    const wind = {
      angle: current.wind?.degree ?? 0,
      speed: current.wind?.speed_kph ?? 0,
    };
    return { mood, period, intensity, wind };
  }, [activeWeather]);

  const mood = atmosphere?.mood ?? null;

  useEffect(() => {
    const root = document.documentElement;
    if (!atmosphere) {
      root.removeAttribute('data-mood');
      root.removeAttribute('data-period');
      root.removeAttribute('data-intensity');
      return;
    }
    const { mood, period, intensity, wind } = atmosphere;
    root.setAttribute('data-mood', mood);
    root.setAttribute('data-period', period);
    if (intensity) root.setAttribute('data-intensity', intensity);
    else root.removeAttribute('data-intensity');

    // Wind lean: convert compass "from" direction + speed into a screen tilt.
    // Wind FROM `angle` blows toward angle+180; its east-west component sets the
    // sign, speed sets the magnitude (capped at ±22°). Streaks fall along it.
    const eastComp = -Math.sin((wind.angle * Math.PI) / 180);
    const tilt = eastComp * Math.min(22, wind.speed * 0.6);
    root.style.setProperty('--wind-tilt', `${tilt.toFixed(1)}deg`);
  }, [atmosphere]);

  const displayTemperature = useAnimatedTemperature(activeWeather?.current.temp[tempUnit], tempUnit);
  const activeKey = activeWeather ? getLocationKey(activeWeather.location) : null;
  const activeSavedCity = activeKey ? savedCities.find((city) => city.key === activeKey) : null;
  const activeCityQuery = activeSavedCity?.query;
  useEffect(() => {
    if (!sharedQuery && activeCityQuery) localStorage.setItem('lastActiveCityQuery', activeCityQuery);
  }, [activeCityQuery, sharedQuery]);
  useEffect(() => {
    const request = refreshRequestRef.current;
    if (request && (request.key !== activeKey || request.provider !== weatherProvider)) request.controller.abort();
  }, [activeKey, weatherProvider]);
  const { scrollerRef, headerRef } = useDashboardHeader(activeKey);
  const recordRefreshResult = useAutoRefresh({
    data: activeWeather, provider: weatherProvider,
    busy: loading || geoLoading || refreshing || providerSwitching || Boolean(sharePreview),
    onRefresh: handleRefresh,
  });
  const providerLabel = providers.find((p) => p.id === weatherProvider)?.label || weatherProvider;
  // Label the freshness line by the DATA's actual source (stamped server-side),
  // not the selected setting — so it never mislabels during a switch.
  const activeProviderLabel =
    providers.find((p) => p.id === activeWeather?.provider)?.label || activeWeather?.provider || providerLabel;
  const astro = activeWeather?.daily?.[0]?.astro;
  const now = useMinuteClock();
  const moon = useMemo(() => getMoonState(now), [now]);
  const { pages: detailPages, aqi } = getWeatherDetailPages(activeWeather?.current, tempUnit);

  // Close detail overlays when the active place changes
  useEffect(() => {
    setWeatherDetail(null);
  }, [activeKey]);

  const savedCitiesButton = savedCities.length > 0 && (
    <button
      ref={savedCitiesButtonRef}
      type="button"
      className="saved-cities-trigger"
      aria-haspopup="dialog"
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        setSavedCitiesOpen(true);
      }}
    >
      <Bookmark size={16} aria-hidden="true" />
      Saved cities
    </button>
  );

  return (
    <div className="shell">
      <WeatherParticles
        mood={mood}
        period={atmosphere?.period}
        intensity={atmosphere?.intensity}
      />

      <div className="dashboard-scroll" ref={scrollerRef}>
        <header className="header" ref={headerRef}>
          <SearchBar
            onSearch={handleSearch}
            onSelectPlace={handleSelectPlace}
            loading={loading}
            onUseLocation={handleGeolocation}
            geoLoading={geoLoading}
          />

          <HeaderActions
            hasWeather={Boolean(activeWeather)}
            onShare={() => setSharePreview({ data: activeWeather, tempUnit, mood })}
            onSettings={() => setSettingsOpen(true)}
          />
        </header>

        <main className="main">
          {error && <div className="error-message">{error}</div>}
          {!activeWeather && savedCitiesButton && <div className="saved-cities-fallback">{savedCitiesButton}</div>}

          {activeWeather ? (
            <div className="weather-content" key={activeKey}>
              <AlertsBanner alerts={activeWeather.alerts} />
              <div className="weather-summary">
                <CurrentWeather
                  displayTemperature={displayTemperature}
                  data={activeWeather}
                  savedCity={activeSavedCity}
                  tempUnit={tempUnit}
                  locationAction={savedCitiesButton}
                  refreshing={refreshing || loading || providerSwitching}
                  onRefresh={handleRefresh}
                  freshness={
                    <FreshnessLabel
                      cacheKey={activeKey}
                      providerId={activeWeather.provider}
                      providerLabel={activeProviderLabel}
                    />
                  }
                >
                  <OutdoorWindow weather={activeWeather} now={now} />
                </CurrentWeather>
                {astro && (
                  <SunriseSunset
                    astro={astro}
                    nextAstro={activeWeather.daily?.[1]?.astro}
                    localtime={activeWeather.location.localtime}
                  />
                )}
              </div>
              <WeatherDetails
                current={activeWeather.current}
                pages={detailPages}
                aqi={aqi}
                tempUnit={tempUnit}
                moon={moon}
                forecastDays={activeWeather.daily}
                localtime={activeWeather.location.localtime}
                onOpenDetail={(detail, event) => {
                  event.currentTarget.focus({ preventScroll: true });
                  setWeatherDetail(detail);
                }}
              />
              {activeWeather.daily?.length > 0 && (
                <>
                  <HourlyForecast
                    forecastDays={activeWeather.daily}
                    localtime={activeWeather.location.localtime}
                    tempUnit={tempUnit}
                    provider={activeWeather.provider}
                  />
                  <Forecast days={activeWeather.daily} tempUnit={tempUnit} />
                </>
              )}
            </div>
          ) : (
            loading && sharedQuery ? <p className="shared-city-loading" role="status">Loading shared city…</p> : !error && (
              <div className="empty-state">
                <section className="empty-hero" aria-labelledby="empty-title">
                  <span className="empty-eyebrow">A clearer view of your day</span>
                  <img className="empty-app-icon" src="/pwa-192x192.png" alt="" width="88" height="88" />
                  <h1 className="brand-word empty-wordmark" id="empty-title">Nimbus</h1>
                  <p className="empty-tagline">Weather, beautifully.</p>
                  <p className="empty-subtitle">
                    See what it feels like outside, what’s coming next, and when to head out.
                  </p>

                  <button
                    className="empty-locate"
                    onClick={handleGeolocation}
                    disabled={geoLoading}
                  >
                    {geoLoading ? (
                      <>Locating…</>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="10" r="3" />
                          <path d="M12 2a8 8 0 0 0-8 8c0 5.4 8 12 8 12s8-6.6 8-12a8 8 0 0 0-8-8z" />
                        </svg>
                        Use my location
                      </>
                    )}
                  </button>
                  <p className="empty-hint">Or search for a city above</p>
                </section>

                <div className="empty-features">
                  <div className="empty-feature">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="3 16 8 11 12 14 21 5" />
                      <polyline points="15 5 21 5 21 11" />
                    </svg>
                    <span>Hourly &amp; daily forecasts</span>
                  </div>
                  <div className="empty-feature">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 2.2s6.5 7.2 6.5 11.6A6.5 6.5 0 0 1 12 20.3a6.5 6.5 0 0 1-6.5-6.5C5.5 9.4 12 2.2 12 2.2z" />
                    </svg>
                    <span>Air, wind &amp; rain details</span>
                  </div>
                  <div className="empty-feature">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                    </svg>
                    <span>Favourite cities, close by</span>
                  </div>
                </div>
              </div>
            )
          )}
        </main>
      </div>

      {savedCitiesOpen && (
        <SavedCities
          cities={savedCities}
          weatherData={savedWeather}
          activeKey={activeKey}
          onSelect={handleSelectCity}
          onRemove={handleRemove}
          onTogglePin={handleTogglePin}
          tempUnit={tempUnit}
          onClose={() => {
            setSavedCitiesOpen(false);
            requestAnimationFrame(() => {
              if (document.activeElement === document.body) {
                const target = savedCitiesButtonRef.current ?? scrollerRef.current?.querySelector('.search-bar input');
                target?.focus({ preventScroll: true });
              }
            });
          }}
        />
      )}

      {sharePreview && (
        <SharePanel {...sharePreview} onClose={() => setSharePreview(null)} />
      )}

      {activeWeather && weatherDetail && (
        <WeatherDetailPanel
          id={weatherDetail}
          pages={detailPages}
          weather={activeWeather}
          moon={moon}
          now={now}
          tempUnit={tempUnit}
          onNavigate={setWeatherDetail}
          onClose={() => setWeatherDetail(null)}
        />
      )}

      {settingsOpen && (
        <SettingsPanel
          themePref={themePref}
          onThemeChange={setThemePref}
          tempUnit={tempUnit}
          onUnitChange={setTempUnit}
          providers={providers}
          weatherProvider={weatherProvider}
          onProviderChange={handleProviderChange}
          providerSwitching={providerSwitching}
          canInstall={pwa.canInstall}
          isInstalled={pwa.isInstalled}
          isIOS={pwa.isIOS}
          onInstall={pwa.promptInstall}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <UpdateToast />
    </div>
  );
}
