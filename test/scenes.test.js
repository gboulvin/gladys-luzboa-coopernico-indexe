import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import {
  PRICES_PUBLISHED_TRIGGER,
  PRICE_LEVEL_CHANGED_TRIGGER,
} from '../src/devices/indexedTariff.js';
import { normalizeConfig } from '../src/config.js';
import { freshState, mockOmie, omieDayKey, omieFile } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ margin: 0, grid_access: 0, vat_percent: 0 });
const NOW = Date.parse('2026-12-17T14:30:00Z');
const TODAY = omieDayKey(NOW);

const declaration = (list, key) => manifest[list].find((e) => e.key === key);
const keysOf = (list) => (list ?? []).map((e) => e.key);

test.beforeEach((t) => {
  freshState();
  mockOmie(t, { [TODAY]: omieFile(TODAY, { base: 100 }) });
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
});

test('refresh_prices returns exactly the declared outputs and fires no event', async () => {
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_prices(gladys, { config });
  assert.equal(outputs.tariff_price, 0.115);
  assert.deepEqual(
    Object.keys(outputs).sort(),
    keysOf(declaration('scene_actions', 'refresh_prices').outputs).sort(),
  );
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('find_cheapest_window finds the cheapest hours and returns the declared outputs', async () => {
  const outputs = await SCENE_ACTIONS.find_cheapest_window(createFakeGladys(), {
    fields: { duration_hours: 2, within_hours: 24 },
    config,
  });
  // Prices rise through the day: the best run starts with the slot in progress.
  assert.equal(outputs.found, true);
  assert.equal(outputs.starts_in_minutes, 0);
  assert.equal(outputs.average_price, 0.1155);
  assert.deepEqual(
    Object.keys(outputs).sort(),
    keysOf(declaration('scene_actions', 'find_cheapest_window').outputs).sort(),
  );
});

test('find_cheapest_window reports no window through its outputs, not a failure', async () => {
  const outputs = await SCENE_ACTIONS.find_cheapest_window(createFakeGladys(), {
    fields: { duration_hours: 12, within_hours: 24 },
    config,
  });
  assert.equal(outputs.found, false);
});

test('the declared triggers carry the variables the code fires', () => {
  assert.deepEqual(
    keysOf(declaration('scene_triggers', PRICE_LEVEL_CHANGED_TRIGGER).variables).sort(),
    ['level', 'previous_level', 'price'],
  );
  assert.deepEqual(
    keysOf(declaration('scene_triggers', PRICES_PUBLISHED_TRIGGER).variables).sort(),
    ['average_price', 'date', 'max_price', 'min_price'],
  );
});
