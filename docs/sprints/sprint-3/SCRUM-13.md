# SCRUM-13 — US09 : Voir le planning du jour

Sprint 3 · Responsable Amine · Relecteur Iyed

## Analyse

L’agent de suivi consulte les réservations confirmées regroupées par salle pour une journée. La première visite affiche le jour courant à Tunis. Les cinq critères sont détaillés dans [SCRUM-13](https://medjmalami.atlassian.net/browse/SCRUM-13).

## Conception

La page `/planning` transmet la date sélectionnée dans l’URL. `chargerPlanningJour` contrôle le rôle et valide la date avant de charger les salles actives et les réservations confirmées. Une jointure conserve les salles libres et les créneaux historiques dont les informations client sont absentes. Le calcul d’occupation divise les durées réservées par l’amplitude d’ouverture du centre. [Contrats du Sprint 3](../../architecture.md#planning-du-jour-et-mes-réservations--amine-scrum-13-scrum-23)

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-74 · Calculer le taux d’occupation | Amine | 1 |
| SCRUM-75 · Charger et regrouper le planning | Amine | 2 |
| SCRUM-76 · Construire la vue et le sélecteur de date | Amine | 2 |
| SCRUM-77 · Automatiser les critères Playwright | Amine | 1 |

Le taux est calculé à partir des durées des réservations. Le temps tampon sert à la validation des créneaux et reste hors du numérateur. Les heures d’ouverture viennent de `src/domain/parametres-centre.ts`. Le planning réutilise les statuts et les libellés du paiement définis par [SCRUM-12](SCRUM-12.md).

**Extraits à présenter**

- `src/lib/planning.ts:46` · La jointure applique la date aux réservations et conserve ainsi les salles libres.
- `src/domain/planning.ts:9` · La formule exprime le rapport entre heures réservées et heures d’ouverture en pourcentage.
- `src/routes/planning.tsx:104` · La colonne de paiement affiche le libellé français du statut lu en base.

**Difficulté rencontrée**

Le statut de paiement dépendait de la migration SCRUM-12. Après sa fusion, le scénario AC2 a d’abord échoué sur l’absence du libellé « En attente ». Le chargement du statut enregistré et l’ajout de sa colonne ont permis de vérifier les deux valeurs dans le même planning.

## Tests

Deux tests Jest couvrent le calcul d’un pourcentage et le cas d’une salle libre.
Biome, TypeScript et les 117 tests Jest passent. Les cinq scénarios Playwright de la story passent et leurs captures ont été vérifiées. La suite complète passe ses 62 scénarios après application des migrations sur une base PostgreSQL vierge et isolée.

| Critère | Scénario Playwright | Preuve |
| :--- | :--- | :--- |
| AC1 | Jour courant, regroupement, tri et ancien créneau | [AC1.png](../../evidence/SCRUM-13/AC1.png) |
| AC2 | Créneau, client, nature, effectif et statuts « En attente » et « Payée » | [AC2.png](../../evidence/SCRUM-13/AC2.png) |
| AC3 | Changement de date et actualisation des réservations | [AC3.png](../../evidence/SCRUM-13/AC3.png) |
| AC4 | Libellé « Libre toute la journée » dans la salle sans créneau | [AC4.png](../../evidence/SCRUM-13/AC4.png) |
| AC5 | Pourcentages de 25 %, 3,6 % et 0 % à partir des créneaux | [AC5.png](../../evidence/SCRUM-13/AC5.png) |
