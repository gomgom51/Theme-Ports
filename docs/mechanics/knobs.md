# Every setting, file by file

**Written by `node tools/knobs.mjs`: do not edit by hand.** To improve a line, write the comment above the setting in the code (French), then run the
tool again. `node tools/code-check.mjs` fails when a setting of the code is missing here, or when this page names one that is gone.

571 settings of the simulation (`web/js/sim`) and of its data (`web/js/data`). To find a setting from what you want to change, start with « Where do I
change…? » in [README.md](README.md); the owner's picks behind the numbers are in each mechanic's page. Settings of the screens and of the
drawings (`web/js/ui`) are in that same table when they are worth changing.

## Simulation

### `sim/actions.js`

Actions des joueurs (et de l'IA)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `YARDS` | Chantiers navals : coefficient de prix et délai de livraison (jours), et la spécialité de chacun (choix du propriétaire, 2026-12-12 : « de petits avantages, à peu près équilibrés, pour choisir un chantier ») :… | `shanghai`, `busan`, `yokohama`, `singapour`, `dubai`, `rotterdam` |
| `AUTO_FUEL_CHOICES` | Ravitaillement automatique à l'arrivée (navires de 2030 et après, sim/tech.js autoFuel) : le plein, sauf au-dessus du prix fixé par le joueur pour toute sa flotte (choix du propriétaire 2026-12-22 : « just add… |  |
| `LATE_SURVEY` | fake : certificat de complaisance, acheté dans un port d'un pays sous embargo (un jour, sans chantier) |  |

### `sim/advice.js`

Conseils d'équipage, au port (pompe et onglet Chantier, ui/intel.js), dès le niveau 1 de la spécialité : - les mécaniciens experts disent si le plein vaut le coup ici, face au prix attendu à destination (ou dans les ports à portée quand aucune destination…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ADVICE` | the subject of the file, just above | `reachDays`, `trendDays`, `trendStep`, `yardBetter`, `yards` |

### `sim/advisorcheer.js`

Les bravos des conseillers (choix du propriétaire, 2026-12-28 : « are they commenting and praising the player when he's reaching a milestone or in a good shape to keep towards winning? »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CHEER` | the subject of the file, just above | `streaks`, `keep`, `leadFrom`, `double`, `endMonths` |
| `GOAL` (inside this file only) | Le sujet qui dit la suite (« Et maintenant ? »), selon le but de chacun | `max`, `petruta`, `grace`, `leo`, `viktor` |
| `YEARLY` (inside this file only) | — | `max`, `petruta`, `grace`, `leo`, `viktor` |
| `PATHS` (inside this file only) | — | `max`, `grace`, `leo`, `viktor` |
| `HOLD_DAYS` (inside this file only) | — | `grace`, `leo`, `viktor` |
| `MOMENTS` (inside this file only) | Les moments. key ; own : à refaire avec un autre conseiller (son but n'est pas le même) ; book(id) ; when(state, c, id) : ce que dit la phrase (ses nombres), ou null tant que le moment n'est pas là |  |

### `sim/advisorfacts.js`

Ce que les conseillers nomment et chiffrent dans leurs paroles (choix du propriétaire, 2026-12-30 : chaque phrase « Add something by being said ») : l'honneur le plus proche et ce qu'il vaut, les actifs qui manquent, les pays qui manquent, l'étape qui traîne,…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `HONOUR_WORTH` | Petruța ne montre l'honneur le plus proche à qui est loin derrière que s'il rend au moins cette part de l'écart avec le meneur |  |

### `sim/advisors.js`

Conseillers (choix du propriétaire, 2026-12-07) : un guide par chemin de victoire, choisi après le premier contrat encaissé (Petruța, la conseillère par défaut, présente la visite guidée)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `MONTH` (inside this file only) | — |  |
| `SAME` (inside this file only) | Choix du propriétaire 2026-12-28 (« remove any repetition. There's nothing more bothering than hearing an advisor giving the same advice over and over again. They need to find something else to say ») : un… | `brokeIdle`, `brokeLoaded`, `brokeSea`, `noBuy`, `idleSlot`, `idleFull`, `cash`, `ownDebt`, `lost`, `offerTry`, `servicesNone`, `parcelSoon`, `star2`, `star2Home`… (15) |
| `ADVISOR_IDS` | — |  |
| `ADVISOR_PATH` | Chemin de chaque conseiller : « riche » (finir le plus riche, et qu'aucun autre ne gagne avant) ou une victoire | `petruta`, `max`, `grace`, `leo`, `viktor` |
| `ADVISE` | Seuils des étapes, des paroles et des conseils du mois (propositions approuvées le 2026-12-07, le 2026-12-08, le 2026-12-22 et le 2026-12-24) | `onTime`, `onTimeLeo`, `loadedRun`, `chase`, `ports`, `goods`, `families`, `cities`, `growTo`, `growToLeo`, `wait`, `juneFrom`, `juneFromGrace`, `listFrom`… (27) |
| `BLOCK_HOW` (inside this file only) | Une phrase par victoire, sur la carte (« À freiner ») ; la parole, plus courte, nomme le concurrent (blockSay) | `domination`, `reputation`, `legend`, `shadow` |
| `BLOCK_EARLY` (inside this file only) | Trop tôt pour ce coup (sim/warroom.js blockBites, choix du propriétaire 2026-12-23) : quand il servira, et quoi faire d'ici là | `domination`, `reputation`, `legend`, `shadow` |
| `HIT_GO` (inside this file only) | — | `rouvrir`, `contester`, `doute`, `barrer`, `contact`, `frapper`, `vente` |
| `FIRST` (inside this file only) | — | `max`, `petruta`, `grace`, `leo`, `viktor` |
| `LOGGED` (inside this file only) | Une parole part dans la boîte (ui/advisors.js) avec : prog, l'avancement, affiché à côté du titre dans son propre nœud de texte (traduit seul : un titre recollé « … · … · … » ne se traduirait pas) ; go,… |  |
| `BRAVO` (inside this file only) | Un bravo (data/advisorwatch.js PRAISE) ; then : la parole de l'étape suivante, dite dans la même boîte ({ W, title, extra }) |  |

### `sim/advisorwatch.js`

Ce que les conseillers surveillent (choix du propriétaire, 2026-12-28 : « The AI should have thresholds on multiple values that the players should hit, and just warn once when they drift about them, by explaining how to come back »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `MONTH` (inside this file only) | — |  |
| `WATCH` | Les limites (l'échantillon approuvé le 2026-12-28), et d'où l'on est « revenu » : une valeur ne compte de nouveau qu'après | `from`, `settle`, `apart`, `rep`, `cash`, `debt`, `promise`, `wear`, `empty`, `oneWay`, `idle`, `late`, `freight`, `weak`… (20) |
| `RUNNING` (inside this file only) | Les frais courants du mois dernier, par jour : ce que la caisse doit payer quoi qu'il arrive (ni achats, ni rachats, ni amendes) |  |
| `NOTE_NAMES` | — | `confidence`, `virtue` |
| `WATCHES` | — | `cash`, `rival`, `debt`, `promise`, `wear`, `rep`, `late`, `infamy`, `compass`, `weak`, `empty`, `idle`, `fleet`, `large`… (19) |

### `sim/ai.js`

Compagnies gérées par l'ordinateur

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `AI_LEANINGS` | Tempérament : bâtisseur (records), vertueux (hauts faits, réputation), conquérant (rachats, coups), ombre (affaires noires, liste noire) |  |
| `AI_BUILDER_FLEET` | un bâtisseur vise une flotte plus grande |  |
| `AI_RENEW` | Navires neufs (course technologique) : le style (data/aistyles.js) dit à partir de quelle trésorerie la compagnie grandit avec du neuf (newCash) et à quel âge elle remplace un navire une fois sa flotte au… | `virtuousAge`, `virtuousCash`, `virtuousElectric`, `cashPerOrder`, `maxOrders`, `yard`, `family`, `starter` |
| `AI_CAPITAL_COST` | par an : rendement attendu d'un navire, coût de l'argent bloqué dans une cargaison |  |
| `AI_REFIT_MAX` | Grande refonte (sim/survey.js) : l'IA vend plutôt à la casse si elle coûte plus de tant de fois ce que vaudra le navire |  |
| `AI_PAPERS` | L'ombre et les papiers réécrits : au moins `days` jours de marquage à courir, et `cash` fois leur prix en caisse | `days`, `cash` |
| `OUTLET_HOPS` | Meilleur débouché pour la marchandise à bord (sans contrat) : ici, ou un autre port après le voyage |  |
| `VIRTUOUS_OIL_PENALTY` | Pas de commerce avec les pays sous embargo : pavillon qui applique les sanctions, ou compagnie mise à l'amende il y a moins d'un an |  |
| `EMBARGO_FINE_MAX` | Part de la valeur nette qu'une amende possible peut atteindre avant que l'IA renonce au commerce sous embargo |  |
| `AI_GEAR` | Équipement des rivaux : protection anti-pirates dès protectOdds d'attaque sur la route et protectCash en caisse ; gardes pour un voyage dès guardOdds (guardCash en caisse) ; cachettes pour l'ombre (hideCash) ;… | `protectOdds`, `protectCash`, `guardOdds`, `guardCash`, `hideCash`, `workshopAge`, `workshopCash`, `ecoAge`, `ecoCash` |
| `AI_VIRTUOUS` | La vertueuse (victoire de la réputation) : flotte d'au moins `fleet` navires (« École de la mer », « Sans tache »), cargaisons propres dès cleanFrom navires (« Mers propres »), gardes armés dès guardOdds… | `fleet`, `cleanFrom`, `guardOdds` |
| `AI_OVERHEAD_SHARE` | Frais de grande flotte : la limite que se donne l'ordinateur, comme un joueur qui lit ses résultats |  |
| `AI_YARD_DEAL` | Commande annulée dans un chantier (sim/yarddeal.js) : l'ordinateur la prend si le modèle est des siens, sous sa limite de navires, avec de quoi payer comptant et garder une marge | `cash` |

### `sim/auction.js`

Vente aux enchères d'un navire (très rare) : un navire sans armateur dans la partie (saisi par un port pour des droits impayés, vendu par la justice après une faillite à l'étranger…) est mis aux enchères là où il est à quai

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `AUCTION` | the subject of the file, just above | `chance`, `days`, `start`, `step`, `bidders`, `max`, `age`, `condition` |
| `BIDDERS` (inside this file only) | — |  |
| `WHY` (inside this file only) | — |  |

### `sim/bigjob.js`

La grosse affaire de l'année (choix du propriétaire, 2026-12-08 : « shadow companies should reach a level where some dark jobs actually could impact other players, destabilizing the game »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BIG` | the subject of the file, just above | `every`, `reoffer`, `pay`, `lead`, `slack`, `spare`, `infamy`, `watch`, `watchK`, `watchMin`, `watchMax`, `order`, `aiCash`, `aiDump`… (15) |
| `BIG_KINDS` | Les trois grosses affaires : les ports, la durée de l'événement qu'elles déclenchent, leur film | `milice`, `brut`, `greve` |

### `sim/boatshow.js`

Le défilé du salon naval (idée et choix du propriétaire, 2026-12-19 : « une parade où envoyer quelques navires, qui doivent avoir belle allure », une fois par an, au salon naval du 1er janvier)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SHOW` | the subject of the file, just above | `ports`, `notice`, `minNotice`, `remind`, `max`, `oldYears`, `perAnchor`, `virtueMax`, `prize`, `trust`, `aiLead`, `aiRepairShare`, `fav`, `fireship` |

### `sim/brains/ahead.js`

Voir plus loin que le prochain port : ce que vaut chaque port pour un navire, tous les voyages d'après compris

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `AHEAD` | the subject of the file, just above | `look`, `sweeps`, `luck`, `wait`, `days` |
| `CANALS` (inside this file only) | — |  |

### `sim/brains/base.js`

Les cerveaux qui jouent pour gagner : la base commune aux quatre chemins de victoire

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `YEAR` | — |  |
| `BASE` | Réglages communs (un cerveau peut en remplacer une partie avec `brain.knobs`) | `repairBelow`, `repairTo`, `reserveDays`, `tradeShare`, `layupFreight`, `layupDays`, `cushion`, `threat`, `tie`, `better`, `swapDays`, `learnDays`, `learnPrior` |
| `RISK_NEUTRAL` (inside this file only) | L'appétit pour le risque (choix du propriétaire 2026-12-19 : Lucía la plus audacieuse, Zafir un peu audacieux, Amani un peu prudente, Hector le plus prudent) : celui du dirigeant (data/leaders.js, risk), qu'il… | `debt`, `free`, `months`, `odds`, `campaign`, `promise` |
| `YARD_CASH` (inside this file only) | part du prix d'une commande qui compte au choix du chantier (le reste revient dans la cote) |  |

### `sim/brains/counter.js`

Contrer celui qui commence à gagner (choix du propriétaire, 2026-12-18 : « au cœur du comportement de l'IA : regarder qui commence à gagner, et ce qu'il faut faire pour l'en empêcher »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `COUNTER` | the subject of the file, just above | `full`, `ships`, `every` |

### `sim/brains/legend.js`

Joueur expert « Compagnie légendaire » : cinq records tenus six mois

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SEVEN` (inside this file only) | Les sept familles les moins chères à réunir (La flotte complète : HONOURS.families, une collection) |  |
| `EXTRA` (inside this file only) | Les cales qui ouvrent les dernières marchandises de « Tout ce qui flotte » (gaz, voitures) |  |
| `GIANT` (inside this file only) | un géant (port en lourd) : les plus gros voyages, pour « Le coup de l'année » |  |
| `SHADY` (inside this file only) | part de la flotte au plus avec un colis à bord |  |
| `SIZE_FROM` (inside this file only) | Niveaux de bureau (levelOf, indices de data/offices.js) : les records de taille à partir du niveau 5 (le dernier de OFFICE_TIERS), le chantier à partir du niveau 3 (« Le siège de la compagnie », 35 M$) |  |

### `sim/brains/planner.js`

Les nouveaux experts : les rivaux des niveaux Difficile (80 % de bonnes décisions) et Très difficile (100 %), et les joueurs experts des outils (tools/experts/play.mjs --new)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PLAN` | the subject of the file, just above | `floor`, `floorMonth`, `cushion`, `hurdle`, `stake`, `visits`, `keepEmpty`, `exact`, `share`, `price`, `near`, `years`, `regain`, `grow`… (19) |

### `sim/brains/records.js`

Les records, pour les nouveaux experts qui ne jouent pas la légende (planner.js) : ce qu'un record leur rapporte à eux, et comment arrêter celle qui les collectionne

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `RACE` | the subject of the file, just above | `years`, `gap`, `near`, `last`, `tie`, `empty` |

### `sim/brains/reputation.js`

Joueur expert « La plus respectée » : l'armateur grandit (des coques propres seulement), commerce comme tout armateur et dépense sa réputation quand l'année le permet (RESPECT) ; le plan paie la vertu et la confiance qui manquent (marchandises utiles, aides…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CLEAN_FAMILIES` (inside this file only) | Familles qui ont assez de cargaisons propres (pas de pétrolier ni de chimiquier : tout ce qu'ils portent salit) |  |
| `WORKABLE` (inside this file only) | Les hauts faits qu'un voyage ou un salon fait avancer tout de suite (Main tendue, Partenaires fidèles, Grand pavois) : visés tant qu'il en manque pour la victoire, même moins avancés que les autres (deedTarget) |  |
| `ORDER_SPARE` (inside this file only) | marge de cap moral gardée au-dessus de VICTORY.repOrder : il redescend un peu tout seul entre deux opérations |  |
| `RESPECT` | La réputation, une ressource (choix du propriétaire, 2026-12-20 : « The goal is not to be an all time virtue player, it's to win ») : jouer comme tout armateur, garder un haut fait propre seulement quand ses… | `cleanShare`, `months` |

### `sim/brains/roads/ghost.js`

« La flotte fantôme », nouvel expert (sim/brains/planner.js) : la liste noire, ✮4 avec un gang de chacun des quatre pays sous embargo, le cap moral à 10 tenu six mois (règles : sim/victory.js, sim/mafia.js, sim/dark.js, sim/order.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `WORST` (inside this file only) | le pire d'une affaire (amende et caution) au plus cette part des actifs |  |

### `sim/brains/roads/index.js`

Les quatre routes des nouveaux experts (sim/brains/planner.js), une par victoire

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ROADS` | the subject of the file, just above | `domination`, `reputation`, `legend`, `shadow` |

### `sim/brains/roads/legend.js`

« Compagnie légendaire », nouvel expert (sim/brains/planner.js) : cinq places de record tenues six mois (règles : sim/victory.js, sim/honours.js RECORDS)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `GRUDGE` (inside this file only) | ce que coûte un chargeur dénoncé (ses contrats pendant quatre mois), en part du bénéfice d'un mois |  |

### `sim/brains/roads/master.js`

« Seul maître à bord », nouvel expert (sim/brains/planner.js) : racheter ou briser tout le monde (règles : sim/takeover.js, sim/victory.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PRIZE` (inside this file only) | ce que vaut un concurrent sorti de la course, en fois sa valeur nette (le choix de l'offre) |  |
| `EARLY` (inside this file only) | une tentative accordée se garde : il la demande dès que la cible sera aux trois quarts de la portée |  |
| `SOON` (inside this file only) | un rachat « en vue » : payable en moins de cette part d'une année de bénéfice (un mois) |  |
| `AHEAD` (inside this file only) | il épargne pour un rachat qu'il paiera en moins de ces mois |  |
| `WAIT` (inside this file only) | ce que garde un rachat remis d'un mois : la cible grandit, la partie avance |  |
| `FLEET` (inside this file only) | il ne vend pas sa flotte pour une chance plus petite |  |
| `FLOOR` (inside this file only) | sous cette chance, il garde sa tentative |  |
| `LAST` (inside this file only) | …sauf pour le dernier concurrent : une tentative gardée n'y sert plus à rien |  |
| `CLEAN` (inside this file only) | la réputation qu'il vise contre la liste noire, et le prix d'un point au plus, en part de sa valeur | `goal`, `top` |

### `sim/brains/roads/respect.js`

« La plus respectée », nouvel expert (sim/brains/planner.js) : la réputation à 100, cinq hauts faits, le niveau 3, tenus six mois (règles : sim/victory.js, sim/honours.js DEEDS, sim/core.js VIRTUE_SOURCES, sim/trust.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SHARE` (inside this file only) | au plus cette part du bénéfice du mois va à la réputation |  |
| `HIJACK` (inside this file only) | les points de confiance d'un navire détourné (sim/piracy.js) |  |
| `RAIDS` (inside this file only) | les détournements par navire et par an, à peu près (parties du 2026-12-25 : un ou deux par an pour dix à quinze navires) |  |
| `LATE` (inside this file only) | ceux d'un retard ordinaire (sim/economy.js lateTrust) |  |
| `KEEP` (inside this file only) | un renoncement commencé se garde jusqu'à ce prix-là |  |
| `SPARE` (inside this file only) | la cible de confiance visée au-dessus de 100 : une livraison n'en rapproche que d'un quarantième |  |
| `RISKY` (inside this file only) | un point pendant la tenue vaut trois fois plus, gagné ou perdu |  |
| `LAST` (inside this file only) | le prix d'un point de route, en part de la compagnie, quand il ne manque plus que la réputation |  |
| `KEPT` (inside this file only) | passer au chantier sous cet état : petite (comme toutes, base.js), et une fois riche |  |
| `GRUDGE` (inside this file only) | ce que coûte un chargeur dénoncé (ses contrats pendant quatre mois), en part du bénéfice d'un mois |  |
| `VOW` (inside this file only) | ce qu'un renoncement (Mers propres, Le Juste) peut coûter, en part du bénéfice : petite, et une fois assez riche ; le double près du but |  |

### `sim/brains/shadow.js`

Joueur expert « La flotte fantôme » : depuis un port de l'ombre, des cargos à transpondeur libre (avant 2030) avec cachettes et équipage discret ; des colis pour gagner la confiance des gangs des quatre pays, puis des affaires noires dans chacun ; la liste…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `RISK_MAX` (inside this file only) | chance de fouille au-delà de laquelle on laisse une affaire |  |
| `WORST_SHARE` (inside this file only) | le pire d'une affaire (amende + navire perdu) au plus cette part des actifs |  |
| `FINE_CASH` (inside this file only) | l'amende payable sans la banque : au plus cette part de la trésorerie et du crédit libre |  |
| `KEEP_RISK` (inside this file only) | une affaire de la seule ville ✮4 d'un pays : au plus cette chance de fouille (sinon l'étoile part) |  |

### `sim/brains/stunts.js`

Les exploits de « Compagnie légendaire » (sim/stunts.js), côté ordinateur : les dirigeants (brains/base.js, brains/planner.js), les compagnies sans dirigeant (sim/ai.js) et les joueurs experts des outils s'en servent tous

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `AIM` (inside this file only) | — | `week`, `far`, `late`, `slack`, `spare`, `step`, `worth`, `tired` |

### `sim/brawl.js`

Bagarres d'équipage (idée et règles du propriétaire, 2026-12-14) : deux navires de compagnies rivales à quai dans le même port peuvent en venir aux mains

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BRAWL` | the subject of the file, just above | `chance`, `trust`, `days`, `rest` |
| `STRENGTH` (inside this file only) | Force d'un équipage, critère par critère, dans l'ordre du propriétaire ; et ce qui a décidé, vu du vainqueur et du perdant, pour la note (le joueur apprend ce qui compte) |  |
| `WHY` (inside this file only) | — | `combat`, `crew`, `xp`, `size`, `luck`, `fighter`, `beats` |
| `SAME_FLEET` (inside this file only) | — |  |

### `sim/bribe.js`

L'arrangement avec la douane, quand elle trouve un colis discret (shady.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BRIBE` | the subject of the file, just above | `from`, `order`, `hunt`, `star`, `odds`, `offers`, `days`, `search`, `dearer`, `lostAt`, `refused`, `hours`, `virtue` |

### `sim/brokeralerts.js`

Les alertes du courtier (company.brokerAlerts) : posées et retirées ici, relues chaque semaine quand arrivent de nouvelles annonces (sim/game.js alertBroker), affichées par ui/panel-broker.js

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BROKER_ALERTS_MAX` | Alertes du courtier : un modèle ({ type }) ou toute une catégorie ({ cat }, « Tous les pétroliers », choix du propriétaire 2026-12-21), un prix maximum facultatif |  |

### `sim/chest.js`

Le trésor de guerre de « Seul maître à bord » (choix du propriétaire 2026-12-28, « Build everything as written » ; sa question : « how do we make this mechanic reserved for Sole Master? this could be used by other players to protect themselves »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CHEST` | the subject of the file, just above | `from`, `open`, `days`, `price`, `aiWait`, `aiReserve` |

### `sim/clients.js`

Les chargeurs face aux compagnies

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LOYAL` | fidélité à partir de laquelle on est « partenaire fidèle » |  |
| `MAX_LOYALTY` | la fidélité d'un chargeur, au plus |  |
| `GRUDGE_DAYS` | jours où un chargeur dénoncé ne vous propose plus rien |  |
| `DENOUNCE_REP` | vertu gagnée par la compagnie qui dénonce (la première fois de l'année : DENOUNCE_WEAR) |  |
| `DENOUNCE_WEAR` | Une dénonciation compte moitié moins (k) que la précédente de la même année civile, pour la vertu comme pour l'ordre des mers (choix du propriétaire 2026-12-24) : sans limite, la compagnie la plus respectée en… | `k` |
| `RESERVE_DAYS` | jours où un contrat réservé n'est qu'à vous |  |
| `RESERVE_BONUS` | un contrat réservé paie cette part de plus |  |
| `RESERVE_LOYALTY` | fidélité qui vaut la priorité sur une partie des contrats |  |
| `RESERVE_SHARE` | part des contrats du chargeur proposés d'abord à ce partenaire |  |
| `FLOOR` (inside this file only) | note plancher d'un chargeur |  |
| `DENOUNCE_HIT` | Points de fiabilité perdus par un chargeur dénoncé, selon ce qu'il a fait | `faillite`, `contestation`, `differe` |
| `AI_DENOUNCE` | Les IA dénoncent surtout les fautes graves, et seulement un chargeur avec qui elles n'ont pas de lien | `faillite`, `contestation`, `differe` |
| `ABANDON` | Abandon d'un contrat signé (bouton d'urgence, choix du propriétaire 2026-12-05) : toujours le même prix, plus cher qu'un retard (au plus 60 % du fret) pour ne jamais devenir une tactique | `fee`, `trust`, `grudgeDays`, `unloadHours` |
| `GRATITUDE` | Chance qu'un chargeur resté anonyme vous dédommage, selon son tempérament | `ponctuel`, `lent`, `fragile`, `pinailleur` |
| `IMAGE_PAY` | Réputation exigée par les meilleurs payeurs (leurs partenaires fidèles en sont dispensés) | `up`, `down` |
| `TRUSTED` | Transporteur de confiance (choix du propriétaire 2026-12-10, pour la victoire « La plus respectée » ; dès 60 depuis le 2026-12-25 : « High reputation should help itself », rien ne venait avant 90) : tout… | `steps` |
| `WHAT` (inside this file only) | Choix de la compagnie après un mauvais procédé : 'denoncer' ou 'discret' | `faillite`, `contestation`, `differe` |

### `sim/closeness.js`

La route vers chaque victoire : quelle part en est faite

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ROAD` | Les points de chaque part (choix du propriétaire 2026-12-22, docs/mechanics/15) | `last`, `level`, `reputation`, `legend`, `shadow`, `domination` |
| `CASH_LOG` (inside this file only) | relevés mensuels de trésorerie gardés (company.closeLog) : avec aujourd'hui, une moyenne sur trois mois |  |
| `ROADS` (inside this file only) | — | `domination`, `reputation`, `legend`, `shadow` |
| `LEAD_RULE` | Qui menace une compagnie (choix du propriétaire, 2026-12-18 : « regarder qui commence à gagner ») : la concurrente la plus proche d'une victoire, quand elle en est à LEAD_RULE.front au moins, avec… | `front`, `ahead` |

### `sim/context.js`

Contexte d'exécution partagé (non sauvegardé) : calcul de routes et caches

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CANAL_DRAFT` | tirant d'eau le plus grand accepté (m) | `suez`, `panama`, `nsr` |
| `CANAL_NAMES` | — | `suez`, `panama`, `nsr` |
| `CANAL_POINT` (inside this file only) | — | `suez`, `panama`, `nsr` |

### `sim/core.js`

Fonctions communes à toute la simulation : comptabilité, nouvelles, flotte

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BOOK_LABELS` | Postes comptables (positif = recette, négatif = dépense) | `fret`, `negoce`, `achats`, `stock`, `carburant`, `equipage`, `exploitation`, `siege`, `ports`, `reparations`, `sinistres`, `discret`, `interets`, `impots`… (20) |
| `TRIPS_KEPT` | Recettes et dépenses par poste, emploi du temps, derniers voyages |  |
| `CHRON_KEPT` | La chronique d'une compagnie : les grands moments que le reste de la sauvegarde ne garde pas jusqu'au bout (le journal n'a que 160 nouvelles, pastShips les 30 derniers départs) |  |
| `FLEET` | Choix du propriétaire (2026-12-08 : « au-delà de 20 navires, c'est un cauchemar pour un joueur ») | `free`, `step` |
| `LOAN_FEE` | Frais de prêt court d'un prêt sur cargaison (choix du propriétaire 2026-12-24 : « what if the loan companies had a % fee for each loan bigger for shorter loans? ») : `share` du prêt, de moins en moins chaque… | `share`, `days` |
| `SHADOW_BANK` | Liste noire : la banque de l'ombre prête sa part de la flotte, pacte ou non (choix du propriétaire 2026-12-20 : « make it 40% and this perk will raise it to 60% ») ; le détenteur du méfait « Ennemi public… | `credit`, `full` |
| `BANK` | lend : part de la flotte prêtée hors pacte (bankShare) ; overdraft : intérêts d'un découvert, par an ; near : part du plafond de crédit à partir de laquelle l'écran prévient (Alertes, barre du haut) et le prêt… | `lowCash`, `warn`, `limit`, `limitFleet`, `noticeDays`, `lend`, `emptyDays`, `overdraft`, `near`, `dear` |
| `SHADOW_LENDER` | Pays sous embargo : pas de banque, un prêteur de l'ombre (sim/home.js tient son quota de colis) | `rate`, `star`, `from`, `quota`, `days` |
| `REP_BASE_CAP` | Infamie (affaires noires, sim/dark.js) : une tache définitive qui abaisse le plafond de réputation |  |
| `STANDING` | Conduite propre : la vertu monte doucement chaque mois sans geste gris ou noir ni marée noire depuis cleanDays jours (gain mensuel × (1 − vertu / 110)) | `cleanMonthly`, `cleanDays`, `forgiveTo`, `forgiveMonthly` |
| `VIRTUE_SOURCES` | Petites sources de vertu (et de confiance), toutes dégressives près du haut (× (1 − note / 110)) : useful : contrat livré à l'heure de céréales, café et cacao, fruits et viandes ou bois ; opportunity :… | `useful`, `opportunity`, `tenderTrust`, `tenderNeed`, `repeat`, `slow`, `slowStart`, `slowFull`, `slowDays`, `oil`, `oilFloor` |
| `ON_TIME` | Bilan du mois : chaque variation (après plafonds) est notée par cause, pour le résumé mensuel |  |
| `START_TRUST` | Confiance face aux concurrents (choix du propriétaire, 2026-11-28) : les chargeurs comparent votre fiabilité à celle du marché |  |
| `TRUST` | La confiance vise une cible (sim/trust.js) : base, plus rivals × l'écart de fiabilité avec le marché (adouci tant qu'il y a peu de livraisons : prior), plus deed par haut fait ; jamais sous floor, ni plus de… | `base`, `rivals`, `step`, `slip`, `maxSlip`, `memory`, `prior`, `floor`, `overshoot`, `deed`, `answer` |

### `sim/council.js`

Le conseil maritime (choix du propriétaire, 2026-12-08 : « players succeeding at reputation should have another impact on the game »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `MEASURES` | the subject of the file, just above | `inspections`, `patrouilles`, `charte`, `soutien` |

### `sim/course.js`

Le cap (choix du propriétaire, 2026-12-18) : où en est une compagnie face aux autres, sur chaque chemin de victoire

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `COURSE` | the subject of the file, just above | `from`, `every`, `behind`, `far`, `alarm`, `rich`, `pace`, `endless`, `road`, `switchAfter`, `switchEvery` |
| `COURSE_WORDS` | Les mots du juge, dans l'ordre : dans la course, en retard, loin derrière | `race`, `behind`, `far` |

### `sim/cover.js`

La première prise étouffée (choix du propriétaire, 2026-12-24 : « a shield for your first bad control for shadow players. only the first one, they need just this tiny shield » et « make the 1st star mafia protecting you provided you go further the dark side…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `COVER` | the subject of the file, just above | `star`, `days` |
| `COVER_JOBS` | Les missions qui comptent, pour l'écran |  |

### `sim/crew.js`

Expérience de l'équipage et spécialités

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `FAST_REPAIR_HOURS` | Spécialistes de l'entretien au niveau 3 : une remise en état, quelle qu'elle soit, prend au plus FAST_REPAIR_HOURS (economy.repairCost ; la part des travaux d'une détention aussi) |  |
| `TALK` | Beaux parleurs (choix du propriétaire, 2026-12-05) : part retirée, par niveau, des pénalités de retard, réserves, retenues et renégociations à l'encaissement (sim/payments.js) | `cut`, `prospect3`, `delay3` |
| `STOWAGE` | Logisticiens : capacité en plus par niveau (ils rangent mieux les cales, sim/tech.js shipDwt) ; au niveau 3, droits de port réduits de fees3 (economy.shipPortFee) | `hold`, `fees3` |
| `FIGHTERS` | Combattants : au niveau `watch`, des vigies armées repèrent les pirates de loin, + `look` de défense à l'approche (sim/piracy.js, choix du propriétaire 2026-12-21 : elles remplacent les barbelés posés par… | `watch`, `look`, `reward` |
| `CREW_CARE` | Usure de chaque partie du navire (carnet d'avaries, choix du propriétaire 2026-12-19) : − `wear` par niveau, la coque et le pont pour les spécialistes de l'entretien, les machines pour les mécaniciens experts… | `wear`, `speed` |
| `SKILLS` | Les spécialités de l'équipage : nom, icône, texte de tous les niveaux (`text`, au survol) et, sur une ligne, ce que donne chaque niveau (`each`) et ce qu'un niveau y ajoute (`at` ; le 3e, « a big advantage for… | `combat`, `entretien`, `mecanique`, `contrebande`, `logistique`, `negociation`, `briscard` |
| `BRISCARD_LEVEL` | le 4e niveau d'équipage (data/ships.js), débloqué au niveau 3 de la spécialité |  |
| `MAX_RANK` | niveaux d'une spécialité |  |
| `XP_STEPS` | jours de mer pour gagner chaque point (le 6e ajouté après les cinq d'origine) |  |
| `PORT_XP` | Port nouveau (choix du propriétaire, 2026-12-22 : un joueur le croyait déjà) : la première affaire de la compagnie dans un port donne tant de jours d'expérience à l'équipage qui la fait (honours.onPortDeal) |  |
| `TRAINING` | Demande du propriétaire (2026-12-29) : « since it's training, it could take a few days, but it can be done while navigating » | `days` |

### `sim/crewmove.js`

Les équipages qui restent quand leur navire s'en va (choix du propriétaire, 2026-12-30 : « The crew pool is fine, i just mean that it needs to be fully automated »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CREW_MOVE` | « a caboteur crew cannot just be top level on a panamax tanker » (le propriétaire, 2026-12-30) : sur un navire du même genre (les six genres du courtier, data/ships.js SHIP_CATEGORIES) ils gardent tout ; sur… | `keep`, `level` |
| `CREW_STAYS` | Les départs qui laissent l'équipage à la compagnie (`why` de core.removeShip) |  |

### `sim/dark.js`

Les affaires noires et leur contraire

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `DARK` | the subject of the file, just above | `board`, `homeCooldown`, `grudgeDays`, `grudgeSeize`, `detect`, `caughtInfamy`, `caughtVirtue`, `aiAccept`, `aiAcceptShadow`, `aiMaxDetect`, `rivalry` |
| `DARK_KINDS` | lv : l'étoile du gang qu'il faut pour se la voir proposer (sim/mafia.js) ; choix du propriétaire 2026-12-10 : les mieux payées et les plus risquées à ✮4, les autres à ✮3 | `armes`, `drogue`, `migrants`, `contrefacons`, `cigarettes`, `dechets`, `vip` |
| `VIP` | Passager de marque (choix du propriétaire 2026-12-09) : la douane le cherche deux fois mieux qu'un colis, jamais moins de 20 % ; trouvé, les autorités sont contentes (navire retenu heldDays jours, ni amende ni… | `detect`, `detectMin`, `heldDays`, `vendettaDays`, `blood`, `blast`, `aiPay` |
| `BULK_HOLDS` (inside this file only) | Ce navire peut-il prendre cette sorte d'affaire (DARK_KINDS ships) ? |  |
| `KIND_NEEDS` (inside this file only) | — | `cargo`, `bulk` |
| `SANCTION` | Cargaison sous sanctions (réseau de l'ombre, choix du propriétaire 2026-12-09) : le produit du port sous de faux papiers, pour un acheteur hors des pays qui appliquent les sanctions | `goods`, `payK`, `infamy`, `order`, `detect`, `lv` |
| `SUPPLY_LOAD` | La cargaison des pirates (sim/supplies.js) : jamais au tableau d'un gang, mais noire comme les autres une fois à bord | `name`, `low`, `icon`, `infamy`, `lv` |
| `BACK_DOORS` | La drogue et les clandestins visent surtout des pays qui font respecter les sanctions, fermés à une compagnie sur la liste noire (choix du propriétaire 2026-12-10, « Drugs at sea, migrants via a port ») : - la… | `migrants` |
| `DROP` | le largage au large d'un port fermé : pour ces affaires, avec ce risque de plus | `kinds`, `risk` |
| `RANSOM` | Saisie d'un navire (règle n° 1 : l'écran montre le même calcul) : caution de la justice quand la douane trouve une cargaison noire (part de la valeur du navire, plancher), rançon d'un gang pour le navire ou… | `bail`, `bailMin`, `ship`, `shipMin`, `crew`, `perSailor`, `fine` |
| `AFTERMATH` (inside this file only) | — | `armes`, `drogue`, `migrants`, `faux_billets`, `drogue_colis`, `armes_colis`, `medicaments`, `contrefacons`, `cigarettes`, `dechets`, `vip` |
| `CHARITY` | days : durée de l'appel d'une catastrophe (3 à 5 semaines, comme les lots soldés ; choix du propriétaire 2026-12-04, 6 jours avant : plus court qu'un trajet d'aide) | `rep`, `days`, `cooldown`, `randomRate`, `stormNm`, `stormForce`, `memory` |
| `AID_GOODS` | la cargaison d'une aide d'urgence, et ses chances d'être tirée |  |
| `DISASTER_PORTS` (inside this file only) | Ports exposés aux catastrophes hors tempêtes, et celles qui leur arrivent vraiment (relief, failles, deltas) | `chittagong`, `manille`, `karachi`, `jakarta`, `veracruz`, `valparaiso`, `mersin`, `colombo`, `ho_chi_minh`, `luanda` |

### `sim/deadship.js`

Le numéro d'un navire mort (demande du propriétaire, 2026-12-31 : « literally pay to remove embargo from the ship », « once a year », « some actions are required to unlock it ») : un gang soude sur un navire marqué le numéro OMI d'un navire qui n'existe plus

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `KIND` (inside this file only) | — | `Cargo`, `Vraquier`, `trolier`, `Gazier`, `Porte-conteneurs` |

### `sim/defects.js`

Carnet d'avaries (data/defects.js ; choix du propriétaire, 2026-12-19) : les règles

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `REPAIR_FACTOR` | Tarif d'un chantier selon sa taille (1 petit, 2 moyen, 3 grand), et ce que coûte un point d'état à remettre |  |

### `sim/economy.js`

Moteur économique : cours mondiaux, marchés locaux (offre et demande), carburant, réparations, valeur des navires, contrats de fret

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `FUEL_BASE` | $/t de fuel quand le cours des raffinés est à 1 |  |
| `HOLD_TYPES` | les sortes de cales, une par marché du fret |  |
| `CANAL_FEE` | $ par unité de jauge brute (Nord-Est : pilotes et brise-glaces) | `suez`, `panama`, `nsr` |
| `BID_ASK` | on achète 1 % au-dessus du cours, on vend 1 % au-dessous |  |
| `BALLAST` | ce qu'un contrat paie de plus pour le retour à vide et l'attente |  |
| `SPREAD` | écart de prix entre ports exportateurs et importateurs (× GOODS.spread) |  |
| `AI_FLEET` | taille de flotte visée par l'ordinateur, en « points » (habileté 1) |  |
| `CYCLE` | cycle mondial du fret : à-coups quotidiens et amplitude maximale (log) | `sd`, `max` |
| `AGING` | Décote des navires d'occasion (exposant de (1 - âge/durée de vie)) et hausse annuelle des frais fixes avec l'âge | `dep`, `opex` |
| `TUNING` | réglages d'équilibrage (tests) | `ballast`, `spread`, `aiFleet`, `cycleSd`, `cycleMax`, `dep`, `opexAge` |
| `FREIGHT_NORMAL` | Taux de fret « normal » (indice 100) |  |
| `FREIGHT_MIN` | bornes de l'indice du fret |  |
| `FREIGHT_REVERT` | Retour du fret vers le niveau du cycle : un écart se résorbe de 1/90 par jour (demi-vie d'environ deux mois) |  |
| `BALLAST_HOLD` | Trafics à sens unique (pétrole, gaz, fruits...) : le retour se fait presque toujours à vide | `divers`, `vrac`, `conteneurs`, `lourd`, `chimique`, `liquide`, `vehicules`, `gpl`, `gnl`, `frigo` |
| `EMBARGO_PREMIUM` | un contrat sous embargo paie un quart de plus |  |
| `TRADE_MARK` | La marque qu'un achat ou une vente laisse sur le prix d'un port (choix du propriétaire 2026-12-24 : « prices should be influenced more by past trades, and longer ») : `mark` fois l'effet de cette transaction… | `mark`, `days` |
| `SHAKEN` | Prix instable (une crise du monde, sim/events.js) : le cours mondial d'une marchandise bouge `k` fois plus fort jusqu'à `until`, sans pencher vers le haut ou vers le bas (en moyenne il vaut ce qu'il aurait… | `k` |
| `HANDLING_COST` | Coûts de manutention payés par le négociant ($/t), à l'achat et à la vente | `vrac`, `liquide`, `divers`, `conteneurs`, `chimique`, `gpl`, `gnl`, `vehicules`, `frigo`, `lourd` |
| `FUEL_STEPS` | Conseil des mécaniciens experts (sim/advice.js, plein automatique de actions.launch) : écart entre le prix attendu ailleurs et celui d'ici (> 0 : moins cher ici) |  |
| `NEWBUILD_AID` | Aide du pavillon aux navires neufs (FLAGS.subsidy) : elle baisse le prix payé, mais le navire revendu avant `years` ans en rend une part (au prorata du temps restant) | `years` |
| `SALE_SHARE` (inside this file only) | Ce que le courtier paie pour un navire : 95 % de sa cote, moins l'aide encore due (actions.sellShip et tous les boutons « Vendre » lisent ce chiffre) |  |
| `HANDLING` (inside this file only) | Cadence de manutention (t/jour) selon le port et le type de cale | `vrac`, `liquide`, `divers`, `conteneurs`, `chimique`, `gpl`, `gnl`, `vehicules`, `frigo`, `lourd` |
| `GEAR_SIZE` | Grues de bord (SHIP_TYPES.gear) : le navire se sert lui-même, un petit port le charge aussi vite qu'un port moyen (taille GEAR_SIZE) |  |
| `CONTRACT_DENSITY` | Densité de contrats : le volume total de fret ne doit pas croître avec le nombre de ports |  |
| `REGIONAL_NM` | Cabotage : petits lots vers les ports proches, le gagne-pain des petits navires |  |
| `BIG_DWT` | Grands volumes : cargaisons géantes au départ des ports profonds (brut, minerai, conteneurs) |  |
| `GIANT` | Cargaisons géantes : plus de GIANT.cargo tonnes, qu'un Capesize, un VLCC, un ULCC ou un porte-conteneurs géant prend d'un coup | `cargo`, `prime`, `ship`, `open` |
| `GOLDEN_CHANCE` | part des contrats qui sont une affaire en or |  |
| `GOLDEN_EXPRESS` | Affaire en or express (un tiers environ) : le chargeur exige un navire plus rapide que celui de référence et un délai sans marge (le voyage du navire de référence, plus 3 jours : qui la prend tard doit forcer… | `share`, `speed`, `deadline`, `pay` |
| `GOLDEN_LEAD` | Une affaire en or est la meilleure offre (choix du propriétaire 2026-12-12 : « the golden deals need to be golden ») | `priced`, `shown` |
| `LATE` | Retard : pénalité par jour (part de la paie), plafonnée ; spoil : la part d'une denrée périssable gâtée par jour | `day`, `max`, `spoil` |

### `sim/events.js`

Événements mondiaux et météo

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `OIL_CRISIS` | Crise mondiale du raffinage : durée (jours) ; sa fréquence est son poids dans EVENTS | `days` |
| `DROUGHT` | Sécheresse : le cours mondial de chaque marchandise × un tirage (choix du propriétaire 2026-12-29 : le café et la viande aussi) | `cereales`, `cafe_cacao`, `fruits` |
| `WORLD_EVENT` | Un événement du monde tiré par jour, environ (sans la marée noire ni le récif, tirés à part) | `perDay` |
| `CRISES` | Crises qui rendent des prix instables (choix du propriétaire 2026-12-31 : « some events should increase the volatility of some products, instead of moving it up or down », pour les marchandises qu'aucun… | `guerre_automobile`, `guerre_machines`, `guerre_manufactures`, `guerre_acier`, `guerre_bois`, `hiver_incertain` |
| `EVENT_MEMORY` | Mémoire du monde : un événement ne revient pas avant `repeat` jours, et son contraire n'arrive pas moins de `opposite` jours après lui (« le pétrole flambe » trois fois de suite, ou « trop de navires, les taux… | `repeat`, `opposite`, `against` |
| `THIRST` (inside this file only) | Les appels d'offres d'une sécheresse | `cereales`, `cafe_cacao`, `fruits` |
| `EVENTS` | Chaque événement modifie l'économie ; certains durent (canal fermé, grève) |  |
| `OUTSIDE_SPILL` | Marée noire d'un pétrolier étranger (choix du propriétaire) : environ une fois tous les quatre ans, près d'un port de côte fragile pris au hasard (non gelé) | `perDay` |
| `OUTSIDE_SPILL_EVENT` (inside this file only) | — | `id`, `possible` |
| `REEF_EVENT` (inside this file only) | — | `id`, `possible` |
| `SUEZ_CAUSES` | Fermeture du canal de Suez : la cause annoncée, puis la réouverture qui va avec | `echoue`, `tensions`, `accident` |
| `ZONES` (inside this file only) | Zones de formation des tempêtes : saison (mois 0-11), position, force (Beaufort), vitesse de déplacement (nœuds, vers l'est et vers le nord), probabilité par jour |  |
| `TROPICAL_LAT` (inside this file only) | — |  |
| `STORM_RAMP` | Force du vent (Beaufort) d'une tempête en un point, à l'heure t : montée en puissance les STORM_RAMP premières heures, déclin les STORM_RAMP dernières ; 4 hors de son rayon |  |
| `EMBARGO_LIFT` | Quand l'ordre des mers l'emporte (`at` ou plus pendant `months` mois d'affilée, compté le 1er du mois), l'Iran et le Venezuela sortent de l'embargo ; si la jauge retombe sous `back`, il revient | `at`, `months`, `back`, `notice` |

### `sim/family.js`

Les coups de la famille (choix du propriétaire 2026-12-19 : « We need to give shadow some tools to overwhelm the other 3 players if it leads… maybe there's a need to disrupt the other player's abilities to perform their rightfull actions that keep the balance…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `FAMILY` | the subject of the file, just above | `lasts`, `every`, `starLoss` |
| `FAMILY_MOVES` | price : son prix ; line : ce qu'il fait, en une ligne de la feuille d'ordre (une cinquantaine de signes) ; text : la phrase entière, dite à son acheteur ; told : la nouvelle annoncée à tous (date : sa fin) | `silence`, `conseil`, `douane` |

### `sim/far.js`

Un mouillage hors des listes (data/ports.js FAR_IDS), au plus un par partie, au nom de la compagnie qui l'a reçu (doc 19) : state.trident.far = { id, cid (à qui il est), cid0 (le nom qu'il porte), name, year }

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SEAS` (inside this file only) | Le pays de chaque mouillage : [ouest, est, sud, nord] ; un ouest plus grand que l'est passe la ligne de date | `large_1`, `large_2`, `large_3` |

### `sim/forcedsale.js`

Forcer une vente (QG stratégique, « Pour votre propre victoire » : sim/owntools.js ; sim/warroom.js MOVES.vente ; idée du propriétaire 2026-12-25 : « We should be able as the sole master to buy a boat to another player at a very high price (like 5x). […] most…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `FORCED` | Réglages (approuvés par le propriétaire le 2026-12-25, « Let's go with A » ; pas encore mesurés) | `name`, `price`, `owner`, `virtue`, `days`, `share`, `yearDays`, `aiOdds`, `aiKeep` |

### `sim/game.js`

Boucle de simulation : création d'une partie, avancée du temps heure par heure

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `COMPANY_COLORS` | ui/logos.js COLORS |  |
| `COMPANY_LOGOS` | — |  |
| `DIFFICULTIES` | Les niveaux de difficulté : la caisse de départ, l'habileté des concurrents (aiSkill, lue par sim/ai.js) et leurs ratés (data/aistyles.js) | `facile`, `normal`, `difficile`, `tresdifficile` |
| `DEFAULT_YEARS` | Durée d'une partie, proposée d'abord : 10 ans (choix du propriétaire, 2026-12-22 ; 5 avant : la première victoire tombe vers l'an 9 ou 10, docs/balance/history.md) |  |
| `DURATIONS` | — |  |
| `LISTING_MARKUP` (inside this file only) | Prix d'une annonce d'occasion, en part de la cote : jamais en dessous (une annonce sous la cote se revendait aussitôt avec bénéfice, et l'achat faisait monter la valeur nette : playtest du 28 novembre 2026) |  |
| `STARTER_DAYS` (inside this file only) | Annonces de départ : réservées un mois à la compagnie du port d'attache (actions.listingOpen) |  |
| `GEAR_NEWS` (inside this file only) | Un équipement d'avenir arrive (data/equipment.js `from`, choix du propriétaire 2026-12-13) : une ligne de nouvelles et, pour chaque compagnie humaine, une note `newgear` (son film, ui ; sans scène, le message) | `ia`, `rotors`, `nanos` |
| `ORDER_SAY` (inside this file only) | les cinq paliers de la jauge (orderBand), mêmes noms que la carte du classement | `-2`, `-1`, `0`, `1`, `2` |
| `PRICE_WEEKS` (inside this file only) | relevés gardés du cours mondial de chaque marchandise (un par semaine) : un an, la courbe de l'ardoise de Marchés |  |

### `sim/gangstars.js`

Les villes des gangs et l'étoile d'une compagnie auprès de chacun

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `HOME_STAR` | port de l'ombre : son gang vous connaît déjà |  |

### `sim/home.js`

Avantages du port d'attache : un coup de pouce vers les victoires les moins jouées

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `HOME` | the subject of the file, just above | `hubs`, `customs`, `parcels`, `takeoverFrom`, `takeoverMax`, `off`, `winter`, `winterPay`, `family`, `familyDays`, `familyDiscount`, `grade`, `gradeBonus`, `mafia`… (31) |
| `START_PORT` | Ports saisonniers choisis comme port d'attache : où trouver les premiers navires et contrats | `sabetta`, `prudhoe_bay`, `nome`, `churchill` |
| `KIND_LISTS` (inside this file only) | La nature du port (portKind, même avantages coupés) : 'ombre', 'place', 'hiver', 'famille', 'choix' (premier choix), 'mafia', 'marins', 'oreille', 'chantier', 'verte', ou null |  |
| `EVERYWHERE` (inside this file only) | Gagner ce port n'ajouterait rien : un avantage qui vaut partout, que la compagnie a déjà d'un autre port, au moins aussi fort |  |
| `TAX` | Impôt sur les bénéfices, prélevé le 1er sur le mois écoulé (game.monthly) et annoncé avant (Bureau, alertes) : le taux × le résultat du mois, rachats de compagnies mis à part (un achat, comme un navire, sinon… | `note`, `warnDays` |

### `sim/honours.js`

Hauts faits, records et méfaits

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `YEAR` (inside this file only) | — |  |
| `FAMILIES` | Familles de navires (cale principale) et marchandises légales : pour les records « complets » |  |
| `HONOURS` | Réglages (équilibrage : une victoire difficile mais atteignable vers dix ans) | `deedRep`, `aid`, `denounce`, `repelled`, `loyal`, `school`, `pavois`, `aidFull`, `cleanDays`, `cleanLevel`, `handsYears`, `justLoss`, `seasYears`, `seasDeliveries`… (33) |
| `MORAL` | Crédit moral (choix du propriétaire 2026-12-10, pour la victoire « La plus respectée ») : chaque haut fait tenu pardonne, sur MORAL.days jours glissants, MORAL.perDeed livraison en retard ou avariée : la… | `perDeed`, `days` |
| `IMAGE` | L'image (choix du propriétaire 2026-12-09) : chaque distinction tenue (haut fait, record, méfait) ajoute à la valeur de la compagnie IMAGE.k × n² de ses actifs, au plus IMAGE.cap | `k`, `cap` |
| `DEEDS` | Les hauts faits : comment chacun se gagne (progress) et l'avantage qu'il donne (perk ; ses nombres : PERKS, sim/perks.js) | `aide`, `sanstache`, `fideles`, `alerte`, `mainspropres`, `ecole`, `merspropres`, `pavois`, `pirates` |
| `RECORDS` | value : meilleure valeur de la compagnie ; binary : une collection, au premier qui la complète (son seuil) : il la garde tant que sa compagnie existe, quoi que fassent les autres (checkRecords) ; missing : ce… | `armada`, `villes`, `coup`, `ponctuel`, `glace`, `produits`, `ports`, `familles`, `avenir`, `capitaine` |
| `EVIL` | Les méfaits : de même, du côté de l'ombre | `couteau`, `passeur`, `embargo`, `marionnettiste`, `ennemi`, `fossoyeur` |
| `BADGES` | Deux hauts faits ou méfaits tenus (per) valent un record pour la légende, places fois au plus (idée du propriétaire 2026-12-25 : « Should we make 2 deeds / misdeeds count as records for legend? ») : elle… | `per`, `places` |

### `sim/hurricanes.js`

Ouragans (choix du propriétaire 2026-12-14, « les ouragans ne comptent presque pas ») : un cyclone tropical (ouragan, typhon, cyclone) de force 10 ou plus sur la route fait choisir le navire

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `HURRICANE` | the subject of the file, just above | `force`, `look`, `speed`, `hull`, `worn`, `wornK`, `cargo`, `avoidK`, `rejoin`, `waitMax`, `dayShare`, `gambler`, `near`, `warn`… (16) |

### `sim/ice.js`

Glaces saisonnières : ports qui ne s'ouvrent que l'été (Churchill, Nome, Sabetta, Prudhoe Bay) et passage du Nord-Est

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ICE` | the subject of the file, just above | `announce`, `iceClass`, `escortBase`, `escortPerDwt`, `escortIceClass`, `nsrHorizon`, `iceContract`, `season` |
| `ICE_PASSAGES` | Passages saisonniers (marqués comme des canaux sur la grille de routage) | `nsr` |
| `ICE_PLACES` | — |  |
| `ICE_SHIP` | Un navire de classe glace « type », pour les contrats qui lui sont réservés | `equipment` |

### `sim/incidents.js`

Incidents en mer : avaries, incendies, abordages, échouements, voies d'eau, cargaisons abîmées par le gros temps… Un navire vieux ou mal entretenu en subit bien plus, mais même un bon navire n'est jamais à l'abri d'un naufrage

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `INCIDENT_BASE` | par jour de mer |  |
| `RISK` | Réglages globaux (équilibrage, tests) | `incidents`, `inspections`, `sinking` |
| `NEAR_COAST_NM` | Tire un incident pour cette heure de mer (ou null) |  |
| `HIT` (inside this file only) | Ce que l'incident laisse au carnet (sim/defects.js) : ses points d'état deviennent des avaries de la partie touchée, en commençant par celle qui l'a causé (elle s'aggrave) ou celle qu'il fait d'habitude | `machine`, `incendie`, `abordage`, `echouement`, `voie_eau`, `gros_temps`, `froid`, `gite`, `blackout` |
| `WORN` | Navire usé aux yeux d'un port exigeant : état sous `below` %, sous `belowOld` % passé `oldAge` ans (écrit tel quel à l'écran) | `below`, `belowOld`, `oldAge` |
| `STORM_SINK_BELOW` | Autres seuils de l'état (marqués sur la barre d'état, ui/gauge.js) : sous STORM_SINK_BELOW une tempête de force 10 ou plus peut le couler (game.js) ; SEAWORTHY : l'assurance |  |
| `INSPECT_VIRTUE` | inspections dans un port attentif à l'image : × low sans vertu, × high à 100 | `low`, `high` |
| `HULL_CHECK` | Simple coque (SHIP_TYPES.singleHull) : à chaque escale dans un port exigeant, un vieux pétrolier risque un contrôle : amende et confiance perdue (comme une détention) | `odds`, `fineMin`, `finePerGt`, `trust`, `cleanPorts`, `cleanK` |
| `DETENTION` | Remise en état d'un navire immobilisé : les avaries qui l'immobilisent, au chantier du port (au prix fort, c'est urgent : DETENTION.yard, plus DETENTION.hours) ; sans chantier, une équipe envoyée sur place… | `yard`, `hours`, `team` |
| `SEA_SHARE` (inside this file only) | part du temps passé en mer |  |

### `sim/insurance.js`

Assurance de la compagnie : une formule au choix, une prime journalière par navire

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SEAWORTHY` | état du navire (%) sous lequel l'assureur ne paie rien |  |
| `PLANS` | Les formules : prime par an (rate, part de la valeur du navire) et ce que chacune rembourse : la coque (hull), les dommages aux tiers (pi), la cargaison (cargo) | `complete`, `coque`, `aucune` |

### `sim/leaders.js`

Les dirigeants de l'ordinateur (choix du propriétaire, 2026-12-18) : une compagnie de l'IA menée par un personnage (data/leaders.js) qui joue pour gagner

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BRAINS` (inside this file only) | — |  |
| `PLAN_LEANING` | Le tempérament de l'IA qui va avec chaque plan (sim/ai.js AI_LEANINGS) | `domination`, `reputation`, `legend`, `shadow` |

### `sim/leadersay.js`

Les dirigeants de l'ordinateur parlent aux joueurs (choix du propriétaire, 2026-12-18 : leurs portraits « quand ils agissent contre vous, quand ils parent vos coups, ou quand ils les subissent », et ils se vantent près de la victoire)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LEADER_TALK` | gap : jours entre deux paroles d'un dirigeant au même joueur ; apart : entre deux dirigeants ; quiet : le silence du début de partie ; keep : combien de moments chacun garde en mémoire ; back : jusqu'où il… | `gap`, `apart`, `quiet`, `keep`, `back` |
| `TURNED` (inside this file only) | Un souvenir : l'inverse d'aujourd'hui s'il vous l'avait fait (turned), ou ce que vous lui aviez fait et sa réponse (then, now) | `overtaken`, `lostRecord`, `lostTrident` |

### `sim/letter.js`

La lettre du mois (choix du propriétaire, 2026-12-22 : « just focusing on the important parts. really good. we need more of that in the game ») : ce que le mois a rapporté, puis les deux choses qui ont le plus compté, et rien d'autre

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LETTER` | the subject of the file, just above | `rows`, `standing`, `cost`, `costUsual`, `days`, `stock`, `unpaid`, `spanCost`, `office`, `survey` |
| `COSTS` (inside this file only) | Les postes dont on parle quand ils sortent de l'ordinaire |  |
| `SHIP_COST` (inside this file only) | — | `reparations`, `sinistres` |

### `sim/loan.js`

Le prêt de la banque au fil des jours (choix du propriétaire, 2026-12-29) : la caisse vide que le crédit libre couvre, et le prêt qui se rembourse tout seul le 1er du mois

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LOAN` | le prêt qui se rembourse seul : les mois de frais à garder en caisse, au choix ; un mois compte au moins `floor` ; `step` : la tranche de la banque | `months`, `floor`, `step` |

### `sim/lowrespect.js`

Une mauvaise réputation coûte au négoce honnête (choix du propriétaire 2026-12-24 : « give huge debuffs to players that have low respect. Let's make sure that legal trade is not interesting if you have low respect (illegal trade doesnt care) »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LOW_RESPECT` | the subject of the file, just above | `from`, `perPoint`, `perStar` |

### `sim/mafia.js`

La confiance de la Mafia : quatre étoiles par ville (choix du propriétaire, 2026-12-10)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `MAFIA` | the subject of the file, just above | `ladder`, `regain`, `home`, `board`, `contactsFrom`, `keep`, `contacts`, `loan`, `envelope`, `hideout`, `friend`, `ties`, `tiesMax`, `ai` |
| `STAR_NAMES` | ce que vous êtes pour un gang, de zéro à quatre étoiles |  |
| `STAR_PERKS` | L'avantage de chaque étoile dans sa ville (cumulés), pour l'écran | `1`, `2`, `3`, `4` |
| `FAVOURS` | — | `pret`, `enveloppe`, `planque` |
| `PARTNER` | Une ville sous embargo paie cher ce qui lui manque (sim/economy.js embargoFactor), et rien n'y arrêtait une compagnie qui revenait vendre la même cargaison tous les dix jours | `free`, `warn`, `window`, `loads`, `more`, `again`, `days`, `keep`, `loadMin`, `homeKeep`, `starCap`, `grudgeDays`, `ai` |

### `sim/maxcall.js`

L'appel à Max Mako avant d'acheter une cargaison (choix du propriétaire 2026-12-31 : « buy a goods trader advice that would be able to estimate the trend at arrival », « having an option to get a clearer picture could be good », et le trader du jeu, c'est Max)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `MAX_CALL` | clear : sa fourchette, en part de celle d'un joueur sans lui ; fee : sa part de ce qui est en jeu ; min : son prix le plus bas ; keep : les jours où son erreur reste la même pour une compagnie et une… | `clear`, `fee`, `min`, `keep` |

### `sim/migrations.js`

Mise à niveau des sauvegardes : le seul endroit où une partie enregistrée par une version précédente du jeu est remise au format actuel (ui/save.js : chargement et import de fichier)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SAVE_VERSION` | — |  |
| `STEPS` (inside this file only) | Étapes numérotées : STEPS[n] amène une sauvegarde de la version n − 1 à la version n | `3`, `4`, `5`, `6`, `7`, `8`, `9`, `10`, `11`, `12` |
| `OLD_COLORS` (inside this file only) | Ce qui manque est rempli, à chaque chargement (sans effet sur une partie à jour) : champs ajoutés au fil des versions, et nouvelles données du jeu (marchandises, ports, types de fret) absentes de la partie |  |
| `RETIRED_COLORS` (inside this file only) | Couleurs retirées de la palette (2026-12-16 : Ambre, Framboise et Brun se confondaient avec une autre sur la carte des régions) → la première libre de leur liste, puis de la palette (ui/logos.js COLORS) ; la… |  |
| `PALETTE` (inside this file only) | — |  |
| `OLD_GEAR` (inside this file only) | Équipements retirés du jeu (choix du propriétaire 2026-12-13) : barbelés (dans la protection anti-pirates), gardes (embarqués pour un voyage), navigation moderne et anti-incendie (remplacés par l'atelier de… | `barbeles`, `gardes`, `navigation`, `incendie` |

### `sim/navy.js`

Les opérations de la marine (choix du propriétaire 2026-12-28, « Build everything as written » ; son idée : « you could play a support role as a moving goods company for a big scale operation that move heavily the compass ») : l'outil des compagnies…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `NAVY` | the subject of the file, just above | `rep`, `every`, `answer`, `cargoes`, `days`, `gone`, `order`, `goods`, `fill`, `reach`, `ports`, `near`, `oilDays`, `aiShips`… (15) |

### `sim/order.js`

L'ordre des mers (choix du propriétaire, 2026-12-08 : « shadow companies should reach a level where some dark jobs actually could impact other players… some influence of the "order" could be lost… players succeeding at reputation should have another impact on…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ORDER` | the subject of the file, just above | `rest`, `drift`, `neutral`, `pullMonths`, `ramp`, `rampParcel`, `renown`, `lift`, `moves`, `hush`, `world`, `low`, `high`, `slides`… (15) |
| `COUNCIL` | Le conseil maritime (sim/council.js) : une compagnie à réputation 90 avec trois hauts faits y siège et, une fois par an, choisit une mesure de six mois, annoncée à tous trente jours avant | `rep`, `deeds`, `urgent`, `every`, `notice`, `lasts`, `order`, `inspect`, `charter`, `hunt`, `ask`, `backDays`, `backBoost` |
| `PREMIUM_REP` | Un contrat premium : confiance exigée de 40 ou plus (de 40 à 75, sim/economy.js) |  |
| `PREMIUM_SHARE` | Part des offres ouvertes qui sont premium au repos (mesurée sur un an de partie, 2026-12-08) : sert à viser le bon nombre de contrats premium en plus quand l'ordre monte |  |
| `MONTH_H` (inside this file only) | Traction de chaque compagnie (victoire « La flotte fantôme », sim/victory.js, choix du propriétaire 2026-12-09) : ce qu'elle a fait descendre la jauge, mois par mois (mois de 30 jours), gardé ORDER.pullMonths… |  |

### `sim/orders.js`

Ordres permanents des joueurs : la ligne régulière (↻) et le capitaine à la barre (🧭)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ORDERS` | the subject of the file, just above | `repairBelow`, `repairTo`, `callWorn`, `lineWaitDays`, `captainFee`, `captainLevel`, `callDays`, `recheckH`, `tradeShare`, `keepDays`, `keepCash`, `limits` |
| `MAX_DAYS_CHOICES` | voyage le plus long, en jours |  |
| `TRADE_CHOICES` | négoce au comptant, jusqu'à cette somme |  |
| `REPAIR_CHOICES` | passer au chantier sous cet état, % |  |
| `SEARCH_CHOICES` | jours de mer à vide pour chercher du travail |  |
| `WHY` (inside this file only) | Ce qui lui fait laisser un chargement, dit au joueur quand il l'appelle ; ASKS : les risques apparus depuis l'ordre, que « Accepter ce risque » règle (resumeOrders) | `embargo`, `pirates`, `wave`, `vendetta`, `worn`, `oil`, `polluting`, `shaken` |
| `ASKS` (inside this file only) | — | `papers`, `compassPirates`, `compassFine` |

### `sim/owntools.js`

« Pour votre propre victoire » : la seconde rangée du QG stratégique (idée du propriétaire 2026-12-25 : « i think everyone should have a tool that costs resources to help »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `OWN` | the subject of the file, just above | `share`, `every` |

### `sim/pact.js`

Pacte des actionnaires (choix du propriétaire 2026-12-19, doc 12 « Shareholders' pact ») : la flotte grandit au rythme des promesses faites au conseil, jugées à chaque réunion de fin juin, quand l'exercice (juillet à juin) se clôt

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PACT` | Les réglages du pacte (doc 12, choix du propriétaire 2026-12-19 ; chiffres proposés, non mesurés) : charter / floor : la charte de l'an 1 (navires, part de la flotte que prête la banque), plancher du plafond… | `charter`, `floor`, `tiers`, `goal`, `hold`, `holdFrom`, `holdShort`, `short`, `repHigh`, `repLow`, `repKept`, `missShips`, `brokenShips`, `missBank`… (23) |
| `REWARDS` | ce qu'une promesse tenue rapporte : des navires de plus, ou des tentatives de rachat |  |
| `PACT_KINDS` | les quatre promesses |  |
| `KIND_NAMES` | — | `profit`, `respect`, `dividend`, `honours` |
| `GRADE_NAMES` | « à la limite », pas « à la limite » (propriétaire 2026-12-21) | `kept`, `short`, `broken` |
| `HELD_WHY` (inside this file only) | — |  |
| `TASTE` (inside this file only) | Choix de l'ordinateur sans dirigeant (lu de son propre exercice, sans bascule à date fixe) : le palier le plus haut qu'il aurait tenu, dans le genre qui lui ressemble à palier égal ; aucune promesse s'il… | `conquerant`, `vertueux`, `ombre`, `batisseur` |

### `sim/patrols.js`

Forces de l'ordre en mer : garde-côtes des pays qui appliquent les sanctions et patrouilles anti-drogue des Caraïbes

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `COAST_R` (inside this file only) | Eaux surveillées : 200 milles autour des ports des pays qui appliquent les sanctions, et la grande zone de patrouille anti-drogue des Caraïbes |  |
| `PATROLS` | — |  |

### `sim/payments.js`

Encaissement des contrats : à la livraison, le client règle la somme convenue… en principe

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `DEFER_DAYS` | Retard de paiement d'un chargeur à la trésorerie tendue (jours) ; des beaux parleurs au niveau 3 le raccourcissent |  |
| `FOUL_LOSS` | Part du fret perdue en moyenne par un mauvais procédé (pour le choix des concurrents et du capitaine à la barre) | `faillite`, `contestation`, `differe` |

### `sim/periods.js`

Les comptes d'une période (choix du propriétaire, 2026-12-22 : « A quaterly maybe? » puis « Add all five ») : ce que la compagnie et chacun de ses navires ont fait depuis un repère

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PERIOD` | the subject of the file, just above | `quarter`, `year`, `young` |

### `sim/perks.js`

Avantages des hauts faits, records et méfaits (choix du propriétaire, 2026-12-08 : « records, deeds and misdeeds should give some kind of rewards or capacity, to reward players for reaching them, or unlock things »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PERKS` | the subject of the file, just above | `credit`, `aidPay`, `reserve`, `loan`, `crewXp`, `pirates`, `press`, `virtueCap`, `freeShips`, `tenderPay`, `golden`, `contracts`, `portFees`, `yard`… (21) |

### `sim/piracy.js`

Piraterie, version simple : votre défense, ceux qui tentent de monter à bord, puis un résultat en trois phases (approche, abordage, combat à bord)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PIRACY_ZONES` | lon, lat : où se pose le pavillon pirate sur la carte rate : probabilité d'attaque par jour passé dans la zone (ajustée quand les cercles sont devenus des contours : même exposition moyenne… |  |
| `PORT_PIRATES` | Pirates autour d'un port que personne n'a aidé (sim/sequels.js) : un cercle de `radius` milles autour de lui | `radius`, `odds`, `knots`, `step`, `strength`, `level` |
| `ATTACKERS` | Qui attaque, selon sa force : le premier dont la force ne dépasse pas `max` |  |
| `LOOT` (inside this file only) | Pillage d'un navire à citadelle ($, × racine de la taille) ; sert aussi de base à la prime des assureurs (combattants) |  |
| `PIRACY` | Tension et événements (choix du propriétaire 2026-12-09) | `repFrom`, `repDef`, `wave`, `recession`, `drought`, `supply`, `ask`, `release`, `deal`, `dealDays` |
| `GUARDS` | Gardes armés pour un voyage (choix du propriétaire 2026-12-13 : plus d'équipe payée chaque jour, à vie) : cochés à l'appareillage, payés au départ `day` $ par jour dans les eaux des pirates (au moins… | `day`, `minDays`, `fight` |

### `sim/plots.js`

Coups bas entre compagnies (les coups contre un concurrent sont au QG stratégique, sim/warroom.js, depuis le 2026-12-20)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `EXPOSE` | débauchage d'un chargeur : risque que l'affaire s'ébruite | `poach` |
| `SCANDAL` | ce que coûte l'affaire quand elle s'ébruite : points de vertu, amende | `poach` |
| `TIP_DETECT` | fouille quasi certaine d'un navire dénoncé |  |
| `TIP_REWARD` | prime de l'informateur : part de l'amende |  |
| `TIP_DAYS` | jours où un navire dénoncé reste attendu par la douane |  |
| `TIP_DARK` | Dénoncer une cargaison noire (choix du propriétaire 2026-12-09 : l'outil d'une compagnie honnête contre l'ombre, « it needs to be reasonable ») : × k les chances de fouille, au plus cap (jamais moins que sans… | `k`, `cap`, `days`, `price`, `virtue`, `every` |
| `AI_POACH_CHANCE` | Une fois par mois : débaucher un chargeur ; une compagnie vertueuse dénonce la cargaison noire de la liste noire |  |

### `sim/pollution.js`

Pollution : une cargaison dangereuse qui se déverse en mer (naufrage, échouement, abordage, voie d'eau) coûte un nettoyage, surtout près des côtes

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CLEANUP_RATE` | $ par tonne de « pollution équivalent brut » |  |
| `OPEN_SEA_FACTOR` | déversement au large, loin des côtes |  |
| `COAST_FACTOR` | déversement près d'une côte (à l'approche ou au départ d'un port) |  |
| `BAN_DAYS` | pollueur négligent : le pays lui ferme ses ports |  |
| `FUEL_POLLUTION` | fuel lourd des soutes : aussi tenace que le brut |  |
| `FRAGILE` | Côte fragile : nettoyage × factor, vertu −virtue (au lieu de −2 à −20 selon la facture), et la ville ferme son port aux pétroliers sans coque renforcée du pollueur pendant banDays (les navires déjà en route et… | `factor`, `virtue`, `banDays` |

### `sim/proofs.js`

Refaire la preuve d'un record : ce qu'une enquête (« Contester un record », sim/warroom.js) demande à son détenteur, et ce qu'un record rouvert (« Rouvrir un record », sim/reopen.js) demande aux deux compagnies

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PROOF` | Environ un quart du seuil du record, × le cran (PROOF_MULT, arrondi au-dessus) | `ponctuel`, `glace`, `villes`, `coup`, `coupShare`, `produits`, `ports`, `familles`, `armada`, `avenir` |
| `PROOF_MULT` | par cran : une, deux ou trois sortes payées (WAR.mult) |  |

### `sim/prospect.js`

Démarchage des chargeurs : quand rien ne convient au port, vos commerciaux proposent le navire aux chargeurs (comme un armateur annonce un navire libre)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PROSPECT` | the subject of the file, just above | `hours`, `base`, `perSize`, `rep`, `loyalty`, `office`, `talk`, `min`, `max`, `lead`, `leadNm`, `pay`, `ai` |

### `sim/regions.js`

Les sept mers du monde : de grands groupes de ports (les chantiers de réparation les plus proches, sim/defects.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `GROUPS` (inside this file only) | Les groupes du choix du port d'attache qui font chaque mer ; MOVE : un port déplacé d'une mer à une autre | `eur`, `afr`, `moy`, `ias`, `aeo`, `ame`, `gno` |
| `MOVE` (inside this file only) | — | `djibouti` |
| `NAMES` (inside this file only) | — | `eur`, `afr`, `moy`, `ias`, `aeo`, `ame`, `gno` |
| `SEA_IDS` (inside this file only) | — |  |

### `sim/reopen.js`

Rouvrir un record (QG stratégique, « Pour votre propre victoire », sim/owntools.js ; approuvé par le propriétaire le 2026-12-26, « yes it works » ; pas encore mesuré)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `REOPEN` | the subject of the file, just above | `name`, `days`, `half`, `by`, `holder`, `aiMonths`, `aiLead` |
| `EXTRA` (inside this file only) | Ce qu'une preuve faite ajoute à la barre du record pris (honours.js moveRecord) : pour les records qui se comptent | `villes`, `glace`, `ponctuel` |

### `sim/routeflags.js`

Les risques d'un trajet, vus par un ordre permanent (sim/orders.js, règle 1) : une liste de marqueurs

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `FLAG_TEXT` (inside this file only) | — | `pirates`, `embargo`, `gang`, `vendetta`, `single-hull`, `fake-cert`, `papers`, `ice`, `worn` |

### `sim/routing.js`

Calcul des routes maritimes sur la grille mer/terre (0,5°)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `NM_PER_DEG` (inside this file only) | — |  |
| `SEARCHES_KEPT` (inside this file only) | recherches gardées en mémoire (3 Mo chacune au plus) |  |
| `PLACES` (inside this file only) | l'ordre des ports dans un paquet de routes (pack) |  |
| `NARROWS` (inside this file only) | Détroits d'une seule cellule (tools/build_world.mjs) : route() compare avec et sans, et garde le plus court | `sonde`, `kanmon` |

### `sim/sail.js`

La voile (SHIP_TYPES.sail : le voilier que garde le vainqueur de la grande course, sim/trident/prizes.js) : ni soutes ni fuel, c'est le vent qui décide de la vitesse, pas la réglette

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `WINDS` (inside this file only) | latitude, vent : −1 vers l'ouest, 1 vers l'est, à pleine force |  |
| `STEP` (inside this file only) | La vitesse, en nœuds, d'un voilier sur cette route |  |

### `sim/seajobs.js`

Les missions spéciales de l'ordre des mers (choix du propriétaire, 2026-12-22 : « what could we do with the current order of the sea gauge, without disrupting the win condition of shadow? I would really like to see being usefull » ; carte « Open special jobs…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `TRIES` (inside this file only) | tirages au plus pour trouver un contrat qui convient ; sinon, demain |  |

### `sim/shadow.js`

La flotte fantôme : la liste noire internationale

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BLACKLIST` | the subject of the file, just above | `infamy`, `warn` |

### `sim/shady.js`

Commerce gris (embargos) et noir (colis discrets)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `TAINT_DAYS` | jours pendant lesquels un navire garde la trace d'un port sous embargo |  |
| `PARCEL_HOLD` | Jours d'immobilisation quand la douane trouve un colis discret (écrits tels quels avant de le prendre, règle n° 1) |  |
| `SEIZURE` | Ce que coûte un colis trouvé, au port ou en mer : k fois sa paie (au moins min) et de la vertu (lus aussi par un dirigeant avant d'en prendre un) | `min`, `first`, `next` |
| `SANCTION` | L'amende : share de tout ce que le navire a commercé avec ces pays pendant son marquage, entre min et max ; × offFlag sous un pavillon qui n'applique pas les sanctions (les autres paient plein tarif) | `share`, `min`, `max`, `offFlag` |
| `SANCTION_VIRTUE` | vertu perdue quand l'amende tombe |  |
| `PAPERS` | Dans un port louche, le gang rebaptise un navire marqué par l'embargo et le passe sous un pavillon de complaisance : le tampon disparaît | `share`, `min`, `hours`, `trace`, `fineK`, `held`, `virtue`, `rate` |
| `CONCEAL_STEPS` | Échelle de discrétion affichée au joueur (1 voyant … 5 insoupçonnable), pour un facteur ci-dessus ou la seule coque d'un modèle (courtier) |  |
| `STEP_UP` (inside this file only) | Le passeur (méfait, sim/perks.js) : un cran de mieux sur cette échelle |  |
| `FINE_SHARE` | L'amende d'une prise rapportée aux actifs de la compagnie : dite sur l'offre dès `show`, en alerte dès `sink` (et par Viktor) ; l'ordinateur de l'ombre refuse au-delà de `sink`, ou si risque × amende dépasse… | `show`, `sink`, `expect` |

### `sim/specialty.js`

La spécialité de chaque conseiller, quel que soit celui que le joueur a choisi (demande du propriétaire, 2026-12-31 : « it would be cool if every advisor is appearing for their specialty ») : Petruța forme les équipages avancés et mène la première partie…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `AID_ENDS` (inside this file only) | — |  |
| `TRAINER` | Qui forme à chaque niveau d'équipage, et ce qu'il dit la première fois qu'on lui confie des marins | `1`, `2` |
| `TRAINER_SAYS` (inside this file only) | — | `petruta`, `viktor` |

### `sim/stunts.js`

Les exploits de « Compagnie légendaire » (choix du propriétaire 2026-12-28, « Build everything as written » ; son idée : « ask the legend player to perform specific stunts? ») : quand son premier compte à rebours démarre, trois des quatre sont tirés pour la…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `STUNTS` | the subject of the file, just above | `drawn`, `photo`, `turn`, `stops` |
| `STUNT_IDS` | — |  |
| `STUNT_INFO` | — | `photo`, `soleil`, `tour`, `quai` |

### `sim/supplies.js`

Ravitailler les pirates (choix du propriétaire 2026-12-28, « Build everything as written » ; son idée : « Could the job be... helping pirates? ») : l'outil de la flotte fantôme pour faire baisser le cap moral, ouvert à toute compagnie « de la famille » (✮4)…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SUPPLY` | the subject of the file, just above | `every`, `star`, `share`, `pay`, `order`, `near`, `keep`, `aiDump`, `aiRisk` |

### `sim/takeover.js`

Rachat d'une compagnie concurrente : la règle de taille (choix du propriétaire, 1er décembre 2026) et le vote des actionnaires (choix du propriétaire, 2026-12-17 : « pourquoi les actionnaires vendraient-ils si on ne leur offre que ce qu'ils ont déjà ? » ;…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `TAKEOVER` | the subject of the file, just above | `size`, `offerMin`, `offerMax`, `offerStep`, `fee`, `odds`, `waitDays`, `minLevel`, `warnAt`, `rewarnDays`, `minWorth`, `voteDays`, `bidDays`, `reprieveDays`… (22) |
| `NO_BUYS` | Plus de tentative accordée par le conseil (sim/pact.js) : la raison, une phrase entière |  |
| `DISMANTLE` | Démanteler une compagnie de la liste noire | `huntDays`, `huntPer`, `huntMax` |
| `BREAK` | Briser un concurrent trop endetté (choix du propriétaire 2026-12-20, « buy or break ») | `graceDays`, `virtue`, `watch` |
| `YEAR` (inside this file only) | — |  |

### `sim/trade.js`

Négoce : appels d'offres des villes et financement des cargaisons

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `OPPS` | Appels d'offres, lots soldés, lots louches, vente aux enchères, commande annulée, appels à l'aide d'urgence, récifs à replanter (sim/reefs.js) et missions spéciales de l'ordre des mers (sim/seajobs.js) : au… | `max` |
| `TENDER` | Appels d'offres | `chance`, `max`, `premium`, `premiumMin`, `premiumMax`, `days`, `lots`, `minQty`, `maxQty` |
| `TENDER_WHY` (inside this file only) | Pourquoi une ville lance un appel d'offres (dit sur la carte et dans les nouvelles), et le remerciement qui suit chaque livraison | `cereales`, `minerai`, `charbon`, `engrais`, `brut`, `raffines`, `manufactures`, `machines`, `acier`, `cafe_cacao`, `bois`, `chimie`, `gpl`, `gnl`… (18) |
| `TREND_STEP` | Tendance du cours d'ici l'arrivée, sentie par les vieux briscards (spécialité au niveau 3) : 'fixed' si l'appel d'offres prend toute la cargaison, sinon 'up' / 'flat' / 'down' selon l'écart entre le cours… |  |
| `VERDICT` | Au départ d'une cargaison de négoce (joueur humain), le cours que les écrans montraient pour le port visé (quoteSellNow, par tonne saine, appel d'offres compris) est gardé sur la cargaison (cargo.aim) | `cuts`, `names` |
| `LOT` | L'inverse d'un appel d'offres, à moindre enjeu : un négociant d'un port exportateur solde un petit lot à prix fixe sous le cours (surplus, commande annulée, entrepôt qui ferme) | `chance`, `max`, `discount`, `discountMin`, `discountMax`, `days`, `lots`, `minQty`, `maxQty`, `trust`, `never` |
| `LOT_STORIES` (inside this file only) | L'histoire du lot : pourquoi ce négociant solde, dite sur la carte et dans les nouvelles |  |
| `DUBIOUS` | Dans un port louche, le gang du coin écoule un petit lot sans papiers, bien sous le cours | `chance`, `max`, `discount`, `discountMin`, `discountMax`, `days`, `lots`, `minQty`, `maxQty`, `papers`, `check`, `fine`, `virtue`, `trust`… (15) |
| `DUBIOUS_STORIES` (inside this file only) | — |  |
| `FINANCE` | Financement des cargaisons | `dueDays`, `lateFee`, `destFee`, `profiles`, `destLtv`, `destRate`, `trackLtv`, `trackRate`, `trackMax` |

### `sim/trident/acts.js`

Ce qu'une compagnie fait pour le défi de l'été (joueur ou ordinateur) : fouiller un port, charger une pièce ou du grain, vendre la cargaison de Max, passer un contrat à une associée, acheter une épave d'Augustin, décider du sort de la caisse

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ERRANDS` (inside this file only) | ship.errand : { k, port } ; null : rien | `ten`, `crate`, `light`, `cargo` |

### `sim/trident/aims.js`

Ce que l'été apporte à la victoire que vise un dirigeant de l'ordinateur (choix du propriétaire, 2026-12-26 : « yes please » à « should each leader go harder for the prizes that help their own victory? »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `AIM` (inside this file only) | point : ce que vaut au moins un point de route pour un dirigeant, en part de sa compagnie (une victoire vaut deux compagnies) ; plus, quand son cerveau le paie déjà plus cher (sim/brains/planner.js M.pi) | `point`, `near`, `most`, `spare`, `star` |

### `sim/trident/bottle.js`

La même bouteille pour tous (Augustin) : le 1er juin, chaque compagnie reçoit en prêt le même vieux caboteur, au même quai, avec la même caisse à bord pour acheter des marchandises (ship.lent, sim/trident/lent.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BOTTLE` | the subject of the file, just above | `id`, `rows` |

### `sim/trident/brief.js`

La mallette (Viktor) : chaque compagnie inscrit deux navires (enter.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `BRIEF` | the subject of the file, just above | `id`, `rows` |

### `sim/trident/call.js`

L'appel (Grace) : chaque compagnie inscrit un navire de secours (enter.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CALL` | the subject of the file, just above | `id`, `open`, `rows` |

### `sim/trident/cargo.js`

La même cargaison pour tous (Max) : le 1er juin, chaque compagnie reçoit la même drôle de cargaison, sur le pont du navire qu'elle choisit avant le 1er juillet, à côté de sa cargaison

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CARGO` | the subject of the file, just above | `id`, `rows` |

### `sim/trident/cities.js`

Deux villes, un port (Petruța) : deux petites villes du même continent veulent le même port

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CITIES` | the subject of the file, just above | `id`, `fits`, `ports` |

### `sim/trident/crate.js`

La caisse disparue (Viktor) : une caisse est cachée dans un port

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SEARCH` | ship.busyWhat pendant la fouille |  |
| `SIGNS` (inside this file only) | Ce qu'un indice peut dire d'un port : [oui, le texte si c'est vrai, le texte si c'est faux] | `nord`, `equateur`, `suez`, `atlantique`, `malacca`, `chantier`, `profond`, `gaz`, `autos` |
| `TRADED` (inside this file only) | — |  |
| `CRATE` | — | `id`, `rows` |

### `sim/trident/dance.js`

La vieille dame danse encore (Augustin) : un navire de plus de quinze ans, choisi avant le 1er juillet

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `DANCE` | the subject of the file, just above | `id`, `open`, `rows` |

### `sim/trident/drift.js`

La mer de l'été, pour les jeux qui s'y laissent porter (la bouteille à la mer, la route des baleines) : le courant en un point, lu dans les courants de la carte (data/currents.js), et la dérive d'un flotteur

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `STEP` (inside this file only) | Un flotteur ({ lon, lat, ux, uy }, son dernier cap) pendant tant d'heures, pas à pas |  |
| `POINTS` (inside this file only) | Les huit directions, comme on les dit : « vers le nord-est » |  |

### `sim/trident/ducks.js`

La bouteille à la mer (Augustin) : trois bouteilles par compagnie, jetées de n'importe quel navire en mer, là où il est (sim/trident/acts.js throwBottle)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `DUCKS` | the subject of the file, just above | `id`, `open`, `rows` |

### `sim/trident/elsewhere.js`

La cargaison confidentielle du Conseil maritime, portée ailleurs (l'idée du propriétaire, 2026-12-30 : « when you are Mafia level 2, you could ship it elsewhere »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LETTER` (inside this file only) | du fil des personnages : elle ne reproche rien |  |
| `BOOM` (inside this file only) | les mots du propriétaire |  |

### `sim/trident/grainplan.js`

Ce que l'ordinateur fait du grenier vide (choix du propriétaire, 2026-12-28 : « please teach the players to fill the granary as well »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PLAN` (inside this file only) | care : ce qu'elle accepte de perdre pour que le grenier ne reste pas vide (un an de pirates autour de trois ports, et pas de trident), en part de ce qu'elle vaut | `care`, `over`, `trip`, `work`, `empty`, `far`, `lure`, `crew`, `keep`, `least` |

### `sim/trident/granary.js`

Le grenier vide (Grace) : trois ports d'un même continent manquent de grain

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CONTINENTS` (inside this file only) | là où trois ports peuvent manquer de grain et voir venir des pirates |  |
| `GRANARY` | the subject of the file, just above | `id`, `rows` |

### `sim/trident/habit.js`

Un jeu de l'hôte de passage : le continent où chaque compagnie a le plus livré ces TRIDENT.guest.months derniers mois est noté le 1er juin ; la plus petite part de ses livraisons de l'été sur ce continent l'emporte, avec TRIDENT.guest.least livraisons au moins

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `HABIT` | the subject of the file, just above | `id`, `open`, `rows` |

### `sim/trident/kit.js`

Ce que partagent les jeux du Trident (sim/trident.js, un fichier par jeu ici) : les compagnies en lice, ce qu'elles valent ensemble, les dates de l'été, et les tirages (à part : la suite aléatoire de la partie ne bouge pas)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `NOT_HERE` | Ce port n'a rien à voir avec le défi : l'écran n'en dit rien |  |

### `sim/trident/known.js`

Un jeu de l'hôte de passage : la livraison de l'été que cette partie connaissait le moins

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `KNOWN` | the subject of the file, just above | `id`, `open`, `rows` |

### `sim/trident/light.js`

Le grand ouvrage (Petruța) : neuf pièces attendent dans neuf ports, trois près (1 point), trois plus loin (2), trois très loin (3)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PIECE` | ship.busyWhat pendant qu'on la charge |  |
| `DOCKS` (inside this file only) | Ce qu'un nouveau terminal apporte : la cale, et la marchandise que le port se met à importer (comme les grands travaux) |  |
| `LIGHT` | — | `id`, `fits`, `rows`, `ports`, `build` |

### `sim/trident/makeover.js`

La seconde jeunesse (Augustin) : chacun achète un navire fatigué avant le 1er juillet, l'une des cinq épaves d'Augustin (les mêmes pour tous, chacun reçoit la sienne) ou une trouvaille du courtier sous 60 % d'état

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CHEAP` (inside this file only) | toujours là : à la portée de toutes les caisses |  |
| `MAKEOVER` | the subject of the file, just above | `id`, `rows` |

### `sim/trident/mandate.js`

La parole de Grace : pendant un an après sa nuit du Trident, le Conseil maritime confie ses contrats à la compagnie gagnante (choix du propriétaire, 2026-12-30 : « What if it allowed you to unlock Sea council contracts […] only reachable for 1 year, that are…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `AFTER_NEWS` (inside this file only) | La nouvelle qui suit, dans la ville d'arrivée ({p}) |  |

### `sim/trident/minds.js`

Ce que l'ordinateur fait du défi de l'été : toutes ses compagnies, dirigeants compris, avec les règles et les indices du joueur

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `STEPS` (inside this file only) | Ce que vaut un pas de plus (un pays, un drapeau, un voyage de grain), sur les STEPS d'un bel été : une chance égale pour toutes, et, à la mesure de son envie, le calcul d'un joueur qui veut gagner |  |
| `SHARED` (inside this file only) | — |  |

### `sim/trident/ninety.js`

Quatre-vingt-dix jours autour du monde (Leo) : chaque compagnie choisit un navire avant le 1er juillet ; chaque nouveau pays où il décharge une cargaison d'au moins un quart de sa cale compte pour un

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `NINETY` | the subject of the file, just above | `id`, `open`, `rows` |

### `sim/trident/paint.js`

Qui a le tableau ? (Viktor) : vingt-quatre navires, autant que possible par compagnie ; l'un d'eux porte un tableau, et personne ne le lui a dit

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `STEPS` (inside this file only) | Ce qu'un indice peut dire, par sorte : [{ k, is(navire), say |  |
| `SIGNS` (inside this file only) | — | `age`, `size`, `load`, `place`, `kind` |
| `ORDER` (inside this file only) | la sorte de chaque indice ; aucune ne coupe bien : toutes |  |
| `PAINT` | the subject of the file, just above | `id`, `fits`, `rows` |

### `sim/trident/pairs.js`

Drôles d'associés (Max) : la plus riche avec la plus pauvre, la deuxième avec l'avant-dernière… trois ensemble au milieu si le nombre est impair

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PAIRS` | the subject of the file, just above | `id`, `fits` |

### `sim/trident/plankit.js`

Ce que partagent les plans de l'ordinateur pour les défis de l'été (minds.js, plans.js, seaplans.js) : ses navires libres, le chargement, les jours de mer, le navire (ou les navires) qu'il inscrit, et l'escale en chemin

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ASIDE` (inside this file only) | milles de détour, à vol d'oiseau, au-delà desquels il n'essaie pas |  |

### `sim/trident/plans.js`

La suite de minds.js : ce que l'ordinateur fait des jeux de la deuxième vague (le sans-faute, la vieille dame, les deux villes, le grand ouvrage, la cargaison de Max, les associés, la bouteille d'Augustin ; ceux qui se jouent en mer : seaplans.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LEG` (inside this file only) | milles : un voyage ordinaire du sans-faute |  |
| `SUMMER` (inside this file only) | $ : un bel été pour lui |  |
| `VOTES` (inside this file only) | voix d'un bel été : ces petites villes commandent peu |  |
| `PIECES` (inside this file only) | pièces de deux points d'un bel été |  |
| `PLANS` | — |  |

### `sim/trident/prizes.js`

Les prix du Trident, remis la nuit du 15 septembre (sim/trident.js)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `WET` (inside this file only) | jamais un pétrolier (choix du propriétaire) |  |

### `sim/trident/promise.js`

La promesse scellée (Max) : avant le 10 juin, chacun scelle de combien son été battra la barre, en %

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PROMISE` | the subject of the file, just above | `id`, `rows` |

### `sim/trident/race.js`

La grande course (Leo) : le même voilier prêté à chaque compagnie, pour traverser un océan et revenir, en quatre étapes

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LEGS` | étapes du tour du monde |  |
| `RACE` | — | `id`, `rows` |

### `sim/trident/seaplans.js`

La suite de plans.js : ce que l'ordinateur fait des jeux qui se jouent en mer (la grande course, l'appel, les baleines, la mallette, la bouteille à la mer) et du tableau

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CREW` (inside this file only) | personnes d'un appel ordinaire |  |
| `SIGHTS` (inside this file only) | observations d'un bel été ; milles de détour au-delà desquels il n'essaie pas |  |
| `STRETCH` (inside this file only) | jours : un pas du classement |  |
| `GOOD` (inside this file only) | milles : une bonne bouteille, jetée le 1er juin |  |
| `SEA_PLANS` | — |  |

### `sim/trident/stop.js`

S'arrêter en chemin pour le défi de l'été (choix du propriétaire, 2026-12-31 : « Yes, she stops and the client waits ») : un navire qui a déjà où aller fait escale, cargaison à bord, dans un port du Trident, puis repart tout seul vers le port où on l'attend

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `JUST` (inside this file only) | milles : un canal franchi à l'instant ne se repaie pas |  |
| `STAY` (inside this file only) | heures à quai ; ailleurs, il repart aussitôt | `search`, `piece` |

### `sim/trident/streak.js`

Le sans-faute (Leo) : chaque compagnie choisit un navire avant le 1er juillet

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `STREAK` | the subject of the file, just above | `id`, `open`, `arrived`, `late`, `rows` |

### `sim/trident/ten.js`

Dix drapeaux (Petruța) : dix drapeaux par compagnie pour l'été ; chaque livraison dans un port en plante un

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `TEN` | the subject of the file, just above | `id`, `open`, `ports`, `rows` |

### `sim/trident/wait.js`

Un jeu de l'hôte de passage : un petit port, et une nuit entre le 10 juillet et le 10 août que personne ne connaît

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `WAIT` | the subject of the file, just above | `id`, `fits`, `open`, `rows` |

### `sim/trident/whales.js`

La route des baleines (Grace) : cinq groupes suivent chacun un courant de la carte, 30 à 60 milles par jour, et font demi-tour au bout

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PODS` | — |  |
| `MONDAY` (inside this file only) | le premier lundi de la partie (le 4 janvier 2027) |  |
| `WHALES` | — | `id`, `rows` |

### `sim/util.js`

Générateur pseudo-aléatoire reproductible (mulberry32) : l'état tient dans la sauvegarde, donc une partie rechargée continue exactement de la même façon

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `HOURS_PER_DAY` | — |  |
| `START_YEAR` | une partie commence le 1er janvier de cette année |  |
| `MONTHS` | — |  |
| `MONTHS_SHORT` (inside this file only) | — |  |

### `sim/victory.js`

Conditions de victoire (en plus du classement à la fin du temps imparti)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `VICTORY` | the subject of the file, just above | `repLevel`, `repHoldDays`, `repHoldGrace`, `repDeeds`, `repOrder`, `legendRecords`, `legendHoldDays`, `shadowOrder`, `shadowHoldDays`, `retell`, `alerts` |
| `VICTORY_KINDS` | les quatre chemins |  |
| `VICTORY_INFO` | Le nom, l'icône et le texte de chaque victoire (ses nombres : VICTORY, plus haut) | `domination`, `reputation`, `legend`, `shadow` |

### `sim/viktorcall.js`

L'appel à Viktor Grom avant d'appareiller (choix du propriétaire 2026-12-31 : « if he could actually tell you if you gonna get caught [...] for a significant price (not only money), that would be great », « a crew point and money is a great idea », « let's…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `VIKTOR_CALL` | from, to : il ne se montre que si le voyage a de `from` à `to` de chances de finir arrêté (en dessous, rien à dire ; au-dessus, l'écran le dit déjà) ; right : la part de ses réponses qui sont justes, au moins… | `from`, `to`, `right`, `fee`, `min`, `keep` |
| `IDS` (inside this file only) | — |  |

### `sim/warroom.js`

QG stratégique (« War room » en anglais) : six coups contre un concurrent, à la place des campagnes (choix du propriétaire 2026-12-20, option A : « real leverage » au lieu de « multiple thorns on the side »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `WAR` | Réglages (les nombres approuvés par le propriétaire le 2026-12-20, « Yes, build it » ; pas encore mesurés) | `share`, `worthFloor`, `trust`, `virtue`, `infamy`, `pawnDays`, `shipDays`, `loyalty`, `wear`, `mult`, `every`, `leverDays`, `leak`, `leakVirtue`… (24) |
| `ROUTES` | les deux façons de payer un coup | `official`, `under` |
| `MOVES` | Les coups contre un rival : le chemin visé, et ce qu'on peut payer, officiellement ou sous la table | `contester`, `doute`, `barrer`, `contact`, `frapper`, `vente`, `rouvrir` |
| `MOVE_OF` | Le coup qui vise chaque chemin de victoire | `legend`, `reputation`, `domination`, `shadow` |
| `RES` | Ce qui paie un coup | `argent`, `confiance`, `hautfait`, `record`, `tentative`, `place`, `navire`, `fidelite`, `vertu`, `infamie`, `mefait`, `etoile`, `usure`, `equipage` |
| `DEFENCES` | Les défenses (une à la fois par sorte, pour un an) : ce qu'elles couvrent | `avocats`, `presse`, `surete` |
| `AI_PAYS` | Ce que chaque chemin ne paie jamais (choix du propriétaire 2026-12-20) : la réputation ni confiance, ni vertu, ni infamie ; la légende aucun record ; le seul maître ni tentative de rachat, ni place de navire ;… | `reputation`, `legend`, `domination`, `shadow` |
| `AI_WAR` | Les compagnies sans dirigeant (sim/game.js, une fois par mois) : un coup par trimestre au plus, avec la même chance par mois que les campagnes d'avant (le style la multiplie) | `chance`, `max`, `rich` |

### `sim/waypoints.js`

Passer par un point en mer : le navire quitte sa route, passe par le point, puis reprend le chemin de son port

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `MARGIN` (inside this file only) | carburant : la marge gardée sur ce qu'il reste à faire |  |

### `sim/wheels.js`

Les petites roues (demande du propriétaire, 2026-12-30 : « ideally, we should ask every year if the player wants more simple tips about the game after year 1 », « the advisor should ask in his own style if the player still need training wheels »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LESSONS` | Les sujets des conseils simples, dans l'ordre où ils servent |  |
| `STEPS` (inside this file only) | Les étapes de débutant (sim/advisors.js basicsOf) |  |
| `ASK_FROM` | Le 1er janvier a déjà le salon naval et la lettre de l'année : la question vient à partir de ce jour de janvier |  |

### `sim/worklead.js`

Où un navire trouve d'ordinaire du travail : le capitaine à la barre (sim/orders.js) y va à vide quand rien ne paie, ni ici ni à portée (choix du propriétaire, 2026-12-31)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LEADS` | the subject of the file, just above | `scoutDays`, `trips`, `odds`, `more`, `some`, `few`, `near` |

### `sim/yarddeal.js`

Commande annulée (choix du propriétaire, 2026-12-12) : de temps en temps, un chantier met en vente un navire dont l'acheteur s'est retiré

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `YARD_DEAL` | the subject of the file, just above | `chance`, `offer`, `build`, `cut`, `half`, `extra`, `aiOdds` |
| `WHY` (inside this file only) | — |  |
| `EXTRA` (inside this file only) | — |  |

## Data

### `data/advisorbook.js`

La bibliothèque des conseillers (choix du propriétaire, 2026-12-28 : « Every advisor should have an encyclopedia on how to play the game, and advices tailored to their goals » ; « we need to actually have an extended library of advices »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CHAPTERS` | — |  |
| `SUBJECTS` | — | `win`, `rank`, `rival`, `war`, `buyouts`, `records`, `deeds`, `gangs`, `countdown`, `stunts`, `goods`, `trident`, `cash`, `debt`… (41) |

### `data/advisorlines.js`

Tout ce que disent les conseillers, un personnage par page (choix du propriétaire, 2026-12-24)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `WORDS` | Tout ce que disent les conseillers, un personnage par page (choix du propriétaire, 2026-12-24) |  |
| `ADVISOR_LINES` | — | `petruta`, `max`, `grace`, `leo`, `viktor` |
| `SHARED` | Ce que tous disent avec les mêmes mots, faits seulement : chacun y ajoute sa fin (lossTrust, lead, hit, far) | `fall`, `fallUp`, `block`, `blockEarly`, `hit`, `lag`, `lagStep` |

### `data/advisorwatch.js`

Ce que les conseillers disent quand une valeur dérive (WARN), et quand le joueur réussit quelque chose (PRAISE)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PRAISE_WORDS` | Ce que les conseillers disent quand une valeur dérive (WARN), et quand le joueur réussit quelque chose (PRAISE) |  |
| `WARN` | — | `rep`, `cash`, `debt`, `promise`, `wear`, `empty`, `idle`, `late`, `freight`, `weak`, `fleet`, `large`, `infamy`, `compass`… (19) |
| `PRAISE` | — | `first`, `level1`, `level2`, `level3`, `level4`, `promise`, `streak25`, `streak100`, `backrep`, `back`, `year`, `lead`, `hit`, `last`… (15) |

### `data/advisorwords.js`

Les mots du jeu qui deviennent des liens dans les phrases des conseillers, et le sujet de la bibliothèque qu'ils ouvrent (data/advisorbook.js SUBJECTS ; choix du propriétaire, 2026-12-28 : « I'm all in favor of clickable key words, and then the advisor…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `KEYWORDS` | Les mots du jeu qui deviennent des liens dans les phrases des conseillers, et le sujet de la bibliothèque qu'ils ouvrent (data/advisorbook.js SUBJECTS ; choix du propriétaire, 2026-12-28 : « I'm all in favor… | `fr`, `en` |

### `data/aistyles.js`

Styles de jeu des compagnies de l'ordinateur (choix du propriétaire : des concurrents qu'on reconnaît)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `AI_STYLE_NEUTRAL` | Styles de jeu des compagnies de l'ordinateur (choix du propriétaire : des concurrents qu'on reconnaît) | `debt`, `borrow`, `trade`, `finance`, `newCash`, `newFirst`, `renewAge`, `opts`, `electric`, `minCond`, `maxAge`, `size`, `thrift`, `eff`… (21) |
| `AI_STYLES` | — | `maison`, `flambeur`, `pionnier`, `ferrailleur`, `geants`, `requin` |
| `STYLE_SAFE_CASH` | caisse sous laquelle un requin n'attaque pas plus que les autres |  |
| `AI_STYLE_FIT` | Styles qui vont avec chaque tempérament : une vertueuse n'attaque jamais (pas de requin) et soigne sa flotte (pas de ferrailleur) ; l'ombre ne commande pas de navires au transpondeur scellé (pas de pionnier) | `batisseur`, `vertueux`, `conquerant`, `ombre` |
| `AI_MISS` | Ratés des concurrents (choix du propriétaire : « les joueurs humains sont censés gagner ; pour du hardcore, un niveau de difficulté ») | `facile`, `normal`, `difficile`, `tresdifficile` |
| `AI_EXPERTS` | Les niveaux dont les dirigeants jouent avec les nouveaux experts (sim/brains/planner.js) ; ailleurs, les cerveaux d'avant (sim/brains/base.js), « wonderfull for a normal difficulty game » (le propriétaire,… |  |
| `AI_LATE_DAYS` | jours de retard quand un concurrent rate le bon moment pour remplacer un navire |  |

### `data/alliances.js`

Alliances de la carte « Politique » (ui/maptiles.js) : chaque pays a sa couleur, les membres d'une même alliance un ton de la même famille

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `ALLIANCES` | — |  |
| `DISPUTED` | Territoires disputés, en neutre hachuré (choix du propriétaire, 2026-12-02 : la carte ne prend pas parti) : ces pays à part entière de Natural Earth, et les zones de sa couche des territoires disputés… |  |
| `UNALIGNED` | Pays sans alliance : couleurs sourdes, assez pâles pour que les familles ressortent |  |

### `data/clients.js`

Chargeurs (clients des contrats de fret)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `CLIENTS` | Chargeurs (clients des contrats de fret) | `beauce`, `pampa`, `prairie`, `nil`, `pilbara`, `ferro`, `huanghai`, `hunterbank`, `kalahari`, `agrifert`, `potasse`, `gulfcrest`, `bonny`, `petromar`… (30) |
| `ASSOCIATIONS` | Les associations de l'aide d'urgence (sim/dark.js charityContract) : de vrais chargeurs, qui ne paient rien (choix du propriétaire, 2026-12-30 : « a real contract that doesnt pay with a company that is… | `bouee`, `amarres`, `escales`, `corail` |
| `STYLE_LABEL` | — | `ponctuel`, `lent`, `pinailleur`, `fragile` |
| `STYLE_SAY` | Son tempérament en une phrase, son nom compris (la raison d'une tuile de contrat, ui/panel-ship-contracts.js) | `ponctuel`, `lent`, `pinailleur`, `fragile` |

### `data/defects.js`

Carnet d'avaries (choix du propriétaire, 2026-12-19 : « Build as proposed », doc « Carnet d'avaries ») : chaque navire tient la liste de ses avaries, en trois parties (coque, machines, pont et sécurité)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `PARTS` | Les trois parties | `coque`, `machines`, `pont` |
| `DEFECT` | pts : points d'état perdus par une avarie [mineure, grave] ; worsenDays : une mineure devient grave après ce délai ; warnDays : l'alerte arrive autant de jours avant ; wearStep : points d'usure d'une partie… | `pts`, `worsenDays`, `warnDays`, `wearStep`, `handHour`, `patch`, `team`, `atelierDays`, `nanoDays`, `crewDays`, `specialty`, `depth`, `dryDockDays`, `departDelay`… (16) |
| `YARD_PARTS` | Ce que chaque taille de chantier répare : [mineures, graves] par partie ('patch' : rapiécée, elle redevient mineure) | `1`, `2`, `3` |
| `DEFECTS` | Les avaries. name : le nom mineur ; worse : le nom une fois grave (absent : ne s'aggrave pas) ; born : née grave (seulement après un incident) ; patched : son nom une fois rapiécée par un chantier moyen (elle… | `carene`, `rouille`, `toles`, `fissure`, `ballasts`, `quille`, `portes`, `rouille_vue`, `injecteurs`, `turbo`, `refroidissement`, `arbre`, `helice`, `barre`… (28) |

### `data/depot.js`

Entrepôt du port d'attache (choix du propriétaire, 2026-12-08) : réglages

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `DEPOT` | Entrepôt du port d'attache (choix du propriétaire, 2026-12-08) : réglages | `sizes`, `resale`, `fee`, `insurance`, `excess`, `theft`, `spoil`, `damage` |

### `data/eggs.js`

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `EASTER_EGGS` | Œufs de Pâques des noms : certains noms de navire, de compagnie ou de capitaine cachent un clin d'œil |  |
| `COMBOS` (inside this file only) | Un navire et son capitaine qui vont ensemble : le mot du baptême change ; `file` / `voice` : une voix du couple, jouée au baptême à la place de celle de l'œuf (même règle que file / voice plus haut) |  |
| `BROKE` (inside this file only) | Noms refusés (choix du propriétaire, 2026-12-07) : des maisons connues pour défendre leurs marques bec et ongles |  |
| `REFUSED` (inside this file only) | — |  |
| `BRANDED` (inside this file only) | Noms qui imposent une marque (choix du propriétaire, 2026-12-07) : la couleur (Ferrari ne court qu'en rouge, les autres couleurs se grisent) ou l'emblème (le marteau, ui/logos.js) de la compagnie, avec un mot… |  |
| `SEIZED_CAPTAINS` (inside this file only) | Capitaines dont le nom fait saisir le navire (choix du propriétaire, 2026-12-07) : aucun effet au baptême (ni son, ni mot) ; à son arrivée dans un port de ce pavillon, le navire est saisi et vendu… |  |
| `ICEBERG` | Le navire qui coule (choix du propriétaire, 2026-12-12, « à quoi vous attendiez-vous ? ») : un navire du joueur baptisé « Titanic » heurte un iceberg et coule `years` ans après son baptême (date gardée sur le… | `egg`, `years` |
| `COMPANY_REFUSED` (inside this file only) | Noms refusés selon la compagnie (choix du propriétaire, 2026-12-15) : une compagnie « Valve » (l'œuf `valve`) ne peut baptiser ni navire ni capitaine « Half-Life 3 », quelle que soit la graphie (« Half Life 3… |  |
| `BROKER_QUIPS` (inside this file only) | La réplique d'Augustin, le courtier (ui/broker.js), pour une compagnie dont le nom porte ce mot (choix du propriétaire, 2026-12-13) : la semaine 0, puis une semaine de jeu sur `every`, à la place de sa… |  |
| `OTHER` (inside this file only) | La voix d'un capitaine connu, portée aussi par un navire de ce nom (choix du propriétaire, 2026-12-14 : « les noms de capitaine marchent sur le capitaine et sur le navire, pas l'inverse ») : un navire « Goku »… | `ship` |
| `GIVEN` (inside this file only) | — | `ship` |

### `data/equipment.js`

Équipements installables au chantier (onglet Chantier du navire, choix du propriétaire 2026-12-13 : « quelques bonnes cartes, chacune pour une façon de jouer »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `EQUIPMENT` | Équipements installables au chantier (onglet Chantier du navire, choix du propriétaire 2026-12-13 : « quelques bonnes cartes, chacune pour une façon de jouer ») | `citadelle`, `atelier`, `economiseur`, `cachettes`, `brouilleur`, `double_coque`, `ia`, `rotors`, `nanos` |

### `data/goods.js`

Marchandises

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `GOODS` | Marchandises | `cereales`, `minerai`, `charbon`, `engrais`, `brut`, `raffines`, `manufactures`, `machines`, `acier`, `cafe_cacao`, `bois`, `chimie`, `gpl`, `gnl`… (26) |
| `FUTURE_ROUTES` | Ports d'export et d'import des marchandises d'avenir (poids comme PORTS.exp / imp) : pas de pays sous embargo | `sable_silice`, `data_center`, `verre_metal`, `pales`, `hydrogene`, `methanol`, `vaccins`, `batteries` |
| `ROLL_ON_GOODS` | Chargement d'appoint du transporteur de véhicules : ces marchandises roulent aussi sur ses rampes (machines) ou sur ses ponts (pales d'éoliennes, sur des remorques), mais leur fret se calcule sur les cargos,… |  |
| `FOSSIL_GOODS` | Vertu : les énergies fossiles et les marchandises polluantes (☣) n'en rapportent jamais ; les marchandises utiles en rapportent un peu sur tout contrat livré à l'heure |  |
| `USEFUL_GOODS` | les marchandises utiles : un peu de vertu à chaque livraison |  |
| `OIL_GOODS` | Le pétrole (brut et produits raffinés) : chaque départ chargé coûte un peu de vertu (sim/core.js, oilVirtueLoss) |  |
| `HOLDS` | Le nom de chaque sorte de cale (HOLD_TYPES, sim/economy.js) | `vrac`, `liquide`, `divers`, `conteneurs`, `chimique`, `gpl`, `gnl`, `vehicules`, `frigo`, `lourd` |
| `HOLD_NEEDS` | Une cargaison que le navire ne peut pas prendre : le navire qu'il faudrait, en une phrase (sim/actions.js contractBlock) | `vrac`, `liquide`, `divers`, `conteneurs`, `chimique`, `gpl`, `gnl`, `vehicules`, `frigo`, `lourd` |

### `data/guest.js`

Les textes d'un hôte de passage du Trident (sim/trident.js), rangés brouillés pour ne pas se lire d'avance ; en français puis en anglais, tous les deux ici (i18n.js les apprend au chargement)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `KEPT` (inside this file only) | Les textes d'un hôte de passage du Trident (sim/trident.js), rangés brouillés pour ne pas se lire d'avance ; en français puis en anglais, tous les deux ici (i18n.js les apprend au chargement) |  |

### `data/leaderlines.js`

Ce que disent les dirigeants de l'ordinateur aux joueurs (choix du propriétaire, 2026-12-18 : leurs portraits servent « quand ils agissent contre vous, quand ils parent vos coups, ou quand ils les subissent ; certaines réponses doivent parler de ce que vous…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LEADER_LINES` | Ce que disent les dirigeants de l'ordinateur aux joueurs (choix du propriétaire, 2026-12-18 : leurs portraits servent « quand ils agissent contre vous, quand ils parent vos coups, ou quand ils les subissent ;… | `zafir`, `akinyi`, `lucia`, `hector` |

### `data/leadermemory.js`

Ce dont les dirigeants de l'ordinateur se souviennent (choix du propriétaire, 2026-12-29 : ils parlent plus souvent « et ils se souviennent »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LEADER_MEMORY` | Ce dont les dirigeants de l'ordinateur se souviennent (choix du propriétaire, 2026-12-29 : ils parlent plus souvent « et ils se souviennent ») | `zafir`, `akinyi`, `lucia`, `hector` |
| `BETWEEN` | Sur la carte d'un concurrent au classement (ui/victory.js) : ce qui s'est passé entre vous, en une ligne | `passed`, `overtaken`, `took`, `tookShip`, `official`, `moveOn`, `exposed`, `trident`, `lostTrident`, `bid`, `bidOn`, `claim`, `claimOn`, `record`… (15) |

### `data/leaders.js`

Les dirigeants de l'ordinateur (choix du propriétaire, 2026-12-18 : « des personnalités, comme les dirigeants de Civilization ») : chacun a sa compagnie, son port d'attache, sa devise et ses plans

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `LEADER_ROSTER` | Les dirigeants de l'ordinateur (choix du propriétaire, 2026-12-18 : « des personnalités, comme les dirigeants de Civilization ») : chacun a sa compagnie, son port d'attache, sa devise et ses plans | `zafir`, `akinyi`, `lucia`, `hector` |

### `data/leadertrident.js`

La phrase du dirigeant de l'ordinateur qui gagne le Trident des Sept Mers, sur la carte du soir (choix du propriétaire, 2026-12-30 : « Other rivals should brag about winning the trident »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `TRIDENT_BRAGS` | La phrase du dirigeant de l'ordinateur qui gagne le Trident des Sept Mers, sur la carte du soir (choix du propriétaire, 2026-12-30 : « Other rivals should brag about winning the trident ») | `zafir`, `akinyi`, `lucia`, `hector` |

### `data/names.js`

Noms propres du monde, selon le pays : noms de navires (par langue du port d'attache de l'armateur, ou du port où le courtier le propose) et noms des compagnies de l'ordinateur (tirés de leur ville)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `REGION_OF_FLAG` (inside this file only) | Langue des noms de navires, par pavillon (les autres : français) | `US`, `CA`, `AU`, `NZ`, `ZA`, `NG`, `GH`, `KE`, `IN`, `PK`, `LK`, `SG`, `BD`, `PH`… (48) |
| `SHIP_NAME_POOLS` | the subject of the file, just above | `fr`, `en`, `es`, `pt`, `nord`, `ru`, `gr`, `it`, `tr`, `ar`, `fa`, `zh`, `ja`, `ko`… (15) |
| `COMPANY_STYLES` (inside this file only) | Compagnies de l'ordinateur : un nom tiré de leur ville, dans le style du pays ({c} : la ville) | `fr`, `en`, `es`, `pt`, `nord`, `ru`, `gr`, `it`, `tr`, `ar`, `fa`, `zh`, `ja`, `ko`… (15) |
| `TRADER_STYLES` (inside this file only) | Négociants qui soldent un lot (sim/trade.js) : une maison de commerce tirée de la ville, dans le style du pays | `fr`, `en`, `es`, `pt`, `nord`, `ru`, `gr`, `it`, `tr`, `ar`, `fa`, `zh`, `ja`, `ko`… (15) |

### `data/offices.js`

Niveaux de la compagnie (sa maturité) : le bureau s'embellit avec la valeur nette

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `OFFICE_TIERS` | Niveaux de la compagnie (sa maturité) : le bureau s'embellit avec la valeur nette |  |
| `MUSIC_LOW` | half : seuil où la musique passe à la seconde chanson du niveau (niveauNb.mp3) |  |
| `MUSIC_MARGIN` | Morceau de la partie : -1 (niveau 0, la compagnie perd de l'argent), puis 0 à 8 (deux par niveau, un seul au niveau 5) |  |

### `data/paints.js`

Les couleurs des chantiers (choix du propriétaire, 2026-12-24 : « A: Yard colours ») : chaque chantier peint un navire neuf à son dessin, dans l'une de ses trois couleurs, choisie à la commande et gratuite

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `YARD_PAINTS` | Les couleurs des chantiers (choix du propriétaire, 2026-12-24 : « A: Yard colours ») : chaque chantier peint un navire neuf à son dessin, dans l'une de ses trois couleurs, choisie à la commande et gratuite | `shanghai`, `busan`, `yokohama`, `singapour`, `dubai`, `rotterdam`, `ras_laffan`, `haifa`, `gdansk` |

### `data/ports.js`

Pavillons : ce que le pays du port d'attache apporte à la compagnie

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `FLAGS` | Pavillons : ce que le pays du port d'attache apporte à la compagnie | `NL`, `DE`, `FR`, `GR`, `EG`, `SA`, `AE`, `IN`, `SG`, `CN`, `KR`, `JP`, `AU`, `ZA`… (51) |
| `STD` (inside this file only) | Ports. Coordonnées réelles (le routage les rattache à la mer la plus proche) |  |
| `PORTS` | Les ports : leur place, leur taille, leurs terminaux, ce qu'ils vendent et ce qu'ils achètent | `rotterdam`, `hambourg`, `le_havre`, `marseille`, `piree`, `alexandrie`, `djeddah`, `ras_tanura`, `dubai`, `mumbai`, `singapour`, `shanghai`, `busan`, `yokohama`… (66) |
| `FAR_IDS` | Trois mouillages hors de toutes les listes : aucun marché, aucun contrat, aucun choix de l'ordinateur ne les voit |  |
| `MAP_IDS` | — |  |
| `PORT_REGIONS` | Choix du port d'attache (ui/screens.js) : continents, puis régions, puis ports, repliés tant qu'on ne clique pas |  |
| `STARTER_PORTS` | Bons premiers ports, ouverts en tête de la liste (grand port, pavillon solide) |  |
| `DEEP_LABEL` (inside this file only) | « 16 m · pétroliers 22 m » : tirant d'eau des quais et des terminaux profonds | `liquide`, `vrac` |

### `data/reefs.js`

Les récifs de corail (choix du propriétaire, 2026-12-23 : « both rules on reefs sound great »)

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `REEFS` | Les récifs de corail (choix du propriétaire, 2026-12-23 : « both rules on reefs sound great ») |  |
| `REEF` | draft : au-delà de ce tirant d'eau (m), un navire contourne les récifs years : un récif abîmé reste gris pendant ce temps ; heal : replanté, il retrouve ses couleurs en autant de jours pay, payVirtue :… | `draft`, `years`, `heal`, `pay`, `payVirtue`, `call`, `perDay`, `heat`, `ai` |

### `data/sanctions.js`

Commerce gris et noir : pays sous embargo, pays qui font respecter les sanctions, douanes et corruption des ports, aptitude des navires à cacher un colis

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `EMBARGOED` | Pays sous embargo : leurs ports paient cher ce qui leur manque et bradent leur brut | `IR`, `VE`, `RU`, `KP` |
| `LIFTABLE` | Embargos levés quand l'ordre des mers l'emporte (choix du propriétaire 2026-12-09, sim/order.js embargoMonthly) : l'Iran et le Venezuela, ensemble |  |
| `CONCEALMENT` | Plus le chiffre est bas, mieux le navire cache un colis (cales et ponts encombrés des cargos) | `caboteur`, `cargo_ancien`, `polyvalent`, `colis_lourds`, `frigorifique`, `porte_voitures`, `feeder`, `pc_panamax`, `pc_geant`, `vraquier_handy`, `vraquier_supramax`, `vraquier_panamax`, `vraquier_capesize`, `petrolier_ancien`… (22) |
| `GANGS` | Ports où des intermédiaires proposent des colis discrets | `colon`, `cartagena`, `puerto_la_cruz`, `lagos`, `tema`, `abidjan`, `luanda`, `djibouti`, `bandar_abbas`, `karachi`, `mombasa`, `manille`, `veracruz`, `alexandrie`… (23) |
| `SHADY_PORTS` | — |  |
| `DEADSHIP` | Le numéro d'un navire mort (sim/deadship.js), qui efface pour de bon le tampon Embargo d'un navire | `ports`, `days`, `hours`, `dive`, `off`, `ai` |

### `data/sequels.js`

Les suites d'une opportunité (choix du propriétaire 2026-12-22, « B » : le port, puis le monde), données et réglages ; les règles sont dans sim/sequels.js

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SEQUEL` | Les suites d'une opportunité (choix du propriétaire 2026-12-22, « B » : le port, puis le monde), données et réglages ; les règles sont dans sim/sequels.js | `wait`, `give`, `share`, `first`, `grow`, `close`, `pirates` |
| `SEQUELS` | — | `cereales`, `minerai`, `charbon`, `engrais`, `brut`, `raffines`, `manufactures`, `machines`, `acier`, `cafe_cacao`, `bois`, `chimie`, `gpl`, `gnl`… (18) |
| `REBUILD` | Après une aide arrivée à temps : la ville rebâtit |  |

### `data/ships.js`

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `SHIP_TYPES` | Types de navires | `caboteur`, `cargo_ancien`, `polyvalent`, `colis_lourds`, `vraquier_handy`, `vraquier_supramax`, `vraquier_panamax`, `vraquier_capesize`, `petrolier_ancien`, `petrolier_mr`, `chimiquier`, `petrolier_aframax`, `petrolier_suezmax`, `petrolier_vlcc`… (22) |
| `BY_AGE` (inside this file only) | Allures : chaque modèle a plusieurs dessins (choix du propriétaire, 2026-12-23 et 24), sans effet sur le jeu : même prix, mêmes chiffres |  |
| `SHIP_LOOKS` | Les années où chaque allure d'un modèle se construit, dans l'ordre de ses dessins (LOOKS, ui/shipshapes.js) | `caboteur`, `polyvalent`, `cargo_ancien`, `petrolier_ancien` |
| `SHIP_CATEGORIES` | Les catégories de SHIP_TYPES (champ category), dans l'ordre de la liste (menu de l'alerte du courtier, ui/alertmenu.js), avec le nom de l'alerte posée sur toute la catégorie (sim/brokeralerts.js addBrokerAlert) | `Cargo`, `Vraquier`, `trolier`, `Gazier`, `Porte-conteneurs` |
| `CREW_DAY_COST` | Salaire moyen d'un marin par jour (avant le coefficient du pavillon) |  |
| `SURVEY` | Visites du chantier (sim/survey.js, choix du propriétaire, 2026-11-28) : tous les `every` ans depuis la construction, dans un port à chantier, jusqu'à `early` jours en avance sans décaler le calendrier | `every`, `early`, `remind`, `sail`, `life`, `share`, `refitAge`, `refit`, `refitStep`, `refitTo`, `refitDays`, `days`, `daysPerYear`, `graceStarter`… (17) |
| `CREW_LEVELS` | Niveau de l'équipage (« let's call it training », le propriétaire, 2026-12-29 ; durées : sim/crew.js TRAINING) : mieux formé, il coûte plus cher, provoque moins d'incidents et sait mieux évaluer les dangers… |  |
| `SHIP_NAMES` | Noms proposés pour les nouveaux navires |  |
| `CAPTAIN_NAMES` | Noms de capitaine proposés (fiche du navire → Équipage) |  |

### `data/tech.js`

Course technologique (choix du propriétaire) : chaque janvier, les chantiers présentent un progrès, de 2028 à 2033 (choix du propriétaire 2026-12-11, retour au rythme d'un par an après deux par an en v0.037 ; les marchandises d'avenir arrivent à part, une…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `TECH_START` | les navires d'aujourd'hui |  |
| `TECH_STEPS` | burn : consommation × ; knots : nœuds de plus pour la même consommation ; price : prix du navire neuf +x (cumulé d'une étape à l'autre) ; autoFuel : fait le plein seul à chaque escale ; sealed : transpondeur… |  |
| `TECH_YEARLY` | Ensuite, un petit progrès chaque année (annoncé un an à l'avance comme les autres) | `from`, `name`, `icon`, `burn` |
| `SELF_REPAIR` | plafond d'état ; une avarie mineure réparée tous les DEFECT.nanoDays jours (data/defects.js) | `max`, `fitted` |
| `WARRANTY_DAYS` | Garantie du chantier : réparations gratuites la première année |  |
| `ELECTRIC` | Navires électriques (option « electrique » dès ELECTRIC.from) : la batterie remplace le fuel | `from`, `bigFrom`, `bigDwt`, `range`, `rangeStep`, `rangeMax`, `minPortSize`, `generator`, `priceShare`, `calm`, `virtue` |
| `FUTURE_CONTRACTS` | Contrats d'avenir (marchandises `future` de data/goods.js) : fret × pay, contrats ouverts par port exportateur | `pay`, `perPort` |
| `TECH_TRUST` | Bonus de confiance des chargeurs (plafonds fixés par le propriétaire, à ne pas relever) : ajoutés à la cible de confiance (sim/core.js) | `fleet`, `newYears`, `recentYears`, `recentShare`, `electric`, `future`, `futureMax`, `futureDays`, `latest`, `latestMax` |
| `BUILD_OPTIONS` | Options de construction (Neuf) : prix en part du prix du navire, jours de chantier en plus | `eco`, `moteur`, `cales`, `tirant`, `glace`, `electrique` |

### `data/trident.js`

Le Trident des Sept Mers (choix du propriétaire, 2026-12-26) : chaque été, un conseiller propose un défi à toutes les compagnies, l'ordinateur compris ; le 15 septembre, la nuit du Trident remet le trident de l'hôte et son prix, et désigne l'hôte de l'année…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `TRIDENT` | the subject of the file, just above | `name`, `opens`, `signBy`, `closes`, `gala`, `load`, `share`, `record`, `flags`, `streak`, `dance`, `bottle`, `cities`, `light`… (32) |
| `TRIDENT_HOSTS` | Les hôtes, dans l'ordre des mâts : leur jeu ou leurs jeux (un par an, aucun ne revient avant que tous aient servi) | `leo`, `petruta`, `grace`, `max`, `viktor`, `augustin` |
| `TRIDENT_GAMES` | Les jeux : nom, ce que dit l'hôte, comment on gagne (une phrase), la limite, ce qui départage | `ninety`, `ten`, `granary`, `promise`, `crate`, `makeover`, `streak`, `cities`, `light`, `cargo`, `pairs`, `bottle`, `dance`, `race`… (19) |
| `ODD_CARGO` | Ce que Max fait porter à tout le monde (« La même cargaison pour tous ») : une cargaison différente chaque fois |  |
| `LENT` | Ce que répond un navire prêté pour l'été (sim/trident/lent.js) à qui veut le vendre, changer son équipage ou l'équiper | `sale`, `loan`, `crew`, `gear` |

### `data/tridentpress.js`

L'édition spéciale du « Perroquet bourré », le jour où le défi de l'été est joué (ui/specialedition.js) : pour chaque jeu (data/trident.js), le titre, ce que dit l'hôte et la brève du bas de page ; `won` avec un vainqueur, `none` sans (bare : le titre si pas…

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `TRIDENT_PRESS` | L'édition spéciale du « Perroquet bourré », le jour où le défi de l'été est joué (ui/specialedition.js) : pour chaque jeu (data/trident.js), le titre, ce que dit l'hôte et la brève du bas de page ; `won` avec… | `ninety`, `ten`, `granary`, `promise`, `crate`, `makeover`, `streak`, `dance`, `bottle`, `cities`, `light`, `cargo`, `race`, `call`… (19) |

### `data/works.js`

Grands travaux (choix du propriétaire, 2026-12-11) : des ports qui grandissent pendant la partie

| Setting | What it does (the comment in the code) | Parts |
|---|---|---|
| `WORKS` | Grands travaux (choix du propriétaire, 2026-12-11) : des ports qui grandissent pendant la partie | `count`, `lead`, `last`, `span`, `notice`, `endGap` |
| `PROJECTS` | kind : 'deep' (chenal plus profond), 'size' (port agrandi), 'terminal' (nouveau terminal), 'trade' (nouveau commerce) |  |
