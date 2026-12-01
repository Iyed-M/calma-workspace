# Sprint 2 — Réservation et profil client

Du 1er au 8 décembre 2026 · Product Owner : Amine · Scrum Master : Iyed · Développeurs : Amine et Iyed

Ce fichier correspond au chapitre du rapport consacré à ce sprint. Le détail de chaque story se trouvera dans `SCRUM-<n>.md`, dans ce même dossier.

## 1. Analyse

**Objectif du sprint**

Permettre au client de réserver une salle depuis les résultats de recherche et de modifier son profil, tout en garantissant la disponibilité de la salle et le respect des règles du centre.

### Stories retenues

| Jira | US | Story | Points | Responsable |
| :--- | :--- | :--- | ---: | :--- |
| [SCRUM-9](https://medjmalami.atlassian.net/browse/SCRUM-9) | US05 | Réserver une salle | 8 | Iyed |
| [SCRUM-10](https://medjmalami.atlassian.net/browse/SCRUM-10) | US06 | Bloquer les réservations en double | 5 | Amine |
| [SCRUM-22](https://medjmalami.atlassian.net/browse/SCRUM-22) | US12 | Respecter la capacité, la durée et le temps tampon | 5 | Amine |
| [SCRUM-21](https://medjmalami.atlassian.net/browse/SCRUM-21) | US11 | Modifier son profil | 2 | Iyed |
| | | **Total** | **20** | |

Le Sprint 1 s’est terminé à 16 points, sans report. Avec 20 points planifiés, le Sprint 2 dépasse cette vélocité de 4 points. Les trois stories du parcours de réservation totalisent 18 points et sont prioritaires sur le profil. [Revue du Sprint 1](https://github.com/Iyed-M/calma-workspace/pull/6)

### Répartition et contrats partagés

Iyed prend le parcours client et le profil (10 points, 19 h). Il commence par le modèle et le parcours de confirmation de SCRUM-9. Amine prend les règles de réservation et leur application côté serveur (10 points, 19 h). Il prépare les règles et les tests en parallèle. L’ordre de fusion pour la réservation est SCRUM-9, puis SCRUM-10, puis SCRUM-22. SCRUM-21 peut avancer indépendamment.

Iyed définit la migration et la fonction serveur de confirmation. Amine ajoute la transaction verrouillée par salle et branche `validateReservation` sur le même point d’écriture. Iyed est aussi responsable de la page et des fonctions serveur du profil. [Contrats du Sprint 2](../../architecture.md#contrats-du-sprint-2)

Plan validé dans le chat par Amine pour les deux membres avec la réponse « oui ».

### Sous-tâches planifiées

| Sous-tâche Jira | Story | Responsable | Estimé (h) |
| :--- | :--- | :--- | ---: |
| [SCRUM-48](https://medjmalami.atlassian.net/browse/SCRUM-48) · Valider la nature, le mode et la compatibilité avec la salle | SCRUM-9 | Iyed | 3 |
| [SCRUM-49](https://medjmalami.atlassian.net/browse/SCRUM-49) · Migrer la table et enregistrer la réservation confirmée côté serveur | SCRUM-9 | Iyed | 4 |
| [SCRUM-51](https://medjmalami.atlassian.net/browse/SCRUM-51) · Relier la recherche au formulaire, au récapitulatif et à la confirmation | SCRUM-9 | Iyed | 5 |
| [SCRUM-52](https://medjmalami.atlassian.net/browse/SCRUM-52) · Automatiser les six critères et vérifier la mise à jour de la disponibilité | SCRUM-9 | Iyed | 3 |
| [SCRUM-50](https://medjmalami.atlassian.net/browse/SCRUM-50) · Tester le chevauchement et le distinguer du temps tampon | SCRUM-10 | Amine | 2 |
| [SCRUM-53](https://medjmalami.atlassian.net/browse/SCRUM-53) · Verrouiller la salle pendant la relecture, la validation et l’insertion | SCRUM-10 | Amine | 4 |
| [SCRUM-55](https://medjmalami.atlassian.net/browse/SCRUM-55) · Afficher le refus et vérifier le contrôle serveur, la concurrence et l’indépendance des salles | SCRUM-10 | Amine | 4 |
| [SCRUM-56](https://medjmalami.atlassian.net/browse/SCRUM-56) · Réutiliser la validation d’inscription pour les quatre champs modifiables | SCRUM-21 | Iyed | 1 |
| [SCRUM-54](https://medjmalami.atlassian.net/browse/SCRUM-54) · Créer l’écran prérempli et enregistrer le profil du client connecté | SCRUM-21 | Iyed | 2 |
| [SCRUM-58](https://medjmalami.atlassian.net/browse/SCRUM-58) · Vérifier l’email en lecture seule, la confirmation et la persistance | SCRUM-21 | Iyed | 1 |
| [SCRUM-57](https://medjmalami.atlassian.net/browse/SCRUM-57) · Tester les limites de capacité, de durée et de temps tampon | SCRUM-22 | Amine | 2 |
| [SCRUM-59](https://medjmalami.atlassian.net/browse/SCRUM-59) · Ajouter les règles pures avec les paramètres du centre et le calcul de disponibilité | SCRUM-22 | Amine | 2 |
| [SCRUM-60](https://medjmalami.atlassian.net/browse/SCRUM-60) · Appliquer les règles côté serveur et afficher les motifs de refus | SCRUM-22 | Amine | 2 |
| [SCRUM-61](https://medjmalami.atlassian.net/browse/SCRUM-61) · Automatiser les six critères, dont un écart exact de 15 minutes | SCRUM-22 | Amine | 3 |
| **Total** | | | **38** |

## 2. Conception

- Diagrammes UML (StarUML, `docs/uml/`) : cas d'utilisation, classes, séquence pour ce sprint
- Maquettes (`docs/mockups/`) :

## 3. Implémentation

**Sprint Backlog** (temps réalisé à renseigner à la revue)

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
- Burndown :

## Rétrospective

| Membre | À garder | À changer | À essayer |
| :--- | :--- | :--- | :--- |
| | | | |
