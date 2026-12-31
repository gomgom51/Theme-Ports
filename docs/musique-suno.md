# Musiques à générer avec Suno

Les morceaux du jeu (liste dans `web/musique/LISEZMOI.txt`), à déposer dans `web/musique/` sous les noms indiqués. L'esprit
recherché : la chanson de marins française des années 80, avec accordéon, guitare
et voix chaleureuse, entre la ballade de port et la valse qu'on chante en chœur au
comptoir.

Suno refuse les noms d'artistes dans les styles : on décrit donc le son voulu.
Les paroles ci-dessous sont originales, écrites pour le jeu.

---

## 1. `accueil.mp3` : la chanson du jeu (écran d'accueil)

**Style of Music** (à coller tel quel) :

```
chanson française de marins, valse 6/8, accordéon, guitare acoustique, contrebasse, voix masculine grave et chaleureuse, chœur de comptoir au refrain, ambiance de port breton, années 80, mélancolique et fière
```

**Titre** : Port d'attache

**Paroles** :

```
[Couplet 1]
J'avais trois sous en poche et un vieux caboteur,
Rouillé du pont aux cales, qui toussait comme un fumeur,
Un bureau sur le quai, une ampoule qui pend,
Et la mer devant moi, grande comme un serment.

[Refrain]
Port d'attache, port d'attache,
C'est vers toi que je reviens,
Que je charge du blé, du charbon ou du cacao,
C'est ton nom qu'on lit à la poupe de mes bateaux.
Port d'attache, port d'attache,
Quand la tempête a tout pris,
Il me reste une amarre, un phare,
Et les lumières du quai dans la nuit.

[Couplet 2]
De Rotterdam à Santos, de Djeddah à Shanghai,
J'ai couru les contrats, j'ai payé mes marins,
Le fuel qui s'envole, le canal qui se ferme,
Les banquiers qui sourient tant que le vent tient ferme.

[Refrain]

[Pont]
Et quand le client grogne et paie à moitié,
Je bois à la santé des cargos oubliés,
Des coques qui rouillent au fond des chantiers,
Et des mouettes qui rient de nos fortunes passées.

[Couplet 3]
Aujourd'hui mes navires portent mes couleurs,
Des pétroliers immenses, des cargos voyageurs,
Mais quand je ferme les yeux, c'est toujours la même chanson :
La sirène, les mouettes, et le vieux caboteur au ponton.

[Refrain final]
Port d'attache, port d'attache,
C'est vers toi que je reviens…
```

---

## 2. Pendant la partie : un thème par standing de la compagnie

La musique de la partie suit le bureau de la compagnie (Bureau 💼) : quand la
valeur nette fait passer au bureau suivant, le thème change en fondu. Chaque niveau
a deux chansons : `niveauN.mp3`, puis `niveauNb.mp3` à partir de 10, 23, 55 et
175 M$ (le niveau 5 n'en a pas : sa chanson et ses reprises passent à tour de rôle dès 300 M$, choix de l'auteur, 2026-12-28) — Suno produit deux versions de chaque prompt, gardez les deux. Dès la seconde, les deux
passent à tour de rôle (choix de l'auteur, 2026-12-27) ; sans elle, la première continue. Un niveau atteint est acquis : si la valeur nette repasse sous son
seuil, le bureau et la première chanson du niveau restent. Seul le niveau 0 fait exception :
sous 5 M$ de valeur nette (la compagnie a perdu de l'argent depuis ses débuts), c'est le
thème du niveau 0 et le retour au cagibi, jusqu'à ce que la compagnie remonte.

### `niveau0.mp3` — Les temps sont durs (valeur nette sous 5 M$)

L'argent manque, le doute s'installe. Une guitare seule, jouée au loin, comme
entendue depuis un quai désert balayé par le vent. Des notes rares, hésitantes,
avec de longs silences. Pas de batterie, pas de voix : de la mélancolie, pas du
désespoir (le joueur doit avoir envie de se relever).

Mode **Custom**, case **Instrumental** cochée, ce style (en anglais, Suno le
comprend mieux) :

```
instrumental, lonely fingerpicked acoustic guitar, minor key, slow 70 bpm, distant and far away as if heard across an empty windswept harbour, wind blowing, faint creak of mooring ropes, sparse hesitant melody with long pauses, doubt and melancholy with a glimmer of hope, no drums, no vocals, natural room reverb, intimate lo-fi recording
```

Styles à exclure : `drums, vocals, piano, strings, synth, upbeat`. Gardez la version
où la guitare reste lointaine sans que le vent la couvre, et dont la fin enchaîne
avec le début. On part du
vieux chant de marins et on arrive, au sommet, à la musique de multinationale.

Ces morceaux accompagnent des heures de jeu : cocher **Instrumental** dans Suno,
éviter les montées brutales, et garder la version dont la fin enchaîne le mieux
avec le début (seule à son tour, une chanson boucle). Durée idéale : 2 à 4 minutes.

### `niveau1.mp3` — Le cagibi du quai (5 à 15 M$)

Un rafiot, un bureau au bout du quai : la taverne des vieux marins.

```
instrumental, chant de marins traditionnel du XIXe siècle, concertina, violon, flûte en fer-blanc, tambour sur tonneau, frappements de pieds sur le plancher, 6/8, taverne de port enfumée, rustique et entraînant, sans voix, enregistrement chaleureux un peu ancien
```

### `niveau2.mp3` — Le bureau sur le port (15 à 35 M$)

La compagnie a pignon sur rue. Le brief : « On a une vraie équipe, nos premiers
clients fidèles, les navires tournent. Ça bosse toute la semaine et ça danse à
la fête du port. » Ce thème doit être plus entraînant que le niveau 1, pas plus
calme : on passe de la taverne enfumée au groupe de bal folk breton, plus
rapide, plus plein, mieux enregistré, qui fait danser tout le quai. Un
enchaînement de deux airs, comme dans un bal, avec un changement de tonalité.

Mêmes consignes que pour les niveaux 3 et 5 : styles en anglais, mode
**Custom**, case **Instrumental** décochée, structure dans le champ des paroles
(non chantée).

**Style of Music** :

```
lively breton celtic folk dance band, fast energetic jig in 6/8, 126 BPM, accordion lead melody, fiddle answering, tin whistle, bouzouki, acoustic guitar driving rhythm, upright bass, bodhran, foot stomping and hand claps, harbour festival dance, joyful and spirited, tight warm band recording, instrumental, no vocals
```

**Exclude Styles** (si le champ existe) :

```
vocals, singing, waltz, slow, relaxed, lounge, ambient, lo-fi, jingle
```

**Titre** : Le bal du port

**Paroles** (structure seulement) :

```
[Intro: fiddle alone, then the whole band kicks in]

[Main Tune: accordion lead, bodhran and foot stomping]

[Second Tune: fiddle and tin whistle, faster]

[Break: hand claps and bodhran only]

[Main Tune: full band, accordion and fiddle together]

[Second Tune: key change, even more lively]

[Outro: full band, last round of the main tune, strong ending]

[End]
```

### `niveau3.mp3` — Le siège de la compagnie (35 à 100 M$)

Le pivot entre la petite affaire du port et le groupe international. Le brief
du patron : « On a un vrai siège, des contrats avec les grands chargeurs, on
embauche, on ouvre des lignes. On n'est plus la petite boîte du quai, pas encore
la multinationale : on a faim, on avance. » La musique doit avoir de l'élan,
pas de la détente : les instruments du port des niveaux 1 et 2 (accordéon,
violon, guitare) portés par une vraie rythmique, avec les cordes et les cuivres
qui annoncent la suite. Couplets en mineur (la tension) qui s'ouvrent en majeur
au refrain (l'ambition).

Mêmes consignes que pour le niveau 5 : styles en anglais, mode **Custom**, case
**Instrumental** décochée, structure dans le champ des paroles (non chantée).

**Style of Music** :

```
cinematic folk rock, driving 4/4 groove, 116 BPM, determined and ambitious, acoustic guitar strumming, accordion lead melody, fiddle, electric bass, live drums with tom rhythm, string section building, brass swells, celtic touch, minor verses lifting to a major chorus, forward momentum, instrumental, no vocals
```

**Exclude Styles** (si le champ existe) :

```
vocals, singing, jazz, lounge, smooth, elevator music, bossa nova, lo-fi, jingle
```

**Titre** : Le siège

**Paroles** (structure seulement) :

```
[Intro: accordion alone, then acoustic guitar strumming]

[Verse: drums and bass enter, steady drive, accordion melody]

[Pre-Chorus: strings rising, tension]

[Chorus: full band, fiddle and accordion together, brass swells, determined]

[Break: tom drums and bass, the engine room]

[Verse: strings join the melody]

[Final Chorus: full band and strings, bigger]

[Outro: accordion melody over strumming guitar, steady ending]

[End]
```

### `niveau4.mp3` — L'étage de direction (100 à 300 M$)

« De port en port » (en jeu depuis le 2026-12-28, 3 min 05) : les navires vont partout, un même air voyage d'un port à l'autre et
change d'instruments en route. L'ancienne chanson, une pop orchestrale des années 90 (cordes, piano, guitare claire, cor), avait
l'air le plus faible du jeu pour l'auteur (« weak dallas style ») : ni accordéon ni violon, contrairement aux autres niveaux. Il en reste
la reprise « Luminous Horizon » (`niveau4b-2.mp3`), qui passe avec la seconde chanson du niveau, « Horizon Lumineux ».

Mode **Custom**, case **Instrumental** décochée.

**Style of Music** :

```
driving world fusion with a big folk band, 112 BPM, accordion lead melody, steel drums, djembe, taiko, acoustic guitar, fiddle, electric bass, string section and low brass, one memorable main motif travelling from port to port, major key, confident and adventurous, instrumental, no vocals
```

**Exclude Styles** :

```
vocals, singing, soap opera theme, easy listening, smooth, lounge, elevator music, soft rock, synth pads, jingle, fanfare
```

**Paroles** (structure seulement) :

```
[Intro: accordion alone, main motif]

[Verse: acoustic guitar and djembe enter, accordion melody]

[Verse: steel drums take the main motif, sunny]

[Chorus: full band and strings, main motif, wide and proud]

[Break: taiko and low brass, heavy seas]

[Verse: fiddle takes the main motif]

[Final Chorus: everyone together, bigger]

[Outro: accordion returns, main motif]

[End]
```

### `niveau5.mp3` — La tour de verre (plus de 300 M$)

Le port entier à vos pieds. Le brief, comme le donnerait le PDG au compositeur
de l'hymne du groupe : « Nous avons commencé avec un caboteur rouillé sur un
quai ; aujourd'hui nos navires portent les marchandises du monde entier. Notre
thème doit dire que nous sommes solides, présents partout, tournés vers
l'avenir, et que nous n'avons pas oublié le port d'où nous venons. »
D'où un seul motif héroïque, facile à retenir, qui revient et grandit, et
l'accordéon du premier niveau qui ouvre et ferme le morceau.

Les styles sont en anglais : Suno les comprend mieux. Ne pas parler de
« publicité » ni de « jingle » : Suno fait alors des morceaux de 30 à 60 secondes.

Mode **Custom**, case **Instrumental** décochée : la structure ci-dessous, mise
dans le champ des paroles, donne un morceau complet de 3 à 4 minutes (les
indications entre crochets ne sont pas chantées).

**Style of Music** :

```
corporate brand anthem for a global shipping group, cinematic orchestral pop, 100 BPM, major key, warm strings, bold french horns, grand piano, steady modern pulse, soft electronic textures, deep taut drums, one heroic memorable main motif that returns and grows, lone accordion recalling the old harbour, confident, prestigious, optimistic, timeless, instrumental, no vocals
```

**Exclude Styles** (si le champ existe) :

```
vocals, singing, choir, jingle, advertisement, EDM drop, dubstep, trailer hits, lo-fi
```

**Titre** : Hymne du groupe

**Paroles** (structure seulement) :

```
[Intro: solo accordion, harbour at dawn, main motif]

[Verse: piano and warm strings, main motif]

[Build: french horns join, drums enter, rising]

[Chorus: full orchestra, main motif, wide and proud]

[Bridge: calm, piano and strings, the world seen from above]

[Build: pulse returns, horns rising]

[Final Chorus: full orchestra, main motif, triumphant]

[Outro: accordion returns, main motif, gentle ending]

[End]
```

Si Suno chante malgré tout, cocher **Instrumental** et allonger le meilleur
essai avec **Extend** depuis la fin (« continue the main motif, full
orchestra ») jusqu'à 3 minutes environ.

En secours, si un de ces fichiers manque, le jeu joue `jeu.mp3` s'il existe
(même consignes : instrumental, doux, en boucle).

---

## 3. Chansons de fin : une par victoire, et la date limite (30 à 60 secondes)

Choix de l'auteur (2026-12-15) : moins de fanfare, plutôt des chœurs de marins, et une chanson pour chaque victoire.
L'écran de fin joue la chanson de la victoire remportée (`END_SONGS` dans `web/js/ui/jukebox.js`), quel que soit le
gagnant ; la partie perdue (toutes les compagnies des joueurs en faillite ou rachetées) joue `defaite.mp3`, et la fin
à la date limite `victoire.mp3`, comme toute fin dont le fichier manquerait. Elle passe même musique coupée (choix de
l'auteur, 2026-12-31), sauf si tout le son est coupé. Les six chansons sont en jeu depuis le
2026-12-15 (la fanfare d'avant est retirée). Mode **Custom**, voix gardées. Suno fait souvent deux minutes ou plus : garder la
prise au meilleur final, elle sera coupée sur sa dernière note et mise au niveau des autres (−15 à −16 LUFS, gain 0,5).

### `victoire-domination.mp3` — Seul maître à bord (en jeu depuis le 2026-12-15)

**Style of Music** :

```
rousing sea shanty victory chorus, male sailors' choir, call and response then full harmony, stomping feet, hand claps, accordion and fiddle, swaying 6/8, builds to a big last chorus, warm tavern reverb
```

**Exclude Styles** : `brass, trumpet, fanfare, orchestral, pop, EDM`

**Titre** : Hissez le pavillon

**Paroles** :

```
[Intro]
(Oh hisse !)

[Chorus]
Levez vos verres, gars de la marée,
La mer est à nous, la flotte est rentrée !
Oh hisse, oh ho, le port nous attend,
On a gagné l'océan !

[Chorus]
Levez vos verres, gars de la marée,
La mer est à nous, la flotte est rentrée !
Oh hisse, oh ho, le port nous attend,
On a gagné l'océan !

[Outro]
(Oh hisse !)
```

La prise de l'auteur fait 35 s et finit d'elle-même : gardée entière, pochette et métadonnées retirées (−15,5 LUFS).

### `victoire-respect.mp3` — La plus respectée (en jeu depuis le 2026-12-15)

**Style of Music** :

```
noble sea hymn victory chorus, warm mixed choir of sailors and harbour townsfolk, harbour church bells, accordion and strings, slow swaying 3/4, gentle start then a bright heartfelt last chorus, majestic, warm hall reverb
```

**Exclude Styles** : `brass, fanfare, drums, rock, pop, EDM`

**Titre** : Les ports vous saluent

**Paroles** :

```
[Intro]

[Chorus]
Célébrez, de quai en quai,
Votre parole a tenu toutes les marées,
Dans chaque port on hisse les couleurs
Pour le pavillon d'honneur !
Pour le pavillon d'honneur !

[Chorus]

[Outro]
(Pour le pavillon d'honneur !)
```

Paroles de la prise retenue : l'auteur a retouché la demande, car les cloches, le « Ding, dong » et l'hymne en 3/4
de la première version sonnaient comme un chant de Noël (« Sonnez les cloches » devenu « Célébrez », « Ding, dong »
retiré). Leçon pour les prochaines : pas de cloches ni d'hymne d'église dans une chanson de victoire. La prise fait
48 s et finit d'elle-même : gardée entière, pochette et métadonnées retirées (−15,3 LUFS). En jeu depuis le 2026-12-15.

### `victoire-legende.mp3` — Compagnie légendaire (en jeu depuis le 2026-12-15)

**Style of Music** :

```
epic Celtic folk saga, a lone male voice then a whole tavern crowd joins in, bodhrán, fiddle and low whistle, driving 6/8, rising key change into the last chorus, legendary and proud, big room reverb
```

**Exclude Styles** : `brass, fanfare, orchestral, pop, EDM`

**Titre** : On chantera votre nom

**Paroles** :

```
[Intro]

[Verse]
Quand les vieux marins boiront ce soir,
Ils raconteront votre histoire !

[Chorus]
On chantera votre nom
D'un bout à l'autre des océans,
Les records, la gloire et le vent :
Votre légende tient bon !

[Chorus]
On chantera votre nom
D'un bout à l'autre des océans,
Les records, la gloire et le vent :
Votre légende tient bon !

[Outro]
(Tient bon !)
```

Réussie du premier coup avec cette demande telle quelle. La prise fait 48 s : gardée entière, pochette et métadonnées
retirées (−15,0 LUFS).

### `victoire-ombre.mp3` — La flotte fantôme (en jeu depuis le 2026-12-15)

**Style of Music** :

```
dark pirate drinking song, deep low male voices, minor key, slow heavy 6/8, creaking hull and rattling chains, fiddle drone and accordion, sinister laughs, menacing but jolly, ends on one big shout
```

**Exclude Styles** : `happy, major key, brass, fanfare, pop, EDM`

**Titre** : Ni foi ni loi

**Paroles** :

```
[Intro]
(Ho ho ho...)

[Chorus]
Ni foi ni loi, la nuit est à nous,
Les ports se taisent, les douaniers à genoux,
Remplissez les cales, hissez le noir,
La flotte fantôme a pris le pouvoir !

[Chorus]
Ni foi ni loi, la nuit est à nous,
Les ports se taisent, les douaniers à genoux,
Remplissez les cales, hissez le noir,
La flotte fantôme a pris le pouvoir !

[Outro]
(Ni foi ni loi !)
```

La prise fait 54 s : gardée entière, pochette et métadonnées retirées. Enregistrée un peu plus fort (−14,1 LUFS) :
jouée au gain 0,43 pour sonner comme les autres.

### `victoire.mp3` — Fin à la date limite (en jeu depuis le 2026-12-15)

Sans victoire, la plus grande valeur nette gagne. Demandée par l'auteur le 2026-12-15 : elle remplace la fanfare.
Pas de cloches ni d'hymne d'église (la première version de « Les ports vous saluent » sonnait comme Noël).

**Style of Music** :

```
bittersweet farewell sea shanty, sailors' choir singing as the ships come home at sunset, accordion and fiddle, gentle swaying 6/8, starts softly then a warm proud last chorus, ends on one long held note
```

**Exclude Styles** : `brass, fanfare, bells, church, christmas, orchestral, pop, EDM`

**Titre** : Au soleil couchant

**Paroles** :

```
[Intro]

[Chorus]
Le temps a filé, la marée descend,
Les navires rentrent au soleil couchant,
Ni trône ni légende, mais les coffres pleins :
Au plus riche du port, on trinque jusqu'au matin !

[Chorus]

[Outro]
(Jusqu'au matin !)
```

La prise fait 58 s et finit d'elle-même : gardée entière, pochette et métadonnées retirées. Enregistrée un peu plus fort
(−14,3 LUFS) : jouée au gain 0,45.

### `defaite.mp3` — Partie perdue (en jeu depuis le 2026-12-15)

Demandée par l'auteur le 2026-12-15 (« we need a gameover song ») : « Au soleil couchant » trinquait au plus riche du
port même quand le joueur venait d'être ruiné. Elle joue quand toutes les compagnies des joueurs ont fait faillite ou
ont été rachetées ; sans ce fichier, `victoire.mp3`.

**Style of Music** :

```
slow melancholic sea lament, a lone weary male voice, concertina and a single fiddle, gentle waves and distant gulls, minor key, slow 6/8, quiet and bare, ends softly on a faint hopeful last line
```

**Exclude Styles** : `brass, fanfare, bells, church, christmas, drums, upbeat, pop, EDM`

**Titre** : Le quai désert

**Paroles** :

```
[Intro]

[Verse]
Les navires sont vendus, le quai est désert,
Le vent a tout pris, jusqu'à mon dernier verre,
Mais la mer est patiente, elle attend toujours :
Un jour, capitaine, nous verrons ton retour.

[Outro]
(Un jour...)
```

Paroles de la prise retenue (l'auteur a retouché deux vers). Elle fait 1 min 22 et finit d'elle-même : gardée entière,
pochette et métadonnées retirées. Enregistrée un peu plus fort (−14,5 LUFS) : jouée au gain 0,45.

---

## 4. Thèmes de situation : une victoire en vue, la liste noire, la menace

Ces morceaux remplacent la musique du niveau quand la situation l'exige, puis lui
rendent la place quand elle passe. Chacun est facultatif : s'il manque, la musique du
niveau continue. Priorité : l'ordre des mers sous 20 (`sans-loi.mp3`, pour tout le monde, la flotte fantôme
comprise) ; sinon une victoire en vue pour vous (75 % du chemin, médailles sous le rail) ; sinon la liste noire ; sinon un concurrent à 90 % d'une victoire.

Mêmes consignes que pour les niveaux : mode **Custom**, case **Instrumental** cochée
(sauf mention contraire), 2 à 4 minutes, sans montée brutale, et garder la version
dont la fin enchaîne le mieux avec le début (le jeu les joue en boucle). Les styles
sont en anglais : Suno les comprend mieux. Le fil conducteur reste le même : le motif
d'accordéon du vieux port, que chaque thème transforme à sa façon.

Styles à exclure pour tous (champ **Exclude Styles**) :

```
vocals, singing, lyrics, jingle, advertisement, EDM drop, dubstep, lo-fi hip hop
```

### `liste-noire.mp3` — Sur la liste noire internationale

La compagnie est devenue un paria : ses navires ne peuvent plus entrer dans les ports
qui appliquent les sanctions, les banques ont fermé la porte, on ne commerce plus
qu'avec l'ombre. Ce n'est pas un casse réussi : c'est une saga, solennelle et tragique.
Le pouvoir, la solitude, une famille qui ne reculera plus. On veut de grands moments :
une trompette seule qui tient de longues notes dans le silence, une valse lente qui
prend son temps, des cordes qui s'ouvrent sur un accord tenu, et de l'espace entre les
phrases pour sentir que c'est grand. L'accordéon du vieux port revient au milieu,
comme un souvenir d'avant.

Suno refuse les noms de films et de compositeurs : le style décrit le son sans les
nommer. Pas de jazz, pas de batterie, pas de tango (c'est ce qui donnait l'air de casse).

Mode **Custom**, case **Instrumental** décochée : la structure ci-dessous, mise dans le
champ des paroles, impose les longues notes et les silences (les indications entre
crochets ne sont pas chantées).

**Style of Music** :

```
instrumental, solemn tragic orchestral waltz, 1970s crime saga film score, slow 3/4 at 60 bpm, minor key, rubato, a lone trumpet holding long sustained notes over silence, mandolin tremolo, lush string section with long held chords, warm oboe and clarinet, soft low brass swells, Mediterranean melancholy, grand and spacious, long pauses between phrases, power, loneliness and inevitability, no drums, no vocals
```

**Exclude Styles** :

```
jazz, swing, tango, heist, caper, upbeat, drums, percussion, drum kit, electronic, synth, vocals, singing, choir, jingle
```

**Titre** : Pavillon noir

Suno produit deux versions : gardez les deux. La première sous le nom `liste-noire.mp3`, la
seconde sous `liste-noireb.mp3` : elle prend le relais après deux ans sur la liste noire (le
chemin de l'ombre est long). Sans elle, la première continue.

**Paroles** (structure seulement) :

```
[Intro: solo trumpet alone in silence, long sustained notes, a pause after each phrase]

[Theme: slow waltz, mandolin tremolo, strings enter softly, the trumpet melody]

[Swell: full strings rise to one long held chord, then silence]

[Interlude: a lone accordion plays the old harbour waltz in minor, like a memory]

[Grand Theme: full orchestra, slow and broad, long notes, solemn and powerful]

[Outro: solo trumpet returns, fading, the last note held long]

[End]
```

Gardez la version dont l'introduction laisse la trompette vraiment seule, et dont les
accords tenus durent (si Suno remplit les silences, régénérez). Si une batterie s'invite
malgré tout, cochez **Instrumental** en gardant le style, ou baissez le tempo à 54 bpm.
Si le morceau est trop court, allongez le meilleur essai avec **Extend** depuis la fin
(« continue the slow waltz, solo trumpet, long held notes ») jusqu'à 3 minutes environ.

### `liste-noire-niveau2.mp3` — Sur la liste noire, bureau de niveau 2 (en jeu depuis le 2026-12-28)

« Liaison secrète » (« Μυστική Σχέση » dans Suno, 3 min 13) : un rebétiko, la musique de la pègre des ports grecs, plus petite et plus
sournoise que le tango du niveau 3. C'est au niveau 2 que l'on entre d'ordinaire sur la liste noire : une seule chanson y suffit
(choix de l'auteur). « Spot on at the first 5 seconds ».

**Style of Music** :

```
smoky rebetiko, Greek harbour underworld, bouzouki lead melody, baglama, accordion answering, acoustic guitar and upright bass, hand drum and finger snaps, 100 BPM, minor key, sly and secretive, smugglers in a back room, one short catchy main motif, instrumental, no vocals
```

**Exclude Styles** :

```
vocals, singing, orchestra, brass, drum kit, electric guitar, synth, lounge, wedding dance, tourist tavern, jingle
```

**Paroles** (structure seulement) :

```
[Intro: bouzouki alone, main motif, slow and free]

[Verse: upright bass and finger snaps enter, bouzouki melody, sneaky]

[Verse: accordion answers the bouzouki, hand drum joins]

[Chorus: whole small band, main motif, a little faster]

[Break: bass and finger snaps only, someone at the door]

[Verse: bouzouki and accordion together]

[Final Chorus: whole band, main motif, bolder]

[Outro: bouzouki alone, main motif, last note left hanging]

[End]
```

### `liste-noire-niveau3.mp3` — Sur la liste noire, bureau de niveau 3 (en jeu depuis le 2026-12-28)

Les bureaux de l'ombre ont leurs chansons (choix de l'auteur, 2026-12-28) : ce tango, « La Negociación », au niveau 3, en deux
morceaux tirés du même style (2 min 47, et 2 min pour `liste-noire-niveau3b.mp3`), à tour de rôle ; « Pavillon noir »
partout où un niveau n'a pas encore la sienne. Celle du niveau 2 est juste au-dessus.

**Style of Music** :

```
cinematic orchestral tango, bandoneon lead melody, sharp staccato strings, grand piano and double bass on a heavy tango rhythm, solo violin answering, live drums and low toms driving, 120 BPM, minor key lifting to a proud major chorus, bold low brass, one short memorable main motif, high-stakes negotiation, powerful and sly, instrumental, no vocals
```

**Exclude Styles** :

```
vocals, singing, soap opera theme, easy listening, smooth, lounge, elevator music, soft rock, synth pads, jingle, fanfare
```

**Paroles** (structure seulement) :

```
[Intro: bandoneon alone, main motif, then piano and double bass stabs]

[Verse: tango rhythm enters, bandoneon melody, tense and controlled]

[Pre-Chorus: staccato strings rising, drums building]

[Chorus: full orchestra, main motif, proud and powerful]

[Break: solo violin and bandoneon answer each other, like two rivals]

[Verse: strings take the melody, drums heavier]

[Final Chorus: full orchestra, main motif, bigger]

[Outro: bandoneon alone, main motif, one last sharp chord]

[End]
```

### `ombre.mp3` — La flotte fantôme approche de la victoire

Les méfaits s'accumulent, la flotte grossit, chaque pays sous embargo est servi : la
compagnie de l'ombre est sur le point de régner sur les mers que personne ne surveille.
Ce n'est plus un polar, c'est le thème du méchant : une pulsation froide et implacable,
des cuivres qui frappent, et le motif du vieux port devenu une marche sinistre.

```
instrumental, dark orchestral thriller, villain theme, 104 bpm, relentless pulsing low synth bass, war drums and taiko, staccato cellos and basses, menacing low brass stabs, cold choir pads without words, distant ship horns, the old harbour accordion motif turned into a sinister march, powerful and unstoppable, crime syndicate ruling the seas, no vocals, seamless loop
```

**Titre** : La flotte fantôme

### `sans-loi.mp3` — L'ordre des mers sous 20

Fournie par l'auteur (Suno) : « The Harbour March », 3 min 33, jouée en boucle tant que la jauge de l'ordre des
mers reste sous 20 (`LAWLESS_SONG_ORDER` dans `web/js/ui/jukebox.js`). Pas de prompt à reproduire ici.

**Titre** : The Harbour March

### `domination.mp3` et `domination-2.mp3` — Seul maître à bord en vue (en jeu depuis le 2026-12-28)

Une armada quitte Cadix pour conquérir : « Armada al Viento », deux flamencos tirés du même style (3 min 45 et 3 min 04), à tour
de rôle. Ils remplacent « Le dernier rachat », une marche impériale que l'auteur ne trouvait pas réussie. Un essai dans le style de
Max Mako (rock synthé des années 80, accordéon) était intéressant, mais moins bon (son choix : « Let's stick with the flamenco
songs, even if it's not his style »).

**Style of Music** :

```
cinematic flamenco, Spanish harbour of Cadiz, fast rhythmic flamenco guitar lead melody, palmas hand claps, cajon, castanets, low strings and bold horns, deep sea drums, 116 BPM, Phrygian minor lifting to a proud major chorus, one short memorable main motif, a great armada setting sail to conquer, instrumental, no vocals
```

**Exclude Styles** :

```
vocals, singing, tango, lounge, latin pop, reggaeton, military march, snare drum, trailer hits, synth
```

**Paroles** (structure seulement) :

```
[Intro: solo flamenco guitar, main motif, free]

[Verse: palmas and cajon enter, guitar melody, tense]

[Chorus: low strings and horns, main motif, proud]

[Break: hand claps and foot stomps only]

[Verse: two guitars answering each other]

[Final Chorus: whole orchestra and guitars, main motif, biggest moment]

[Outro: solo guitar, main motif, last note left hanging]

[End]
```

### `respect.mp3` — La compagnie la plus respectée en vue

Les hauts faits s'alignent, la réputation touche la perfection : l'armateur honnête,
celui qui a livré l'aide après l'ouragan et ramené tous ses marins. Noble, chaleureux,
lumineux, avec des cloches de port au loin. Des voix sans paroles sont permises, mais
pas de chant.

```
instrumental, noble and warm orchestral theme, 84 bpm, major key, solo cello melody, gentle piano, soft strings, wordless choir humming softly, distant harbour bells, dignified, hopeful and luminous, gratitude, the honest shipowner, the old harbour accordion motif played tenderly, no lyrics, seamless loop
```

**Titre** : Le pavillon d'honneur

### `legende.mp3` — La compagnie légendaire en vue

Les records tombent : la plus grande flotte, le plus de tonnes, tous les ports du monde.
Une épopée maritime : le chant de marins de l'écran d'accueil (6/8) devenu un hymne
d'aventure pour grand orchestre, avec des cors qui s'envolent et un chœur qui lance des
« oh » sans paroles.

```
instrumental, epic maritime adventure, 6/8 time, 120 bpm, full orchestra, soaring french horns, driving strings, big timpani, a sea shanty melody transformed into a heroic anthem, wordless choir chants "oh", crashing waves, wide and legendary, joyful and triumphant, no lyrics, seamless loop
```

**Titre** : La légende des sept mers

### `menace.mp3` — Un concurrent est sur le point de gagner (facultatif)

Un rival atteint 90 % d'une victoire : il faut réagir, et vite. Une horloge qui tourne,
une tension qui monte sans jamais exploser, pour pousser le joueur à agir (racheter,
riposter, ou gagner avant lui).

```
instrumental, tense countdown, 100 bpm, ticking clock percussion, insistent staccato string ostinato, low drones, rising tension without release, urgent pulse, suspense, a fragment of the old harbour motif in minor, no vocals, seamless loop
```

**Titre** : Le temps presse

## 5. La cérémonie du salon naval

### `salon.mp3` — « Le Grand Pavois » (en jeu depuis le 2026-12-19)

La cérémonie du 1er janvier d'une année de défilé (`ui/salon.js`, [15](mechanics/15-victories-honours.md)). Demandée
par l'auteur le 2026-12-19 : une ouverture qui sonne comme le début d'un événement, puis une valse de gala. Des voix,
« tant qu'elles ne parlent pas ». Prise gardée après neuf générations (titre Suno « Parade Finale ») ; le dernier prompt
proposé :

**Style of Music** :

```
short 6-second opening: snare drum roll, crowd cheering, rising strings and a bold accordion call like a curtain going up, then a festive maritime gala waltz, wordless choir singing aahs and oohs, French musette accordion over full strings, harp glissandi, soft timpani rolls before each reveal, elegant 3/4, builds to a jubilant parade finale
```

**Exclude Styles** : `lyrics, spoken word, rap, bells, sleigh bells, christmas, church organ, brass fanfare, EDM, pop, rock`

**Paroles** (case Instrumental décochée, rien à prononcer) :

```
[Intro: snare drum roll, crowd cheering, curtain up]
[Waltz theme]
(Aaah... aaah...)
[Build: drum roll]
[Waltz theme, full choir]
(Ooh... ooh... aaah...)
[Parade finale]
(Aaah !)
```

La prise fait 46,8 s et finit sur la foule qui acclame : gardée entière, à la demande de l'auteur, pochette et métadonnées retirées. −14,3 LUFS, jouée au gain 0,45. Sections lues sur les mesures (0,932 s, environ 193 bpm à 3/4 ; mesuré, pas écouté) : ouverture 0–8,5 s, thème
8,5–20,6 s, montée plus calme 20,6–24,4 s, valse pleine 24,4–37,4 s, final 37,4–42 s, la foule 42–46,8 s. Tant que la
cérémonie reste ouverte, la valse boucle de 37,36 s à 11,26 s (28 mesures, `TRACKS.salon.loopEnd` / `loopTo`) ; à la
parade des vainqueurs, elle saute au final (`finaleAt` 37,36 s) et finit sur la foule, comme l'a demandé l'auteur, puis
se tait jusqu'à la fermeture.

---

## 6. La quatrième étoile d'un gang : une chanson par pays

Choix du propriétaire, 2026-12-23 (« 4th star is a big deal indeed ») : un rite par pays (`ui/bigmade.js`), une chanson par
rite, à la durée du film plus environ 2 s pour la dernière note. Des voix d'hommes, sans paroles. Suno 6.1 : la durée exacte
se règle, et les indications entre crochets sont mieux suivies. Case Instrumental décochée. **Exclude Styles** pour les quatre :

```
lyrics, spoken word, rap, female lead vocals, children choir, bells, church organ, christmas, gospel, EDM, trap beat, electric guitar, brass fanfare
```

Méthode du propriétaire (2026-12-23) : donner à Suno le film muet (mode Simple, un texte court avec les secondes), puis recouper le
film pour qu'il suive la musique à 100 %.

Quand une prise arrive : la mesurer (temps, entrées, dernier coup), couper le film dessus plutôt que l'inverse, l'ajouter à
`TRACKS` et `SCENE_SONGS` (« gangLevel:<pays>-4 ») dans `ui/audio.js`, au juke-box, à `en.js` et à `LISEZMOI.txt`.

### `etoile-coree.mp3` — Corée du Nord, le tatouage (en jeu depuis le 2026-12-23)

« The Solemn Vow », 14,7 s, −16,1 LUFS, gain 0,4. Mesurée, pas écoutée : un temps toutes les 0,547 s (110 à la minute) à partir
de 0,22 s ; la caisse et les basses entrent à 4,08 s, tout s'ouvre à 8,97 s, dernier coup à 12,25 s, puis la résonance. Le film
est coupé dessus (`IN`) : l'aiguille à 4,08 s, la salle à 8,97 s, une chemise par demi-temps dès 10,07 s, l'étoile à 12,25 s.
Prompt proposé :

```
short film score cue, dark ceremonial march, 84 bpm, minor key, solo accordion over a cold low drone, slow military snare, deep male choir humming, then strong unison wordless singing with full strings and heavy drums, threatening, then grand and proud, large hall
```

### `etoile-russe.mp3` — Russie, l'anneau au loup (en jeu depuis le 2026-12-24)

« The Brother's Oath », 18,8 s, −17,3 LUFS, gain 0,46. Mesurée, pas écoutée : elle commence à 0,28 s, les basses entrent à 3,97 s,
elle monte jusqu'au plus gros coup à 11,42 s, puis s'éteint vers 16,5 s. Le film est coupé dessus (`RI`) : il vous relève à 3,97 s,
deux baisers à 4,82 et 6,04 s, l'anneau au doigt à 8 s, la porte sur votre équipage à 9,78 s, votre bague baisée à 10,58 s, la porte
qui claque à 11,42 s, l'étoile à 11,92 s. Faite à partir du film muet et de ces indications :

```
short film score cue, very low basso profondo male voices, a cappella at first, wordless, slow 66 bpm, minor key, smoky back room, dangerous and brotherly, then bayan accordion, heavy low drum and dark cellos, winter night
```

```
[0 to 3.5 seconds, the queue: one very low male voice alone]
(Ohhh...)
[3.5 to 7.5 seconds, the embrace: more low voices join, warm but dangerous]
(Mmm... ohhh...)
[7.5 to 11 seconds, the ring: soft bayan tremolo, voices hold]
[11 to 14 seconds, they kiss your ring: choir and cellos swell]
(Ohhh...)
[14.4 seconds: one huge drum hit like a heavy door slamming, then a short silence]
[15 to 19 seconds, big moment: bayan, cellos, drum and full male choir, last chord rings]
(Oh ohhh!)
[End]
```

### `etoile-iran.mp3` — Iran, le sang sur la voile (en jeu depuis le 2026-12-24)

« Ceremonial Resolve », 17,6 s, −16,3 LUFS, gain 0,41. Mesurée, pas écoutée ; le film est coupé dessus (`OA`) : la pointe pique à
3,25 s, la goutte tombe à 4,8 s, le sang descend en deux élans à 7,02 et 8,15 s, le patron s'incline à 10,07 s, vous à 10,35 s, les
autres à 10,61, 10,87 et 11,14 s, l'étoile à 11,4 s ; ils se relèvent un par un de 13,56 à 14,66 s, et le dernier coup, seul, à
15,79 s, est votre salut. Faite à partir du film muet et de ces indications :

```
short film score cue, Persian ritual music, breathy solo ney flute, daf frame drum like a slow heartbeat, santur, low string drone, candlelit cellar, tense and noble, minor key, then the daf gallops with deep wordless male voices, proud, acoustic
```

```
[0 to 3 seconds, the cellar: solo ney flute, audible breath]
[3 to 6 seconds, the knife: daf like a slow heart, one single santur note at 5 seconds, a drop falling]
[6 to 9.5 seconds, the sail turns red: daf roll faster and louder, low voices rise]
(Mmm... aaah...)
[9.5 to 12 seconds, they bow: daf gallops, warm santur, noble]
[12 to 17 seconds, big moment: full daf, santur, ney and deep male voices, last note rings]
(Aaah!)
[End]
```

### `affaire-noire.mp3` — on prend une affaire noire (en jeu depuis le 2026-12-24)

« The Ring and the Star », 1 min 49, −15,6 LUFS, gain 0,3 : la version longue que Suno a faite pour le film de la Russie. Choix du
propriétaire (« we could play it for any dark job ») : elle passe une fois en entier dès l'affaire prise, puis la partie reprend sa
musique ; une fois par an au plus avec le même gang (`darkSong`, `ui/dark.js`).

### `etoile-venezuela.mp3` — Venezuela, le jaguar dans le soleil (en jeu depuis le 2026-12-24)

« Dawn Call », 17,6 s, −15,6 LUFS, gain 0,38. Mesurée, pas écoutée : un temps toutes les 0,4205 s à partir de 0,46 s. Le film est
coupé dessus (`SU`) : les tambours se taisent à 5,5 s et le doigt touche votre visage, un trait par temps ; vos yeux s'ouvrent à
8,02 s ; les voix ressortent à 9,28 s, quand les basses s'effacent, et toutes les machettes se lèvent là (demande du propriétaire :
« so the voices start when they raise the sword ») ; le soleil perce sur le second cri, vers 12,1 s ; l'étoile vient à 14,33 s avec
les derniers tambours, qui finissent à 15,17 s. Faite à partir du film muet et de ces indications :

```
short film score cue, Afro-Venezuelan ritual before dawn, conch shell call, deep hand drums, low wordless male chant, ominous, then sunrise: fast joropo harp, cuatro and maracas burst in over the drums, men shouting, fierce and triumphant, 6/8, acoustic
```

```
[0 to 3.5 seconds, torches at night: conch shell call, slow deep hand drums]
[3.5 to 5 seconds, the machete: drums stop, one dry maraca shake]
[5 to 9 seconds, blood on your face: slow drums return, very low male chant]
(Ohhh... ohhh...)
[9 to 11.5 seconds, first light, machetes rise: drums faster, voices rising]
(Oh! Oh! Oh!)
[11.5 to 18 seconds, sunrise, big moment: harp, cuatro and maracas burst in, men shout, last chord rings]
(Eeeh! Aaah!)
[End]
```

---

## 7. Le Trident des Sept Mers

### `trident.mp3` et `trident-court.mp3` : l'annonce du 1er juin (en jeu depuis la version 0.108)

« Harbour at Dawn », 38,7 s à l'origine, 43,1 s dans le jeu, −17,1 LUFS, gain 0,44 : prise choisie par l'auteur le 2026-12-26, faite par Suno à partir du film muet et
d'un texte minuté. Les premières prises sonnaient trop « fanfare » ; ce qui a changé la suite : dire « This is NOT a fanfare », rester
sombre et lent, et garder le mode vidéo. Le dernier texte envoyé avant cette prise :

```
Score this 39-second film, hitting the cuts. Epic, dark, slow and massive, minor key. No lyrics, only a wordless choir. This is NOT a fanfare: no trumpets, no march, no circus, nothing cheerful.
0-3 s, sunset, a question: near silence, low drone.
3-15 s, six faces, one every 2 seconds: one deep war drum hit per face, low cellos growing.
15-17 s: everything stops, one held breath.
17-19 s, racing over the sea: drums roll, strings rise.
19 s, a golden trident rises from the sea: huge choir and thundering drums, overwhelming.
22.6-28 s: the choir soars, even bigger.
28-33 s: choir drops low, drums pulse, tension climbs.
33 s: one last colossal hit, long echo until 39 s.
```

La prise a une mesure de 1,893 s ; le film (`ui/tridentfilm.js`) est coupé dessus, et ses temps restent écrits dans ceux de la prise.
**Un dixième plus lent dans le jeu, sans changer de note** (choix du propriétaire, 2026-12-26 : « 0.9 speed same pitch is the one
selected »). Les deux MP3 sont déjà ralentis (230/256 exactement, `SPEED` dans `tridentfilm.js` : à 0,9 tout rond, l'étirement
dérive de 70 ms sur la longueur) ; ne pas toucher à `playbackRate`. En secondes du jeu : premier visage à 4,71 s, le vent à 19,59 s, le
trident s'allume à 23,81 s, son nom à 28,02 s, les six pierres à 30,11 s, la roue de 32,2 à 38,0 s, le dernier coup à 39,05 s.

La première année, tout le film. Les années suivantes, le trident monte et la roue s'arrête sur le jeu (`tridentYear`, 21,5 s) :
`trident-court.mp3` garde 17,5 à 27,05 s de la prise, puis 28,93 s à la fin. Le raccord enlève une mesure entière, il ne s'entend pas
dans les mesures.

### `trident-soiree.mp3` : la nuit du 15 septembre (en jeu depuis la version 0.108)

« A Moment of Triumph », 40,7 s, −16,9 LUFS, gain 0,44 : première prise du second texte, choisie par l'auteur le 2026-12-26 (« first
iteration worked like a charm »). Suno, mode vidéo, avec le film muet et ce texte :

```
Score this 41-second film, hitting the cuts. A glamorous award ceremony, recorded live at night in front of a huge crowd: big live orchestra, deep drums, wordless choir, real applause. Elegant and grand, not a military or circus fanfare. No lyrics, no speech, no announcer.
0-6 s, searchlights cross over a dark sea: crowd murmurs, shimmering strings, drums growing.
6-9 s, the trophy rises from the water: everything climbs.
9.7 s, the winner lifts it: huge hit, choir and grand theme, the crowd roars.
12-16 s, pure joy: the theme at its biggest, clapping and cheering.
17-26 s: one steady, classy groove, crowd quiet.
26-32 s, lanterns go out one by one: soft suspense, heartbeat drum.
32-36 s, one is left: drum roll rises.
36 s: last triumphant hit, standing ovation until the end.
```

Les films ont été recoupés sur ses coups : la scène à 5,07 s, le trident levé à 9,07 s, la fête sur le plus grand coup à 13,05 s, le prix reçu
à 20,72 s, l'hôte suivant à 33,49 s, la dernière plaque à 36,55 s. Une seule chanson pour toute la soirée : le film du soir commence à 0 s, le
prix à 16,86 s, les lanternes à 26,86 s (`EVENING`, `web/js/ui/challenge.js`) ; sous une carte, elle boucle de 29,12 s à 13,01 s (`TRACKS.tridentNight`).

**Une chanson où le jeu saute doit être à débit fixe** : à débit variable (ce que donne Suno), Chromium tombe jusqu'à 0,24 s à côté.
`python3 tools/musique/debit-fixe.py` la repasse sans toucher au son (les mêmes données, vérifié : mêmes échantillons). C'est fait pour celle-ci ;
`salon.mp3` est encore à débit variable (mesuré : le saut de son final tombe environ 0,2 s trop tôt).

La foule et les feux d'artifice sont des sons à part (`web/sons/LISEZMOI.txt`), des enregistrements fournis par l'auteur, jamais filtrés : « dont cut the
deep lows, that's what fireworks are supposed to do ».

---

## 8. Autres versions d'une chanson

Demande de l'auteur (2026-12-27) : les parties sont longues, des variantes évitent de réentendre toujours la même prise. Une
autre version passe partout où l'originale passe, à tour de rôle avec elle, et se débloque au juke-box avec elle.

Dans Suno, depuis la chanson d'origine, menu ⋯ → Remix/Edit : **Cover** garde l'air et change les instruments ; **Extend** la
rallonge (partir d'avant la fin, puis **Get Whole Song**).

Pour l'ajouter au jeu :

1. Le fichier : `niveau1-2.mp3` (puis `-3`…), nommé d'après l'original, pochette et métadonnées retirées.
2. Sa ligne dans `TRACKS` (`web/js/ui/audio.js`) : `tier1v2: { src: 'musique/niveau1-2.mp3', volume: 0.22, loop: true, of: 'tier1' }`,
   le volume réglé pour sonner au niveau de l'original.
3. Sa ligne dans `JUKEBOX` (`web/js/ui/jukebox.js`), et son texte anglais dans `web/js/i18n/en.js`.

Au niveau 3, six variantes de l'auteur sont en jeu depuis le 2026-12-28 : « Sunset Quay Jig » (3 min 28,
`niveau3-2.mp3`), « Brass Swells of the Highlands » (3 min 49, `niveau3-3.mp3`) et « Minor to Major » (la plus différente, 3 min 53,
`niveau3-4.mp3`) pour « Celtic Drive »,
« Sunset Harbour Jig » (3 min 10, `niveau3b-2.mp3`), « Rise of the Valley (live) » (3 min 20, `niveau3b-3.mp3`) et « Rise of the Valley »
(la plus éloignée de l'original, 2 min 53, `niveau3b-4.mp3`) pour « Celtic Drive (II) ». « Brass Swells of the Highlands » et
les deux « Rise of the Valley » reprennent le prompt de `niveau3.mp3` (section 2).

Idées de reprises (**Cover**), à essayer ; tous les styles sont sans voix :

**Chant des Marins** (2 min 12), la taverne après la fermeture (la reprise de l'auteur, « The Sailor's Lullaby », 2 min 19, est en jeu
depuis le 2026-12-28 : `niveau1-2.mp3` ; sur « Chant des Marins (II) », « Empty Harbour Tavern », 2 min 34, `niveau1b-2.mp3` ;
version chantée en anglais, paroles de Suno, « Haul, My Hearts », 2 min 38, `niveau1-3.mp3`) :

```
instrumental, quiet late-night version of an old sailors' tune, solo concertina, soft fingerpicked acoustic guitar, upright bass, slow gentle 6/8, empty harbour tavern after closing time, warm and tender, rustic acoustic recording, no drums, no vocals
```

**Mon rafiot** (`niveau1-4.mp3`, 2 min, en jeu depuis le 2026-12-28) : « Chant des Marins » chanté en français. Suno écrivait d'abord
ses propres paroles ; l'auteur a dû enregistrer les siennes puis les imposer. Style : `lively sea shanty in French, warm gravelly male lead,
small sailors' choir answering on the chorus, foot stomping, hand claps, concertina, fiddle, tin whistle, bouncy 6/8, smoky harbour tavern`.
Paroles :

```
[Verse 1]
Un cagibi au bout du quai,
Une chaise et trois papiers,
La pluie qui tape au carreau,
Mais dehors, j'ai un bateau !
[Chorus]
Allez, allez, on s'en va,
La marée n'attendra pas !
Allez, allez, matelots,
Mon rafiot, c'est le plus beau !
[Verse 2]
Plus de rouille que de peinture,
Il tousse fort, mais il assure,
Du blé, du bois, un peu de sel,
Et cap au large sous le ciel !
[Chorus]
Allez, allez, on s'en va,
La marée n'attendra pas !
Allez, allez, matelots,
Mon rafiot, c'est le plus beau !
[Instrumental Break]
[Verse 3]
Le banquier compte sur ses doigts,
Moi, je compte les fins de mois,
Mais qu'un contrat tombe demain,
Et c'est ma tournée, les copains !
[Chorus]
Allez, allez, on s'en va,
La marée n'attendra pas !
Allez, allez, matelots,
Mon rafiot, c'est le plus beau !
[Outro]
(Allez, allez !)
```

**Harbour Festival Jig** (2 min 11), le violon mène la danse (rester entraînant, choix du niveau 2). Ce style, trop proche de celui de
l'original, ne changeait presque rien ; en jeu depuis le 2026-12-28 : « Dawn Departure », 2 min 34, `niveau2-2.mp3`, après plusieurs
styles essayés par l'auteur, et « Fresh Air Jig », 2 min, `niveau2b-2.mp3`, pour « Harbour Festival Jig (II) » :

```
instrumental, harbour festival dance tune led by fiddle and bouzouki, fast energetic jig in 6/8, bodhran, hand claps, foot stomping, accordion answering, sunset on the quay, joyful and spirited, tight warm band recording, no vocals
```

**De port en port** (niveau 4, 3 min 05), en calypso : « Escale aux Caraïbes », 3 min 06, `niveau4-2.mp3`, en jeu depuis le
2026-12-28. Un premier style, highlife d'Afrique de l'Ouest, s'éloignait trop de la mer pour l'auteur. À exclure : `vocals, singing,
afrobeat, electric guitar, taiko, orchestra, synth pads, tropical house, reggaeton, reggae, resort music, lounge, smooth jazz, soft rock,
jingle`. Une structure dans le champ des paroles (vagues et un steel pan seul, couplet, refrain, percussions seules, trompette,
refrain, mer calme, dernier refrain avec l'accordéon, steel pan seul) :

```
Caribbean calypso with a full steel drum band, steel pans carry the melody, warm trumpet and trombone section answering, strummed acoustic guitar, rolling bass, congas, bongos and maracas, live drum kit, 116 BPM, major key, sea breeze and trade winds, a big ship coming into a sunny island harbour, proud and joyful, tight live band recording, instrumental, no vocals
```

**Horizon Lumineux** (niveau 4, 2 min 53), en petit comité, le matin. La reprise de l'auteur, « Luminous Horizon » (2 min 54,
`niveau4b-2.mp3`), a remplacé l'original le 2026-12-28 (son choix : « better than the original already ») ; « Horizon Lumineux » est
désormais le titre de la seconde chanson du niveau (`niveau4b.mp3`) :

```
instrumental, intimate chamber version of a 1990s maritime documentary theme, solo grand piano and string quartet, clean electric guitar arpeggios, soft french horn, light brushed drums, bright and confident, big window over the harbour in the morning, no vocals
```

**Harbour at Dawn** (niveau 5, 3 min 13), deux reprises en jeu depuis le 2026-12-28. L'auteur les a préférées à la seconde chanson du
niveau (« your remixes of level 5 make me think we dont need 5b »), qui est sortie du jeu.

« Fleet at Sunrise », deux prises gardées (3 min 13 chacune, `niveau5-2.mp3` et `niveau5-4.mp3`) : le petit groupe de la taverne du
niveau 1, avec tout un orchestre derrière lui.

```
grand Celtic orchestra, a small harbour tavern band joined by a full symphony orchestra, uilleann pipes and fiddle carry the melody, concertina, tin whistle, bodhrans and huge drums, soaring strings, french horns, 108 BPM, major key, ocean wind, a whole fleet sailing out at sunrise, triumphant and moving, instrumental, no vocals
```

« Yacht Departure » (3 min 12, `niveau5-3.mp3`) : la Méditerranée, le yacht de l'armateur quitte le port.

```
Mediterranean rumba, two Spanish nylon guitars carry the melody, mandolin, hand claps and cajon, warm trumpet, accordion, rolling bass, string section, 114 BPM, sunlit sea, a white yacht leaving the harbour, proud, elegant and lively, tight live band recording, instrumental, no vocals
```

À exclure dans les deux : `vocals, singing, synth, electronic, corporate, piano ballad, soft rock, jingle` ; en plus, `choir, fanfare,
military march, christmas, church bells, trailer hits` pour la première, `lounge, smooth jazz, reggaeton, tango` pour la seconde.

---

## Ensuite

1. Télécharger les MP3 depuis Suno.
2. Les renommer exactement `accueil.mp3`, `niveau1.mp3` à `niveau5.mp3`, `victoire.mp3` (et
   `victoire-domination.mp3`, `victoire-respect.mp3`, `victoire-legende.mp3`, `victoire-ombre.mp3`), et pour les
   thèmes de situation `liste-noire.mp3` (et `liste-noireb.mp3`), `ombre.mp3`, `domination.mp3` (et `domination-2.mp3`), `respect.mp3`, `legende.mp3`,
   `sans-loi.mp3` et `menace.mp3`.
3. Les déposer dans `web/musique/` du dépôt (sur GitHub : *Add file → Upload files*).
4. Le prochain APK et la version PC les intègrent automatiquement.
