// -----------------------------------------------------------------------------
// Device type: INDEXED TARIFF (OMIE Portugal).
// One virtual device: the price per kWh of the indexed offer right now, the
// raw spot price, and the minimum and maximum of the day. Published by polling.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { loadMarket } from '../market.js';
import { dayStats, priceLevel, slotAt, spotPerKWh, tariffPrice } from '../pricing.js';

const DEVICE_TYPE = 'indexed-tariff';
const logger = createLogger({ name: DEVICE_TYPE });

// The market is one for the whole country: a stable constant id is enough.
const PLATFORM_DEVICE_ID = 'omie-pt';

export const PRICE_LEVEL_CHANGED_TRIGGER = 'price_level_changed';
export const PRICES_PUBLISHED_TRIGGER = 'prices_published';

const FEATURE = {
  TARIFF: 'tariff-price',
  SPOT: 'spot-price',
  MIN: 'min-price',
  MAX: 'max-price',
};

// Memory of the previous poll, to fire a trigger on a CHANGE only.
let lastLevel;
let announcedDay; // `null` once seen "not published yet"

export function resetTriggerMemory() {
  lastLevel = undefined;
  announcedDay = undefined;
}

const priceFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
  type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.EURO, // a price per kWh
  min: -1,
  max: 10,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

/**
 * Read the market and compute the current snapshot.
 * @returns {Promise<object>}
 */
export async function readSnapshot(config, nowMs = Date.now()) {
  const market = await loadMarket(nowMs);
  const slot = slotAt(market.today, nowMs);
  if (!slot) throw new Error('OMIE prices do not cover the current time');
  const price = tariffPrice(slot.spotMWh, config);
  return {
    market,
    slot,
    price,
    spot: spotPerKWh(slot.spotMWh),
    level: priceLevel(price, config),
    stats: dayStats(market.today, config),
    nowMs,
  };
}

/**
 * Read the prices, publish the states and, when `emit` is set, fire the scene
 * triggers. Scene and widget actions pass `emit: false`: an action must never
 * fire an event a scene could be bound to (loop), and the change is then still
 * reported by the next poll.
 */
export async function refreshPrices(gladys, config, { emit = true, nowMs } = {}) {
  const snapshot = await readSnapshot(config, nowMs);
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  await gladys.publishStates([
    { device_feature_external_id: ids.feature(FEATURE.TARIFF), state: snapshot.price },
    { device_feature_external_id: ids.feature(FEATURE.SPOT), state: snapshot.spot },
    { device_feature_external_id: ids.feature(FEATURE.MIN), state: snapshot.stats.min },
    { device_feature_external_id: ids.feature(FEATURE.MAX), state: snapshot.stats.max },
  ]);

  if (emit) {
    if (lastLevel !== undefined && lastLevel !== snapshot.level) {
      await gladys.publishSceneEvent(PRICE_LEVEL_CHANGED_TRIGGER, {
        level: snapshot.level,
        previous_level: lastLevel,
        price: snapshot.price,
      });
    }
    lastLevel = snapshot.level;

    const { tomorrow, tomorrowKey } = snapshot.market;
    if (tomorrow && announcedDay !== tomorrowKey) {
      // The first poll after a start only learns what is already published.
      if (announcedDay !== undefined) {
        const stats = dayStats(tomorrow, config);
        await gladys.publishSceneEvent(PRICES_PUBLISHED_TRIGGER, {
          date: `${tomorrowKey.slice(0, 4)}-${tomorrowKey.slice(4, 6)}-${tomorrowKey.slice(6, 8)}`,
          min_price: stats.min,
          max_price: stats.max,
          average_price: stats.average,
        });
      }
      announcedDay = tomorrowKey;
    } else if (!tomorrow && announcedDay === undefined) {
      announcedDay = null;
    }
  }
  return snapshot;
}

export const indexedTariff = {
  key: DEVICE_TYPE,
  sceneTriggers: [PRICE_LEVEL_CHANGED_TRIGGER, PRICES_PUBLISHED_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Indexed tariff (OMIE Portugal)',
      external_id: ids.device,
      // Gladys polls at most once a minute; the user's own interval is applied
      // by the poll dispatcher (createPoller in ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.TARIFF, 'Tariff price (per kWh)'),
        priceFeature(ids, FEATURE.SPOT, 'OMIE spot price (per kWh)'),
        priceFeature(ids, FEATURE.MIN, 'Lowest tariff price today (per kWh)'),
        priceFeature(ids, FEATURE.MAX, 'Highest tariff price today (per kWh)'),
      ],
    };
  },

  // Manifest action: the button of the Configuration screen.
  actions: {
    async test_omie(gladys, { config }) {
      logger.info('Action test_omie -> live request to OMIE');
      const { price, stats } = await readSnapshot(config);
      return {
        en: `OMIE reachable: ${price} EUR/kWh now (today ${stats.min} to ${stats.max}).`,
        fr: `OMIE joignable : ${price} EUR/kWh maintenant (aujourd'hui ${stats.min} à ${stats.max}).`,
        de: `OMIE erreichbar: jetzt ${price} EUR/kWh (heute ${stats.min} bis ${stats.max}).`,
        es: `OMIE accesible: ahora ${price} EUR/kWh (hoy ${stats.min} a ${stats.max}).`,
      };
    },
  },

  async onPoll(gladys, config) {
    const { price, level } = await refreshPrices(gladys, config);
    logger.info(`Read: ${price} EUR/kWh (${level})`);
  },
};
