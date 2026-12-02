# SCRUM-13 — US09 : Voir le planning du jour

Sprint 3 · Responsable Amine · Relecteur Iyed

## Analyse

L’agent de suivi consulte les réservations confirmées regroupées par salle pour une journée. La première visite affiche le jour courant à Tunis. Les cinq critères sont détaillés dans [SCRUM-13](https://medjmalami.atlassian.net/browse/SCRUM-13).

## Conception

La page `/planning` transmet la date sélectionnée dans l’URL. `chargerPlanningJour` contrôle le rôle et valide la date avant de charger les salles actives et les réservations confirmées. Une jointure conserve les salles libres et les créneaux historiques dont les informations client sont absentes. Le calcul d’occupation divise les durées réservées par l’amplitude d’ouverture du centre. [Contrats du Sprint 3](../../architecture.md#planning-du-jour-et-mes-réservations--amine-scrum-13-scrum-23)

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-74 · Calculer le taux d’occupation | Amine | 1 |
| SCRUM-75 · Charger et regrouper le planning | Amine | 2 |
| SCRUM-76 · Construire la vue et le sélecteur de date | Amine | 2 |
| SCRUM-77 · Automatiser les critères Playwright | Amine | 1 |

Le taux est calculé à partir des durées des réservations. Le temps tampon sert à la validation des créneaux et reste hors du numérateur. Les heures d’ouverture viennent de `src/domain/parametres-centre.ts`.

**Extraits à présenter**

- `src/lib/planning.ts:45` · La jointure applique la date aux réservations et conserve ainsi les salles libres.
- `src/domain/planning.ts:9` · La formule exprime le rapport entre heures réservées et heures d’ouverture en pourcentage.
- `src/routes/planning.tsx:31` · La page affiche le jour consulté en toutes lettres à partir de la date chargée.

**Reste à faire**

Après la fusion de SCRUM-12, sélectionner `reservation.statutPaiement`, afficher « En attente » et « Payée », compléter AC2 avec les deux statuts et produire sa capture. Relancer les vérifications et ouvrir la PR après validation des cinq critères.

## Tests

Deux tests Jest couvrent le calcul d’un pourcentage et le cas d’une salle libre.
Biome, TypeScript et les 113 tests Jest passent. La suite Playwright a passé ses 56 tests sur la base de test isolée. Les cinq scénarios de la story ont été relancés après l’ajout de la date en toutes lettres. Le scénario AC2 couvre les champs disponibles à ce stade.

| Critère | Scénario Playwright | Preuve |
| :--- | :--- | :--- |
| AC1 | Jour courant, regroupement, tri et ancien créneau | [AC1.png](../../evidence/SCRUM-13/AC1.png) |
| AC2 | Créneau, client, nature et effectif vérifiés, statut de paiement à intégrer | En attente de SCRUM-12 |
| AC3 | Changement de date et actualisation des réservations | [AC3.png](../../evidence/SCRUM-13/AC3.png) |
| AC4 | Libellé « Libre toute la journée » dans la salle sans créneau | [AC4.png](../../evidence/SCRUM-13/AC4.png) |
| AC5 | Pourcentages de 25 %, 3,6 % et 0 % à partir des créneaux | [AC5.png](../../evidence/SCRUM-13/AC5.png) |
