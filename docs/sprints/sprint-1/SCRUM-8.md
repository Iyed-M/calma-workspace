# SCRUM-8 — US04 · Voir les salles libres

Sprint 1 · Responsable : medjmalami · Relecteur : Iyed-M

## Analyse

Le client recherche une salle par date, heures de début et de fin et nombre de personnes. Jira SCRUM-8 et `backlog.md` définissent les six critères et les paramètres du centre. Le seuil du temps tampon est inclusif, conformément aux règles US12.

## Conception

La recherche utilise les salles actives de SCRUM-7. La migration `0003_reservations.sql` ajoute les créneaux occupés dans PostgreSQL. Le serveur vérifie la session client et valide de nouveau la saisie. Le formulaire et le serveur partagent le même schéma de validation.

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-40 — Valider les critères et les créneaux | medjmalami | 2 |
| SCRUM-41 — Relier les salles et les réservations | medjmalami | 3 |
| SCRUM-42 — Construire le formulaire et les résultats | medjmalami | 3 |
| SCRUM-43 — Vérifier et documenter les critères | medjmalami | 2 |

Le temps réalisé est suivi dans le journal de travail de SCRUM-8.

### Choix techniques

- [ADR 003](../../adr/003-creneaux-reservation.md) pour le stockage des créneaux en date et heures locales.
- `src/domain/disponibilites.ts:87` applique le tampon aux deux extrémités du créneau et accepte un écart exact de 15 minutes.
- `src/lib/recherche-salles.ts:19` protège la recherche et charge les salles actives ainsi que les réservations du jour demandé.
- `src/components/recherche-disponibilites.tsx:33` partage la validation avec le serveur et affiche les résultats et les erreurs dans l’espace client.

### Difficultés et solutions

Le port PostgreSQL 5433 était occupé par un autre projet. Les migrations et les tests ont utilisé une base PostgreSQL 17 neuve sur un port isolé. La dépendance aux salles a été testée avec le code de la PR #3, puis la branche a été replacée sur `main` après sa fusion.

## Tests

20 tests unitaires dans `src/domain/disponibilites.test.ts` sur la date locale, la validation, la granularité, le filtrage et les bornes du tampon. Le fichier `e2e/SCRUM-8.spec.ts` couvre les six critères.

| Critère | Test Playwright | Résultat | Preuve |
| :--- | :--- | :---: | :--- |
| AC1 | Recherche avec la date, le début, la fin et le nombre de personnes | Réussi | [AC1](../../evidence/SCRUM-8/AC1.png) |
| AC2 | Salles actives, assez grandes et libres avec le tampon | Réussi | [AC2](../../evidence/SCRUM-8/AC2.png) |
| AC3 | Nom, type, capacité et équipements | Réussi | [AC3](../../evidence/SCRUM-8/AC3.png) |
| AC4 | Messages pour les dates et les heures invalides | Réussi | [AC4](../../evidence/SCRUM-8/AC4.png) |
| AC5 | Horaires espacés de 30 minutes | Réussi | [AC5](../../evidence/SCRUM-8/AC5.png) |
| AC6 | Message quand aucune salle ne correspond | Réussi | [AC6](../../evidence/SCRUM-8/AC6.png) |
