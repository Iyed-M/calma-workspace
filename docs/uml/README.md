# Conception des trois sprints

Les diagrammes décrivent les fonctionnalités livrées à la fin de chaque sprint. Les classes montrent les données utiles aux parcours présentés. Les maquettes ont été reconstituées à partir des stories et de l’application avec des données fictives.

## Figures pour le rapport

| Chapitre | Cas d’utilisation | Classes | Séquence | Maquettes |
| :--- | :--- | :--- | :--- | :--- |
| Sprint 1 · Comptes, salles et disponibilités | [SVG](sprint-1/cas-utilisation.svg) | [SVG](sprint-1/classes.svg) | [Recherche de salles](sprint-1/sequence.svg) · [Vue interactive](sprint-1/sequence-interactive.html) | [HTML](../mockups/sprint-1.html) · [PNG](../mockups/sprint-1.png) |
| Sprint 2 · Réservation et profil | [SVG](sprint-2/cas-utilisation.svg) | [SVG](sprint-2/classes.svg) | [Confirmation d’une réservation](sprint-2/sequence.svg) · [Vue interactive](sprint-2/sequence-interactive.html) | [HTML](../mockups/sprint-2.html) · [PNG](../mockups/sprint-2.png) |
| Sprint 3 · Tarification, paiement et suivi | [SVG](sprint-3/cas-utilisation.svg) | [SVG](sprint-3/classes.svg) | [Encaissement et reçu](sprint-3/sequence.svg) · [Vue interactive](sprint-3/sequence-interactive.html) | [HTML](../mockups/sprint-3.html) · [PNG](../mockups/sprint-3.png) |

- **Sprint 1** · Inscription, configuration des salles et recherche de disponibilité (SCRUM-5 à SCRUM-8).
- **Sprint 2** · Récapitulatif, refus d’un créneau en conflit et profil client (SCRUM-9, SCRUM-10, SCRUM-21, SCRUM-22). La séquence illustre la relecture des créneaux sous le verrou de la salle.
- **Sprint 3** · Tarifs, prix avant confirmation, paiement et reçu, planning du jour et liste des réservations du client (SCRUM-24, SCRUM-11, SCRUM-12, SCRUM-13, SCRUM-23).

Les fichiers `.puml` sont les sources modifiables des neuf diagrammes SVG. Les fichiers `sequence-interactive.json` sont les sources des vues Archify. Pour les chapitres du rapport, les SVG de séquence incluent les branches de refus. Les commandes de la visionneuse interactive sont en anglais.

## Vérification des vues interactives

Les trois diagrammes de séquence passent les neuf contrôles Archify, sans erreur ni avertissement. Ils ont été examinés en thèmes clair et sombre. La visionneuse tient dans la fenêtre aux quatre dimensions vérifiées, de 1 440 × 900 à 2 048 × 1 320.

| Sprint | SHA-256 de la source JSON | SHA-256 de l’artefact HTML |
| :--- | :--- | :--- |
| 1 | `66025a8c8ed8cc1fb16f58cf20bfd2e486c65132038104427b05f4007d388c2c` | `4c242fe138fd41534fa3dfea208d1e9bb94f9ad0be036ec8d99b404e017e243d` |
| 2 | `007e795e10b55125759b7c01bb253ef18ca0deb6da5998401794bc0286e934dd` | `e254e6cae5c0a40bbb3964051f14a836c52e2103f5c98e4a16fcec03ae148906` |
| 3 | `b6ac0c4c819d89150ba2514ef490a1ebbb4c0464fcd6fcf7d89c65cb3fd40aad` | `fe648829cc71f1277a7ca90e8fa5256b23a7ca99a953bf984b3a801884f49482` |
