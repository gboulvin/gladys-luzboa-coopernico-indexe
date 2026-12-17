// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from the SDK, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest. The amounts are indicative, not the real
// terms of any supplier: the user enters the ones of their own contract.
export const DEFAULT_CONFIG = {
  losses_percent: 0, // network losses applied to the spot price, in %
  margin: 0.01, // supplier margin, EUR/kWh
  grid_access: 0.05, // regulated grid access tariff, EUR/kWh
  vat_percent: 23, // VAT, in %
  cheap_threshold: 0.12, // at or below: "low", EUR/kWh
  expensive_threshold: 0.2, // at or above: "high", EUR/kWh
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

const NUMERIC_KEYS = Object.keys(DEFAULT_CONFIG);

/**
 * Merge the user config with the defaults, forcing numbers (a form may send
 * strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const config = { ...DEFAULT_CONFIG, ...raw };
  for (const key of NUMERIC_KEYS) {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    config[key] = Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
  }
  return config;
}
