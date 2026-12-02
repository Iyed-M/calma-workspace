# ADR 006 — Classement de mes réservations

## Contexte

Les créneaux sont enregistrés avec une date et des heures civiles du centre. La page « Mes réservations » distingue les créneaux à venir des créneaux passés, y compris pour une réservation du jour.

## Décision

Le serveur classe les réservations selon l’heure de fin du créneau dans le fuseau du centre. Un créneau rejoint « Passées » à son heure de fin. Les deux listes sont triées par date et heure de début, par ordre croissant pour « À venir » et décroissant pour « Passées ».

## Conséquences

Un créneau en cours reste visible dans « À venir » jusqu’à sa fin. Le classement est le même pour tous les clients, quel que soit le fuseau horaire de leur appareil. La fonction de classement reçoit l’instant en paramètre pour permettre de tester les limites horaires.
