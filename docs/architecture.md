# Architecture and shared contracts

Both developers build against this file. Change it only in a PR that says so at the top.

## Data model

### Comptes et sessions (SCRUM-6)

Better Auth persiste les comptes et sessions dans `user`, `account`, `session` et `verification`. La migration `0001_auth.sql` crée `user.role` avec `client` par défaut et `user.profil` avec les valeurs `etudiant`, `eleve`, `developpeur` et `entrepreneur`. Le profil est facultatif dans le socle commun, car les comptes du personnel n’en ont pas. Le futur formulaire client de SCRUM-5 devra exiger ce champ.

Le rôle de la session est disponible dans `session.user.role`. Les valeurs sont `client`, `gerant`, `agent-suivi` et `agent-paiement`. Pour SCRUM-7, le rôle autorisé sur `/gestion/salles` est `gerant`. L’écran de base contient le bouton de déconnexion et sera complété par les fonctions de gestion des salles.

### Salle (SCRUM-7)

La table `salle` contient un identifiant UUID, un nom, un type, une capacité entière, une liste d’équipements et un statut `active` activé par défaut. Les types et équipements proviennent de `src/domain/salle.ts`. Un index impose l’unicité du nom sans distinction de casse. La validation retire les espaces en début et en fin de nom.

La désactivation modifie seulement `salle.active` et conserve l’identifiant pour les futures références des réservations. `listerSallesActives()` fournit à SCRUM-8 les salles éligibles à la recherche, avant le filtrage par capacité et créneau.

### Réservation (SCRUM-8)

La migration `0003_reservations.sql` crée `reservation` avec un UUID, une salle référencée, une date locale et deux heures locales sans fuseau. L’index par date sert à charger les créneaux du jour et la contrainte SQL impose que la fin suive le début. Les lignes représentent les créneaux qui occupent effectivement une salle. SCRUM-9 ajoutera les informations du parcours de réservation et l’écriture depuis l’application.

## API routes

| Method | Route | Role allowed | Story | Request → Response |
| :--- | :--- | :--- | :--- | :--- |
| POST | `/api/auth/sign-in/email` | Public | SCRUM-6 | Email et mot de passe → cookie de session Better Auth |
| POST | `/api/auth/sign-out` | Session authentifiée | SCRUM-6 | Révoque la session |
| GET | `/api/espace/$role` | Rôle de l’espace | SCRUM-6 | Renvoie le nom et le rôle, ou 401 sans session et 403 si le rôle diffère |
| GET | `/espace-client` | Client | SCRUM-8 | Page de recherche des salles et de leurs disponibilités |
| GET | `/gestion/salles` | Gérant | SCRUM-7 | Page de gestion des salles |

La page `/connexion` redirige vers `/espace-client`, `/gestion/salles`, `/planning` ou `/paiements` selon le rôle. Les pages protégées redirigent les visiteurs sans session vers `/connexion` et répondent 403 si le rôle authentifié diffère.

Les fonctions serveur `chargerGestionSalles`, `enregistrerGestionSalle` et `changerStatutGestionSalle` exigent une session avec le rôle `gerant`. Elles répondent 401 sans session et 403 pour un autre rôle.

La fonction serveur `rechercherSalles` exige une session client. Elle valide la date, le début, la fin et le nombre de personnes avec le même schéma que le formulaire. Elle renvoie les erreurs par champ ou les salles disponibles. La date de référence est calculée dans le fuseau du centre, `Africa/Tunis`.

## Domain functions

Rule values and formulas are specified in `backlog.md` (Paramètres du centre, US06, US12, US07). Record each pure function's signature here once it's agreed, since the other developer builds against it.

| Function | Module | Story | Signature |
| :--- | :--- | :--- | :--- |
| `creerRechercheSallesSchema` | `src/domain/disponibilites.ts` | SCRUM-8 | `(aujourdhui: string) → ZodSchema<RechercheSalles>` |
| `creneauxEnConflit` | `src/domain/disponibilites.ts` | SCRUM-8 | `(premier: Creneau, second: Creneau) → boolean` |
| `filtrerSallesDisponibles` | `src/domain/disponibilites.ts` | SCRUM-8 | `(salles, reservations, recherche: RechercheSalles) → Salle[]` |
