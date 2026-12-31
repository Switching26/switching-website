# Site Switching Formation : mode d'emploi

Site public `https://www.switching-formation.fr` : pages HTML statiques servies par `server.js` (Express) sur Railway, depuis la branche `main` de `Switching26/switching-website`. **Un envoi sur `main` met en ligne.** 89 pages, refaites et en ligne depuis le 30/12/2026.

Règles complètes, goûts de Samuel et histoire : skill `switching-website-knowledge`, annexe `references/fiche-refonte-apple.md`. À lire avant de toucher ou de créer une page.

## Le style, en bref

Inspiration Apple, épurée. La page respire, une idée à la fois, de vraies scènes à regarder.

- Fond blanc, blocs gris très clair et très ronds, texte presque noir. Titres à deux tons : noir, puis gris dans un `<span>`.
- Une seule police, Inter, fournie par le site (`/assets/inter.woff2`). Aucune police ni bibliothèque chargée d'ailleurs.
- Turquoise réservé aux boutons et aux liens. Chaque domaine a son icône et ses deux couleurs, rien de plus.
- **Un seul verre partout** (validé par Samuel le 31/12/2026) : barre du haut, onglets des formations et du catalogue, « Devis », « Appeler » et « Une question ? ». Il se règle dans `sf.css` (`--vc` teinte, `--vf` flou, `--vo` reflets et ombre) et reste le même à l'arrêt et en défilant : jamais une barre qui redevient blanche. Menu ouvert sur un panneau blanc plein, posé par-dessus le verre, qui ne disparaît jamais.
- « Devis » et « Appeler », en bas à gauche de toutes les pages (`.sfg`, fabriqués par `sf.js`) : deux gouttes de verre à dessins noirs, toujours les deux, qui se rejoignent au défilement et se séparent à l'arrêt. Rien à ajouter dans une nouvelle page.
- Photos et vidéos : des gens beaux et naturels, dans une belle lumière, jamais un rendu « IA ». Personnes variées (noires, asiatiques, européennes ; femmes et hommes), **aucun signe religieux visible** (Samuel, 30/12/2026).

**À ne pas remettre** (refusé par Samuel) : mots en dégradé, petits titres en capitales au-dessus des titres, numéros 01-07, points et carrés de couleur, pastilles et badges flottants, grain ou halos en fond, cartes en éventail, illustrations 3D, barre verticale colorée à gauche, émojis, grands vides entre deux blocs.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `sf.css`, `sf.js` | toutes les pages : couleurs, titres, boutons, barre, menu, recherche, mouvements, pied de page |
| `sf-accueil.*` | accueil, dont la scène de Paris |
| `sf-catalogue.*` | `formations.html` |
| `sf-formation.css`, `sf-devis.js` | pages formation et bilan, demande de devis |
| `sf-pages.*` | financement, le centre, devis, documentation |
| `sf-plateforme.css` | la plateforme animée de la page Le centre |
| `sf-ecrans.css` | écrans d'ordinateur dessinés (accueil, catalogue) |
| `sf-outils.css` | tests gratuits, cas SILAE, fichiers Excel offerts |
| `sf-blog.css` | blog, articles, pages légales, page introuvable |
| `sf-form.js` | formulaire en cinq étapes |
| `sf-entreprise.*` | page Entreprises : lieux, scène des équipes, demande de devis ou d'appel avec choix du jour et de l'heure |
| `mails-demandes.cjs`, `images/mails/` | TOUS les mails du site, un seul modèle (validé par Samuel le 31/12/2026) : ce que reçoit Samuel (devis, accueil, entreprise, assistant, Mes Meilleures Formations CPF, conversation, alerte) et la confirmation du client. Chez Samuel, une case vide affiche « Non renseigné » ; chez le client, jamais, et le conseil suit SON financement (Mon Compte Formation seulement s'il a choisi CPF). Ne pas changer les objets : Iris, Friday et le relevé du soir les lisent. Essai : `node test-mails-demandes.cjs` |
| `chatbot.js` | l'assistant « Une question ? » : style, structure et logique ; chargé par `sf.js` au premier toucher, augmenter son `?v=` dans `sf.js` à chaque retouche |
| `assistant-garde.cjs` | garde-fous de l'assistant (messages plafonnés par minute et par jour, conversation réservée à son visiteur) et veille : une question toutes les heures, mail à contact@ quand il ne répond plus. L'abonnement Claude de Samuel est derrière : ne jamais retirer ces limites |
| `sf-formations.json` | liste lue par la recherche |
| `compteur.js`, `visites.cjs` | compteur de visites, appelé par `sf.js` (détail : `AUDIENCE.md`) |

Les pages HTML font foi : on les modifie directement. Une règle commune va dans la feuille commune, jamais recopiée page par page. Les scripts Python de `tools/` fabriquaient l'ancien design et s'arrêtent d'eux-mêmes (`tools/LISEZMOI.md`). `hiver.js`, `nav-glass.*`, `cartes-domaines.css`, `style-index.css`, `end-block.css` et les autres feuilles sans préfixe `sf` viennent de l'ancien site : ne pas les rappeler (`chatbot.js` et `video-formation.js` servent toujours).

## Repères

- Variables (`sf.css`) : `--ink` texte, `--gr` gris, `--pn` bloc gris clair, `--li` trait, `--ac` turquoise, `--ap` courbe des mouvements, `--m` marge des côtés, `--omb` ombre.
- Domaines (`sf-formation.css`, deux couleurs `--d1` et `--d2`) : `.d-langues`, `.d-bureautique`, `.d-graphisme`, `.d-compta`, `.d-ia`, `.d-bilan`. Web et digital n'a pas encore de page formation : reprendre les couleurs de son icône le jour venu. Une seule palette pour tout le site.
- Structure : `.w` (largeur), `.sec` et `.sec.g` (section blanche ou grise), `.tt` (titre et phrase), `.le` (chapeau), `.ct` (rangée de boutons), `.bt` et `.bt.b2` (boutons), `.lk` (lien fléché), `.rd` (bouton rond).
- Mouvements, par attribut : `data-mv` (apparition ; `non` pour la couper), `data-mv-suite` (en cascade), `data-mv-lie` (lié au défilement : `zoom`, `pose`, `mots`, `rangee`), `data-glisse` (pastille qui glisse vers le choix). Ne pas réécrire ces effets dans une page. Rien ne doit rester caché si le script ne se charge pas.
- Icônes : SVG dans la page.

## Fluidité

Mesurée sur un vrai téléphone, 60 images par seconde. Aucun filtre SVG, aucun flou de toute la page, flou limité aux petites pièces en verre (`--vf`). Animer seulement `transform`, `opacity` et `clip-path`, jamais une `<video>` elle-même (animer son cadre). Respecter `prefers-reduced-motion`.

## Vidéos et images

- **Jamais de vidéo dans le dépôt.** Elles sont sur `https://media.switching-formation.fr/site/<nom>.mp4?v=N` ; vidéo remplacée = `?v=` augmenté. Envoi : script `r2-site-video.py` du skill.
- Petite vidéo muette : `<video data-clip muted loop playsinline preload="none" data-poster="…" data-src="…" aria-hidden="true">` ; `sf.js` la lance quand on la voit.
- Images en WebP dans `/images/refonte/`, avec largeur, hauteur et texte de remplacement. Gardées une heure par le navigateur : changer le nom d'une image remplacée.

## Contenu à ne pas casser

- Téléphone : **06 95 18 50 57**, lien `tel:+33695185057`. ⚠️ Jamais 06 95 18 **30** 57, c'est un faux numéro.
- Horaires : du lundi au vendredi, 9 h à 19 h 30.
- OPCO : ne jamais promettre « aucune avance de frais » ; selon l'OPCO, il paie le centre directement ou rembourse l'entreprise.
- Formation en individuel, ou en groupe pour les entreprises : ne plus écrire « 100 % individuel » pour tout le centre.
- Formulaires : un champ nouveau est jeté par le serveur s'il n'est pas dans `SUBMISSION_LIMITS` (`server.js`). Le texte des choix part tel quel dans la demande, ne jamais le changer sans regarder `server.js`. « Envoyé ! » ne s'affiche que si le serveur a accepté la demande ; sinon, le dire et garder la saisie.
- Certifications, prix, durées, CPF : jamais de mémoire, vérifier la source (skill). Une correction de contenu se reporte aussi dans la consigne de l'assistant, dans `server.js`.
- Adresses des pages, balises de référencement et données structurées : à conserver.
- `server.js` ne sert que certains types de fichiers ; `/sf-formations.json` est le seul `.json` public.

## Nouvelle page

Copier la page actuelle la plus proche, remplacer tout le contenu, les balises de référencement et les données structurées, puis compléter le menu, `formations.html`, `sf-formations.json` et `sitemap.xml`.

## Avant d'envoyer

1. Aperçu à Samuel et son GO pour tout ce qui se voit.
2. Pages touchées regardées à 360, 443, 1088 et 1440 de large : rien ne déborde, aucune erreur, liens bons, formulaires et menu essayés sans créer de vraie demande.
3. `node test-static-delivery.cjs`, `test-audience.cjs`, `test-ai-client.cjs`, `test-origin-protection.cjs`, `test-assistant-garde.cjs`.
4. `git fetch` : reprendre le travail des autres agents, n'envoyer que ses propres fichiers, jamais `push --force`.
5. Après l'envoi : attendre le succès de Railway, puis vérifier sur `www`.
