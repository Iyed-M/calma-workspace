# SCRUM-6 — US02 : Se connecter

Sprint 1 · Responsable — Amine · Relecteur — Iyed

## Analyse

Les quatre rôles partagent un formulaire de connexion et rejoignent chacun un espace protégé. Les pages de suivi et de paiement servent de destinations jusqu’à leurs stories respectives. La gestion des salles sera complétée dans SCRUM-7 et le formulaire d’inscription client dans SCRUM-5.

## Conception

Better Auth persiste les comptes et sessions sur PostgreSQL. Le rôle est lu depuis la session lors des contrôles d’accès. Le formulaire et la validation Better Auth partagent `connexionSchema`. Voir les [contrats partagés](../../architecture.md#comptes-et-sessions-scrum-6) et la [décision sur les comptes initiaux](../../adr/002-comptes-personnel.md).

## Implémentation

| Sous-tâche | Responsable | Estimé (h) |
| :--- | :--- | ---: |
| SCRUM-36 — Persister les comptes et les sessions Better Auth | Amine | 3 |
| SCRUM-38 — Créer la connexion, la déconnexion et les accès par rôle | Amine | 4 |
| SCRUM-39 — Initialiser les comptes du personnel | Amine | 2 |
| SCRUM-37 — Valider les six critères avec Playwright | Amine | 3 |

- `src/lib/acces-espace.server.ts:7` distingue session absente et rôle interdit avant de servir la page.
- `src/lib/auth.ts:11` valide la connexion et réserve l’écriture du rôle au serveur.
- `src/db/personnel.ts:14` crée les comptes et leurs identifiants dans une transaction.

## Tests

Six des huit tests Jest couvrent les destinations et la validation du formulaire. Les six scénarios SCRUM-6 et le test d’accueil passent dans Chromium sur PostgreSQL 17. Les connexions successives de la suite atteignent parfois la limite par défaut de Better Auth. Le test attend alors le délai renvoyé par le serveur avant de réessayer.

| Critère | Vérification | Preuve |
| :--- | :--- | :--- |
| AC1 | Connexion avec les quatre rôles et vérification de chaque destination | `docs/evidence/SCRUM-6/AC1.png` |
| AC2 | Même message pour un mot de passe invalide et une adresse inconnue | `docs/evidence/SCRUM-6/AC2.png` |
| AC3 | Redirection d’un visiteur sans session vers la connexion | `docs/evidence/SCRUM-6/AC3.png` |
| AC4 | Réponses HTTP 403 sur les pages et les API d’autres rôles | Assertion Playwright sur les statuts |
| AC5 | Connexion, déconnexion, puis refus de l’accès avec l’ancien cookie | `docs/evidence/SCRUM-6/AC5.png` |
| AC6 | Connexion des trois comptes initiaux et refus de l’inscription publique | Assertions Playwright sur les réponses |
