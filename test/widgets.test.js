import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { PRICES_OVERVIEW_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { freshState, mockOmie, omieDayKey, omieFile } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[PRICES_OVERVIEW_WIDGET];
const NOW = Date.parse('2026-12-17T14:30:00Z');
const TODAY = omieDayKey(NOW);

const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test.beforeEach((t) => {
  freshState();
  mockOmie(t, { [TODAY]: omieFile(TODAY, { base: 100 }) });
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
});

test('the prices_overview content is rendered exactly as sent', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 3);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the chart carries the price curve', async () => {
  const chart = (await getContent()).components.find((c) => c.type === 'chart');
  assert.ok(chart.series[0].points.length >= 20);
});

test('when OMIE is down the widget still renders a valid content with a refresh button', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
  freshState();
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'button'));
});

test('the refresh button is handled and answers a short toast', async () => {
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  for (const { action } of buttons) {
    const message = await widget.action(gladys, { actionKey: action.key, params: {}, config });
    assert.ok(message.en && message.en.length <= 200);
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
