# 🌦️ Weather Finder

A responsive WeatherAPI-powered weather dashboard with current conditions, 24-hour outlook, 7-day forecast, air quality, alerts, location search and an interactive map.

## Features

- Search cities with WeatherAPI location autocomplete
- Current weather, feels-like temperature and day/night status
- Hourly forecast for the next 24 hours
- Seven-day forecast with daily high/low and rain probability
- Weather highlights: humidity, wind, rain probability, pressure, visibility and UV index
- Air-quality index and pollutant readings when supplied by the API
- Weather alerts when available for a location
- Current-location lookup (browser geolocation permission required)
- Interactive OpenStreetMap with click-to-query weather
- Optional WeatherAPI map-tile overlays (requires Map Tile API access on the account)
- Favourite cities, recent searches, Celsius/Fahrenheit switch and light/dark theme
- Responsive layout and loading/error feedback

## Stack

- HTML5, CSS3 and vanilla JavaScript
- [WeatherAPI](https://www.weatherapi.com/docs/) (forecast, search, current weather, air quality and alerts)
- [Leaflet](https://leafletjs.com/) + OpenStreetMap
- Lucide icons

## Run locally

No build step is needed. Open `index.html` in a browser, or serve the directory with a static server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## API key safety

The current project uses a browser-side WeatherAPI key for a static deployment. A key embedded in frontend code is visible to visitors. Restrict the key in the WeatherAPI dashboard (allowed domains/referrers, quotas where available) and rotate it if it has been exposed outside the intended deployment. For stronger protection, proxy WeatherAPI requests through a serverless backend and keep the key in an environment variable. Do not commit private keys.

## Notes

- Air-quality details and alerts appear only when WeatherAPI returns them for the selected location/account.
- Weather map overlays require the corresponding WeatherAPI Map Tile entitlement. If unavailable, the standard interactive OpenStreetMap still works.
- Geolocation works only on secure contexts (HTTPS or localhost) and requires user permission.

## Author

**Kumar Nilesh** · [GitHub](https://github.com/k-nilesh04) · [LinkedIn](https://www.linkedin.com/in/k-nilesh04/)
