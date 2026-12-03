# SCRUM-11 — US07 : Voir le prix de ma réservation

Sprint 3 · Responsable : Iyed · Relecteur : Amine · PR : #18

## Analyse

User story et critères d'acceptation : voir Jira SCRUM-11 / `backlog.md`.

**Questions posées au PO et réponses :**

Aucune ambiguïté : la formule `min(durée en heures × tarif horaire, tarif journalier)` par tranches de 30 minutes, les libellés « tarif horaire » / « tarif journalier », le stockage sur `reservation` et l'affichage dans `/espace-client/reservations` (déjà intégré par `SCRUM-23`) sont définis.

## Conception

Modèle de données, routes ou server functions, fonctions de `src/domain/` ajoutées ou modifiées (voir `docs/architecture.md`) :

- Migration `drizzle/0008_mushy_johnny_storm.sql` : ajout de l'enum `type_tarif` (`horaire`, `journalier`) et de la colonne nullable `reservation.type_tarif`.
- Domaine `src/domain/tarification.ts` : ajout de `typesTarif`, `libellesTypeTarif` et `calculerDetailPrixReservation` renvoyant `{ prixMillimes, typeTarif }`.
- Serveur `src/lib/reservations.ts` : `confirmerReservation` calcule et persiste `prixMillimes` et `typeTarif` au moment de l'insertion.
- UI `src/components/formulaire-reservation.tsx` : `FormulaireReservation` affiche `Prix : <montant> (tarif horaire|tarif journalier)` dans le récapitulatif avant validation.

## Implémentation

| Sous-tâche | Responsable | Estimé (h) | Réalisé (h) |
| :--- | :--- | :---: | :---: |
| SCRUM-66 · Implémenter et tester le calcul détaillé du tarif dans `src/domain/tarification.ts` | Iyed | 2 | 0,25 |
| SCRUM-67 · Migrer `reservation` pour stocker le type de tarif à la confirmation | Iyed | 1 | 0,25 |
| SCRUM-68 · Afficher le prix et le type de tarif dans le récapitulatif de réservation | Iyed | 1 | 0,25 |
| SCRUM-69 · Automatiser les critères et les exemples chiffrés (1 h 30, 4 h, 7 h) (US07) | Iyed | 2 | 0,25 |

**Choix techniques :**

- Lorsque `tarifJournalierMillimes <= prixHoraire` (y compris à égalité, par exemple 6 h à 5 TND/h = 30 TND), `typeTarif` vaut `"journalier"` afin de refléter l'application du plafond journalier.
- `calculerPrixReservation` est conservée et délègue à `calculerDetailPrixReservation` pour préserver la compatibilité avec les appels existants.

**Extraits de code à présenter** (fichier:ligne, pourquoi) :

- `src/domain/tarification.ts:74-88` · `calculerDetailPrixReservation` calcule le prix horaire et bascule sur `"journalier"` dès que `tarifJournalierMillimes <= prixHoraire`.
- `src/lib/reservations.ts:91-118` · `confirmerReservation` enregistre ensemble `prixMillimes` et `typeTarif` dans la transaction de confirmation.
- `src/components/formulaire-reservation.tsx:236-243` · Affichage du prix formaté et du libellé de type de tarif dans le récapitulatif avant validation.

**Difficultés et solutions :**

- La première génération Drizzle n'avait pas émis `CREATE TYPE "public"."type_tarif"` car `typeTarif` n'était pas réexporté depuis `src/db/schema.ts` ; l'ajout de l'export et la régénération de `0008_mushy_johnny_storm.sql` ont résolu l'erreur de migration.

**Reste à faire** (si la story est en cours) :

Aucun.

## Tests

**Tests unitaires :** 17 tests dans `src/domain/tarification.test.ts` (dont 5 nouveaux cas couvrant AC1, AC5 et le seuil d'égalité), 125/125 tests Jest au total.

| Critère | Test | Résultat | Preuve |
| :--- | :--- | :---: | :--- |
| AC1 | `e2e/SCRUM-11.spec.ts` › AC1 | Réussi | `docs/evidence/SCRUM-11/AC1.png` |
| AC2 | `e2e/SCRUM-11.spec.ts` › AC2 | Réussi | `docs/evidence/SCRUM-11/AC2.png` |
| AC3 | `e2e/SCRUM-11.spec.ts` › AC3 | Réussi | `docs/evidence/SCRUM-11/AC3.png` |
| AC4 | `e2e/SCRUM-11.spec.ts` › AC4 | Réussi | `docs/evidence/SCRUM-11/AC4.png` |
| AC5 | `e2e/SCRUM-11.spec.ts` › AC5 | Réussi | `docs/evidence/SCRUM-11/AC5.png` |

Le test de régression Playwright vérifie qu’un changement de montant ou de type de tarif exige une nouvelle confirmation. Le serveur compare le tarif affiché avec le tarif courant sous le verrou de la salle avant toute insertion. [Capture du récapitulatif actualisé](../../evidence/SCRUM-11/AC2-tarif-modifie.png)
