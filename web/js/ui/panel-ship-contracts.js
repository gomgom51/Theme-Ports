// Fiche d'un navire, onglet Contrats : les tuiles des contrats, leurs raisons de refus, la prime, l'affaire en or, le démarchage.
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import * as crew from '../sim/crew.js';
import { shipperK } from '../sim/clients.js';
import { portName, virtueCap } from '../sim/core.js';
import { aidVirtue } from '../sim/dark.js';
import { familyBlocked, winterPayK } from '../sim/home.js';
import { isSeasonal } from '../sim/ice.js';
import { orderK } from '../sim/order.js';
import { contractK } from '../sim/perks.js';
import { piracyNow } from '../sim/piracy.js';
import { canProspect, prospectOdds, startProspect } from '../sim/prospect.js';
import { reefName } from '../sim/reefs.js';
import { stateBill, withJob } from '../sim/seajobs.js';
import { isEmbargoed } from '../sim/shady.js';
import { isElectric } from '../sim/tech.js';
import { dirtyGood, GOODS, OIL_GOODS } from '../data/goods.js';
import { say } from '../data/guest.js';
import { FLAGS, PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { boardCard } from './dark.js';
import { date, days, fold, h, money, num, num1, numMax1, pct, pctOf, tips } from './dom.js';
import { tr } from '../i18n.js';
import { adviceRibbon, adviseContract } from './firstgame.js';
import { flagEl } from './flags.js';
import { briscardCard } from './intel.js';
import { contactsCard } from './mafia.js';
import { embargoOk, embargoSign, goodsTitle, iceLines, pressRoute, slowButton, speedControl, tripEstimate } from './panel-ship-kit.js';
import { councilSigns, councilTag, dirtyTag, giantTag, greenTag, honourPayTag, imageTag, navyTip, reservedTip, trustedTag, virtueSign, winterTag } from './panel-ship-tags.js';
import { elsewhereDialog } from './elsewhere.js';
import { councilChip, foulLine, shipperChip, unpaidSign } from './payment.js';
import { guardFixes } from './piracy.js';
import { reefLine } from './reefs.js';
import { certLine, fragileLine, fragileSign, hullLine } from './risk.js';
import { routeChip } from './route.js';
import { jobReasons, jobTag, jobWarn } from './seajobs.js';
import { maybeProposeParcel, papersCard } from './shady.js';
import { passButtons } from './summergames.js';
import { lockEl, reasonsEl, sign, signBad, signsEl } from './tile.js';

// ---------- Contrats ----------
// Contrats du port (les offres discrètes ont leur onglet, ui/shady.js offersTab).
// Revue débutants (2026-11-30) : d'abord les contrats que ce navire peut prendre, puis le démarchage, puis
// les autres, repliés avec leur raison (ouverts quand aucun ne convient : on voit pourquoi).
export function contractsTab(app, ship) {
  return h('div', [oilCrisisLine(app, ship), contactsCard(app, ship), boardCard(app, ship), papersCard(app, ship), briscardCard(app, ship), ...contractsBase(app, ship)]);
}
// Crise mondiale du raffinage : dite là où elle se voit (règle n° 1).
function oilCrisisLine(app, ship) {
  const { state } = app;
  if (!eco.oilCrisis(state) || !OIL_GOODS.some((g) => eco.holdFor(ship.type, g))) return null;
  return h('div.card.warn-card', [h('div.card-main', [h('div.card-sub', { title: `Crise mondiale du raffinage : plus aucun contrat ni appel d'offres de pétrole hors des pays sous embargo jusqu'au ${date(state.oilCrisis.until, true)}. Les contrats déjà signés sont honorés.` }, `🛢 Crise du raffinage jusqu'au ${date(state.oilCrisis.until, true)} : plus de contrats de pétrole`)])]);
}
// Démarcher les chargeurs : vos commerciaux proposent le navire (1 à 2 jours), chances annoncées.
function prospectCard(app, ship) {
  const { state } = app;
  if (ship.owner !== app.ui.activeCompany || ship.status !== 'port' || ship.cargo || ship.dark) return null;
  const o = prospectOdds(state, ship, app.ctx);
  const why = canProspect(ship) || o.why;
  const instant = crew.talkMaster(crew.rank(ship, 'negociation')); // beaux parleurs au niveau 3 : réponse tout de suite
  const part = (label, v) => (Math.abs(v) >= 0.005 ? `${tr(label)} ${v > 0 ? '+' : '−'}${pct(Math.abs(v) * 100)}` : null);
  // Une ligne ; d'où vient la chance, et ce qu'elle peut donner, au survol (choix du propriétaire, 2026-12-29).
  const tip = tips([instant ? `Vos beaux parleurs proposent le ${ship.name} aux chargeurs et ont la réponse tout de suite. Résultat : un contrat taillé pour ce navire, une piste dans un port proche (réservée le temps d'y aller), ou rien.`
    : `Vos commerciaux proposent le ${ship.name} aux chargeurs : 1 à 2 jours à quai. Résultat : un contrat taillé pour ce navire, une piste dans un port proche (réservée le temps d'y aller), ou rien.`,
  ...(o.why ? [] : [part('port', o.parts.port), part('confiance', o.parts.rep), part('chargeurs fidèles', o.parts.loyalty), part('bureau', o.parts.office), part('beaux parleurs à bord', o.parts.talk)]),
  !o.why && !o.here ? 'Rien à charger ici pour ce navire : en cas de succès, ce sera une piste dans un port proche.' : null].filter(Boolean));
  // Réponse immédiate : la notification du résultat part tout de suite (sinon, à la fin de l'attente à quai).
  const go = () => { const r = app.act(() => app.withRng((rng) => startProspect(state, rng, ship, app.ctx))); if (r?.notes?.length) app.handleNotes(r.notes); };
  return h('div.card.prospect', { title: tip }, [
    h('div.card-main', [
      h('div.card-title', ['📞 ', h('span', 'Démarcher les chargeurs'), h('span.prospect-part', instant ? 'réponse immédiate' : '1 à 2 jours'), o.why ? null : h('b.prospect-odds', pct(o.p * 100))]),
      why ? h('div.card-why', why) : null,
    ]),
    h('div.card-side', [h('button.btn.small', { disabled: !!why, 'data-guide': why ? null : 'prospect', onclick: go }, 'Démarcher')]),
  ]);
}
// Une affaire en or ne s'annonce nulle part : on la découvre au port. La première fois qu'elle paraît sur la
// fiche d'un de vos navires qui peut la prendre, un son de pièces, et l'offre clignote un instant. Rend le style qui reprend le
// clignotement là où il en était (la fiche se redessine souvent), ou null une fois fini.
const GOLD_BLINK_MS = 2400;
const goldSeenAt = new Map(); // contrat → instant (ms) où il a paru
function goldenFirstSight(app, ship, c) {
  const co = app.state.companies[ship.owner];
  if (ship.owner !== app.ui.activeCompany || !co?.human) return null;
  const key = `golden:${c.id}`;
  if ((co.seenOpps ??= {})[key] == null) { co.seenOpps[key] = app.state.t; goldSeenAt.set(c.id, performance.now()); app.audio.play('gold'); }
  const t0 = goldSeenAt.get(c.id);
  const since = t0 == null ? GOLD_BLINK_MS : performance.now() - t0;
  return since < GOLD_BLINK_MS ? { animationDelay: `-${Math.round(since)}ms` } : null;
}
let lastRows = null; // { state, ship, ok, gold, advised } : les contrats que montre l'onglet ouvert, repris par la carte (mapOffers)
// Un contrat trop loin à cette allure : une fois ralenti, il arrive à l'heure et laisse de l'argent (la visite guidée le montre).
function slowWorth(app, ship, c, speed) {
  const { state } = app, est = tripEstimate(app, ship, c.to, speed, c.qty, c.hold);
  return !est.error && !c.embargo && !c.special && !(eco.latePenalty(c, state.t + est.totalDays * 24) > 0) && contractPay(state, state.companies[ship.owner], c) > est.cost;
}
function contractsBase(app, ship) {
  const { state, ctx } = app;
  lastRows = null;
  const T = SHIP_TYPES[ship.type];
  const fam = familyBlocked(state, state.companies[ship.owner], ship.port);
  if (fam) return [h('p.warn-text', { title: `${portName(ship.port)} est le port familial de ${fam.name} : vous êtes son plus grand concurrent, vous n'y trouvez aucun contrat (ni démarchage). Visez un autre port.` }, `♥ Port familial de ${fam.name} : aucun contrat pour vous ici.`)];
  const list = state.contracts.filter((c) => c.from === ship.port && c.takenBy === null && eco.cargoOpen(c, ship.owner));
  if (ship.dark) return [h('p.muted', 'Les cales sont prises par la cargaison noire : livrez-la avant de prendre un contrat.')];
  if (ship.cargo) return [h('p.muted', 'Les cales ne sont pas vides : vendez ou livrez la cargaison actuelle avant de prendre un contrat.')];
  if (PORTS[ship.port].far) return [h('p.muted', say('isleDeep'))];
  if (!list.length) return [h('p.muted', `Aucun contrat au départ de ${portName(ship.port)} pour le moment. De nouvelles offres arrivent chaque jour.`), prospectCard(app, ship)];
  // Vitesse du départ (choix de Clement, 2026-12-05) : la même réglette qu'Appareiller ; durées, coûts, bénéfices et
  // retards suivent, et « Accepter » part à cette allure.
  const speed = app.form.speed[ship.id] ?? ship.pace ?? T.speed;
  const rows = list.map((c) => {
    const block = act.contractBlock(state, ctx, ship, c), why = block?.text ?? null;
    let est = null;
    if (!why) {
      est = tripEstimate(app, ship, c.to, speed, c.qty, c.hold);
      if (est.error) est = { ...est, why: est.error };
    }
    // Le retard probable compte : la pénalité de ce retard (sim/economy.js latePenalty) sort du bénéfice annoncé.
    const late = est && !est.why ? eco.latePenalty(c, state.t + est.totalDays * 24) : 0;
    const profit = est && !est.why ? contractPay(state, state.companies[ship.owner], c) * (1 - late) - est.cost : null;
    // Trop vite pour les soutes (ou la batterie) : le contrat reste dans la liste, et son bouton règle l'allure la plus
    // haute qui passe (choix de Clement, 2026-12-14 : sinon la réglette disparaît avec eux et il faut passer par
    // Appareiller pour ralentir). Hors de portée même au plus lent de la réglette : plus bas, comme avant.
    const slow = !why && est?.why && est.needFuel != null ? act.topSpeed(state, ctx, ship, c.to, speed) : null;
    return { c, why: why || est?.why, block: block || (est?.why ? { k: 'range', text: est.why } : null), est, slow, worth: slow != null && slowWorth(app, ship, c, slow), profit, perDay: profit != null ? profit / Math.max(1, est.totalDays) : -Infinity, late };
  }).sort((a, b) => (!!a.why - !!b.why) || (b.slow ?? 0) - (a.slow ?? 0) || b.perDay - a.perDay);
  const ok = rows.filter((r) => !r.why), slow = rows.filter((r) => r.why && r.slow != null), out = rows.filter((r) => r.why && r.slow == null);
  // « En or » seulement pour ce navire, quand l'affaire bat nettement chacun des autres contrats qu'il peut prendre ici
  // (eco.goldenShown, choix du propriétaire 2026-12-12) ; sinon, une carte ordinaire, sans son.
  const gold = eco.goldenShown(ok);
  const advised = adviseContract(app, ok); // première partie : celui que Petruța montre
  lastRows = { state, ship, ok, gold, advised };
  const card = (r) => contractCard(app, ship, r, speed, gold.has(r.c.id), r.c.id === advised);
  const first = (r) => (r.c.id === advised ? 0 : r.c.sealed ? 1 : r.c.council ? 2 : 3); // le contrat du Conseil maritime en tête (sim/trident/mandate.js)
  const shown = [...[...ok].sort((a, b) => first(a) - first(b)), ...slow];
  // La porte la plus proche que la confiance ouvrira (tout le reste convient à ce navire) reste en vue : c'est ce qui montre
  // à quoi sert la confiance. Une seule, hors embargo si possible, la mieux payée à exigence égale. Le reste du port est dans
  // le repli, rangé par raison.
  const later = (sealed) => out.filter((r) => r.block.k === 'council' && !!r.c.sealed === sealed).slice(0, 1); // le Conseil attend une autre livraison
  const doors = [...later(true), ...later(false), ...out.filter((r) => r.block.k === 'trust').sort((a, b) => (!!a.c.embargo - !!b.c.embargo) || a.block.need - b.block.need || b.c.pay - a.c.pay).slice(0, 1)];
  const others = out.filter((r) => !doors.includes(r) && r.block.k !== 'council');
  return [
    shown.length ? speedControl(app, ship, speed, 0) : null,
    fragileLine(ship.port, shown.map((r) => r.c.good)),
    shown.length ? h('div.list', shown.map(card)) : h('p.muted', `Aucun contrat pour le ${ship.name} ici aujourd'hui : chaque raison est écrite plus bas.`),
    doors.length ? h('div.list.doors', doors.map((r) => doorCard(app, ship, r, speed))) : null,
    prospectCard(app, ship),
    others.length ? fold(`contrats-hors-${ship.id}`, h('span', [h('span', others.length > 1 ? `Les ${others.length} autres cargaisons du port` : 'L\'autre cargaison du port'), h('span.fold-why', blockSummary(others))]),
      outGroups(others).map(([text, rows]) => h('div.out-group', [lockEl(text), ...rows.map((r) => outRow(app, ship, r, speed))])), { open: !shown.length }) : null,
  ];
}
// Les contrats de l'onglet ouvert, pour la carte (ui/mapoffers.js) : un par ville (le meilleur par jour), cinq au plus, ceux
// qui laissent de l'argent ; ceux qui avertissent (retard probable, embargo) passent après les autres. Pour ses deux premiers
// contrats, celui que Petruța conseille d'abord : l'étiquette verte et sa carte disent la même chose. null : rien à montrer.
const MAP_OFFERS = 5;
export function mapOffers() {
  if (!lastRows) return null;
  const { state, ship, ok, gold, advised } = lastRows, by = new Map(), first = (id) => id === advised;
  for (const r of ok) if (r.profit > 0 && !first(by.get(r.c.to)?.c.id) && (first(r.c.id) || !(by.get(r.c.to)?.perDay >= r.perDay))) by.set(r.c.to, r);
  const list = [...by.values()].map(({ c, est, perDay, late }) => ({
    id: c.id, to: c.to, points: est.route.points, pay: money(contractPay(state, state.companies[ship.owner], c)), perDay, days: `${Math.max(1, Math.round(est.totalDays))} j`, icon: GOODS[c.good].icon, gold: gold.has(c.id),
    warn: late > 0 ? 'en retard' : c.embargo ? 'embargo' : jobWarn(state, ship, c),
  })).sort((a, b) => first(b.id) - first(a.id) || !!a.warn - !!b.warn || b.perDay - a.perDay).slice(0, MAP_OFFERS);
  if (!list.length) return null;
  list[0].top = !list[0].warn;
  return { ship, from: ship.port, list };
}
// « 7 trop lourdes · 2 pour un autre navire » : pourquoi le reste du port n'est pas pour ce navire, sans déplier.
const BLOCK_WORDS = [
  ['size', (n) => (n > 1 ? `${n} trop lourdes` : '1 trop lourde')],
  ['hold', (n) => (n > 1 ? `${n} pour une autre sorte de navire` : '1 pour une autre sorte de navire')],
  ['trust', (n) => (n > 1 ? `${n} demandent plus de confiance` : '1 demande plus de confiance')],
  ['port', (n) => (n > 1 ? `${n} vers un port fermé à ce navire` : '1 vers un port fermé à ce navire')],
  ['range', (n) => (n > 1 ? `${n} trop loin` : '1 trop loin')],
];
// Une raison, puis les cargaisons qu'elle ferme : la même phrase n'est pas répétée à chaque ligne.
function outGroups(rows) {
  const groups = new Map(), rank = (r) => { const i = BLOCK_WORDS.findIndex(([k]) => k === r.block.k); return i < 0 ? 9 : i; };
  for (const r of [...rows].sort((a, b) => rank(a) - rank(b))) groups.set(r.block.text, [...(groups.get(r.block.text) || []), r]);
  return [...groups];
}
function blockSummary(rows) {
  const known = BLOCK_WORDS.map(([k, say]) => [rows.filter((r) => r.block.k === k).length, say]).filter(([n]) => n);
  const rest = rows.length - known.reduce((a, [n]) => a + n, 0);
  return [...known.map(([n, say]) => say(n)), rest ? (rest > 1 ? `${rest} pour une autre raison` : '1 pour une autre raison') : null].filter(Boolean).flatMap((x, i) => (i ? [' · ', h('span', x)] : [h('span', x)]));
}
// Un contrat en signes (ui/tile.js ; choix du propriétaire, 2026-12-29 : des icônes et des flèches, la phrase au survol) : le chargeur, son
// risque d'impayé, le retard, la vertu, l'embargo. L'avance ne se dit plus (« i dont need the line telling me how many days i have to
// spare ») : au survol de la date limite. Les risques propres au navire ou au port gardent leur ligne chiffrée dessous.
const SPOIL = 'Marchandise périssable : chaque jour de retard en gâte 4 %.';
function contractSigns(state, ship, c, { eta = null, late = 0 } = {}) {
  const company = state.companies[ship.owner], gap = eta == null ? null : (c.deadline - eta) / 24, spoil = GOODS[c.good].perishable ? SPOIL : null, out = [];
  if (late > 0) {
    const n = Math.max(1, Math.round(-gap)), lost = Math.round(eco.lateTrust(late));
    out.push(signBad('⏰', late < 0.005 ? 'quelques heures de retard' : n > 1 ? `${n} jours de retard` : '1 jour de retard', 'Arrivée prévue après la date limite, à cette vitesse.', spoil),
      late < 0.005 ? null : signBad('💰', `−${pctOf(late)}`, `Payé ${pctOf(late)} de moins, à cause du retard.`),
      signBad('🤝', `▼ ${lost}`, lost > 1 ? `Livré en retard : ${lost} points de confiance perdus.` : 'Livré en retard : 1 point de confiance perdu.'));
  } else if (gap != null && gap < 1) out.push(signBad('⏰', 'juste à temps', 'Moins d\'un jour de marge avant la date limite.', spoil));
  out.push(c.council || (OIL_GOODS.includes(c.good) && dirtyGood(c.good)) ? null : virtueSign(c)); // le pétrole : sur son étiquette « polluant »
  if (c.future) out.push(sign('🤝', '▲', 'Livré à l\'heure, il relève votre confiance.', `Contrat d'avenir : réservé aux navires neufs de ${c.minGen} ou plus récents, fret mieux payé.`));
  if (c.embargo) out.push(embargoSign(state, ship));
  out.push(fragileSign(c), c.client ? unpaidSign(state, company, c.client, c.pay) : null);
  const row = signsEl(c.council ? [...councilSigns(company, c), ...out] : out), who = c.council ? councilChip() : shipperChip(state, company, c.client, ship);
  return who || row ? h('div.contract-signs', [who, row]) : null;
}
const spareTip = (c, eta) => { const n = Math.floor((c.deadline - eta) / 24); return n > 1 ? `${n} jours d'avance` : n === 1 ? '1 jour d\'avance' : null; };
// Ce qui relève le prix affiché (image, port d'hiver, records, confiance, grand volume) : une étiquette ; à plusieurs, une
// seule, et chaque avantage au survol.
function payTags(state, company, c) {
  const tags = [imageTag(company, c), giantTag(c), winterTag(company, c), honourPayTag(state, company, c), trustedTag(company, c), greenTag(company, c)].filter(Boolean);
  return tags.length > 1 ? [h('span.tag.good', { title: tags.map((t) => t.title).join('\n') }, `${tags.length} avantages dans le prix`)] : tags;
}
export const contractPay = (state, company, c) => c.pay * shipperK(company, c) * winterPayK(company, c) * contractK(state, company.id, c);

// Un contrat que ce navire peut prendre : la marchandise, la route, deux ou trois raisons, la somme et ce qu'il en reste.
function contractCard(app, ship, { c, why, est, slow, worth, profit, perDay, late }, speed, gold = false, advised = false) {
  const { state, ctx } = app;
  // Survol : la route du contrat se dessine sur la carte.
  const routeOf = () => { if (est?.route) return est.route; const p = act.planVoyage(state, ctx, ship, c.to, speed); return p.route || null; };
  const company = state.companies[ship.owner];
  const reserved = c.reservedFor === ship.owner && c.reservedUntil > state.t;
  // L'étiquette, le son et le clignotement seulement si l'affaire est en or pour ce navire (gold : il peut la prendre et
  // elle bat nettement ses autres contrats ici, choix de Clement) : ailleurs, elle ne sonne pas, et sonnera la première
  // fois qu'un navire pour qui elle est en or la verra.
  const blink = gold ? goldenFirstSight(app, ship, c) : null;
  // Trop vite pour les soutes : la carte reste nette, et son bouton règle l'allure qui passe (essai de la première heure,
  // 2026-12-22 : « pas assez de carburant », bouton grisé, ne disait pas au débutant qu'il suffit de ralentir).
  const fuelNote = slow != null ? (isElectric(ship) ? `🔋 À cette vitesse, sa batterie ne suffit pas : ${num1(slow)} nœuds au plus pour atteindre ${portName(c.to)}.`
    : `⛽ À cette vitesse, son réservoir ne suffit pas : ${num1(slow)} nœuds au plus pour atteindre ${portName(c.to)}.`) : null;
  const pay = contractPay(state, company, c), eta = why ? null : state.t + est.totalDays * 24;
  // Le détail du bénéfice, au survol : ce que la tuile ne dit plus en toutes lettres.
  const sums = why ? null : `Payé ${money(pay * (1 - late))} − coûts ≈ ${money(est.cost)} (carburant, ports, équipage).\nVoyage ≈ ${days(est.totalDays)}, ${num(c.nm)} milles.`;
  const wary = c.embargo || late > 0 || profit < 0 || (!why && c.special?.kind === 'state' && stateBill(state, ship, c).holding.length > 0); // pas le bouton plein : rien n'interdit, mais rien n'y pousse
  const looks = [c.council ? 'council' : '', gold ? 'golden' : '', blink ? 'blink' : '', advised ? 'advised' : '', wary ? 'wary' : ''].join(' ');
  return pressRoute(app, h('div.card.contract', { class: looks, style: blink, 'data-contract': c.id, onmouseenter: () => app.hoverRoute(routeOf()), onmouseleave: () => app.hoverRoute(null) }, [
    advised ? adviceRibbon() : null,
    h('div.card-main', [
      h('div.card-title', [...goodsTitle(c), c.special ? jobTag(c) : null, gold ? h('span.tag.gold', { title: `Rare : un chargeur pressé paie bien plus que d'habitude. L'offre expire le ${date(c.expires, true)}.` }, '★ affaire en or') : null, c.express ? h('span.tag.warn', { title: `Express : navire de ${num1(c.minSpeed)} nœuds au moins, livraison avant le ${date(c.deadline, true)}, sans marge (prise tard, il faudra forcer l'allure).` }, '⏰ express') : null, c.urgent ? h('span.tag.warn', 'urgent') : null, c.future ? h('span.tag.good', { title: `Contrat d'avenir : réservé aux navires neufs de ${c.minGen} ou plus récents. Fret mieux payé ; livré à l'heure, il relève la confiance des chargeurs.` }, `avenir ${c.minGen}`) : null, dirtyTag(c), ...payTags(state, company, c), c.navy != null ? h('span.tag.good', { title: navyTip(state, company) }, '🚷 pour la marine') : c.council ? councilTag(c) : reserved ? h('span.tag.good', { title: reservedTip(c) }, 'réservé pour vous') : null, c.ice ? h('span.tag.warn', { title: 'Fin de saison : livrable seulement par un navire de classe glace (fret mieux payé).' }, '🧊 classe glace') : null, c.charity ? h('span.tag.good', { title: 'Aide d\'urgence : payée à prix coûtant partiel (vous perdrez de l\'argent), mais elle rend de la vertu.' }, '❤ aide d\'urgence') : null]),
      routeChip(c.to, { from: c.from, eta, estimate: true, deadline: c.deadline, late: late > 0, dueTitle: eta ? spareTip(c, eta) : null }),
      contractSigns(state, ship, c, { eta, late }),
      why || !c.special ? null : reasonsEl(jobReasons(state, ship, c, est.route, speed), 4), // convoi de danger, cargaison d'État (sim/seajobs.js) : en toutes lettres avant de signer
      why || c.special?.kind !== 'convoy' ? null : guardFixes(app, ship, est.route, speed, company, orderK(state, 'pirates'), piracyNow(state, withJob(ship, c)), withJob(ship, c)), // il part tout seul une fois chargé : les gardes se prennent ici
      ...(isSeasonal(c.to) || est?.canals?.includes('nsr') ? iceLines(state, ship, c.to, est && !est.why ? est : null) : []),
      c.charity ? h('div.card-sub', [c.charity.reef ? `❤ ${c.charity.name} : de jeunes coraux pour replanter un récif (${reefName(c.charity.reef)}), payés à prix coûtant partiel. Vertu 💚 +${numMax1(aidVirtue(state, company, c))} si le chargement arrive à l'heure.` : `❤ ${c.charity.name} : aide d'urgence, payée à prix coûtant partiel. Vertu 💚 +${numMax1(aidVirtue(state, company, c))} si elle arrive à l'heure.`, virtueCap(company) < 100 ? ` Plafond de votre vertu : ${virtueCap(company)}.` : null]) : null,
      c.sealed ? h('div.card-sub', 'Scellé : ni vous ni la douane ne l\'ouvrez.') : null, // la cargaison confidentielle (sim/trident/mandate.js)
      why ? null : foulLine(state, company, c),
      hullLine(ship, c.to),
      certLine(ship, c.to),
      why ? null : reefLine(c, est.route),
      fuelNote ? h('div.card-why', fuelNote) : null,
    ]),
    h('div.card-side', [
      // Le bénéfice par jour en grand : « literally the most important number to look at » (le propriétaire, 2026-12-29).
      h('div.price', money(pay)), // ce que vous recevez, en grand ; puis la marge ; puis par jour, en gris (choix du propriétaire, 2026-12-30)
      why ? null : h('div.keep', { class: profit >= 0 ? 'pos' : 'neg', title: sums }, [h('span', profit >= 0 ? 'Marge ≈' : 'Perte ≈'), ' ', h('b', money(Math.abs(profit)))]),
      why ? null : h('div.keep-day', { title: sums }, `${money(perDay)}/j`),
      fuelNote ? slowButton(app, ship, slow, { 'data-guide': worth ? 'slow' : null }) : h('button.btn.small', { class: wary ? '' : 'primary', 'data-guide': 'accept', onclick: async () => {
        if (c.embargo && !(await embargoOk(app, ship, isEmbargoed(c.from) ? c.from : c.to, c.pay, profit))) return;
        const r = app.act(() => act.acceptContract(state, ctx, ship.id, c.id, { speed, autoRefuel: true }), { sound: c.sealed ? null : 'crates' });
        if (r?.ok) {
          if (c.sealed) { // le téléphone sonne d'abord (ui/elsewhere.js), les caisses quand on sait où elles vont
            if (await elsewhereDialog(app, ship)) return;
            app.audio.play('crates');
          }
          app.toast(`Chargement en cours. Le ${ship.name} partira automatiquement pour ${portName(c.to)} (plein fait si nécessaire).`);
          await maybeProposeParcel(app, ship, c.to);
        }
      } }, 'Accepter'),
      ...passButtons(app, ship.owner, c), // l'été des associés (ui/summergames.js)
    ]),
  ]), routeOf);
}

// Une porte que la confiance ouvrira : la cargaison convient au navire, il ne manque que des points. La jauge dit combien.
function doorCard(app, ship, { c, block }, speed) {
  const { state, ctx } = app, company = state.companies[ship.owner];
  const routeOf = () => act.planVoyage(state, ctx, ship, c.to, speed).route || null;
  return pressRoute(app, h('div.card.contract.door', { class: c.council ? 'council' : '', 'data-door': c.id, onmouseenter: () => app.hoverRoute(routeOf()), onmouseleave: () => app.hoverRoute(null) }, [
    h('div.card-main', [h('div.card-title', goodsTitle(c)), routeChip(c.to, { from: c.from, deadline: c.deadline }), contractSigns(state, ship, c)]),
    h('div.card-side', h('div.price', money(contractPay(state, company, c)))),
    block.k === 'council' ? lockEl(block.text) : lockEl(block.text, { icon: '🤝', have: block.have, need: block.need, hint: 'Chaque livraison à l\'heure vous en rapproche.' }),
  ]), routeOf);
}
// Une cargaison qui n'est pas pour ce navire : une ligne, sous sa raison (outGroups).
function outRow(app, ship, { c }, speed) {
  const { state, ctx } = app, F = FLAGS[PORTS[c.to].flag];
  const routeOf = () => act.planVoyage(state, ctx, ship, c.to, speed).route || null;
  return pressRoute(app, h('div.out-row', { onmouseenter: () => app.hoverRoute(routeOf()), onmouseleave: () => app.hoverRoute(null) }, [
    h('span.out-what', goodsTitle(c)),
    h('span.out-to', [flagEl(PORTS[c.to].flag, F.name), ' ', h('span', portName(c.to))]),
    h('span.out-pay', money(contractPay(state, state.companies[ship.owner], c))),
    ...passButtons(app, ship.owner, c),
  ]), routeOf);
}
