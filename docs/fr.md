# Luzboa / Coopérnico (indexé)

Prix OMIE horaires pour les offres d'électricité indexées au Portugal (Luzboa, Coopérnico et similaires).

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **Luzboa / Coopérnico (indexé)** et cliquez sur **Installer**. L'intégration a besoin d'internet (cloud) et vise le Portugal.

## Configuration

Les prix viennent du marché OMIE (gratuit, sans compte ni clé). Dans l'onglet **Configuration**, saisissez les conditions de votre contrat pour que le prix du tarif corresponde à votre facture :

- **Marge du fournisseur**, **pertes réseau**, **accès au réseau** et **TVA** : le prix du tarif vaut `((spot × (1 + pertes)) + marge + accès) × (1 + TVA)`, en EUR/kWh. Les valeurs par défaut sont indicatives, ce ne sont pas celles d'un fournisseur.
- **Seuils bas / élevé** : ils définissent le niveau de prix (bas, normal, élevé).
- **Intervalle de rafraîchissement** : fréquence de lecture des prix (une minute minimum).

Le bouton **Tester la connexion à OMIE** vérifie que le service répond.

## Appareils

Un appareil, **Indexed tariff (OMIE Portugal)**, avec quatre valeurs en EUR/kWh : le prix du tarif actuel, le prix spot OMIE actuel, le prix minimum et le prix maximum du jour.

## Scènes et tableaux de bord

**Déclencheurs**

- _Niveau de prix changé_ : le prix est passé à un autre niveau ; filtrage sur le nouveau niveau. Variables : `level`, `previous_level`, `price`.
- _Prix de demain publiés_ : OMIE a publié le lendemain (vers 13 h CET). Variables : `date`, `min_price`, `max_price`, `average_price`.

**Actions**

- _Actualiser les prix_ : relit OMIE maintenant. Sorties : `tariff_price`, `level`, `min_price`, `max_price`.
- _Trouver la meilleure plage_ : trouve la durée la moins chère (durée, horizon de recherche). Sorties : `found`, `start`, `starts_in_minutes`, `average_price`.

**Widget** : _Prix de l'électricité_ montre les prix actuel, minimum et maximum, la courbe, le niveau de prix, les 2 meilleures heures à venir et un bouton d'actualisation.

## À savoir

OMIE publie à l'heure espagnole (CET/CEST), le Portugal a une heure de retard. Les prix de demain apparaissent vers 13 h CET, pas ceux d'après-demain.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-luzboa-coopernico-indexe/issues).
