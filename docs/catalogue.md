# Catalogue of changes

Every change made to the game, from the first playable build (22 November 2026) to v0.117 (1 January 2027), sorted by
part of the game, with what still stands today.

Three documents, three questions:

- **What came with a release, and why a bug happened:** [changelog.md](changelog.md), newest release first.
- **How a rule works today, with its numbers and its code:** [mechanics/README.md](mechanics/README.md).
- **When a part of the game changed, and whether that change still holds:** this file.

**How to read it.** Each part has one table, oldest change first. « Start » is the first build, before releases were
numbered (22 to 26 November 2026). *Fix* marks a bug repaired. The last column says what became of the change: **empty
means it still stands**, otherwise it says which release replaced it, moved it or took it out. The hidden reactions to
names are only counted, never described.

**To add a release:** one line per change in the right table, one row in section 1, and the last column of any older line
that the release replaces.

## Contents

1. [Releases in one line](#1-releases-in-one-line)
2. [Rules that changed more than once](#2-rules-that-changed-more-than-once)
3. [Victories](#3-victories)
4. [Deeds, records, misdeeds and the Salon naval](#4-deeds-records-misdeeds-and-the-salon-naval)
5. [Reputation: trust and virtue](#5-reputation-trust-and-virtue)
6. [Order of the seas and maritime council](#6-order-of-the-seas-and-maritime-council)
7. [Rivalry: War room, buyouts, claims](#7-rivalry-war-room-buyouts-claims)
8. [Money: bank, shareholders, taxes, costs](#8-money-bank-shareholders-taxes-costs)
9. [Contracts and shippers](#9-contracts-and-shippers)
10. [Trade, opportunities, warehouse](#10-trade-opportunities-warehouse)
11. [Ships: broker, yards, technology](#11-ships-broker-yards-technology)
12. [Condition, repairs, equipment](#12-condition-repairs-equipment)
13. [Crew and captains](#13-crew-and-captains)
14. [Voyages, ice, storms, sea risks](#14-voyages-ice-storms-sea-risks)
15. [Embargo, parcels, dark jobs, the Mafia](#15-embargo-parcels-dark-jobs-the-mafia)
16. [Ports, home ports, goods, world events](#16-ports-home-ports-goods-world-events)
17. [Computer players](#17-computer-players)
18. [Advisors, first game, letters](#18-advisors-first-game-letters)
19. [Screens, menus, time](#19-screens-menus-time)
20. [Map](#20-map)
21. [Films, pictures, icons](#21-films-pictures-icons)
22. [Music, sounds, hidden voices](#22-music-sounds-hidden-voices)
23. [Saves, English version, code and test tools](#23-saves-english-version-code-and-test-tools)
24. [Taken out of the game](#24-taken-out-of-the-game)
25. [Rules still waiting for a balance test](#25-rules-still-waiting-for-a-balance-test)

## 1. Releases in one line

| Release | Date | What it brought |
|---|---|---|
| Start | 22–26 Nov | First playable game: 22 ship models, 66 ports, contracts, trade, embargo, pirates, ice, four victories, music |
| v0.001 | 27 Nov | Smoother time, a lighter office, reputation explained, the mechanics docs |
| v0.002 | 27 Nov | A readable broker, volume sliders, the company page |
| v0.003 | 27 Nov | English version with no French left |
| v0.004 | 27 Nov | Pixel-art ships, the logo, compact opportunity cards |
| v0.005 | 28 Nov | Company emblems, moving panels, colour icons, the jukebox |
| v0.006 | 28 Nov | The game scales with the screen, bigger map |
| v0.007 | 28 Nov | Boss key, six office rooms, clickable cities |
| v0.008 | 28 Nov | Animations switch, Embargo stamp |
| v0.009 | 28 Nov | First playtest fixes, refit queue, trade slider, Vieux briscards |
| v0.010 | 28 Nov | Standing orders |
| v0.011 | 28 Nov | Opportunities column, bargain lots, ship auction |
| v0.012 | 29 Nov | Technology race, trust compared with rivals |
| v0.013 | 29 Nov | Yard surveys and end-of-life refit |
| v0.014 | 29 Nov | Rivals with a play style who renew their fleets |
| v0.015 | 29 Nov | Crew portraits |
| v0.016 | 29 Nov | Three new records, menu in tabs, wider office |
| v0.017 | 29 Nov | Destination board, secret file for dark jobs |
| v0.018 | 30 Nov | Map styles, office and blacklist scenes |
| v0.019 | 30 Nov | Fragile coasts, rewritten papers, port status lines |
| v0.020 | 30 Nov | Sounds for the office scenes |
| v0.021 | 1 Dec | Smuggler deal scene, snowfield ice |
| v0.022 | 1 Dec | A home perk for every port, simpler screens |
| v0.023 | 1 Dec | Saira font, calmer opportunities, tablets |
| v0.024 | 2 Dec | Set sail row fix, calmer end credits |
| v0.025 | 3 Dec | Three more map styles, price trends |
| v0.026 | 5 Dec | The bank gives you time, trade report, buyouts by size |
| v0.027 | 5 Dec | « En ce moment » chips, « Le Perroquet bourré » |
| v0.028 | 5 Dec | Stronger crew skills, ships in port as tags |
| v0.029 | 7 Dec | Legend records can be taken back, abandon a contract, port search |
| v0.030 | 7 Dec | Five advisors, scenes no longer restart time |
| v0.031 | 8 Dec | Advisors' « La route », home-port warehouse, named saves |
| v0.032 | 8 Dec | Rival campaigns replace the dirty tricks |
| v0.033 | 9 Dec | Order of the seas, maritime council, honours with advantages, large-fleet costs |
| v0.034 | 9 Dec | Shadow victory line on the order card |
| v0.035 | 9 Dec | Honours worth money, sanctions that lift, pirates that follow the tension |
| v0.036 | 10 Dec | Dark jobs at the quay, the VIP passenger |
| v0.037 | 11 Dec | The Mafia's stars, shipyard showrooms, fairer profit tax |
| v0.038 | 12 Dec | Work for giant ships, trucks, ports that grow |
| v0.039 | 12 Dec | Hidden voices |
| v0.040 | 12 Dec | The order gauge visibly moves, clearer company colours |
| v0.041 | 13 Dec | Yard specialties, cancelled orders, golden deals that pay |
| v0.042 | 13 Dec | Augustin the ship broker, yard logos |
| v0.043 | 14 Dec | Equipment rework, Chantier tab, ships seen from the bow |
| v0.044 | 14 Dec | Hurricanes to avoid or cross, crew brawls |
| v0.045 | 15 Dec | A song and a film for every ending |
| v0.046 | 15 Dec | « Maître des mers » by regions, Petruța |
| v0.047 | 16 Dec | Holding a region pays, world news moves the order of the seas |
| v0.048 | 17 Dec | Buyouts go to a shareholders' vote |
| v0.049 | 18 Dec | Seven seas counted in tonnes |
| v0.050 | 19 Dec | Defects logbook, papers priced on the ship |
| v0.051 | 19 Dec | Four computer leaders, new respect rules |
| v0.052 | 19 Dec | Salon naval parade |
| v0.053 | 19 Dec | Shareholders' pact, computer players run like shipowners |
| v0.054 | 20 Dec | Computer leaders learn the pact, March letter |
| v0.055 | 20 Dec | « Seul maître à bord »: buy or break every rival |
| v0.056 | 20 Dec | The bank lends more, first promise in year 1 |
| v0.057 | 20 Dec | Honours reworked, one rule to take a record |
| v0.058 | 21 Dec | War room, « Tout l'avenir à bord » |
| v0.059 | 21 Dec | End-of-game newspaper, one victory percentage |
| v0.060 | 21 Dec | The War room gets its room, clearer shareholders' screen |
| v0.061 | 22 Dec | The captain finds his own work, refuel-first chip |
| v0.100 | 22 Dec | Guided first game, clear cards, new world map, dark mode, big films |
| v0.101 | 23 Dec | A moving sea and real ship models on the map, every film redrawn, choices with a memory |
| v0.102 | 23 Dec | A small Christmas update: Santa answers |
| v0.103 | 23 Dec | Living coral reefs, storms from space, Pixel HD, a control panel, a real newspaper, the dry dock |
| v0.104 | 24 Dec | New faces, ten repainted offices, the moral compass, a ribbon about time, yard colours, five rule changes against one path winning everything |
| v0.105 | 25 Dec | The whole look on one panel, comic and tattoo faces, trade on credit under one limit, the Mafia covers your first catch, new rivals for Hard and Very hard |
| v0.106 | 25 Dec | More hidden names, with their effects on the map and voices of the port |
| v0.107 | 26 Dec | Small films that no longer stop the game, something in every victory path for everyone, forced sales, ocean currents, two straits opened |
| v0.108 | 26 Dec | The Seven Seas Trident every summer, one tool per victory in the War room, a gang star that comes back faster |
| v0.109 | 27 Dec | Thirteen more games for the Seven Seas Trident, a cargo sailing ship, your tridents in the War room |
| v0.110 | 28 Dec | Pirates against the navy, a war chest, the Legend's stunts, the advisor's page as a sea chart, a top ribbon on paper drums, songs that take turns |
| v0.111 | 29 Dec | A library behind each advisor, rivals who speak and remember, a captain who says why he waits and a film the day he arrives, the end of a freeze |
| v0.112 | 29 Dec | A safety net and a team that tries to break the game, eighteen faults fixed, a brass bell on what you pay, a top ribbon on flipping tiles, two cheaper ships |
| v0.113 | 29 Dec | A lighter game for small computers, a small Moral compass whose neutral point can move for good, storms that really turn, worn tiles for young companies |
| v0.114 | 30 Dec | Screens with fewer words, each ship on her route in the fleet page, a loan in one bar that you sign, crew training that takes time, a logo per shipper, tidier code |
| v0.115 | 31 Dec | Films with finer people and the captain you picked, a woman captain, crews that outlive their ship, a year of council contracts for Grace's Trident, a granary that counts the grain you sell, unpaid aid, advisors who add something |
| v0.116 | 31 Dec | Goods with unstable prices, paid calls to Max Mako and Viktor Grom, an embargo erased with a dead ship's number, captains who find their own work, a stop on the way for the Trident, a new Scenes page |
| v0.117 | 1 Jan | The takeover page, the four victory pages and the Trident's summer window drawn as places; Respect won with the navy, investors for Sole Master, lines that come at the right moment |

v0.100 was first published the same day as v0.062: same game, renamed.

## 2. Rules that changed more than once

The short history of the rules that moved the most. If you remember an old version of a rule, look here first.

| Rule | How it moved | Today |
|---|---|---|
| Winning as « Seul maître à bord » | Start: outlast or buy every rival<br>v0.026: buy or ruin one, outweigh all the others together, hold 24 months<br>v0.046: hold 8 of 16 sea regions for 6 months<br>v0.049: 4 of 7 seas, in tonnes, one sea per office level, once a sea sees 100 000 t<br>v0.050: local shipowners replace the 100 000 t floor<br>v0.051: 5 seas, the floor is back<br>v0.053: dues for holding several seas<br>v0.054: held 12 months | Since v0.055: no more seas. Buy or break every rival, blacklisted ones included, from office level 3. Since v0.110 a war chest helps to pay for it |
| Winning as « La plus respectée » | Start: a perfect reputation held 6 months<br>v0.030: each deed lifts the trust target<br>v0.037: office level 3 instead of 4<br>v0.051: under 100, 30 days to get back (it was « never under 95 »); the council can back you<br>v0.110: the six months only count with the moral compass at 75<br>v0.117: two navy operations instead of the compass | Reputation 100, five deeds and office level 3, then six months at 100 with that 30-day grace. « Semer le doute » (v0.058) makes the clock wait. Two navy operations, three cargoes each, won since the countdown started |
| Winning as « Compagnie légendaire » | v0.016: three records swapped for ones you go after<br>v0.029: five records kept 6 months; a record held « on paper » can be taken back<br>v0.057: only real voyages count, and one rule: do more than the holder<br>v0.104: a contested record stops the clock only under five safe places<br>v0.107: two deeds or misdeeds count as one record, twice at most<br>v0.117: records only | Five records of ten (nine before v0.108) kept six months. « Toutes les escales » and « Tout l'avenir à bord » count as two. Since v0.100 four collections stay with the first company to complete them. A sixth record protects the countdown (v0.104). Since v0.110 the win also asks for three stunts |
| Winning as « La flotte fantôme » | Start: the international blacklist, then holding a shadow fleet for years<br>v0.033: blacklist, a dark job from each embargoed country, order of the seas down to 10<br>v0.037: ✮4 in each of the four countries, held 6 months<br>v0.104: a contact falls only on a company at ✮4 everywhere, once per country | As in v0.037. Bringing down a gang contact (v0.058) makes the clock wait, once per country (v0.104) |
| Buying a rival | Start: net worth plus a reputation markup, in cash<br>v0.026: 2.5 times its size, office level 5, one a year<br>v0.048: an offer of +20 to +100 %, a 3 % fee, the shareholders vote 7 days later<br>v0.051: reputation above 85 protects much more<br>v0.104: twice its size, infamy counts up to 100, attempts kept until used<br>v0.107: a buyer's reputation above 50 cancels a blacklisted target's infamy | Twice its size, the same offer and vote, from office level 3 and only with buyout attempts granted by your own board (v0.055) |
| Acting against a rival | Start: paid pirates, bought officials, sabotage, smears and other dirty tricks<br>v0.032: campaigns on three fronts, in three steps, with a parry | War room moves since v0.058: five, each aimed at one victory path. Since v0.108 a second row, one tool for each of your own victories (Sole Master's is « Appeler des investisseurs » since v0.117, the forced sale before); « Libérer un port » became « Appeler la marine » in v0.110 |
| How big a fleet can get | Start: no limit<br>v0.033: twelve ships free, each one beyond costs more<br>v0.053: the shareholders' pact, 4 ships in year 1 and promises to grow<br>v0.056: first promise at the end of June of year 1 | Both rules together, with higher goals since v0.100. A broken promise costs 1, 2 or 3 ships in the next pact, and since v0.101 the board sells one ship if you are over the limit at the meeting |
| What the bank lends | Start: 60 % of the fleet's value<br>v0.026: 14 days' notice before a seizure<br>v0.053: 20 / 30 / 45 / 60 % by promise | 30 / 40 / 50 / 60 % (v0.056). « Sans tache » adds 10 %; on the blacklist, 40 or 60 % (v0.057) |
| Who gets trust | Start: a gain per delivery<br>v0.012: a target compared with your rivals<br>v0.030: deeds lift it<br>v0.038: brand-new ships lift it | The target rule. Everyone starts at 50 since v0.100 |
| Technology race | v0.012: one step a year from 2028<br>v0.037: two inventions a year, all out by 2030 | One invention a year from 2028 to 2033, a future good every nine months (v0.038) |
| Dark jobs | Start: offered from the port page<br>v0.017: their infamy waits in a secret file<br>v0.033: a board per gang, one job a month<br>v0.036: offered at the quay to an empty ship | Four Mafia stars per city since v0.037; the board opens at ✮3 |
| Faces | Start: none<br>v0.030: the five advisors<br>v0.051: the four leaders<br>v0.100: redrawn, and they talk<br>v0.104: 1990s anime | A sea comic at the start, sailor tattoos or the anime as a choice (v0.105) |
| Rewritten papers | v0.019: a third of the fine at stake, ship held 5 to 10 days if traced | 3 % of the ship's value times the gang's rate; if traced, held 30 days and it comes back clean (v0.050) |
| « Discreet » transponder | v0.002: a switch, off at delivery<br>v0.029: also at sea, leaving a gap in the track | Always on once fitted (v0.043) |
| Armada record | Start: the biggest fleet, 26 ships<br>v0.033: 18 ships<br>v0.037: kept 6 months and all at work together twice | 15 ships (v0.053), same proof |
| Computer players | Start: temperaments<br>v0.014: six play styles that renew their fleets<br>v0.016: mistakes by difficulty | Four named leaders with plans A, B and C since v0.051; more computer seats than leaders fall back on the older rivals. New brains on Hard and Very hard (v0.105) |
| Advisors | v0.030: five, two first moves each<br>v0.031: « La route » in stages<br>v0.046: Petruța replaces Prince Zafir<br>v0.060: Max and Petruța swap roles<br>v0.104: the next right move first, in about 15 words | 49 short steps with a « Show me » button (v0.100), in short lines (v0.104), never the same advice twice in a game, with 41 subjects to read behind them (v0.111) |
| Tabs of the office | Start: nine<br>v0.001: four<br>v0.037, v0.053, v0.058: Concurrents, Actionnaires, War room added | Four: Money, Shareholders, Reputation, War room (v0.100) |
| News in the top bar | Start: a pill on the map<br>v0.016: a scrolling line | « En ce moment » chips and « Le Perroquet bourré » (v0.027) |
| Ships on the map | v0.006: larger<br>v0.026: three-quarter view by default<br>v0.027: side view by default | Seen from above by default since v0.031, the two others in the menu |
| Customs bribe | Start: one price, 35 % of the fine, where officers can be bought | Three envelopes, a chance that follows the world, and an officer who remembers for a year (v0.101) |
| Look of the map | Start: Classic<br>v0.018: Painted and Pixel<br>v0.025: Fine pixel, Cut paper, Political<br>v0.100: Seasons replaces Painted and becomes the default; dark mode<br>v0.103: Pixel HD | The same style, named « Carte marine » since v0.101, and six others. Seasons and country names are switches of their own. All in the look panel since v0.105 |
| Waves on the map | v0.016: small waves | Four looks to pick, « Eau vivante » by default (v0.101) |
| Sound that opens a scene | Start: the pause bells<br>v0.037: a projector's click | An 8 mm film camera (v0.041) |
| Sound of trust | Start: heartbeat up, slammed door down<br>v0.017: cello plucks down<br>v0.022: eagle up, crows down<br>v0.025: longer caws | Bowling strike up (v0.036), a man's cartoon crow down (v0.041) |

## 3. Victories

How it works today: [15-victories-honours.md](mechanics/15-victories-honours.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Four ways to win beside being the richest at the time limit: « Seul maître à bord », « La plus respectée », « Compagnie légendaire », « La flotte fantôme » | |
| Start | A company that nears a victory is announced to all at 75 % and 90 % | |
| Start | « Seul maître à bord »: be the last company standing, by buyout or ruin | Rebuilt in v0.026, v0.046, v0.049 and v0.055 |
| Start | « La plus respectée »: reputation 100, five deeds, office level 4, held six months without falling under 95 | Level 3 since v0.037, 30-day grace since v0.051 |
| Start | « La flotte fantôme »: seven years on the blacklist with sixteen ships | Replaced in v0.033 |
| Start | A « how far am I » bar on every victory | |
| v0.001 | One icon per victory on the main screen, one page per victory | Medals since v0.005 |
| v0.002 | The icons become tiles in one colour per path, with a glow at 75 and 90 % | Medals since v0.005 |
| v0.005 | Four victory medals with a progress ring: 🚩 domination, 🌟 reputation, 🏆 legend, 🗡 shadow | Lamps instead of the ring since v0.103 |
| v0.026 | « Seul maître à bord » in three steps: buy or ruin one rival, outweigh all the others together, keep that lead 24 months | Gone in v0.046 |
| v0.029 | « Compagnie légendaire » asks for five records kept 6 months, with a warning to all when the countdown starts | |
| v0.030 | Each victory gets its own colour, texture and outline | |
| v0.033 | « La flotte fantôme »: blacklist, a dark job from each embargoed country, then the order of the seas down to 10. The company that pulled hardest over the year takes it | ✮4 in the four countries and a 6-month hold since v0.037 |
| v0.034 | A silver line marks 10 on the order card; a click lists who pulled the order down over 12 months | A silver star on the compass since v0.104 |
| v0.037 | « La flotte fantôme »: blacklist, ✮4 in each of the four embargoed countries, order at 10 or less for 6 months | |
| v0.037 | « La plus respectée » from office level 3 (4 before) | |
| v0.046 | « Seul maître à bord » becomes « Maître des mers »: 8 of 16 sea regions for 6 months, one region table, a map tinted by holder | Seven seas in v0.049, gone in v0.055 |
| v0.047 | Holding a region pays: port dues −25 %, golden deals twice as often, prospecting +10 points. Rival ships on their way to take a region are listed | Gone in v0.055 |
| v0.047 | Region colours readable on the pixel maps | Gone in v0.055 with the seas |
| v0.048 | Hover the ranking to see who holds which regions; a bought company's points stay as nobody's until they expire | Gone in v0.055 |
| v0.049 | Seven seas counted in tonnes (young ships × 1.5, old ones half), 4 of 7 to win, one sea per office level, a sea stays yours until someone loads more | Gone in v0.055 |
| v0.050 | Local shipowners: 200 000 t per port and per year to beat before taking a sea | Taken back in v0.051 |
| v0.051 | 5 seas of 7, and the 100 000 t floor returns | Gone in v0.055 |
| v0.051 | « La plus respectée »: under 100, you have 30 days to get back while the days keep counting | |
| v0.053 | Sea dues (0.5 % of net worth a month per sea beyond the first) and a shippers' fund that a challenger wins | Gone in v0.055 |
| v0.054 | The five seas must be kept 12 months | Gone in v0.055 |
| v0.055 | « Seul maître à bord » returns: win by buying or breaking every rival, blacklisted ones included, from office level 3. « Vos concurrents » lists each rival as bought, to break, buyable or safe | |
| v0.057 | Records count real voyages only; « Toutes les escales » counts as two records for the legend | |
| v0.058 | « Tout l'avenir à bord » counts as two records as well | |
| v0.059 | One victory percentage everywhere, with an estimate of the time left | New scale in v0.100, the estimate is gone |
| v0.059 | *Fix:* sole master read 80 % with no rival bought, legend read 0 % for years, shadow read 20 % with no infamy | |
| v0.061 | The legend medal's outline turns from yellow to greyed verdigris | |
| v0.100 | Victory percentage in fixed points: 0 to 75 % is getting ready, 75 to 100 % is the last stage. It only falls when something is really lost | |
| v0.103 | Eight lamps around each medal show the progress, one lamp for 12.5 % | |
| v0.104 | An inquiry stops the legend's countdown only when it leaves fewer than five safe record places | |
| v0.107 | « Compagnie légendaire »: two deeds or misdeeds held count as one more record, twice at most | Taken out in v0.117: records only |
| v0.107 | « La plus respectée »: ten on-time contracts give back the trust an official doubt took, so the six months start again sooner | |
| v0.108 | The Legend still asks for five records, now out of ten | |
| v0.108 | One tool per victory in the War room (section 7) | |
| v0.110 | « Seul maître à bord »: once a year from the third year, a company in trouble for sale at half its value; its whole value goes to a war chest that only pays for takeovers, and makes you bigger only when you attack | |
| v0.110 | « La plus respectée »: the six months only count while the moral compass is at 75 or more; below, the count waits | Replaced in v0.117 by two navy operations |
| v0.110 | « Compagnie légendaire »: three stunts out of four, drawn when the six months start; the win asks for both | |
| v0.110 | The four victory pages share one look: the medal's moving material, a strip of the War room's console, the same race cards | Drawn as places in v0.117, under the same top |
| v0.110 | *Fix:* the « War room » button of the « Seul maître à bord » page opened the room on another tool | |
| v0.112 | *Fix:* « Contest a record » and « Sow doubt » did not really hold the leader's win | |
| v0.117 | « La plus respectée » no longer reads the moral compass: two navy operations of three cargoes each, won once the countdown has started, or after the six months. One won stays won | |
| v0.117 | « Compagnie légendaire » counts records only | |
| v0.117 | The four victory pages are places: companies for sale with their price tag, medals over your harbour, trophies on your quay, the back rooms of the four Mafia bosses. A toggle leaves only what you hold | |
| v0.117 | The net worth graph shows who is small enough to be bought and who can buy you | |

## 4. Deeds, records, misdeeds and the Salon naval

How it works today: [15-victories-honours.md](mechanics/15-victories-honours.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Deeds (earned for good), records (held by the best), misdeeds (the shadow side), with their conditions and progress | |
| Start | Trophies, medals and grim proofs on the office shelves, each with its award scene | |
| Start | « Complete » records list what is still missing | |
| Start | New deeds and misdeeds: Mers propres, Corsaire, Le Juste, Le fossoyeur | |
| v0.014 | Tonnage records harder: 1.4 Mt in a month, 55 Mt in all | Both records retired in v0.016 |
| v0.016 | Three records you go after replace three that grew with the fleet: « L'ami des villes » (20 tenders won), « Le coup de l'année » (20 M$ on one voyage), « Le brise-glace » (30 ice voyages) | |
| v0.029 | A record keeps a solid part and an « on paper » part that a rival can take back | One simple rule since v0.057 |
| v0.029 | *Fix:* a cheap attack on a dying company counted as ruining it. The ruin now goes to whoever spent the most, at least 10 % of the victim's worth | |
| v0.030 | Each of the first five deeds lifts the trust target by 3 | |
| v0.033 | Every deed, record and misdeed gives its holder one advantage, written on it before you earn it | |
| v0.033 | « L'Armada » at 18 ships (26 before), « École de la mer » at 12 trained ships (16 before) | 15 ships since v0.053, 10 since v0.057 |
| v0.033 | « Le fossoyeur » goes to whoever made rivals lose the most, 50 M$ at least, and changes hands | |
| v0.035 | Honours are worth money: 2, 8, 18, 32 then 50 % of your assets for one to five | |
| v0.035 | « Le Juste » after two clean years, lost at a listed act, won back after two more. « Mers propres » after three years without polluting cargo (four before) | « Mers propres » after two years since v0.037 |
| v0.037 | Moral credit: each deed forgives one late or damaged delivery a year | |
| v0.037 | « L'Armada » must be held 6 months, with every ship at work at the same hour on two days | |
| v0.038 | « Tout ce qui flotte » counts 15 of 18 goods | |
| v0.051 | « Main tendue »: an aid call answered in full counts double | |
| v0.052 | Salon naval parade: enter up to three ships, the jury gives 0 to 5 anchors and virtue, a favourite, the Pavillon d'honneur, a full ceremony on 1 January | |
| v0.052 | New deed « Grand pavois »: four Pavillons d'honneur. Its advantage: moves on your image hit half as hard | |
| v0.052 | « Saboter l'écluse »: 6 M$ with ✮2 to block the winners' parade, with the odds of being caught shown first | |
| v0.053 | A reminder card one month before the show | |
| v0.054 | The Pavillon d'honneur also lifts the trust target by 3 until the next show | |
| v0.055 | A blocked parade no longer takes that trust away | |
| v0.057 | Cards in one line: name, goal, gauge, advantage; the full sentence on hover | |
| v0.057 | One rule to take a record: be first over the bar, then do more than the holder. Only voyages at least half full that earn money, and ships kept 3 months, count | Four records became collections in v0.100 |
| v0.057 | New goals: Corsaire 7 attacks (12), Partenaires fidèles 10 shippers (14), École de la mer 10 ships (12), Sans tache 12 months at level 3 | |
| v0.057 | New advantages: Armada frees 2 ships from fleet costs, golden deals +30 %, tenders +10 %, no port fees, aid paid at full price, ice route all year, Sans tache lends 10 % more | |
| v0.057 | « Le couteau dans le bureau » is renamed « Menace mondiale »; new advantages for Briseur d'embargo, Ennemi public numéro un and Le fossoyeur | |
| v0.058 | New record « Tout l'avenir à bord »: carry 6 of the 8 goods of the future. Contracts of the future pay its holder 20 % more | |
| v0.058 | « Mers propres »: virtue can rise to 110, a cushion before your reputation falls | |
| v0.061 | *Fix:* « Voir les navires neufs » closed the Salon ceremony on its first act | |
| v0.100 | Four collections stay with the first company to complete them: « Toutes les escales », « Tout ce qui flotte », « La flotte complète », « Tout l'avenir à bord » | |
| v0.100 | *Fix:* « Sans tache » survived a customs fine on stolen goods and a parcel found at sea | |
| v0.100 | A tender notice for « L'ami des villes » that could no longer appear is removed | |
| v0.101 | The boat show opens on the ship of the year, in a hall in the west, sailing into the harbour in the east. Four curtains take turns | |
| v0.107 | « La flotte complète » also takes 5 % off new ships | |
| v0.108 | A tenth record, « Le grand capitaine »: four Seven Seas Tridents. Two prizes at every win from the fourth on, kept even if the record is lost | |
| v0.108 | The five size records can be reopened by a rival who has done half of them (« Rouvrir un record », section 7) | |
| v0.110 | « Le Juste » can be lost, and the game says so before you pay for a false certificate, rewritten papers or a gang's big job | |

## 5. Reputation: trust and virtue

How it works today: [13-reputation.md](mechanics/13-reputation.md).

| Since | Change | What became of it |
|---|---|---|
| Start | One reputation score | Split in two before v0.001 |
| Start | Reputation is the lower of two scores: trust 🤝 (you deliver) and virtue 💚 (your image). The economy reads trust, the victory needs both | |
| Start | Virtue comes from clean conduct, aid, useful goods, slow steaming, denouncing bad shippers; under 55 it slowly climbs back | |
| Start | Carrying oil costs virtue | |
| Start | Some shippers and ports care about virtue: freight from −6 to +12 %, fewer inspections | |
| Start | Infamy from dark jobs caps both scores | A secret file first, since v0.017 |
| Start | Scores that move fly off with their sound, and a monthly report | |
| v0.001 | Clearer explanations of the score | |
| v0.002 | The oil hit falls at departure, once per cargo, and every one-off change plays its sound | |
| v0.002 | Company page: identity card, the score and a phrase for each band of ten | |
| v0.008 | *Fix:* the office rounded scores up; it now rounds down like the top bar | |
| v0.012 | Trust moves toward a target: your reliability compared with your rivals, a recent fleet, future contracts on time | |
| v0.012 | *Fix:* trust hit the cap in 18 months for every honest company | |
| v0.012 | Quarterly trust report: who gained the shippers' trust | Virtue added in v0.017 |
| v0.017 | Virtue joins the quarterly report, with the main cause | |
| v0.017 | Dark jobs' infamy waits in a secret file until customs find a cargo or it reaches 80 | |
| v0.029 | *Fix:* splitting a tender or an aid delivery earned the full bonus each time. Each later one now earns 40 % of the one before | |
| v0.030 | A « hauts faits » line in your trust target: honest companies can now reach 100 | |
| v0.037 | Trusted carrier: at reputation 90, every shipper pays 5 % more | |
| v0.038 | « Dernier cri »: ships ordered this year add up to 3 to the trust target | |
| v0.043 | On the 1st, your advisor names why a score fell and how to win it back | |
| v0.050 | A visibly rusty hull costs virtue in ports that care about image | |
| v0.058 | Virtue can go above 100 with « Mers propres » | |
| v0.100 | Everyone starts at trust 50, whatever the flag (35 to 68 before) | |
| v0.100 | The payment window says what the delivery did to your trust | |
| v0.103 | The first company to replant a hurt coral reef gains virtue: +8 for $4M, +6 for carrying young corals | |
| v0.104 | Denouncing shippers wears out: each new time within a year counts half of the one before (+2, +1, +0.5…), for virtue and for the moral compass | Counted from 1 January since v0.107 |
| v0.105 | Under 40 of reputation, buyers pay 5 % less for each 10 points missing, on goods sold between ports without an embargo. Each silver star held with a gang counts as 3 points: its shell companies sign in your place | |
| v0.105 | Reasons shown: a move of trust or virtue gives its cause, the quarterly letter says what virtue brought or cost in dollars, the deeds page how many of the five are done | |
| v0.105 | Two named bars in the top bar, and a gold star with your reputation at the end of the shorter one; pointing at them tells what each one changes, what moved it and what it costs or pays | |
| v0.107 | Shippers pay more from 60 of reputation: 1 %, then 2, 3 and 5 % at 70, 80 and 90 | |
| v0.107 | Reports of shippers start fresh every 1 January: full value, half, a quarter. *Fix:* over the last 365 days, a company that kept reporting never got the full value back | |
| v0.117 | Slow sailing earns virtue for every mile, at the speed it was sailed. *Fix:* only the speed at arrival was read | |

## 6. Order of the seas and maritime council

How it works today: [10-world-events.md](mechanics/10-world-events.md).

| Since | Change | What became of it |
|---|---|---|
| v0.033 | The order of the seas: one world gauge from « Sans loi » to « Sous contrôle ». Dark work wears it down, good conduct builds it up. Fines, customs, inspections, pirates, insurance and premium contracts slide with it | Named « Boussole morale » since v0.104 |
| v0.033 | The maritime council: at reputation 90 with three deeds, choose one measure a year for the whole world | |
| v0.035 | Sanctions on Iran and Venezuela are lifted when the order holds at 75 for six months, and come back under 40 | |
| v0.035 | Pirates follow the tension: new zones wake up under 40 and under 25 | |
| v0.035 | Under 40, the council meets in emergency; the best reputation from 75 picks one more measure | |
| v0.035 | The measure « embargo patrols » becomes « Chasse aux trafics » | |
| v0.035 | An odd dark job barely moves the gauge, a shadow career pulls hard | |
| v0.036 | Hover the knife or the star to read what pulls each way, and your own weight | |
| v0.036 | *Fix:* small moves were rounded away, so ten parcels left the gauge at 60 | |
| v0.040 | Each move shows its arrow and cause; a dotted needle keeps where the month started; the marker is a compass needle that leans | Drawn as a turning compass since v0.104 |
| v0.047 | World news moves the gauge by 3 points, only inside the middle stage | |
| v0.047 | *Fix:* the first move of a month could hide its own ▼ or ▲ | |
| v0.050 | A ship newly stamped by an embargo moves it down 0.5, rewritten papers 1 | |
| v0.051 | The council can back you: 90 days with 5 more points toward the respect victory, instead of a world measure | |
| v0.051 | Shadow families can buy the council's silence for six months (« Conseil acheté ») | |
| v0.057 | « Le fossoyeur »'s holder pushes toward disorder 30 % harder | |
| v0.100 | Special jobs: under 40, danger convoys (+50 %, one risk in three of an attack); above 75, State cargoes (+30 %, a sure inspection). They never move the gauge | |
| v0.104 | « L'ordre des mers » becomes « la boussole morale »: a compass band behind glass, black tiles that say what just moved it. Same stages, same rules | |
| v0.107 | While the compass is under 60, every company off the blacklist lifts it each month by its reputation, nothing at 50, one point at 100 | |
| v0.108 | Grace's prize at the Trident moves the compass 20 points at once, towards order or chaos | |
| v0.110 | Pirates against the navy: weapons for the pirates (compass −8, attacks × 2.5 in one sea for 45 days) or three cargoes for the navy (compass +8, no pirates or no gang for 180 days) | |
| v0.110 | In French, « Boussole morale » becomes « Cap moral » | |
| v0.113 | The compass goes back to a neutral point that five major actions move by 5, for good, between 45 and 65: council measure, navy operation, pirates supplied, yearly big job, Grace's Trident prize. Each says it before you decide; a teal wedge shows it | |
| v0.113 | The compass is one small line on the map; the whole card opens when pointed at, and by itself for six seconds at a new stage | |
| v0.115 | Grace's prize at the Trident also opens a year of contracts from the maritime council (section 9); the compass move stays as it was | |

## 7. Rivalry: War room, buyouts, claims

How it works today: [14-rivalry-takeovers.md](mechanics/14-rivalry-takeovers.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Dirty tricks at shady ports: paid pirates, bought officials, then sabotage, delayed payments, bank pressure, price war, smear | Replaced by campaigns in v0.032 |
| Start | The informant and poaching shippers | |
| Start | The victim always hears a rumour and can answer | Yearly defences since v0.058 |
| Start | Buying a rival: net worth plus a reputation markup, in cash | Rules changed in v0.026, v0.048 and v0.055 |
| Start | A financial centre that buys a company from an embargoed country is fined and expelled | |
| v0.006 | The middlemen « La zone » are renamed « La Mafia » | |
| v0.026 | Buyouts by size: 2.5 times the target's worth, office level 5, one a year, +15 to +35 % | Twice the size since v0.104; level 3 and the board's attempts since v0.055 |
| v0.026 | A rival's first offer on you plays an office scene; blacklisted companies stay out of buyouts | Blacklisted companies can be bought since v0.055 |
| v0.032 | Campaigns: one per rival, three fronts (ships, customers, image), three steps, a price that follows the target's size, hits on its real ships, a parry | Replaced by the War room in v0.058 |
| v0.032 | Infamy makes your campaigns hit harder, up to +80 % | Your Mafia stars instead, from v0.037 |
| v0.032 | Joint campaigns of two companies against the one closest to a victory | Gone in v0.058 |
| v0.033 | In a buyout you tick which ships to keep | |
| v0.035 | Tip customs off about a rival's dark cargo; campaigns against a blacklisted company cost no virtue | The tip-off stands, campaigns are gone since v0.058 |
| v0.037 | Rival cards in the office, « Concurrents » | In 🚩 → Classement since v0.060 |
| v0.037 | Your Mafia stars give a campaign its strength | Gone in v0.058 with campaigns |
| v0.048 | Buyouts go to a vote: an offer of +20 to +100 %, a 3 % fee, shareholders vote 7 days later, odds shown, 3 months' wait after a refusal | |
| v0.051 | Loyal shareholders: each reputation point above 85 protects much more | |
| v0.051 | *Fix:* a computer rival smeared the respected company every day, a hundred times in two and a half years | |
| v0.055 | Breaking a rival (« créance »): claim a company whose debt passes its limit; 30 days to save itself, then it is handed over; the claimant loses 10 virtue | |
| v0.055 | Buyout attempts are granted by your own board (1, 2 or 3 by promise) instead of one a year | They stay until used since v0.104 |
| v0.055 | Buyouts open from office level 3 | |
| v0.055 | Blacklisted companies are taken apart: their stamped ships turn pirate and hunt the buyer for 120 days | |
| v0.058 | War room « QG stratégique »: five moves (contest a record, sow doubt, bar buyouts, bring down a contact, hit business), each aimed at one victory path, paid openly or under the table with money, trust, virtue, stars, ships… | |
| v0.058 | Yearly defences: lawyers, press office, security. « Contre vous » lists every move against you | |
| v0.060 | The War room gets its own room, with a tactical table | Redrawn in v0.105 |
| v0.060 | Buyouts and claims move to 🚩 → Classement, with every leader's portrait | |
| v0.060 | *Fix:* with nothing ticked, the effect line said the rival's defence stopped you | |
| v0.061 | The five moves become push buttons on a console | |
| v0.104 | A buyout asks for twice the target's size, and the attempts stay until used | |
| v0.104 | Infamy counts up to 100 in the shareholders' vote. It had no ceiling, so a shadow company could never be bought | |
| v0.104 | « Faire tomber un contact » works only on a company at ✮4 in the four countries, once per country | |
| v0.105 | The War room redrawn, the same room a bit fancier: ten painted versions, a live table, objects for the three defences, a push button to launch | |
| v0.105 | Buyout attempts: clearer words, they are handed over when the next promise is signed. Same rule | |
| v0.105 | *Fix:* the buyout window warned about a finance hub's fine for the wrong offer | |
| v0.107 | « Forcer une vente », a sixth War room move: a rival's ship at 5 times its value, 10 virtue, and scared shareholders at your next offer. The rival has a week to keep it | Replaced in v0.117 by « Appeler des investisseurs » |
| v0.107 | In the vote on a blacklisted company, each point of the buyer's reputation above 50 cancels one point of its infamy | |
| v0.107 | The trust taken by an official « Semer le doute » is owed back over the target's next ten on-time contracts | |
| v0.107 | *Fix:* after « Lancer » with the game paused, the War room's buttons still answered with the old choice | |
| v0.108 | « Pour votre propre victoire », a second row in the War room, open to every player: « Forcer une vente » and « Coups de la famille » move there, same rules | The forced sale left in v0.117 |
| v0.108 | « Libérer un port »: 5 % of your value to the police of one of 15 gang ports, then 4 aid cargoes in 4 months. All in, the gang is gone for a year and you gain up to about 20 virtue; one missing, the money is lost | |
| v0.108 | « Rouvrir un record »: 5 % of your value and one of your size records as a guarantee. The first of the two companies to prove the rival's record again in 6 months keeps it | |
| v0.109 | Your tridents stand in the War room: from the first one a long console replaces the four chairs, one place per host, the great Trident in the middle with the record « Le grand capitaine » | |
| v0.109 | Partners of a summer (« Strange partners ») can't strike each other, nor help a strike on each other, until 31 August | |
| v0.110 | « Libérer un port » becomes « Appeler la marine »: three cargoes in 60 days at the usual freight, against a pirate sea or a gang port, for 5 % of your value | |
| v0.112 | *Fix:* « Appeler la marine » gives the cargoes it showed, even after a sale the same day | |
| v0.112 | *Fix:* a ship lent by the broker could pay for a War room move | |
| v0.116 | Family moves: « Code of silence » stops every good deed from raising the compass for six months, « Customs on the payroll » covers parcels too, and a lost ✮4 takes two months off the running moves instead of ending them. One short line each; « Appeler la famille » in French | |
| v0.116 | *Fix:* a War room move played against you said what « it » lost, not what you lose, with the date twice | |
| v0.116 | *Fix:* a bankrupt player who keeps watching read « Your size: ×NaN theirs » on the Sole Master page | |
| v0.117 | « Appeler des investisseurs »: once a year from the third year, 5 % of your worth brings half your worth more in size for 90 days, and pays what you lack for one takeover; paid back the same day, the rest on your debt | |
| v0.117 | The offer window shows the company, what it costs, what you keep and the ships to sell on; with investors, your debt after and your credit limit | |

## 8. Money: bank, shareholders, taxes, costs

How it works today: [12-finance-bank.md](mechanics/12-finance-bank.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Bank loans, daily costs, taxes by flag, monthly results, bankruptcy | |
| Start | A harder economy: freight cycles, repairs that cost, hulls that age | |
| Start | Insurance to choose: full, hull only or none | |
| Start | A shadow lender for home ports under embargo | |
| Start | Results per ship: each ship judged on its own | |
| Start | The banker warns you in person before the overdraft limit | |
| Start | Trusted shippers, credit and interest follow your reputation | They read trust alone since the split |
| v0.001 | Insurance moves to Finances | |
| v0.009 | *Fix:* goods bought and not sold yet no longer show as a loss in a ship's results | |
| v0.012 | *Fix:* buying a ship and selling it at once made money, new or used | |
| v0.026 | The bank gives you time: time stops under 100 k$ of cash, the credit line is used first, then 14 days' notice before a seizure | |
| v0.026 | The seizure has its own scene | |
| v0.026 | *Fix:* a fine could make the bank sell a ship one second later | |
| v0.031 | The bank sells the warehouse stock before it touches a ship | |
| v0.033 | Large-fleet costs: twelve ships free, each one beyond costs 250 k$ a month more than the one before | Named « Frais de grande flotte » since v0.057 |
| v0.033 | Lowest profit taxes raised halfway to 12 % | |
| v0.035 | Green cities (Auckland, Vancouver, Sydney): up to 30 % less profit tax with high virtue | |
| v0.037 | Losses carry forward in the monthly profit tax, and the next tax is shown | |
| v0.037 | *Fix:* a 4.84 M$ tax bill out of nowhere, because the buying month's loss was forgotten | |
| v0.040 | Finances shows cargo loans and net cash, so it matches the top bar | |
| v0.053 | Shareholders' pact: 4 ships in year 1, then a yearly promise (profit, respect, dividend or honours) in three tiers that sets how many ships you may add and how much the bank lends | Harder in v0.100 |
| v0.053 | Verdicts: kept, short or broken. A missed money promise can be made good for 1.5 times what is missing; two broken in a row put you under watch | |
| v0.053 | Past your ship limit nothing is blocked: the shareholders take 6, 18, 36 then 60 % of the monthly profit | |
| v0.053 | Bank ceilings of 20, 30, 45 and 60 % of the fleet | Raised in v0.056 |
| v0.053 | An auditor stands in your office while you are under watch | |
| v0.054 | The board's March letter: what the June meeting will cost, and what to set aside | |
| v0.054 | The shadow bank's rate follows your stars: 10 % at ✮1 down to 7 % at ✮4 | |
| v0.054 | *Fix:* a promise that would have failed last year read as safe | |
| v0.055 | A promise can pay in buyout attempts instead of ships | The attempts stay until used since v0.104 |
| v0.055 | *Fix:* « null » printed in the meeting window, which also scrolled sideways | |
| v0.056 | Bank ceilings of 30, 40, 50 and 60 % | |
| v0.056 | First promise at the end of June of year 1 (year 2 before) | |
| v0.056 | A company with no ship and too much debt has 30 days, then goes bankrupt | |
| v0.057 | On the blacklist the shadow bank lends 40 % of the fleet, 60 % for « Ennemi public numéro un » | |
| v0.060 | The shareholders' screen shows money first, one coloured word per promise, and the year's progress in the top bar | |
| v0.060 | *Fix:* during the first meeting, the tab gave the wrong year for the board | |
| v0.061 | The profit promise counts goods bought and not sold yet | Every account does since v0.105 |
| v0.100 | Promises harder to keep and dearer to break: profit 20, 45, 75 %, dividend 5, 10, 20 %, a broken one costs 1, 2 or 3 ships | |
| v0.100 | *Fix:* the blacklist texts gave the wrong loan to a company with « Sans tache » | |
| v0.101 | The board sells one ship when a promise is broken, not made good, and the fleet is over its limit at the meeting. You name the ship; the board keeps the price | |
| v0.101 | *Fix:* the promise was unreadable in dark mode | |
| v0.105 | Bank debt and cargo loans share one credit limit | |
| v0.105 | Goods not sold yet count at the price paid in every account: results, profit tax, the shareholders' monthly cut, letters | |
| v0.105 | *Fix:* the shadow lender's warning only showed when bank debt was above 85 % of the limit; a dark figure on a dark tile in the promise card | |
| v0.108 | The Trident's prize money is not taxed and stays outside the yearly promise; a ship won there does not count in the shareholders' limit | |
| v0.109 | A ship on loan counts nowhere: not in your worth, your fleet costs, the shareholders' limit, your records or a buyout | |
| v0.112 | A bar under your company's name fills up to the credit limit and says what is left to borrow; orange from 85 %, red when the bank lends nothing more | |
| v0.114 | One bar to borrow or repay, in Office → Money; borrowing is a credit contract on pale blue paper that a fountain pen signs | |
| v0.114 | Heavy debt costs more: above 85 % of the credit limit, cargo loans included, the whole bank loan costs 3 points more a year, for every company and every lender | |
| v0.114 | Below zero, your free credit pays first, at the loan's rate; the 20 % overdraft begins once no credit is left | |
| v0.114 | The loan can repay itself on the 1st, keeping 1, 2 or 3 months of costs and the money promised to the shareholders. Off by default | |
| v0.114 | *Fix:* repaying « all » left the company overdrawn at 20 % the next day while its credit stayed free | |
| v0.117 | The signed promise in four lines and its gauge, the rest on hover | |
| v0.117 | *Fix:* signing a loan was silent since v0.114; « attempt(s) » written properly | |

## 9. Contracts and shippers

How it works today: [05-contracts-clients-payments.md](mechanics/05-contracts-clients-payments.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Freight contracts between real ports, paid when you collect them | |
| Start | Shippers with a living reputation, loyalty and their own demands | |
| Start | After a bad payment, choose: denounce the shipper or stay discreet | |
| Start | The risks at payment (unpaid part, dispute, delay) are shown on the contract | |
| Start | Golden deals: a few contracts paid 1.6 to 2.2 times more | Priced against the port since v0.041 |
| Start | Prospecting: your sales team looks for work when nothing fits, at once or as a lead in a nearby port | |
| Start | The payment window opens by itself; hover a contract to see its route | |
| v0.009 | « Reserved for you » says why: loyal shipper, prospecting lead or family first | |
| v0.009 | *Fix:* image-minded shippers no longer load in sanctioned ports | |
| v0.010 | *Fix:* the Encaisser button did nothing on some disputed payments | |
| v0.010 | *Fix:* « N for this ship » counted contracts the ship would be refused | |
| v0.011 | Golden deals are found, not announced; a third are express, better paid and tighter | |
| v0.012 | Future contracts: eight new goods for recent ships, paid 1.4 times more | |
| v0.018 | A dispute over intact cargo is called what it is: abusive | |
| v0.018 | *Fix:* every shipper showed five gold stars | |
| v0.018 | *Fix:* receipt amounts wrapped onto two lines | |
| v0.022 | Contracts your ship can take come first, the rest is folded with its reason | |
| v0.025 | *Fix:* prospecting and family-first contracts could be out of the ship's range | |
| v0.028 | A speed slider on the Contracts tab: days, cost, profit and lateness follow it | |
| v0.028 | *Fix:* accepting a contract ignored the speed you wanted | |
| v0.029 | « Abandonner le contrat… », with its full price shown before a 3-second countdown | |
| v0.029 | *Fix:* a ship loaded for a port that then closed was stuck with its cargo for ever | |
| v0.029 | *Fix:* the contract card said « Réputation » where it meant virtue | |
| v0.033 | *Fix:* golden coins rang for deals out of reach | |
| v0.038 | Giant-size cargo: about twenty loads only the biggest ships can take | |
| v0.038 | « Prime de grand volume »: +30 % above 150 000 t | |
| v0.041 | A golden deal pays at least 50 % more a day than the best other contract in its port, and shines only on a ship it really suits | |
| v0.041 | *Fix:* golden deals often paid less than a plain contract | |
| v0.044 | A contract only a slower speed can reach stays listed, with that speed | |
| v0.100 | Clear cards: what it is, the sum, two or three reasons, one button, and one line that says why you can't take it | |
| v0.101 | 💚 and 🤝 sit on every contract and opportunity that gives some; oil shows a broken green heart | |
| v0.101 | *Fix:* contracts that raise virtue often didn't say so | |
| v0.101 | *Fix:* a postponed payment said « encaissé » although no money had come in | |
| v0.112 | « Marge » and « Perte » on the contract card, instead of « il vous reste » and « vous perdez » | |
| v0.112 | *Fix:* a dispute showed its verdict a month early; a damaged delivery did not say that trust goes down; the port page showed the wrong pay | |
| v0.114 | Contracts in icons and short values, the sentence on hover, every warning written; payment first, then margin, then profit per day | |
| v0.114 | A logo for each of the 30 shippers, with a dot that says if they pay well | |
| v0.115 | The maritime council's contracts, for a year after Grace's Trident: clean goods, 50 % more pay, about 1 more trust and 1 more virtue on time, whatever your trust, one at a time. After three on time, one confidential cargo: name and weight blacked out, two thirds of Max's bag, about 3 trust | |
| v0.115 | Emergency aid is a contract from one of four humanitarian associations, each with its logo: unpaid, loaded where the goods are exported, allowed under embargo without a mark or a fine. Corals for a reef follow the same rule. *Fix:* aid grain often waited in a port that buys grain | |
| v0.116 | *Fix:* « 0 day late: penalty of 0% » now says a few hours late; a dispute says that nothing is paid during its month; unpaid aid no longer shows as « $0 » in the port's other cargoes | |

## 10. Trade, opportunities, warehouse

How it works today: [06-trade-tenders-finance.md](mechanics/06-trade-tenders-finance.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Buy a cargo here, sell it there, with prices that react to supply | |
| Start | A guaranteed sale price | Replaced by tenders and cargo loans before v0.001 |
| Start | City tenders: a fixed price up to a quantity and a date, first come first served | |
| Start | Cargo loans from traders or buyers | Under the bank's credit limit since v0.105 |
| Start | Opportunity cards that stay on screen | One column since v0.004 |
| v0.002 | After a purchase, Set sail opens on the chosen city and time waits for you | |
| v0.004 | Compact opportunity cards with your nearest able ship and the time it needs | |
| v0.009 | One quantity slider per good, with what cash, a loan and the bank can pay | |
| v0.009 | Tender and golden-deal alerts only reach a company that can serve them | |
| v0.011 | The opportunities column: tenders, bargain lots, dubious lots, ship auction, aid, prospecting leads. Five open at once at most | |
| v0.011 | Bargain lots under the market price, and dubious lots without papers in shady ports | |
| v0.011 | Serving a city in need brings its thanks and some virtue | |
| v0.014 | *Fix:* a cargo could bounce between two ports for ever without being sold | |
| v0.017 | Destination board when you buy: every port in reach, its result, its days | |
| v0.022 | A « No embargoed ports » filter | |
| v0.022 | *Fix:* buying and reselling on the spot paid, again and again | |
| v0.023 | Half as many tenders and lots, open twice as long | |
| v0.025 | Trade screens price a sale at today's price, with how much that good usually moves | |
| v0.026 | Trade report: a receipt with the margin and a verdict | |
| v0.027 | Emergency aid calls stay open 3 to 5 weeks, and the clock starts when your ship signs | |
| v0.027 | *Fix:* emergency aid was out of reach, already late when signed | |
| v0.028 | *Fix:* lots ignored a ship's bigger holds | |
| v0.030 | « Préparer ‹navire› » on a tender picks the best ship (Vieux briscards, level 2) | |
| v0.031 | Home-port warehouse: 40 000 t, then 120 000 t, with its fee, risks and insurance | |
| v0.036 | New opportunities slide in under a « FLASH » band | |
| v0.061 | « Plein + max comptant »: fill the tank first, then buy what the rest of the cash pays | |
| v0.061 | *Fix:* after a purchase, Set sail opened at the top and hid the city's card | |
| v0.101 | Opportunities have consequences: an unanswered call comes back once, then a mill, refinery or warehouse closes for 2 years, or pirates gather around the port nobody helped. The port's page keeps the one order or aid cargo that puts things right. No trust or virtue is lost | |
| v0.101 | Answer a call and the story goes on, with an offer kept for you for 14 days | |
| v0.101 | Opportunities out of reach are greyed, and the reason stays sharp | |
| v0.101 | « Max, voyage payé »: buy the most that still leaves the money for the trip | |
| v0.101 | The embargo question and the pirates come before you pay for the goods | |
| v0.104 | The opportunities fold while « Là où vous en étiez » is open | |
| v0.104 | *Fix:* a reef whose corals were on their way kept an opportunity place with no card; aid to a city and to a reef on the same day at the same port were mixed up; the embargo warning could be skipped for a later cargo | |
| v0.105 | A fee for short cargo loans: 4 % if repaid at once, one point less every 5 days, nothing after 20 days, none when a purchase is undone in the loading port | |
| v0.105 | The mark a trade leaves on a port's price is twice as deep and fades over 60 days instead of 12 | |
| v0.105 | The purchase window shows interest and fee for the trip, the result once the loan is paid, what recent trades did to both prices, and the credit used | |
| v0.105 | *Fix:* a click on a port's name in the purchase window did nothing | |
| v0.112 | *Fix:* cards offered a ship already sold or laid up; a tender heard in secret lost its public announcement after a reload; topping up a damaged cargo made it sound again | |
| v0.114 | Opportunity cards in icons and short values, warnings written; one you can't afford comes without sound or flash | |
| v0.116 | Before you buy, Max Mako sells a price call: a range half as wide, for 10 % of what is at stake ($10k at least) | |
| v0.116 | A Warehouse tab on the ship docked at your warehouse; Load keys in navy with the tonnes and the cost, one per empty ship on the warehouse page | |
| v0.116 | *Fix:* the same delivery to a city was announced two days running | |

## 11. Ships: broker, yards, technology

How it works today: [07-ships-crew-equipment.md](mechanics/07-ships-crew-equipment.md).

| Since | Change | What became of it |
|---|---|---|
| Start | 5 ship types, then 22 models from the coaster to the ULCC, new or used | |
| Start | Each model drawn with its own shape, your colours and its wear | Redrawn in pixel art in v0.004 |
| Start | A radar of seven qualities per ship | |
| Start | Buying scenes: papers handed over, christening, rivals seen through binoculars | |
| Start | Name your ships and your captains | |
| v0.002 | Readable broker: strengths and weaknesses as scales, comparison with another ship, a hiding scale | |
| v0.002 | Ships with cranes load fast in small ports; the old tanker's single hull is refused in 18 strict ports | |
| v0.011 | *Fix:* ship names repeated or ignored the owner's language | |
| v0.011 | Ship auction, about once a year | |
| v0.012 | Technology race: a ship keeps the generation of its order year, one step a year from 2028 | Calendar changed in v0.037 and v0.038 |
| v0.012 | Build options: economy engine, stronger engine, bigger holds, shallow draught, ice class. One year of free repairs | |
| v0.012 | Broker alerts, « borrow and buy », resale value on every price | |
| v0.012 | New ships look their year: pale bows, wing sails, hydrofoils | They keep their model's own hull colour since v0.104 |
| v0.022 | The broker shows what you can afford first | |
| v0.026 | Green cities get electric ships two years early | |
| v0.037 | Shipyard showrooms, one per yard; watch your ship being built | |
| v0.037 | Build options move into the order window | |
| v0.037 | Two inventions a year, all out by 2030 | Back to one a year in v0.038 |
| v0.038 | One invention a year from 2028 to 2033, electric ships from 2032, big ones from 2035 | |
| v0.038 | The car carrier takes trucks, machines and wind turbine blades, from 21 ports instead of 12 | |
| v0.041 | Each yard has a name and a specialty, given free | |
| v0.041 | « Commande annulée »: a half-built ship 10 % off, about every four months | |
| v0.042 | Augustin the ship broker, and a logo for every yard | |
| v0.042 | The yard's brand moves to the corner of the order window | |
| v0.043 | Augustin twice as big, a tasting note on every ship for sale | |
| v0.044 | A yard's plaque opens the broker on that yard | |
| v0.048 | Augustin warns about the single-hull tanker | |
| v0.050 | Click a ship type to see what it can carry | |
| v0.060 | The broker alert becomes a real menu, by category | |
| v0.100 | Augustin redrawn, and he speaks his line aloud | A new face since v0.104 |
| v0.100 | *Fix:* a ship on a dark job could be sold or laid up | |
| v0.100 | *Fix:* the shallow-draught option did not count for canals | |
| v0.103 | The build options of a new ship are cards with a moving picture | |
| v0.104 | Yard colours: a new ship can wear one of its yard's three sets, free, looks only | |
| v0.104 | Every model has several looks: older until 2013, newer from 2019; four for the coaster, the multi-purpose ship and the old cargo ship | |
| v0.104 | The refrigerated ship's cranes work | |
| v0.104 | *Fix:* the ship the board is selling could take a black job | |
| v0.109 | A cargo sailing ship, kept by the winner of the Trident's race and never for sale: 5,000 t, no fuel, 6 to 10 knots by the usual winds along her road | |
| v0.110 | Buying a ship: the buttons and the reason when one is greyed stay at the foot of the window, only the information scrolls | |
| v0.110 | *Fix:* the refit estimate on a ship for sale left out her defects | |
| v0.112 | Old tanker 35 → 20 M$, LPG carrier 58 → 45 M$; the ULCC's card says why it costs less than a VLCC | |
| v0.114 | Second-hand ships: one line for what you can spend, repairs counted once in « repaired ≈ », details on hover | |

## 12. Condition, repairs, equipment

How it works today: [07-ships-crew-equipment.md](mechanics/07-ships-crew-equipment.md) and
[09-sea-risks.md](mechanics/09-sea-risks.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Ships wear out, repair at yards, and can be laid up | |
| Start | Nine pieces of equipment: razor wire, guards, citadel, modern navigation, fire system, reinforced hull, hiding places, economiser, transponder | Reworked in v0.043 |
| Start | Ice-class hull | |
| v0.002 | The « discreet » transponder can be switched on and off | Always on since v0.043 |
| v0.009 | Refit queue: add equipment one after the other, cancel what has not started | |
| v0.012 | The hull bar marks each threshold; the fuel gauge is a graduated tank | A logbook of defects joins the bar in v0.050 |
| v0.013 | A yard survey every five years, and a major refit at the end of a ship's design life | |
| v0.013 | A false survey certificate in embargoed countries | |
| v0.013 | Starter ships come freshly surveyed; rivals and ships under orders handle surveys themselves | |
| v0.015 | One reminder 60 days before a survey, instead of two | |
| v0.021 | *Fix:* a detained ship could not be repaired further | |
| v0.022 | Ice class no longer costs extra fuel | |
| v0.025 | The survey is named « Inspection au chantier » | |
| v0.029 | The transponder can be switched at sea, but leaves a gap that inspectors may notice | Gone in v0.043 |
| v0.043 | Chantier tab: yard, repairs, survey, options and equipment in one place | |
| v0.043 | « Protection anti-pirates » merges citadel and razor wire; « Atelier de bord » tames breakdowns. Navigation, fire system and permanent guards are gone and refunded | |
| v0.043 | Armed guards hired for one voyage | |
| v0.043 | Future equipment: onboard AI (2029), wind rotors (2032), nanomachines (2033) | |
| v0.050 | Defects logbook: 28 possible defects in three parts, each with its effect at sea and the yard that can fix it | |
| v0.050 | Small, medium and large yards repair different things | |
| v0.050 | Inspectors hold a ship only for a defect marked 🏛, no longer for a worn number | |
| v0.050 | A slimmer fuel pump under the logbook; used ships show their logbook before you buy | |
| v0.050 | Workshop, nanomachines, ice class and crews look after their part | |
| v0.100 | 2030 ships refuel by themselves under a price limit you set | |
| v0.100 | *Fix:* the fuel gauge promised more days at sea than the ship had | |
| v0.101 | Repairs are advised only where the yard can do them; elsewhere the nearest yard is named | |
| v0.103 | A moving scene on each piece of equipment to install | |

## 13. Crew and captains

How it works today: [07-ships-crew-equipment.md](mechanics/07-ships-crew-equipment.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Three crew levels: dearer crews have fewer incidents and see risks better | A fourth since v0.009; training that takes days since v0.114 |
| Start | Crews learn at sea and choose among six specialties | Seven since v0.009 |
| v0.009 | The crew's level sets how precise your information is | |
| v0.009 | « Vieux briscards »: a specialty that finds the best deals, and a fourth crew level | |
| v0.009 | A sixth experience point at 810 days | |
| v0.012 | A new crew point is a message, no longer a scene that stops the game | A scene again in v0.017, which you can turn off |
| v0.015 | Portraits for the skills, the captain and the levels | |
| v0.017 | A medal scene when a crew earns a point | |
| v0.018 | That scene shows your own ship's deck | |
| v0.022 | *Fix:* the Crew tab printed « null » for a young crew | |
| v0.026 | Mechanics say whether to refuel here, maintenance crews whether to repair here | |
| v0.028 | Beaux parleurs, Logisticiens and Combattants made stronger | |
| v0.029 | The fighters' insurance bonus is paid only on an insured ship | |
| v0.044 | Crew brawls between rival ships in the same port | |
| v0.050 | Maintenance and mechanics slow the wear of their own part | |
| v0.060 | Combattants level 2: lookouts give +2 at the approach | |
| v0.060 | *Fix:* that level added nothing once the anti-pirate protection was fitted | |
| v0.100 | Your company's first deal in a port gives the crew 5 days of experience | |
| v0.107 | A gold strip on every tab of the ship's sheet reminds you of crew points to place | A small chip since v0.114 |
| v0.111 | A captain at the helm compares the stages of the moral compass, asks at once when a new risk is all that stops a good cargo (« Accept this risk »), and says what he left on the quay when nothing pays | |
| v0.111 | *Fix:* that captain refused many good cargoes as soon as the moral compass had moved a hundredth of a point since your order | |
| v0.111 | « The empty granary »: once full, every grain trip gives 30 days of experience to its crew | |
| v0.112 | A sound for each crew skill when a point is placed | |
| v0.114 | The levels become Basic, Advanced and Elite training. Going up takes 5 days, then 10 more, in port or at sea, at the same price; computer players too | |
| v0.114 | The Crew tab puts the captain first, then one line per specialty with what level 3 brings; crew points to place are a small gold chip | |
| v0.115 | A crew that has learned something outlives its ship (sold, taken by the bank, sold by the shareholders, sunk, blown up): it boards by itself a ship of the same kind with a new crew, otherwise the next one you get. Another kind of ship: half the experience, one level of training less. « Fire them », « Keep them on the bench » | |
| v0.116 | A captain with nothing to load sails empty to the port with the most work for his ship, and keeps looking after a call. « Look for work » starts at 15 days and goes up to 30; a sixth trade limit, « no limit ». *Fix:* he waited and called while there was work for him | |
| v0.116 | The captain's window shows every answer, what he would take today, and the better job a limit makes him leave | |
| v0.116 | Petruța gives the Advanced training, Viktor the Elite one | |

## 14. Voyages, ice, storms, sea risks

How it works today: [08-voyages-routing-ice.md](mechanics/08-voyages-routing-ice.md) and
[09-sea-risks.md](mechanics/09-sea-risks.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Real sea routes, Suez and Panama with their tolls and closures | |
| Start | Hover a destination to draw its route; a list says what each port brings your ship | |
| Start | Storms, breakdowns, groundings, sinkings; every risk shown before you leave | |
| Start | Port inspections and detentions, with a choice to repair or sell | |
| Start | Oil spills, clean-up costs and 14 sensitive coasts | Fragile coasts since v0.019 |
| Start | Pirates: approach, boarding, fight. Ransom if you lose | |
| Start | Coast guard patrols that search ships with a parcel | |
| Start | Seasonal ports, ice, icebreakers and the Northern Sea Route | |
| Start | A scene for each incident at sea | |
| v0.005 | Pirate zones follow real outlines, and the risk follows the same shape | |
| v0.006 | Real outlines for 18 sensitive coasts | Replaced by twelve fragile coasts in v0.019 |
| v0.006 | *Fix:* a pirate zone could draw a red band across the map | |
| v0.009 | Typhoons weaken over cold water; a released hijacked ship makes the news | |
| v0.010 | Standing orders: « Ligne régulière » between two ports, and a captain who chooses within your limits | |
| v0.016 | A scene when a patrol searches your ship and finds nothing | |
| v0.016 | *Fix:* storm labels could show a fraction | |
| v0.019 | Fragile coasts: twelve ports where a spill costs virtue −30, three times the clean-up, and closes the port to tankers without a reinforced hull | Since v0.026 it closes only to the polluter's own tankers |
| v0.021 | Standing orders renamed: Joueur à la barre, Ligne régulière, Capitaine à la barre | |
| v0.022 | Set sail shows what each trip costs | |
| v0.024 | *Fix:* a city with many tags was squashed in Set sail | |
| v0.026 | *Fix:* rows overlapped again in Set sail | |
| v0.028 | The « Cap sur… » card opens right under the city you pick | |
| v0.037 | « Ravitaillement automatique » is its new name | |
| v0.044 | Go around or cross a hurricane, with the cost of both. The choice can be kept per ship | |
| v0.044 | Hurricanes close ports for 1 to 7 days; contract deadlines move with them | |
| v0.044 | A new hurricane zone in the western Caribbean | |
| v0.048 | *Fix:* pirates' price and captivity shown exactly | |
| v0.050 | Two incidents that come only from defects: a list, a total blackout | |
| v0.061 | The captain sails empty to the best contract within 3, 7 or 15 days, and can prefer one good | |
| v0.061 | Double click a city on the map to open Set sail on it | |
| v0.061 | *Fix:* a captain whose limits left nothing to carry called every five days for ever | |
| v0.101 | A ship short of fuel money gets « Ralentir à N nœuds » | |
| v0.101 | A port left without aid draws pirates within 100 nm for up to a year, then in its whole region | |
| v0.103 | Ships deeper than 12 m go around the coral reefs by themselves, except in the Red Sea. The departure box says the extra miles | |
| v0.103 | An oil spill on a reef: clean-up × 3, 30 virtue, and a grey reef for two years. Said before you sign and before you leave | |
| v0.104 | A sail unfurls when Set sail opens on a city chosen elsewhere | |
| v0.104 | *Fix:* with the cash below zero, a ship that already had its fuel could not leave | |
| v0.107 | *Fix:* the Sunda and Kanmon Straits were closed by accident; 224 of the 4,290 trips get shorter, none longer. Ships already at sea keep their road | |
| v0.109 | Detours: a ship can pass through a point at sea for a Trident game. The extra days, fuel and cost are said before the yes; missing fuel is delivered at sea, in the same price | |
| v0.110 | *Fix:* the fuel gauge was red for a ship that fills up at departure | |
| v0.112 | A calmer speed strip: about five virtue hearts at a time, greener water where slow steaming earns virtue | |
| v0.112 | *Fix:* letting go of the speed strip sent the long list of ports back to its top; the speed set at the quay was lost by the save | |
| v0.116 | Before you set sail, from a 10 % chance of being stopped, Viktor Grom says if you will be, and by whom: right 95 % of the time, for one crew point, 10 % of the worst danger's cost and 1 point off the compass | |
| v0.116 | Wrecks on the map can be clicked, and a ship sent to dive on one for two days (section 15) | |
| v0.116 | *Fix:* a ship whose ransom was left unanswered sailed on after a year, and paying then took the money for nothing | |
| v0.117 | The Voyage page shows the ship on her route and the same speed strip as in port, with the virtue to come | |

## 15. Embargo, parcels, dark jobs, the Mafia

How it works today: [11-grey-black-trade.md](mechanics/11-grey-black-trade.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Embargoed countries: better prices, a one-year mark on the ship, fines where sanctions apply | |
| Start | Discreet parcels, customs, bribes | New bribe rules since v0.101 |
| Start | Dark jobs: weapons, drugs, passengers, with what they lead to in the news | |
| Start | The international blacklist from 80 of infamy | |
| Start | A gang refused can take the ship or the crew, then keeps a grudge | |
| v0.008 | An « EMBARGO » stamp on marked ships | |
| v0.009 | *Fix:* the dark-job window threatened you in your own shadow port, where refusing is free | |
| v0.011 | Every shady port has its own named gang; Marseille joins them | |
| v0.014 | The Mafia's windows turn dark: plum, cream and gold | |
| v0.014 | The news no longer says your parcel may be behind a story | |
| v0.019 | Rewritten papers: a new name and flag for a stamped ship, with a chance of being traced | New prices and rules in v0.050 |
| v0.021 | A scene when a gang offers a real deal | |
| v0.026 | Parcels pay on a scrap of paper you burn, dark jobs in an envelope | |
| v0.029 | More offers at a shadow home port | One board per gang since v0.033 |
| v0.029 | *Fix:* a late job at your own shadow home left a grudge | |
| v0.029 | *Fix:* switching the transponder for the last hour halved the risk | |
| v0.033 | Eight gangs, each with a board of jobs once it trusts you; sanctioned cargo for tankers, gas and bulk carriers | |
| v0.033 | The big job of the year, for a blacklisted company | |
| v0.035 | A parcel's offer says when a catch would cost a big part of the company | |
| v0.035 | Gangs share their boards between the companies they trust | |
| v0.036 | Dark jobs are offered at the quay to an empty ship | |
| v0.036 | A parcel and a dark job can share a ship | |
| v0.036 | The VIP passenger, and the vendetta if customs find him | |
| v0.037 | The vendetta shows on the map as a lit stick of dynamite | |
| v0.036 | *Fix:* « next dark job » dated year −112053, and a sanctioned cargo priced for the wrong ship | |
| v0.037 | The Mafia's stars, ✮1 to ✮4 per city, with favours, contacts and perks | A catch at ✮3 costs the missions, not the star, since v0.104 |
| v0.037 | Three new jobs: counterfeits, cigarettes, toxic waste. Customs odds differ per kind | |
| v0.037 | Blacklisted companies can drop drugs at sea and use back-door ports | |
| v0.037 | *Fix:* most of the board was out of reach once blacklisted | |
| v0.048 | *Fix:* an ice-class ship was turned away by the gang of an ice port | |
| v0.050 | Papers cost 3 % of the ship's value times the gang's rate; Mafia friends pay less; if traced, the ship is held 30 days then comes back clean | |
| v0.051 | Family moves for ✮4 in the four countries: « Loi du silence », « Conseil acheté », « Douane à la solde » | Two of them changed in v0.116 |
| v0.100 | Gang partnership: keep selling at a profit in a gang city under embargo and it wants its share, with a warning first | |
| v0.100 | *Fix:* a customs window left unanswered held the ship 60 days | |
| v0.101 | The customs bribe: three envelopes (20, 35 or 65 % of the fine), a chance between 5 and 90 % with its reasons. Accepted, that port searches you half as often for a year and the next price rises by 25 %; refused, nobody there takes your money for a year | |
| v0.103 | The gang of Puerto La Cruz is « la Cofradía del Jaguar » (it was « del Faro Rojo ») | |
| v0.104 | A catch by customs at ✮3 clears the missions toward ✮4 but leaves the star | |
| v0.105 | The Mafia hushes up the first parcel or dark cargo found on you, once per game, from ✮1: only the goods are lost. One job for a gang within 90 days, or the bill comes. Never for embargo fines or VIP passengers | |
| v0.105 | Discreet offers have a tab of their own, with eight kinds of parcels at their real size and a hatch to hide them on board | |
| v0.105 | The embargo window says « amende minimum », with the details when you point at it | |
| v0.107 | The first parcel caught each year is light: a fine of its pay and 5 virtue. The next ones until 1 January cost 3 times the pay and 15 virtue | |
| v0.108 | A gang star taken by a rival comes back after any two missions for that gang, instead of the whole ladder of five | |
| v0.108 | A port freed from its gang: no parcels, stolen goods or rewritten papers there for a year, for anyone | |
| v0.108 | *Fix:* « services 1/2 » stayed in French on the gang's card in the English game | |
| v0.110 | Supplying the pirates, from ✮4 with a gang, once every 90 days: 2 % of your value (4 to 16 M$) and 20 % of the ransoms paid in that sea; the navy finds the ship 7 to 25 % of the time, more if a rival pays | |
| v0.116 | A ship's embargo mark erased for good, once a year, with a dead ship's number of the same kind: one of your ships broken up, or a dive on a wreck; welded on in Karachi or Chittagong for the price of rewritten papers | |

## 16. Ports, home ports, goods, world events

How it works today: [02-ports-and-flags.md](mechanics/02-ports-and-flags.md), [03-home-ports.md](mechanics/03-home-ports.md),
[04-economy-market.md](mechanics/04-economy-market.md) and [10-world-events.md](mechanics/10-world-events.md).

| Since | Change | What became of it |
|---|---|---|
| Start | 26 ports, then 50, 51 with Constanța, and 66 | |
| Start | Your home port is your flag: taxes, wages, sanctions | |
| Start | First home-port perks: shadow port, financial centre, winter port (ice class given on every ship), family first | Ten kinds since v0.022 |
| Start | World events: canals, strikes, recessions, oil shocks, booms, disasters | |
| Start | Refinery crisis: two to four weeks with no oil contracts | |
| Start | Emergency aid after a disaster | Unpaid since v0.115 |
| v0.009 | The world keeps a memory: an event can't come back within 180 days, disasters fit the place | |
| v0.011 | Every world event says « for you: … » | |
| v0.011 | *Fix:* disaster news at empty terminals, and a Suez closure that ended without a word | |
| v0.012 | Eight goods of the future | One every nine months since v0.038 |
| v0.019 | Another company's tanker can close a fragile port, about every four years | Leaves the port open since v0.026 |
| v0.022 | A perk for every home port: Grade-A goods, La Mafia, Seafaring nation, Tender insider, National yard, Green city | |
| v0.022 | Winter ports: +30 % on home contracts, +50 % in the Arctic. Hamburg and Gdańsk leave the list | |
| v0.022 | An easier home-port picker with five starter ports | |
| v0.029 | Port search panel, with matching ports lit on the map | |
| v0.035 | A pirate wave as a world event | |
| v0.038 | Ports that grow: about ten projects in a long game, announced long ahead | |
| v0.038 | Trucks and machines, a new good for the car carrier | |
| v0.044 | *Fix:* a future good's name was cut off; it is now « Data center modulaire » | |
| v0.038 | A film for each future good on the day it arrives | |
| v0.051 | Mombasa becomes a green city, Djibouti a Mafia home port | |
| v0.100 | Your home port can no longer be moved, except by a forced expulsion | |
| v0.101 | A shortage nobody answers can reach the whole world. At most 3 closures and 2 pirate ports at once, never a home port | |
| v0.103 | About every three years a heat wave or a foreign tanker hurts a reef. An opportunity to replant it for 35 days, then a click on its flag | |
| v0.108 | **The Seven Seas Trident:** every 1 June an advisor sets one game for every company, until 31 August; the winner takes the host's trident and prize on 15 September. Six games: ninety days around the world, ten flags, the empty granary, the sealed promise, the missing crate, the makeover | The granary's rule and Grace's prize changed in v0.115 |
| v0.108 | The hosts' prizes: a new ship, a port in your name with its fees and home bonus, 20 points of moral compass, a tenth of what all companies are worth, a favour from Viktor, a cargo ship that never wears | |
| v0.108 | An empty granary on 31 August brings pirates around its three ports for a year | |
| v0.109 | Thirteen more games for the Trident: the great race, the perfect streak, two cities one harbour, the great work, the call, the whale road, the same cargo for everyone, strange partners, the briefcase, who has the painting, the same bottle for everyone, the old lady still dances, the bottle at sea. None comes back before all have been played | |
| v0.109 | A small port can grow for good: the town elected in « Two cities, one harbour », or the building site of « The great work » once its nine pieces are there | |
| v0.112 | A drought also raises coffee and cocoa (10 to 20 %), fruit and meat (5 to 15 %), and one of its two city calls asks for them | |
| v0.112 | *Fix:* « Who has the painting? » stopped the game when the hidden ship's company went bankrupt | |
| v0.114 | The Trident's cards name the ports to deliver to, as buttons that open the port. *Fix:* a port clicked in the granary's window only flashed on the map hidden behind it | |
| v0.115 | « The empty granary » counts the tonnes of grain you bought and sell in the three ports, at a fixed price that covers the grain and the trip; the most tonnes wins. A trident beside the three cities in Set sail. *Fix:* only grain loaded in Grace's window counted, in trips of the three best ships, and no screen said so | |
| v0.116 | Unstable prices: five trade wars and an uncertain winter, on goods no event touched before. The price moves three times more each day, up or down; a window warns before you buy; regular lines ask, captains never buy | |
| v0.116 | A ship on her way can stop for four of the Trident's games with her cargo aboard, then sail on; only the usual late fee applies | |
| v0.116 | « Ten flags »: every delivery plants a flag, a ticked box saves it for later when unticked. « Two cities, one harbour »: every delivery is a vote. *Fix:* a delivery whose box was not ticked counted for nothing | |
| v0.117 | The Trident's summer window is a race for its nineteen games: one ship per company, in the order of the ranking, the days left in the water, « too late » in red. Same rules | |

## 17. Computer players

How it works today: [16-ai.md](mechanics/16-ai.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Computer companies that trade, buy ships, repair and can go bankrupt | |
| Start | Temperaments: builder, virtuous, conqueror, shadow | Still used by the older rivals |
| Start | They respect the embargo, avoid oil when they want a good name, and can offer to buy you | |
| v0.011 | *Fix:* computer companies kept a placeholder name | |
| v0.014 | Six play styles: old firm, gambler, pioneer, scrap dealer, giants, shark. They renew their fleets | Still used by the older rivals |
| v0.014 | *Fix:* rival fleets aged to 30 years and never bought new ships | |
| v0.016 | They make mistakes by difficulty: 40 % of the time on Easy, 20 % on Normal, never on Hard | Since v0.105, 20 % on Hard, with new rivals, and never on Very hard |
| v0.016 | They replace a ship before paying for its survey | |
| v0.016 | The pioneer wears ✨ instead of ⚡, which means an electric ship | |
| v0.035 | The old firm borrows more, the pioneer renews later, the virtuous one goes after deeds, the shadow one weighs what a catch would cost | |
| v0.043 | They fit equipment by route and age | |
| v0.046 | Conquerors sail toward the regions they want, and everyone defends its home region | Gone in v0.055 with the seas |
| v0.051 | Four named leaders with a portrait, a motto and three plans: Zafir (Dubaï), Akinyi Odhiambo (Mombasa), Doña Lucía (Puerto La Cruz), Hector (Le Havre) | Akinyi is Amani Kamau since v0.053 |
| v0.051 | Leaders grow first, change plan when far behind, act against whoever nears a victory, and speak | |
| v0.052 | They enter the Salon naval, repair their ships for it, and shadow ones may block the lock | |
| v0.053 | They run their company like shipowners: real profit per day, a ship while the next one pays, each with its own taste for risk | |
| v0.054 | They answer the shareholders' meeting, borrow only when it pays, and start countering before a countdown | |
| v0.055 | Five fixes: they keep their savings, respect leaders buy clean old hulls, dark work only within their cash | |
| v0.056 | Four fixes: they keep the price of a pending offer in cash, push a target into debt, buy ships again, answer aid calls | |
| v0.057 | They follow the new honours, learn what each ship really earns, and take shady work again | |
| v0.058 | No ship swapped before 24 months; at most one War room move a quarter | |
| v0.059 | The legend leader grows before chasing records, the shadow leader lies low near its win | |
| v0.059 | *Fix:* the shadow player took VIP passengers far too often | |
| v0.100 | Leaders stay in character: they keep a plan longer, never sell a ship for the shareholders before 24 months, never buy past that limit | |
| v0.101 | They use a War room move when it stops something, no longer at a fixed percentage, and never pay for one a defence would block | |
| v0.105 | Hard gets new rivals, written from scratch, that miss one time in five; a fourth level, « Très difficile », has the same without a miss. Easy and Normal keep the rivals they had | |
| v0.107 | On Hard and Very hard: « Seul maître à bord » saves for a buyout and waits for its best offer, « La plus respectée » carries parcels while small, all race a Legend for its records and keep money for the repairs of their first ship | |
| v0.107 | *Fix:* the respect rival put none of its profit into its victory; a rival that lost its only ship could stay without one for years | |
| v0.108 | They play the Trident's six games; leaders go harder for the prizes that help their own victory. They free ports and reopen records when it serves them | |
| v0.109 | They play the thirteen new games too, with the same rules and the same clues as a player | |
| v0.110 | They supply pirates, answer the navy, buy the company in trouble and prepare their stunts, with the same rules | |
| v0.111 | The leaders speak on seven more occasions (ranking, golden deals, special jobs and used ships you had looked at, signed War room moves, the Trident, their purchases), three sentences each, once per game; they remember what happened between you, shown as « Between you » on the ranking page | |
| v0.111 | They fill the empty granary together, use the lent coaster's own cash box (Hard and Very hard), and enter the makeover with one ship over the shareholders' limit | |
| v0.114 | They train their crews over the same days as you, and pay the same 3 points for a heavy debt | |
| v0.115 | Their crews outlive their ships too. *Fix:* aid to a country under embargo counted as embargo trade for them | |
| v0.115 | The leader who wins the Trident brags on the evening's card, eighty lines; 87 older lines lose their pet words, and speak to the woman captain as a woman | |
| v0.116 | They count unstable prices in their risk margin, stop on the way for the Trident when it is worth the days, and those on the shadow side dive on wrecks and erase embargo marks. They never ring Max or Viktor | |
| v0.117 | Leaders answer a War room move you signed, by the next day, three answers each | |
| v0.117 | They weigh the two navy operations of Respect, pay for one when the free calls would come too late, and call the investors when nothing can be bought without them | |

## 18. Advisors, first game, letters

How it works today: [15-victories-honours.md](mechanics/15-victories-honours.md) and
[18-first-game.md](mechanics/18-first-game.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Guided tour in bubbles, on the real buttons | One presenter since v0.040, a guided first game since v0.100 |
| Start | Important notifications: everything that can hurt you in one place, read or unread | |
| v0.004 | One line per notification, sorted by urgency, the full sentence on hover | |
| v0.009 | A tour step for the opportunities | |
| v0.015 | *Fix:* a notification came back as unread when only the unit of its amount changed | |
| v0.030 | Five advisors, one per victory: Max, Prince Zafir, Grace, Leo and Viktor. One tip a month at most | |
| v0.030 | *Fix:* advisor cards, the receipt's seal and the jukebox notes had lost their colours | |
| v0.031 | « La route »: each advisor teaches the victory stage by stage | |
| v0.031 | *Fix:* advisors asked for a victory's last goals in the first month | |
| v0.031 | *Fix:* the advisor's ▼ covered the last word | |
| v0.033 | Advisors know the large-fleet costs, the shadow road and the big job | |
| v0.036 | They name your least profitable ship; Grace teaches the council, Max what honours are worth | |
| v0.036 | *Fix:* the advisor's box covered the order card | |
| v0.037 | *Fix:* Viktor repeated himself at every job. One line per city now | |
| v0.040 | Max presents the guided tour; its first bubbles had no presenter before | Petruța since v0.060 |
| v0.040 | *Fix:* a slip in the tour's reputation step | |
| v0.041 | The advisor pops in on the left, away from your ships | |
| v0.043 | *Fix:* advisors scolded tankers and reefers for sailing back empty | |
| v0.046 | Petruța « DG », harbour master of Constanța, replaces Prince Zafir | |
| v0.046 | *Fix:* advisors' mouths kept moving during silences | |
| v0.060 | Max and Petruța swap roles: Max guides the buyouts, Petruța guides « Le plus riche » and the tour | |
| v0.060 | *Fix:* Petruța's button called her « conseiller » | |
| v0.100 | Guided first game: the screen opens step by step, one card from Petruța at a time | An easier first hour since v0.101 |
| v0.100 | 49 short steps in the order that pays, with a « Show me » button and fewer messages | New order and shorter lines in v0.104 |
| v0.100 | Letters every month, quarter and year, and « Là où vous en étiez » when you load a game | |
| v0.100 | *Fix:* a tip blamed late rivals when a bonus simply wore off | |
| v0.100 | *Fix:* the Crew tab was hidden in a guided game when the first ship had a skill to choose | |
| v0.101 | An easier first hour: you pick your goal after the first month, the first contracts are paid without trouble, the guide never points at a losing contract, the second ship opens one thing at a time | |
| v0.101 | Your advisor says when a rival is worth stopping, when it is too early, and what you can pay with | |
| v0.104 | Advisors say the next right move first, in about 15 words; new roads for Max, Leo and Grace; « pay cash » while freight falls, « buy nothing » below zero | |
| v0.104 | Petruța talks on her first-game cards, the monthly letter too | |
| v0.104 | Your advisor speaks the day the cash goes below zero, and the day you leave their road | |
| v0.105 | Petruța tells you about the look panel the first time one of your ships is at sea | |
| v0.108 | The five advisors and Augustin host the Seven Seas Trident; Grace, Leo and Max suggest the new War room tools once a year at most | |
| v0.110 | The advisor's page is a sea chart: a buoy per step, « Vos chances du jour » with up to three things to do now, a bubble that says what to do | |
| v0.110 | New steps: the war chest (Max), help the navy, clean hands, repel the pirates (Grace), the stunts, tenders, two deeds for one record (Leo), the family's moves (Viktor) | |
| v0.111 | A library of 41 subjects per advisor (facts, opinion, their own way), its own tab, and key words that open a subject | |
| v0.111 | 18 values watched: one warning per fall with « Why? » and « Show me », then the way back; eleven moments cheered; never the same advice twice in a game | |
| v0.111 | Max gives the real date of the first possible takeover and no longer asks for money without an attempt | |
| v0.111 | *Fix:* with Max, Grace, Leo or Viktor, the game could freeze on the first day of a quarter for a player far behind (since v0.104) | |
| v0.114 | 51 new congratulations that name what they are about; Grace's lines follow the granary, in summer and after | |
| v0.114 | The advisor's page shows the whole portrait. *Fix:* the Anime and Sailor tattoo ones were in big pixels there | |
| v0.114 | *Fix:* « The whole screen is open », at the end of the first game, came before three medals and the compass; Petruța's gold frame could point at a poor cargo; Max cheered a rival gone without you; a granary filled in part was said to have stayed empty | |
| v0.115 | 74 of 922 sentences written again: they name the thing and give the sum or the gap of the day; a line per lagging part of the victory; no ship to sell is named, and any ship replaced by a bigger one finishes « Trade up to a bigger one ». *Fix:* « deliver on time » said to a company that already does | |
| v0.115 | Each January from the second year, the advisor asks if you still need your training wheels: a simple tip a month, or none; a switch at the foot of the page | |
| v0.116 | Each advisor appears for their specialty, whichever you picked: Viktor before a risky trip, Grace for an aid one of your ships can reach, Leo at the ship show, Petruța and Viktor for crew training | |
| v0.116 | About forty French sentences fit both captains | |
| v0.117 | A line that waited 15 days is dropped; warnings and Grace's aid are read again at their turn; an advisor you replaced falls silent. *Fix:* lines came one to eight weeks late | |
| v0.117 | Leo speaks of the film they will make about you, 41 lines; new lines for Viktor, Petruța, Max Mako and Grace; Viktor on your rising virtue; six greetings for Augustin | |

## 19. Screens, menus, time

How it works today: [01-architecture.md](mechanics/01-architecture.md) and [conventions.md](conventions.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Several companies on one computer: the screen passes to the player whose ship waits | |
| Start | Panels and buttons on the right, messages and ranking on the left | |
| Start | Anchor cursor, nautical-chart look | |
| Start | Office levels are kept once reached, with a scene for each new office | |
| Start | End credits like at the cinema | Each release adds its sources: sounds, fonts, maps |
| Start | The jukebox in the office | |
| v0.001 | Default speed, time that starts again once every ship has its orders, faster tooltips | |
| v0.001 | Office from nine tabs to four | |
| v0.002 | Volume sliders | |
| v0.003 | Double-click a speed to make it the default | |
| v0.004 | The logo and its font, Stardos Stencil; ranking in columns | |
| v0.005 | Panels slide like a drawer, tabs wipe, windows stamp | |
| v0.006 | The whole game scales with the screen, in four sizes; a wider side panel you can drag | |
| v0.007 | Boss key A: hides the game behind a plain map | |
| v0.007 | Click any city name to see it blink on the map | |
| v0.008 | An animations switch in the menu, instead of the Windows setting | |
| v0.008 | On a pause, the waiting ship's sheet opens by itself | |
| v0.009 | 16:9 at 2560 × 1440 is the reference; small screens shrink to 75 % | |
| v0.009 | *Fix:* screen texts that said the wrong thing, and French grammar around names | |
| v0.010 | Tab opens the next ship waiting for orders | |
| v0.010 | Fewer stops: none for ships under orders, no message for each arrival | |
| v0.012 | A lighter ship sheet | |
| v0.013 | *Fix:* a small scene restarted time while a ship was waiting | |
| v0.014 | What you own stands out: green frame and tick | |
| v0.016 | The ☰ menu gets tabs | |
| v0.016 | A scrolling news line in the top bar | Chips since v0.027 |
| v0.017 | News under three days old is marked with a teal diamond | |
| v0.016 | A port plaque that shows its size and its yard | |
| v0.018 | A « Scènes » tab to turn each family of scenes off | |
| v0.018 | *Fix:* ultra-wide screens pushed the contracts off the screen | |
| v0.022 | Simpler screens: reasons, chips and folded details | |
| v0.023 | Saira, a font that looks the same on every computer | |
| v0.023 | Tablets: a long press stands in for the hover | |
| v0.023 | The save window shows each game's date and companies | |
| v0.023 | The « Docked in… » badge returns to the cargo row, orders get their own row | |
| v0.023 | *Fix:* ship names flickered every second | |
| v0.024 | Calmer end credits, open from the title screen once you have finished a game | |
| v0.027 | « En ce moment »: a chip for each thing in effect. The newspaper « Le Perroquet bourré » | |
| v0.027 | A closed canal on a ship's route shows in the notifications | |
| v0.030 | Scenes no longer restart time by themselves | |
| v0.030 | A music button; clearer buttons, one close sign | |
| v0.033 | *Fix:* the selected ship's name in the top bar was too small | |
| v0.037 | The number on 🚢 Flotte counts the ships waiting for orders | |
| v0.040 | *Fix:* a date for next year lost its year | |
| v0.044 | Rival names in their colour inside sentences | |
| v0.048 | Seven company colours instead of ten | |
| v0.050 | Next ship and previous ship buttons; fitted gear shown in the ship's header | |
| v0.057 | ❮ and ❯ around the ship's name | |
| v0.058 | *Fix:* the « La plus respectée » chip was hard to see on the new-game screen | |
| v0.059 | « La une de la partie »: a front page about your game after the end | |
| v0.060 | *Fix:* the Escale and Chantier tabs froze for half a second | |
| v0.100 | About 48 pages become 34. The office has four tabs: Money, Shareholders, Reputation, War room | |
| v0.100 | Dark mode | |
| v0.100 | Games last ten years by default | |
| v0.100 | *Fix:* closing and reopening a panel quickly could leave the game page | |
| v0.101 | You are the old captain: eight moods to pick for a new game, seen in the ranking and the War room | Four moods and a new face since v0.104 |
| v0.101 | *Fix:* side panels lost their width in dark mode, and black outlines of icons turned pale | |
| v0.101 | *Fix:* small texts: worn engines named in the alerts, trust points a late contract costs, the Panama drought | |
| v0.103 | The side bar is a steel control panel: seven lit push buttons, the music switch, the four medals. The newspaper opens from the top bar only | |
| v0.103 | « Le Perroquet bourré » becomes a classical daily, in colour: one headline, three columns of short lines | |
| v0.103 | *Fix:* the newspaper led with events that were over | |
| v0.104 | The top bar is a white ribbon about time: black flip tiles, and a pen that draws the cash while what is coming rides toward it | The pen is off at the start since v0.105 |
| v0.104 | One look for all screens: the sunset behind the menus, raised buttons, one kind of section title, a full-width ship picture, a dark side panel in dark mode | |
| v0.104 | Portraits in fine or chunky pixels, a choice of the menu | Four styles, in the look panel, since v0.105 |
| v0.105 | « L'apparence du jeu »: every choice of look on one side panel, as pictures, with five ready-made looks. The menu keeps size and animations | |
| v0.105 | Captain, colour and emblem can be changed during a game | |
| v0.105 | The news in the top bar always keep their room; the pen is off at the start, and its paper rolls up when the news need the space | |
| v0.107 | ☰ → Scènes: small films play on the side, or in the center with time stopped | |
| v0.108 | The newspaper's articles in a sharper font, Tinos; a special edition for the winner of the Trident | |
| v0.110 | The top ribbon turns on pale paper drums; news that pays on green, news that costs on red; the time buttons are cream keys | Money, date and the compass on flipping tiles since v0.112 |
| v0.110 | One look for each thing: contracts for what costs money, a red ✕ to close, navy for what you chose, green and red flags for good and bad points | A bell instead of the contract since v0.112 |
| v0.110 | New game: every portrait whole, eight captains again, computer rivals picked on their portrait | |
| v0.110 | Selling a cargo shows the money received, loan repaid, with the profit beside it | |
| v0.110 | The help page brought up to date, with the shareholders' pact, the ship show and the Trident | |
| v0.110 | *Fix:* a panel sliding away showed blank pictures; Buy and Order could sit below the screen | |
| v0.112 | The keys that spend money are navy, with a brass ship's bell and the sum in brass | |
| v0.112 | Money, date and the moral compass's number on white tiles that flip; the rest of the ribbon stays on drums | Money and date worn at office levels 1 to 3 since v0.113 |
| v0.112 | Language and music on the title screen show both choices; the music button cuts the music only | |
| v0.112 | *Fix:* opening the newspaper during the summer of the distress calls stopped the game for good | |
| v0.112 | *Fix:* two players on one computer, one bankrupt: the other gets their company back; Android's Back button blocked later windows; Space and 1 to 3 restarted time behind a window; films and guests followed you to the main menu | |
| v0.113 | Money and date on worn old paper at office levels 1 to 3, less at each level, clean from level 4 | |
| v0.113 | ☰ → Display → « Frames per second »: 60, or as many as the screen shows | |
| v0.114 | The fleet page shows each ship on her route, next arrivals first, with profit per day. *Fix:* a ship bought a few days before could push the fleet's figure far too high | |
| v0.114 | Repair and Refuel beside the ship's picture again | |
| v0.114 | World news waits until the advisor has finished; the answer to a click shows at once | |
| v0.114 | The Broker and Office buttons redrawn: a ship in a bottle, and the company's building, which grows with the office level | |
| v0.115 | The window that sells a ship shows her, since when she was in the fleet, her voyages, what she brought in and where her crew goes | |
| v0.115 | A red-haired woman captain beside the old one, four moods, three portrait styles, on the new game screen and in the look panel | |
| v0.116 | ☰ → Scenes made again: where films play in three pictures, one chip per film, « Always play films here » under a film opened big | |
| v0.116 | The whale road's window opens in the middle of the screen, the hurricane's at the bottom right; the map moves to keep the route visible | |

## 20. Map

How it works today: [01-architecture.md](mechanics/01-architecture.md) and [conventions.md](conventions.md).

| Since | Change | What became of it |
|---|---|---|
| Start | World map with borders, seas, flags and real routes | |
| Start | Storms as turning clouds, pirate flags, docked ships with their activity | |
| Start | A ring around each home port and a pin on yours | |
| v0.005 | Embargoed ports ringed in red, protected coasts tinted | One coloured line per status since v0.019 |
| v0.006 | Bigger ships and port names that follow the screen | |
| v0.007 | *Fix:* docked ships were drawn inland | Docked ships are tags since v0.028 |
| v0.016 | Night at your computer's real time, as an option | |
| v0.016 | Waves on the open sea; port dots that grow with the port | These waves are « Petites vagues », one choice of four, since v0.101 |
| v0.017 | Ice outlined at its edge | |
| v0.018 | Map styles: Painted and Pixel beside Classic | Painted is Seasons since v0.100, named « Carte marine » since v0.101 |
| v0.018 | *Fix:* on ultra-wide screens the map was stuck zoomed in | |
| v0.019 | Port status lines under the name: ice, embargo, fragile coast, hostile gang, strike, spill ban | |
| v0.021 | Ice as a white snowfield; click a city's name to open it | |
| v0.022 | Ships grow with the zoom; smooth zoom on the painted maps | |
| v0.023 | Routes stay visible at night | |
| v0.023 | *Fix:* docked ships hopped while you dragged the map | |
| v0.025 | Three more styles: Fine pixel, Cut paper, Political | |
| v0.026 | Ships that face their heading, in three views; wakes show their pace, black smoke their age | |
| v0.027 | Ships are seen from the side by default | From above since v0.031 |
| v0.028 | Ships in port become a tag in the port's name | |
| v0.028 | *Fix:* docked ships were drawn far from their port | |
| v0.031 | Ships seen from above by default | |
| v0.040 | Vert and Turquoise easier to tell apart | |
| v0.044 | Hurricanes stand out, with their forecast track; a name flag for the selected ship | The ring around the danger zone went in v0.045 |
| v0.044 | *Fix:* the top bar hid the Arctic routes | |
| v0.047 | Storms seen from above, with real spiral arms and lightning | Seen from space since v0.103; these clouds stay for computers without a graphics card |
| v0.048 | Storms turn half as fast | Slower still since v0.103 |
| v0.050 | Click a ship's name to centre the map on it | |
| v0.100 | New map: broken ice, small arrows on the routes, a waiting ship's contracts, no country names | Country names are an option since v0.101 |
| v0.100 | Seasons is the default style: the snow follows the month. Six styles in all | Named « Carte marine » since v0.101, with a switch for the seasons |
| v0.100 | City lights by night in dark mode | |
| v0.101 | The sea moves: Eau vivante, Rouleaux, À la plume or Petites vagues, with surf on the coasts as an option | |
| v0.101 | Ships are real models: 22 types and their future generations, light under the hull, a wake that grows with speed | |
| v0.101 | Pirate zones: dark, rough water that fades into the sea, under a waving black flag, blood red during a wave of piracy. Same zones, same risks | |
| v0.101 | Country names (off at the start) and seasons (on) are options | |
| v0.101 | Santa's sled over the night side, from 23 to 25 December | |
| v0.101 | *Fix:* the map stopped for a moment when many ships were first drawn | |
| v0.102 | Santa answers a click, on him or his reindeer, and comes back into view sooner on most zoomed maps | |
| v0.103 | Six coral reefs with atolls and a reserve flag, grey when they are hurt | Calm patches under the water since v0.104 |
| v0.103 | Storms seen from space, that gather, turn slowly and tear apart | They glide since v0.104, and turn with the clock since v0.113 |
| v0.103 | A seventh style, Pixel HD | |
| v0.103 | Fragile-coast ports share the green and the coral of the reefs | |
| v0.103 | *Fix:* a storm was drawn narrower than its wind far from the equator; the pirates' water read as a mesh on the pixel maps; port tags were hard to read in dark mode | |
| v0.104 | The map turns half as white while a waiting ship's contracts show | |
| v0.104 | *Fix:* a storm's forecast path drew a line across the whole map; zooming out froze the map for half a second; storms and ships stepped back on pause | |
| v0.105 | The side view shows the 3D ship models too, with their livery, the light under the hull and the wake | |
| v0.105 | The effects of hidden names on the map redrawn to fit the new ships, and twelve more names have one | |
| v0.106 | 31 more effects of hidden names on the map; some ships now move in their own way, in the picture only | |
| v0.107 | Thirty ocean currents, as threads of water, moving arrows or none; those of the monsoon turn with the season. A picture only | Since v0.109 some Trident games and the sailing ship feel them |
| v0.108 | The summer's game shows on the map: flags, searched ports, how full the granary is, countries done; a port won has its company's ring and a trident | |
| v0.109 | What floats in summer shows too: the race and its three roads, calls, whales, the briefcase, bottles. Aim at a point of the sea to send a ship there | |
| v0.113 | Storms turn with the clock: once in 28 seconds at speed 1, 11 at speed 3, 36 on pause | |
| v0.113 | *Fix:* storms hardly turned: a turn took 1 min 45, longer than a storm stays on screen | |
| v0.114 | On the Contracts tab, the bold route is the contract under the pointer, and the tags show the payment. *Fix:* a city picked in Set sail stayed drawn there | |
| v0.114 | The sea stands still on pause; reefs a little paler | |
| v0.115 | *Fix:* with « Real-time night », the map froze for a second at each zoom: the city lights are painted in the background | |

## 21. Films, pictures, icons

How it works today: [conventions.md](conventions.md) and [01-architecture.md](mechanics/01-architecture.md).

| Since | Change | What became of it |
|---|---|---|
| Start | Event scenes in pixel art, an opening film of a coaster at sunset | Redrawn in v0.100 and v0.101 |
| Start | Company emblems | Redrawn in v0.005 |
| v0.004 | Ships in pixel art, on the map and in the panels | |
| v0.005 | 25 emblems like house flags; a colour icon font of 99 pictures | |
| v0.007 | Six pixel office rooms, one view per level, behind every tab | Ten rooms repainted in depth since v0.104 |
| v0.007 | Goods icons readable at small size | |
| v0.009 | Scenes show your real ship, to scale, and your real office | |
| v0.015 | The film of a rival buying a ship can become a line of news | |
| v0.016 | A wider office with one more piece at each level | Repainted in v0.104 |
| v0.017 | Broker alert scene on the quay | |
| v0.017 | A new suit for the broker in the purchase scene | |
| v0.018 | Lift ride for a new office level; departure board for the blacklist | The lift ride is redone in v0.104 |
| v0.019 | An oiled seagull for the spill ban | |
| v0.021 | A dock rat for the informant | |
| v0.022 | World events can be a line of news instead of a scene | |
| v0.025 | The smuggler's seal heads the discreet offers | |
| v0.030 | Sanctions hearing in a courtroom | |
| v0.032 | Films for campaigns that land and for each dark job | Campaign films are gone since v0.058 |
| v0.033 | Films for the warehouse, parcel handovers, a drug drop and its aftermath | |
| v0.033 | *Fix:* the dark-job film's truck stopped behind the henchmen | |
| v0.035 | Films for the pirate wave and for sanctions lifted or back | |
| v0.037 | Films for the Mafia's stars | |
| v0.041 | *Fix:* ship names were crossed by the lines of the hull | |
| v0.043 | Ships seen from the bow at the quay and at the yard | At the quay of the port since v0.101, in the dry dock since v0.103. The bow view stays for a laid-up ship |
| v0.044 | Films for hurricanes and crew brawls; a calmer opening | |
| v0.045 | One film per ending, with your own ships | |
| v0.048 | Two films for the shareholders' vote | |
| v0.053 | Seven films of the board room | |
| v0.053 | Iran's flag shows its emblem clearly | |
| v0.060 | A rival's ship purchase shows its leader; a mist between the side view and the bow view | |
| v0.100 | The six endings, the storm, the sinking, the fire and three news films in big fine pictures; nine new films for rates | |
| v0.100 | Living pictures: the opening, your ship at sea with the real coast around it, 66 harbours | |
| v0.100 | Leaders and advisors redrawn, and they talk; a picture for every company | New faces since v0.104 |
| v0.100 | Trust is a handshake; buyout alerts show the domination medal | |
| v0.100 | *Fix:* the sky was missing in two news films | |
| v0.101 | About 45 more events redrawn as big pictures: five ways to be offered a parcel and five handovers, one boss and one emblem per gang, a fourth-star rite per country, three council films | |
| v0.101 | A ship keeps its size and its picture in port, at the quay of the port it is in. The cranes work only while it loads or unloads | |
| v0.101 | Petruța's portrait redrawn | A new face since v0.104 |
| v0.101 | *Fix:* a film could freeze on its first picture; the first misdeed landed in mid-air; the heavy-lift ship's cranes were cut off | |
| v0.103 | The ship goes into the dry dock on the Shipyard tab | |
| v0.103 | Three endings follow their song (legend, shadow, the richest), four new pirates, maps and portraits at the council | |
| v0.103 | *Fix:* the ship bent like rubber in the storm film; the council's delegates looked like they were standing | |
| v0.104 | New faces, in the style of 1990s anime, for the leaders, the advisors, the broker and the captain | A choice since v0.105; the sea comic is the default |
| v0.104 | Ten office rooms repainted in depth, with a moving view; new rooms at levels 2 and 3 of the blacklist | |
| v0.104 | The film of a new office level is set in your real office; Grace on the council's wall; a pirate flag with real folds; two endings closer to their song | |
| v0.104 | *Fix:* the film of a sinking ship built from 2028 showed the old hull; its bow stayed grey in the yard hall | |
| v0.105 | Faces in a seafaring comic, the one you start with, or as old sailor tattoos; the 1990s anime stays as a choice | |
| v0.105 | The parcel you accept is the one you see in its thirteen films, at its real size; a film for the catch the Mafia hushes up | |
| v0.107 | A film that asks nothing plays small above the ranking, at speed 1, without stopping the game. Big events, losses and decisions stay in the center | |
| v0.107 | The hushing face leaves the game: a crossed-out speech bubble, an envelope or a clipboard instead | |
| v0.108 | The Trident's films: June, September, one scene per prize, with the hosts celebrating; two icons for the new War room tools and one for the trident | |
| v0.109 | Grace's prize shows the winner convincing the maritime council, row by row; the sailing ship in both ship styles, seen from the side, from above and from the bow | |
| v0.109 | *Fix:* a Trident film could stay frozen on its first picture when its song could not jump to the right second | |
| v0.110 | *Fix:* captains' portraits were cut on the new game screen in small windows | |
| v0.111 | Two films in turn the day a ship gets her captain: the cap, then the wheel | |
| v0.112 | *Fix:* the Trident's June presentation lagged: the hidden map was still being drawn | |
| v0.115 | 133 of the 147 event films drawn again, with finer people and items; they show the captain you picked. *Fix:* a thin line of background across necks and caps at some window sizes | |
| v0.115 | A goodbye film when a ship is sold and her crew stays, small, with her horn | |
| v0.116 | Seven films: five trade wars, the uncertain winter, the dive on a wreck | |
| v0.117 | The four Mafia bosses painted, from behind, then seated with a greeting per country | |

## 22. Music, sounds, hidden voices

The songs and their prompts: [musique-suno.md](musique-suno.md). The full credits play in the game.

| Since | Change | What became of it |
|---|---|---|
| Start | A song for the title, for each office level, for hard times and for the end of a game | |
| Start | Songs for the blacklist, for each victory in sight and for a rival about to win | |
| Start | Harbour sounds, a horn for each family of ships | |
| Start | A sound for each score: two heartbeats or a slammed door for trust, a harp up or down for virtue | Trust's two sounds changed in v0.017, v0.022, v0.025, v0.036 and v0.041 |
| Start | Hidden reactions to some ship names | More of them from v0.029 to v0.048 |
| v0.005 | Songs unlock in the jukebox when you reach their moment | |
| v0.007 | A song for the brink of bankruptcy | |
| v0.017 | Opportunities get their own sound | Changed in v0.022, v0.025 and v0.033 (« Maritime Alert ») |
| v0.017 | Trust going down plays cello plucks | Crows since v0.022 |
| v0.020 | Sounds for the lift and the departure board | |
| v0.022 | An eagle when trust rises, crows when it falls, a paper slide for opportunities | All three replaced since |
| v0.025 | Longer crow caws; a news jingle for opportunities | Both replaced since |
| v0.029 | Hidden reactions to captain and company names too | |
| v0.033 | « Maritime Alert », the opportunity jingle | |
| v0.036 | The pirates' party has its song; trust going up is a bowling strike | |
| v0.037 | « The Harbour March » when the seas are lawless | |
| v0.037 | Match, flame and banknote machine for shady payouts; sounds no longer overlap | |
| v0.039 | Voices recorded by the author, in French and English | |
| v0.039 | *Fix:* one voice was cut short | |
| v0.041 | A film camera starts each scene; a new sound when trust falls | |
| v0.041 | *Fix:* the scene sound came late or not at all | |
| v0.042 | *Fix:* some voices were hard to hear | |
| v0.043 | A message when the music reaches a level's second song | |
| v0.043 | *Fix:* the music restarted again and again near a level line | |
| v0.044 | *Fix:* a ship and its captain with a sound each: only one played | |
| v0.045 | One song per ending | |
| v0.045 | *Fix:* no music after « Continuer à jouer » | |
| v0.048 | A name finds a song for the jukebox | |
| v0.052 | « Le Grand Pavois », the waltz of the Salon naval | |
| v0.060 | An airlock sound for the War room | |
| v0.061 | A button click in the War room | |
| v0.102 | A sound for Santa | |
| v0.103 | « The Solemn Vow » for the fourth star in North Korea | |
| v0.103 | Three clicks for the control panel | |
| v0.104 | « The Brother's Oath », « Ceremonial Resolve » and « Dawn Call » for the fourth star in Russia, Iran and Venezuela; « The Ring and the Star » for a dark job | |
| v0.104 | A telegraph taps along when a character speaks, after two rising notes. *Fix:* sounds no longer cut into each other there | |
| v0.104 | A sail, and the clicks of the flip tiles | The tiles have a station board's sound since v0.105 |
| v0.105 | The tiles of the top bar sound like a real station board, far less often, and a big sum waits for its own sound before the tiles turn | |
| v0.106 | Ten more hidden names, and 33 lines spoken by the people of the port when a name is given | |
| v0.108 | The Trident's songs, both in the jukebox: « Harbour at Dawn » in June, « A Moment of Triumph » for the whole September evening, with a crowd and fireworks | |
| v0.110 | A level's songs take turns, and the turn is remembered; other versions at levels 1 to 5, a new song for level 4, songs of their own for the shadow offices of levels 2 and 3, two flamencos near « Seul maître à bord » | |
| v0.110 | More hidden names, with their voices | |
| v0.112 | A ship's bell, two strikes, when money goes out; the cash register is for money coming in | A cash drawer's ding since v0.113 |
| v0.112 | Seven sounds, one per crew skill | |
| v0.113 | A cash drawer that opens with a ding when money goes out; the brass bell stays on the buttons | |
| v0.114 | Thirteen real seagull cries instead of a made-up one, and fewer of them | |
| v0.114 | The date tile is heard at every speed (speed 1 only before); a pen signs the bank loan | |
| v0.114 | More hidden names, with their voices. *Fix:* a few hidden names recognised you, then stayed silent | |
| v0.116 | The songs of the endings and of the credits play even with the music off; silent only when all the sound is cut. *Fix:* « Watch the film again » played over the credits' song; a finished song started again on coming back to the window | |
| v0.117 | *Fix:* the fountain pen of the bank's credit contract is heard | |

## 23. Saves, English version, code and test tools

How it works today: [01-architecture.md](mechanics/01-architecture.md), [code-health.md](code-health.md),
[balance/README.md](balance/README.md) and [testing/profiles.md](testing/profiles.md).

| Since | Change | What became of it |
|---|---|---|
| Start | The game in French, with English as an option | |
| Start | Save, load and export a game | |
| Start | *Fix:* the game did not start on older versions of Safari | |
| v0.001 | The mechanics docs | |
| v0.002 | A tool that compares two versions of the game on the same seeds | |
| v0.003 | English without French, and a check that fails if some comes back | |
| v0.005 | A sweep of every English screen in a hidden browser, before each release | |
| v0.009 | Released saves are kept as tests: an old game must always load. Code rules and their check | |
| v0.012 | *Fix:* two English texts still in French | |
| v0.021 | All docs checked against the game | |
| v0.029 | « Issues définitives »: a game with one save, no going back | |
| v0.031 | Ten named save slots, seven times smaller | |
| v0.034 | *Fix:* two tooltips in French | |
| v0.036 | Expert players: four test players that each try to win their own path | |
| v0.040 | *Fix:* French words and odd numbers on English screens | |
| v0.046 | *Fix:* hurricane closures half in French | |
| v0.047 | *Fix:* some English hovers ran their lines together | |
| v0.048 | *Fix:* some simulation files crashed when loaded alone in the test tools | |
| v0.057 | An analysis report of what each computer leader did, month by month | |
| v0.061 | *Fix:* eight journal lines stayed in French | |
| v0.100 | *Fix:* the English game froze for seconds on some news, and more French left on screens | |
| v0.101 | This catalogue | |
| v0.101 | *Fix:* three texts still in French, « machines » shown as "engine" in the English trading tab, and the letter Ł missing on hulls | |
| v0.104 | A check that counts the words of every advisor line, in French and in English | |
| v0.110 | One name for each thing in English: « takeover » (was « buyout »), Northern Sea Route, yard survey, credit limit | |
| v0.111 | *Fix:* the dividend letter and the collections were still in French | |
| v0.112 | A safety net: an error no longer stops the game, one message with a report to copy, and the save from before is kept | |
| v0.112 | The QA team: three robots (whole games, random presses, damaged saves), two testers, a 15-minute round at each release, and a small check left by each fault | |
| v0.112 | *Fix:* a damaged save file is refused in plain words and the current game stays; a record's advantage and a gang's name were still in French | |
| v0.113 | A lighter game: 60 pictures a second, the map slower when time is stopped or covered, the title before the demo game, sea routes searched ahead in the background, pages that only change what changed, films that give their memory back | |
| v0.113 | *Fix:* short freezes when a ship left a port for the first time, when a film began or when a long English text appeared | |
| v0.114 | Tidier code: notices, ship sheet and panels in one file per subject, one copy of each small calculation, a page of every setting ([knobs.md](mechanics/knobs.md)), checks that keep it so. Nothing changes on screen | |
| v0.115 | The lore folder ([lore/](lore/README.md)): who the characters are, how they speak, what the films tell | |

Real saves kept from v0.008 on are loaded again at every test run. The save format is number 12 since v0.107 (11 since v0.060).

## 24. Taken out of the game

| Out since | What it was | What to use now |
|---|---|---|
| Before v0.001 | A guaranteed sale price for trade | City tenders and cargo loans |
| v0.016 | Records « Le mois du siècle », « Le géant du fret », « Les loups de mer » | Records you go after |
| v0.027 | The scrolling news line | « En ce moment » and the newspaper |
| v0.032 | Dirty tricks at shady ports | The War room |
| v0.033 | The shadow victory by seven years on the blacklist | Stars and the order of the seas |
| v0.043 | Modern navigation, the fire system, razor wire on its own, permanent guards, the transponder switch | « Protection anti-pirates », « Atelier de bord », guards per voyage |
| v0.055 | The seas of « Maître des mers »: regions, dues, funds, local shipowners | Buying or breaking every rival |
| v0.055 | One buyout a year | Attempts granted by your board |
| v0.057 | Records held « on paper » | One rule: do more than the holder |
| v0.058 | Campaigns, joint campaigns and the cash parry | Five War room moves and yearly defences |
| v0.100 | Moving your home port by choice | Choose it well at the start |
| v0.100 | The estimated time before a victory | One sentence on what is missing |
| v0.100 | The victory guide in the game's help | The advisors' steps |
| v0.100 | Country names on the map | An option since v0.101, off at the start |
| v0.104 | Four of the captain's eight moods | Back since v0.110 |
| v0.110 | « Libérer un port » and its four aid cargoes | « Appeler la marine » |
| v0.110 | The songs « Harbour at Dawn (II) » and « Le dernier rachat », and level 4's first song | The other songs of the level, taking turns |
| v0.112 | The two-year game | 5 years, 10 years or no end; a saved two-year game plays to its end |
| v0.112 | The pale blue contract, and its pen, on the buttons that spend money | The navy key with a bell |
| v0.113 | The ship's bell sound on purchases | The cash drawer's ding |
| v0.114 | The made-up seagull cry | Thirteen real ones |
| v0.114 | The names basic, experienced and veteran crew | Basic, Advanced and Elite training |
| v0.115 | The grain Grace handed out in the granary's window, and its pay | Grain you buy, sold at a fixed price |
| v0.115 | The 45 % of the trip paid for emergency aid | Unpaid; « Helping Hand » still gets the whole trip |
| v0.116 | The box to tick for a flag or a vote in Petruța's two games | Every delivery counts; a box to untick saves a flag |
| v0.117 | « Forcer une vente » | « Appeler des investisseurs » |
| v0.117 | Two deeds or misdeeds for a record, in the Legend's count | Five records |
| v0.117 | The compass at 75 for Respect's six months | Two navy operations |

## 25. Rules still waiting for a balance test

The changelog says these rules shipped « not balance-tested ». Some have since been played in games between computer
leaders; none has been through the full pass (every ship model, strategy, home port and victory on the same seeds). What
was measured, and when, is in [balance/history.md](balance/history.md).

| Rule | Since |
|---|---|
| Honours' advantages, the order of the seas, the council, the big job, the lowest taxes raised | v0.033 |
| The Mafia's stars, dark-job odds, trusted carrier, moral credit | v0.037 |
| Giant cargo, « grand volume » +30 %, trucks, ports that grow, the technology calendar | v0.038 |
| Yard specialties, cancelled orders, golden deals priced against the port | v0.041 |
| The equipment rework | v0.043 |
| Hurricanes to avoid or cross, closed ports, crew brawls | v0.044 |
| World news that moves the order of the seas | v0.047 |
| The shareholders' vote on buyouts | v0.048 |
| The defects logbook and the price of rewritten papers | v0.050 |
| The 30-day grace, the council's backing and the family moves | v0.051 |
| The Salon naval parade and « Grand pavois » | v0.052 |
| The shareholders' pact, its promises and bank ceilings | v0.053, v0.056, v0.100 |
| The shadow bank's rate, the Pavillon's trust | v0.054 |
| Claims, blacklisted companies taken apart, buyout attempts | v0.055 |
| The 30 days of an empty company | v0.056 |
| New goals and advantages of the honours | v0.057 |
| The War room's prices and effects, « Tout l'avenir à bord », virtue to 110 | v0.058 |
| Lookouts at Combattants level 2 | v0.060 |
| How far a captain sails empty, the profit promise's new count | v0.061 |
| Special jobs, the gang partnership, the collections, crew experience in new ports, trust 50 at the start | v0.100 |
| Consequences of opportunities, the customs bribe, the ship the board sells, the computer players' War room, the easier first hour | v0.101 |
| Coral reefs: the detour, the price and virtue of replanting, how often one is hurt | v0.103 |
| The legend's sixth record, denunciations that wear out, the star kept at ✮3, infamy up to 100, twice the size and attempts that stay; the refrigerated ship's cranes | v0.104 |
| One credit limit for bank and goods, the short-loan fee, prices that remember for 60 days, the cost of a reputation under 40 and what a star makes up for, the Mafia's cover, goods counted at cost, the new rivals of Hard and Very hard | v0.105 |
| Respect that pays from 60 and lifts the compass, the light first catch, 5 % off new ships, deeds that count for the Legend, reports by calendar year, the doubt answered by ten contracts, the clean buyer's vote, the forced sale; the Sunda and Kanmon Straits | v0.107 |
| The Seven Seas Trident: its six games, its prizes, the tenth record; « Libérer un port », « Rouvrir un record »; the gang star that comes back after two missions | v0.108 |
| The Trident's thirteen later games, the ports they enlarge, the cargo sailing ship | v0.109 |
| Pirates against the navy, the compass at 75 for Respect's six months, the war chest, the Legend's stunts | v0.110 |
| The captain's stages of the compass, the crews' experience from the granary, the computers' granary, coaster and makeover | v0.111 |
| The old tanker at 20 M$ and the LPG carrier at 45, a drought that raises coffee, cocoa, fruit and meat | v0.112 |
| The neutral point of the moral compass, which the computer players do not count yet | v0.113 |
| Crew training of 5 then 10 days; the 3 points of a heavy debt, the free credit that pays below zero, the loan that repays itself | v0.114 |
| Grain bought and sold for the granary at a fixed price, unpaid emergency aid, the maritime council's contracts and confidential cargo, crews that outlive their ship | v0.115 |
| Unstable prices, the calls to Max Mako and Viktor Grom, the dead ship's number, captains who look for work and trade without a limit, the stop on the way for the Trident, the new flags and votes, the family moves | v0.116 |
| Respect with two navy operations and no compass, the Legend on records only, the investors, virtue for every slow mile, the 15 days of a line | v0.117 |
