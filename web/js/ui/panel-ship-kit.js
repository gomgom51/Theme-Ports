// Ce que partagent les onglets de la fiche d'un navire (ui/panel-ship-*.js) et les pages qui en parlent (flotte, port, alertes) :
// où il est, sa route et son arrivée, les glaces, le coût d'un voyage, les étiquettes du danger et de la vertu.
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import * as crew from '../sim/crew.js';
import { CANAL_NAMES } from '../sim/context.js';
import { contractById, hasCargo, portName, slowShare, slowVirtue, VIRTUE_SOURCES } from '../sim/core.js';
import { portStormOf } from '../sim/hurricanes.js';
import { escortText, forecastText, isSeasonal } from '../sim/ice.js';
import { crisisTitle } from '../sim/events.js';
import { wreckAhead } from '../sim/deadship.js';
import { orderK } from '../sim/order.js';
import { onOrders } from '../sim/orders.js';
import { piracyNow, piracyRisk } from '../sim/piracy.js';
import { isEmbargoed, markDays, papersActive, SANCTION, SANCTION_VIRTUE, sanctionK, sanctionPreview, taintActive } from '../sim/shady.js';
import { priceSwing } from '../sim/trade.js';
import { slowHours } from '../sim/waypoints.js';
import { isElectric, isSail, realKnots, tankOf, techKnots } from '../sim/tech.js';
import { stopTimes } from '../sim/trident/stop.js';
import { GOODS, isSealed } from '../data/goods.js';
import { PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { TRIDENT } from '../data/trident.js';
import { confirmBox, days, dialog, duration, h, money, num, num1, pct, pctOf, tips, tonnes, capital, date } from './dom.js';
import { toggle } from './choice.js';
import { contractMark, embargoFine } from './embargofine.js';
import { openGate } from './firstgame.js';
import { defectLoss, sailWords } from './gauge.js';
import { justWarn } from './risk.js';
import { maxBlock, maxCall, maxRange } from './maxcall.js';
import { routeChip } from './route.js';
import { speedStrip } from './speedstrip.js';
import { reasonsEl, risk, signBad } from './tile.js';
import { longPress } from './tooltip.js';

// Commercer avec un pays sous embargo marque le navire un an : on demande avant, si le
// navire est encore « propre ». Renvoie true pour continuer.
// « Réservé pour vous » : trois origines, trois explications (chargeur fidèle, piste du démarchage, contrat familial).
// Au doigt (tablette) : l'appui long sur un contrat ou un port dessine sa route sur la carte, comme le survol à la
// souris ; elle reste jusqu'au toucher suivant.
export function pressRoute(app, el, routeOf) {
  longPress(el, () => { const r = routeOf(); if (!r) return false; app.hoverRoute(r, { press: true }); }, () => app.hoverRoute(null, { press: true }));
  return el;
}
// Seconde ligne d'une destination d'Appareiller : ses étiquettes, ou rien (la ligne reste sur une seule rangée).
export const sailTags = (tags) => (tags.some(Boolean) ? h('span.sail-tags', tags) : null);
export const EMBARGO_TAG = () => h('span.tag.warn', { title: 'Pays sous embargo : y commercer marque le navire un an (amendes possibles dans les pays qui appliquent les sanctions).' }, '⚖ embargo');
// value : la valeur commercée (l'amende en est une part) ; gain : ce qu'il en reste, et `after`, une fois quoi payé.
export async function embargoOk(app, ship, port, value, gain, after = 'une fois le voyage payé') {
  if (!isEmbargoed(port)) return true;
  const co = app.state.companies[ship.owner];
  if (taintActive(app.state, ship)) return !justWarn(co) || confirmBox(`Commercer avec ${PORTS[port] ? portName(port) : 'ce pays'} ?`, h('div', [justWarn(co)]), 'Oui, commercer'); // « Le Juste » se perd même navire déjà marqué
  const risk = sanctionPreview(app.state, ship, value);
  openGate(app, 'virtue'); // première partie : la vertu entre en scène le jour où elle est en jeu
  const months = Math.round(markDays(app.state, ship) / 30), top = SANCTION.max * sanctionK(co);
  // L'amende grandit avec chaque affaire du navire sous embargo : le chiffre d'aujourd'hui est un minimum (choix du
  // propriétaire 2026-12-24 : « just add minimum, hover to know more »).
  const grows = [`L'amende vaut ${pctOf(SANCTION.share * sanctionK(co))} de tout ce que ce navire commerce avec ces pays pendant ces ${months} mois (achats, ventes et frets), et au moins ${money(SANCTION.min * sanctionK(co))}.`,
    `Si la douane vous prend après celle-ci : ${money(risk.fine)}. Chaque nouvelle affaire sous embargo avec ce navire s'y ajoute, jusqu'à ${money(top)}.`,
    'Une fois l\'amende payée, la marque du navire s\'efface.'];
  // Deux colonnes, ce qu'on gagne et ce qu'on risque, puis la vertu (choix du propriétaire, 2026-12-22).
  return dialog({ title: `${portName(port)} : un pays sous embargo`, cls: 'embargo-ask', body: h('div', [
    h('div.gain-risk', [
      h('div', [h('div.gr-k', gain >= 0 ? 'Vous gagnez' : 'Vous perdez'), h('div.gr-v', { class: gain >= 0 ? 'pos' : 'neg' }, `≈ ${money(Math.abs(gain))}`), h('div.small', after)]),
      h('div', { title: tips(grows) }, [h('div.gr-k', `Vous risquez, pendant ${months} mois`), h('div.gr-v.neg', [h('span.gr-pre', risk.fine < top ? 'amende minimum' : 'amende'), money(risk.fine)]),
        h('div.small', `${pct(risk.odds * 100)} de risque à chaque escale du ${ship.name} en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie`)]),
    ]),
    h('div.standing-block', [h('span.sb-icon', { 'aria-hidden': 'true' }, '💚'), h('div', [h('b', 'La vertu : votre nom dans la presse'), h('div.small', `Si on vous prend, la presse en parle et vous perdez ${SANCTION_VIRTUE} points de vertu. Certains chargeurs paient mieux un nom propre.`)])]),
    papersActive(app.state, ship) ? h('p.warn-text', 'Ses papiers réécrits tomberont : le tampon revient, ancienne piste comprise.') : null,
    justWarn(co),
  ]), buttons: [{ label: 'Laisser cette affaire', value: false, kind: 'ghost' }, { label: 'Prendre le risque', value: true }] });
}

// Un prix instable (sim/economy.js SHAKEN, une crise du monde) : la raison sur sa carte, puis une question comme celle de l'embargo,
// juste avant de payer (choix du propriétaire 2026-12-31 : « a warning pop up before buying highly volatile goods like we do for embargo »).
const shakenTill = (state, g) => { const s = eco.shakenOf(state, g); return `${crisisTitle(s.why)} jusqu'au ${date(s.until, true)}`; };
export const shakenRisk = (state, g, nDays) => risk(null, `Prix instable : ±${pct(priceSwing(state, g, nDays) * 100)} d'ici l'arrivée`, shakenTill(state, g));
// aim : la vente visée (buyDialog), gain : ce qu'il reste au cours d'aujourd'hui une fois le voyage payé. La part couverte par un appel
// d'offres ne bouge pas ; le reste bouge d'environ ±priceSwing (un écart type : deux voyages sur trois finissent entre les deux sommes).
// Max Mako appelé (ui/maxcall.js) : les deux sommes et le risque suivent sa fourchette, deux fois plus étroite.
export function shakenOk(app, ship, g, port, aim, gain, qty) {
  const { state } = app, free = aim.sell * (1 - Math.min(qty, aim.tender || 0) / qty), days = aim.d.est.totalDays;
  const side = (label, v, note) => h('div', [h('div.gr-k', label), h('div.gr-v', { class: v >= 0 ? 'pos' : 'neg' }, `≈ ${money(v, true)}`), h('div.small', note)]);
  const body = h('div');
  const render = () => {
    const call = maxCall(app, ship, g, port), [lo, mid, hi] = call ? maxRange(call) : [];
    const swing = free * priceSwing(state, g, days), up = call ? gain + free * hi : gain + swing, down = call ? gain + free * lo : gain - swing;
    const odds = call ? lossOdds(gain + free * mid, free * call.band) : lossOdds(gain, swing);
    body.replaceChildren(...[
      h('div.gain-risk', [
        side('Si le prix monte', up, `à ${portName(port)}, une fois le voyage payé`),
        side('Si le prix baisse', down, `${pct(odds * 100)} de risque de perdre de l'argent`),
      ]),
      call ? null : h('p.small', `Au prix d'aujourd'hui : ${money(gain, true)}. Deux voyages sur trois finissent entre ces deux sommes.`),
      maxBlock(app, ship, g, port, days, free, gain, render, false),
      h('div.standing-block', [h('span.sb-icon', { 'aria-hidden': 'true' }, GOODS[g].icon), h('div', [h('b', shakenTill(state, g)),
        h('div.small', `D'ici là, ce prix bouge ${eco.SHAKEN.k} fois plus que d'habitude. Un contrat ou un appel d'offres paie un prix fixe.`)])]),
    ].filter(Boolean));
  };
  render();
  return dialog({ title: `${GOODS[g].name} : un prix instable`, cls: 'embargo-ask', body, buttons: [{ label: 'Laisser cette affaire', value: false, kind: 'ghost' }, { label: 'Prendre le risque', value: true }] });
}
// La part des voyages qui finissent à perte, pour un gain moyen et un écart type (loi normale ; erf d'Abramowitz et Stegun 7.1.25).
function lossOdds(gain, swing) {
  if (!(swing > 0)) return gain < 0 ? 1 : 0;
  const z = gain / swing / Math.SQRT2, t = 1 / (1 + 0.47047 * Math.abs(z));
  const erf = 1 - (0.3480242 * t - 0.0958798 * t * t + 0.7478556 * t ** 3) * Math.exp(-z * z);
  return 0.5 * (1 - Math.sign(z) * erf);
}

export const STATUS_ICON = { sea: '🌊', port: '⚓', laidup: '💤' };

// Où il est, en deux mots, à côté de son nom : « ⚓ Valdez », « 🌊 En mer » ; null quand il fait autre chose (shipStatusText le dit alors,
// en entier, sur la fiche).
export function shipWhere(ship) {
  if (ship.seized || ship.hijacked || ship.busyWhat || onOrders(ship)) return null;
  if (ship.status === 'port') return ship.iced ? null : `⚓ ${portName(ship.port)}`;
  return ship.status === 'sea' && !ship.voyage.waitCanal && !ship.voyage.stalledUntil ? '🌊 En mer' : null;
}
export function shipStatusText(state, ctx, ship) {
  if (ship.seized) return ship.seized.by === 'justice' ? `Confisqué par la justice à ${portName(ship.port)} — caution de ${money(ship.seized.ransom)}`
    : ship.seized.kind === 'crew' ? `Équipage enlevé à ${portName(ship.port)} — rançon de ${money(ship.seized.ransom)}` : `Aux mains d'un gang à ${portName(ship.port)} — rançon de ${money(ship.seized.ransom)}`;
  const iced = ship.iced && ship.status !== 'sea' ? ' · pris par les glaces' : '';
  if (ship.status === 'laidup') return `Désarmé à ${portName(ship.port)}${iced}`;
  if (ship.status === 'port') {
    if (iced && !ship.busyWhat) return `Pris par les glaces à ${portName(ship.port)} — en attente d'ordres`;
    if (ship.busyWhat) {
      const left = Math.max(0, ship.busyUntil - state.t);
      const plan = ship.plan ? `, puis départ pour ${portName(ship.plan.to)}` : '';
      const saved = handlingSaved(ship);
      if (saved >= 1) return `${capital(ship.busyWhat)} à ${portName(ship.port)} (encore ${duration(left)} · logisticiens −${duration(saved)})${plan}`;
      return `${capital(ship.busyWhat)} à ${portName(ship.port)} (encore ${duration(left)})${plan}`;
    }
    if (ship.orders?.calling) return `À quai à ${portName(ship.port)} — le capitaine vous appelle`;
    if (onOrders(ship)) return ship.orders.kind === 'line' ? `À quai à ${portName(ship.port)} — ligne régulière, il repart seul` : `À quai à ${portName(ship.port)} — le capitaine cherche un chargement`;
    return `À quai à ${portName(ship.port)} — en attente d'ordres`;
  }
  const v = ship.voyage;
  if (v.waitCanal) return `Bloqué devant le ${CANAL_NAMES[v.waitCanal]} (cap sur ${portName(v.to)})`;
  const wreck = wreckAhead(state, ship);
  if (wreck) return v.dive != null ? `Plongée sur l'épave du ${wreck.name}` : `En mer, vers l'épave du ${wreck.name}`;
  if (v.stalledUntil > state.t) return `Avarie en mer, réparation en cours (cap sur ${portName(v.to)})`;
  return 'En mer'; // la destination et l'arrivée s'affichent à part, bien en vue (shipRoute)
}
// Heures gagnées par les logisticiens sur le chargement ou le déchargement en cours (cargaison encore à bord).
function handlingSaved(ship) {
  if (!['chargement', 'déchargement'].includes(ship.busyWhat) || !ship.cargo || !crew.rank(ship, 'logistique')) return 0;
  return eco.handlingHours(ship.port, ship.cargo.hold, ship.cargo.qty, ship.type) * (1 - crew.skillHandling(ship));
}

// Destination, arrivée et date limite du contrat d'un navire (en mer, ou départ programmé).
export function shipRoute(state, ctx, ship) {
  const contract = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  if (ship.status === 'sea') {
    return routeChip(ship.voyage.to, { eta: etaOf(state, ctx, ship), deadline: contract?.deadline ?? null, late: !!contract && dueAt(state, ctx, ship) > contract.deadline });
  }
  if (ship.plan) return routeChip(ship.plan.to, { deadline: contract?.deadline ?? null });
  return null;
}
// Quand il sera chez son client : à l'arrivée, ou après l'escale qu'il fait en chemin pour le défi de l'été (sim/trident/stop.js).
export const dueAt = (state, ctx, ship) => stopTimes(state, ctx, ship)?.eta ?? etaOf(state, ctx, ship);
export function etaOf(state, ctx, ship) {
  const route = ctx.shipRoute(ship);
  if (!route) return state.t;
  const v = ship.voyage, wait = Math.max(0, (v.waitStorm?.until || 0) - state.t); // il laisse passer un ouragan
  const shut = v.anchor ? Math.max(0, (portStormOf(state, v.to)?.until || 0) - state.t) : 0; // au mouillage devant un port fermé
  const kn = realKnots(ship, v.speed), stops = (v.spots || []).reduce((a, s) => a + slowHours(s, kn), 0) + (v.dive != null ? Math.max(0, v.stalledUntil - state.t) : 0); // un point où il ralentit ou plonge
  return state.t + wait + shut + Math.ceil(stops + Math.max(0, route.nm - v.progress) / kn); // vitesse réelle : avaries, mécaniciens, moteurs
}

// Glaces : ce qu'il faut savoir avant de partir (port saisonnier à l'arrivée, port pris au
// départ, passage du Nord-Est). plan : résultat de planVoyage.
export function iceLines(state, ship, to, plan) {
  const out = [];
  if (plan?.escortOut != null) out.push(h('div.risk-line.warn-text', `🧊 ${portName(ship.port)} est pris par les glaces : escorte d'un brise-glace au départ, ${escortText(ship, state, plan.escortOut)}.`));
  if (plan?.iceRisk >= 1) out.push(h('div.risk-line.warn-text', `❄ ${portName(to)} sera pris par les glaces à l'arrivée (${plan.iceText}) : escorte d'un brise-glace obligatoire (${escortText(ship, state, plan.iceFee)}), et de nouveau pour repartir.`));
  else if (plan?.iceRisk > 0) out.push(h('div.risk-line.warn-text', `❄ ${portName(to)} : ${plan.iceText}. Risque qu'il soit pris à votre arrivée : ${pct(plan.iceRisk * 100)}. Il faudrait alors un brise-glace (${escortText(ship, state, plan.iceFee)}), et de nouveau pour repartir.`));
  else if (to && isSeasonal(to)) out.push(h('div.risk-line', `❄ Port saisonnier, libre de glace à votre arrivée (${forecastText(state, to, ship)}).`));
  if (plan?.canals?.includes('nsr')) out.push(h('div.risk-line', `🧊 Par le passage du Nord-Est, sûr jusqu'à votre passage (${forecastText(state, 'nsr', ship)}).`));
  return out;
}

// Coût complet estimé d'un voyage avec chargement et déchargement.
export function tripEstimate(app, ship, to, speed, qty = 0, hold = null) {
  const { state, ctx } = app;
  const p = act.planVoyage(state, ctx, ship, to, speed);
  if (p.error && !p.route) return p;
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const portH = qty && hold ? eco.handlingHours(ship.port, hold, qty, ship.type) + eco.handlingHours(to, hold, qty, ship.type) : 0;
  const totalDays = p.seaDays + portH / 24;
  const fixed = eco.fixedDayCost(T, company.flag, 'active', eco.ageYears(state, ship), ship.crew) * totalDays;
  return { ...p, totalDays, cost: p.fuelCost + p.fees + fixed, portH };
}

// « Ralentir à 11,5 nœuds » : la réglette du navire à l'allure qui passe (contrat trop loin pour ses soutes, départ que la
// caisse ne paie pas).
export const slowButton = (app, ship, v, attrs = {}) => h('button.btn.small.primary', { ...attrs, title: 'Plus lentement, il brûle moins de carburant et le voyage dure plus longtemps.', onclick: () => { app.form.speed[ship.id] = ship.pace = v; app.refresh(); } }, `Ralentir à ${num1(v)} nœuds`);

// value : ce que l'affaire ajoute à la valeur marquée ; l'amende se lit au survol (ui/embargofine.js). bought : seul l'achat est sous
// embargo, pas la destination que la carte nomme (ajouté le 2027-01-02, propriétaire).
export function embargoRisk(state, ship, value, bought = false) {
  const { title, card } = embargoFine(state, ship, value), marked = taintActive(state, ship);
  const text = bought ? (marked ? 'Achat sous embargo : le navire reste marqué un an de plus' : 'Achat sous embargo : une amende est possible pendant un an')
    : marked ? 'Pays sous embargo : le navire reste marqué un an de plus' : 'Pays sous embargo : une amende est possible pendant un an';
  return { ...risk('⚖', text, title), card };
}
// La même ligne, seule, pour une affaire faite dans ce port même (vendre, charger depuis l'entrepôt) ; rien hors embargo.
export const embargoLine = (state, ship, value) => (isEmbargoed(ship.port) ? reasonsEl([embargoRisk(state, ship, value)]) : null);
// Le même, en signe, sur un contrat : l'amende reste écrite (règle n° 1).
export function embargoSign(state, ship, c) {
  const { title, card } = embargoFine(state, ship, contractMark(c));
  return { ...signBad('⚖', taintActive(state, ship) ? 'embargo : amende possible, un an de plus' : 'embargo : amende possible pendant un an', title), card };
}
// La cargaison confidentielle du Conseil maritime (sim/trident/mandate.js) : son nom et son poids passés au noir, comme sur un papier officiel.
const blackout = (em) => h('span.blackout', { style: { width: `${em}em` } });
const sealedTitle = () => [h('span.good-icon', '🔒'), h('span', { 'aria-label': 'Cargaison confidentielle' }, [blackout(9.5), ' — ', blackout(3.4), ' t']), h('span.sealed-stamp', 'Confidentiel')];
export const goodsTitle = (c) => (isSealed(c.good) ? sealedTitle() : [h('span.good-icon', GOODS[c.good].icon), `${GOODS[c.good].name} — ${tonnes(c.qty)}`]);

// Filtre du négoce (revue débutants, 2026-11-30, demandé par le propriétaire) : écarter les ports sous embargo des
// destinations proposées, pour ne pas suivre sans le voir une « meilleure destination » sanctionnée. Pour la séance.
export function embargoFilter(app) {
  return toggle('⚖ Sans ports sous embargo', app.form.noEmbargo, (on) => { app.form.noEmbargo = on; app.refresh(); }, 'Les ports des pays sous embargo restent sur la carte : seulement écartés des destinations proposées ici.');
}

// Ce que le voyage prend à la caisse avant la vente : le carburant à acheter au départ (fuel), puis les ports, les canaux et
// l'équipage (total compris). est : tripEstimate.
export function tripCash(state, ship, est) {
  const fuel = act.fuelBill(state, ship, est.needFuel);
  return { fuel, total: est.cost - est.fuelCost + fuel + (est.escortOut || 0) };
}
// Caisse trop courte une fois la cargaison payée (left : ce qu'il en reste) : le navire resterait à quai, faute de carburant,
// ou le voyage finirait à découvert. null : tout est payé. Dit avant l'achat (règle n° 1 ; essai de la première heure,
// 2026-12-22 : « Max comptant » laissait le navire chargé à quai, sans un sou pour partir).
export function shortCash(left, trip) {
  if (left == null || left >= trip.total) return null;
  return trip.fuel > 0 && left < trip.fuel ? `Il vous resterait ${money(left)}, et le carburant du voyage coûte ${money(trip.fuel)} : le navire ne pourrait pas partir`
    : `Il vous resterait ${money(left)}, et le voyage coûte ${money(trip.total)} avant la vente : vous passeriez sous zéro`;
}
// Les pirates de la route d'une destination du négoce, en une raison ; l'attaque se chiffre au survol et dans la fenêtre d'achat.
export function pirateReason(app, ship, est) {
  const r = piracyRisk(ship, est.route, est.speed, app.state.companies[ship.owner], orderK(app.state, 'pirates'), piracyNow(app.state, ship));
  return r && r.attack >= 0.005 ? risk('☠', `Pirates sur la route : ${pctOf(r.attack)} de risque d'attaque`, `${r.zones.map((x) => x.zone.name).join(', ')}. Chance de repousser une attaque ordinaire : ${pctOf(r.repel)}. Gardes armés et protection se choisissent à l'appareillage.`) : null;
}

// Ce que coûte le trajet (act.moveCost) : le total en une ligne, le détail au survol. L'équipage et les frais fixes
// sont dits à part : ils tombent chaque jour, que le navire parte ou non.
export function moveCostLine(state, ship, plan) {
  const c = act.moveCost(state, ship, plan);
  const parts = [isSail(ship) ? null : `carburant ${money(c.fuel)}`, c.canals ? `péages ${money(c.canals)}` : null, `frais de port ${money(c.port)}`,
    c.escort ? `brise-glace ${money(c.escort)}` : null, `usure ${money(c.wear)} (réparations à venir)`].filter(Boolean);
  return h('span.move-cost', { title: `${parts.join(' · ')}. Équipage et frais fixes : ${money(c.fixed)} pour ces jours de mer, payés même à quai.` }, [
    h('b', hasCargo(ship) ? `Coût du trajet ≈ ${money(c.total)}` : `Trajet à vide ≈ ${money(c.total)}`),
    h('span.muted', ` · équipage et frais fixes ≈ ${money(c.fixed)}, dus même à quai`),
  ]);
}

// Ce que les avaries coûtent sur ce trajet (jours et carburant), avant de partir et en mer : la raison de réparer.
export function defectLossLine(state, ship, need, legDays, port = null) {
  const x = defectLoss(ship, need, legDays);
  if (!x) return null;
  const d = days(x.days), t = isElectric(ship) ? pctOf(x.fuel / tankOf(ship)) : `${num(x.fuel)} t`;
  const what = isSail(ship) ? `+${d} de mer` : x.days < 0.05 ? `+${t} de carburant` : x.fuel < 0.5 ? `+${d} de mer` : `+${d} de mer, +${t} de carburant`;
  return h('span.warn-text', { title: 'Comparé au même navire sans avarie. Déjà compté dans les jours et le carburant affichés. Le carnet d\'avaries dit laquelle réparer.' },
    port && !isSail(ship) ? `🔧 Avaries sur ce trajet : ${what} (≈ ${money(x.fuel * eco.fuelPrice(state, port, ship))})` : `🔧 Avaries sur ce trajet : ${what}`);
}
/** La rangée « Vitesse » et sa réglette, au port comme en mer (onglet Voyage). words(v) : le survol de la rangée à cette allure, après la
 *  phrase sur le carburant ; extra : ce qui suit la réglette (un élément ou plusieurs) ; onmove : la réglette bouge ; onset : elle est lâchée. */
export function speedRow(app, ship, { min, speed, words, extra = null, onmove = null, onset }) {
  const T = SHIP_TYPES[ship.type], out = h('b', `${num1(speed)} nœuds`), row = h('div.speed-row.later');
  const tip = (v) => { row.title = tips(['Ralentir économise beaucoup de carburant (consommation ∝ vitesse³) mais allonge le voyage et les frais fixes.', words(v), `Vitesse de service : ${num1(T.speed)} nœuds · au plus : ${num1(T.maxSpeed)} nœuds.`]); };
  tip(speed);
  const strip = speedStrip(app, ship, { min, max: T.maxSpeed, step: 0.5, service: T.speed, value: speed, label: 'Vitesse',
    oninput: (v) => { out.textContent = `${num1(v)} nœuds`; tip(v); onmove?.(v); }, onchange: onset });
  row.append(h('span', 'Vitesse : '), out, strip, ...[extra].flat().filter(Boolean));
  return row;
}
// Sous quelle allure la vertu commence (l'eau verte et les cœurs de la réglette).
export const ecoHint = (T) => `💚 Sous ${num1(T.speed * VIRTUE_SOURCES.slowStart)} nœuds, chaque mille rapporte un peu de vertu : moins d'émissions.`;
// Vitesse du prochain départ, propre à chaque navire (app.form.speed) : la même réglette dans Appareiller et en tête
// des contrats (choix de Clement, 2026-12-05). destNm : milles du trajet, ou 0.
export function speedControl(app, ship, speed, destNm) {
  const T = SHIP_TYPES[ship.type];
  if (T.sail) return h('div.speed-row.later', { title: sailWords() }, destNm ? [h('span', 'Vitesse : '), h('b', `${num1(speed)} nœuds`), h('span.muted.small', 'le vent de ce trajet')] : [h('span', 'Vitesse : '), h('span.muted.small', `le vent décide, ${num(TRIDENT.race.bad)} à ${num(TRIDENT.race.good)} nœuds selon le trajet`)]), null;
  const company = app.state.companies[ship.owner];
  // Au survol de la rangée (choix du propriétaire, 2026-12-29 ; deux lignes avant) : ralentir, l'allure économique et sa vertu (les
  // cœurs de la réglette la montrent), l'allure de service et la plus haute.
  const ecoWords = (v) => {
    if (slowShare(v, T.speed) <= 0) return ecoHint(T);
    const cut = Math.round((1 - (v / T.speed) ** 2) * 100), sv = slowVirtue(company, v, T.speed, destNm ? destNm / (24 * v) : VIRTUE_SOURCES.slowDays);
    return destNm ? `💚 Allure économique : environ ${cut} % d'émissions en moins par mille ; vertu +${num1(sv)} à l'arrivée.`
      : `💚 Allure économique : environ ${cut} % d'émissions en moins par mille ; vertu jusqu'à +${num1(sv)} à l'arrivée (voyage de ${VIRTUE_SOURCES.slowDays} jours de mer ou plus).`;
  };
  const extra = techKnots(ship) > 0 ? h('span.small.good', { title: 'Moteurs de sa génération ou moteur renforcé : ce gain s\'ajoute en mer, pour le même carburant.' }, techKnots(ship) >= 2 ? `+${num(techKnots(ship))} nœuds` : `+${num(techKnots(ship))} nœud`) : null;
  return speedRow(app, ship, { min: act.speedMin(T), speed, words: ecoWords, extra, onset: (v) => { app.form.speed[ship.id] = ship.pace = v; app.refresh(); } }); // pace : retrouvée au chargement
}
