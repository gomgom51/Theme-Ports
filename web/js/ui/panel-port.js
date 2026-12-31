// Panneau d'un port : ce qu'il achète et vend, ses services, sa douane, ses contrats, vos navires à quai.
import * as eco from '../sim/economy.js';
import { portName } from '../sim/core.js';
import { DARK, darkPort, grudgeAt, vendettaOf } from '../sim/dark.js';
import { pctOf } from '../sim/format.js';
import { forecastText, iceOpen } from '../sim/ice.js';
import { WORN } from '../sim/incidents.js';
import { FRAGILE, hullBanUntil } from '../sim/pollution.js';
import { projectOf, worksAt, worksEffects } from '../sim/works.js';
import { loadText } from '../sim/trident/mandate.js';
import { GOODS, HOLDS } from '../data/goods.js';
import { draftParts, FLAGS, PORTS } from '../data/ports.js';
import { embargoOn } from '../data/sanctions.js';
import { SHIP_TYPES } from '../data/ships.js';
import { harbourLine } from './challenge.js';
import { boardLines, vendettaDialog } from './dark.js';
import { depotSection } from './depot.js';
import { date, h, money, num, tonnes } from './dom.js';
import { farPanel } from './farport.js';
import { flagEl } from './flags.js';
import { portStormText } from './hurricane.js';
import { livingHarbour } from './living.js';
import { badge, stat } from './panel-kit.js';
import { contractPay } from './panel-ship-contracts.js';
import { informantSection } from './plots.js';
import { portPlaque } from './portplaque.js';
import { isStrict } from './risk.js';
import { portSequels } from './sequels.js';
import { portShadyInfo } from './shady.js';
import { fixedGrain } from './summerkit.js';

const REPAIR_LABEL = ['Aucun chantier', 'Petit chantier (jusqu\'à 70 %)', 'Chantier naval', 'Grand chantier naval'];
const SIZE_LABEL = ['', 'Petit port', 'Port moyen', 'Grand port', 'Très grand port', 'Port géant'];

// ---------- Port ----------
export function portPanel(app, id) {
  const { state } = app;
  const P = PORTS[id];
  if (P.far) return farPanel(app, id); // ui/farport.js
  const F = FLAGS[P.flag];
  const body = h('div');
  body.append(h('p.blurb', (!embargoOn(P.flag) && P.blurbFree) || P.blurb)); // blurbFree : sanctions levées (data/sanctions.js)
  body.append(h('div.ship-stats', [
    stat('Pays', F.name),
    stat('Tirant d\'eau max', draftParts(P)),
    stat('Carburant', `${num(eco.fuelPrice(state, id))} $/t`),
    stat('Taxes portuaires', P.fees > 1.05 ? 'élevées' : P.fees < 0.92 ? 'faibles' : 'moyennes'),
    stat('Inspections', isStrict(id) ? 'sévères' : 'rares'),
  ]));
  body.append(...portSequels(app, id)); // activité fermée, pirates autour du port, ville qui a grandi (ui/sequels.js)
  body.append(...portShadyInfo(id, state, state.companies[app.ui.activeCompany]));
  const intel = informantSection(app, id);
  if (intel) body.append(intel);
  const ban = app.company()?.bans?.[P.flag];
  if (ban > state.t) body.append(h('p.warn-text', `⛔ ${F.name} interdit ses ports à votre compagnie jusqu'au ${date(ban, true)} (pollution).`));
  if (P.fragile) body.append(h('p.hint', { title: `Côte fragile (${P.fragile}) : une marée noire à l'approche coûte ${FRAGILE.virtue} points de vertu et un nettoyage bien plus cher, et la ville ferme son port ${Math.round(FRAGILE.banDays / 30.4)} mois aux pétroliers sans coque renforcée du pollueur.` }, `Côte fragile : marée noire = vertu −${FRAGILE.virtue}, ville fermée aux pétroliers sans coque renforcée du pollueur.`));
  const hullBan = hullBanUntil(app.company(), id);
  if (hullBan > state.t) body.append(h('p.warn-text', `🐦 Marée noire : ${P.name} refuse vos pétroliers sans coque renforcée jusqu'au ${date(hullBan, true)}.`));
  if (isStrict(id)) body.append(h('p.hint', { title: `Port exigeant : les navires usés (sous ${WORN.below} %, ${WORN.belowOld} % après ${WORN.oldAge} ans) y sont souvent inspectés ; une avarie 🏛 au carnet les fait immobiliser, mettre à l'amende et réparer d'office aux frais de l'armateur.` }, `Port exigeant : navires usés inspectés (sous ${WORN.below} %, ${WORN.belowOld} % après ${WORN.oldAge} ans), immobilisés pour une avarie 🏛.`));
  body.append(h('p', ['Terminaux : ', ...P.terminals.map((t) => h('span.tag', HOLDS[t]))]));
  const owned = harbourLine(state, id, app.ui.activeCompany); // un port gagné la nuit du Trident (ui/challenge.js)
  if (owned) body.append(owned);
  if (state.strikes[id] > state.t) body.append(h('p.warn-text', `Grève des dockers jusqu'au ${date(state.strikes[id], true)}.`));
  if (portStormText(state, id)) body.append(h('p.warn-text', portStormText(state, id))); // ouragan sur le port (sim/hurricanes.js)
  // Grands travaux (sim/works.js) : annoncés, puis ouverts ; ce qui change et quand.
  const works = worksAt(state, id), wp = works && projectOf(works);
  if (wp) body.append(h('p.hint', works.done ? `🚧 Grands travaux : ${wp.name}, ouvert le ${date(works.open, true)}. Ce qui change : ${worksEffects(wp).join(', ')}.` : `🚧 Grands travaux : ${wp.name}, ouverture prévue le ${date(works.open, true)}. Ce qui change : ${worksEffects(wp).join(', ')}.`));
  // Le détail des états soulignés sur la carte (la bulle de la carte n'en donne que le nom) : glaces et gang hostile.
  if (P.ice && !iceOpen(state, id)) body.append(h('p.warn-text', `❄ Pris par les glaces : ${forecastText(state, id)}.`));
  const grudge = grudgeAt(state, app.company(), id);
  if (grudge) body.append(h('p.warn-text', `⚠ Un gang de ${P.name} en veut à votre compagnie jusqu'au ${date(grudge, true)} : ${pctOf(DARK.grudgeSeize)} de risque de saisie à chaque escale.`));
  const vend = vendettaOf(state, app.company(), id); // vendetta de la Mafia (passager de marque arrêté) : le détail et le prix du sang
  if (vend) body.append(h('p.warn-text', [`🧨 Vendetta : jusqu'au ${date(vend.until, true)}, un de vos navires à quai cales vides ici explosera ou disparaîtra. `, h('button.btn.small', { onclick: () => vendettaDialog(app, P.flag) }, 'Prix du sang…')]));
  // Port noir : l'étoile de son gang et ses avantages (sim/mafia.js, choix du propriétaire 2026-12-10) ; les missions et les
  // affaires ne se voient qu'à quai.
  if (darkPort(id) && app.company()) body.append(...boardLines(state, app.company(), id));
  // Icône à gauche, nom (le stock dessous, en petit), prix à droite sur une ligne : la colonne est étroite,
  // les noms longs sont abrégés (le nom entier au survol).
  const goodRow = (g, kind) => h('div.row.goods-row', [
    h('span.goods-icon', GOODS[g].icon),
    h('span.grow', [h('span', GOOD_SHORT[g] ? { title: GOODS[g].name } : {}, GOOD_SHORT[g] || GOODS[g].name), kind === 'exp' ? h('span.muted.small', `stock ${tonnes(eco.availableStock(state, id, g))}`) : null]),
    kind === 'imp' && fixedGrain(state, id, g) || h('b', `${money(kind === 'exp' ? eco.buyPrice(state, id, g) : eco.sellPrice(state, id, g))}/t`),
  ]);
  const exp = Object.keys(P.exp), imp = Object.keys(P.imp);
  body.append(h('div.two-cols', [
    h('div', [h('h3', 'Exporte'), exp.length ? h('div.list.compact', exp.map((g) => goodRow(g, 'exp'))) : h('p.muted', 'Rien')]),
    h('div', [h('h3', 'Importe'), imp.length ? h('div.list.compact', imp.map((g) => goodRow(g, 'imp'))) : h('p.muted', 'Rien')]),
  ]));
  if (app.company()?.human && id === app.company().homePort) body.append(depotSection(app)); // entrepôt (ui/depot.js)
  const contracts = state.contracts.filter((c) => c.from === id && c.takenBy === null && eco.cargoOpen(c, app.ui.activeCompany))
    .sort((a, b) => !!b.charity - !!a.charity); // l'aide d'urgence d'abord : sa carte d'opportunité mène ici
  body.append(h('h3', `Contrats au départ (${contracts.length})`));
  body.append(contracts.length ? h('div.list.compact', contracts.slice(0, 8).map((c) => h('div.row', [
    h('span.grow', [c.charity ? '❤ ' : null, h('span', `${GOODS[c.good].icon} ${GOODS[c.good].name} · ${loadText(c)} → ${portName(c.to)}`)]),
    h('b', money(contractPay(state, app.company(), c))),
  ])), contracts.length > 8 ? h('div.muted.small', `+${contracts.length - 8}`) : null) : h('p.muted', 'Aucun pour le moment.'));
  // Tous les navires à quai, les vôtres d'abord : sur la carte, l'étiquette d'une compagnie au bout du nom du port
  // (ui/map.js) ouvre ce port sur cette liste quand elle compte plusieurs navires.
  const me = app.ui.activeCompany;
  const here = state.ships.filter((s) => s.port === id && s.status !== 'sea').sort((a, b) => (b.owner === me) - (a.owner === me));
  if (here.length) {
    body.append(h('div.port-docked', [
      h('h3', 'Navires à quai'),
      h('div.list.compact', here.map((s) => h('button.row.selectable', { onclick: () => app.open('ship', s.id) }, [
        badge(state.companies[s.owner], 26),
        h('span.grow', [h('b', s.name), h('span.muted.small', ` ${SHIP_TYPES[s.type].name}`)]),
        h('span.muted.small', state.companies[s.owner].name),
      ]))),
    ]));
  }
  // La plaque dit la taille et le chantier (les mots au survol) : plus besoin de leurs cases.
  const headArt = portPlaque(P, `${SIZE_LABEL[P.size]} · ${REPAIR_LABEL[P.repair]}`);
  const view = livingHarbour(app, id, P.name); // le port vivant, sous son nom (ui/living.js)
  if (view) body.prepend(view);
  return { title: P.name, subtitle: `${F.name} · ${SIZE_LABEL[P.size]}`, icon: flagEl(P.flag, F.name), headArt, body };
}

// Noms abrégés des marchandises, là où la place manque (colonnes Exporte / Importe d'un port).
const GOOD_SHORT = { raffines: 'P. raffinés', chimie: 'P. chimiques' };
