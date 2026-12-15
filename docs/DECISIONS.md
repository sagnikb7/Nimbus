# Nimbus decisions

## 2026-12-15 — Shared detail reading and scroll behavior

Each metric opens a native dialog with a shared reading card and a title row
outside its scroll area. The primary reading comes first, its meaning or next
event follows, and forecasts and reference scales sit below. The dashboard
search header scrolls with the dashboard. Saved cities open beside the city name.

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
final forecast row. Weather details scroll independently. Wide layouts pair
related cards. The phone header uses one row
with a three-dot disclosure for Refresh, Share, and Settings. See the
[responsive rules](dev-workflow.md#responsive-layout).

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
Open the saved-city drawer beside the city name. Tap or click a city to switch
to it. Press and hold on touch, or use the row's options button with any input,
to pin or remove a city. If no weather is loaded, keep Saved cities available
from the dashboard whenever the list has entries.

## 2026-12-15 — Overlay patterns

Search suggestions and More actions use anchored disclosures. Saved cities
uses a bottom drawer with inline row actions. Settings and every weather
detail use the shared full-height dialog, including its title, close control,
and scroll area. Alerts expand inline and Share opens the device share sheet
where supported. See [overlay rules](dev-workflow.md#menus-drawers-and-panels).
