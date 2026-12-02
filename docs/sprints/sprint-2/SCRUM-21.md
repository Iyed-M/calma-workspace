# SCRUM-21 — US11 : Modifier son profil

Sprint 2 · Responsable : Iyed · Relecteur : Amine · PR : #___

## Analyse

User story et critères d'acceptation : voir Jira SCRUM-21 / `backlog.md`.

**Questions posées au PO et réponses :**

Aucune ambiguïté sur les critères d'acceptation.

## Conception

Modèle de données, routes ou server functions, fonctions de `src/domain/` ajoutées ou modifiées (voir `docs/architecture.md`) :

- `src/domain/inscription.ts` : extraction de `champsProfilClient` (`nom`, `prenom`, `telephone`, `profil`) pour partager les règles sans duplication.
- `src/domain/profil.ts` : schéma Zod `profilClientSchema`, types `ProfilClientSaisie` et `ProfilClient`.
- `src/lib/profil.ts` : server functions `chargerProfilClient()` et `modifierProfilClient(saisie)` protégées par `verifierAccesEspace("client")`.
- `src/components/formulaire-profil.tsx` : formulaire prérempli avec `Email` en lecture seule désactivé et message de confirmation (`<output>`).
- `src/routes/espace-client_.profil.tsx` : route autonome `/espace-client/profil` accessible depuis le lien « Mon profil » ajouté à `/espace-client`.

## Implémentation

| Sous-tâche | Responsable | Estimé (h) | Réalisé (h) |
| :--- | :--- | :---: | :---: |
| SCRUM-56 · Réutiliser la validation d’inscription pour les quatre champs modifiables | Iyed | 1 | 0,25 |
| SCRUM-54 · Créer l’écran prérempli et enregistrer le profil du client connecté | Iyed | 2 | 0,25 |
| SCRUM-58 · Vérifier l’email en lecture seule, la confirmation et la persistance | Iyed | 1 | 0,25 |

**Choix techniques :**

- Réutilisation directe de `champsProfilClient` depuis `src/domain/inscription.ts` dans `profilClientSchema` afin de garantir l'unicité des règles de validation.
- Utilisation d'une route autonome TanStack Router (`src/routes/espace-client_.profil.tsx`) pour servir `/espace-client/profil` sans transformer `src/routes/espace-client.tsx` en layout.
- Mise à jour simultanée de `user.name` (`${prenom} ${nom}`) et `updatedAt` lors de l'enregistrement, sans jamais exposer `email` à la mutation.

**Extraits de code à présenter** (fichier:ligne, pourquoi) :

- `src/domain/profil.ts:1-9` : composition de `profilClientSchema` à partir de `champsProfilClient` (partage exact des règles de l'inscription et exclusion de l'email).
- `src/lib/profil.ts:53-98` : `modifierProfilClient` revalide côté serveur avec `profilClientSchema.safeParse` et ne met à jour que `nom`, `prenom`, `telephone`, `profil`, `name` et `updatedAt`.
- `src/components/formulaire-profil.tsx:100-115` : affichage de `Email` avec `readOnly`, `disabled` et `aria-readonly="true"`.

**Difficultés et solutions :**

- L'ajout de `SCRUM-21.spec.ts` entre `SCRUM-10.spec.ts` et `SCRUM-22.spec.ts` a déclenché le rate-limit Better Auth (3 connexions / 10 s) sur `e2e/SCRUM-22.spec.ts`. Ajout de la boucle de réessai sur HTTP 429 dans `e2e/SCRUM-22.spec.ts` (identique à `SCRUM-9`, `SCRUM-10` et `SCRUM-21`).

## Tests

**Tests unitaires :** 7 tests dans `src/domain/profil.test.ts` (97 tests Jest au total sur 11 suites).

| Critère | Test | Résultat | Preuve |
| :--- | :--- | :---: | :--- |
| AC1 | `e2e/SCRUM-21.spec.ts` › AC1 | Réussi | `docs/evidence/SCRUM-21/AC1.png` |
| AC2 | `e2e/SCRUM-21.spec.ts` › AC2 | Réussi | `docs/evidence/SCRUM-21/AC2.png` |
| AC3 | `e2e/SCRUM-21.spec.ts` › AC3 | Réussi | `docs/evidence/SCRUM-21/AC3.png` |
| AC4 | `e2e/SCRUM-21.spec.ts` › AC4 | Réussi | `docs/evidence/SCRUM-21/AC4.png` |
