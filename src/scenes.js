// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and handled here by
// key (registered in index.js with `gladys.onSceneAction`).
//
// Scene TRIGGERS are the other direction: the device fires them while polling,
// see src/devices/indexedTariff.js.
//
// An action never fires a scene event (a scene bound to it would loop), and
// reports a missing result through its outputs rather than failing.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshPrices } from './devices/indexedTariff.js';
import { loadMarket } from './market.js';
import { findCheapestWindow } from './pricing.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const { price, level, stats } = await refreshPrices(gladys, config, { emit: false });
    return { tariff_price: price, level, min_price: stats.min, max_price: stats.max };
  },

  async find_cheapest_window(gladys, { fields, config }) {
    logger.info('Scene action find_cheapest_window');
    const nowMs = Date.now();
    const market = await loadMarket(nowMs);
    const slots = [...market.today, ...(market.tomorrow ?? [])];
    const window = findCheapestWindow(
      slots,
      nowMs,
      Number(fields.duration_hours ?? 2),
      Number(fields.within_hours ?? 24),
      config,
    );
    if (!window) {
      return { found: false, start: '', starts_in_minutes: 0, average_price: 0 };
    }
    return {
      found: true,
      start: new Date(window.start).toISOString(),
      starts_in_minutes: Math.max(0, Math.round((window.start - nowMs) / 60_000)),
      average_price: window.average,
    };
  },
};
