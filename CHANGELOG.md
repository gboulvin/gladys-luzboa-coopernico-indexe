# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- Indexed tariff device (OMIE Portugal): tariff price, spot price, lowest and highest price of the day, computed from the OMIE day-ahead market and the contract terms entered by the user (margin, losses, grid access, VAT).
- Scene triggers `price_level_changed` and `prices_published`, scene actions `refresh_prices` and `find_cheapest_window`, and the `prices_overview` dashboard widget.
- Manifest texts, documentation and messages in English, French, German and Spanish; the integration is cloud only and limited to Portugal (`countries`).
- Cover image drawn for the integration.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template demo devices, the Open-Meteo example, the demo scene trigger, action and widget, and the `GLADYS_PREFER_LOCAL` preference (no local channel).

[Unreleased]: https://github.com/gboulvin/gladys-luzboa-coopernico-indexe/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-luzboa-coopernico-indexe/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-luzboa-coopernico-indexe/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-luzboa-coopernico-indexe/releases/tag/v1.1.0
