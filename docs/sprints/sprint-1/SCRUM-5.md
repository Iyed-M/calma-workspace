# SCRUM-5 — US01 : Créer un compte client

Sprint 1 · Responsable : Iyed · Relecteur : medjmalami · PR : #5

## Analyse

User story et critères d'acceptation : voir Jira SCRUM-5 / `backlog.md`.

**Questions posées au PO et réponses :** aucune ambiguïté ; les huit champs, les quatre profils, la règle de mot de passe (≥ 8 caractères, lettre + chiffre, confirmation), le message d’email déjà utilisé et la connexion automatique vers `/espace-client` sont spécifiés.

## Conception

- **Modèle de données** : migration `drizzle/0004_gigantic_blindfold.sql` ajoutant `nom`, `prenom`, `telephone` et `date_naissance` sur `user` (facultatives en base pour les comptes du personnel).
- **Domaine** : `src/domain/inscription.ts` (`creerInscriptionSchema(aujourdhui)`, `libellesProfil`, `messageEmailDejaUtilise`).
- **Serveur & route** : `/inscription` (`src/routes/inscription.tsx`), `inscrireClient` (`src/lib/inscription.ts`) et `creerCompteClient` (`src/db/inscription.ts`).

## Implémentation

| Sous-tâche | Responsable | Estimé (h) | Réalisé (h) |
| :--- | :--- | :---: | :---: |
| SCRUM-44 — Définir et tester les règles de validation de l’inscription client | Iyed | 2 | 0,25 |
| SCRUM-45 — Étendre le schéma user et implémenter la fonction serveur d’inscription | Iyed | 2 | 0,25 |
| SCRUM-46 — Créer la page `/inscription` et relier la navigation | Iyed | 2 | 0,25 |
| SCRUM-47 — Écrire les tests Playwright AC1–AC6 et documenter la livraison | Iyed | 1 | 0,25 |

**Choix techniques :** Better Auth conserve `disableSignUp: true` sur `/api/auth/sign-up/email` afin de préserver la fermeture de l’inscription publique des rôles du personnel (SCRUM-6 AC6). L’inscription client passe par la server function `inscrireClient`, qui hache le mot de passe avec `hashPassword` (`better-auth/crypto`) et ouvre la session via `auth.api.signInEmail`.

**Extraits de code à présenter :**
- `src/domain/inscription.ts:12-49` — schéma Zod partagé entre le formulaire et le serveur.
- `src/db/inscription.ts:10-46` — transaction `user` + `account` avec hachage et détection de doublon SQL `23505`.
- `src/lib/inscription.ts:11-36` — revalidation serveur et ouverture automatique de session.

**Difficultés et solutions :** `/api/auth/sign-up/email` étant désactivé par SCRUM-6, la création du compte client et l’ouverture de session ont été orchestrées côté serveur dans `inscrireClient` tout en réutilisant `hashPassword` et `auth.api.signInEmail`.

## Tests

**Tests unitaires :** 16 nouveaux tests Jest (`14` dans `src/domain/inscription.test.ts`, `2` dans `src/components/formulaire-inscription.test.tsx`), `55/55` tests Jest au total.

| Critère | Test | Résultat | Preuve |
| :--- | :--- | :---: | :--- |
| AC1 | `e2e/SCRUM-5.spec.ts` › AC1 | Réussi | `docs/evidence/SCRUM-5/AC1.png` |
| AC2 | `e2e/SCRUM-5.spec.ts` › AC2 | Réussi | `docs/evidence/SCRUM-5/AC2.png` |
| AC3 | `e2e/SCRUM-5.spec.ts` › AC3 | Réussi | `docs/evidence/SCRUM-5/AC3.png` |
| AC4 | `e2e/SCRUM-5.spec.ts` › AC4 | Réussi | `docs/evidence/SCRUM-5/AC4.png` |
| AC5 | `e2e/SCRUM-5.spec.ts` › AC5 | Réussi | Vérification en base (`verifyPassword`) |
| AC6 | `e2e/SCRUM-5.spec.ts` › AC6 | Réussi | `docs/evidence/SCRUM-5/AC6.png` |
