// Une page par victoire (icônes de l'écran principal) : où en est chaque compagnie sur ce chemin,
// et ce qui s'y rattache (hauts faits, records, méfaits ; concurrents et classement dans panels.js).
import { h, date, money, num, pctOf, dec, confirmBox, oddsText } from './dom.js';
import { logoBadge } from './logos.js';
import { tr } from '../i18n.js';
import { VICTORY, VICTORY_INFO, victoryOn, victoryProgress, roadPct, shadowLead, shadowReady, shadowFrozen, legendFrozen, repGraceLeft, levelOf } from '../sim/victory.js';
import { closeness } from '../sim/closeness.js';
import { DEEDS, DEED_IDS, RECORDS, RECORD_IDS, EVIL, EVIL_IDS, HONOURS, deedCount, recordHolder, hon, armadaTrack, moralCredit, MORAL, honoursHeld, IMAGE, doublesNote, firstsNote, recordCount } from '../sim/honours.js';
import { repCap, TRUST, creditLimit, netWorth, imageValue, infamyTotal } from '../sim/core.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { honourSVG, deedIcon } from './trophyart.js';
import { BLACKLIST } from '../sim/shadow.js';
import { ORDER, COUNCIL, shadyWeight, orderOf } from '../sim/order.js';
import { darkPorts } from '../sim/dark.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { DARK_FLAGS, starIn, familyIn } from '../sim/mafia.js';
import { flagEl } from './flags.js';
import { boardLines, listLine } from './dark.js';
import { perkChips } from './mafia.js';
import { honourWarLine } from './warroom.js';
import { TAKEOVER, BREAK, canTakeover, canBreak, takeoverPrice, takeoverOdds, sizeRatio, overLimit, breakOf, pendingBid } from '../sim/takeover.js';
import { FAMILY, FAMILY_MOVES, FAMILY_IDS, familyCheck, buyFamily, councilAhead } from '../sim/family.js';
import { councilNextAt, seatOf } from '../sim/council.js';

const D = 24;
const badge = (c, size = 26) => h('span.badge-wrap', { html: logoBadge(c.logo, c.color, size) });
const bar = (f) => h('span.vic-bar', [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%` } })]);

// ---------- Victoires ----------
// Bouton vers le guide complet (toutes les victoires, hauts faits, trophées et méfaits, et leurs conditions).
const codexLink = (app, tab) => h('button.btn.small.codex-link', { onclick: () => app.open('codex', null, tab) }, '📖 Toutes les victoires, hauts faits, trophées et méfaits');
// Victoire active (ou déjà gagnée par quelqu'un : on garde l'affichage, sans nouvelle victoire possible).
const shownOn = (state, kind) => victoryOn(state, kind) || (state.victoryClaimed && (state.settings.victories?.[kind] ?? true));

// La barre d'un chemin : un repère là où commence la dernière ligne droite (sim/closeness.js, l'alerte à 75 %).
const roadBar = (f) => h('span.vic-bar.vic-road', { class: f >= VICTORY.alerts[1] ? 'hot' : f >= VICTORY.alerts[0] ? 'warm' : '', title: `À ${pctOf(VICTORY.alerts[0])}, tout est prêt : la dernière ligne droite commence.` }, [
  h('span', { style: { width: `${roadPct(f)}%` } }), h('i.vic-mark', { style: { left: `${VICTORY.alerts[0] * 100}%` } })]);
// Ce qui manque à une compagnie sur ce chemin, en morceaux courts (chacun se traduit seul).
const count = (n, one, many) => (n <= 0 ? null : n === 1 ? one : many(n));
function missing(state, c, kind) {
  const V = VICTORY;
  if (kind === 'reputation') return [levelOf(c) < V.repLevel ? `le niveau ${V.repLevel + 1}` : null,
    count(V.repDeeds - deedCount(c), 'un haut fait', (n) => `${n} hauts faits`),
    c.repHold ? null : count(Math.ceil(100 - c.reputation), 'un point de réputation', (n) => `${n} points de réputation`)];
  if (kind === 'legend') {
    const n = V.legendRecords - recordCount(state, c.id); // cinq records : roadLine dit que le compte à rebours attend la preuve
    return [count(n, 'un record', (k) => `${k} records`), n > 0 && legendFrozen(state, c) ? 'la preuve d\'un record contesté' : null];
  }
  if (kind === 'shadow') return [c.blacklisted ? null : 'la liste noire',
    count(DARK_FLAGS.length - familyIn(c).length, '✮4 dans un pays', (n) => `✮4 dans ${n} pays`),
    orderOf(state) > V.shadowOrder ? `l'ordre des mers à ${V.shadowOrder} (aujourd'hui ${Math.round(orderOf(state))})` : null];
  return closeness(state, c, kind)?.stuck?.why === 'level' ? [`le niveau ${TAKEOVER.minLevel + 1}`] : [];
}
// « Seul maître à bord » : le prochain concurrent à sortir, et ce qui retient la compagnie (sim/closeness.js stuckOn).
const NEXT_RIVAL = {
  list: () => 'Sur la liste noire, une compagnie ne rachète ni ne brise personne.',
  pacifist: () => 'Cette compagnie ne rachète pas ses concurrents.',
  size: (n, x) => `Doit encore distancer ${n} : ${dec(x.ratio, 1)} fois sa taille, il en faut ${dec(TAKEOVER.size, 1)}.`,
  never: (n) => `${n} : ses actionnaires refuseraient même la plus forte offre.`,
  board: (n) => `Doit obtenir de son conseil une tentative de rachat pour viser ${n}.`,
  wait: (n, x) => `Nouvelle offre possible sur ${n} le ${date(x.until, true)}.`,
  cash: (n) => `Doit mettre de côté de quoi racheter ${n}.`,
  ready: (n) => `Peut faire une offre sur ${n}.`,
  offer: (n, x) => `Offre sur ${n} : ses actionnaires votent le ${date(x.until, true)}.`,
  claim: (n, x) => `Créance sur ${n} : échéance le ${date(x.until, true)}.`,
};
// La phrase sous la barre : ce qui attend (un compte à rebours arrêté), sinon ce qui manque, sinon la date de la victoire
// (le compte à rebours court : elle est sûre si rien ne l'arrête).
function roadLine(state, c, kind, p) {
  if (kind === 'reputation' && c.repHold && c.doubt) return 'Compte à rebours en attente : réputation à ramener à 100.';
  if (kind === 'reputation' && repGraceLeft(state, c) != null) return `Réputation à ramener à 100 d'ici ${repGraceLeft(state, c)} j, sinon le compte à rebours repart de zéro.`;
  if (kind === 'shadow' && state.shadowHold && c.blacklisted && shadowFrozen(c)) return 'Compte à rebours en attente : une étoile de gang à regagner.';
  const miss = missing(state, c, kind).filter(Boolean);
  if (miss.length) return ['Il manque : ', ...miss.flatMap((m, i) => [i ? ', ' : null, h('span', m)])];
  if (kind === 'legend' && legendFrozen(state, c)) return 'Compte à rebours en attente : la preuve d\'un record contesté.';
  const x = kind === 'domination' ? closeness(state, c, kind)?.stuck : null;
  if (x) return NEXT_RIVAL[x.why](state.companies[x.id]?.name, x);
  if (p.eta == null) return kind === 'shadow' && shadowReady(c) && state.shadowHold ? 'Une autre compagnie tire plus fort sur l\'ordre des mers : la victoire serait la sienne.' : null;
  const end = state.settings.duration ? state.settings.duration * 365 * D : Infinity, on = state.t + p.eta * D;
  return on > end ? 'Son compte à rebours finirait après la fin de la partie.' : `Victoire le ${date(on, true)} si rien ne l'arrête.`;
}
// Le détail de chaque étape, au survol (choix du propriétaire 2026-12-22 : moins de chiffres sur la page).
const partsTip = (p) => p.parts.map((x) => `${x.frac >= 1 ? '✓ ' : ''}${tr(x.label)} : ${[x.text].flat().filter(Boolean).map((t) => tr(t)).join('')}`).join('\n');
// Onglet « La course » d'une victoire : où en est chaque compagnie sur ce chemin.
export function raceTab(app, kind) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const years = state.settings.duration;
  const info = VICTORY_INFO[kind];
  const on = shownOn(state, kind);
  const box = h('div.victories');
  box.append(codexLink(app, 'victoires'));
  const end = years ? `Fin de partie le ${date(years * 365 * D, true)} : sans victoire, la plus grande valeur nette gagne.` : 'Partie sans limite de temps : seule une victoire la termine.';
  if (state.victoryClaimed) {
    box.append(h('p.vic-claimed', 'Une victoire a déjà été remportée dans cette partie : elle continue librement, sans nouvelle victoire.'));
  } else {
    box.append(h('p.muted', { title: `Chacun voit où en sont les autres ; tout le monde est prévenu quand une compagnie atteint ${pctOf(VICTORY.alerts[0])} puis ${pctOf(VICTORY.alerts[1])} d'une victoire.` }, end));
  }
  const card = h('div.vic-card', { class: on ? '' : 'off' }, [
    h('div.vic-head', [h('span.vic-icon', info.icon), h('div.grow', [h('b', info.name), h('div.small.muted', info.text)]), on ? null : h('span.tag', 'désactivée')]),
  ]);
  if (on) {
    const rows = state.companies.map((c) => ({ c, p: victoryProgress(state, c, kind) }))
      .filter((x) => !x.c.bankrupt)
      .sort((a, b) => b.p.frac - a.p.frac);
    card.append(h('div.vic-rows', rows.map(({ c, p }) => h('div.vic-row', { class: c.id === me ? 'mine' : '' }, [
      badge(c, 24),
      h('div.grow', [
        h('div.vic-line', [h('b.nm', { 'data-no-tr': '' }, c.name), h('span.vic-pct', pctOf(roadPct(p.frac) / 100))]),
        roadBar(p.frac),
        p.won || state.victoryClaimed ? null : h('div.vic-miss', { title: partsTip(p) }, roadLine(state, c, kind, p)),
      ]),
    ]))));
    // Une ligne chacune ; la règle complète au survol.
    if (kind === 'reputation') card.append(h('p.small.muted', { title: `Réputation ordinaire plafonnée à 95 ; chacun des cinq premiers hauts faits (onglet Hauts faits) relève le plafond d'un point, jusqu'à 100, et la cible de votre confiance de ${TRUST.deed} points. Niveau ${VICTORY.repLevel + 1} : ${OFFICE_TIERS[VICTORY.repLevel].name.toLowerCase()} (${money(OFFICE_TIERS[VICTORY.repLevel].min)} de valeur nette, un niveau atteint est acquis). Une fois 100 atteint, le compte à rebours de ${VICTORY.repHoldDays} jours démarre ; retombée sous 100 (retards, scandale, dénigrement), votre réputation a ${VICTORY.repHoldGrace} jours pour y revenir, sinon il repart de zéro. Au conseil maritime, le siège qui tient peut se faire soutenir à son tour de l'année : ${COUNCIL.backBoost} points de plus pour la tenue pendant ${COUNCIL.backDays} jours.` },
      `Plafond 95, +1 par haut fait · niveau ${VICTORY.repLevel + 1} · puis tenir ${VICTORY.repHoldDays} jours à 100 (${VICTORY.repHoldGrace} jours pour y revenir).`));
    if (kind === 'legend') card.append(h('p.small.muted', { title: `${countTip()} ${doublesNote()} ${firstsNote()} Cinq records, puis les garder ${Math.round(VICTORY.legendHoldDays / 30)} mois : tout le monde est prévenu au départ du compte à rebours, qui repart de zéro si un record est perdu.` },
      `Faire plus que le détenteur lui prend un record, sauf une collection · puis tenir ${Math.round(VICTORY.legendHoldDays / 30)} mois.`));
    if (kind === 'shadow') card.append(h('p.small.muted', { title: `La liste noire tombe quand l'infamie atteint son maximum (affaires noires) : vous serez prévenu avant de franchir la ligne. Une compagnie de la liste noire ne rachète plus personne ; rachetée, elle est démantelée. Chaque gang vous donne une étoile de confiance (✮1 à ✮4) : colis, services puis affaires noires de sa ville ; une affaire trouvée par la douane en fait perdre une. L'ordre des mers baisse avec chaque affaire noire, colis, mois sur la liste, méfait et grosse affaire ; il remonte avec les aides d'urgence, les dénonciations, les hauts faits, les compagnies très respectées, le conseil maritime, et chaque mois tout seul vers ${ORDER.rest}. Tout le monde est prévenu à ${ORDER.low[0]} et à ${ORDER.low[1]}. Sur la liste noire et ✮4 dans les quatre pays, les coups de la famille (plus bas) coupent pour six mois les dénonciations, les mesures du conseil ou les tuyaux à la douane.` }, `✮4 dans les quatre pays, puis l'ordre des mers à ${VICTORY.shadowOrder} tenu ${Math.round(VICTORY.shadowHoldDays / 30)} mois : les compagnies honnêtes le font remonter, et il remonte seul chaque mois.`));
  } else {
    box.append(h('p.small.muted', 'Cette victoire est désactivée pour cette partie, mais ses autres onglets restent utiles.'));
  }
  box.append(card);
  if (kind === 'domination' && on) box.append(rivalTable(state, state.companies[me]));
  if (kind === 'shadow') box.append(shadowStatus(app, state, state.companies[me]));
  return box;
}
// Vos concurrents (« Seul maître à bord », racheter ou briser : choix du propriétaire 2026-12-20, à la place du tableau des
// mers) : pour chacun, s'il se rachète, se brise ou est à l'abri aujourd'hui, et pourquoi ; votre taille face à la sienne,
// sa dette face à sa limite de crédit. Les offres et les créances se font dans l'onglet Classement (ui/rivals.js).
const times = (x) => `×${dec(Math.max(0, x), 1)}`;
function outText(state, r) {
  const A = r.absorbed, by = A ? state.companies[A.by]?.name : null;
  if (!A) return 'en faillite';
  if (A.dismantled) return `démantelée par ${by}`;
  if (A.broken) return `brisée par ${by}`;
  return `rachetée par ${by}`;
}
const footTip = () => `Les offres et les créances : onglet Classement. Une compagnie brisée a ${BREAK.graceDays} jours pour ramener sa dette sous sa limite ; celle de la liste noire est démantelée.`;
function rivalTable(state, me) {
  const T = TAKEOVER, rivals = state.companies.filter((c) => c.id !== me.id);
  const out = rivals.filter((c) => c.bankrupt).length;
  const rows = rivals.map((r) => {
    if (r.bankrupt) return h('div.rv-row.out', [badge(r, 20), h('b.rv-name', { 'data-no-tr': '' }, r.name), h('span.rv-tag.out', '✓ éliminée'), h('span.rv-why', outText(state, r))]);
    const buy = canTakeover(state, me.id, r.id), brk = canBreak(state, me.id, r.id);
    const limit = creditLimit(state, r), debt = r.debt || 0, over = overLimit(state, r), claim = breakOf(state, r.id), bid = pendingBid(state, r.id);
    let tag, cls, why, tip = null;
    if (claim) { tag = 'créance'; cls = 'break'; why = claim.by === me.id ? `Votre créance : échéance le ${date(claim.until, true)}, si sa dette reste au-dessus de sa limite.` : `Créance de ${state.companies[claim.by].name} : échéance le ${date(claim.until, true)}.`; }
    else if (bid) { tag = 'offre'; cls = 'buy'; why = bid.by === me.id ? `Votre offre : ses actionnaires votent le ${date(bid.until, true)}.` : `Offre de ${state.companies[bid.by].name} : ses actionnaires votent le ${date(bid.until, true)}.`; }
    // Une ligne courte par concurrent ; la phrase entière au survol (revue du design, 2026-12-20 : le moins de texte possible).
    else if (brk.ok) { tag = 'à briser'; cls = 'break'; why = `${money(brk.price)}, sans vote, dettes reprises`; tip = `Sa dette dépasse sa limite de crédit, et vous avez le plus dépensé contre elle : sans vote, pour ${money(brk.price)}, dettes reprises.`; }
    else if (buy.ok) {
      const lo = money(takeoverPrice(state, r, me, T.offerMin)), hi = money(takeoverPrice(state, r, me, T.offerMax));
      const pLo = oddsText(takeoverOdds(state, me, r, T.offerMin).p), pHi = oddsText(takeoverOdds(state, me, r, T.offerMax).p);
      tag = 'rachetable'; cls = 'buy'; why = `${lo} à ${hi} · vote ${pLo} à ${pHi}`; tip = `De ${lo} à ${hi} ; ses actionnaires vendraient : ${pLo} à ${pHi}.`;
    }
    else { tag = 'à l\'abri'; cls = 'safe'; why = over ? brk.why : buy.why; }
    return h('div.rv-row', { class: cls }, [
      badge(r, 20), h('b.rv-name', [h('span', { 'data-no-tr': '' }, r.name),
        r.blacklisted ? h('span.rv-bl', { title: 'Sur la liste noire : rachetée ou brisée, elle serait démantelée (onglet Classement : ce que vous en tireriez).' }, ' ⛔') : null]),
      h('span.rv-tag', { class: cls }, tag),
      h('span.rv-why', tip ? { title: tip } : {}, why),
      h('span.rv-size', { title: `Votre valeur nette (${money(netWorth(state, me.id))}) face à la sienne (${money(netWorth(state, r.id))}) : un rachat demande ${times(T.size)}.` }, `vous ${times(sizeRatio(state, me, r))}`),
      h('span.rv-debt', { class: over ? 'over' : '', title: `Sa dette (${money(debt)}) face à sa limite de crédit (${money(limit)}) : au-delà, celui qui a le plus dépensé contre elle en un an peut la briser.` }, `dette ${pctOf(debt / Math.max(1, limit))}`),
    ]);
  });
  return h('div.vic-card.rv-table', [
    h('div.rv-title', [h('b', { title: VICTORY_INFO.domination.text }, 'Vos concurrents'), h('span.small.muted', { title: footTip() }, `${out} / ${rivals.length} éliminés`)]),
    ...rows,
  ]);
}
// Où en est votre compagnie côté ombre : infamie (plafond des notes), liste noire, et la route entière (choix du
// propriétaire, 2026-12-09 : une page pour tout le chemin) : les quatre pays, l'étoile de chaque gang et ses avantages ; les
// ports noirs s'allument sur la carte tant que la page est ouverte (victoryPanel, mapPorts).
function shadowStatus(app, state, c) {
  const inf = Math.floor(c.infamy || 0);
  const lead = shadowLead(state, c), w = shadyWeight(state, c.id);
  return h('div.vic-shadow-status', [
    h('h3', 'La route de l\'ombre'),
    h('p.small', [`Votre traction sur l'ordre des mers (${ORDER.pullMonths} mois) : ${lead.text}.`, ' ', listLine(c)]),
    // Poids de la répétition (sim/order.js, choix du propriétaire 2026-12-09) : la prochaine affaire pèsera un cran de plus.
    h('p.small', { title: `Une affaire de l'ombre fait descendre l'ordre des mers d'autant plus que vous les enchaînez : plein effet à partir de ${ORDER.ramp} affaires livrées sur ${ORDER.pullMonths} mois. Un colis compte pour un quart d'affaire.` },
      `Votre poids sur l'ordre des mers : ×${dec(w.k, 2)} (${dec(w.n, 1)} affaires sur ${ORDER.pullMonths} mois, plein poids à ${ORDER.ramp}).`),
    // Les quatre pays, et leurs gangs : la victoire demande ✮4 dans chacun (n'importe quelle ville de Russie). Les avantages
    // des étoiles, une fois en tête (les mêmes dans chaque ville).
    h('div.mafia-legend', [h('span.small', 'Dans la ville du gang :'), perkChips(4)]),
    ...DARK_FLAGS.map((f) => h('div.mafia-country', [
      h('div.mafia-country-title', [flagEl(f), ` ${FLAGS[f].name}`, starIn(c, f) >= 4 ? h('span.tag.mafia-tag', { title: 'De la famille (✮4) dans ce pays : il compte pour la victoire.' }, '✓ De la famille') : null]),
      h('div.mafia-grid', darkPorts().filter((p) => PORTS[p].flag === f).flatMap((p) => boardLines(state, c, p, { compact: true }))),
    ])),
    familyBlock(app, state, c),
    h('h3', 'Votre compagnie'),
    h('p', c.blacklisted ? `☠ Sur la liste noire depuis le ${date(c.blacklisted.t, true)}. Infamie : ${inf}.`
      : inf ? `Infamie : ${inf} (la liste noire tombe à ${BLACKLIST.infamy}). Votre confiance et votre vertu ne pourront plus dépasser ${100 - Math.min(80, inf)}/100.`
      : c.secretInfamy ? 'Aucune infamie publique.' : 'Aucune infamie : votre compagnie n\'a jamais trempé dans une affaire noire.'),
    c.secretInfamy ? h('p', `Dossier secret : infamie ${Math.floor(c.secretInfamy)}. Personne ne sait encore : il sort si la douane trouve une cargaison noire, ou de lui-même à ${BLACKLIST.infamy}.`) : null,
  ]);
}

// Les coups de la famille (sim/family.js, choix du propriétaire 2026-12-19) : trois coups payés contre ce qui fait remonter
// l'ordre des mers, débloqués par l'exigence de la victoire (liste noire, ✮4 dans les quatre pays). Prix, effet, et ce qui
// manque ou ce qui court ; le conseil dit quand il se réunit (un coup acheté à contretemps ne servirait à rien).
function familyBlock(app, state, c) {
  const months = Math.round(FAMILY.lasts / 30);
  const row = (id) => {
    const M = FAMILY_MOVES[id], why = familyCheck(state, c, id), on = (c.family?.until?.[id] ?? 0) > state.t;
    const btn = h('button.btn.small', { disabled: !!why, title: why || null, onclick: async () => {
      if (!(await confirmBox(`${M.name} ?`, `${M.text} Pendant ${months} mois, annoncé à tous aujourd'hui ; il cesse si vous n'êtes plus de la famille dans un des quatre pays. Prix : ${money(M.price)}. Une fois par an.`, `${M.name} · ${money(M.price)}`))) return;
      app.act(() => buyFamily(state, c.id, id), { sound: 'pay' });
    } }, on ? 'En cours' : `Acheter · ${money(M.price)}`);
    const council = id === 'conseil' && !on ? h('div.small.muted', councilAhead(state)
      ? 'Le conseil maritime peut se réunir dans les six mois : ce coup servirait.'
      : !seatOf(state) && !seatOf(state, true) ? 'Personne ne peut siéger au conseil maritime pour l\'instant : ce coup ne servirait à rien.'
        : `Prochaine séance du conseil maritime : le ${date(Math.max(state.t, councilNextAt(state)), true)}, ou plus tôt en urgence si l'ordre des mers passe sous ${ORDER.low[0]}.`) : null;
    return h('div.row.family-move', [h('span.family-icon', M.icon), h('div.grow', [h('b', M.name), h('div.small', M.text),
      on ? h('div.small.good', `En cours jusqu'au ${date(c.family.until[id], true)}.`) : why ? h('div.small.muted', why) : null, council]), btn]);
  };
  return h('div.family-moves', [
    h('h3', 'Les coups de la famille'),
    h('p.small.muted', `Sur la liste noire et de la famille (✮4) dans les quatre pays. Chaque coup dure ${months} mois, s'achète une fois par an et est annoncé à tous ; tous cessent si vous perdez votre place dans la famille d'un des quatre pays.`),
    ...FAMILY_IDS.map(row),
  ]);
}

// ---------- Trophées ----------
// Ce qui compte pour un record, au survol : les vrais voyages et les navires gardés (sim/honours.js onTripPaid,
// keptShips ; choix du propriétaire 2026-12-20, X1).
export const countTip = () => `Ce qui compte : un voyage dont la cale est remplie à ${pctOf(HONOURS.solidFill)} au moins et qui rapporte plus qu'il ne coûte ; un navire gardé ${Math.round(HONOURS.solidDays / 30)} mois dans la flotte.`;
export function holderLine(state, rec, R, mineId) {
  if (!rec) return h('span.muted', `Non attribué · seuil : ${R.fmt(R.min())}`);
  const c = state.companies[rec.holder];
  // Un morceau de texte par partie : la traduction anglaise reconnaît chacune.
  return h('span', [rec.holder === mineId ? h('b', 'À vous') : h('b', { 'data-no-tr': '' }, c?.name || '?'), ` · ${R.fmt(rec.value)}`, c?.bankrupt ? ' (compagnie disparue)' : null]);
}
// Où en est la compagnie pour un record ou un méfait : barre vers le seuil (non attribué) ou vers le détenteur à
// battre (une seule règle, X2). Le détenteur est dit sur la même ligne (carte : nom, description, jauge, avantage ;
// choix du propriétaire 2026-12-20).
export function recordProgress(state, me, kind, id) {
  const R = (kind === 'evil' ? EVIL : RECORDS)[id], rec = recordHolder(state, id, kind), v = R.value(state, me);
  const bar = (k) => h('span.rec-bar', [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%` } })]);
  if (rec?.holder === me.id) return h('div.rec-progress', [bar(1), h('div.small.good', `À vous : ${R.fmt(rec.value)}`)]);
  // Le détenteur, au bout de la ligne (son nom n'est pas traduit) ; depuis quand, au survol.
  const holder = state.companies[rec?.holder];
  const who = rec ? [' · ', h('b', { 'data-no-tr': '', title: rec.t != null ? `Depuis le ${date(rec.t, true)}` : null }, holder?.name || '?'), holder?.bankrupt ? ' (compagnie disparue)' : null] : [' · libre'];
  // Ennemi public numéro un : hors de la liste noire, la jauge suit votre infamie jusqu'à la ligne (shadow.BLACKLIST.infamy).
  if (kind === 'evil' && id === 'ennemi' && !me.blacklisted) return h('div.rec-progress', [bar(infamyTotal(me) / BLACKLIST.infamy), h('div.small.muted', [`Vous : infamie ${Math.round(infamyTotal(me))} / ${BLACKLIST.infamy}`, ...who])]);
  // Une collection (binary : « Toutes les escales », « La flotte complète »…) reste au premier qui la complète ; si sa
  // compagnie disparaît (faillite, rachat), elle est libre de nouveau, à son seuil (sim/honours.js checkRecords).
  const under = R.progress && v < R.min() ? R.progress(state, me) : null; // sa jauge sous le seuil (« Tout l'avenir à bord »)
  if (rec && R.binary && holder && !holder.bankrupt) return h('div.rec-progress', [bar(under ? under.frac : v / Math.max(1e-9, R.min())), h('div.small.muted', [`Vous : ${under ? under.text : R.fmt(v)} · pris pour de bon`, ...who])]);
  const beat = rec && !R.binary ? rec : null; // le détenteur à dépasser (un record de taille)
  if (kind !== 'evil' && id === 'armada') return armadaProgress(state, me, rec, bar, who);
  const target = beat ? beat.value : R.min();
  const miss = R.missing ? R.missing(state, me) : null;
  const missing = miss && miss.length ? h('details.rec-missing', [h('summary.small', `Il vous manque : ${miss.length}`), h('div.small', miss.flatMap((m, i) => [i ? ', ' : null, h('span', m)]))]) : null;
  // Sous le seuil d'un record qui se compte d'abord autrement que sa valeur (« Tout l'avenir à bord » : les marchandises
  // d'avenir transportées, avant le tonnage) : sa propre jauge ; tenu par un autre, c'est la moitié du chemin.
  if (under) return h('div.rec-progress', [bar(beat ? under.frac / 2 : under.frac), h('div.small.muted', [beat ? `Vous : ${under.text} · puis plus de ${R.fmt(beat.value)}` : `Vous : ${under.text}`, ...who]), missing]);
  // « 2 / 20 appels d'offres » : l'unité une seule fois (`unit` sur la définition), sinon les deux sommes (« 4 M$ / 20 M$ »).
  const pair = (a, b) => (R.unit ? `${num(a)} / ${num(b)} ${R.unit}` : `${R.fmt(a)} / ${R.fmt(b)}`);
  return h('div.rec-progress', [bar(v / Math.max(1e-9, target)), h('div.small.muted', [beat ? `Vous : ${R.fmt(v)} · à battre : plus de ${R.fmt(beat.value)}` : `Vous : ${pair(v, target)}`, ...who]), missing]);
}
// L'Armada : la flotte à réunir (le seuil, ou un navire de plus que le détenteur), les mois gardés et les fois où tous ses
// navires ont travaillé en même temps (sim/honours.js armadaTrack).
function armadaProgress(state, me, rec, bar, who = []) {
  const n = rec ? rec.value + 1 : HONOURS.armada, a = armadaTrack(state, me, n), months = Math.round(HONOURS.armadaDays / 30);
  const fleet = Math.min(a.fleet, n), held = Math.min(months, Math.floor(a.days / 30)), busy = Math.min(a.busy, HONOURS.armadaBusy);
  const k = (fleet / n + held / months + busy / HONOURS.armadaBusy) / 3;
  return h('div.rec-progress', [bar(k), h('div.small.muted', [`Pour ${n} navires : flotte ${fleet} / ${n} · gardée ${held} / ${months} mois · tous au travail ensemble ${busy} / ${HONOURS.armadaBusy} jours`, ...who])]);
}
// L'avantage d'une distinction (texte `perk`, sim/honours.js et sim/perks.js), dit sur sa carte avant même qu'elle soit
// gagnée (onglets des victoires, guide, fiche du bureau) : quelques mots, le détail au survol (`perkMore` ; choix du
// propriétaire 2026-12-20, « make it shorter, hover extra details »).
export const perkLine = (D) => (D?.perk ? h('div.small.honour-perk', { title: D.perkMore || null }, [h('b', 'Avantage :'), ' ', h('span', D.perk)]) : null);
// Le but d'une distinction, en une ligne (texte `text`) ; le détail au survol (`more`), et un mot à survoler (`term` : la
// liste des ports arctiques de « Le brise-glace », par exemple).
// Phrase et mot traduits avant la coupe : en anglais, les morceaux d'avant et d'après le mot n'ont pas de clé à eux.
export function goalLine(D) {
  const t = tr(D.text), T = D.term, w = T && tr(T.word), at = T ? t.indexOf(w) : -1;
  const parts = at < 0 ? [t] : [t.slice(0, at), h('span.honour-term', { title: T.tip }, w), t.slice(at + w.length)];
  return h('div.small.honour-goal', { title: D.more || null }, parts);
}
// L'image des distinctions tenues (sim/honours.js IMAGE), en argent : ce qu'elles ajoutent à votre valeur nette (choix du
// propriétaire 2026-12-20 : « just display how much it is »).
export function imageLine(state, c) {
  const n = honoursHeld(state, c), v = money(imageValue(state, c));
  return h('p.small', { title: `Chaque distinction tenue ajoute ${pctOf(IMAGE.k)} × n² de vos actifs à votre valeur nette (1 : ${pctOf(IMAGE.k)}, 3 : ${pctOf(IMAGE.k * 9)}, au plus ${pctOf(IMAGE.cap)}). Elle compte pour le classement et les rachats. ${doublesNote()}` },
    n > 1 ? `Vos ${n} distinctions : +${v} (proportionnel à votre valeur)` : n === 1 ? `Votre distinction : +${v} (proportionnel à votre valeur)` : 'Aucune distinction : rien de plus à votre valeur pour l\'instant.');
}
const PERK_RULE = {
  deed: 'Chaque haut fait donne un avantage, gardé pour toujours.',
  record: 'Chaque record donne un avantage à son détenteur : il part avec le record. Ce qui est déjà signé reste comme signé.',
  evil: 'Chaque méfait donne un avantage à son détenteur : il part avec le méfait. Ce qui est déjà signé reste comme signé.',
};
export const perkRule = (kind) => h('p.small.muted', PERK_RULE[kind]);
function recordCards(app, kind) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany];
  const defs = kind === 'evil' ? EVIL : RECORDS, ids = kind === 'evil' ? EVIL_IDS : RECORD_IDS;
  return h('div.trophy-grid', ids.map((id) => {
    const R = defs[id], rec = recordHolder(state, id, kind), mine = rec?.holder === me.id;
    return h('div.trophy-card', { class: `${kind}${mine ? ' mine' : ''}${rec ? '' : ' free'}` }, [
      h('div.trophy-art', { html: honourSVG(kind, id, { size: 64, dim: !rec }) }),
      h('div.grow', [
        h('b', R.name),
        goalLine(R),
        recordProgress(state, me, kind, id),
        perkLine(R),
        ...(mine ? honourWarLine(state, me, kind === 'evil' ? 'evil' : 'record', id) : []), // en gage, ou sous enquête (ui/warroom.js)
      ]),
    ]);
  }));
}
// Hauts faits (victoire « La plus respectée »).
export function deedsTab(app) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany];
  const H = hon(me), n = deedCount(me);
  const box = h('div.trophies');
  box.append(codexLink(app, 'hauts-faits'));
  box.append(h('h3', `Hauts faits · ${n} / ${DEED_IDS.length}`));
  // En une ligne (choix du propriétaire 2026-12-20) ; la règle entière au survol.
  box.append(h('p.small.muted', { title: `La réputation ordinaire plafonne à 95 ; chacun des cinq premiers hauts faits relève le plafond d'un point et la cible de votre confiance de ${TRUST.deed} points. Votre plafond : ${Math.floor(repCap(me))}. ${PERK_RULE.deed}` }, 'Plusieurs joueurs peuvent les avoir. Les obtenir augmente votre réputation maximum.'));
  // Crédit moral (sim/honours.js) : les retards et avaries pardonnés par les hauts faits tenus.
  const mc = moralCredit(state, me);
  box.append(h('p.small', { class: mc.total ? 'good' : 'muted', title: `Chaque haut fait tenu pardonne une livraison en retard ou avariée par an : la pénalité du chargeur reste, votre confiance ne baisse pas (sur les ${MORAL.days} derniers jours).` },
    mc.total ? `Crédit moral : ${mc.left} / ${mc.total} retard pardonné cette année.` : 'Crédit moral : 1 retard pardonné par haut fait et par an.'));
  box.append(imageLine(state, me));
  box.append(h('div.deed-grid', DEED_IDS.map((id) => {
    const Dd = DEEDS[id], got = H.deeds[id];
    const p = got ? null : Dd.progress(state, me);
    return h('div.deed-card', { class: got ? 'got' : p?.impossible ? 'impossible' : '' }, [
      h('span.deed-medal', [h('span.deed-ribbon'), h('span.deed-disc', { html: deedIcon(id, Dd.icon) })]),
      h('div.grow', [
        h('b', Dd.name),
        goalLine(Dd),
        got ? h('div.small.good', id === 'mainspropres' ? `Gagné le ${date(got, true)} · se perd au premier écart` : `Gagné le ${date(got, true)}`) : h('div', [bar(p.frac), h('div.small.muted', p.text)]),
        perkLine(Dd),
        ...(got ? honourWarLine(state, me, 'deed', id) : []), // en gage (ui/warroom.js)
      ]),
    ]);
  })));
  return box;
}
// Records (victoire « Compagnie légendaire ») ou méfaits (côté ombre).
export function recordsTab(app, kind) {
  const box = h('div.trophies');
  box.append(codexLink(app, kind === 'evil' ? 'mefaits' : 'trophees'));
  const me = app.state.companies[app.ui.activeCompany];
  // En une ligne (choix du propriétaire 2026-12-20) ; la règle entière au survol.
  const rule = kind === 'evil'
    ? `Les records de l'ombre, mêmes règles : le premier qui atteint le seuil le prend, faire plus le reprend. Leurs preuves sinistres s'étalent sur le bureau. ${PERK_RULE.evil}`
    : `Le premier qui atteint le seuil prend le record ; faire plus que le détenteur le lui prend. ${firstsNote()} ${countTip()} Les trophées trônent sur l'étagère du bureau de leur détenteur. ${PERK_RULE.record}`;
  box.append(h('h3', kind === 'evil' ? 'Méfaits' : 'Records'));
  box.append(h('p.small.muted', { title: rule }, kind === 'evil' ? 'Un seul détenteur : faites plus que lui pour le lui prendre.' : 'Un seul détenteur : faites plus que lui pour le lui prendre. Une collection reste au premier qui la complète.'));
  box.append(imageLine(app.state, me));
  box.append(recordCards(app, kind));
  return box;
}
