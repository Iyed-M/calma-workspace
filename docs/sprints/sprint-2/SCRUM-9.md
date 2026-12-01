# SCRUM-9 — US05 : Réserver une salle

Sprint 2 · Responsable : Iyed · Relecteur : Amine · PR : #8

## Analyse

User story et critères d'acceptation : voir Jira SCRUM-9 / `backlog.md`.

**Questions posées au PO et réponses :** aucune ambiguïté sur les critères d'acceptation ni sur la table de compatibilité nature ↔ type de salle.

## Conception

- **Modèle de données (`src/db/schema-reservations.ts`, `drizzle/0005_cuddly_union_jack.sql`) :** extension de la table `reservation` avec `client_id` (référence vers `user.id`), `nature` (`nature_reservation`), `nombre_personnes` (entier ≥ 1 ou NULL pour les anciens créneaux) et `statut` (`statut_reservation`, défaut `'confirmee'`).
- **Domaine (`src/domain/reservation.ts`) :**
  - `creerReservationSchema(aujourdhui)` étend `creerRechercheSallesSchema(aujourdhui)` avec `salleId` et `nature`, et impose `nombrePersonnes === 1` pour les natures individuelles et `nombrePersonnes >= 2` pour les natures de groupe ;
  - `verifierCompatibiliteNatureSalle(nature, typeSalle)` vérifie le tableau de compatibilité nature ↔ type de salle et renvoie une `ErreurReservation` explicite en cas de refus.
- **Serveur (`src/lib/reservations.ts`, `src/lib/recherche-salles.ts`) :**
  - `confirmerReservation(demande)` exige une session `client`, revalide la saisie, charge la salle active, vérifie la compatibilité nature ↔ type de salle et insère la réservation avec `statut = "confirmee"` ;
  - `rechercherSalles` filtre désormais les réservations sur `statut = "confirmee"`.
- **Interface (`src/components/formulaire-reservation.tsx`, `src/components/recherche-disponibilites.tsx`) :** sélection d'une salle depuis les résultats, choix de la nature (avec verrouillage à 1 personne en mode individuel), récapitulatif avant validation, message de confirmation et rafraîchissement automatique des disponibilités.

## Implémentation

| Sous-tâche | Responsable | Estimé (h) | Réalisé (h) |
| :--- | :--- | :---: | :---: |
| SCRUM-48 · Valider la nature, le mode et la compatibilité avec la salle | Iyed | 3 | 0,25 |
| SCRUM-49 · Migrer la table et enregistrer la réservation confirmée côté serveur | Iyed | 4 | 0,25 |
| SCRUM-51 · Relier la recherche au formulaire, au récapitulatif et à la confirmation | Iyed | 5 | 0,25 |
| SCRUM-52 · Automatiser les six critères et vérifier la mise à jour de la disponibilité | Iyed | 3 | 0,25 |

**Choix techniques :** réutilisation de `creerRechercheSallesSchema` par extension Zod (`.extend()` + `.superRefine()`) dans `src/domain/reservation.ts` afin de garantir une source unique pour les règles de date et d'horaires. Conservation des colonnes `client_id`, `nature` et `nombre_personnes` nulles en base pour préserver les créneaux de test créés au Sprint 1 (`statut` initialisé à `'confirmee'`).

**Extraits de code à présenter :**
1. `src/domain/reservation.ts:39-64` — `creerReservationSchema` et `verifierCompatibiliteNatureSalle` (règles pures de mode individuel/groupe et de compatibilité salle).
2. `src/lib/reservations.ts:19-83` — `confirmerReservation` (point d'écriture serveur partagé sur lequel SCRUM-10 et SCRUM-22 ajouteront le verrouillage transactionnel et `validateReservation`).
3. `src/components/recherche-disponibilites.tsx:66-76` — rafraîchissement automatique des disponibilités après confirmation (`apresConfirmation`).

**Difficultés et solutions :**
- Biome `lint/a11y/useSemanticElements` a signalé `<div role="status">` pour le bandeau de confirmation ; remplacé par l'élément sémantique `<output>`.

## Tests

**Tests unitaires :** 69 tests Jest au total (dont 14 nouveaux dans `src/domain/reservation.test.ts`).

| Critère | Test | Résultat | Preuve |
| :--- | :--- | :---: | :--- |
| AC1 | `e2e/SCRUM-9.spec.ts` › AC1 | Réussi | `docs/evidence/SCRUM-9/AC1.png` |
| AC2 | `e2e/SCRUM-9.spec.ts` › AC2 | Réussi | `docs/evidence/SCRUM-9/AC2.png` |
| AC3 | `e2e/SCRUM-9.spec.ts` › AC3 | Réussi | `docs/evidence/SCRUM-9/AC3.png` |
| AC4 | `e2e/SCRUM-9.spec.ts` › AC4 | Réussi | `docs/evidence/SCRUM-9/AC4.png` |
| AC5 | `e2e/SCRUM-9.spec.ts` › AC5 | Réussi | `docs/evidence/SCRUM-9/AC5.png` |
| AC6 | `e2e/SCRUM-9.spec.ts` › AC6 | Réussi | `docs/evidence/SCRUM-9/AC6.png` |
