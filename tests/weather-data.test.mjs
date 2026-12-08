import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coordinatesValid, windKmh, cityDate, validForecastRows, aggregateDailyForecast, escapeHTML } from '../assets/js/modules/weather-data.mjs';
const row=(time,temp=20,icon='01d')=>({dt:Date.parse(time)/1000,main:{temp,humidity:50},weather:[{icon,description:'Clear sky'}]});
test('equator and prime meridian coordinates remain valid',()=>{assert.equal(coordinatesValid(0,0),true);assert.equal(coordinatesValid(0,77),true);});
test('invalid coordinates are rejected',()=>{for(const [a,b] of [[null,null],[91,0],[0,181],[NaN,1]])assert.equal(coordinatesValid(a,b),false);});
test('metric wind converts from m/s to km/h',()=>{assert.equal(windKmh(10),36);assert.equal(windKmh(0),0);assert.equal(windKmh(-1),null);});
test('forecast groups at the selected city midnight',()=>{
 const rows=[row('2026-12-08T18:00:00Z',10),row('2026-12-08T21:00:00Z',30)];
 const days=aggregateDailyForecast(rows,19800,Date.parse('2026-12-08T20:00:00Z'));
 assert.deepEqual(days.map(d=>d.date),['2026-12-08','2026-12-09']);assert.equal(days[1].label,'Today');
});
test('negative timezone offsets group the previous day',()=>{assert.equal(aggregateDailyForecast([row('2026-12-08T01:00:00Z')],-18000)[0].date,'2026-12-07');});
test('daily summaries sort data and preserve min/max temperatures',()=>{const days=aggregateDailyForecast([row('2026-12-09T12:00:00Z'),row('2026-12-08T15:00:00Z',30),row('2026-12-08T12:00:00Z',10)]);assert.equal(days[0].avgTemp,20);assert.equal(days[0].minTemp,10);assert.equal(days[0].maxTemp,30);});
test('malformed and empty provider rows do not break aggregation',()=>{assert.deepEqual(aggregateDailyForecast([{},null,{dt:1}]),[]);assert.deepEqual(validForecastRows(null),[]);});
test('forecast icon paths cannot inject markup',()=>{assert.equal(validForecastRows([row('2026-12-08','20','bad.png')]).length,0);});
test('provider text is escaped before HTML interpolation',()=>{assert.equal(escapeHTML('<img src=x onerror="run()">'),'&lt;img src=x onerror=&quot;run()&quot;&gt;');});
test('city clock conversion is independent of host timezone',()=>{assert.equal(cityDate(0,19800).toISOString(),'1970-01-01T05:30:00.000Z');});
