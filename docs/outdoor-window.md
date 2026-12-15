# Best time to go out

## Product behavior

Place a compact card after Current weather. Walk is the default. Let users
switch between Walk, Run, and Commute using icons with accessible names and
hover labels. Compare complete windows in the next 12 hours. Walk uses two
hours, while Run and Commute use one hour. Show the
recommended window in the city's local time with one sentence that describes
the forecast behind it. Show current AQI separately when available.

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
  scores are equal. Display the peak hourly chance as such when nonzero.
  [NWS explanation of precipitation probability](https://www.weather.gov/lmk/pops)
- Reject hours with a severe or extreme provider alert, thunderstorm
  conditions, high gusts, very high UV, heavy precipitation, or outlying
  temperatures. The numeric cutoffs are Nimbus screening rules for comparisons.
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
