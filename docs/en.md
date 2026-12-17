# Luzboa / Coopérnico (indexé)

Hourly OMIE spot prices for Portuguese indexed electricity offers (Luzboa, Coopérnico and similar).

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Luzboa / Coopérnico (indexé)** and click **Install**. The integration needs internet access (cloud) and is meant for Portugal.

## Configuration

The prices come from the free OMIE day-ahead market: no account, no key. In the **Configuration** tab, enter the terms of your own contract so the tariff price matches your bill:

- **Supplier margin**, **network losses**, **grid access** and **VAT**: the tariff price is `((spot × (1 + losses) ) + margin + grid access) × (1 + VAT)`, in EUR/kWh. The defaults are indicative, not the terms of any supplier.
- **Cheap / expensive thresholds**: they define the price level (low, normal, high).
- **Refresh interval**: how often prices are read (one minute minimum).

The **Test the OMIE connection** button checks that the service answers.

## Devices

One device, **Indexed tariff (OMIE Portugal)**, with four features, all in EUR/kWh: the tariff price now, the OMIE spot price now, the lowest and the highest tariff price of the day.

## Scenes and dashboards

**Triggers**

- _Price level changed_: the price moved to another level; filter on the new level. Variables: `level`, `previous_level`, `price`.
- _Tomorrow's prices published_: OMIE published the next day (around 13:00 CET). Variables: `date`, `min_price`, `max_price`, `average_price`.

**Actions**

- _Refresh the prices_: reads OMIE now. Outputs: `tariff_price`, `level`, `min_price`, `max_price`.
- _Find the cheapest window_: finds the cheapest run of hours (duration, search horizon). Outputs: `found`, `start`, `starts_in_minutes`, `average_price`.

**Widget**: _Electricity prices_ shows the current, lowest and highest prices, the price curve, the price level, the best 2 hours to come and a refresh button.

## Good to know

OMIE publishes in Spanish time (CET/CEST), Portugal is one hour behind. Prices of the day after tomorrow do not exist yet, and tomorrow's appear around 13:00 CET.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-luzboa-coopernico-indexe/issues).
