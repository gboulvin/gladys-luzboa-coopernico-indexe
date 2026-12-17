// -----------------------------------------------------------------------------
// Dashboard widgets, declared in the manifest `widgets` and registered in
// index.js. The content is DECLARATIVE (value, chart, status, button...): the
// core renders it. Check it in the tests with `validateWidgetContent`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { indexedTariff, readSnapshot, refreshPrices } from './devices/indexedTariff.js';
import { findCheapestWindow, tariffPrice } from './pricing.js';

const logger = createLogger({ name: 'widgets' });

export const PRICES_OVERVIEW_WIDGET = 'prices_overview';
const ACTIONS = { REFRESH: 'refresh' };

const LEVELS = {
  low: {
    value: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Bajo' },
    color: WIDGET_COLORS.SUCCESS,
  },
  normal: {
    value: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
    color: WIDGET_COLORS.NEUTRAL,
  },
  high: {
    value: { en: 'Expensive', fr: 'Élevé', de: 'Teuer', es: 'Alto' },
    color: WIDGET_COLORS.DANGER,
  },
};

const CHART_MAX_POINTS = 300;

// Tariff price points of today and tomorrow, thinned to the chart budget.
function chartPoints(slots, config) {
  const upcoming = slots; // the whole day, the now marker shows where we are
  const step = Math.ceil(upcoming.length / CHART_MAX_POINTS);
  return upcoming
    .filter((_, index) => index % step === 0)
    .map((slot) => ({
      t: new Date(slot.start).toISOString(),
      v: tariffPrice(slot.spotMWh, config),
    }));
}

function featureId(gladys, config, key) {
  return indexedTariff.buildDevice(gladys, config).features.find((f) => f.external_id.endsWith(key))
    .external_id;
}

export const WIDGETS = {
  [PRICES_OVERVIEW_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PRICES_OVERVIEW_WIDGET}`);
      const nowMs = Date.now();
      let snapshot;
      try {
        snapshot = await readSnapshot(config, nowMs);
      } catch (err) {
        logger.warn('Widget: OMIE unavailable', err.message);
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              variant: 'body',
              text: {
                en: 'OMIE prices are unavailable right now.',
                fr: 'Les prix OMIE sont indisponibles pour le moment.',
                de: 'Die OMIE-Preise sind derzeit nicht verfügbar.',
                es: 'Los precios de OMIE no están disponibles ahora.',
              },
            },
            refreshButton(),
          ],
        };
      }
      const { today, tomorrow } = snapshot.market;
      const window = findCheapestWindow([...today, ...(tomorrow ?? [])], nowMs, 2, 24, config);
      const level = LEVELS[snapshot.level];
      return {
        // Prices change with the slot: a short TTL, the tiles below are live.
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: {
              en: 'Price now',
              fr: 'Prix actuel',
              de: 'Aktueller Preis',
              es: 'Precio actual',
            },
            icon: 'zap',
            device_feature: featureId(gladys, config, 'tariff-price'),
          },
          {
            type: 'value',
            label: {
              en: 'Lowest today',
              fr: 'Minimum du jour',
              de: 'Tagestief',
              es: 'Mínimo de hoy',
            },
            icon: 'arrow-down',
            device_feature: featureId(gladys, config, 'min-price'),
          },
          {
            type: 'value',
            label: {
              en: 'Highest today',
              fr: 'Maximum du jour',
              de: 'Tageshoch',
              es: 'Máximo de hoy',
            },
            icon: 'arrow-up',
            device_feature: featureId(gladys, config, 'max-price'),
          },
          {
            type: 'chart',
            chart_type: 'stepline',
            title: {
              en: 'Tariff price',
              fr: 'Prix du tarif',
              de: 'Tarifpreis',
              es: 'Precio de la tarifa',
            },
            unit: 'EUR',
            now_marker: true,
            series: [
              {
                name: { en: 'EUR/kWh', fr: 'EUR/kWh', de: 'EUR/kWh', es: 'EUR/kWh' },
                points: chartPoints([...today, ...(tomorrow ?? [])], config),
              },
            ],
          },
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Price level',
                  fr: 'Niveau de prix',
                  de: 'Preisniveau',
                  es: 'Nivel de precio',
                },
                icon: 'trending-up',
                ...level,
              },
              {
                label: {
                  en: 'Best 2 h from now',
                  fr: 'Meilleures 2 h à venir',
                  de: 'Beste 2 h ab jetzt',
                  es: 'Mejores 2 h desde ahora',
                },
                icon: 'clock',
                value: window
                  ? new Date(window.start).toLocaleTimeString('en-GB', {
                      timeZone: 'Europe/Lisbon',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '-',
                color: WIDGET_COLORS.INFO,
              },
            ],
          },
          refreshButton(),
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PRICES_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        // emit: false, an action never fires a scene event (see scenes.js).
        const { price } = await refreshPrices(gladys, config, { emit: false });
        return {
          en: `Prices refreshed: ${price} EUR/kWh.`,
          fr: `Prix actualisés : ${price} EUR/kWh.`,
          de: `Preise aktualisiert: ${price} EUR/kWh.`,
          es: `Precios actualizados: ${price} EUR/kWh.`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

function refreshButton() {
  return {
    type: 'button',
    label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
    icon: 'refresh-cw',
    style: 'secondary',
    action: { key: ACTIONS.REFRESH },
  };
}

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
