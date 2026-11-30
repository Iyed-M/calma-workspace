# ADR 002 — Initialisation des comptes du personnel

## Contexte

Le personnel doit pouvoir se connecter dès l’installation du centre. Chacun des trois rôles a des droits distincts et les identifiants doivent rester propres à l’environnement.

## Décision

`pnpm db:seed` initialise les comptes `gerant@calma.test`, `suivi@calma.test` et `paiement@calma.test`. L’opérateur renseigne leurs mots de passe dans les trois variables `CALMA_*_PASSWORD` de `.env.local`. La commande stocke les hachages Better Auth et conserve les identifiants déjà initialisés. Elle échoue si une adresse existe avec un autre rôle.

La configuration Better Auth réserve la valeur du rôle aux écritures serveur. L’activation de l’inscription publique avec SCRUM-5 reste associée au rôle client.

## Conséquences

Après la migration, chaque environnement où le personnel doit se connecter exécute la commande une fois. Un nouvel appel complète les comptes manquants. Les opérations de gestion des salles, de suivi et de paiement peuvent vérifier `session.user.role` côté serveur.
