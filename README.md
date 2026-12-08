# Weather Wallah

A browser-based weather dashboard that combines current conditions, forecast summaries, air quality and a satellite map in one interface.

## The problem

Planning a commute or an outdoor activity often means checking several sources for temperature, weather changes and local conditions. Weather Wallah brings those views together and adds simple weather-based suggestions.

## Features

- City search and browser geolocation.
- Current weather, humidity, wind, pressure and sunrise/sunset information.
- Forecast ticker and daily summaries derived from API forecast entries.
- WAQI air-quality lookup with a fallback request and unavailable state.
- Leaflet map with satellite imagery.
- Voice-search and weather-alert modules.
- Clothing, food and activity suggestions based on weather conditions.
- Responsive dark interface and translation resources.

**Forecast detail:** the implementation requests OpenWeatherMap's `/data/2.5/forecast` endpoint. The daily panel groups the records it receives; despite the internal “7-day” naming, it does not establish seven days of forecast coverage.

## Tech stack

| Technology | Responsibility |
| --- | --- |
| HTML, CSS and JavaScript modules | Interface and application logic |
| Bootstrap | Styling utilities |
| Gulp and BrowserSync | Local development and reload |
| OpenWeatherMap | Weather and forecast requests |
| WAQI | Air-quality requests |
| Leaflet and ArcGIS tiles | Map presentation |

## Run locally

```sh
git clone https://github.com/Uday-deshmukh1/Weather-wallah.git
cd Weather-wallah
npm ci
```

Create the git-ignored file `assets/js/env-config.js` with your provider keys:

```js
window.ENV = {
  WEATHER_API_KEY: "YOUR_OPENWEATHERMAP_KEY",
  AIR_QUALITY_API_KEY: "YOUR_WAQI_KEY"
};
```

Then start the development server:

```sh
npm start
```

Open the URL printed by BrowserSync, normally `http://localhost:3000`. `npm run dev` runs the same server.

The page loads `env-config.js` before its JavaScript modules. Creating a `.env` file alone does not configure this frontend: the current Gulp file does not load it.

## Configuration and data boundaries

API credentials supplied to browser JavaScript are visible to visitors even when their source file is git-ignored. Use appropriate provider restrictions and a backend proxy for credentials that must remain secret. Weather, map and AQI requests contact third-party services; this is not an entirely offline application.

Geolocation and microphone features depend on browser permissions and support. Forecast availability depends on provider responses and the configured account.

## Repository guide

| Path | Responsibility |
| --- | --- |
| [index.html](index.html) | Dashboard markup and script loading |
| [assets/css/](assets/css/) | Shared and theme styles |
| [assets/js/app.js](assets/js/app.js) | Application initialization |
| [assets/js/config/app-config.js](assets/js/config/app-config.js) | Read browser configuration |
| [assets/js/modules/](assets/js/modules/) | Weather, maps, alerts, voice and UI modules |
| [lang/translation.js](lang/translation.js) | Translation resources |
| [gulpfile.js](gulpfile.js) | Static server and reload watchers |
| [.env.example](.env.example) | Reference key names |

## Engineering focus

The weather module distinguishes invalid credentials, unknown cities, rate limits and network failures. AQI lookup has a second request path, while forecast records are aggregated into daily cards. These are useful examples of asynchronous API integration and partial-data handling.

## Next improvements

- Align forecast labels with actual provider coverage.
- Add tests for API failures and forecast aggregation.
- Introduce deployment-aware configuration and improve accessibility.
- Review third-party resource loading and credential restrictions before publishing.

## License

See [LICENSE](LICENSE) for the repository's usage terms.
