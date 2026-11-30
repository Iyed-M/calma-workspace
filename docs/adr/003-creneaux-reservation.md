# ADR 003 — Stockage des créneaux de réservation

## Contexte

SCRUM-8 doit trouver les salles libres et tenir compte des réservations existantes. La création d’une réservation par un client arrive avec SCRUM-9. Le centre travaille avec une date locale et des horaires définis dans le backlog.

## Décision

Créer la table `reservation` avec l’identifiant de la salle, la date locale et les heures de début et de fin. La base stocke la date et les heures séparément, et la recherche compare les créneaux d’une même date en appliquant la règle de temps tampon dans `src/domain/disponibilites.ts`. Le serveur calcule la date courante du centre dans le fuseau `Africa/Tunis`.

## Conséquences

La recherche peut interroger PostgreSQL pour une seule date et suivre le contrat de salles actives de SCRUM-7. SCRUM-9 devra compléter la table pour le parcours de réservation. Le contrôle concurrent lors de l’écriture sera traité par SCRUM-10.
