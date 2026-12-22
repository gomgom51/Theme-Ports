// Renseignements sur la fiche du navire : le conseil des vieux briscards (spécialité d'équipage) et ce que
// rapporte chaque destination, chiffré selon le niveau de l'équipage. Estimations : sim/intel.js.
import { GOODS } from '../data/goods.js';
import { CREW_LEVELS } from '../data/ships.js';
import { fuelPrice } from '../sim/economy.js';
import { setFuelDeal, buyFuel } from '../sim/actions.js';
import { tankOf } from '../sim/tech.js';
import { SEAWORTHY } from '../sim/insurance.js';
import { portName } from '../sim/core.js';
import { rank, MAX_RANK, SKILLS, fuelDealOpen, fuelDealOn, FAST_REPAIR_HOURS } from '../sim/crew.js';
import { bestOpportunity, tenderLeads, contractOffers } from '../sim/intel.js';
import { sellTrend, marketTrend } from '../sim/trade.js';
import { seesTrends } from '../sim/perks.js';
import { isEmbargoed } from '../sim/shady.js';
import { h, money, tonnes, date, days, pctOf } from './dom.js';
import { gradeEl } from './grade.js';
import { pro, but } from './tile.js';

const goodName = (g) => GOODS[g].name.toLowerCase();
// Même tampon que l'onglet Négoce : commercer avec un pays sous embargo marque le navire (règle n° 1).
const embargoTag = (...ports) => (ports.some((p) => p && isEmbargoed(p)) ? h('span.tag.warn', { title: 'Pays sous embargo : y commercer marque le navire un an (amendes possibles dans les pays qui appliquent les sanctions).' }, '⚖ embargo') : null);

// Cap sur un port : depuis le port même, l'onglet utile ; sinon la destination est préréglée au départ.
function goTo(app, ship, port, tab) {
  if (port === ship.port) { app.openTab(tab); return; }
  app.form.dest[ship.id] = port;
  app.openTab('depart');
}

// Préparer un navire pour un appel d'offres (vieux briscards, niveau PREP_RANK ; choix du propriétaire 2026-12-07) :
// au port d'achat, l'onglet Négoce met cette marchandise en tête, la quantité réglée sur ce que l'appel d'offres prend
// encore (cale et stock compris, `src.qty` de bestSources). L'appelant ouvre l'onglet (Négoce sur place, sinon
// Appareiller vers le port d'achat) ; la mise en avant tient jusqu'à l'achat (ui/panel-ship.js tradeTab).
export const PREP_RANK = 2;
export function prepFocus(app, ship, t, src) {
  (app.form.tradeFocus ??= {})[ship.id] = { good: t.good, port: src.port, to: t.port };
  (app.form.tradeQty ??= {})[`${ship.id}:${t.good}`] = src.qty;
}

function oppLine(o) {
  const head = o.kind === 'contract'
    ? (o.gold ? h('span.tag.good', '★ affaire en or') : h('span.tag', 'contrat'))
    : o.kind === 'tender' ? h('span.tag.good', '📣 appel d\'offres') : h('span.tag', 'négoce');
  const what = o.kind === 'tender'
    ? `${goodName(o.good)} : achat à ${portName(o.port)}, vente à ${portName(o.to)}`
    : o.kind === 'trade' ? `${goodName(o.good)} : d'ici à ${portName(o.to)}` : `${goodName(o.good)} de ${portName(o.port)} à ${portName(o.to)}`;
  return [head, ' ', h('span', what), embargoTag(o.port, o.to) ? ' ' : null, embargoTag(o.port, o.to), ' → ', h('b.pos', money(o.profit, true)), ' ', h('span.muted', `(${money(o.perDay, true)}/j, ${days(o.days)} en tout)`)];
}

// Flair des vieux briscards (spécialité au niveau 3) : dans quel sens le cours d'une destination bougera d'ici
// l'arrivée (sellTrend). Les autres équipages ne voient que le cours d'aujourd'hui. words : la phrase entière
// (ligne seule), sinon la flèche seule (rangées compactes : ▲ ou ▼, rien si stable), le détail au survol. Null sans
// la spécialité, et pour un appel d'offres servi à temps (prix fixe, ni plus haut ni plus bas).
// Le record « Tout ce qui flotte » donne la même tendance à tous les navires de son détenteur (sim/perks.js), et à
// l'onglet Marchés (marketTrendTag).
export const hasFlair = (ship) => rank(ship, 'briscard') >= MAX_RANK;
export const feelsTrend = (state, ship) => hasFlair(ship) || seesTrends(state, ship.owner);
const TREND = {
  up: ['▲', 'good', '▲ probablement plus haut à l\'arrivée', 'Vos vieux briscards sentent la tendance : cours probablement plus haut à l\'arrivée. Une tendance, pas une promesse.', 'Record « Tout ce qui flotte » : cours probablement plus haut à l\'arrivée. Une tendance, pas une promesse.'],
  flat: ['■', '', '■ probablement stable d\'ici l\'arrivée', 'Vos vieux briscards sentent la tendance : cours probablement stable d\'ici l\'arrivée. Une tendance, pas une promesse.', 'Record « Tout ce qui flotte » : cours probablement stable d\'ici l\'arrivée. Une tendance, pas une promesse.'],
  down: ['▼', 'bad', '▼ probablement plus bas à l\'arrivée', 'Vos vieux briscards sentent la tendance : cours probablement plus bas à l\'arrivée. Une tendance, pas une promesse.', 'Record « Tout ce qui flotte » : cours probablement plus bas à l\'arrivée. Une tendance, pas une promesse.'],
};
export function trendTag(state, ship, p, g, qty, nDays, words = false) {
  if (!feelsTrend(state, ship) || !(qty > 0)) return null;
  const k = sellTrend(state, p, g, qty, nDays, ship.id);
  if (k === 'fixed') return null; // appel d'offres servi à temps : prix fixe, le 📣 le dit déjà
  if (k === 'flat' && !words) return null; // rangée compacte : seules ▲ et ▼ s'affichent, « stable » se dit en toutes lettres
  const [icon, cls, text, title, record] = TREND[k];
  return h('span.tag.trend', { class: cls, title: hasFlair(ship) ? title : record }, words ? text : icon);
}
// La même tendance en une raison de tuile (carte du négoce, ui/tile.js) ; null quand rien ne la dit.
const TREND_WHY = { up: 'Prix probablement plus haut à l\'arrivée', flat: 'Prix probablement stable d\'ici l\'arrivée', down: 'Prix probablement plus bas à l\'arrivée' };
export function trendReason(state, ship, p, g, qty, nDays) {
  if (!feelsTrend(state, ship) || !(qty > 0)) return null;
  const k = sellTrend(state, p, g, qty, nDays, ship.id);
  return k === 'fixed' ? null : (k === 'down' ? but : pro)(TREND_WHY[k], TREND[k][hasFlair(ship) ? 3 : 4]);
}
// Onglet Marchés : la tendance à un mois du cours de vente d'un port, pour le détenteur du record (▲ ▼, rien si stable).
const MARKET_TREND = {
  up: ['▲', 'good', 'Record « Tout ce qui flotte » : cours probablement plus haut dans un mois. Une tendance, pas une promesse.'],
  down: ['▼', 'bad', 'Record « Tout ce qui flotte » : cours probablement plus bas dans un mois. Une tendance, pas une promesse.'],
};
export function marketTrendTag(state, cid, p, g) {
  const T = seesTrends(state, cid) ? MARKET_TREND[marketTrend(state, p, g)] : null;
  return T ? h('span.tag.trend', { class: T[1], title: T[2] }, T[0]) : null;
}

// Portrait d'équipage à contre-jour (tools/icons/crew.mjs), en grand à gauche d'une carte : en ligne, la silhouette
// ne se lit pas. Cartes des spécialités et du capitaine (onglet Équipage), conseil des vieux briscards.
export const crewPic = (icon) => h('span.crew-pic', { 'aria-hidden': 'true' }, icon);

// Le conseil des vieux briscards : niveau 1, la meilleure affaire à portée ; niveau 2, les 3 ports d'achat les
// plus proches pour chaque appel d'offres (et « Préparer » sur les cartes d'appel d'offres, ui/opps.js) ; niveau 3, la tendance du cours à l'arrivée pour une affaire de négoce
// (les chiffres restent ceux d'aujourd'hui ; un appel d'offres a son prix fixe).
export function briscardCard(app, ship) {
  const { state, ctx } = app;
  const r = rank(ship, 'briscard');
  if (!r || ship.owner !== app.ui.activeCompany || ship.status !== 'port' || ship.cargo || ship.dark) return null;
  const best = bestOpportunity(state, ctx, ship);
  const tab = best?.kind === 'contract' ? 'contrats' : 'negoce';
  const parts = [
    h('div.card-title', [h('span', 'Le conseil des vieux briscards'), gradeEl(r, { max: MAX_RANK, title: `Niveau ${r} sur ${MAX_RANK}` })]),
    best
      ? h('div.card-sub', [h('span', 'Meilleure affaire à portée :'), ' ', ...oppLine(best), best.kind === 'trade' ? ' ' : null, best.kind === 'trade' ? trendTag(state, ship, best.to, best.good, best.qty, best.days) : null, ' ',
        h('button.btn.small.ghost', { onclick: () => goTo(app, ship, best.port, tab) }, best.port === ship.port ? 'Voir' : 'Y aller')])
      : h('div.card-sub.muted', 'Rien de rentable à portée pour l\'instant.'),
  ];
  if (r >= PREP_RANK) {
    const leads = tenderLeads(state, ctx, ship);
    for (const L of leads) {
      const t = L.tender;
      parts.push(h('div.card-sub.intel-tender', [h('span.tag.good', '📣'), ' ',
        h('span', `${portName(t.port)} achète ${goodName(t.good)} à ${money(t.unit)}/t jusqu'au ${date(t.until, true)}`), ' ',
        h('span.muted', `(${tonnes(L.room)} encore libres)`), embargoTag(t.port) ? ' ' : null, embargoTag(t.port)]));
      if (!L.sources.length) parts.push(h('div.card-sub.muted.intel-row', 'Aucun port d\'achat à portée avant la date limite.'));
      L.sources.forEach((s, i) => parts.push(h('div.intel-row', [
        h('span.grow', [`${i + 1}. `, h('b', portName(s.port)), embargoTag(s.port) ? ' ' : null, embargoTag(s.port), ` · ${money(s.unit)}/t · ${s.toSource < 0.05 ? days(s.days) : `${days(s.toSource)} + ${days(s.days - s.toSource)}`} · `, h('span', 'marge'), ' ', h('b.pos', `${money(s.marginPerT)}/t`)]),
        h('button.btn.small.ghost', { onclick: () => { prepFocus(app, ship, t, s); goTo(app, ship, s.port, 'negoce'); } }, s.port === ship.port ? 'Acheter' : 'Y aller'),
      ])));
    }
    if (!leads.length) parts.push(h('div.card-sub.muted', 'Aucun appel d\'offres que ce navire puisse servir.'));
  }
  if (r < MAX_RANK) parts.push(h('div.card-sub.muted', r === 1 ? 'Au niveau 2 : où acheter pour chaque appel d\'offres, et le bouton « Préparer » sur leurs cartes.' : 'Au niveau 3 : l\'équipage sent la tendance des cours. Niveau 4 d\'équipage débloqué.'));
  return h('div.card.intel', [crewPic(SKILLS.briscard.icon), h('div.card-main', parts)]);
}

// Ce que rapporte chaque destination, selon l'équipage : rien de plus que le nombre de contrats (équipage de base),
// le meilleur fret arrondi (confirmé), le bénéfice par jour exact, trajet à vide compris (chevronné et au-delà).
// Renvoie une fonction (port, contrats pour ce navire) → élément à ajouter à la ligne, ou null.
export function destPayInfo(app, ship) {
  const { state, ctx } = app;
  const info = CREW_LEVELS[ship.crew || 0]?.info ?? 0;
  if (!info || ship.cargo || ship.dark) return { info, tag: () => null };
  if (info === 1) {
    const round = (v) => { const k = 10 ** Math.max(4, Math.floor(Math.log10(Math.max(1, v))) - 1); return Math.round(v / k) * k; };
    return { info, tag: (p, fit) => (fit.length ? h('span.tag.good', { title: 'Meilleur fret parmi les contrats pour ce navire, estimé par vos officiers.' }, `≈ ${money(round(Math.max(...fit.map((c) => c.pay))))}`) : null) };
  }
  const bestAt = new Map();
  for (const o of contractOffers(state, ctx, ship)) if (!bestAt.has(o.port)) bestAt.set(o.port, o);
  return {
    info,
    tag: (p) => {
      const o = bestAt.get(p);
      return o ? h('span.tag', { class: o.perDay > 0 ? 'good' : 'bad', title: 'Bénéfice par jour du meilleur contrat pour ce navire, trajet à vide compris.' }, `${money(o.perDay, true)}/j`) : null;
    },
  };
}

// ---------- Conseils des mécaniciens et des spécialistes de l'entretien (sim/advice.js) ----------
// Une carte sous la pompe et une en tête des réparations (choix du propriétaire, 2026-12-04), au portrait de la
// spécialité ; le bouton conseillé porte la pastille « conseillé » (fuelPick), le carnet d'avaries coche d'avance ce
// qui presse (ui/logbook.js). Verdict : vert pour une bonne affaire, ambre pour « cher » ou « mieux ailleurs », rouge
// quand l'état presse.
const pctGap = (x) => pctOf(Math.max(0.01, Math.abs(x)));
const tone = (g) => (g >= 4 ? 'pos' : g <= 2 ? 'warn-text' : null);
export const advisedTag = () => h('span.tag.good', 'conseillé');
const tipCard = (icon, parts) => h('div.card.intel.tip', [crewPic(icon), h('div.card-main', parts)]);
const nextLevel = (ship, id, text) => (rank(ship, id) < MAX_RANK ? h('div.card-sub.muted', text) : null);

function fuelWords(a) {
  if (a.full) return 'Soutes pleines.';
  if (a.grade === 5) return 'Très bon plein ici : faites le plein.';
  if (a.grade === 4) return 'Bon plein ici : faites le plein.';
  if (a.grade === 3) return 'Prix dans la moyenne : prenez ce qu\'il faut.';
  if (a.grade === 2) return a.to ? `Cher ici : juste assez pour ${portName(a.to)}.` : 'Cher ici : juste assez pour l\'étape.';
  return a.to ? `Très cher ici : juste assez pour ${portName(a.to)}.` : 'Très cher ici : juste assez pour l\'étape.';
}
// Pourquoi : l'écart avec la destination à l'arrivée, ou avec les ports à portée (phrases entières, pour la traduction).
function fuelWhy(a) {
  const p = pctGap(a.gap), same = Math.abs(a.gap) < 0.01;
  if (a.to) {
    const port = portName(a.to);
    return same ? `Même prix qu'à ${port} à l'arrivée.` : a.gap > 0 ? `≈ ${p} moins cher qu'à ${port} à l'arrivée.` : `≈ ${p} plus cher qu'à ${port} à l'arrivée.`;
  }
  return same ? 'Même prix que dans les ports à portée.' : a.gap > 0 ? `≈ ${p} moins cher que dans les ports à portée.` : `≈ ${p} plus cher que dans les ports à portée.`;
}
const FUEL_TREND = { up: 'Cours mondial ▲ probablement en hausse.', down: 'Cours mondial ▼ probablement en baisse.', flat: 'Cours mondial ■ stable.' };
// Mécaniciens experts : verdict, raison (écart avec la destination ou les ports à portée, cours mondial), et au
// niveau 3 la case du plein automatique.
export function fuelTipCard(app, ship, a) {
  if (!a) return null;
  return tipCard(SKILLS.mecanique.icon, [
    h('div.card-title', 'Vos mécaniciens'),
    h('div.card-sub', h('b', { class: a.full ? null : tone(a.grade) }, fuelWords(a))),
    h('div.card-sub.muted', [h('span', fuelWhy(a)), ' ', h('span', FUEL_TREND[a.trend])]),
    fuelDealOpen(ship)
      ? h('label.check', [h('input', { type: 'checkbox', checked: !!ship.fuelDeal, onchange: (e) => app.act(() => setFuelDeal(app.state, ship.id, e.target.checked)) }),
        ' Plein complet automatique au départ quand c\'est une bonne affaire'])
      : nextLevel(ship, 'mecanique', 'Au niveau 3 : plein complet automatique au départ quand c\'est une bonne affaire.'),
  ]);
}
// La petite pompe de l'onglet Escale (choix du propriétaire, 2026-12-19) : le verdict sur une ligne, la raison au survol,
// et au niveau 3 la case du plein automatique au bout de la ligne.
export function fuelTipShort(app, ship, a) {
  if (!a || (a.full && !fuelDealOpen(ship))) return null;
  const more = fuelDealOpen(ship) ? '' : ' Au niveau 3 : plein complet automatique au départ quand c\'est une bonne affaire.';
  return h('div.tip-line', [
    h('span.crew-pic.small', { 'aria-hidden': 'true' }, SKILLS.mecanique.icon),
    h('span.grow', { title: `${fuelWhy(a)} ${FUEL_TREND[a.trend]}${more}` }, [h('span.muted', 'Vos mécaniciens : '), h('b', { class: a.full ? null : tone(a.grade) }, fuelWords(a))]),
    fuelDealOpen(ship) ? h('label.check', { title: 'Plein complet automatique au départ quand c\'est une bonne affaire' }, [h('input', { type: 'checkbox', checked: !!ship.fuelDeal, onchange: (e) => app.act(() => setFuelDeal(app.state, ship.id, e.target.checked)) }), ' Plein auto']) : null,
  ]);
}
// Le bouton de la pompe à marquer : le plein quand c'est une bonne affaire, juste l'étape (ou le plus petit) sinon.
export function fuelPick(a, fills) {
  if (!a || a.full || a.grade === 3) return -1;
  if (a.grade >= 4) return fills.findIndex((x) => x.full);
  const leg = fills.findIndex((x) => x.leg);
  return leg >= 0 ? leg : 0;
}

const YARD = { 1: 'petit chantier (ni la coque, ni les grosses pannes)', 2: 'chantier moyen', 3: 'grand chantier' };
function repairWords(a) {
  if (a.urgent) return [`Réparez ici les avaries cochées avant ${portName(a.urgent.port)}.`, 'neg'];
  if (a.grade == null) return [a.yards.length ? 'Pas de chantier ici.' : 'Pas de chantier ici, ni à portée.', null];
  if (a.grade === 5) return ['Le meilleur chantier à portée : réparez ici.', 'pos'];
  if (a.grade === 4) return ['Bon endroit pour réparer.', 'pos'];
  if (a.grade === 2) return ['Mieux ailleurs, si l\'état le permet.', 'warn-text'];
  return [a.size === 1 ? 'Bien mieux ailleurs : petit chantier, cher, qui ne touche pas à la coque.' : 'Bien mieux ailleurs.', 'warn-text'];
}
// Spécialistes de l'entretien : verdict sur le chantier d'ici, tendance des prix des chantiers, et où réparer au mieux
// (aussi quand le port n'a pas de chantier), chaque chantier avec son bouton « Y aller ».
export function repairTipCard(app, ship, a) {
  if (!a) return null;
  const head = h('div.card-title', 'Vos spécialistes de l\'entretien');
  const fast = nextLevel(ship, 'entretien', `Au niveau 3 : réparations faites en ${FAST_REPAIR_HOURS} h.`);
  if (a.warranty) return tipCard(SKILLS.entretien.icon, [head, h('div.card-sub', h('b.pos', `Sous garantie jusqu'au ${date(a.warranty, true)} : réparations gratuites, ici ou ailleurs.`)), fast]);
  const [words, cls] = repairWords(a);
  const parts = [head, h('div.card-sub', h('b', { class: cls }, words))];
  if (a.urgent) parts.push(h('div.card-sub.muted', a.urgent.why === 'insurance' ? `Sinon, il arrive sous ${SEAWORTHY} % : plus assuré.` : 'Sinon, immobilisé s\'il est inspecté à l\'arrivée.'));
  if (a.trend !== 'flat') parts.push(h('div.card-sub.muted', a.trend === 'up' ? 'Prix des chantiers ▲ probablement plus hauts dans un mois.' : 'Prix des chantiers ▼ probablement plus bas dans un mois.'));
  if (a.yards.length && (a.grade == null || a.grade <= 2)) {
    parts.push(h('div.card-sub', a.urgent ? 'Le reste, au mieux :' : 'Où réparer au mieux :'));
    a.yards.forEach((y, i) => parts.push(h('div.intel-row', [
      h('span.grow', [`${i + 1}. `, h('b', portName(y.port)), ' · ', h('span', YARD[y.size]), ' · ',
        y.saving != null ? h('b.pos', `≈ ${money(y.saving)} de moins`) : h('span', `≈ ${money(y.cost)} jusqu'à ${y.to} %`), ' · ',
        h('span', a.dest ? (y.onWay ? 'sur la route' : `${days(y.detourDays)} de détour`) : `à ${days(y.detourDays)} de mer`),
        y.safe ? null : ' · ', y.safe ? null : h('span.warn-text', { title: `Il y arriverait sous ${SEAWORTHY} % (plus assuré), ou sous le seuil des inspections avec une avarie 🏛.` }, 'arrivée risquée')]),
      h('button.btn.small.ghost', { onclick: () => goTo(app, ship, y.port, 'escale') }, 'Y aller'),
    ])));
  }
  parts.push(fast);
  return tipCard(SKILLS.entretien.icon, parts);
}

// Onglet Appareiller, destination choisie : une ligne sous celle du fuel. Moins cher ici, le plein en un clic (ou ce
// que fera le plein automatique) ; plus cher ici, le plein automatique de l'étape suffit.
export function fuelTipLine(app, ship, a) {
  if (!a?.to || a.grade === 3 || a.full) return null;
  if (a.grade <= 2) return h('div.card-sub.muted', `Vos mécaniciens : ≈ ${pctGap(a.gap)} moins cher à ${portName(a.to)}, le plein automatique de l'étape suffit.`);
  const head = h('span.pos', `Vos mécaniciens : ≈ ${pctGap(a.gap)} moins cher ici qu'à ${portName(a.to)}.`);
  if (fuelDealOn(ship)) return h('div.card-sub', [head, ' ', h('span', 'Plein complet automatique au départ.')]);
  const want = tankOf(ship) - ship.fuel;
  return h('div.card-sub', [head, ' ', h('button.chip', { onclick: () => app.act(() => buyFuel(app.state, ship.id, want), { sound: 'fuel' }) },
    [`Faire le plein · ${tonnes(want)} · ${money(want * fuelPrice(app.state, ship.port, ship))}`, ' ', advisedTag()])]);
}
