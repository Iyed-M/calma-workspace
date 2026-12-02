# SCRUM-24 — US14 : Définir les tarifs des salles

Sprint 3 · Responsable : Iyed · Relecteur : Amine · PR : #___

## Analyse

User story et critères d'acceptation : voir Jira `SCRUM-24` / `backlog.md`.

**Questions posées au PO et réponses :**

Aucune ambiguïté détectée sur les 4 critères d'acceptation.

## Conception

- **Modèle de données** (`drizzle/0006_aromatic_daimon_hellstrom.sql`) :
  - `salle` : colonnes `tarif_horaire_millimes` et `tarif_journalier_millimes` (`integer`, nullables ensemble, strictement positifs, avec contrainte `tarif_journalier_millimes < 8 * tarif_horaire_millimes`).
  - `reservation` : colonne `prix_millimes` (`integer`, nullable pour les anciennes lignes, strictement positif).
- **Domaine** (`src/domain/tarification.ts`) :
  - `tarifSchema` (tarifs en TND strictement positifs, au plus 3 décimales, `tarifJournalier < 8 * tarifHoraire`).
  - `dinarsEnMillimes`, `millimesEnDinars`, `formaterMontantTnd`, `aUnTarif`, `calculerPrixReservation`.
  - `filtrerSallesDisponibles` (`src/domain/disponibilites.ts`) et `validateReservation` (`src/domain/reservation.ts`) exigent `aUnTarif(salle)`.
- **Serveur et UI** :
  - `definirTarifGestionSalle` dans `src/lib/gestion-salles.ts`, `definirTarifSalle` dans `src/db/salles.ts`.
  - `FormulaireTarif` (`src/components/salles/formulaire-tarif.tsx`) et colonne `Tarifs` + bouton `Tarifs` dans `ListeSalles` et `GestionSalles` (`/gestion/salles`).
  - `confirmerReservation` (`src/lib/reservations.ts`) fige `prixMillimes` lors de l'insertion de la réservation.

## Implémentation

| Sous-tâche | Responsable | Estimé (h) | Réalisé (h) |
| :--- | :--- | :---: | :---: |
| SCRUM-62 · Règles et schéma Zod `src/domain/tarification.ts` | Iyed | 1 | 0,25 |
| SCRUM-63 · Migration `salle` et UI `/gestion/salles` | Iyed | 2 | 0,25 |
| SCRUM-64 · Refus salle sans tarif et préservation du prix | Iyed | 1 | 0,25 |
| SCRUM-65 · Tests E2E Playwright (US14) | Iyed | 1 | 0,25 |

**Choix techniques :**

- Stockage des montants en **millimes** (`integer`) en base de données plutôt qu'en flottants ou `numeric` : évite toute erreur d'arrondi binaire et simplifie les comparaisons SQL et le formatage à 3 décimales (`7,500 TND`).
- Bouton et formulaire dédiés (`FormulaireTarif`) sur `/gestion/salles` plutôt que champs obligatoires à la création de salle, afin de permettre l'existence de salles sans tarif (et donc de prouver AC3).

**Extraits de code à présenter** (fichier:ligne, pourquoi) :

- `src/domain/tarification.ts:18` : `tarifSchema` avec validation de précision en millimes et règle `tarifJournalier < 8 * tarifHoraire`.
- `src/lib/reservations.ts:86` : calcul et persistance de `prixMillimes` au moment de `confirmerReservation` pour garantir AC4.

**Difficultés et solutions :**

- Les tests E2E des sprints précédents (`SCRUM-8`, `SCRUM-9`, `SCRUM-10`, `SCRUM-22`) inséraient des salles de test sans tarif ; leurs fixtures ont été complétées avec un tarif par défaut pour respecter AC3.

## Tests

**Tests unitaires :** 14 nouveaux tests (111 au total sur 12 suites), dans `src/domain/tarification.test.ts`, `src/domain/disponibilites.test.ts`, `src/domain/reservation.test.ts` et `src/components/salles/gestion-salles.test.tsx`.

| Critère | Test | Résultat | Preuve |
| :--- | :--- | :---: | :--- |
| AC1 | `e2e/SCRUM-24.spec.ts` › AC1 | Réussi | `docs/evidence/SCRUM-24/AC1.png` |
| AC2 | `e2e/SCRUM-24.spec.ts` › AC2 | Réussi | `docs/evidence/SCRUM-24/AC2.png` |
| AC3 | `e2e/SCRUM-24.spec.ts` › AC3 | Réussi | `docs/evidence/SCRUM-24/AC3.png` |
| AC4 | `e2e/SCRUM-24.spec.ts` › AC4 | Réussi | `docs/evidence/SCRUM-24/AC4.png` |
