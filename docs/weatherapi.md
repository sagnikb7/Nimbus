# Nimbus data sources

Nimbus selects a provider in Settings and sends it with weather requests. The
server normalizes the response using the [adapter contract](../server/adapters/README.md).
New client installs default to Dark appearance and WeatherAPI. Saved choices
take precedence; if WeatherAPI is unavailable, the client falls back to
Open-Meteo.

Providers can return different place names for the same coordinates. The
dashboard uses the saved city’s label when it displays that city. The provider
response still supplies the weather, location key, and source attribution.

| Capability | Open-Meteo | WeatherAPI.com |
| --- | --- | --- |
| Nimbus forecast length | Seven days | Three days |
| Current and hourly data | Forecast endpoint | `forecast.json` |
| Air quality | Separate request, optional when unavailable | `aqi=yes` |
| Alerts | Empty list | `alerts=yes`, when supplied |
| Vendor Moon fields | Unavailable | Daily forecast astronomy includes rise, set, phase, illumination, and up status |
| Credentials | Keyless in this repo | Server-side `WEATHERAPI_KEY` |

Open-Meteo uses BigDataCloud for best-effort reverse geocoding of coordinates.
The WeatherAPI adapter sends the city name or coordinates as its `q` value.
Check vendor plans and attribution terms before adding a new data dependency.

## Hourly dashboard summary

Summarize the next three hours using the highest available hourly rain or
snow chance. Open-Meteo attaches the probability to the end of the hour and
WeatherAPI attaches it to the start. When there is no positive probability
reading, show the available temperature range in the selected unit. The
summary describes a forecast window without predicting a rain start time.
The precipitation detail treats probabilities below 20% with no forecast amount
as a low chance of measurable rain and states the peak chance, rather than
claiming there is no chance of precipitation.

## Dew point

Both adapters normalize current and hourly dew point into Celsius and
Fahrenheit. The detail page shows the current reading with air temperature
and relative humidity, highlights the matching comfort band, and plots up to
12 upcoming readings. Older cached responses may lack hourly dew point.
See the [National Weather Service explanation](https://www.weather.gov/arx/why_dewpoint_vs_humidity).

## Other atmospheric details

UV index, cloud cover, pressure, visibility, and relative humidity use current
and hourly fields from the selected provider. UV shows the day's forecast
maximum when supplied. Pressure compares the first and last readings in the
hourly outlook. Charts preserve gaps in missing readings and expose exact
values below the plot. Hourly sections render when the relevant data is present.
Visibility detail uses Met Office distance categories, with the NWS dense-fog
thresholds called out below 0.4 km. It displays readings below 0.1 km in
metres to avoid rounding a small positive distance to “0 km.” The guide is
about sight distance, not a declaration that a road is safe to drive.
See the [Met Office visibility categories](https://datahub.metoffice.gov.uk/definition-of-codes)
and [NWS fog driving advice](https://www.weather.gov/safety/fog-driving).
For sun protection, see [WHO UV index guidance](https://www.who.int/News-Room/Questions-and-Answers/Item/Radiation-the-Ultraviolet-%28Uv%29-Index).

## Dashboard attention cues

The metric tiles add a text label and tint when a reading warrants attention.
AQI follows its existing US AQI or EPA bands. UV uses the high and very-high
bands. Wind flags current speeds or gusts from 62 km/h and escalates at 89 km/h.
Visibility flags below 1 km and escalates at 0.4 km or less. The Precip tile
flags the existing heavy-rain bands using hourly forecasts within three hours.
The remaining metrics keep their regular appearance. These cues summarize app
readings. Provider-issued weather alerts are shown separately.

Wind and visibility references are the [National Weather Service Beaufort scale](https://www.weather.gov/mfl/beaufort)
and [dense fog guidance](https://www.weather.gov/safety/fog-ww).

## Moon phases and calendar

The Moon tile and detail page work with either weather provider.
`client/utils/moon.js` uses [Astronomy Engine](https://github.com/cosinekitty/astronomy)
in the browser, so the calendar needs no additional API request or credentials.
The selected city's time zone determines calendar dates and phase event times.
Calendar cells show illumination at local noon, or at the event time for a
new moon, first quarter, full moon, or last quarter. The Moon tile and hero
show the current phase, with a schematic waxing or waning illustration.
The Coming up card orders distinct major phases by event time and counts down
by the selected city's calendar day, so an event just after local midnight
reads “Tomorrow” even when less than 24 hours away.

Provider-supplied Moon fields remain in the API for compatibility.

### Moonrise and moonset

[WeatherAPI's daily `astro` object](https://www.weatherapi.com/docs/) includes
`moonrise`, `moonset`, `moon_phase`, `moon_illumination`, and `is_moon_up` in
addition to sunrise and sunset. The Nimbus adapter currently passes through
sunrise and sunset plus the first day's phase and illumination; it does not
expose vendor moonrise, moonset, or up status in the neutral schema.
Open-Meteo supplies sunrise and sunset but no Moon fields in the forecast
response. Neither provider requires a new request for the Moon detail page.

To keep both providers consistent, Moon detail uses Astronomy Engine's
`SearchRiseSet` from the city's coordinates and the current instant. It shows
the next rise and set in the city's time zone, highlights whichever happens
first, and derives whether the Moon is above the astronomical horizon now.
The search is capped at seven days; at high latitudes an event may be absent,
so the UI states that explicitly. This is a geometric horizon calculation,
not a visibility forecast: cloud, terrain, and buildings can obscure the Moon.
The rise/set card draws a schematic arc from the preceding event to the next
one and places a “Now” marker using elapsed time between those events. The arc
does not represent the Moon's measured altitude; exact local event times remain
in text below it.
The sunrise dashboard strip remains based on the providers' sunrise and sunset.

## Search and icons

`SearchBar.jsx` calls the Open-Meteo geocoder from the browser, debounces
requests, caches matches in memory, and shows the Open-Meteo and CC BY 4.0
attribution in its suggestions. Selecting a match sends its coordinates
through the Nimbus weather API.

Bundled [Meteocons](https://github.com/basmilius/weather-icons) live in
`public/wx/`. `client/utils/weatherIcon.js` maps neutral condition IDs and
day/night signals to SVGs. Only the current-condition image uses the animated
assets. Forecasts, detail outlooks, and daylight use stills in
`public/wx/static/`. Run `node scripts/generate-static-weather-icons.js`
after changing the source icons. The [share portrait](pwa.md#share-weather)
draws the bundled static icon into the PNG.

## Freshness and refresh

The client reuses the provider-stamped 15-minute cache. Automatic refresh checks
only the active city while its tab is visible, focused, and online. A timer waits
until that cache expires, with up to 30 seconds of jitter; focus, visibility,
and reconnection events recheck freshness without forcing a request. Hidden,
unfocused, offline, loading, provider-switching, and image-sharing states pause
scheduling. Returning to fresh data does not call the API.

City/provider changes get a 60-second grace period for the existing startup and
stale-cache revalidation paths. Automatic and manual refresh share cooldown/failure tracking and an in-flight
request; a 15-second timeout prevents a hung update. A response cannot replace
a different city or provider selected while it was loading. Failures retain the
previous reading and retry after 1, 2, 4, 8, then 15 minutes, respecting a longer
`Retry-After` response. Background failures do not repeatedly show error banners.

Phones up to 36rem hide the manual refresh control and retain the browser’s
native pull-to-refresh behavior where available. Larger viewports show a 44px
icon-only refresh control immediately before Saved cities in the city-heading
row. Manual refresh
can bypass cache freshness; repeated clicks cannot create concurrent updates.
Reloading restores the last active saved city. If it is no longer saved, Nimbus
opens the first saved city. Shared city links still take precedence.

Policy and scheduling live in `client/utils/refreshPolicy.js` and
`client/hooks/useAutoRefresh.js`; `client/App.jsx` owns requests and state updates.
