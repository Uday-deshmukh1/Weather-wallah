import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

async function setup() {
  const timers = new Map();
  let nextTimer = 0;
  const container = {
    children: [],
    set innerHTML(value) { this.children = []; },
    appendChild(node) { this.children.push(node); }
  };
  const context = vm.createContext({
    document: {
      getElementById: id => id === 'weather-alerts' ? container : null,
      querySelector: () => null,
      createElement: () => ({ setAttribute() {}, addEventListener() {}, innerHTML: '' })
    },
    setTimeout(callback) { const id = ++nextTimer; timers.set(id, callback); return id; },
    clearTimeout(id) { timers.delete(id); }
  });
  const source = await readFile(new URL('../assets/js/modules/weather-alerts.js', import.meta.url), 'utf8');
  const module = new vm.SourceTextModule(source, { context });
  await module.link(async name => {
    if (name !== './weather-data.mjs') throw new Error('Unexpected import');
    const code = await readFile(new URL('../assets/js/modules/weather-data.mjs', import.meta.url), 'utf8');
    return new vm.SourceTextModule(code, { context });
  });
  await module.evaluate();
  const alerts = new module.namespace.WeatherAlerts();
  const flush = () => {
    for (const [id, callback] of [...timers]) {
      timers.delete(id);
      callback();
    }
  };
  return { alerts, container, timers, flush };
}

const warning = title => ({ type: 'warning', icon: '!', title, message: title });

test('a new result cancels pending alert cards from the previous result', async () => {
  const { alerts, container, flush } = await setup();
  alerts.displayAlerts([warning('Old heat'), warning('Old wind')]);
  alerts.displayAlerts([warning('Current humidity')]);
  flush();
  assert.equal(container.children.length, 1);
  assert.match(container.children[0].innerHTML, /Current humidity/);
});

test('an alert-free result clears both visible and pending old cards', async () => {
  const { alerts, container, timers, flush } = await setup();
  alerts.displayAlerts([warning('Visible old alert')]);
  flush();
  assert.equal(container.children.length, 1);
  alerts.displayAlerts([warning('Pending old alert')]);
  alerts.displayAlerts([]);
  flush();
  assert.equal(container.children.length, 0);
  assert.equal(timers.size, 0);
});

test('current alerts retain order and release completed timer handles', async () => {
  const { alerts, container, flush } = await setup();
  alerts.displayAlerts([warning('First'), warning('Second')]);
  flush();
  assert.equal(container.children.length, 2);
  assert.match(container.children[0].innerHTML, /First/);
  assert.match(container.children[1].innerHTML, /Second/);
  assert.equal(alerts.alertTimers.size, 0);
});

test('wind alert text converts provider metres per second to kilometres per hour', async () => {
  const {alerts}=await setup();
  let shown;
  alerts.displayAlerts=value=>{shown=value;};
  alerts.checkWeatherConditions({main:{temp:20,humidity:50},wind:{speed:16}},true);
  assert.equal(shown.length,1);
  assert.equal(shown[0].title,'Moderate Wind Alert');
  assert.match(shown[0].message,/57\.6 km\/h/);
});

test('unit display fix preserves the existing provider-unit warning thresholds', async () => {
  for(const [speed,title] of [[15,null],[20,'Moderate Wind Alert'],[21,'High Wind Warning']]){
    const {alerts}=await setup();
    let shown;
    alerts.displayAlerts=value=>{shown=value;};
    alerts.checkWeatherConditions({main:{temp:20,humidity:50},wind:{speed}},true);
    assert.equal(shown.find(alert=>alert.title.includes('Wind'))?.title??null,title);
  }
});

test('missing and non-finite wind measurements do not crash or produce wind alerts', async () => {
  for(const wind of [undefined,{speed:Infinity},{speed:NaN},{speed:-1}]){
    const {alerts}=await setup();
    let shown;
    alerts.displayAlerts=value=>{shown=value;};
    alerts.checkWeatherConditions({main:{temp:20,humidity:50},wind},true);
    assert.equal(shown.length,0);
  }
});
