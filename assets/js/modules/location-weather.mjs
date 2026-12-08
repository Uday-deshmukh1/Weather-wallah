/** Start weather lookup even when geolocation is unavailable or denied. */
export function startLocationWeather({ geolocation, weather, notify, messages = {} }) {
  let settled = false;
  const fallback = (message) => {
    if (settled) return;
    settled = true;
    try { notify(message, 'warning', 5000); }
    finally { weather.fetchWeather('London'); }
  };
  if (!geolocation || typeof geolocation.getCurrentPosition !== 'function') {
    fallback(messages.notSupported || 'Location is unavailable. Showing London.');
    return;
  }
  try {
    geolocation.getCurrentPosition(
      position => {
        if (settled) return;
        const lat = position?.coords?.latitude;
        const lon = position?.coords?.longitude;
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180) {
          fallback(messages.locationError || 'Unable to determine location. Showing London.');
          return;
        }
        settled = true;
        weather.fetchWeather(null, lat, lon);
      },
      error => fallback(error?.code === 1
        ? messages.permissionDenied || 'Location permission denied. Showing London.'
        : messages.locationError || 'Unable to determine location. Showing London.'),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  } catch {
    fallback(messages.locationError || 'Unable to determine location. Showing London.');
  }
}
