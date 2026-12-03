# Sprint 3 — Tarification, paiement et suivi de l’occupation

Dates : 2026-12-02 → 2026-12-16 · PO : Idriss · Responsabilités de Scrum Master partagées par Amine et Iyed · Développeurs : Amine et Iyed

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

Le Sprint Backlog reprend les estimations initiales et les worklogs enregistrés sur les sous-tâches Jira.

| Sous-tâche | Story | Responsable | Estimé (h) | Journalisé (h) |
| :--- | :--- | :--- | ---: | ---: |
| [SCRUM-62](https://medjmalami.atlassian.net/browse/SCRUM-62) · Ajouter les règles et le schéma Zod de tarification dans src/domain/tarification.ts | SCRUM-24 | Iyed | 1 | — |
| [SCRUM-63](https://medjmalami.atlassian.net/browse/SCRUM-63) · Migrer salle (tarif horaire et journalier) et mettre à jour /gestion/salles | SCRUM-24 | Iyed | 2 | — |
| [SCRUM-64](https://medjmalami.atlassian.net/browse/SCRUM-64) · Refuser la réservation d'une salle sans tarif et préserver le prix des réservations existantes | SCRUM-24 | Iyed | 1 | — |
| [SCRUM-65](https://medjmalami.atlassian.net/browse/SCRUM-65) · Automatiser les 4 critères d'acceptation Playwright (US14) | SCRUM-24 | Iyed | 1 | — |
| [SCRUM-66](https://medjmalami.atlassian.net/browse/SCRUM-66) · Implémenter et tester calculerPrixReservation dans src/domain/tarification.ts | SCRUM-11 | Iyed | 2 | — |
| [SCRUM-67](https://medjmalami.atlassian.net/browse/SCRUM-67) · Migrer reservation pour stocker le prix et le type de tarif à la confirmation | SCRUM-11 | Iyed | 1 | — |
| [SCRUM-68](https://medjmalami.atlassian.net/browse/SCRUM-68) · Afficher le prix et le type de tarif dans le récapitulatif de réservation | SCRUM-11 | Iyed | 1 | — |
| [SCRUM-69](https://medjmalami.atlassian.net/browse/SCRUM-69) · Automatiser les critères et les exemples chiffrés (1 h 30, 4 h, 7 h) (US07) | SCRUM-11 | Iyed | 2 | — |
| [SCRUM-70](https://medjmalami.atlassian.net/browse/SCRUM-70) · Migrer le statut de paiement sur reservation et créer la table paiement | SCRUM-12 | Amine | 2 | — |
| [SCRUM-71](https://medjmalami.atlassian.net/browse/SCRUM-71) · Créer les fonctions serveur de recherche et d'enregistrement de paiement avec numéro de reçu unique | SCRUM-12 | Amine | 3 | — |
| [SCRUM-72](https://medjmalami.atlassian.net/browse/SCRUM-72) · Construire /paiements et le reçu imprimable / téléchargeable en PDF | SCRUM-12 | Amine | 3 | — |
| [SCRUM-73](https://medjmalami.atlassian.net/browse/SCRUM-73) · Automatiser les 6 critères d'acceptation Playwright (US08) | SCRUM-12 | Amine | 2 | — |
| [SCRUM-74](https://medjmalami.atlassian.net/browse/SCRUM-74) · Créer le calcul pur du taux d'occupation journalier dans src/domain/planning.ts | SCRUM-13 | Amine | 1 | — |
| [SCRUM-75](https://medjmalami.atlassian.net/browse/SCRUM-75) · Créer la fonction serveur chargerPlanningJour(date) regroupée par salle et triée par heure | SCRUM-13 | Amine | 2 | — |
| [SCRUM-76](https://medjmalami.atlassian.net/browse/SCRUM-76) · Construire /planning avec sélecteur de date, salles libres et taux d'occupation | SCRUM-13 | Amine | 2 | — |
| [SCRUM-77](https://medjmalami.atlassian.net/browse/SCRUM-77) · Automatiser les 5 critères d'acceptation Playwright (US09) | SCRUM-13 | Amine | 1 | 0,25 |
| [SCRUM-78](https://medjmalami.atlassian.net/browse/SCRUM-78) · Créer la fonction serveur chargerMesReservations() (« À venir » et « Passées ») | SCRUM-23 | Amine | 1 | — |
| [SCRUM-79](https://medjmalami.atlassian.net/browse/SCRUM-79) · Construire /espace-client/reservations avec prix, statut de paiement et lien reçu | SCRUM-23 | Amine | 2 | — |
| [SCRUM-80](https://medjmalami.atlassian.net/browse/SCRUM-80) · Relier l'espace client vers /espace-client/reservations | SCRUM-23 | Amine | 1 | — |
| [SCRUM-81](https://medjmalami.atlassian.net/browse/SCRUM-81) · Automatiser les 3 critères d'acceptation Playwright (US13) | SCRUM-23 | Amine | 1 | 0,25 |
| **Total** | | | **32** | **0,5** |

Un tiret indique l’absence de worklog sur la sous-tâche. Jira comptabilise séparément **3 h** directement sur les stories, réparties entre SCRUM-11 (0,5 h), SCRUM-12 (0,33 h), SCRUM-13 (0,83 h), SCRUM-23 (0,33 h), SCRUM-24 (1 h). À la collecte, les sous-tâches SCRUM-66 à SCRUM-69 étaient encore « To Do » dans Jira. Leur story SCRUM-11 a été validée par le PO.

### Choix techniques

- Les tarifs et les prix sont stockés en millimes. Le montant et le type de tarif sont figés à la confirmation de la réservation. [Tarifs des salles](SCRUM-24.md) · [Calcul du prix](SCRUM-11.md)
- L’encaissement enregistre le paiement et change le statut de la réservation dans une même transaction PostgreSQL. Le reçu conserve les données de l’encaissement au moment de son émission. [ADR 005](../../adr/005-encaissement-et-recu.md)
- « Mes réservations » classe les créneaux à partir de leur heure de fin dans le fuseau du centre. [ADR 006](../../adr/006-classement-mes-reservations.md)

### Difficultés rencontrées

- Les fixtures Playwright des sprints précédents créaient des salles sans tarif. Elles ont été complétées pour respecter les nouvelles règles de réservation. [SCRUM-24](SCRUM-24.md)
- La première génération Drizzle omettait la création du type PostgreSQL `type_tarif`. La réexportation du type dans le schéma et la régénération ont corrigé la migration. [SCRUM-11](SCRUM-11.md)
- L’intégration du statut de paiement au planning dépendait de la migration SCRUM-12. Après sa fusion, la requête et l’affichage ont été complétés pour couvrir « En attente » et « Payée ». [SCRUM-13](SCRUM-13.md)
- Les réservations historiques peuvent avoir des données absentes. La liste du client conserve ces réservations et indique les valeurs manquantes. [SCRUM-23](SCRUM-23.md)
- Deux encaissements pouvaient viser la même réservation. Le test ouvre deux pages avant l’encaissement et vérifie qu’une seule tentative est enregistrée. [SCRUM-12](SCRUM-12.md)

## 4. Tests

Sur `main` (`2e0afc1`) :

- **Jest** · 125 tests réussis sur 15 suites.
- **Playwright** · 71 scénarios réussis sur une base PostgreSQL vierge et isolée. L’exécution locale utilise Chrome système avec la configuration du projet.
- La [CI de ce commit](https://github.com/Iyed-M/calma-workspace/actions/runs/47147992892) est verte.

Les commentaires Jira signés par Iyed les 2 et 3 décembre 2026 documentent les résultats des 23 critères du sprint. [SCRUM-24](https://medjmalami.atlassian.net/browse/SCRUM-24?focusedCommentId=10025) · [SCRUM-11](https://medjmalami.atlassian.net/browse/SCRUM-11?focusedCommentId=10037) · [SCRUM-12](https://medjmalami.atlassian.net/browse/SCRUM-12?focusedCommentId=10033) · [SCRUM-13](https://medjmalami.atlassian.net/browse/SCRUM-13?focusedCommentId=10034) · [SCRUM-23](https://medjmalami.atlassian.net/browse/SCRUM-23?focusedCommentId=10035)

| Story | Critère | Test | Résultat consigné | Preuve |
| :--- | :--- | :--- | :---: | :--- |
| SCRUM-24 | AC1 · Tarifs horaire et journalier strictement positifs en TND | [AC1](../../../e2e/SCRUM-24.spec.ts) | Validé | [Capture](../../evidence/SCRUM-24/AC1.png) |
| SCRUM-24 | AC2 · Tarif journalier inférieur à 8 × le tarif horaire | [AC2](../../../e2e/SCRUM-24.spec.ts) | Validé | [Capture](../../evidence/SCRUM-24/AC2.png) |
| SCRUM-24 | AC3 · Salle sans tarif indisponible à la réservation | [AC3](../../../e2e/SCRUM-24.spec.ts) | Validé | [Capture](../../evidence/SCRUM-24/AC3.png) |
| SCRUM-24 | AC4 · Prix enregistré conservé après un changement de tarif | [AC4](../../../e2e/SCRUM-24.spec.ts) | Validé | [Capture](../../evidence/SCRUM-24/AC4.png) |
| SCRUM-11 | AC1 · Minimum entre prix horaire et journalier par tranches de 30 min | [AC1](../../../e2e/SCRUM-11.spec.ts) | Validé | [Capture](../../evidence/SCRUM-11/AC1.png) |
| SCRUM-11 | AC2 · Prix et type de tarif dans le récapitulatif | [AC2](../../../e2e/SCRUM-11.spec.ts) | Validé | [Capture](../../evidence/SCRUM-11/AC2.png) |
| SCRUM-11 | AC3 · Prix enregistré lors de la validation | [AC3](../../../e2e/SCRUM-11.spec.ts) | Validé | [Capture](../../evidence/SCRUM-11/AC3.png) |
| SCRUM-11 | AC4 · Prix affiché dans « Mes réservations » | [AC4](../../../e2e/SCRUM-11.spec.ts) | Validé | [Capture](../../evidence/SCRUM-11/AC4.png) |
| SCRUM-11 | AC5 · Exemples à 5 TND/h et 30 TND/j pour 1 h 30, 4 h et 7 h | [AC5](../../../e2e/SCRUM-11.spec.ts) | Validé | [Capture](../../evidence/SCRUM-11/AC5.png) |
| SCRUM-12 | AC1 · Recherche par nom de client ou par date | [AC1](../../../e2e/SCRUM-12.spec.ts) | Validé | [Capture](../../evidence/SCRUM-12/AC1.png) |
| SCRUM-12 | AC2 · Espèces ou carte et montant repris de la réservation | [AC2](../../../e2e/SCRUM-12.spec.ts) | Validé | [Capture](../../evidence/SCRUM-12/AC2.png) |
| SCRUM-12 | AC3 · Statut « Payée » après enregistrement | [AC3](../../../e2e/SCRUM-12.spec.ts) | Validé | [Capture](../../evidence/SCRUM-12/AC3.png) |
| SCRUM-12 | AC4 · Numéro unique et contenu complet du reçu | [AC4](../../../e2e/SCRUM-12.spec.ts) | Validé | [Capture](../../evidence/SCRUM-12/AC4.png) |
| SCRUM-12 | AC5 · Impression, téléchargement PDF et accès depuis « Mes réservations » | [AC5](../../../e2e/SCRUM-12.spec.ts) | Validé | [Capture](../../evidence/SCRUM-12/AC5.png) |
| SCRUM-12 | AC6 · Double encaissement refusé | [AC6](../../../e2e/SCRUM-12.spec.ts) | Validé | [Capture](../../evidence/SCRUM-12/AC6.png) |
| SCRUM-13 | AC1 · Réservations confirmées du jour regroupées par salle et triées par heure | [AC1](../../../e2e/SCRUM-13.spec.ts) | Validé | [Capture](../../evidence/SCRUM-13/AC1.png) |
| SCRUM-13 | AC2 · Créneau, client, nature, effectif et statut de paiement | [AC2](../../../e2e/SCRUM-13.spec.ts) | Validé | [Capture](../../evidence/SCRUM-13/AC2.png) |
| SCRUM-13 | AC3 · Choix d’une autre date | [AC3](../../../e2e/SCRUM-13.spec.ts) | Validé | [Capture](../../evidence/SCRUM-13/AC3.png) |
| SCRUM-13 | AC4 · Salles libres signalées sur la journée | [AC4](../../../e2e/SCRUM-13.spec.ts) | Validé | [Capture](../../evidence/SCRUM-13/AC4.png) |
| SCRUM-13 | AC5 · Taux d’occupation quotidien par salle | [AC5](../../../e2e/SCRUM-13.spec.ts) | Validé | [Capture](../../evidence/SCRUM-13/AC5.png) |
| SCRUM-23 | AC1 · Réservations limitées au client connecté | [AC1](../../../e2e/SCRUM-23.spec.ts) | Validé | [Capture](../../evidence/SCRUM-23/AC1.png) |
| SCRUM-23 | AC2 · Groupes « À venir » et « Passées » et tri des prochaines réservations | [AC2](../../../e2e/SCRUM-23.spec.ts) | Validé | [Capture](../../evidence/SCRUM-23/AC2.png) |
| SCRUM-23 | AC3 · Détail de la réservation, prix et statuts | [AC3](../../../e2e/SCRUM-23.spec.ts) | Validé | [Capture](../../evidence/SCRUM-23/AC3.png) |

## Revue du sprint

- **Vélocité de 15 points** sur 15 points engagés.
- **Cinq stories au statut Done**, avec les résultats de validation consignés par Iyed dans Jira. Tarifs des salles (SCRUM-24), prix de la réservation (SCRUM-11), paiement et reçu (SCRUM-12), planning du jour (SCRUM-13) et mes réservations (SCRUM-23).
- **Aucune story refusée ou reportée.**

![Burndown Jira du sprint 3](burndown.png)

## Rétrospective

| Membre | À garder | À changer | À essayer |
| :--- | :--- | :--- | :--- |
| Amine | — | Revoir les clôtures anticipées. Les sprints 1 et 2 ont été clôturés avant la date prévue, et le sprint 3 a atteint son objectif avant son échéance. | Après le sprint 1, augmenter l’engagement du sprint suivant pour mieux utiliser la capacité de l’équipe. L’engagement est passé de 16 points au sprint 1 à 20 au sprint 2. Les 20 points ont été livrés. |
| Iyed | Séparation du domaine pur (`src/domain/tarification.ts`) et stockage des montants en millimes (`integer`), qui ont facilité les tests unitaires avant l’intégration UI et E2E. | Mettre à jour le statut des sous-tâches Jira (`SCRUM-66` à `SCRUM-69` restées « To Do ») et journaliser les worklogs sur les sous-tâches plutôt que sur les stories. | Vérifier les exports d’enums PostgreSQL dans `src/db/schema.ts` avant `pnpm db:generate`, et adapter dès le départ les fixtures E2E existantes lors de l’ajout d’une nouvelle contrainte métier. |
