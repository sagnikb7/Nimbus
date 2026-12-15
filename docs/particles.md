# Weather particles

`WeatherParticles.jsx` memoizes decorative items from mood, period, and
intensity. `App.css` owns their keyframes. The particle layer is hidden from
assistive technologies, takes no pointer input, and respects reduced motion.

| Weather | Treatment |
| --- | --- |
| Clear at night | 18 twinkling stars |
| Clear by day or cloudy | Static backdrop only |
| Rainy | Falling streaks, 20 base particles |
| Snowy | Drifting flakes, 16 base particles |
| Stormy | Faster streaks, 26 base particles, and lightning |

Light, moderate, and heavy tiers adjust count, fall duration, and opacity.
Count scales by 0.55, 1, or 1.6 from the base. The wind tilt uses the compass
bearing as the direction wind comes from and limits the resulting streak angle
to 22 degrees. The tier calculation lives in `client/utils/atmosphere.js`.

Keep this layer CSS-driven and bounded. Use transforms and opacity for
movement, and keep the page backdrop static. Check dark and light themes,
clear night, rain, snow, storm, and reduced motion when changing the renderer.
