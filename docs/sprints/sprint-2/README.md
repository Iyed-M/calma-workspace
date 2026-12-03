# Sprint 2 — Réservation et profil client

Du 1er au 8 décembre 2026 · Product Owner : Idriss · Responsabilités de Scrum Master partagées par Amine et Iyed · Développeurs : Amine et Iyed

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

### Cas d’utilisation du client

```mermaid
flowchart TB
    client["Client connecté"]
    subgraph espace["Espace client"]
        recherche(["Rechercher un créneau disponible"])
        reservation(["Réserver une salle"])
        recapitulatif(["Vérifier le récapitulatif"])
        confirmation(["Confirmer la réservation"])
        profil(["Consulter et modifier son profil"])
    end
    client --> recherche
    recherche --> reservation
    reservation --> recapitulatif
    recapitulatif --> confirmation
    client --> profil
```

Le formulaire de réservation reprend le créneau sélectionné dans les résultats. Dans « Mon profil », le client peut modifier son nom, son prénom, son téléphone et son profil. L’adresse e-mail est affichée en lecture seule.

### Classes du domaine

```mermaid
classDiagram
    direction LR
    class Client {
        +string id
        +string nom
        +string prenom
        +string email
        +string telephone
        +Profil profil
    }
    class Salle {
        +UUID id
        +string nom
        +TypeSalle type
        +int capacite
        +boolean active
    }
    class Reservation["Réservation"] {
        +UUID id
        +NatureReservation nature
        +int nombrePersonnes
        +StatutReservation statut
    }
    class Creneau["Créneau"] {
        +date date
        +time debut
        +time fin
    }
    Client "0..1" -- "0..*" Reservation : effectue
    Salle "1" -- "0..*" Reservation : accueille
    Reservation "1" *-- "1" Creneau : couvre
```

Le créneau est stocké dans la ligne de réservation. Toute réservation créée dans l’espace client est liée au compte connecté. Les créneaux hérités du sprint 1 peuvent exister sans client, nature ni effectif. [Contrats du sprint 2](../../architecture.md#contrats-du-sprint-2)

### Séquence de confirmation d’une réservation

```mermaid
sequenceDiagram
    actor Client
    participant Interface as Espace client
    participant Serveur as Fonctions serveur
    participant Domaine as Domaine réservation
    participant Base as PostgreSQL

    Client->>Interface: Choisir une salle et la nature
    Interface-->>Client: Afficher le récapitulatif
    Client->>Interface: Confirmer
    Interface->>Serveur: confirmerReservation
    Serveur->>Domaine: Valider la saisie et la durée
    Serveur->>Serveur: Vérifier la session client

    alt Session refusée ou saisie invalide
        Serveur-->>Interface: Refuser la demande
        Interface-->>Client: Signaler le refus
    else Session et saisie valides
        Serveur->>Base: Début de transaction et verrou par salle
        opt Salle active
            Serveur->>Base: Relire les créneaux confirmés du jour
            Base-->>Serveur: Créneaux confirmés
        end
        Serveur->>Domaine: validateReservation
        alt Règle enfreinte
            Domaine-->>Serveur: Motifs du refus
            Serveur->>Base: Fin de transaction sans insertion
            Serveur-->>Interface: Renvoyer les erreurs
            Interface-->>Client: Afficher le motif
        else Réservation autorisée
            Domaine-->>Serveur: Validation réussie
            Serveur->>Base: Insérer la réservation confirmée
            Base-->>Serveur: Identifiant de la réservation
            Serveur->>Base: Valider la transaction
            Serveur-->>Interface: Renvoyer la confirmation
            Interface-->>Client: Afficher la confirmation
            Interface->>Serveur: rechercherSalles
        end
    end
```

`validateReservation` vérifie la salle, la nature, la capacité, les chevauchements et le temps tampon. Le verrou impose l’ordre des confirmations concurrentes pour la même salle. La seconde confirmation relit les créneaux après la fin de la première transaction. [ADR 004](../../adr/004-confirmation-concurrente.md)

## 3. Implémentation

### Sprint Backlog

| Sous-tâche | Story | Responsable | Estimé (h) | Saisi dans Jira (h) |
| :--- | :--- | :--- | ---: | ---: |
| [SCRUM-48](https://medjmalami.atlassian.net/browse/SCRUM-48) · Valider la nature, le mode et la compatibilité avec la salle | SCRUM-9 | Iyed | 3 | 0 |
| [SCRUM-49](https://medjmalami.atlassian.net/browse/SCRUM-49) · Migrer la table et enregistrer la réservation confirmée côté serveur | SCRUM-9 | Iyed | 4 | 0 |
| [SCRUM-51](https://medjmalami.atlassian.net/browse/SCRUM-51) · Relier la recherche au formulaire, au récapitulatif et à la confirmation | SCRUM-9 | Iyed | 5 | 0 |
| [SCRUM-52](https://medjmalami.atlassian.net/browse/SCRUM-52) · Automatiser les six critères et vérifier la mise à jour de la disponibilité | SCRUM-9 | Iyed | 3 | 0 |
| [SCRUM-50](https://medjmalami.atlassian.net/browse/SCRUM-50) · Tester le chevauchement et le distinguer du temps tampon | SCRUM-10 | Amine | 2 | 0 |
| [SCRUM-53](https://medjmalami.atlassian.net/browse/SCRUM-53) · Verrouiller la salle pendant la relecture, la validation et l’insertion | SCRUM-10 | Amine | 4 | 0 |
| [SCRUM-55](https://medjmalami.atlassian.net/browse/SCRUM-55) · Afficher le refus et vérifier le contrôle serveur, la concurrence et l’indépendance des salles | SCRUM-10 | Amine | 4 | 0,25 |
| [SCRUM-57](https://medjmalami.atlassian.net/browse/SCRUM-57) · Tester les limites de capacité, de durée et de temps tampon | SCRUM-22 | Amine | 2 | 0 |
| [SCRUM-59](https://medjmalami.atlassian.net/browse/SCRUM-59) · Ajouter les règles pures avec les paramètres du centre et le calcul de disponibilité | SCRUM-22 | Amine | 2 | 0 |
| [SCRUM-60](https://medjmalami.atlassian.net/browse/SCRUM-60) · Appliquer les règles côté serveur et afficher les motifs de refus | SCRUM-22 | Amine | 2 | 0 |
| [SCRUM-61](https://medjmalami.atlassian.net/browse/SCRUM-61) · Automatiser les six critères, dont un écart exact de 15 minutes | SCRUM-22 | Amine | 3 | 0,25 |
| [SCRUM-54](https://medjmalami.atlassian.net/browse/SCRUM-54) · Créer l’écran prérempli et enregistrer le profil du client connecté | SCRUM-21 | Iyed | 2 | 0,25 |
| [SCRUM-56](https://medjmalami.atlassian.net/browse/SCRUM-56) · Réutiliser la validation d’inscription pour les quatre champs modifiables | SCRUM-21 | Iyed | 1 | 0 |
| [SCRUM-58](https://medjmalami.atlassian.net/browse/SCRUM-58) · Vérifier l’email en lecture seule, la confirmation et la persistance | SCRUM-21 | Iyed | 1 | 0 |
| **Total** | | | **38** | **0,75** |

Lors de la collecte, Jira comptabilisait 0,75 h sur les sous-tâches et 3,25 h supplémentaires directement sur les stories. Une valeur de 0 indique une sous-tâche sans saisie dans Jira.

### Choix techniques et difficultés

- Le formulaire de réservation reprend la recherche et présente un récapitulatif. Le message de confirmation utilise l’élément sémantique `<output>` pour satisfaire le contrôle d’accessibilité de Biome. [Notes SCRUM-9](SCRUM-9.md)
- Deux confirmations simultanées pouvaient créer un doublon avant l’ajout du verrou PostgreSQL par salle. La confirmation relit les créneaux sous le verrou, puis vérifie les chevauchements et enregistre la réservation dans la même transaction. [ADR 004](../../adr/004-confirmation-concurrente.md) · [Notes SCRUM-10](SCRUM-10.md)
- La confirmation applique aussi la capacité, la durée et le temps tampon. Pour vérifier exactement 15 minutes d’écart avec une saisie au pas de 30 minutes, Playwright charge des créneaux existants décalés de 15 minutes. [Notes SCRUM-22](SCRUM-22.md)
- Le formulaire de profil partage les règles de l’inscription. Pendant les tests, l’ajout de la suite profil a déclenché la limite de connexions Better Auth et nécessité un réessai sur HTTP 429 dans les tests de réservation. [Notes SCRUM-21](SCRUM-21.md)

## 4. Tests

Sur `main` (`f4f1a90`), `pnpm test --runInBand` a réussi avec 97 tests Jest dans 11 suites. Après migration d’une base PostgreSQL neuve, `pnpm test:e2e` a réussi avec 47 tests Playwright. [CI du même commit](https://github.com/Iyed-M/calma-workspace/actions/runs/46883380429)

Les résultats des 21 critères d’acceptation du sprint sont consignés dans Jira. [SCRUM-9](https://medjmalami.atlassian.net/browse/SCRUM-9) · [SCRUM-10](https://medjmalami.atlassian.net/browse/SCRUM-10) · [SCRUM-22](https://medjmalami.atlassian.net/browse/SCRUM-22) · [SCRUM-21](https://medjmalami.atlassian.net/browse/SCRUM-21)

| Story | Critère | Résultat | Preuve |
| :--- | :--- | :--- | :--- |
| SCRUM-9 | AC1 · Reprise de la recherche et choix de la nature | Réussi | [Test](../../../e2e/SCRUM-9.spec.ts#L138) · [Capture](../../evidence/SCRUM-9/AC1.png) |
| SCRUM-9 | AC2 · Effectif individuel ou de groupe | Réussi | [Test](../../../e2e/SCRUM-9.spec.ts#L166) · [Capture](../../evidence/SCRUM-9/AC2.png) |
| SCRUM-9 | AC3 · Compatibilité entre nature et salle | Réussi | [Test](../../../e2e/SCRUM-9.spec.ts#L193) · [Capture](../../evidence/SCRUM-9/AC3.png) |
| SCRUM-9 | AC4 · Récapitulatif avant confirmation | Réussi | [Test](../../../e2e/SCRUM-9.spec.ts#L216) · [Capture](../../evidence/SCRUM-9/AC4.png) |
| SCRUM-9 | AC5 · Enregistrement et message de confirmation | Réussi | [Test](../../../e2e/SCRUM-9.spec.ts#L236) · [Capture](../../evidence/SCRUM-9/AC5.png) |
| SCRUM-9 | AC6 · Créneau réservé retiré des disponibilités | Réussi | [Test](../../../e2e/SCRUM-9.spec.ts#L268) · [Capture](../../evidence/SCRUM-9/AC6.png) |
| SCRUM-10 | AC1 · Chevauchement partiel refusé dans la même salle. | Réussi | [Test](../../../e2e/SCRUM-10.spec.ts#L169) |
| SCRUM-10 | AC2 · Message de conflit affiché et aucune réservation créée. | Réussi | [Test](../../../e2e/SCRUM-10.spec.ts#L175) · [Capture](../../evidence/SCRUM-10/AC2.png) |
| SCRUM-10 | AC3 · Deux salles différentes acceptent le même créneau. | Réussi | [Test](../../../e2e/SCRUM-10.spec.ts#L186) |
| SCRUM-10 | AC4 · Deux confirmations simultanées produisent une seule réservation. | Réussi | [Test](../../../e2e/SCRUM-10.spec.ts#L194) |
| SCRUM-10 | AC5 · Un appel direct reçoit le même refus. | Réussi | [Test](../../../e2e/SCRUM-10.spec.ts#L213) |
| SCRUM-22 | AC1 · Quatre personnes sont refusées dans une salle de trois places. | Réussi | [Test](../../../e2e/SCRUM-22.spec.ts#L131) · [Capture](../../evidence/SCRUM-22/AC1.png) |
| SCRUM-22 | AC2 · Durées hors limites bloquées. La capture montre le refus au-delà de 8 h et AC6 vérifie aussi le refus côté serveur sous 30 min. | Réussi | [Test](../../../e2e/SCRUM-22.spec.ts#L147) · [Capture](../../evidence/SCRUM-22/AC2.png) |
| SCRUM-22 | AC3 · Écart inférieur à 15 min refusé avant et après le créneau. | Réussi | [Test](../../../e2e/SCRUM-22.spec.ts#L159) · [Capture](../../evidence/SCRUM-22/AC3.png) |
| SCRUM-22 | AC4 · Réservation confirmée avec exactement 15 min d’écart des deux côtés. | Réussi | [Test](../../../e2e/SCRUM-22.spec.ts#L178) · [Capture](../../evidence/SCRUM-22/AC4.png) |
| SCRUM-22 | AC5 · Messages de durée, capacité et temps tampon vérifiés. La capture montre le temps tampon. | Réussi | [Test](../../../e2e/SCRUM-22.spec.ts#L195) · [Capture](../../evidence/SCRUM-22/AC5.png) |
| SCRUM-22 | AC6 · Le serveur refuse les violations de capacité, durée et temps tampon. | Réussi | [Test](../../../e2e/SCRUM-22.spec.ts#L213) |
| SCRUM-21 | AC1 · Informations du client préremplies. | Réussi | [Test](../../../e2e/SCRUM-21.spec.ts#L81) · [Capture](../../evidence/SCRUM-21/AC1.png) |
| SCRUM-21 | AC2 · Règles d’inscription partagées. Le test affiche les erreurs du nom et du téléphone, et AC4 vérifie l’enregistrement des quatre champs. | Réussi | [Test](../../../e2e/SCRUM-21.spec.ts#L103) · [Capture](../../evidence/SCRUM-21/AC2.png) |
| SCRUM-21 | AC3 · Email en lecture seule dans l’interface et inchangé après un appel direct. | Réussi | [Test](../../../e2e/SCRUM-21.spec.ts#L129) · [Capture](../../evidence/SCRUM-21/AC3.png) |
| SCRUM-21 | AC4 · Confirmation affichée et quatre valeurs persistantes après rechargement. | Réussi | [Test](../../../e2e/SCRUM-21.spec.ts#L182) · [Capture](../../evidence/SCRUM-21/AC4.png) |

## Revue du sprint

| Story validée | Points | Date de validation consignée dans Jira |
| :--- | ---: | :--- |
| [SCRUM-9](https://medjmalami.atlassian.net/browse/SCRUM-9) · Réserver une salle | 8 | 1ᵉʳ décembre 2026 |
| [SCRUM-10](https://medjmalami.atlassian.net/browse/SCRUM-10) · Bloquer les réservations en double | 5 | 2 décembre 2026 |
| [SCRUM-22](https://medjmalami.atlassian.net/browse/SCRUM-22) · Respecter la capacité, la durée et le temps tampon | 5 | 2 décembre 2026 |
| [SCRUM-21](https://medjmalami.atlassian.net/browse/SCRUM-21) · Modifier son profil | 2 | 2 décembre 2026 |

**Vélocité de 20 points sur 20 engagés.** Les quatre stories et les 14 sous-tâches sont terminées. Aucune story refusée ou à reporter. Amine a confirmé la clôture anticipée pour l’équipe.

![Burndown Jira du sprint 2 avec 20 points terminés et aucun point restant](burndown.png)

## Rétrospective

Réponse collective transmise par Amine pour le sprint 3, « we don't have anything to update ».
