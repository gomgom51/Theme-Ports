# Icônes du jeu (police PdaIcons)

Le code garde ses émojis (`'⚓'`, `'🛢️'`…) : une police en couleur, `web/fonts/pda-icons.woff2`, les dessine dans
le style du jeu, partout où passe du texte (DOM et carte). Style choisi par le propriétaire : vectoriel « lisse »,
contour encre, un aplat, une ombre et un reflet, sur une grille de 64 ; lisible à 16 px (texte à 14 px) et à 32 px
(texte à 28 px : boutons latéraux, tuiles de marchandises), médailles de victoire à 38 px.

- `icons.mjs` : premiers dessins (boutons latéraux, scores, marchandises, médailles, signes de carte) et les aides
  `shape` (forme + ombre + reflet découpés dedans), `rect`, `circ`, `sparkle`.
- `more.mjs` : le reste (risques, affaires, personnes, équipement, temps, son).
- `crew.mjs` : l'équipage à contre-jour (choix du propriétaire, 2026-11-29), autre style voulu : silhouette sombre
  qui fait son métier sur un disque de ciel en bandes, sans contour encre. Les sept spécialités (🪖 🧹 🛠 🥷 🦺 💬 🧔),
  le capitaine (🧑) et les quatre niveaux d'équipage (👷 🔭 🧰 👴, groupes dessinés en repère local puis placés par
  `transform`). Faits pour la case de 44 px à gauche des cartes (`.crew-pic`), pas pour le texte courant.
- `equipment.mjs` : les petites images des équipements en tête de la fiche du navire (choix du propriétaire, 2026-12-13 ; les
  cartes de l'onglet Chantier montrent depuis le 2026-12-23 les scènes peintes de `tools/yard-pictures/`), hors police :
  de petites scènes à bord en pixel fin (grille de 48, calque d'objet cerné d'encre), dans un cadre de laiton, comme les
  navires et les showrooms ; jamais de cadenas. `node tools/icons/equipment.mjs` écrit un SVG par équipement dans
  `web/img/equipement/` (`protection`, `gardes`, `atelier`, `economiseur`, `cachettes`, `brouilleur`, `double_coque`,
  `glace`, `ia`, `rotors`, `nanos`) : 54 unités, à afficher à 108 px d'écran à 2560 × 1440 (81 px de la grille 1080), 2 pixels d'écran par pixel.
- `parts.mjs` : les images des trois parties du navire en tête des colonnes du carnet d'avaries (Coque, Machines,
  Pont et sécurité ; choix du propriétaire, 2026-12-19) : le même navire en pixel fin sur le papier quadrillé du carnet,
  la partie en couleur, le reste en fantôme, cadre de laiton en largeur (la grille `Grid` d'`equipment.mjs`, 44 × 24,
  cadre de 2). `node tools/icons/parts.mjs` écrit `web/img/parties/{coque,machines,pont}.svg` : 48 × 28 unités, à
  afficher à 96 × 56 px d'écran à 2560 × 1440 (72 × 42 px de la grille 1080), plus grand ×2 ou ×3 dans une fenêtre.
- `salon.mjs` : les ancres de note du Salon naval (2026-12-19), hors police : une ancre trapue dessinée exprès (l'ancre
  maîtresse `anchorShapes` reste à la marque), remplie d'une matière et cernée d'un ton sombre de cette matière.
  `node tools/icons/salon.mjs` écrit `web/img/salon/ancre.svg` (finition choisie par le propriétaire, constante
  `FINITION`), `ancre-vide.svg` (note manquante, contour à 3,7:1 sur le papier) et `ancre-favori.svg` (coup de cœur du
  jury : or avec une flamme de pavois, placée à part après un blanc). Pas d'or pour la note, pas de cœur rouge (le prix
  est 💚). La médaille du haut fait « Grand pavois » est dans `DEED_ART.pavois` (`web/js/ui/trophyart.js`).
- `dusk.mjs` : les couleurs du crépuscule de l'intro (`web/js/ui/intro.js`), pour les dessins à contre-jour.
- `cps.mjs` : quels émojis chaque dessin remplace. Un dessin sans émoji n'a qu'un point de code privé (U+E000…).
- `build.mjs` : construit la police et met à jour la `unicode-range` de sa `@font-face` dans `web/css/style.css`.
- `build_colr.py` : aplatit chaque SVG (picosvg), un calque COLR par aplat, palette CPAL, chaque dessin cadré et
  centré dans son carré. Le mode sombre du jeu ne recolore pas ces dessins : leur contour reste noir (`docs/conventions.md`,
  « Dark mode »). Les huit presque noirs (`EDGED`) ont un calque de plus, dessous : un liseré clair de `EDGE` unités, à la
  couleur 0 de la palette, transparente le jour et allumée par `web/css/dark.css` la nuit.

Construire (pas d'étape de build pour le jeu : la police est versionnée) :

```
pip install fonttools picosvg skia-pathops brotli
node tools/icons/build.mjs
node tools/icons-check.mjs
```

`tools/icons-check.mjs` (dans `npm test` et la CI) échoue si un émoji du code n'a pas de dessin, ou si la
`unicode-range` n'est plus à jour. Les symboles typographiques (flèches, coches, ▶) restent du texte : liste
`TEXT_GLYPHS` dans le script.

Points techniques :
- `unicode-range` limite la police aux émojis du jeu : le texte n'attend jamais son chargement.
- Sur la carte, la police est en tête de chaque `g.font` ; `document.fonts.load('16px PdaIcons', '⚓…')` (avec du
  texte : sans lui, une police à `unicode-range` ne se charge pas) puis redessin.
- Capitaine `🧑‍✈️` : 🧑 porte le dessin, ZWJ et ✈ sont des glyphes vides sans chasse.
- Métriques : chasse 1,285 em, dessin de 16/14 em, `lsb = xMin` (sans quoi FreeType et Skia décalent le dessin).
