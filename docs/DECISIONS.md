# Nimbus decisions

## 2026-12-16 — Desktop detail overview and content columns

A shared two-column row grid left holes beneath short cards, especially on Moon
and dry precipitation pages. Use a compact overview beside a continuous content
stack instead, keeping the overview sticky when height permits. Mobile keeps
its reading-first order. Treat Moon phase names as headings rather than large
numeric readings. See [frontend rules](frontend-design.md).

## 2026-12-16 — Foreground cache-aware refresh

Reuse the provider-stamped 15-minute cache and refresh only the active city in a
visible, focused, online tab. Share request/cooldown tracking between automatic
and manual refresh, back off failures, and honor Retry-After. Hide the manual
control on phones and retain an icon-only control on larger screens. This keeps
weather current during use without polling hidden tabs or refetching on every
focus event. See [refresh policy](weatherapi.md#freshness-and-refresh).

## 2026-12-16 — Metric title inside the reading card

Pair the icon and metric title in the reading card’s first row and place the
reading below, so the page identity belongs to its primary content. Keep
previous/next and close in the fixed toolbar. The dialog retains its accessible
name through the in-card heading. Settings and Share keep toolbar titles.
See the [frontend design rules](frontend-design.md).

## 2026-12-16 — Continuous mobile overview and shared detail hierarchy

Make the phone overview feel like the opening section of the app: extend its
background beneath the header and remove the hero’s top corners and border.
End the final forecast flush with the page. Keep framed cards on larger screens.
Use the same type roles and soft-card family in details, with room for reading
and explanation rather than scaling every label upward. Keep the current
[frontend design rules](frontend-design.md) as the source for these decisions.

## 2026-12-16 — Shared type scale

Use eight shared UI sizes from 11px metadata to 30px city titles. Keep fluid
sizing for prominent display readings and use fixed geometry for exported
posters and SVG artwork. Keep Sora for readings and headings and Manrope for
labels and explanations. See [Typography](dev-workflow.md#typography).

## 2026-12-15 — Typography

Use Sora for display text and prominent weather readings, with Manrope for
body copy and controls. The pairing keeps large numbers expressive while
small forecast labels remain readable. Both load through Google Fonts with
system sans-serif fallbacks; `--font-display` and `--font` in `client/App.css`
are the source of truth. The previous pairing was Space Grotesk and Hanken
Grotesk.

## 2026-12-15 — Shared detail reading and scroll behavior

Each metric opens a native dialog with a shared reading card and a title row
outside its scroll area. The primary reading comes first, its meaning or next
event follows, and forecasts and reference scales sit below. Settings and the
Share preview use the same panel. Search suggestions and More actions stay
anchored to their controls. See the [panel rules](dev-workflow.md#menus-drawers-and-panels).

## 2026-12-15 — Open shared forecasts by coordinates

Use coordinates instead of place names so a link resolves to the intended
location. Round them to two decimal places and open the linked city ahead of
saved cities at launch. Keep the image as a snapshot and use the link to open
the forecast. See [Share weather](pwa.md#share-weather).

## 2026-12-15 — Calculate Moon phases across providers

The browser uses Astronomy Engine for the current phase, illumination, and
future quarter events. Both providers share the same lunar data and the
selected city's time zone determines the date labels. Existing API fields
remain available for compatibility. See [Moon phases and calendar](weatherapi.md#moon-phases-and-calendar).

## 2026-12-15 — Shared API behavior with fixture tests

Express and Netlify call the same weather response handler for input
validation, provider selection, response stamping, and errors. Mocking
provider responses at the fetch boundary lets the default suite exercise real
adapter mappings and HTTP responses without network access to vendors. Live
provider checks remain opt-in. A deadline limits each upstream fetch,
including body parsing.

## 2026-12-15 — Dashboards own their scroll area

The dashboard uses the full dynamic viewport height and scrolls through the
final forecast row. Pin the header until the current weather card reaches its
bottom edge, then let it slide away with scrolling. This keeps search available
through the first card while avoiding a long delayed exit. See the
[responsive rules](dev-workflow.md#responsive-layout).

On stacked layouts, give the Current weather and daylight cards a viewport-based
minimum height so metric tiles enter only as the dashboard scrolls. A minimum
lets readings wrap and alerts add height on short screens.

On desktop, pair the Current weather card with the metric tiles and place
daylight in a shallow strip below Current weather. The metric grid uses two
columns to fill the side area without enlarging the daylight card.

## 2026-07 — Provider-independent UI

Adapters translate vendor types into one schema. Provider capabilities drive
Settings and optional data is rendered when present. The server returns weather data and retains provider credentials. Autocomplete calls
Open-Meteo directly because it offers richer place disambiguation and returns
the coordinates needed to select a specific match. See the
[adapter contract](../server/adapters/README.md).

## 2026-07 — Simple weather visuals

Use a single corner glow with separate weather accents, daytime lighting, and
particle intensity. Experiments with animated ambient color, a solar sky,
orbs, and fog were retired. Active metric rows use a background tint and accent
text. Preserve contrast through the separate control and text tokens. See
[dynamic weather](dynamic-weather.md).

## 2026-06 — Saved-city identity and controls

Key cities by normalized name, region, and country to distinguish same-named
places. Keep the original provider query for reloads. Auto-add successful
searches and keep up to five cities, evicting the oldest unpinned entry first.
Keep the saved label in the drawer and dashboard when a provider returns a
different place name for the same lookup. Update the response key separately.
Remember the last active saved city by its lookup query, which survives a
provider change. Shared links open their own city without replacing that choice.
Open the saved-city drawer beside the city name. Tap or click a city to switch
to it. Press and hold on touch, or use the row's options button with any input,
to pin or remove a city. If no weather is loaded, keep Saved cities available
from the dashboard whenever the list has entries.
