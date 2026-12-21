# SKYCAST — Spider-inspired Weather Dashboard

A responsive weather dashboard with a bold red, midnight-blue and electric-blue visual theme inspired by comic-book city-night aesthetics. It uses original web-line patterns and abstract symbols rather than copyrighted character artwork or logos.

## Features
- Live current weather and location search
- 24-hour hourly forecast
- Five-day forecast
- Temperature trend chart
- Sunrise, sunset and daylight duration
- Wind, humidity, UV index, cloud cover, pressure and rain probability
- Saved cities and recent search memory (localStorage)
- Dark and light appearance
- Responsive sidebar and mobile layout
- Loading, validation, network and not-found messages
- Weather condition notices based on forecast signals

## Run locally
1. Extract the ZIP.
2. Open the folder in VS Code.
3. Start it with the Live Server extension, or use any static web server.
4. Search for a city.

The app uses the free Open-Meteo Geocoding and Forecast APIs. No API key is required.

## Publish with GitHub Pages
1. Create a GitHub repository, for example `SKYCAST-Weather-Dashboard`.
2. Upload `index.html`, `css/`, `js/`, and this README to the repository root.
3. Open **Settings → Pages**.
4. Select **Deploy from a branch**, choose `main` and `/ (root)`, then save.

## Notes
- Weather values are live API data and depend on Open-Meteo availability.
- The project is a weather information tool, not an official emergency-alert service. Follow local authorities for severe-weather warnings.
- Air-quality readings and true map/radar layers are not included in this version.
