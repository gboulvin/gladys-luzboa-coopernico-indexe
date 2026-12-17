import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchOmieDay, omieDayKey, omieDayStart, parseOmieFile, nextDayKey } from '../src/omie.js';
import { mockOmie, omieFile } from './helpers.js';

test('parseOmieFile reads hourly periods with decimal commas', () => {
  const slots = parseOmieFile(omieFile('20261217', { base: 93.5 }), '20261217');
  assert.equal(slots.length, 24);
  assert.equal(slots[0].spotMWh, 93.5);
  assert.equal(slots[1].start - slots[0].start, 3_600_000);
});

test('parseOmieFile handles 15-minute periods', () => {
  const slots = parseOmieFile(omieFile('20261217', { periods: 96 }), '20261217');
  assert.equal(slots.length, 96);
  assert.equal(slots[0].end - slots[0].start, 900_000);
});

test('the day starts at midnight of the market time (CET in winter, CEST in summer)', () => {
  assert.equal(new Date(omieDayStart('20261217')).toISOString(), '2026-12-16T23:00:00.000Z');
  assert.equal(new Date(omieDayStart('20260715')).toISOString(), '2026-07-14T22:00:00.000Z');
});

test('the day key follows the market time, not UTC', () => {
  assert.equal(omieDayKey(Date.parse('2026-12-16T23:30:00Z')), '20261217');
  assert.equal(nextDayKey('20261231'), '20270101');
});

test('parseOmieFile rejects a file without prices', () => {
  assert.throws(() => parseOmieFile('<html></html>', '20261217'), /no usable prices/);
});

test('fetchOmieDay resolves null for an unpublished day and throws on a server error', async (t) => {
  mockOmie(t, {});
  assert.equal(await fetchOmieDay('20261217'), null);
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
  await assert.rejects(fetchOmieDay('20261217'), /OMIE HTTP 500/);
});
