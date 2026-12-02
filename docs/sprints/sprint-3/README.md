# Sprint 3 — Tarification, paiement et suivi de l’occupation

Dates : 2026-12-02 → 2026-12-16 · PO : Iyed · SM : Amine · Développeurs : Iyed et Amine

Ce fichier correspond au chapitre du rapport consacré à ce sprint. `sprint-start` remplit la partie 1, `sprint-end` remplit les parties 3 et 4, la revue et la rétrospective. Le détail de chaque story se trouve dans `SCRUM-<n>.md`, dans ce même dossier.

## 1. Analyse

**Objectif du sprint :**

Permettre au gérant de tarifer les salles, au client de voir le prix de sa réservation et consulter ses réservations, à l’agent de paiement d’encaisser et d’émettre un reçu PDF, et à l’agent de suivi de consulter le planning du jour.

**User stories retenues :**

| Jira | US | Story | Points | Responsable |
| :--- | :--- | :--- | :---: | :--- |
| [SCRUM-24](https://medjmalami.atlassian.net/browse/SCRUM-24) | US14 | Définir les tarifs des salles | 2 | Iyed |
| [SCRUM-11](https://medjmalami.atlassian.net/browse/SCRUM-11) | US07 | Voir le prix de ma réservation | 3 | Iyed |
| [SCRUM-12](https://medjmalami.atlassian.net/browse/SCRUM-12) | US08 | Enregistrer un paiement et donner un reçu | 5 | Amine |
| [SCRUM-13](https://medjmalami.atlassian.net/browse/SCRUM-13) | US09 | Voir le planning du jour | 3 | Amine |
| [SCRUM-23](https://medjmalami.atlassian.net/browse/SCRUM-23) | US13 | Consulter mes réservations | 2 | Amine |
| | | **Total** | **15** | |

Le Sprint 2 s’est terminé avec 20 points livrés sur 20 engagés et aucun report. Avec 15 points planifiés, le Sprint 3 reste en dessous de la vélocité du Sprint 2 afin de couvrir les flux de tarification, paiement/reçu PDF et suivi quotidien.

**Répartition et contrats partagés :**

Iyed prend les tarifs des salles et le calcul du prix (5 points, 11 h). Amine prend le paiement avec reçu, le planning du jour et mes réservations (10 points, 21 h).

Ordre de fusion : `SCRUM-24` (tarifs sur `salle`), puis `SCRUM-11` (affichage du prix et enregistrement du type de tarif sur `reservation`), puis `SCRUM-12` (statut de paiement, table `paiement` et reçu PDF). `SCRUM-13` et `SCRUM-23` démarrent en parallèle sur les requêtes de lecture. Elles utilisent `prix_millimes` dès SCRUM-24 et intègrent `statut_paiement` et le lien de reçu après la fusion de SCRUM-12. [Contrats du Sprint 3](../../architecture.md#contrats-du-sprint-3)

Plan initial validé dans le chat par Iyed pour les deux membres. La répartition ci-dessus tient compte de la réattribution de SCRUM-12 à Amine dans Jira.

### Sous-tâches planifiées

| Sous-tâche Jira | Story | Responsable | Estimé (h) |
| :--- | :--- | :--- | ---: |
| [SCRUM-62](https://medjmalami.atlassian.net/browse/SCRUM-62) · Ajouter les règles et le schéma Zod de tarification dans `src/domain/tarification.ts` | SCRUM-24 | Iyed | 1 |
| [SCRUM-63](https://medjmalami.atlassian.net/browse/SCRUM-63) · Migrer `salle` (tarif horaire et journalier) et mettre à jour `/gestion/salles` | SCRUM-24 | Iyed | 2 |
| [SCRUM-64](https://medjmalami.atlassian.net/browse/SCRUM-64) · Refuser la réservation d’une salle sans tarif et préserver le prix des réservations existantes | SCRUM-24 | Iyed | 1 |
| [SCRUM-65](https://medjmalami.atlassian.net/browse/SCRUM-65) · Automatiser les 4 critères d’acceptation Playwright (US14) | SCRUM-24 | Iyed | 1 |
| [SCRUM-66](https://medjmalami.atlassian.net/browse/SCRUM-66) · Ajouter et tester le calcul détaillé du tarif dans `src/domain/tarification.ts` | SCRUM-11 | Iyed | 2 |
| [SCRUM-67](https://medjmalami.atlassian.net/browse/SCRUM-67) · Migrer `reservation` pour stocker le type de tarif à la confirmation | SCRUM-11 | Iyed | 1 |
| [SCRUM-68](https://medjmalami.atlassian.net/browse/SCRUM-68) · Afficher le prix et le type de tarif dans le récapitulatif de réservation | SCRUM-11 | Iyed | 1 |
| [SCRUM-69](https://medjmalami.atlassian.net/browse/SCRUM-69) · Automatiser les critères et les exemples chiffrés (1 h 30, 4 h, 7 h) (US07) | SCRUM-11 | Iyed | 2 |
| [SCRUM-70](https://medjmalami.atlassian.net/browse/SCRUM-70) · Migrer le statut de paiement sur `reservation` et créer la table `paiement` | SCRUM-12 | Amine | 2 |
| [SCRUM-71](https://medjmalami.atlassian.net/browse/SCRUM-71) · Créer les fonctions serveur de recherche et d’enregistrement de paiement avec numéro de reçu unique | SCRUM-12 | Amine | 3 |
| [SCRUM-72](https://medjmalami.atlassian.net/browse/SCRUM-72) · Construire `/paiements` et le reçu imprimable / téléchargeable en PDF | SCRUM-12 | Amine | 3 |
| [SCRUM-73](https://medjmalami.atlassian.net/browse/SCRUM-73) · Automatiser les 6 critères d’acceptation Playwright (US08) | SCRUM-12 | Amine | 2 |
| [SCRUM-74](https://medjmalami.atlassian.net/browse/SCRUM-74) · Créer le calcul pur du taux d’occupation journalier dans `src/domain/planning.ts` | SCRUM-13 | Amine | 1 |
| [SCRUM-75](https://medjmalami.atlassian.net/browse/SCRUM-75) · Créer la fonction serveur `chargerPlanningJour(date)` regroupée par salle et triée par heure | SCRUM-13 | Amine | 2 |
| [SCRUM-76](https://medjmalami.atlassian.net/browse/SCRUM-76) · Construire `/planning` avec sélecteur de date, salles libres et taux d’occupation | SCRUM-13 | Amine | 2 |
| [SCRUM-77](https://medjmalami.atlassian.net/browse/SCRUM-77) · Automatiser les 5 critères d’acceptation Playwright (US09) | SCRUM-13 | Amine | 1 |
| [SCRUM-78](https://medjmalami.atlassian.net/browse/SCRUM-78) · Créer la fonction serveur `chargerMesReservations()` (« À venir » et « Passées ») | SCRUM-23 | Amine | 1 |
| [SCRUM-79](https://medjmalami.atlassian.net/browse/SCRUM-79) · Construire `/espace-client/reservations` avec prix, statut de paiement et lien reçu | SCRUM-23 | Amine | 2 |
| [SCRUM-80](https://medjmalami.atlassian.net/browse/SCRUM-80) · Relier l’espace client vers `/espace-client/reservations` | SCRUM-23 | Amine | 1 |
| [SCRUM-81](https://medjmalami.atlassian.net/browse/SCRUM-81) · Automatiser les 3 critères d’acceptation Playwright (US13) | SCRUM-23 | Amine | 1 |
| **Total** | | | **32** |

## 2. Conception

- Diagrammes UML (StarUML, `docs/uml/`) : cas d'utilisation, classes, séquence pour ce sprint
- Maquettes (`docs/mockups/`) :

## 3. Implémentation

**Sprint Backlog** (sous-tâches Jira) :

| Tâche | Story | Responsable | Estimé (h) | Réalisé (h) |
| :--- | :--- | :--- | :---: | :---: |
| | | | | |

**Choix techniques** (ADR) :

**Difficultés rencontrées :**

## 4. Tests

**Tests unitaires (Jest) :**

**Tests d'acceptation (Playwright) :**

| Story | Critère | Test | Résultat | Preuve |
| :--- | :--- | :--- | :---: | :--- |
| | | | | |

## Revue du sprint

- Points engagés / réalisés (vélocité) :
- Stories validées par le PO :
- Stories refusées ou reportées (et pourquoi) :
- Burndown : ![burndown](burndown.png)

## Rétrospective

| Membre | À garder | À changer | À essayer |
| :--- | :--- | :--- | :--- |
| | | | |
