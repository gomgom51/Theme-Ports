// Renseignements sur la fiche du navire : le conseil des vieux briscards (spécialité d'équipage) et ce que
// rapporte chaque destination, chiffré selon le niveau de l'équipage. Estimations : sim/intel.js.
import { GOODS } from '../data/goods.js';
import { CREW_LEVELS } from '../data/ships.js';
import { portName } from '../sim/core.js';
import { rank, MAX_RANK, SKILLS } from '../sim/crew.js';
import { bestOpportunity, tenderLeads, contractOffers } from '../sim/intel.js';
import { sellTrend } from '../sim/trade.js';
import { isEmbargoed } from '../sim/shady.js';
import { h, money, tonnes, date, days } from './dom.js';
import { gradeEl } from './grade.js';

const goodName = (g) => GOODS[g].name.toLowerCase();
// Même tampon que l'onglet Négoce : commercer avec un pays sous embargo marque le navire (règle n° 1).
const embargoTag = (...ports) => (ports.some((p) => p && isEmbargoed(p)) ? h('span.tag.warn', { title: 'Pays sous embargo : y commercer marque le navire un an (amendes possibles dans les pays qui appliquent les sanctions).' }, '⚖ embargo') : null);

// Cap sur un port : depuis le port même, l'onglet utile ; sinon la destination est préréglée au départ.
function goTo(app, ship, port, tab) {
  if (port === ship.port) { app.openTab(tab); return; }
  app.form.dest[ship.id] = port;
  app.openTab('depart');
}

function oppLine(o) {
  const head = o.kind === 'contract'
    ? (o.contract.golden ? h('span.tag.good', '★ affaire en or') : h('span.tag', 'contrat'))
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
export const hasFlair = (ship) => rank(ship, 'briscard') >= MAX_RANK;
const TREND = {
  up: ['▲', 'good', '▲ probablement plus haut à l\'arrivée', 'Vos vieux briscards sentent la tendance : cours probablement plus haut à l\'arrivée. Une tendance, pas une promesse.'],
  flat: ['■', '', '■ probablement stable d\'ici l\'arrivée', 'Vos vieux briscards sentent la tendance : cours probablement stable d\'ici l\'arrivée. Une tendance, pas une promesse.'],
  down: ['▼', 'bad', '▼ probablement plus bas à l\'arrivée', 'Vos vieux briscards sentent la tendance : cours probablement plus bas à l\'arrivée. Une tendance, pas une promesse.'],
};
export function trendTag(state, ship, p, g, qty, nDays, words = false) {
  if (!hasFlair(ship) || !(qty > 0)) return null;
  const k = sellTrend(state, p, g, qty, nDays, ship.id);
  if (k === 'fixed') return null; // appel d'offres servi à temps : prix fixe, le 📣 le dit déjà
  if (k === 'flat' && !words) return null; // rangée compacte : seules ▲ et ▼ s'affichent, « stable » se dit en toutes lettres
  const [icon, cls, text, title] = TREND[k];
  return h('span.tag.trend', { class: cls, title }, words ? text : icon);
}

// Portrait d'équipage à contre-jour (tools/icons/crew.mjs), en grand à gauche d'une carte : en ligne, la silhouette
// ne se lit pas. Cartes des spécialités et du capitaine (onglet Équipage), conseil des vieux briscards.
export const crewPic = (icon) => h('span.crew-pic', { 'aria-hidden': 'true' }, icon);

// Le conseil des vieux briscards : niveau 1, la meilleure affaire à portée ; niveau 2, les 3 ports d'achat les
// plus proches pour chaque appel d'offres ; niveau 3, la tendance du cours à l'arrivée pour une affaire de négoce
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
  if (r >= 2) {
    const leads = tenderLeads(state, ctx, ship);
    for (const L of leads) {
      const t = L.tender;
      parts.push(h('div.card-sub.intel-tender', [h('span.tag.good', '📣'), ' ',
        h('span', `${portName(t.port)} achète ${goodName(t.good)} à ${money(t.unit)}/t jusqu'au ${date(t.until, true)}`), ' ',
        h('span.muted', `(${tonnes(L.room)} encore libres)`), embargoTag(t.port) ? ' ' : null, embargoTag(t.port)]));
      if (!L.sources.length) parts.push(h('div.card-sub.muted.intel-row', 'Aucun port d\'achat à portée avant la date limite.'));
      L.sources.forEach((s, i) => parts.push(h('div.intel-row', [
        h('span.grow', [`${i + 1}. `, h('b', portName(s.port)), embargoTag(s.port) ? ' ' : null, embargoTag(s.port), ` · ${money(s.unit)}/t · ${s.toSource < 0.05 ? days(s.days) : `${days(s.toSource)} + ${days(s.days - s.toSource)}`} · `, h('span', 'marge'), ' ', h('b.pos', `${money(s.marginPerT)}/t`)]),
        h('button.btn.small.ghost', { onclick: () => goTo(app, ship, s.port, 'negoce') }, s.port === ship.port ? 'Acheter' : 'Y aller'),
      ])));
    }
    if (!leads.length) parts.push(h('div.card-sub.muted', 'Aucun appel d\'offres que ce navire puisse servir.'));
  }
  if (r < MAX_RANK) parts.push(h('div.card-sub.muted', r === 1 ? 'Au niveau 2 : où acheter pour chaque appel d\'offres.' : 'Au niveau 3 : l\'équipage sent la tendance des cours. Niveau 4 d\'équipage débloqué.'));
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
