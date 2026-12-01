# SCRUM-10 — US06 Bloquer les réservations en double

Sprint 2 · Responsable Amine · Relecteur Iyed

## Analyse

Les cinq critères sont décrits dans [SCRUM-10](https://medjmalami.atlassian.net/browse/SCRUM-10). La confirmation doit vérifier les réservations confirmées de la salle et de la date demandées, y compris lorsque deux clients soumettent leur demande simultanément.

## Conception

`creneauxSeChevauchent` compare les intervalles d’une même date avec des bornes de fin exclusives. Il utilise le même calcul que la recherche de disponibilités, laquelle applique aussi le temps tampon du centre. [Contrats du Sprint 2](https://github.com/Iyed-M/calma-workspace/pull/7)

## Implémentation

| Sous-tâche | Responsable | Estimé (h) | État |
| :--- | :--- | ---: | :--- |
| SCRUM-50 · Tester le chevauchement et le temps tampon | Amine | 2 | Règle et tests unitaires prêts |
| SCRUM-53 · Verrouiller la salle pendant l’écriture | Amine | 4 | En attente de SCRUM-9 |
| SCRUM-55 · Vérifier le refus, la concurrence et l’indépendance des salles | Amine | 4 | En attente de SCRUM-9 |

Dans `src/domain/disponibilites.ts`, les comparaisons strictes permettent à une réservation de se terminer à l’instant précis où une autre commence, pour la règle de chevauchement. Le temps tampon s’applique lors de la recherche et doit être appliqué lors de la confirmation avec SCRUM-22.

Après la disponibilité de [SCRUM-9](https://medjmalami.atlassian.net/browse/SCRUM-9), intégrer la règle à `confirmerReservation`. Dans une seule transaction, verrouiller la ligne de la salle avant de relire les créneaux confirmés, puis valider et insérer. Vérifier que le formulaire affiche le message retourné en cas de refus.

## Tests

Les dix cas de `src/domain/chevauchement.test.ts` échouaient avant l’ajout de la règle et passent ensuite. La suite Jest complète compte 65 tests réussis. Biome et TypeScript passent également.

| Critère | Scénario Playwright à implémenter | Preuve prévue |
| :--- | :--- | :--- |
| AC1 · Refus du chevauchement partiel | Soumettre un créneau qui recouvre partiellement une réservation confirmée de la salle et vérifier le refus | Réponse de la fonction serveur |
| AC2 · Message et absence d’écriture | Afficher le récapitulatif, créer un conflit avant la confirmation, vérifier le texte exact et compter les réservations | `docs/evidence/SCRUM-10/AC2.png` et comptage en base |
| AC3 · Salles différentes | Confirmer le même créneau dans deux salles et vérifier les deux écritures | Réponses de la fonction serveur et comptage en base |
| AC4 · Confirmations simultanées | Envoyer deux confirmations concurrentes depuis des sessions client distinctes et vérifier un succès, un refus et une seule écriture | Réponses et comptage en base |
| AC5 · Contrôle côté serveur | Appeler directement la fonction serveur depuis une session client avec un créneau déjà confirmé et vérifier le refus sans écriture supplémentaire | Réponse et comptage en base |
