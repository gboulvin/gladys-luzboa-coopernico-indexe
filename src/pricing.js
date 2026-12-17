// -----------------------------------------------------------------------------
// Indexed tariff maths: from the OMIE spot price to the price the customer pays.
// Pure functions, no I/O.
// -----------------------------------------------------------------------------

const round = (value, digits = 5) => Number(value.toFixed(digits));

/**
 * Price per kWh paid by the customer for a spot price in EUR/MWh:
 * ((spot + losses) + margin + grid access) with VAT on top.
 * @param {number} spotMWh
 * @param {{ losses_percent: number, margin: number, grid_access: number, vat_percent: number }} config
 */
export function tariffPrice(spotMWh, config) {
  const energy = (spotMWh / 1000) * (1 + config.losses_percent / 100);
  return round((energy + config.margin + config.grid_access) * (1 + config.vat_percent / 100));
}

/** Spot price in EUR/kWh. */
export const spotPerKWh = (spotMWh) => round(spotMWh / 1000);

/** 'low' | 'normal' | 'high', against the thresholds of the config. */
export function priceLevel(price, config) {
  if (price <= config.cheap_threshold) return 'low';
  if (price >= config.expensive_threshold) return 'high';
  return 'normal';
}

/** The slot containing an instant, or undefined. */
export const slotAt = (slots, ms) => slots.find((slot) => slot.start <= ms && ms < slot.end);

/** Minimum, maximum and average tariff price of a list of slots. */
export function dayStats(slots, config) {
  const prices = slots.map((slot) => tariffPrice(slot.spotMWh, config));
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
    average: round(prices.reduce((sum, price) => sum + price, 0) / prices.length),
  };
}

/**
 * Cheapest run of consecutive slots lasting `durationHours`, starting from the
 * slot in progress and no later than `withinHours` from now.
 * @returns {{ start: number, end: number, average: number } | null}
 */
export function findCheapestWindow(slots, nowMs, durationHours, withinHours, config) {
  const first = slots.findIndex((slot) => nowMs < slot.end);
  if (first === -1) return null;
  const upcoming = slots.slice(first);
  const slotMs = upcoming[0].end - upcoming[0].start;
  const length = Math.max(1, Math.round((durationHours * 3_600_000) / slotMs));
  const latestStart = nowMs + withinHours * 3_600_000;
  let best = null;
  for (let i = 0; i + length <= upcoming.length; i += 1) {
    if (upcoming[i].start > latestStart) break;
    const window = upcoming.slice(i, i + length);
    const average =
      window.reduce((sum, slot) => sum + tariffPrice(slot.spotMWh, config), 0) / length;
    if (best === null || average < best.average) {
      best = { start: window[0].start, end: window[length - 1].end, average: round(average) };
    }
  }
  return best;
}
