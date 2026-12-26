// -----------------------------------------------------------------------------
// OMIE day-ahead market, Portuguese zone.
//
// OMIE publishes the next day's marginal price (EUR/MWh) of each period in a
// small semicolon-separated text file, without any account or API key. The
// periods follow Spanish (CET/CEST) time, one per hour or, since the market
// moved to 15-minute products, one per quarter of an hour.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'omie' });

export const OMIE_TIMEZONE = 'Europe/Madrid';
const OMIE_URL = 'https://www.omie.es/pt/file-download?parents=marginalpdbcpt&filename=';

// Intl formatters hold native memory the GC does not see: build them once and
// reuse them rather than creating one at every call.
const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: OMIE_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const OFFSET_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: OMIE_TIMEZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/**
 * The `YYYYMMDD` key of the OMIE day a given instant belongs to.
 * @param {number} ms
 */
export function omieDayKey(ms) {
  const parts = DAY_FORMAT.formatToParts(new Date(ms));
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get('year')}${get('month')}${get('day')}`;
}

// Offset of the OMIE time zone from UTC at an instant, in milliseconds.
function zoneOffsetMs(ms) {
  const parts = OFFSET_FORMAT.formatToParts(new Date(ms));
  const get = (type) => Number(parts.find((part) => part.type === type).value);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return asUtc - Math.floor(ms / 1000) * 1000;
}

/**
 * The instant a `YYYYMMDD` OMIE day starts (local midnight of the market).
 * @param {string} dayKey
 */
export function omieDayStart(dayKey) {
  const guess = Date.UTC(
    Number(dayKey.slice(0, 4)),
    Number(dayKey.slice(4, 6)) - 1,
    Number(dayKey.slice(6, 8)),
  );
  // Two passes settle the offset when it changes close to midnight.
  const first = guess - zoneOffsetMs(guess);
  return guess - zoneOffsetMs(first);
}

/** The `YYYYMMDD` key of the day after a given one. */
export function nextDayKey(dayKey) {
  // Noon avoids any ambiguity on days when the clocks change.
  return omieDayKey(omieDayStart(dayKey) + 36 * 3_600_000);
}

export function omieUrl(dayKey) {
  return `${OMIE_URL}marginalpdbcpt_${dayKey}.1`;
}

/**
 * Parse an OMIE file into the period slots of its day.
 * Rows look like `2026;12;17;1;93,50;` (year; month; day; period; price).
 * @param {string} text
 * @param {string} dayKey
 * @returns {{ start: number, end: number, spotMWh: number }[]}
 */
export function parseOmieFile(text, dayKey) {
  const prices = [];
  for (const line of text.split(/\r?\n/)) {
    const cells = line.split(';').map((cell) => cell.trim());
    if (cells.length < 5 || !cells.slice(0, 4).every((cell) => /^\d+$/.test(cell))) {
      continue; // header, footer ("*") or blank line
    }
    const price = Number(cells[4].replace(',', '.'));
    if (Number.isFinite(price)) {
      prices[Number(cells[3]) - 1] = price;
    }
  }
  const count = prices.length;
  if (count === 0 || prices.some((price) => price === undefined)) {
    throw new Error('OMIE file has no usable prices');
  }
  // 23 to 25 hourly periods, or 92 to 100 quarter-hours.
  const stepMs = (count >= 92 ? 15 : 60) * 60_000;
  const dayStart = omieDayStart(dayKey);
  return prices.map((spotMWh, index) => ({
    start: dayStart + index * stepMs,
    end: dayStart + (index + 1) * stepMs,
    spotMWh,
  }));
}

/**
 * Fetch the slots of one OMIE day. Resolves `null` when the day is not
 * published yet (the market publishes tomorrow's prices around 13:00 CET).
 * @param {string} dayKey
 */
export async function fetchOmieDay(dayKey) {
  const url = omieUrl(dayKey);
  logger.debug('OMIE request ->', url);
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`OMIE HTTP ${response.status}`);
  }
  const text = await response.text();
  try {
    return parseOmieFile(text, dayKey);
  } catch {
    // An unpublished day can come back as an empty page rather than a 404.
    return null;
  }
}
