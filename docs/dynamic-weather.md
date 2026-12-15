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
motion preference can change independently. Use `--ui-accent` for controls,
accent text, and chart data marks. Pair a solid accent fill with `--on-accent`.
Use `--accent` for decorative color, such as the temperature gradient or a
surface tint. On the empty dashboard, use brand indigo for the location action,
feature icons, and search focus. Forecasts supply the control accent once a city
loads.

Use the theme’s `--status-*` colors for alert banners, AQI levels, and wind
severity. Keep their text labels visible and pair the status color with a
light tint so the meaning stays legible across weather moods. Check contrast
for small metadata and badges in both themes.

In Current weather, group the temperature and condition in a reading column,
with the day or night artwork opposite. Group High, Low, and Feels like in one
temperature strip with fully rounded ends. Use a warm up arrow and a cool down arrow with visible
labels for High and Low. Humidity and Wind have their own dashboard tiles,
with wind direction available in Wind Details. Let long conditions
wrap and size wide temperatures to the reading column. Align the visible
edge of the Sora numerals with the condition text below. Use the static icon for
reduced motion and keep hourly and daily forecast icons static.

Use a soft, uniform corner radius and the shared neutral border on the Current
weather card. Add a faint weather-tinted halo with a lighter treatment in Light mode. Browsers
with squircle corners use the softer curve and others use the rounded fallback.

The corner glow in `body::before` is static and theme-specific. See
[particles](particles.md) for precipitation, stars, and reduced motion.
