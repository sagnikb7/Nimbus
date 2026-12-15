# Dynamic weather

Nimbus uses a fixed background glow and applies weather data to accents,
icons, and particles. This keeps app surfaces stable while conditions change.

| Signal | Source | Use |
| --- | --- | --- |
| `data-theme` | Settings preference or system color scheme | Surface and text colors |
| `data-mood` | Neutral condition ID via `weatherMood.js` | Clear, cloudy, rainy, snowy, and stormy accents |
| `data-period` | `current.is_day` via `atmosphere.js` | Day/night variants and clear-night stars |
| `data-intensity` | Precipitation amount, with rain chance fallback | Light, moderate, and heavy particle treatments |
| `--wind-tilt` | Wind bearing and speed | Apparent direction of falling streaks |

`App.jsx` owns these signals. The selected theme, current weather, and browser
motion preference can change independently. Design controls with
`--ui-accent`, and pair a solid accent fill with `--on-accent`. Use background
tint and accent text for selected reference-scale rows.

The corner glow in `body::before` is static and theme-specific. See
[particles](particles.md) for precipitation, stars, and reduced motion.
