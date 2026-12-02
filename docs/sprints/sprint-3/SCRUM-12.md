# SCRUM-12 — US08 · Enregistrer un paiement et donner un reçu

Sprint 3 · Responsable Amine · Relecteur Iyed

## Analyse

L’agent de paiement recherche une réservation confirmée, encaisse son montant enregistré en espèces ou par carte et remet un reçu. Le client propriétaire retrouve le reçu dans « Mes réservations ». [Critères Jira](https://medjmalami.atlassian.net/browse/SCRUM-12)

## Conception

La réservation porte le statut de paiement. La table `paiement` conserve les données de l’encaissement et les noms qui figurent sur le reçu. La page `/paiements` appelle les fonctions serveur de recherche et d’enregistrement. Le reçu HTML et le PDF vérifient le même droit d’accès. [Architecture](../../architecture.md#paiement-et-reçu--amine-scrum-12) · [ADR 005](../../adr/005-encaissement-et-recu.md)

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-70 · Migration du statut de paiement et création de la table | Amine | 2 |
| SCRUM-71 · Recherche et enregistrement côté serveur | Amine | 3 |
| SCRUM-72 · Espace de paiement et reçu | Amine | 3 |
| SCRUM-73 · Vérification des six critères Playwright | Amine | 2 |

Le prix est relu sous verrou dans la transaction PostgreSQL. La création du paiement et le changement de statut réussissent ou échouent ensemble. Le scénario AC6 ouvre deux pages avant l’encaissement et vérifie qu’une seule tentative aboutit. [Transaction d’encaissement](../../../src/db/paiements.ts#L72)

Le reçu conserve le nom du client, de la salle et de l’agent au moment du paiement. Le serveur vérifie la propriété du reçu dans la requête SQL pour les clients. [Contrôle d’accès](../../../src/lib/recus.server.ts#L8)

Les réservations historiques sans prix enregistré restent visibles avec un montant non renseigné. La liste client fournit le lien de reçu demandé par AC5. SCRUM-23 complétera la présentation de cette liste. SCRUM-11 précède SCRUM-12 dans l’ordre de fusion du Sprint 3.

## Tests

Les 115 tests Jest et les 57 tests Playwright passent sur une base de test neuve. Les quatre tests Jest de `src/domain/paiement.test.ts` couvrent la recherche et l’encaissement. Playwright vérifie aussi que le client propriétaire peut télécharger le PDF, qu’un autre client reçoit 404 et qu’un visiteur sans session reçoit 401.

| Critère | Test | Preuve |
| :--- | :--- | :--- |
| AC1 | Recherche par nom et par date | [AC1](../../evidence/SCRUM-12/AC1.png) |
| AC2 | Modes de paiement et montant de la réservation | [AC2](../../evidence/SCRUM-12/AC2.png) |
| AC3 | Statut « Payée » après rechargement | [AC3](../../evidence/SCRUM-12/AC3.png) |
| AC4 | Numéro unique et contenu du reçu | [AC4](../../evidence/SCRUM-12/AC4.png) |
| AC5 | Impression, téléchargement et accès du propriétaire depuis « Mes réservations » | [AC5](../../evidence/SCRUM-12/AC5.png) |
| AC6 | Une seule écriture lors de deux encaissements concurrents | [AC6](../../evidence/SCRUM-12/AC6.png) |
