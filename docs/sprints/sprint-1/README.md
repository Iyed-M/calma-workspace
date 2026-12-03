# Sprint 1 — Comptes, salles et disponibilités

Sprint démarré le 24 novembre 2026. Échéance initiale le 8 décembre 2026. Idriss est Product Owner. Amine et Iyed assurent le développement et partagent les responsabilités de Scrum Master.

## 1. Analyse

Le sprint devait permettre aux clients de créer un compte, de se connecter et de consulter les salles libres, et au gérant de configurer les salles proposées.

| Jira | US | Story | Points | Responsable dans Jira |
| :--- | :--- | :--- | ---: | :--- |
| [SCRUM-5](https://medjmalami.atlassian.net/browse/SCRUM-5) | US01 | En tant que client, je veux créer un compte afin d'utiliser le centre. | 3 | Iyed |
| [SCRUM-6](https://medjmalami.atlassian.net/browse/SCRUM-6) | US02 | En tant qu'utilisateur, je veux me connecter afin d'accéder à mon espace. | 3 | Amine |
| [SCRUM-7](https://medjmalami.atlassian.net/browse/SCRUM-7) | US03 | En tant que gérant, je veux gérer les salles afin de les proposer aux clients. | 5 | Amine |
| [SCRUM-8](https://medjmalami.atlassian.net/browse/SCRUM-8) | US04 | En tant que client, je veux voir les salles libres afin de choisir un créneau. | 5 | Amine |

## 2. Conception

Le compte et la session Better Auth fournissent le rôle utilisé pour protéger les espaces client et gérant. Les données des salles alimentent la recherche de disponibilité. Les créneaux et le temps tampon sont décrits dans le [contrat d’architecture](../../architecture.md).

## 3. Implémentation

### Sprint Backlog

Les heures réalisées correspondent au temps enregistré dans Jira. Un tiret indique une estimation absente dans Jira.

| Tâche | Story | Responsable | Estimé (h) | Temps enregistré (h) |
| :--- | :--- | :--- | ---: | ---: |
| [SCRUM-44](https://medjmalami.atlassian.net/browse/SCRUM-44) · Définir et tester les règles de validation de l’inscription client | SCRUM-5 | Iyed | — | 0,25 |
| [SCRUM-45](https://medjmalami.atlassian.net/browse/SCRUM-45) · Étendre le schéma user et implémenter la fonction serveur d’inscription | SCRUM-5 | Iyed | — | 0 |
| [SCRUM-46](https://medjmalami.atlassian.net/browse/SCRUM-46) · Créer la page /inscription et relier la navigation | SCRUM-5 | Iyed | — | 0 |
| [SCRUM-36](https://medjmalami.atlassian.net/browse/SCRUM-36) · Persister les comptes et les sessions Better Auth | SCRUM-6 | Amine | 3 | 0 |
| [SCRUM-37](https://medjmalami.atlassian.net/browse/SCRUM-37) · Valider les six critères avec Playwright | SCRUM-6 | Amine | 3 | 0 |
| [SCRUM-38](https://medjmalami.atlassian.net/browse/SCRUM-38) · Créer la connexion, la déconnexion et les accès par rôle | SCRUM-6 | Amine | 4 | 0 |
| [SCRUM-39](https://medjmalami.atlassian.net/browse/SCRUM-39) · Initialiser les comptes du personnel | SCRUM-6 | Amine | 2 | 0 |
| [SCRUM-32](https://medjmalami.atlassian.net/browse/SCRUM-32) · Définir et tester les règles de validation des salles | SCRUM-7 | Amine | 2 | 0 |
| [SCRUM-33](https://medjmalami.atlassian.net/browse/SCRUM-33) · Créer l’interface de gestion des salles | SCRUM-7 | Amine | 3 | 0 |
| [SCRUM-34](https://medjmalami.atlassian.net/browse/SCRUM-34) · Valider les critères et préparer les preuves Playwright | SCRUM-7 | Amine | 3 | 0 |
| [SCRUM-35](https://medjmalami.atlassian.net/browse/SCRUM-35) · Persister les salles et intégrer le contrôle d’accès gérant | SCRUM-7 | Amine | 3 | 0 |
| [SCRUM-40](https://medjmalami.atlassian.net/browse/SCRUM-40) · Valider les critères de recherche et les créneaux | SCRUM-8 | Amine | 2 | 0 |
| [SCRUM-41](https://medjmalami.atlassian.net/browse/SCRUM-41) · Relier la recherche aux salles et aux réservations | SCRUM-8 | Amine | 3 | 0 |
| [SCRUM-42](https://medjmalami.atlassian.net/browse/SCRUM-42) · Construire le formulaire et les résultats client | SCRUM-8 | Amine | 3 | 0 |
| [SCRUM-43](https://medjmalami.atlassian.net/browse/SCRUM-43) · Vérifier les six critères et documenter la livraison | SCRUM-8 | Amine | 2 | 0 |

### Choix techniques

- [ADR 001](../../adr/001-stack.md) pour la pile applicative.
- [ADR 002](../../adr/002-comptes-personnel.md) pour l’initialisation des comptes du personnel.
- [ADR 003](../../adr/003-creneaux-reservation.md) pour le stockage des créneaux en date et heures locales.

### Difficultés rencontrées

La recherche dépendait du modèle des salles. Elle a été testée avec le code de la PR de gestion des salles, puis replacée sur `main` après sa fusion. Le port PostgreSQL local était occupé. Les tests de disponibilité ont utilisé une base PostgreSQL 17 neuve sur un port isolé. [Notes SCRUM-8](SCRUM-8.md)

Détail de l’implémentation par story · [SCRUM-5](SCRUM-5.md) · [SCRUM-6](SCRUM-6.md) · [SCRUM-7](SCRUM-7.md) · [SCRUM-8](SCRUM-8.md)

## 4. Tests

- `pnpm test` · 55 tests Jest réussis.
- `pnpm test:e2e` · 26 tests Playwright réussis en CI, dont 25 critères du sprint et le test de la page d’accueil.
- [Exécution CI sur `main` (`1efbcfc`)](https://github.com/Iyed-M/calma-workspace/actions/runs/46518381816)

Iyed a validé les 25 critères le 30 novembre 2026. Les résultats ci-dessous reprennent ses commentaires dans Jira.

| Story | Critère | Test | Résultat | Preuve |
| :--- | :--- | :--- | :--- | :--- |
| SCRUM-5 | AC1 | le formulaire demande les huit champs et les quatre profils | Réussi | [Capture](../../evidence/SCRUM-5/AC1.png) |
| SCRUM-5 | AC2 | un champ manquant ou invalide affiche un message sous le champ et ne crée pas le compte | Réussi | [Capture](../../evidence/SCRUM-5/AC2.png) |
| SCRUM-5 | AC3 | le mot de passe exige 8 caractères, lettre, chiffre et confirmation identique | Réussi | [Capture](../../evidence/SCRUM-5/AC3.png) |
| SCRUM-5 | AC4 | un email déjà utilisé est refusé avec le message attendu | Réussi | [Capture](../../evidence/SCRUM-5/AC4.png) |
| SCRUM-5 | AC5 | le mot de passe est stocké haché et jamais en clair | Réussi | [Validation consignée dans Jira](https://medjmalami.atlassian.net/browse/SCRUM-5?focusedCommentId=10010) |
| SCRUM-5 | AC6 | après une inscription réussie, le client est connecté et redirigé vers son espace client | Réussi | [Capture](../../evidence/SCRUM-5/AC6.png) |
| SCRUM-6 | AC1 | la connexion ouvre l’espace correspondant à chacun des quatre rôles | Réussi | [Capture](../../evidence/SCRUM-6/AC1.png) |
| SCRUM-6 | AC2 | les identifiants invalides affichent le même message | Réussi | [Capture](../../evidence/SCRUM-6/AC2.png) |
| SCRUM-6 | AC3 | un visiteur sans session est redirigé vers la connexion | Réussi | [Capture](../../evidence/SCRUM-6/AC3.png) |
| SCRUM-6 | AC4 | la page et l’API d’un autre rôle renvoient 403 | Réussi | [Validation consignée dans Jira](https://medjmalami.atlassian.net/browse/SCRUM-6?focusedCommentId=10005) |
| SCRUM-6 | AC5 | la déconnexion met fin à la session | Réussi | [Capture](../../evidence/SCRUM-6/AC5.png) |
| SCRUM-6 | AC6 | les comptes du personnel sont initialisés et l’inscription publique est fermée | Réussi | [Validation consignée dans Jira](https://medjmalami.atlassian.net/browse/SCRUM-6?focusedCommentId=10005) |
| SCRUM-7 | AC1 | la liste affiche les informations et le statut des salles | Réussi | [Capture](../../evidence/SCRUM-7/AC1.png) |
| SCRUM-7 | AC2 | la création conserve plusieurs équipements et refuse un nom déjà pris | Réussi | [Capture](../../evidence/SCRUM-7/AC2.png) |
| SCRUM-7 | AC3 | chaque type de salle applique sa limite de capacité | Réussi | [Capture](../../evidence/SCRUM-7/AC3.png) |
| SCRUM-7 | AC4 | les modifications de la salle persistent après rechargement | Réussi | [Capture](../../evidence/SCRUM-7/AC4.png) |
| SCRUM-7 | AC5 | la recherche client exclut la salle inactive et la retrouve après réactivation | Réussi | [Capture](../../evidence/SCRUM-7/AC5.png) |
| SCRUM-7 | AC6 | la désactivation conserve la salle et son identifiant | Réussi | [Capture](../../evidence/SCRUM-7/AC6.png) |
| SCRUM-7 | AC7 | seul le gérant accède à la page et aux opérations serveur | Réussi | [Capture](../../evidence/SCRUM-7/AC7.png) |
| SCRUM-8 | AC1 | le client recherche avec la date, les deux heures et le nombre de personnes | Réussi | [Capture](../../evidence/SCRUM-8/AC1.png) |
| SCRUM-8 | AC2 | seules les salles actives, assez grandes et libres avec le tampon sont retenues | Réussi | [Capture](../../evidence/SCRUM-8/AC2.png) |
| SCRUM-8 | AC3 | chaque résultat affiche le nom, le type, la capacité et les équipements | Réussi | [Capture](../../evidence/SCRUM-8/AC3.png) |
| SCRUM-8 | AC4 | les dates et les heures invalides donnent des messages explicites | Réussi | [Capture](../../evidence/SCRUM-8/AC4.png) |
| SCRUM-8 | AC5 | les heures proposées sont espacées de 30 minutes | Réussi | [Capture](../../evidence/SCRUM-8/AC5.png) |
| SCRUM-8 | AC6 | la recherche affiche un message quand aucune salle ne correspond | Réussi | [Capture](../../evidence/SCRUM-8/AC6.png) |

## Revue du sprint

- 16 points engagés et 16 points terminés. Vélocité de 16 points.
- Quatre stories au statut Done, avec les validations consignées dans Jira. Aucune story refusée ou reportée.

![Burndown du sprint 1 montrant 16 points terminés et 0 point restant](burndown.png)

## Rétrospective

Rétrospective reportée. Les retours d’Amine et d’Iyed restent à recueillir.
