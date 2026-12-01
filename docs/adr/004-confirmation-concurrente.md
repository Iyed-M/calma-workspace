# ADR 004 — Verrouillage de la salle à la confirmation

## Contexte

Deux clients peuvent trouver la même salle disponible et confirmer des créneaux qui se chevauchent. La vérification de disponibilité et l’insertion doivent donc être coordonnées côté serveur. Les réservations anciennes, y compris celles sans client associé, occupent déjà des créneaux.

## Décision

Dans `confirmerReservation`, acquérir un verrou PostgreSQL `FOR UPDATE` sur la ligne de la salle, puis relire les créneaux confirmés pour la date demandée. En isolation `READ COMMITTED`, cette deuxième requête voit les réservations validées pendant l’attente du verrou. Appliquer les règles du domaine, puis insérer seulement si la validation accepte la demande. La transaction conserve le verrou jusqu’à sa fin.

## Conséquences

Les confirmations de dates différentes pour une même salle attendent aussi le verrou. Les confirmations de salles différentes utilisent des lignes distinctes. Toute future écriture qui occupe un créneau doit suivre le même protocole. SCRUM-22 pourra étendre la validation dans cette transaction pour le temps tampon et les autres règles.
