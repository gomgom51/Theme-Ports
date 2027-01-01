# The films

What the films tell, and who is in them. Marks **[O] [G] [S] [B]**: [README.md](README.md). How they are drawn: [conventions.md](../conventions.md) (« Event scenes are films in big picture »).
When they play and where they live in the code: [01](../mechanics/01-architecture.md), `ui/scenes.js` (`SCENES`), `ui/scenes-world.js`, `ui/scenes-office.js`.

A film shows **one** thing that has just happened to **this** company. It is where the player sees the world of [world.md](world.md), so a film can break the lore as easily as a line can.

## What is always true in a film

These are the owner's rules, from his reviews. The full list is in conventions.md; these are the ones that touch the story.

1. It starts on **the player's** ship or captain, then goes inside.
2. The captain in the film is the one the player picked, old or red-haired (« Yes, when the player picks her » [O], 2026-12-30): the same story, the same gestures, the same big pixels. One picture differs: under the needle of the snake tattoo (North Korea, fourth star) she wears a striped sailor's top under her open coat [S]. Nobody else looks like either of them, and other owners' ships never wear the company's colour.
3. One plain visual gag, or one slow zoom out. A joke that needs explaining is redrawn.
4. Every face has eyes. No real person, no blacked-out face.
5. The Mafia is scary. Weapons, drugs and passengers are sober: no gag at all.
6. The same people come back: the group you were asked to carry is the group you deliver, and the one in the news.
7. Things have their real size and their real place: « you cannot keep a barrel in hand » [O]. Rain only in a real storm, confetti only for the big honours.
8. The last picture stays alive: something breathes, blinks or flies.

## The opening

A small cargo ship leaves its home port and sails into the sunset (`ui/sunsetfilm.js`). It says the whole game: you leave small, and you have a port to come back to. The ending
« Au soleil couchant » answers it: the whole fleet comes home in the same evening light.

## The six endings

One film for each ending song, on the theme of the song [O] (`ui/endfilms.js`, one `ui/bigend-*.js` each). Each one answers the advisor who was right this time.

| Song | When | What it tells [S] | The feeling |
|---|---|---|---|
| **Hissez le pavillon** | Sole master of the seas | The flagship comes in and the jetty salutes. On one mast per rival, their colours come down and yours goes up. The quay sings outside the taverns, with an accordion, and your great flag unrolls on the harbour tower | Power, sung by sailors |
| **Les ports vous saluent** | Most respected company | Every port thanks you in its own way: fireboats and a rainbow over a dancing tropical village, the cranes of a great city bowing one by one, the lighthouse of a snowy northern harbour, a marble quay that lets go all its paper lanterns for you | Gratitude, never triumph over someone |
| **On chantera votre nom** | Legendary company | An old sailor sings your story by a tavern fire, with a violin. The smoke of his pipe shows it: the brawl, the pirates pushed back, the storm. Then your flag unrolls above the fire and the whole room takes up the song | You have become a story |
| **Ni foi ni loi** | The phantom fleet | A town turns off its windows while your fleet passes under violet lanterns. The customs officers sleep beside an envelope, and only the cat saw it. The banker, the bar, a black flag hoisted in front of the moon, four old rogues singing round a knife, and a tiny demon laughing in the corner | Fear, with a smile |
| **Au soleil couchant** | The date limit, richest company | The fleet comes home at sunset, people wait on the jetty, there is one chest of gold and everybody dances | « more about having done a better game than the others, not being flooded with cash » [O] |
| **Le quai désert** | Game over | Rain on an empty quay. Your last ship leaves with someone else, the banker carries your flag away, folded. You sit on your suitcase with the dog beside you. Then a ray of sun, and a paper boat in your colour | Sad, and a door left open |

My reading of the last one: the dog is the only one who stays when everything is lost, and the paper boat says that you can start again.

## The Seven Seas Trident

The only story in which the advisors appear **together**, and the place where they are celebrities. Rules and prizes: [19](../mechanics/19-trident.md). Who they are: [advisors.md](advisors.md).

- **1 June, the question** (`ui/tridentfilm.js`). « What makes a great captain? » Six hosts, six opinions. « And who decides? » « Me! » The wind rises, the trident comes up in front of the sun and takes
  the shape of each host, then stops on this year's.
- **15 September, the night** (`ui/tridentgala.js`). The fleets of all the companies wait in the dark on the water. Their searchlights look for the floating stage, the host's trident comes out of the sea, and the
  winner lifts it. The host pays the prize in front of everybody. Then six lanterns, and the wind leaves one burning: the next host.
- **The evening is just as long when a rival wins:** « We need to show it's an important event for the game » [O].
- What each host says as they pay sums them up: Leo « Here she comes! », Petruța « The harbour is yours. », Grace « The world is listening. », Max « Go on. Count it. », Viktor « I made a call. », Augustin « She was
  waiting for you. »

## His first captain

One of your own old sailors gets command of a ship (`ui/bighelm.js`). Two films take turns: the new cap, at night, or the wheel handed over at sunset. The old sea dog looks like the captain **on purpose**: you
are looking at yourself, years ago. « a small peak moment » [O]. He is then the one at the wheel in the window where you set his limits (`helmsman`).

## The office

Going up a level is a lift ride to the new room; falling on the blacklist turns your own office over, tile by tile like a departures board, into its night version (`ui/scenes-office.js`). The rooms: [world.md](world.md) « The captain ».

## The event films, by what they tell

| Family | What happens | What it says about the world |
|---|---|---|
| **The sea** | Storm, fire, collision, grounding, leak, breakdown, a warm reefer, ice, a cyclone on a port | The sea is never evil, it is stronger |
| **Pirates** | Hijacked, repelled, looted | They rob, and leave |
| **The law** | Customs, patrol, search, detention, sanctions, seizure, scandal | Honest people at work. One of them can be bought |
| **The shadow** | The offer (five ways), the hand-over (five ways), the job, the pay, the stars, a rite, a brawl | A business run by polite and frightening people |
| **The wreck** (`ui/bigdive.js`) | Divers bring up a sunken ship's number | Nobody is mourned: the crew was saved long ago, and an octopus moved in. The plate was her door, so she takes the captain's cap to replace it [S] |
| **The company** | A ship bought or delivered, a warehouse, crew points, the pact, a vote, a trophy, a takeover, a campaign | People you answer to, people you train |
| **Good deeds** | Emergency aid, port works, the council | A port remembers who came |
| **The economy** | Oil, steel, grain, containers, recession, strikes, canals, embargoes | The world does not turn around you, but it reaches your quay |
| **Unstable prices** (`ui/bigswing.js`) | Five trade wars, an uncertain winter | Nobody knows, not even the one who changes the number: the customs officer takes his orders by phone, and the beavers lose patience before you do, and run after you [O]. The weather is a polar bear with a button [O] |

The offers and hand-overs of the shadow never come twice the same in a row: the go-between under his street lamp, a newspaper with two holes, a diver at the end of your fishing line, a granny's pram, a hand
through the porthole; then a bench at night, a café terrace, a scooter, a taxi, the go-between of the bar.

The polar bear is the one from the ice film, who sits down to fish beside you: red scarf, never dangerous. In the uncertain winter he plays with the weather, with sunglasses when it is hot [O].

## Before a new film

Ask, in this order: who is in it, and do we already know them ([world.md](world.md))? What does it say about them that is new? Would the newspaper tell the same story the next day? Then
the drawing rules. The story is shown to the owner before the drawing.
