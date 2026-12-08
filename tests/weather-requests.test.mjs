import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
async function setup(fetcher) {
  const elements=new Map();
  const context=vm.createContext({console,AbortController,setTimeout,clearTimeout,fetch:fetcher,document:{getElementById:id=>{if(!elements.has(id))elements.set(id,{textContent:'',style:{},classList:{add(){},remove(){}}});return elements.get(id);},querySelector:()=>null}});
  const source=await readFile(new URL('../assets/js/modules/weather-core.js',import.meta.url),'utf8');
  const module=new vm.SourceTextModule(source,{context});
  await module.link(async name=>{
    let code;
    if(name.endsWith('weather-data.mjs'))code=await readFile(new URL('../assets/js/modules/weather-data.mjs',import.meta.url),'utf8');
    else if(name.includes('Capitals'))code='export default []';
    else if(name.includes('translation'))code='export const translations={"en-US":{formattingLocale:"en-US"}};export function getUserLanguage(){return "en-US";}';
    else if(name.includes('config'))code='export default {API_KEY:"fixture-key"}';
    else if(name.includes('toast'))code='export function toastFunction(){}';
    else code='export function updateMapView(){}';
    return new vm.SourceTextModule(code,{context});
  });
  await module.evaluate();return {weather:module.namespace.weather,elements};
}
const data=name=>({name,main:{temp:20},weather:[{icon:'01d'}],coord:{lat:0,lon:0}});
test('older city response cannot replace a newer search',async()=>{
 const pending=[];const {weather}=await setup(url=>new Promise(resolve=>pending.push({url,resolve})));
 const displayed=[];weather.displayWeather=value=>displayed.push(value.name);weather.fetchForecast=()=>{};
 const first=weather.fetchWeather('Old City');const second=weather.fetchWeather('New & City');
 assert.match(pending[1].url,/New%20%26%20City/);
 pending[1].resolve({ok:true,json:async()=>data('New City')});await second;
 pending[0].resolve({ok:true,json:async()=>data('Old City')});await first;
 assert.deepEqual(displayed,['New City']);
});
test('zero coordinates use the coordinate endpoint',async()=>{
 let requested;const {weather}=await setup(async url=>{requested=url;return {ok:true,json:async()=>data('Equator')};});
 weather.displayWeather=()=>{};weather.fetchForecast=()=>{};
 await weather.fetchWeather(null,0,0);assert.match(requested,/lat=0&lon=0/);
});
test('forecast HTTP failures put both panels in an unavailable state',async()=>{
 const {weather,elements}=await setup(async()=>({ok:false,status:429}));
 await weather.fetchForecast(0,0);assert.equal(elements.get('forecast-ticker').textContent,'Forecast unavailable');assert.equal(elements.get('forecast-week').textContent,'Forecast unavailable');
});
test('current weather distinguishes provider authorization and missing city errors',async()=>{
 for(const [status,message] of [[401,'API_KEY_INVALID'],[404,'CITY_NOT_FOUND'],[429,'RATE_LIMIT_EXCEEDED']]){
  const {weather}=await setup(async()=>({ok:false,status}));let actual;
  weather.handleWeatherError=error=>{actual=error.message;};
  await weather.fetchWeather('Test');assert.equal(actual,message);
 }
});
