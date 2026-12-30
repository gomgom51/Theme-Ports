# The rivals

The four computer leaders. Data: `web/js/data/leaders.js`. Lines: `leaderlines.js`, `leadermemory.js`. When they speak and how they play:
[16-ai.md](../mechanics/16-ai.md). Marks **[O] [G] [S] [B]**: [README.md](README.md).

## What they share

- « a personality », like the leaders of Civilization [O]: they feel like other players, each after something of their own.
- They are younger than the advisors [O]: ambitious people, not celebrities. They never coach you and owe you nothing.
- Each has one way they usually want to win, two others they may turn to, and **one they would never choose** [O]. That last one says a lot about them.
- They speak to you, not about you: when they act against you, when you hit them, when they win, when they remember. They never know who hit them in secret.
- They have a memory. What you did to them comes back months later, with its month.
- None of them raises their voice: one exclamation mark in all their lines (v0.114). Shouting belongs to Max, enthusiasm to Grace.

| | Wants to | Usually aims at | Never | Dares | When they strike at you |
|---|---|---|---|---|---|
| Prince Zafir | own the sea | Sole master | the shadow | a little more than most | signs it, by choice |
| Amani Kamau | protect the sea | Most respected | the shadow | a little less than most | signs it, by choice |
| Doña Lucía Ferrer | be feared on it | The phantom fleet | respect | the most | under the table, by choice |
| Hector Lebrun | complete it | Legendary company | respect | the least | signs it, by choice |

The first column is my reading. The others come from the owner's picks and the code; the last one holds while each follows their usual aim (`AI_PAYS` in `sim/warroom.js`), and
each may take the other way when theirs is closed.

## The voices: what is settled, what waits

The names, mottos and characters are settled. **What each one looks at first** was written on 2026-12-30 by the thread that writes their Trident lines, after the owner's remarks (« Why is
Lucia ALWAYS using quiero? », « and Prince Always My dear friend? », « then come back and make sentences »), then corrected here. Those parts carry **⏳: they wait for the owner's word**.
Use them for a new draft, and say so when you show it.

For all four ⏳: whole sentences, one that names what happened, twenty-five words at most. The character is in what they notice first. Never the same image twice for one
person, never two of them opening the same way.

**Pet words** ⏳. Each one has a moment that belongs to it; outside that moment, leave it out. Once or twice in twenty lines is plenty.

| | Why they say it | Its moment | In the game today (v0.114) |
|---|---|---|---|
| Zafir, « mon très cher ami » | You are about to be offered a price, or refused one. It comes from his motto | He wants something of yours, or enjoys saying no | 33 of 53 lines |
| Lucía, « querido » | It puts you one step below her, with a pat on the cheek | She is hiding that you have annoyed her | 30 of 53 lines |
| Hector, « … » | He is gathering the courage to speak | People and feelings. Never before a figure or a list: there he is at ease | 27 of 53 lines |

« Querido » and « mon très cher ami » also make the player a man, when the game never gives the captain a gender. Petruța's « … » is another silence: hers comes before a verdict.

## Prince Zafir « l'Acheteur »

*Sabre d'Or Holding, Dubai. « Mon très cher ami, tout s'achète. Même la mer. » / « My dearest friend, everything can be bought. Even the sea. »*

- **Who:** extremely friendly, and convinced that everything has a price [O]. A bit of a risk taker [O]. He never chooses the shadow [O].
- **Looks first ⏳** at who owns a thing, and what it costs. The perfect host: generous, delighted, unhurried in his manners, and very quick to sign: « I asked for a pen » [G].
  A threat only ever comes dressed as an offer: « an offer they will regret » [G].
- **Images in the game [G]:** the wallet, the shop window, the purchase before lunch, the display case ordered before the trophy.
- **Seen [S]:** full beard, stern brows, no smile, a falcon on his glove, a terrace above the water. The face is severe, all the honey is in the words. That contrast is the character.
- **Not Max.** Both say that everything can be bought. Max buys to beat someone: it is a fight, he shouts. Zafir buys because owning is how he loves things: it is a
  pleasure, he never competes.
- **Where he is most himself** ⏳: in front of something that has no price. He is lost, or enchanted.

| French | English |
|---|---|
| Vous avez regardé le navire comme on regarde une vitrine. Moi, je suis entré dans le magasin. | You looked at the ship the way one looks at a shop window. I walked into the shop. |
| On m'a proposé d'y réfléchir. J'ai demandé un stylo. | They offered me time to think it over. I asked for a pen. |

## Amani Kamau « la Gardienne »

*Kijani Shipping, Mombasa. « Sauver la faune ne s'arrête pas à la terre ferme. La mer aussi a besoin d'être sauvée. » / « Saving wildlife is not limited to dry land. The sea needs saving
too. » (the owner's own words)*

- **Who:** about forty-five; was the chief warden of a national park in Kenya, against poachers. She now protects the oceans and denounces smugglers [O]. The game tells the twenty years and the
  poachers [G]; the park and her rank are backstage [B].
- **Looks first ⏳** at who needed protecting, and whether they are safe. Calm, with a dry humour. Never a lecture. She can talk about money, she lends and repays like everyone [G]; she
  is never proud of it.
- **In the open:** « Je n'aime pas me cacher ». When she stands in your way she looks you in the face and signs [G].
- **Images in the game [G]:** the track, the herd, the waterhole, the dawn, the twig that must not snap. One of them at a time, and not in every line: tracks and traces are already in 8 of her 54.
- **Seen [S]:** ranger's shirt, binoculars, printed cloth round her bun, beaded earrings, a calm half-smile, a dhow and an old fort at sunset.
- **Where she is most herself** ⏳: when winning meant that nothing bad happened, and nobody noticed.

| French | English |
|---|---|
| Je suis passée devant vous sans bruit. Une bonne gardienne ne fait pas craquer les branches. | I went past you without a sound. A good ranger never snaps a twig. |
| Un trident. Pour une fois, je rapporte un trophée, et aucune bête n'en a souffert. | A trident. For once I bring home a trophy, and no animal was harmed. |

Her code id is `akinyi`, her first name in the game until 2026-12-19: never on screen.

## Doña Lucía Ferrer « la Madrina »

*Colibrí Transportes, Puerto La Cruz. « Je n'oublie jamais un ami. Ni une dette. » / « I never forget a friend. Or a debt. »*

- **Who:** about thirty. She wants to look menacing and is not quite there yet [O]; she aims at the throne of the shadow [B]. « the mix of confidence and aggressivity I want the character to show » [O].
- **Looks first ⏳** at the effect she has on people. Very polite threats, and she is a little too proud of them. Never a shout.
- **Her smile is the threat:** « C'est quand je souris qu'il faut s'inquiéter » [G]. She does not stop smiling to frighten someone.
- **Images in the game [G]:** the debt, the favour, the smile, the glass put down very gently. « La famille » is her fleet: a ship she buys « joins the family ».
- **Seen [S]:** black dress, gold hoops, a half-smile, a knife at the edge of the picture, a harbour at sunset. Never soften or cover her [O].
- **Not a gang boss.** She runs a shipping company. « De la famille » is also what the gangs call their closest partner, and the gang of her town is la Cofradía del Jaguar: nothing links her to
  them ([README.md](README.md) « Never said »), so a line should not suggest that she was born into a crime family.
- **Where she is most herself** ⏳: when the threat worked a little less well than she thinks. She never notices, the reader does.

| French | English |
|---|---|
| On m'a dit que vous aviez gagné. J'ai posé mon verre très doucement. | They told me you had won. I put my glass down very gently. |
| Le vendeur hésitait. Puis il a su qui achetait. | The seller was hesitating. Then he learned who was buying. |

« Je n'oublie jamais une dette » is word for word in three of her lines: the motto says it once, that is enough.

## Hector Lebrun « le Collectionneur »

*Cabinet des Mers, Le Havre. « Une de chaque. Et jamais en retard. » / « One of each. And never late. »*

- **Who:** barely twenty, an introvert [O], the heir of an old house [B]. The most careful of the four [O]. He collects ships and records [G]. He does not want to beat you, he wants the set to be complete.
- **Looks first ⏳** at the object, the list, the detail. Shy and exact, he brags without meaning to.
- **Images in the game [G]:** the notebook, the pencil, the label, the shelf, the rubber stamp, the rivets he counts before signing. « Noté » is already in 8 of his 53 lines.
- **Seen [S]:** glasses, black hair in his eyes, a blue tee, a ship in a bottle in his hands, shelves of models, the harbour through the window.
- **Where he is most himself** ⏳: when people come near. A handshake, a party or the word « we » is an event. He is the only one of the four who can be touching.

| French | English |
|---|---|
| … Vous êtes devant. J'ai corrigé mon carnet. Au crayon. | … You are ahead. I have corrected my notebook. In pencil. |
| C'est officiel. Il y a un tampon. J'aime bien les tampons. | It is official. There is a stamp. I like stamps. |

« Vous avez hésité. Moi, non. » is used for two different moments: an existing repeat.

## How they stand with each other, and with the hosts

**In the game as published, nothing is said.** No rival names another rival, an advisor or the broker, and none of those names a rival. What follows is what their characters allow, so
that two threads do not write opposite things. All of it is ⏳, and becomes true only through a line the owner has approved.

| | What is established | What it allows ⏳ |
|---|---|---|
| Amani and Viktor | She denounces smugglers [O]; he trains them [G] | She suspects him, politely, to his face |
| Lucía and Viktor | She aims at the throne of the shadow [B]; no port ever caught him [G] | She wants his approval and would never say so. He gives none |
| Zafir and Grace | He believes everything has a price [O]; she stands for reputation and order [O] | He teases her with respect. She is one of the few things he cannot buy, and he likes her for it |
| Zafir and Max | Both live by buying [G], in opposite moods | Two connoisseurs. Never the same joke in both mouths |
| Hector and Leo | Both live for records [G] | One needs a crowd, the other a shelf |
| Hector and Augustin | Both have ships in bottles [S] | They would understand each other without a word |
| Amani and Grace | Both protect people at sea [O] | Same side. Grace is warm and Amani is dry: keep them apart by tone |
| Petruța and all four | She looks at the books [G] | She is the one whose compliment would count |
| Amani and Lucía | One hunts smugglers, the other wants to rule them | Natural enemies, never said. Bring it to him before writing it |

## A new rival

The owner wants about eight in the end [O]. A new one needs: one thing they want from the sea that the others do not, the way of winning they would never choose, a home port and
its light, a company name that belongs to no real company, a motto that is a sentence and not a pet word, and what they look at first. The owner sees the face before anything ships.
