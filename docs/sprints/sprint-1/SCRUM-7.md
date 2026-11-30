# SCRUM-7 — US03 : Gérer les salles

Sprint 1 · Responsable — Amine · Relecteur — Iyed

## Analyse

Les sept critères figurent dans [SCRUM-7](https://medjmalami.atlassian.net/browse/SCRUM-7) et le backlog. Le rôle gérant dépend du contrat d’authentification de [SCRUM-6](https://medjmalami.atlassian.net/browse/SCRUM-6). La recherche de créneaux côté client relève de [SCRUM-8](https://medjmalami.atlassian.net/browse/SCRUM-8).

## Conception

Le formulaire réutilise le schéma Zod du domaine. PostgreSQL impose l’unicité du nom sans distinction de casse, y compris pendant des écritures concurrentes. La désactivation met à jour le statut et conserve l’identifiant. Les champs et la requête pour SCRUM-8 figurent dans [les contrats partagés](../../architecture.md#salle-scrum-7).

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-32 — Définir et tester les règles de validation des salles | Amine | 2 |
| SCRUM-35 — Persister les salles et intégrer le contrôle d’accès gérant | Amine | 3 |
| SCRUM-33 — Créer l’interface de gestion des salles | Amine | 3 |
| SCRUM-34 — Valider les critères et préparer les preuves Playwright | Amine | 3 |

L’écran `/gestion/salles` est relié aux trois opérations serveur. Elles vérifient la session Better Auth et attendent la valeur `gerant` sur `session.user.role`. L’intégration SCRUM-6 doit confirmer cette valeur et fournir un compte gérant pour les scénarios Playwright authentifiés. Après intégration, vérifier l’ordre des migrations et régénérer le journal Drizzle si nécessaire.

## Tests

Neuf tests Jest couvrent les règles de saisie, deux vérifient l’affichage et la modification dans l’interface, et sept vérifient les rôles. Un essai sur PostgreSQL 17 a vérifié la migration, l’unicité en concurrence, la modification, la désactivation et la réactivation. Le scénario Playwright AC7 vérifie le refus de la page sans session.

### Critères Playwright à vérifier après intégration

| Critère | Vérification |
| :--- | :--- |
| AC1 | Le gérant consulte une liste avec le nom, le type, la capacité, les équipements et le statut des salles. |
| AC2 | Le gérant crée une salle avec plusieurs équipements, puis tente de créer un doublon. |
| AC3 | Le gérant essaie les capacités de part et d’autre du seuil de chaque type de salle. |
| AC4 | Le gérant modifie le nom, le type, la capacité et les équipements, puis recharge la liste. |
| AC5 | Le gérant désactive puis réactive une salle. La sélection utilisée par la recherche client exclut puis retrouve la salle. |
| AC6 | L’action de désactivation conserve la salle avec le même identifiant. |
| AC7 | Un visiteur anonyme et un client authentifié se voient refuser la page et ses opérations serveur. |
