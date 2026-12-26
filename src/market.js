// -----------------------------------------------------------------------------
// Cache of the OMIE days, shared by the device, the scene actions and the
// widget: one download per day, whoever asks.
// -----------------------------------------------------------------------------

import { fetchOmieDay, nextDayKey, omieDayKey } from './omie.js';

// OMIE publishes tomorrow's prices around 13:00 CET: asking sooner is a 404.
const PUBLICATION_HOUR = 13;
const RETRY_MS = 10 * 60_000;

const days = new Map(); // dayKey -> slots
let lastTomorrowTry = 0;

export function resetMarketCache() {
  days.clear();
  lastTomorrowTry = 0;
}

// Intl formatters hold native memory the GC does not see: build it once and
// reuse it rather than creating one at every call.
const MADRID_HOUR = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  hourCycle: 'h23',
});

function madridHour(ms) {
  return Number(MADRID_HOUR.format(new Date(ms)));
}

/**
 * Today's slots (throws when OMIE cannot be reached) followed by tomorrow's
 * when they are published.
 * @param {number} nowMs
 * @returns {Promise<{ today: object[], tomorrow: object[] | null, todayKey: string, tomorrowKey: string }>}
 */
export async function loadMarket(nowMs = Date.now()) {
  const todayKey = omieDayKey(nowMs);
  const tomorrowKey = nextDayKey(todayKey);
  for (const key of days.keys()) {
    if (key < todayKey) days.delete(key);
  }

  if (!days.has(todayKey)) {
    const slots = await fetchOmieDay(todayKey);
    if (!slots) throw new Error(`OMIE has no prices for ${todayKey}`);
    days.set(todayKey, slots);
  }

  if (
    !days.has(tomorrowKey) &&
    madridHour(nowMs) >= PUBLICATION_HOUR &&
    nowMs - lastTomorrowTry >= RETRY_MS
  ) {
    lastTomorrowTry = nowMs;
    try {
      const slots = await fetchOmieDay(tomorrowKey);
      if (slots) days.set(tomorrowKey, slots);
    } catch {
      // Tomorrow is a bonus: today's prices stay usable, retried later.
    }
  }

  return {
    today: days.get(todayKey),
    tomorrow: days.get(tomorrowKey) ?? null,
    todayKey,
    tomorrowKey,
  };
}
