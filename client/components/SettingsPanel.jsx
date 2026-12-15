import { ArrowUpRight, Check, Monitor, Moon, Sun } from 'lucide-react';
import DetailDialog from './DetailDialog';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

const UNIT_OPTIONS = [
  { value: 'c', label: '°C' },
  { value: 'f', label: '°F' },
];

function Segmented({ label, ariaLabel, value, options, onChange }) {
  return (
    <div className="settings-row">
      <span className="settings-row-label">{label}</span>
      <div className="segmented" role="group" aria-label={ariaLabel}>
        {options.map((o) => {
          const active = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              className={`segmented-option${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => onChange(o.value)}
            >
              {o.Icon && <o.Icon aria-hidden="true" />}
              <span>{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Friendly capability list for a provider descriptor (from /api/providers).
function providerFeatures(p) {
  const f = p.forecastDays ? [`${p.forecastDays}-day forecast`] : [];
  if (p.supportsAlerts) f.push('Severe weather alerts');
  if (p.supportsAirQuality) f.push('Air quality (US AQI)');
  if (p.supportsCloudCover) f.push('Cloud cover');
  return f;
}

export default function SettingsPanel({
  themePref, onThemeChange,
  tempUnit, onUnitChange,
  providers = [], weatherProvider, onProviderChange, providerSwitching,
  canInstall, isInstalled, isIOS, onInstall,
  onClose,
}) {
  const available = providers.filter((p) => p.available);

  return (
    <DetailDialog title="Settings" closeLabel="Close settings" contentLabel="Weather preferences" onClose={onClose}>
      <div className="settings-content">
        <section className="settings-section">
          <h3 className="settings-label">Display</h3>
          <div className="settings-card">
            <Segmented
              label="Theme"
              ariaLabel="Theme"
              value={themePref}
              options={THEME_OPTIONS}
              onChange={onThemeChange}
            />
            <Segmented
              label="Temperature"
              ariaLabel="Temperature unit"
              value={tempUnit}
              options={UNIT_OPTIONS}
              onChange={onUnitChange}
            />
          </div>
        </section>

        {available.length > 0 && (
          <section className="settings-section">
            <h3 className="settings-label">Data provider</h3>
            <div className="settings-card">
              <div className="settings-sources" role="group" aria-label="Data provider">
                {available.map((provider) => {
                  const active = weatherProvider === provider.id;
                  return (
                    <button
                      key={provider.id}
                      type="button"
                      className="settings-source"
                      aria-label={provider.label}
                      aria-pressed={active}
                      disabled={providerSwitching}
                      onClick={() => onProviderChange(provider.id)}
                    >
                      <span>
                        <strong>{provider.label}</strong>
                        <small>{providerFeatures(provider).join(' · ')}</small>
                      </span>
                      {active && <Check size={18} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              {providerSwitching && <p className="settings-refreshing" role="status">Updating forecasts…</p>}
            </div>
          </section>
        )}

        <section className="settings-section">
          <h3 className="settings-label">Install</h3>
          <div className="settings-card">
            {isInstalled ? (
              <div className="settings-install settings-install-done">
                <span className="settings-install-check" aria-hidden="true">✓</span>
                <div>
                  <div className="settings-install-title">Nimbus is installed</div>
                  <p className="settings-install-hint">Opens from your home screen or app launcher.</p>
                </div>
              </div>
            ) : canInstall ? (
              <div className="settings-install">
                <div>
                  <div className="settings-install-title">Install Nimbus</div>
                  <p className="settings-install-hint">
                    Add it to your device for a full-screen, offline-ready app.
                  </p>
                </div>
                <button type="button" className="settings-install-btn" onClick={onInstall}>
                  Install
                </button>
              </div>
            ) : isIOS ? (
              <div className="settings-install settings-install-ios">
                <div className="settings-install-title">Add to Home Screen</div>
                <ol className="settings-install-steps">
                  <li>Tap the <strong>Share</strong> button in Safari.</li>
                  <li>Choose <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> — Nimbus launches full-screen.</li>
                </ol>
              </div>
            ) : (
              <div className="settings-install">
                <div>
                  <div className="settings-install-title">Install Nimbus</div>
                  <p className="settings-install-hint">
                    Use your browser's install option (address bar or menu) to add Nimbus
                    to your device.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="settings-section">
          <h3 className="settings-label">About</h3>
          <div className="settings-card settings-about">
            <div className="settings-about-head">
              <img className="settings-about-mark" src="/pwa-192x192.png" alt="Nimbus app icon" />
              <div>
                <div className="settings-about-name">
                  <span className="brand-word">Nimbus</span> <span className="settings-about-version">v{__APP_VERSION__}</span>
                </div>

              </div>
            </div>

            <p className="settings-about-credit">
              Weather by Open-Meteo &amp; WeatherAPI.com · Geocoding by Open-Meteo (CC-BY 4.0).
            </p>

            <div className="settings-about-footer">
              <a
                className="settings-about-link"
                href="https://github.com/sagnikb7/Nimbus"
                target="_blank"
                rel="noopener noreferrer"
              >
                View on GitHub
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </div>
    </DetailDialog>
  );
}
