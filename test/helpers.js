// OMIE fixtures and a fetch mock shared by the tests (no network).
import { resetMarketCache } from '../src/market.js';
import { resetTriggerMemory } from '../src/devices/indexedTariff.js';
import { omieDayKey, nextDayKey } from '../src/omie.js';

/** An OMIE file: 24 hourly rows, price = base + hour index. */
export function omieFile(dayKey, { base = 50, periods = 24 } = {}) {
  const [y, m, d] = [dayKey.slice(0, 4), dayKey.slice(4, 6), dayKey.slice(6, 8)];
  const rows = Array.from(
    { length: periods },
    (_, i) => `${y};${m};${d};${i + 1};${(base + i).toFixed(2).replace('.', ',')};`,
  );
  return ['MARGINALPDBCPT;', ...rows, '*'].join('\n');
}

/**
 * Mock fetch: `files` maps a day key to a text, anything else is a 404.
 * Returns the list of requested URLs.
 */
export function mockOmie(t, files) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(String(url));
    const key = Object.keys(files).find((k) => String(url).includes(`_${k}.1`));
    if (!key) return new Response('', { status: 404 });
    return new Response(files[key], { status: 200 });
  });
  return calls;
}

export function freshState() {
  resetMarketCache();
  resetTriggerMemory();
}

export { omieDayKey, nextDayKey };
