# ADR 005 — Encaissement et reçu

## Contexte

Deux agents peuvent ouvrir la même réservation avant son encaissement. Le reçu doit conserver les données du paiement après une modification du profil client ou du nom de la salle. Le même reçu doit être consultable, imprimable et téléchargeable.

## Décision

Verrouiller la ligne de la réservation pendant la lecture du prix, la création du paiement et le passage au statut « Payée ». Appliquer une contrainte d’unicité sur le paiement par réservation et sur le numéro du reçu. Dériver le numéro du reçu de l’identifiant de réservation et enregistrer les noms au moment du paiement.

Appliquer la même vérification de session et de propriété pour le reçu HTML et le téléchargement. Partager les champs et leur formatage entre les deux vues. Générer le PDF sur le serveur avec PDFKit et les polices Noto embarquées. [Documentation PDFKit](https://pdfkit.org/docs/text.html)

## Conséquences

Le second encaissement attend la transaction en cours et lit ensuite le statut « Payée ». Après paiement, le modèle conserve le montant, le mode et les noms qui figurent sur le reçu. Le créneau provient de la réservation, qui reste fixe avec les opérations actuelles. Une future modification de créneau devra préserver le créneau du reçu. Une réservation historique sans prix enregistré reste consultable et son encaissement est indisponible.
