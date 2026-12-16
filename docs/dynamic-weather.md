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
severity. Keep severity labels visible in alerts and details. Dashboard tiles
keep two text rows (value and metric) plus a chevron; their accessible names
include the severity category and the detail page explains it. Pair status
color with a light tint. Check contrast
for small metadata and badges in both themes.

In Current weather, use two columns: the dominant temperature and right-aligned
supporting readings. Pair a 32px weather icon with an 18px plain condition label
above compact High, Low, and Feels like comparisons, separated by 20px. High and Low use warm up
and cool down arrows with accessible names; keep the Feels like label visible.
Humidity and Wind have their own dashboard tiles, with wind direction available
in Wind Details. Size wide temperatures to their column. The condition icon is decorative beside the visible label. Use the static icon for reduced motion
and keep hourly and daily forecast icons static. The main temperature eases
from the last displayed reading over 650 ms when data changes. First load and
unit conversions are immediate; reduced motion disables the transition.

On phones up to 36rem, Current weather spans the viewport with no border or top
corners. Its background extends beneath the toolbar; content keeps its side
insets and the bottom corners remain soft. The last forecast panel also spans
the phone width and ends with flat bottom corners, including safe-area padding.
Larger viewports retain both card treatments.

Use a soft, uniform corner radius and a faint weather-tinted border on the Current
weather card. Blend the border evenly with the card surface. Use a broad static weather-colored wash near the upper left and a faint cool
counter-tint toward the right, fading to the base below the reading. Both tints
and the outer halo use lighter strengths in Light mode. Browsers
with squircle corners use the softer curve and others use the rounded fallback.
Daylight, Hourly, the daily forecast, and metric tiles share the soft-card corner
token and squircle treatment in their resting and interactive states.

The corner glow in `body::before` is static and theme-specific. See
[particles](particles.md) for precipitation, stars, and reduced motion.
