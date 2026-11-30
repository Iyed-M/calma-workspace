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

L’écran `/gestion/salles` utilise la session Better Auth de SCRUM-6. Le middleware de la page redirige un visiteur sans session vers la connexion et renvoie 403 si son rôle diffère. Les trois opérations serveur vérifient également le rôle. La migration des salles `0002_salles.sql` s’applique après `0001_auth.sql`.

## Tests

Neuf tests Jest couvrent les règles de saisie et deux vérifient l’affichage et la modification dans l’interface. Un essai sur PostgreSQL 17 a vérifié l’unicité en concurrence. La branche intégrée passe les 19 tests Jest et les 14 tests Playwright. Pour AC5, le test appelle la requête partagée `listerSallesActives()` que SCRUM-8 utilisera dans l’écran de recherche.

### Critères Playwright

| Critère | Vérification | Preuve |
| :--- | :--- | :--- |
| AC1 | Liste avec le nom, le type, la capacité, les équipements et le statut. | [Capture](../../evidence/SCRUM-7/AC1.png) |
| AC2 | Création avec plusieurs équipements, puis refus d’un doublon. | [Capture](../../evidence/SCRUM-7/AC2.png) |
| AC3 | Refus d’une capacité hors limite pour chacun des trois types. | [Capture](../../evidence/SCRUM-7/AC3.png) |
| AC4 | Modification du nom, du type, de la capacité et des équipements, puis rechargement. | [Capture](../../evidence/SCRUM-7/AC4.png) |
| AC5 | Désactivation avec exclusion de la sélection des salles actives, puis réactivation. | [Capture](../../evidence/SCRUM-7/AC5.png) et assertions sur la requête |
| AC6 | Conservation de la salle désactivée et de son identifiant. | [Capture](../../evidence/SCRUM-7/AC6.png) et vérification en base |
| AC7 | Refus de la page et des mutations pour un visiteur anonyme ou un client. | [Capture](../../evidence/SCRUM-7/AC7.png) et statuts HTTP |
