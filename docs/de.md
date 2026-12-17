# Luzboa / Coopérnico (indexé)

Stündliche OMIE-Preise für indexierte Stromtarife in Portugal (Luzboa, Coopérnico und ähnliche).

## Installation

Öffnen Sie in Gladys **Integrationen**, dann den Store für externe Integrationen, suchen Sie **Luzboa / Coopérnico (indexé)** und klicken Sie auf **Installieren**. Die Integration braucht Internet (Cloud) und ist für Portugal gedacht.

## Konfiguration

Die Preise stammen vom kostenlosen OMIE-Day-Ahead-Markt: kein Konto, kein Schlüssel. Geben Sie im Tab **Konfiguration** die Bedingungen Ihres Vertrags ein, damit der Tarifpreis zu Ihrer Rechnung passt:

- **Marge des Anbieters**, **Netzverluste**, **Netzzugang** und **MwSt.**: Der Tarifpreis ist `((Spot × (1 + Verluste)) + Marge + Netzzugang) × (1 + MwSt.)` in EUR/kWh. Die Standardwerte sind Richtwerte, nicht die eines Anbieters.
- **Schwellen günstig / teuer**: Sie legen das Preisniveau fest (günstig, normal, teuer).
- **Aktualisierungsintervall**: wie oft die Preise gelesen werden (mindestens eine Minute).

Die Schaltfläche **OMIE-Verbindung testen** prüft, ob der Dienst antwortet.

## Geräte

Ein Gerät, **Indexed tariff (OMIE Portugal)**, mit vier Werten in EUR/kWh: aktueller Tarifpreis, aktueller OMIE-Spotpreis, niedrigster und höchster Tarifpreis des Tages.

## Szenen und Dashboards

**Auslöser**

- _Preisniveau geändert_: Der Preis hat das Niveau gewechselt; Filter auf das neue Niveau. Variablen: `level`, `previous_level`, `price`.
- _Preise für morgen veröffentlicht_: OMIE hat den Folgetag veröffentlicht (gegen 13:00 MEZ). Variablen: `date`, `min_price`, `max_price`, `average_price`.

**Aktionen**

- _Preise aktualisieren_: liest OMIE sofort. Ausgaben: `tariff_price`, `level`, `min_price`, `max_price`.
- _Günstigstes Zeitfenster finden_: findet den günstigsten Zeitraum (Dauer, Suchhorizont). Ausgaben: `found`, `start`, `starts_in_minutes`, `average_price`.

**Widget**: _Strompreise_ zeigt aktuellen, niedrigsten und höchsten Preis, die Preiskurve, das Preisniveau, die besten 2 Stunden und eine Schaltfläche zum Aktualisieren.

## Gut zu wissen

OMIE veröffentlicht in spanischer Zeit (MEZ/MESZ), Portugal liegt eine Stunde zurück. Die Preise für morgen erscheinen gegen 13:00 MEZ, die für übermorgen noch nicht.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-luzboa-coopernico-indexe/issues).
