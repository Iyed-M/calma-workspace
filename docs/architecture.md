# Architecture and shared contracts

Both developers build against this file. Change it only in a PR that says so at the top.

## Data model

### Comptes et sessions (SCRUM-6, SCRUM-5)

Better Auth persiste les comptes et sessions dans `user`, `account`, `session` et `verification`. La migration `0001_auth.sql` crée `user.role` avec `client` par défaut et `user.profil` avec les valeurs `etudiant`, `eleve`, `developpeur` et `entrepreneur`. La migration `0004_gigantic_blindfold.sql` (SCRUM-5) ajoute les colonnes `nom`, `prenom`, `telephone` et `date_naissance` sur `user` (facultatives en base pour préserver les comptes du personnel, obligatoires dans le formulaire d’inscription client).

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
| GET | `/inscription` | Public | SCRUM-5 | Formulaire d’inscription client |

La page `/connexion` redirige vers `/espace-client`, `/gestion/salles`, `/planning` ou `/paiements` selon le rôle. Les pages protégées redirigent les visiteurs sans session vers `/connexion` et répondent 403 si le rôle authentifié diffère.

Les fonctions serveur `chargerGestionSalles`, `enregistrerGestionSalle` et `changerStatutGestionSalle` exigent une session avec le rôle `gerant`. Elles répondent 401 sans session et 403 pour un autre rôle.

La fonction serveur `rechercherSalles` exige une session client. Elle valide la date, le début, la fin et le nombre de personnes avec le même schéma que le formulaire. Elle renvoie les erreurs par champ ou les salles disponibles. La date de référence est calculée dans le fuseau du centre, `Africa/Tunis`.

La fonction serveur `inscrireClient` (SCRUM-5) est publique. Elle revalide les huit champs avec `creerInscriptionSchema(dateDuCentre())`, crée le compte `client` avec mot de passe haché par Better Auth (`hashPassword`), refuse les emails déjà utilisés (« Cet email est déjà utilisé ») et ouvre la session client via `auth.api.signInEmail`. `/api/auth/sign-up/email` reste désactivé (`disableSignUp: true`) pour empêcher toute création publique de compte personnel.

## Domain functions

Rule values and formulas are specified in `backlog.md` (Paramètres du centre, US06, US12, US07). Record each pure function's signature here once it's agreed, since the other developer builds against it.

| Function | Module | Story | Signature |
| :--- | :--- | :--- | :--- |
| `creerRechercheSallesSchema` | `src/domain/disponibilites.ts` | SCRUM-8 | `(aujourdhui: string) → ZodSchema<RechercheSalles>` |
| `creneauxEnConflit` | `src/domain/disponibilites.ts` | SCRUM-8 | `(premier: Creneau, second: Creneau) → boolean` |
| `creneauxSeChevauchent` | `src/domain/disponibilites.ts` | SCRUM-10 | `(premier: Creneau, second: Creneau) → boolean` |
| `filtrerSallesDisponibles` | `src/domain/disponibilites.ts` | SCRUM-8 | `(salles, reservations, recherche: RechercheSalles) → Salle[]` |
| `creerInscriptionSchema` | `src/domain/inscription.ts` | SCRUM-5 | `(aujourdhui: string) → ZodSchema<InscriptionSaisie>` |


## Contrats du Sprint 2

### Données de réservation · Iyed (SCRUM-9)

La migration étend `reservation` avec `client_id` (texte, référence vers `user.id`), `nature`, `nombre_personnes` (entier positif) et `statut`. Une nouvelle réservation créée par l’application renseigne les quatre champs avec l’identité du client connecté et le statut `confirmee`. Les anciens créneaux restent occupés et peuvent avoir `client_id`, `nature` et `nombre_personnes` à NULL. Leur statut est repris à `confirmee` pour la recherche et la détection des conflits. La date et les heures conservent leur représentation locale au centre.

### Confirmation de réservation · Iyed (SCRUM-9) puis Amine (SCRUM-10 et SCRUM-22)

Depuis `/espace-client`, la fonction serveur de mutation `confirmerReservation(demande: ReservationSaisie)` exige une session client. `ReservationSaisie` comprend `salleId`, `date`, `debut`, `fin`, `nature` et `nombrePersonnes`. Le serveur lit l’identité de la session, revalide la saisie et utilise les données actuelles de la salle. Le succès renvoie `{ ok: true, reservationId: string, statut: "confirmee" }`. Un refus renvoie `{ ok: false, erreurs: ErreurReservation[] }`. Chaque erreur comporte un `code`, un `message` en français et, le cas échéant, un `champ` de la demande. Le formulaire affiche le message et rafraîchit les disponibilités après confirmation.

SCRUM-10 verrouille la salle pendant la relecture des réservations confirmées du jour, la validation et l’insertion, dans une transaction PostgreSQL en isolation `READ COMMITTED`. La relecture démarre après l’acquisition du verrou, ce qui lui permet de voir une confirmation concurrente qui vient de se terminer. [ADR 004](adr/004-confirmation-concurrente.md). Un chevauchement renvoie le code `chevauchement` avec « Cette salle est déjà réservée sur ce créneau ».

| Fonction | Module | Responsable | Signature |
| :--- | :--- | :--- | :--- |
| `creerReservationSchema` | `src/domain/reservation.ts` | Iyed / Amine | `(aujourdhui: string, capacite?: number) → ZodSchema<ReservationSaisie>` |
| `validateReservation` | `src/domain/reservation.ts` | Amine | `(demande: ReservationSaisie, salle: { id: string, type: TypeSalle, active: boolean, capacite: number } \| undefined, reservationsConfirmees: readonly Creneau[]) → ErreurReservation[]` |

Le formulaire et le serveur partagent le schéma de saisie. La recherche et la confirmation rejettent les durées hors de l’intervalle inclusif de 30 minutes à 8 heures. La confirmation renvoie alors `duree` avec le champ `fin`.

Le formulaire compare le nombre de personnes à la capacité affichée. Dans la transaction de confirmation, `validateReservation` utilise la capacité actuelle de la salle verrouillée et renvoie `capacite` avec le champ `nombrePersonnes` si elle est dépassée. Elle contrôle aussi les créneaux confirmés de la salle à la date demandée. La recherche et la confirmation réutilisent `creneauxEnConflit` avec un temps tampon de 15 minutes. Un écart strictement inférieur est refusé avec le code `tampon` après le contrôle des chevauchements. Les limites et la granularité de 30 minutes des heures de saisie sont définies dans `src/domain/parametres-centre.ts`.

### Profil client · Iyed (SCRUM-21)

La page `/espace-client/profil` et les fonctions serveur `chargerProfilClient()` et `modifierProfilClient({ nom, prenom, telephone, profil })` exigent une session client. La lecture utilise le compte connecté et charge aussi son email pour l’affichage en lecture seule. La mutation revalide les quatre champs selon les règles de l’inscription et met à jour le compte de la session avec les colonnes existantes de `user`.

## Contrats du Sprint 3

### Tarification des salles · Iyed (SCRUM-24)

La migration `0006_aromatic_daimon_hellstrom.sql` ajoute `tarif_horaire_millimes` et `tarif_journalier_millimes` (entiers en millimes, facultatifs ensemble) sur `salle`, ainsi que `prix_millimes` (entier positif en millimes, facultatif pour les lignes antérieures) sur `reservation`. Les contraintes SQL imposent des montants strictement positifs et `tarif_journalier_millimes < 8 * tarif_horaire_millimes`.

- `src/domain/tarification.ts` exporte `tarifSchema`, `dinarsEnMillimes`, `millimesEnDinars`, `formaterMontantTnd`, `aUnTarif` et `calculerPrixReservation({ debut, fin, tarifHoraireMillimes, tarifJournalierMillimes })`.
- `definirTarifGestionSalle({ id, saisie })` exige le rôle `gerant`, revalide `saisie` avec `tarifSchema` et enregistre les tarifs en millimes sur la salle.
- `filtrerSallesDisponibles` exclut les salles sans tarif et `validateReservation` refuse la confirmation avec le code `tarif-manquant` sur `salleId`.
- `confirmerReservation` calcule et fige `prix_millimes` sur la réservation au moment de l’insertion, de sorte qu’un changement de tarif ultérieur ne modifie pas les réservations existantes.

### Prix de réservation · Iyed (SCRUM-11)

- La migration `0008_mushy_johnny_storm.sql` ajoute l’enum `type_tarif` (`horaire`, `journalier`) et la colonne nullable `reservation.type_tarif`.
- `src/domain/tarification.ts` exporte `typesTarif`, `libellesTypeTarif` et `calculerDetailPrixReservation({ debut, fin, tarifHoraireMillimes, tarifJournalierMillimes })`, qui renvoie `{ prixMillimes, typeTarif }`. `calculerPrixReservation` délègue à cette fonction.
- `confirmerReservation` reçoit `prixAccepte` (montant en millimes et type de tarif affichés). Sous le verrou de la salle, elle compare ces valeurs au tarif courant. En cas d’écart, elle renvoie `nouveauPrix` sans insertion. Sinon, elle enregistre le prix et le type de tarif calculés côté serveur.
- `FormulaireReservation` affiche le prix et le type de tarif (`tarif horaire` ou `tarif journalier`) dans le récapitulatif avant validation. Si le tarif a changé, le formulaire présente le nouveau tarif et demande au client de confirmer à nouveau.

### Paiement et reçu · Amine (SCRUM-12)

- `reservation.statut_paiement` vaut `en_attente` par défaut ou `payee` après encaissement. Les réservations historiques gardent leur prix existant. L’encaissement exige une réservation confirmée avec un client et un prix enregistré.
- `paiement` possède un identifiant UUID, une clé étrangère unique `reservation_id`, un `numero_recu` unique, le `montant_millimes` tiré de la réservation, le `mode_paiement` (`especes | carte_bancaire`), la clé étrangère `agent_id` et `paye_le` avec fuseau horaire. Les colonnes `nom_client`, `nom_salle` et `nom_agent` conservent les noms au moment du paiement.
- `/paiements`, `rechercherPaiements({ nom?, date? })` et `enregistrerPaiement({ reservationId, mode })` exigent le rôle `agent-paiement`. L’enregistrement crée le paiement et passe la réservation à `payee` dans la même transaction.
- `/recus/$paiementId` affiche le reçu imprimable et `GET /api/recus/$paiementId` fournit le PDF en pièce jointe. Ces accès exigent un agent de paiement ou le client propriétaire de la réservation. Les réponses contenant ces données demandent l’absence de mise en cache.

### Planning du jour et mes réservations · Amine (SCRUM-13, SCRUM-23)

- `src/domain/planning.ts` définit `calculerTauxOccupation(heuresReservees: number, heuresOuverture: number): number`.
- La page `/planning?date=AAAA-MM-JJ` et la fonction serveur `chargerPlanningJour({ date?: string })` exigent le rôle `agent-suivi`. En l’absence de date, le serveur prend le jour courant dans le fuseau du centre. La réponse `{ date, salles }` contient les salles actives, même libres, leurs réservations confirmées triées par heure de début, et le taux d’occupation en pourcentage. Les réservations historiques peuvent avoir un client, une nature ou un nombre de personnes non renseigné. Chaque réservation expose `statutPaiement` (`en_attente` ou `payee`), lu dans `reservation.statut_paiement`.

#### Mes réservations · Amine (SCRUM-23)

- La page `/espace-client/reservations` et `chargerMesReservations()` exigent le rôle `client`. La fonction lit les réservations du client connecté et renvoie `{ aVenir, passees }`. Le groupe `aVenir` contient les créneaux dont la fin est encore à venir dans le fuseau du centre, triés par date et heure de début croissantes. Le groupe `passees` contient les créneaux terminés, du plus récent au plus ancien. [ADR 006](adr/006-classement-mes-reservations.md)
- Chaque entrée contient l’identifiant de réservation, le nom de salle, la date, le début et la fin, la nature, le nombre de personnes, le statut, `prixMillimes`, `statutPaiement` et `paiementId` pour consulter le reçu. La nature, le nombre de personnes et le prix peuvent être absents sur les anciennes réservations.
