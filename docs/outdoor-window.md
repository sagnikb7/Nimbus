# Best time to go out

## Product behavior

Use a compact section inside Current weather, between the humidity and wind
row and the update timestamp. Separate it with a subtle horizontal divider.
Wrap the controls below the heading when space is tight. Walk is the default.
Use icon controls with accessible names and hover labels. Compare complete
windows in the next 12 hours. Walk uses two hours, while Run and Commute use
one hour. Make the city-local time range the largest text in the section and
keep the selected activity next to it. Pair conditions with simple icons and
let the cues wrap on narrow screens. Show UV from 3 upwards and flag windows
that extend into the dark. Put the recommendation and current AQI on the first
line and weather cues on the second. Allow wrapping at narrow widths and
larger text sizes. Use one font family and a shared size for supporting text.
Keep the AQI category in text, with color to reinforce elevated readings.

## Data and ranking

- Use the existing hourly forecast and the selected city's time zone. WeatherAPI
  supplies the readings in its hourly forecast objects. Open-Meteo timestamps
  rain chance, precipitation, UV, gusts, and precipitation conditions at the
  end of the measured hour. Align those fields to the preceding window and
  use the instantaneous temperature and wind at the start.
  [WeatherAPI forecast fields](https://www.weatherapi.com/docs/forecast-api/) ·
  [Open-Meteo forecast fields](https://open-meteo.com/en/docs)
- Compare peak hourly precipitation chance, accumulated precipitation, peak
  wind and UV, temperature, and daylight. Runners give more weight to heat and
  UV. Commutes give more weight to rain and earlier departures. Rank by the
  worst relevant conditions in the window and prefer earlier windows when
  scores are equal. Use apparent temperature when provided and fall back to
  air temperature for older forecasts. Open-Meteo reports precipitation
  probability. WeatherAPI reports separate rain and snow chances. Label the
  highest reading with its type and hourly period. Chance affects ranking,
  while the amount of precipitation determines the heavy-precipitation cutoff.
  [NWS explanation of precipitation probability](https://www.weather.gov/lmk/pops)
- Reject overlapping severe or extreme provider alerts, freezing rain, and
  forecast thunderstorms. Leave a full hour after a forecast thunderstorm
  because only hourly data is available. Also screen out gusts or sustained
  wind at 62 km/h, UV at 8, precipitation at 7.6 mm in an hour, and apparent
  temperatures of −10°C or colder, 32°C or hotter for runs, and 35°C or hotter
  for walks and commutes. These cutoffs are Nimbus forecast filters. Official
  alerts and observed conditions take priority.
  [NWS lightning guidance](https://www.weather.gov/safety/lightning-safety) ·
  [WHO UV index guidance](https://www.who.int/News-Room/Questions-and-Answers/Item/Radiation-the-Ultraviolet-%28Uv%29-Index)
- Require valid rain, wind, and temperature inputs across the whole window.
  Keep gaps and ambiguous repeated clock hours out of the ranking. Suppress
  positive claims about optional data when readings are missing. Explain when
  a window cannot be recommended, distinguishing missing data from poor
  conditions.
- Current AQI belongs to the current reading. It is displayed beside the
  recommendation without ranking future windows. The forecast comparison is
  about weather at the city, with no route-specific travel or air-quality
  forecast. [AirNow AQI categories](https://document.airnow.gov/air-quality-index-aqi-basics.pdf)

## Verification

Use mock hours for a clear two-hour walk, different activity preferences,
rain and lightning, a severe warning, ambiguous or missing hours, and a
window across midnight. In the browser, switch activities and confirm that
the heading, time, and explanation update without moving the dashboard.
