import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startLocationWeather } from '../assets/js/modules/location-weather.mjs';
function run(geolocation, messages={}) {
 const calls=[], notices=[];
 startLocationWeather({geolocation,weather:{fetchWeather:(...args)=>calls.push(args)},notify:message=>notices.push(message),messages});
 return {calls,notices};
}
test('denied geolocation falls back and preserves translated feedback',()=>{
 const result=run({getCurrentPosition:(_success,error)=>error({code:1})},{permissionDenied:'Permission denied'});
 assert.deepEqual(result.calls,[['London']]);assert.deepEqual(result.notices,['Permission denied']);
});
test('missing geolocation still loads weather',()=>{assert.deepEqual(run(undefined).calls,[['London']]);});
test('geolocation timeout falls back',()=>{assert.deepEqual(run({getCurrentPosition:(_success,error)=>error({code:3})}).calls,[['London']]);});
test('valid zero coordinates are passed through',()=>{
 const result=run({getCurrentPosition:success=>success({coords:{latitude:0,longitude:0}})});
 assert.deepEqual(result.calls,[[null,0,0]]);assert.deepEqual(result.notices,[]);
});
test('invalid coordinates fall back',()=>{assert.deepEqual(run({getCurrentPosition:success=>success({coords:{latitude:91,longitude:0}})}).calls,[['London']]);});
test('synchronous geolocation exceptions fall back',()=>{assert.deepEqual(run({getCurrentPosition:()=>{throw new Error('unavailable');}}).calls,[['London']]);});
test('duplicate callbacks do not replace the first result',()=>{
 const result=run({getCurrentPosition:(success,error)=>{error({code:1});success({coords:{latitude:10,longitude:20}});}});
 assert.deepEqual(result.calls,[['London']]);
});
