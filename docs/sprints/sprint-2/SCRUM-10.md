# SCRUM-10 — US06 Bloquer les réservations en double

Sprint 2 · Responsable Amine · Relecteur Iyed

## Analyse

Les cinq critères de [SCRUM-10](https://medjmalami.atlassian.net/browse/SCRUM-10) couvrent le chevauchement partiel, l’affichage du refus sans création, l’indépendance des salles, les confirmations simultanées et le contrôle côté serveur.

## Conception

`validateReservation` reçoit la salle et ses créneaux confirmés pour la date demandée. Il applique les contrôles de la salle et de la nature, puis compare les intervalles à bornes de fin exclusives. La recherche applique aussi le temps tampon du centre. SCRUM-22 étendra la validation de la confirmation avec cette règle.

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-50 · Tester le chevauchement et le temps tampon | Amine | 2 |
| SCRUM-53 · Verrouiller la salle pendant l’écriture | Amine | 4 |
| SCRUM-55 · Vérifier le refus, la concurrence et l’indépendance des salles | Amine | 4 |

L’[ADR 004](../../adr/004-confirmation-concurrente.md) décrit le verrou PostgreSQL sur la salle. La requête qui relit les créneaux s’exécute après l’acquisition du verrou. En isolation `READ COMMITTED`, elle voit les réservations écrites par une transaction qui détenait le verrou avant elle. Les salles différentes utilisent des verrous sur des lignes distinctes.

- `src/lib/reservations.ts:53` acquiert le verrou et montre l’ordre des opérations qui empêche la double confirmation.
- `src/domain/reservation.ts:97` regroupe les règles appliquées à la confirmation, avec le code et le libellé exact du refus.
- `e2e/SCRUM-10.spec.ts:194` lance deux confirmations depuis des sessions client distinctes et vérifie en base laquelle a créé la réservation.

SCRUM-9 a apporté le parcours de confirmation après le début de la story. Une fois ce parcours intégré, quatre scénarios Playwright reproduisaient les défauts. Deux POST simultanés réussissaient tous deux et le formulaire ne présentait aucun refus après la création d’un conflit.

## Tests

Sur une base PostgreSQL neuve, les migrations, Biome, TypeScript, les 80 tests Jest et les 37 tests Playwright passent. Les cinq critères de cette story passent aussi lors de l’exécution ciblée. Les 10 cas de `src/domain/chevauchement.test.ts` testent les limites des intervalles et leur distinction avec le temps tampon. Un test de `src/domain/reservation.test.ts` vérifie le refus avec des heures au format PostgreSQL et l’acceptation en l’absence de créneau confirmé.

| Critère | Test dans `e2e/SCRUM-10.spec.ts` | Résultat | Preuve |
| :--- | :--- | :---: | :--- |
| AC1 · Refus du chevauchement partiel | Recouper un créneau confirmé qui commence plus tôt | Réussi | Code de refus et identifiant du seul enregistrement |
| AC2 · Message et absence d’écriture | Confirmer après la création d’un conflit entre la recherche et la validation | Réussi | [Capture du refus](../../evidence/SCRUM-10/AC2.png) et vérification en base |
| AC3 · Salles différentes | Confirmer le même créneau dans deux salles | Réussi | Deux succès et un enregistrement dans chaque salle |
| AC4 · Confirmations simultanées | Envoyer deux confirmations concurrentes depuis deux sessions | Réussi | Un succès, un refus et un enregistrement attribué au client accepté |
| AC5 · Contrôle côté serveur | Envoyer directement un deuxième POST de confirmation | Réussi | Message de refus et identité de l’enregistrement déjà présent |
