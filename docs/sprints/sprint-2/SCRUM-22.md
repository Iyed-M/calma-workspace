# SCRUM-22 — US12 : Respecter la capacité, la durée et le temps tampon

Sprint 2 · Responsable : Amine · Relecteur : Iyed · [Story Jira et lien vers la PR](https://medjmalami.atlassian.net/browse/SCRUM-22)

## Analyse

Une réservation respecte la capacité de sa salle, une durée comprise entre 30 minutes et 8 heures et un temps tampon d’au moins 15 minutes avant et après les autres réservations de la même salle. Le client reçoit un message par règle en cause. La confirmation revérifie ces règles côté serveur.

## Conception

Le schéma de recherche contrôle la durée et sert de base au schéma de réservation. Le formulaire fournit la capacité affichée au schéma. Le serveur lit la capacité réelle et les créneaux confirmés pendant la transaction qui verrouille la salle. [Contrats de confirmation](../../architecture.md#confirmation-de-réservation--iyed-scrum-9-puis-amine-scrum-10-et-scrum-22) · [ADR 004](../../adr/004-confirmation-concurrente.md)

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-57 · Tester les limites | Amine | 2 |
| SCRUM-59 · Partager les règles et les paramètres | Amine | 2 |
| SCRUM-60 · Appliquer les règles et afficher les refus | Amine | 2 |
| SCRUM-61 · Automatiser les six critères | Amine | 3 |

Le temps réalisé est consigné dans Jira.

**Extraits à présenter**

- `src/domain/disponibilites.ts:82` applique les bornes inclusives de durée dans le schéma partagé.
- `src/domain/reservation.ts:122` vérifie la capacité, le chevauchement et le temps tampon et produit les motifs de refus.
- `src/lib/reservations.ts:75` lance la validation avec les données relues sous verrou avant l’insertion.

La saisie propose des heures toutes les 30 minutes. Pour tester un écart exact de 15 minutes sans changer cette granularité, Playwright charge deux créneaux existants dont les heures sont décalées de 15 minutes par rapport à la demande.

## Tests

Jest couvre la capacité inclusive, les quatre cas aux bornes de durée, les conflits dans les deux sens à une seconde près et l’acceptation de l’écart exact dans les deux sens. Les 90 tests Jest et les 43 tests Playwright passent sur le worktree de la story avec une base neuve migrée.

| Critère | Test dans `e2e/SCRUM-22.spec.ts` | Résultat | Preuve |
| :--- | :--- | :--- | :--- |
| AC1 | Dépassement de la capacité dans le formulaire | Réussi | [AC1.png](../../evidence/SCRUM-22/AC1.png) |
| AC2 | Durée supérieure à 8 h et absence de créneau de 15 min dans la saisie | Réussi | [AC2.png](../../evidence/SCRUM-22/AC2.png) |
| AC3 | Temps tampon insuffisant avant et après le créneau | Réussi | [AC3.png](../../evidence/SCRUM-22/AC3.png) |
| AC4 | Confirmation à exactement 15 min dans les deux sens | Réussi | [AC4.png](../../evidence/SCRUM-22/AC4.png) |
| AC5 | Messages de capacité, durée et temps tampon | Réussi | [AC5.png](../../evidence/SCRUM-22/AC5.png) |
| AC6 | Requêtes serveur directes pour la capacité, les deux bornes de durée et le temps tampon | Réussi | Réponses et écritures vérifiées |
