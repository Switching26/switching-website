# Outils du site

Depuis la refonte du 30/12/2026, **les pages HTML du dépôt font foi** : on les modifie directement.

- Habillage commun : `/sf.css` et `/sf.js` (barre, menu, pied de page, recherche, apparitions), puis une feuille par famille :
  `sf-accueil`, `sf-catalogue`, `sf-formation`, `sf-plateforme`, `sf-ecrans`, `sf-outils` (tests), `sf-pages`, `sf-blog`. Formulaires : `sf-form.js`, `sf-devis.js`.
- Feuilles et scripts sont revérifiés à chaque visite (`static-delivery.cjs`) : pas de `?v=` à changer. Les images, elles, restent une heure en mémoire du navigateur.
- Nouvelle page : copier la page la plus proche, puis compléter `/sf-formations.json` (recherche), le catalogue, le menu et `sitemap.xml`.
- Vidéos : jamais dans le dépôt, sur `https://media.switching-formation.fr/site/…`, puis `?v=` augmenté.
- Les scripts Python de ce dossier fabriquaient l'ancien design : ils s'arrêtent d'eux-mêmes. Gardés pour mémoire et pour leurs textes.
