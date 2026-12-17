import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import {
  PRICES_PUBLISHED_TRIGGER,
  PRICE_LEVEL_CHANGED_TRIGGER,
  indexedTariff,
  refreshPrices,
} from '../src/devices/indexedTariff.js';
import { normalizeConfig } from '../src/config.js';
import { freshState, mockOmie, nextDayKey, omieDayKey, omieFile } from './helpers.js';

const config = normalizeConfig({ margin: 0, grid_access: 0, vat_percent: 0 });
// 2026-12-17 14:30 UTC = 15:30 in Madrid: slot 16 (index 15), after 13:00 CET.
const NOW = Date.parse('2026-12-17T14:30:00Z');
const TODAY = omieDayKey(NOW);
const TOMORROW = nextDayKey(TODAY);

test('every feature carries the fields Gladys stores NOT NULL', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    assert.ok(device.external_id);
    for (const f of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[key], undefined, `${f.external_id}.${key}`);
      }
    }
  }
  assert.equal(DEVICE_BLUEPRINTS.length, 1);
});

test('the fake Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

test('refreshPrices publishes the tariff, spot, minimum and maximum', async (t) => {
  freshState();
  mockOmie(t, { [TODAY]: omieFile(TODAY, { base: 100 }) });
  const gladys = createFakeGladys();
  const snapshot = await refreshPrices(gladys, config, { nowMs: NOW });
  // Period 16 -> 115 EUR/MWh -> 0.115 EUR/kWh with no extras.
  assert.equal(snapshot.price, 0.115);
  const values = gladys.fake.states.slice(-4).map((s) => s.state);
  assert.deepEqual(values, [0.115, 0.115, 0.1, 0.123]);
});

test('price_level_changed fires on a change only, never on the first read', async (t) => {
  freshState();
  const thresholds = normalizeConfig({
    margin: 0,
    grid_access: 0,
    vat_percent: 0,
    cheap_threshold: 0.11,
    expensive_threshold: 0.2,
  });
  mockOmie(t, { [TODAY]: omieFile(TODAY, { base: 100 }) });
  const gladys = createFakeGladys();
  await refreshPrices(gladys, thresholds, { nowMs: NOW }); // 0.115: normal
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await refreshPrices(gladys, thresholds, { nowMs: NOW });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'same level, no event');
  await refreshPrices(gladys, thresholds, { nowMs: NOW - 8 * 3_600_000 }); // 0.107: low
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, PRICE_LEVEL_CHANGED_TRIGGER);
  assert.deepEqual(event.data, { level: 'low', previous_level: 'normal', price: 0.107 });
});

test('emit: false never fires an event nor moves the memory', async (t) => {
  freshState();
  mockOmie(t, { [TODAY]: omieFile(TODAY, { base: 100 }) });
  const gladys = createFakeGladys();
  await refreshPrices(gladys, config, { nowMs: NOW });
  await refreshPrices(gladys, normalizeConfig({ ...config, cheap_threshold: 1 }), {
    nowMs: NOW,
    emit: false,
  });
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('prices_published fires once when tomorrow appears, not for what was already there', async (t) => {
  freshState();
  const files = { [TODAY]: omieFile(TODAY, { base: 100 }) };
  mockOmie(t, files);
  const gladys = createFakeGladys();
  await refreshPrices(gladys, config, { nowMs: NOW }); // tomorrow not published
  assert.equal(gladys.fake.sceneEvents.length, 0);

  files[TOMORROW] = omieFile(TOMORROW, { base: 10 });
  const later = NOW + 11 * 60_000; // past the retry delay
  await refreshPrices(gladys, config, { nowMs: later });
  await refreshPrices(gladys, config, { nowMs: later + 60_000 });
  const published = gladys.fake.sceneEvents.filter((e) => e.key === PRICES_PUBLISHED_TRIGGER);
  assert.equal(published.length, 1);
  assert.deepEqual(published[0].data, {
    date: '2026-12-18',
    min_price: 0.01,
    max_price: 0.033,
    average_price: 0.0215,
  });
});

test('prices_published stays silent when tomorrow was already out at the first read', async (t) => {
  freshState();
  mockOmie(t, {
    [TODAY]: omieFile(TODAY, { base: 100 }),
    [TOMORROW]: omieFile(TOMORROW),
  });
  const gladys = createFakeGladys();
  await refreshPrices(gladys, config, { nowMs: NOW });
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('the poller reads at the user interval and routes to the device', async (t) => {
  freshState();
  const calls = mockOmie(t, { [TODAY]: omieFile(TODAY) });
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const gladys = createFakeGladys();
  const poll = createPoller();
  const device = { external_id: indexedTariff.deviceExternalId(gladys) };
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false, 'not due yet');
  assert.equal(await poll(gladys, { external_id: 'other' }, config), false);
  assert.ok(calls.length >= 1);
});

test('the test_omie action reports the live price in the four languages', async (t) => {
  freshState();
  mockOmie(t, { [TODAY]: omieFile(TODAY) });
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const message = await indexedTariff.actions.test_omie(createFakeGladys(), { config });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang]);
});
