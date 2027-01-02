# The world

Who lives on the quays, on both sides of the law. Marks **[O] [G] [S] [B]**: [README.md](README.md). Rules and numbers stay in the mechanics docs linked here.

## The time and the map

The game starts on 1 January 2027, on the real map, in real ports [G]. Four countries are under embargo: Iran, Venezuela, Russia and North Korea [G]. The embargo on the first two can
be lifted, together, when order wins ([10](../mechanics/10-world-events.md)).

**The moral compass** (« Cap moral ») is the mood of the whole sea, from a lawless one to an orderly one. Great deeds and great crimes move its resting point for good:
« the world remembers » [G]. Grace pulls it one way, Viktor the other.

**The world must make sense** [O]. Goods under contract belong to the client, a gang keeps its name and its town, a story that starts ends in the news, a disaster belongs to its place. The
seven rules: [10](../mechanics/10-world-events.md) « Consistency rules ».

## The captain

The player picks one of two faces, on the new game screen or in the look panel. Either one **is** the player, « we understand it's a personification » [O]; neither is a character met in the game. A cast
of different people was refused [O].

- **The old captain** (2026-12-22): white cap with a gold badge, square grey beard, navy coat. Eight moods: jolly, proud, fierce, shady, angry, tired, sleepy, scared.
- **The red-haired captain** (2026-12-30, « female versions of the captain » [O]): the same white cap and navy coat, about forty, weathered and freckled, green eyes, no make-up, fiery red hair
  loose and blown to one side, a scarf [S]. Four moods for now: jolly, fierce in the storm, angry, asleep. In anime she looks younger; the owner saw it and kept it.
- **The films show the one the player picked** (« Yes, when the player picks her » [O], 2026-12-30). Another ship's captain never takes the player's face.
- Nobody else looks like either of them [O], with one exception made on purpose: an old sea dog who has just been given his captain's cap ([films.md](films.md) « His first captain »).
- The company's emblem is on the cap, its colour on something worn or held [O].
- **In words the captain has no gender in French.** The player may be looking at a man or at a woman, so a masculine line is now wrong on screen too.
- Neither has a name, a past or a family, and nothing links one to the other. The songs give the only biography there is: three coins, a rusty coaster, and a home port the captain always comes back to [G]
  (« Port d'attache », [musique-suno.md](../musique-suno.md) §1).
- When the captain goes bad, in the films, his shadow grows horns and a tiny demon laughs [S], and in the office film of the blacklist his cap turns purple (« only in the office films » [O]).

**The office tells how far the captain has come** [G]: Le cagibi du quai (rain), Le bureau sur le port (morning), Le siège de la compagnie (sunset), L'étage de direction (a clear day), La tour de
verre (above the clouds). It is night in all of them for a blacklisted company [S].

## The honest side

| Who | What they are like | Where |
|---|---|---|
| **The maritime council** | Respectable people from the whole of world sea trade, in a half-circle of benches. They mean well and they are slow: one checks his watch, one builds a card house, one knits an endless scarf, one sleeps while his beard grows [S]. A respected company with real good deeds gets a seat; when the compass falls too low, it holds an emergency session [G]. The shadow can buy it [G] | `sim/council.js`, `ui/councilscene.js` |
| **Its walls** | Three maps (winds and cyclones, polar ice, lighthouses at night) and four portraits of « important people that were key to make the sea safe » [O]: Grace Hautecœur in front, who blinks, then Grace Darling, Samuel Plimsoll and John Harrison. The last three are historical figures | `ui/councilwalls.js` |
| **The customs officer** | Doing the job, until you make an arrangement. Then they remember you, and so does their price [G] | `sim/bribe.js`, [11](../mechanics/11-grey-black-trade.md) |
| **The coastguard** | A patrol boat, a dog that smells parcels, and the rescue when nobody else comes: no sailor drowns in Grace's rescue game [G] | [09](../mechanics/09-sea-risks.md) |
| **The banker** | Bowler hat and umbrella. Polite when he lends, polite when he takes your flag away, folded [S] | films |
| **The shareholders' board** | They do not smile, and they want your promise back every June [G]. An auditor counts behind them [S] | [12](../mechanics/12-finance-bank.md) |
| **The shippers** | Thirty invented companies with a pun for a name (Soufflé Grains, Cargoyle Grain, Rio Tinted Iron). Four tempers: on time, slow, quibbler, fragile. A name may wink at a real brand only when the client is a good payer | `data/clients.js` |
| **Le Perroquet bourré** (« The Drunken Parrot ») | The newspaper, named by the owner. Every story ends there: good news, bad news, the Trident's special editions, the front page of your whole game. Signed by nobody | `ui/newspaper.js`, `data/tridentpress.js` |
| **The unnamed companies** | Computer companies that are not one of the four leaders carry the name of their home city. They have no face and no voice | `data/names.js` |

Around them on the quay [S]: the sailors, the warehouse guard (green uniform, white moustache, keys), a dog, a cat, and a seagull who gets painted now and then.

## The underworld

« Mafia is scary in this game », « doesnt have to be fun all the time » [O]. It may be elegant and it may smile. It is never a joke, and weapons, drugs and hidden passengers are told soberly.

**How it is organised** [G]. « La Mafia » is the service you hire anywhere. Behind it, twenty-three ports each belong to a gang with its own invented name, always the same: la Cofradía
del Jaguar at Puerto La Cruz, la Bande du Vieux-Port at Mombasa, la Brigade de Tsemes at Novorossiysk, la Maison du Barrage at Nampo (all in `data/sanctions.js`, `GANGS`). A gang is named
after something of its town, never after a real one, and « Latinos will rarely take a building as an emblem » [O]. « Hauts l'un pique », at Marseille, is the owner's own name: it stays in French.

**The faces**, always the same people:

- **The boss** [S]: black fedora with an amber band, long dark coat, a gold tooth, half-closed eyes, a little black notebook for debts. The same man in every port. As I read him, he never raises his voice.
- **The hooded go-between** [S]: a pipe, a scar, one white eye. He finds you, he never introduces himself, and he leads to the boss.
- **The bigger boss of each country** [S], met at the third star. Types, never real people [O]: Iran, white beard, cream suit, amber beads; Venezuela, slicked hair and moustache; Russia, shaved head and a
  fur collar; North Korea, thin, cap and glasses. He pours your drink and nods with his eyes closed: « subtle works better » [O].

**How each of them receives you** (the Shadow page, 2027-01-01). Until you are family he stands with his back to you, looking out of his window: « make them face you only when they are family » [O]. Once you are
family he is seated, the chair across the table is yours, and he greets a partner the way his country does: « there's a huge difference of culture in the way that you greet someone as a partner in these 4
countries » [O]. Lose the fourth star and he is back at his window. All four stay « really powerfull head mafia men » [O]: none of them has to threaten anybody. The characters were written for the
pictures, and the owner kept them: « i think they match the rest » [O], 2027-01-02.

| Country | What people call him | Character [O] | From behind [S] | His greeting [S] | The emblem of his rite, on him or near him |
|---|---|---|---|---|---|
| Iran | **Agha Sohrab** | The perfect host, who never says no | A falcon on his glove, the amber beads behind his back | Right hand on his heart, a gentle smile, tea poured for you | The ship with the sabre sail, on his wall [S] |
| Venezuela | **Don Celestino** | The charmer, who calls you brother | On the telephone, a cigar in his hand | Arms wide open, a big smile, eyes that weigh you up, coffee | The jaguar in the sun, on his gold chain [S] |
| Russia | **Gleb Arkadievich** | Few words, trusts almost nobody | A glass of tea, one hand on the curtain, snow outside | Raises his tea in its silver holder, half a smile; a second glass is yours | The silver ring with the wolf's head: you kissed his, and he put one like it on your finger [S] |
| North Korea | **Director Ryang** | The careful official | Watching the port through binoculars | Cap off, eyes lowered, no smile, the cup held out with both hands | The snake, tattooed on his forearm: only its head shows at the cuff [O]. In the film of the rite he opens his shirt and wears it on his chest too [S] |

**Their names** are the owner's choice too [O], 2027-01-02: « it's just to make the lore more consistent ». Each is what people call him to his face, the polite way of his country: a title and a first name in
Iran and Venezuela, a first name and the father's name in Russia, a rank and a surname in North Korea. Nobody says more, so there is no full name to give. The game never shows them: in its texts he stays
the boss. In French: Agha Sohrab, Don Celestino, Gleb Arkadievitch, le directeur Ryang. The man in the fedora and the hooded go-between have no name, on purpose.

**The ladder of trust** [G], gang by gang: Coursier, Homme de confiance, Associé, De la famille. He hands you a phone, then he takes you to his own boss, then comes the rite, different in each
country and built around the gang's emblem [O]:

| Country | The rite [S] | Its song |
|---|---|---|
| Russia | You kiss a ring with a wolf's head | The Brother's Oath |
| Iran | A drop of blood on a small ship whose sail is a sabre | Ceremonial Resolve |
| North Korea | A snake is tattooed round your anchor | The Solemn Vow |
| Venezuela | Blood from the machete, and the jaguar in the sun | Dawn Call |

When you lose a star, he turns his back and the star cracks. He explains nothing.

**What they give and what it costs.** They notice what customs lets through: a ship under the maritime council's seal finds the go-between on the quay, « Customs never even looked up. The boss did. » [G] He never asks
what is inside. The cash goes to an embargoed city, and its port grows: « A city where $ cash is now king again » [O]. They will hush up a first catch, for a favour you will owe [G]. A late job brings a grudge [G].

« La famille » means this world. When Lucía says it, she means her fleet ([rivals.md](rivals.md)): keep the two apart.

## Pirates

Archetypes: a scarf, a gold tooth, an eye patch [S]. They come when a sea is abandoned: an unaided port, a lawless compass [G]. They have no leader and no name, and they are not the Mafia: one robs you, the other does business with you
([09](../mechanics/09-sea-risks.md)).

## The war room

Where companies hurt each other ([14](../mechanics/14-rivalry-takeovers.md)). Your agent there wears a trench coat, a soft hat and dark glasses [S], and has no name. A move is either signed, and the target knows, or under the
table, and the target does not [G]. Max says he invented half of them [G].
