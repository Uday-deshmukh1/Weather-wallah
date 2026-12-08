// Pure provider-data helpers, shared by the browser and Node regression tests.
export function coordinatesValid(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
}
export function windKmh(metresPerSecond) {
  return Number.isFinite(metresPerSecond) && metresPerSecond >= 0 ? Math.round(metresPerSecond * 36) / 10 : null;
}
export function cityDate(timestamp, offset = 0) {
  return new Date((timestamp + offset) * 1000);
}
export function validForecastRows(list) {
  return (Array.isArray(list) ? list : []).filter(row =>
    Number.isFinite(row?.dt) && Number.isFinite(row?.main?.temp) &&
    Number.isFinite(row?.main?.humidity) && typeof row?.weather?.[0]?.description === 'string' &&
    /^[0-9]{2}[dn]$/.test(row?.weather?.[0]?.icon)
  ).sort((a,b) => a.dt-b.dt);
}
export function aggregateDailyForecast(list, offset = 0, now = Date.now()) {
  const days = new Map();
  for (const row of validForecastRows(list)) {
    const key = cityDate(row.dt, offset).toISOString().slice(0,10);
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(row);
  }
  const today = cityDate(now / 1000, offset).toISOString().slice(0,10);
  const names = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  return [...days.entries()].map(([date, rows]) => {
    const mode = new Map();
    for (const row of rows) {
      const icon=row.weather[0].icon;
      mode.set(icon,(mode.get(icon)||0)+1);
    }
    const icon=[...mode].sort((a,b)=>b[1]-a[1])[0][0];
    const temps=rows.map(row=>row.main.temp);
    return {
      date, label:date===today?'Today':names[new Date(date+'T12:00:00Z').getUTCDay()],
      icon, description:rows.find(row=>row.weather[0].icon===icon).weather[0].description,
      avgTemp:Math.round(temps.reduce((a,b)=>a+b,0)/temps.length),
      minTemp:Math.round(Math.min(...temps)),maxTemp:Math.round(Math.max(...temps)),
      humidity:Math.round(rows.reduce((sum,row)=>sum+row.main.humidity,0)/rows.length)
    };
  });
}
export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
