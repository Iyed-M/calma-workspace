# SCRUM-23 — US13 · Consulter mes réservations

Sprint 3 · Responsable Amine · Relecteur Iyed

## Analyse

Le client ouvre « Mes réservations » depuis son espace. Il retrouve ses créneaux regroupés en « À venir » et « Passées », avec le détail de chaque réservation. Les trois critères figurent dans [SCRUM-23](https://medjmalami.atlassian.net/browse/SCRUM-23).

## Conception

La fonction serveur utilise l’identité de la session pour filtrer les réservations côté base. Elle transmet les groupes ordonnés à la page. Le contrat de lecture est décrit dans [l’architecture](../../architecture.md#mes-réservations--amine-scrum-23). Le classement à l’heure de fin, dans le fuseau du centre, est décrit dans [l’ADR 006](../../adr/006-classement-mes-reservations.md).

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-78 · Charger et regrouper les réservations | Amine | 1 |
| SCRUM-79 · Présenter les réservations et le reçu | Amine | 2 |
| SCRUM-80 · Vérifier le lien depuis l’espace client | Amine | 1 |
| SCRUM-81 · Automatiser les trois critères Playwright | Amine | 1 |

- `src/db/paiements.ts:64` · La requête filtre avec l’identifiant du client connecté.
- `src/domain/mes-reservations.ts:10` · Le tri et le regroupement utilisent un instant fourni par le serveur.
- `src/routes/espace-client_.reservations.tsx:87` · La fiche affiche le prix enregistré, les deux statuts et le lien vers le reçu quand il existe.

Les anciennes réservations peuvent avoir une nature, un effectif ou un prix absents. La fiche indique ces absences et conserve l’historique des salles désactivées. Le lien « Mes réservations » et le lien du reçu fournis par SCRUM-12 sont vérifiés par les scénarios Playwright.

## Tests

Trois tests Jest couvrent l’ordre des prochains créneaux, l’instant de fin et le changement de jour à Tunis.
Biome, TypeScript et les 118 tests Jest passent. Les trois scénarios Playwright de la story passent et leurs captures ont été vérifiées. La suite complète passe ses 60 scénarios après application des migrations sur une base PostgreSQL vierge et isolée.

| Critère | Scénario Playwright | Preuve |
| :--- | :--- | :--- |
| AC1 | Affichage des réservations du client connecté et absence de celle d’un autre client | [AC1.png](../../evidence/SCRUM-23/AC1.png) |
| AC2 | Groupes « À venir » et « Passées », tri par date puis par heure de début | [AC2.png](../../evidence/SCRUM-23/AC2.png) |
| AC3 | Salle, date, créneau, nature, effectif, statut, prix et statut de paiement, avec un prix historique absent | [AC3.png](../../evidence/SCRUM-23/AC3.png) |
