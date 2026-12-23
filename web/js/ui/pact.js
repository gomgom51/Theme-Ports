// Pacte des actionnaires (sim/pact.js, doc 12) : l'onglet Bureau → Actionnaires, la réunion de fin juin (le verdict,
// le dédommagement, la promesse de l'exercice), la ligne d'un concurrent. Le conseil est raide : il est là pour gagner de
// l'argent, pas pour entendre des excuses. Les scènes (accueil, verdicts, lettre, auditeur) viendront du fil des scènes.
import { h, money, pctOf, num, numMax1, date, dialog, confirmBox, fold } from './dom.js';
import {
  PACT, PACT_KINDS, KIND_NAMES, GRADE_NAMES, outcome, tierGives, goalOf, lastYear, track, pickPact, missText, gapText,
  yearStats, cutShare, pactRoom, provision, buysFor, fewer, saleDue, meetingShips, boardPick,
} from '../sim/pact.js';
import { shipsOf, assetWorth, bankShare, tradeStock, portName } from '../sim/core.js';
import { salePrice } from '../sim/economy.js';
import { SHIP_TYPES } from '../data/ships.js';
import { creditBonus } from '../sim/perks.js';
import { dateOf } from '../sim/util.js';
import { cells, unroll, turnOver } from './flap.js';
import { tr, getLang } from '../i18n.js';

const TIER_NAMES = PACT.tiers.map((T) => T.id);
// L'année de la prochaine réunion (fin juin) : celle-ci avant juillet, la suivante après.
const meetingYear = (state) => { const d = dateOf(state.t); return d.getUTCFullYear() + (d.getUTCMonth() >= PACT.month ? 1 : 0); };

// Une promesse en mots, chiffrée pour cette compagnie (worth : valeur des actifs au départ de l'exercice).
export function goalText(kind, tier, worth, hold) {
  const G = goalOf(kind, tier, worth, hold), g = PACT.goal[kind][tier];
  if (kind === 'profit') return `un bénéfice de ${pctOf(g)} de vos actifs, ${money(G.need)}`;
  if (kind === 'dividend') return `un dividende de ${pctOf(g)} de vos actifs, ${money(G.need)}, versé à la réunion`;
  if (kind === 'respect') return G.hold ? `tenir votre réputation à ${G.need} ou plus` : g > 1 ? `${g} points de réputation de plus` : `${g} point de réputation de plus`;
  return g > 1 ? `${g} distinctions gagnées (haut fait ou méfait ; un record compte double)` : `${g} distinction gagnée (haut fait ou méfait ; un record compte double)`;
}
// Ce qu'a fait l'exercice pour un genre de promesse (stats : sim/pact.js yearStats).
function statText(kind, s) {
  if (kind === 'profit') return `bénéfice : ${pctOf(Math.max(0, s.profit))} des actifs`;
  if (kind === 'dividend') return `trésorerie nette : ${pctOf(s.cash)} des actifs`;
  if (kind === 'respect') { // le niveau dès PACT.holdFrom, avec ce que l'année a gagné tant que le premier n'est pas atteint
    const rep = Math.floor(s.rep), gain = `${s.repGain >= 0 ? '+' : '−'}${num(Math.abs(Math.floor(s.repGain)))}`;
    return s.rep >= PACT.hold[0] ? `réputation ${rep}` : s.rep >= PACT.holdFrom ? `réputation ${rep} (${gain})` : `réputation ${gain}`;
  }
  return s.won > 1 ? `${s.won} distinctions` : `${Math.max(0, s.won)} distinction`;
}
const VERDICT_SAY = {
  kept: 'Le conseil hoche la tête et signe vos nouvelles limites.',
  short: 'Silence. Un trait de crayon rouge sous le chiffre : vos limites restent, le pacte suivant donne un navire de moins à chaque palier.',
  broken: 'Le marteau tombe. Votre limite de navires recule, le pacte suivant donne moins de navires et moins de crédit, et le marché l\'apprendra.',
};

// ---------- Bureau → Actionnaires ----------
export function pactTab(app) {
  const { state } = app, c = app.company(), P = c.pact;
  const box = h('div.pact-tab');
  if (!P) return box;
  const n = shipsOf(state, c.id).length, limit = pactRoom(c), y = meetingYear(state);
  box.append(h('p.hint', 'Le conseil est là pour gagner de l\'argent, pas pour entendre des excuses : une promesse faite ne se change pas avant la réunion suivante. Jouez la sûreté.'));
  if (P.open) {
    box.append(h('div.bid-banner', [h('b', '💼 Réunion des actionnaires'), ` · choisissez votre promesse avant le ${date(P.open.until, true)}, sinon aucune promesse cette année. `,
      h('button.btn.small.primary', { onclick: () => pactMeeting(app) }, 'Ouvrir la réunion')]));
  }
  const over = Math.max(0, n - limit);
  box.append(h('div.ship-stats', [
    stat('Navires', h('span', { class: over ? 'neg' : '' }, `${n} / ${limit}`)),
    // « Sans tache » prête sa part au-dessus du plafond (sim/perks.js creditBonus) : dite à côté, le plafond reste celui du pacte.
    stat('Plafond bancaire', creditBonus(c) ? `${pctOf(bankShare(c))} de la flotte, +${pctOf(creditBonus(c))} Sans tache` : `${pctOf(bankShare(c))} de la flotte`),
    stat('Part des actionnaires', over ? `${pctOf(cutShare(over))} du bénéfice du mois` : 'aucune'),
    stat('Tentatives de rachat', `${P.buys || 0} d'ici fin juin ${y}`),
    stat('Prochaine réunion', `fin juin ${y}`),
  ]));
  box.append(h('p.hint', { title: cutRule() }, over
    ? `Au-delà de ${limit} navires, les actionnaires prennent une part du bénéfice de chaque mois : ${pctOf(cutShare(over))} pour ${over} de trop.`
    : `Jusqu'à ${limit} navires, rien. Au-delà, les actionnaires prennent ${pctOf(PACT.cut)} du bénéfice du mois pour le premier navire de trop, ${pctOf(cutShare(2))} pour deux, ${pctOf(cutShare(3))} pour trois.`));
  if (c.lender) box.append(h('p.hint', `💀 Le prêteur de l'ombre ignore le pacte : il prête ${pctOf(bankShare(c))} de la flotte, quelle que soit votre promesse. La limite de navires reste celle du conseil.`));
  if (P.sale) box.append(h('p.warn-text', `💼 Promesse rompue : le conseil vend le ${P.sale.name} et garde le prix. Il part dès qu'il est au port, cales vides, et ne prend plus rien d'ici là.`));
  if (P.watch) box.append(h('p.warn-text', '⚠ Sous surveillance : deux promesses rompues de suite. Le conseil n\'offre que le palier prudent, sans navire de plus, jusqu\'à ce qu\'une promesse soit tenue.'));
  // La réunion ouverte : la grille de la réunion elle-même (l'exercice clos, le verdict appliqué), pas « fin juin » de
  // l'année suivante (meetingYear est déjà passé à la prochaine).
  if (P.open) {
    box.append(h('p', P.stage === 'charter'
      ? 'Le conseil attend votre première promesse : ouvrez la réunion ci-dessus. Voici ce que chacune donnerait, d\'après vos premiers mois portés à une année :'
      : 'Le conseil attend votre promesse pour l\'exercice qui s\'ouvre : ouvrez la réunion ci-dessus. Voici ce que chacune donnerait, d\'après l\'exercice clos :'));
    box.append(optionsTable(state, c, { stats: P.open.stats, worth: P.open.start.worth, rep: P.open.start.rep, o: outcome(c, P.open.verdict) }));
  } else if (P.stage === 'charter') {
    box.append(h('p', `Charte de départ : jusqu'à ${PACT.charter} navires sans part des actionnaires, et la banque prête ${pctOf(PACT.floor)} de la flotte. Fin juin ${y}, le conseil se présente et vous demande votre première promesse : plus de navires et plus de crédit viendront avec elle. Voici où vous en êtes sur chacune, vos premiers mois portés à une année :`));
  } else if (P.stage === 'legacy') {
    box.append(h('p', `Votre compagnie existait avant le pacte : jusqu'à la réunion de fin juin ${y}, sa flotte d'aujourd'hui (${limit} navires) et le crédit d'avant. Le premier pacte partira de là.`));
  } else if (P.kind) box.append(promiseCard(state, c));
  else box.append(h('p', P.stage === 'intro'
    ? `Le conseil s'est présenté. Fin juin ${y}, il vous demandera une promesse : plus de navires et plus de crédit viendront avec elle. Voici où vous en êtes sur chacune, pour l'exercice en cours :`
    : `Aucune promesse cette année : la limite reste à ${limit} navires, la banque prête ${pctOf(PACT.floor)} de la flotte. Voici où vous en êtes sur chacune, pour l'exercice en cours :`));
  if (!P.open && !P.kind && P.stage !== 'legacy') box.append(optionsTable(state, c, { stats: yearStats(state, c, true), worth: Math.max(1e6, assetWorth(state, c.id)), rep: c.reputation, live: true }));
  if (P.last) {
    const L = P.last, what = `${KIND_NAMES[L.kind]}, ${TIER_NAMES[L.tier]}`;
    box.append(h('p.hint', L.paid
      ? `Exercice clos en juin ${L.year} : promesse ${GRADE_NAMES[L.grade]} (${what}), après un dédommagement de ${money(L.paid)}.`
      : L.sold
        ? `Exercice clos en juin ${L.year} : promesse ${GRADE_NAMES[L.grade]} (${what}). Le conseil a vendu le ${L.sold} et gardé le prix.`
        : `Exercice clos en juin ${L.year} : promesse ${GRADE_NAMES[L.grade]} (${what}).`));
  }
  box.append(fold('pact-rules', 'Les règles du conseil', rulesList()));
  return box;
}
function stat(label, value) { return h('div.stat', [h('div.stat-label', label), h('div.stat-value', value)]); }
const cutRule = () => `Chaque navire au-delà de la limite prend ${pctOf(PACT.cut)} de plus que le précédent, sur le bénéfice du mois avant impôt : ${pctOf(cutShare(1))}, ${pctOf(cutShare(2))}, ${pctOf(cutShare(3))}, ${pctOf(cutShare(4))}… Les navires en trop sont comptés en moyenne sur le mois.`;
// Ce qu'il faudra payer à la réunion de fin juin (sim/pact.js provision) : le dividende, ou le dédommagement d'un
// bénéfice qui finirait rompu ; aussi dans les notifications importantes, de mars à la réunion (ui/alerts.js).
export function provisionLine(v) {
  if (v.kind === 'dividend') return `À prévoir fin juin : le dividende promis, ${money(v.need)} (trésorerie aujourd'hui ${money(v.cash)}).`;
  if (v.save) return `À prévoir fin juin : environ ${money(v.save)} pour sauver la promesse (à ce rythme, ${money(v.have)} sur ${money(v.need)}).`;
  if (v.grade === 'broken') return `À prévoir fin juin : rien, le conseil ne rachète pas une promesse après une promesse à la limite (à ce rythme, ${money(v.have)} sur ${money(v.need)}).`;
  return `À prévoir fin juin : rien, à ce rythme (${money(v.have)} sur ${money(v.need)}).`;
}
// La promesse en cours, à suivre toute l'année (sim/pact.js track) : l'objectif en argent, la jauge (ce qui est fait,
// le trait du rythme du jour), ce qu'il reste à faire par mois, la couleur de ce qui s'annonce, ce qu'il faudra payer,
// et ce que coûterait de la manquer. Les notifications importantes en reprennent la ligne (ui/alerts.js).
const TRACK_TAGS = { kept: 'en bonne voie', short: 'à la limite', broken: 'en retard' };
const plural = (n, one, many) => (n > 1 ? many : one);
// Où en est la promesse, puis ce qu'il reste à faire (t : sim/pact.js track).
export function trackText(t) {
  const n = Math.max(0, Math.floor(t.have)), rest = Math.ceil(t.left);
  if (t.kind === 'profit') return [`${money(Math.max(0, t.have))} faits sur ${money(t.need)}`,
    t.left > 0 ? `il reste ${money(t.left)} à faire en ${t.months} mois, environ ${money(t.left / t.months)} par mois` : 'objectif atteint pour l\'instant : gardez-le jusqu\'au 30 juin'];
  if (t.kind === 'dividend') return [`trésorerie ${money(Math.max(0, t.have))} pour ${money(t.need)} à verser`,
    t.left > 0 ? `il manque ${money(t.left)} ; le dividende est prélevé à la réunion de fin juin` : `gardez ${money(t.need)} en trésorerie jusqu'à la réunion de fin juin`];
  if (t.hold) return [`réputation ${n}, à tenir : ${t.need}`, rest > 0 ? `encore ${rest} ${plural(rest, 'point', 'points')} en ${t.months} mois` : `restez à ${t.need} ou plus jusqu'au 30 juin`];
  if (t.kind === 'respect') return [`${n} ${plural(n, 'point gagné', 'points gagnés')} sur ${t.need}`,
    rest > 0 ? `encore ${rest} ${plural(rest, 'point', 'points')} en ${t.months} mois` : 'objectif atteint pour l\'instant'];
  return [`${n} ${plural(n, 'distinction', 'distinctions')} sur ${t.need}`,
    rest > 0 ? `encore ${rest} ${plural(rest, 'distinction', 'distinctions')} en ${t.months} mois` : 'objectif atteint'];
}
export const trackTag = (t) => TRACK_TAGS[t.tone];
// Dans la barre du haut, avant la date (propriétaire 2026-12-21, « what did i chose? and how far from it I am » ; 2026-12-24,
// « profit promise should have his own encapsulation ») : la promesse en cours dans son cadre noir. Imprimé : ce que vous avez
// promis (genre, montant, palier) ; sur des plaques : où vous en êtes ; dessous, un trait qui se remplit, de la couleur de ce
// qui s'annonce. La réunion qui attend une réponse retourne le cadre. Sans promesse, il s'enroule. Clic : Bureau → Actionnaires.
const HUD_NAMES = { profit: 'Promesse de bénéfice', respect: 'Promesse de respect', dividend: 'Promesse de dividende', honours: 'Promesse d\'honneurs' };
export function paintHudPact(app, c) {
  const el = document.getElementById('hud-pact'), P = c?.pact, fresh = el.pactGame !== app.state;
  el.pactGame = app.state;
  if (!P?.open && !P?.kind) { unroll(el, false, fresh); return; }
  const t = P.open ? null : track(app.state, c), n = t ? Math.max(0, Math.floor(t.have)) : 0, gain = t && t.kind === 'respect' && !t.hold ? '+' : '';
  const have = !t ? '' : t.money ? money(Math.max(0, t.have)) : `${gain}${n}`, need = !t ? '' : t.money ? money(t.need) : `${gain}${t.need}`;
  const face = P.open ? 'open' : `${P.kind}${P.tier}${need}`, tone = t ? t.tone : 'broken', key = `${face}|${have}|${tone}|${t ? Math.round(t.ratio * 100) : ''}|${getLang()}`;
  if (el.pactKey !== key) {
    el.pactKey = key;
    const [now, todo] = t ? trackText(t) : [];
    const fill = () => {
      if (el.dataset.face !== face) {
        el.dataset.face = face;
        el.replaceChildren(...(t ? [
          h('span.hp-what', [h('span.flap-ic', '💼'), ' ', h('span', HUD_NAMES[P.kind])]),
          h('span.hp-pace', [h('span.flap-row.small', { role: 'img', 'data-no-tr': '' }), h('span', `sur ${need}`), h('span.hp-tier', TIER_NAMES[P.tier])]),
          h('span.hp-bar', [h('i')]),
        ] : [h('span.hp-what', [h('span.flap-ic', '💼'), ' ', h('span', 'Promesse à choisir')])]));
      }
      if (t) { cells(el.querySelector('.flap-row'), tr(have)); el.querySelector('.hp-bar i').style.width = `${Math.round(Math.max(0, Math.min(1, t.ratio)) * 100)}%`; }
      el.className = `hud-pact ${tone}`;
      el.title = t ? `Promesse aux actionnaires (${KIND_NAMES[P.kind]}, ${TIER_NAMES[P.tier]}), ${TRACK_TAGS[t.tone]} : ${now}, ${todo}.`
        : `Réunion des actionnaires : choisissez votre promesse avant le ${date(P.open.until, true)}.`;
    };
    if (el.dataset.face && el.dataset.face !== face && !fresh && el.dataset.open) turnOver(el, fill); else fill();
    el.onclick = () => app.open('office', null, 'actionnaires');
  }
  unroll(el, true, fresh);
}
function promiseCard(state, c) {
  const P = c.pact, t = track(state, c), v = provision(state, c), [big, small] = goalFace(P.kind, P.tier, P.start.worth, P.hold, false, P.deal?.ask);
  const pace = t.hold || t.kind === 'dividend' ? null : t.elapsed, [now, todo] = trackText(t);
  return h('div.pact-track', { class: t.tone }, [
    h('div.pt-head', [h('span.pb-icon', KIND_ICONS[P.kind]), h('b', `Votre promesse : ${KIND_NAMES[P.kind]}, ${TIER_NAMES[P.tier]}`), h('span.pb-tag', TRACK_TAGS[t.tone])]),
    h('div.pt-goal', [h('b.pb-big', { class: `t${P.tier}` }, big), h('span', ` ${small} · jugée fin juin ${meetingYear(state)}`)]),
    h('div.pt-meter', [
      h('span', { style: { width: `${Math.max(0, Math.min(1, t.ratio)) * 100}%` } }), pace != null ? h('i', { style: { left: `${pace * 100}%` } }) : null]),
    h('div.pt-now', [h('b', now), h('span', ` · ${todo}.`)]),
    pace != null ? h('div.pt-pace.muted', `Le trait sur la jauge : où il faudrait en être aujourd'hui (${pctOf(pace)} de l'exercice passé).`) : null,
    P.kind === 'profit' ? stockLine(tradeStock(state, c.id), P.start.stock) : null,
    P.reward === 'buys' ? h('div.card-sub', `Elle vous rapporte des rachats : tenue, ${buysFor('kept', P.tier)} tentative(s) de rachat accordée(s) à la réunion, jusqu'à la suivante ; à la limite, une de moins ; rompue, aucune.`) : null,
    v ? h('div.card-sub', { class: v.cash < v.pay ? 'warn-text' : '' }, provisionLine(v)) : null,
    h('div.card-sub.muted', missText(state, c)),
  ]);
}
// La marchandise que compte le bénéfice promis (sim/pact.js promiseProfit, choix du propriétaire 2026-12-21) : en cale
// et à l'entrepôt, à son prix d'achat, moins celle qui était déjà là au début de l'exercice. Rien quand il n'y en a pas.
function stockLine(now, start) {
  if (!now && !start) return null;
  return h('div.card-sub.muted', start
    ? `Compté dedans : la marchandise achetée et pas encore vendue (en cale et à l'entrepôt), à son prix d'achat, ${money(now)} aujourd'hui, moins ${money(start)} déjà là au début de l'exercice ou repris avec un rachat.`
    : `Compté dedans : la marchandise achetée et pas encore vendue (en cale et à l'entrepôt), à son prix d'achat, ${money(now)} aujourd'hui.`);
}
// Les douze promesses (genre × palier) : ce que chacune donnerait, et la couleur de ce qu'en dit l'exercice (clos à la
// réunion, en cours dans l'onglet, porté à une année) : du vert sûr au rouge très risqué (sim/pact.js lastYear, toneOf).
// pick : à la réunion, chaque case est un bouton ; sans lui, la même grille pour se préparer.
// reward : ce que rapportent les promesses de la grille, des navires (tout de suite) ou des tentatives de rachat (tenue).
const KIND_ICONS = { profit: '📈', respect: '⭐', dividend: '💰', honours: '🏆' };
const LOOK_TAGS = { safe: 'sûr', kept: 'à portée', short: 'à la limite', broken: 'risqué', far: 'très risqué' };
// La teinte d'une case, plus fine que le verdict (choix du propriétaire 2026-12-21, « showing the risk by using contrast
// between the 3 columns ») : sûr quand l'exercice fait une fois et demie l'objectif (une distinction ou PACT.holdShort
// points de réputation de plus), très risqué sous 40 % (deux distinctions de moins, deux fois holdShort points).
const SAFE = 1.5, FAR = 0.4; // sûr à une fois et demie l'objectif, très risqué sous 40 %
function toneOf(L) {
  if (L.hold) return L.have >= L.need + PACT.holdShort ? 'safe' : L.grade === 'broken' && L.have < L.need - 2 * PACT.holdShort ? 'far' : L.grade;
  if (L.need <= 3 && Number.isInteger(L.need)) return L.grade === 'kept' && L.have >= L.need + 1 ? 'safe' : L.have <= L.need - 2 ? 'far' : L.grade;
  return L.grade === 'kept' && L.ratio >= SAFE && (L.cash == null || L.cash >= SAFE * L.need) ? 'safe' : L.grade === 'broken' && L.ratio < FAR ? 'far' : L.grade;
}
// Le gros chiffre d'une promesse et sa ligne d'explication. live : l'onglet hors réunion, où bénéfice et dividende se
// calculent sur les actifs d'aujourd'hui (à la réunion, sur ceux de fin juin). ask : les termes signés d'une promesse en cours.
function goalFace(kind, tier, worth, hold, live = false, ask = undefined) {
  const G = goalOf(kind, tier, worth, hold, ask), g = ask ?? PACT.goal[kind][tier];
  if (kind === 'profit') return [money(G.need), live ? `de bénéfice sur l'exercice (${pctOf(g)} de vos actifs, montant d'aujourd'hui)` : `de bénéfice du 1er juillet au 30 juin (${pctOf(g)} de vos actifs)`];
  if (kind === 'dividend') return [money(G.need), live ? `versés à la réunion (${pctOf(g)} de vos actifs, montant d'aujourd'hui)` : `versés à la réunion de fin juin (${pctOf(g)} de vos actifs)`];
  if (kind === 'respect') return G.hold ? [`⭐ ${G.need}`, 'réputation à tenir, ou plus'] : [`+${g} ⭐`, g > 1 ? 'points de réputation' : 'point de réputation'];
  return [`${g} 🏆`, g > 1 ? 'distinctions (haut fait ou méfait ; un record compte double)' : 'distinction (haut fait ou méfait ; un record compte double)'];
}
// Ce qu'a fait l'exercice pour un genre de promesse, en argent pour le bénéfice et le dividende (worth : les actifs de
// la grille, ceux sur lesquels yearStats a rapporté bénéfice et trésorerie).
function yearText(kind, s, worth) {
  if (kind === 'profit') return `${money(s.profit * worth)} de bénéfice`;
  if (kind === 'dividend') return `bénéfice ${money(s.profit * worth)}, trésorerie nette ${money(s.cash * worth)}`;
  return statText(kind, s);
}
// L'en-tête d'un palier : les navires (les nouveaux en clair), le plafond bancaire, ou les tentatives de rachat.
function tierHead(c, i, after, reward) {
  const G = tierGives(c, i, after, reward), n = after.base + G.ships;
  const ships = n <= 10 ? Array.from({ length: n }, (_, j) => h('span', { class: j >= after.base ? 'new' : null }, '🚢'))
    : [h('span', `🚢×${after.base}`), ...Array.from({ length: G.ships }, () => h('span.new', '🚢'))];
  const title = reward === 'buys'
    ? `Navires sans part des actionnaires : ${after.base}, sans navire de plus. La banque prête ${pctOf(G.bank)} de la flotte. Tenue, la promesse vous vaudra ${G.buys} tentative(s) de rachat à la réunion suivante, jusqu'à celle d'après.`
    : `Navires sans part des actionnaires : ${n}. La banque prête ${pctOf(G.bank)} de la flotte.`;
  return h('div.pb-tier', { class: `t${i}`, title }, [
    h('div.pb-tier-name', TIER_NAMES[i]),
    reward === 'buys' ? h('div.pb-tier-get', `${G.buys} tentative(s) de rachat si tenue`) : h('div.pb-ships', ships),
    reward === 'buys' ? null : h('div.pb-tier-get', G.ships ? `${n} navires (+${G.ships})` : `${n} navires`),
    h('div.pb-tier-bank', `🏦 banque ${pctOf(G.bank)}`),
    // Ce que coûterait de la rompre : les navires gagnés repartent (ou les tentatives ne viennent pas).
    reward === 'buys' ? h('div.pb-stake', `en jeu : ${G.buys} ${plural(G.buys, 'tentative', 'tentatives')}`)
      : G.ships ? h('div.pb-stake', `en jeu : ${G.ships} ${plural(G.ships, 'navire', 'navires')}`) : null,
  ]);
}
// Une promesse (genre × palier) : le gros chiffre, l'explication, l'étiquette du risque (case unie). named : avec
// l'icône et le nom du genre (la vue par palier, sans en-tête de ligne).
function promiseTile(k, i, { stats, worth, hold, live, off, pick, named = false }) {
  const tone = toneOf(lastYear(k, i, stats)), [big, small] = goalFace(k, i, worth, hold, live);
  const body = [
    named ? h('div.pb-kind-name', [h('span.pb-icon', KIND_ICONS[k]), KIND_NAMES[k]]) : null,
    // Le chiffre promis dans la pastille de son palier, comme « en jeu » dans l'en-tête (propriétaire 2026-12-21).
    h('div.pb-top', [h('b.pb-big', { class: `t${i}` }, big), off ? null : h('span.pb-tag', LOOK_TAGS[tone])]),
    h('div.pb-small', small),
    named ? h('div.pb-was', [h('span.muted', 'cet exercice : '), yearText(k, stats, worth)]) : null,
  ];
  const cls = `pb-cell ${off ? 'off' : tone}`;
  return pick && !off ? h('button.pact-pick', { class: cls, onclick: () => pick(k, i) }, body) : h('div', { class: cls }, body);
}
// La légende des teintes.
function legend(live) {
  const item = (tone, text) => h('span.pb-leg', [h('span.pb-key', { class: tone }, LOOK_TAGS[tone]), h('span', text)]);
  return h('div.pb-legend', [h('span', live ? 'D\'après l\'exercice en cours, porté à une année :' : 'D\'après l\'exercice clos :'),
    item('safe', `${numMax1(SAFE)} fois l'objectif ou plus`), item('kept', 'tenue'),
    item('short', `au moins ${pctOf(PACT.short)}, ou une distinction de moins`), item('broken', 'rompue'), item('far', `moins de ${pctOf(FAR)}`)]);
}
// La vue par palier de la réunion (idée du propriétaire 2026-12-21 « selecting the level first, and then the type
// after », retenue le même jour face au tableau seul) :
// les trois paliers en onglets, chacun avec la teinte de ses quatre promesses ; dessous, les quatre promesses du palier
// choisi ; « Tout le tableau » montre la grille entière.
let stepTier = null, stepFull = false;
export const resetSteps = () => { stepTier = null; stepFull = false; };
function stepPicker(state, c, { stats, worth, rep, o, pick, reward, redraw }) {
  const after = o, hold = rep >= PACT.holdFrom;
  const toggle = h('button.btn.small.ghost.pb-full', { onclick: () => { stepFull = !stepFull; redraw(); } }, stepFull ? 'Vue par palier' : 'Tout le tableau');
  if (stepFull) return h('div', [h('div.pb-steps-bar', [h('span.pb-step-title', 'Toutes les promesses'), toggle]), optionsTable(state, c, { stats, worth, rep, o, pick, reward })]);
  const tabs = TIER_NAMES.map((_, i) => {
    const head = tierHead(c, i, after, reward);
    const dots = h('div.pb-dots', PACT_KINDS.map((k) => {
      const t = after.watch && i > 0 ? 'off' : toneOf(lastYear(k, i, stats));
      return h('span.pb-dot', { class: t, title: `${KIND_NAMES[k]} : ${LOOK_TAGS[t] || ''}` }, KIND_ICONS[k]);
    }));
    head.append(dots);
    return h('button.pb-tab', { class: stepTier === i ? 'on' : stepTier != null ? 'dim' : '', onclick: () => { stepTier = i; redraw(); } }, head);
  });
  const parts = [
    h('div.pb-steps-bar', [h('span.pb-step-title', stepTier == null ? '1. Choisissez votre palier' : '1. Votre palier (cliquez pour changer)'), toggle]),
    h('div.pb-tabs', tabs),
  ];
  if (stepTier == null) parts.push(h('p.hint.pb-step-hint', 'Chaque palier montre en couleur ses quatre promesses : 📈 bénéfice, ⭐ respect, 💰 dividende, 🏆 honneurs.'));
  else parts.push(h('div.pb-steps-bar', [h('span.pb-step-title', `2. Votre promesse, palier ${TIER_NAMES[stepTier]}`)]),
    h('div.pb-row4', PACT_KINDS.map((k) => promiseTile(k, stepTier, { stats, worth, hold, live: false, off: after.watch && stepTier > 0, pick, named: true }))));
  parts.push(legend(false));
  return h('div.pact-steps', parts);
}
function optionsTable(state, c, { stats, worth, rep, o = null, pick = null, reward = 'ships', live = false }) {
  const after = o || { base: pactRoom(c), pen: c.pact.pen, watch: c.pact.watch };
  const hold = rep >= PACT.holdFrom;
  const cells = [h('div.pb-corner')];
  TIER_NAMES.forEach((_, i) => cells.push(tierHead(c, i, after, reward)));
  for (const k of PACT_KINDS) {
    cells.push(h('div.pb-kind', [h('div.pb-kind-name', [h('span.pb-icon', KIND_ICONS[k]), KIND_NAMES[k]]), h('div.pb-was', [h('span.muted', 'cet exercice : '), yearText(k, stats, worth)])]));
    TIER_NAMES.forEach((_, i) => cells.push(promiseTile(k, i, { stats, worth, hold, live, off: after.watch && i > 0, pick })));
  }
  return h('div.pact-pickbox', [
    h('div.pact-board', cells),
    legend(live),
  ]);
}
function rulesList() {
  return h('ul.small', [
    h('li', `Promesse tenue : vos limites restent, le pacte suivant comme d'habitude. À ${PACT.repHigh} de réputation ou plus, ${pctOf(PACT.repKept)} suffisent, et chaque pacte donne un navire de plus ; sous ${PACT.repLow}, un de moins.`),
    h('li', `À la limite (au moins ${pctOf(PACT.short)}, ou une distinction de moins) : vos limites restent, le pacte suivant donne un navire de moins à chaque palier. Deux promesses à la limite de suite comptent comme une promesse rompue.`),
    h('li', `Rompue : la limite de navires revient où elle était avant le pacte, le pacte suivant donne des navires de moins à chaque palier (${PACT.brokenShips.join(', ')} selon le palier rompu) et ${num(PACT.missBank * 100)} points de moins de plafond bancaire, confiance −${PACT.brokenTrust}. Deux de suite : sous surveillance, le palier prudent seulement, sans navire de plus, jusqu'à une promesse tenue.`),
    h('li', `Dès ${PACT.holdFrom} de réputation, une promesse de respect est un niveau à atteindre et à tenir fin juin (${PACT.hold.join(', ')} selon le palier), au lieu de points à gagner.`),
    h('li', `Bénéfice ou dividende manqué : à la réunion, vous pouvez dédommager le conseil, ce qui manque fois ${numMax1(PACT.makeGood)}, et le verdict devient « à la limite ». Le respect et les honneurs ne s'achètent pas.`),
    h('li', 'Rompue avec plus de navires que la limite où elle retombe, comptés le jour de la réunion : le conseil vend un de vos navires, celui que vous désignez (sans réponse, le dernier acheté), et garde le prix. Rien n\'est rendu plus tard. Pour l\'éviter : tenir la promesse, dédommager le conseil, ou revenir à cette limite avant la réunion en vendant vous-même, et le prix est pour vous.'),
    h('li', `Hors de ce cas, rien n'est saisi : une flotte au-delà de sa limite garde ses navires et paie la part des actionnaires ; une dette au-delà du plafond n'est jamais rappelée, la banque ne prête simplement plus. Le plafond ne descend jamais sous ${pctOf(PACT.floor)}.`),
    h('li', `Navires ou rachats, pas les deux : une promesse donne des navires de plus dès la signature, ou des tentatives de rachat (${PACT.buys.join(', ')} selon le palier), accordées à la réunion suivante si elle est tenue (une de moins si elle est à la limite, aucune si elle est rompue) et valables jusqu'à la réunion d'après. Chaque offre de rachat ou créance en use une, qu'elle aboutisse ou non.`),
    h('li', 'Lettres du conseil à six et à trois mois de la réunion, si la promesse prend du retard.'),
  ]);
}

// ---------- La réunion de fin juin ----------
let makeGoodOn = false; // le dédommagement coché, gardé quand la fenêtre se redessine
let rewardOn = 'ships'; // ce que rapporte la promesse choisie : des navires ou des tentatives de rachat
let saleShip = null; // le navire désigné au conseil (promesse rompue, flotte au-delà de la limite), gardé de même
// Rend la promesse choisie ({ kind, tier, paid }), ou null si la réunion est remise à plus tard.
export async function pactMeeting(app) {
  const { state } = app, c = app.company(), P = c.pact;
  if (!P?.open) return null;
  makeGoodOn = false; rewardOn = 'ships'; saleShip = null; resetSteps();
  const { verdict, stats, start } = P.open;
  const year = dateOf(state.t).getUTCFullYear() + (dateOf(state.t).getUTCMonth() >= PACT.month ? 0 : -1);
  return dialog({
    title: `💼 Réunion des actionnaires · fin juin ${year}`, wide: true, cls: 'pact-meeting',
    buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }],
    body: (close) => {
      const wrap = h('div');
      const draw = () => {
        const o = outcome(c, verdict, makeGoodOn);
        // Promesse rompue, flotte au-delà de la limite où elle retombe : le conseil vend un navire (sim/pact.js saleDue).
        const sale = !P.sale && saleDue(o, meetingShips(state, c)) ? saleBlock(state, c, o, draw) : null;
        const gone = sale ? shipsOf(state, c.id).find((s) => s.id === saleShip) : null;
        const pick = async (kind, tier) => {
          // Ce que coûterait de rompre la promesse qui se signe (règle n° 1) : le navire que vendrait le conseil, avec le reste.
          const risk = `Avec plus de ${o.base} navires le jour de cette réunion, le conseil en vendrait un et garderait le prix.`;
          const words = kind == null
            ? `Aucune promesse : votre limite reste à ${o.base} navires, la banque prête ${pctOf(PACT.floor)} de la flotte, rien n'est jugé.`
            : rewardOn === 'buys'
              ? `${KIND_NAMES[kind]}, ${TIER_NAMES[tier]} : ${goalText(kind, tier, start.worth, start.rep >= PACT.holdFrom)}. Pas de navire de plus : tenue, elle vous vaudra ${PACT.buys[tier]} tentative(s) de rachat à la réunion de fin juin ${year + 1}. Elle ne se change pas d'ici là. Rompue, aucune tentative, et le pacte suivant donne ${fewer(PACT.brokenShips[tier])} à chaque palier. ${risk}`
              : `${KIND_NAMES[kind]}, ${TIER_NAMES[tier]} : ${goalText(kind, tier, start.worth, start.rep >= PACT.holdFrom)}. Elle ne se change pas avant la réunion de fin juin ${year + 1}. Rompue, votre limite revient à ${o.base} navires et le pacte suivant donne ${fewer(PACT.brokenShips[tier])} à chaque palier. ${risk}`;
          const now = gone ? `${words} Aujourd'hui, pour la promesse rompue, le conseil vend le ${gone.name} et garde le prix.` : words;
          if (!await confirmBox(kind == null ? 'Aucune promesse' : 'Promesse ferme', now, kind == null ? 'Ne rien promettre' : 'Promettre')) return;
          const paid = makeGoodOn && verdict?.makeGood != null ? verdict.makeGood : 0;
          const r = pickPact(state, c.id, { kind, tier, makeGood: makeGoodOn, reward: rewardOn, ship: gone?.id ?? null });
          if (r.ok) { app.refresh(); close({ kind, tier, paid, reward: rewardOn, sold: r.sold?.name ?? null }); }
        };
        wrap.replaceChildren(...[ // sans les absents (replaceChildren écrirait « null » à l'écran)
          h('p', 'Le conseil prend place. Il est là pour gagner de l\'argent, pas pour entendre des excuses.'),
          verdict ? verdictBlock(c, verdict, o) : h('p', P.stage === 'legacy' ? `Votre premier pacte part de votre flotte d'aujourd'hui : ${o.base} navires.` : `Premier pacte. Il part de votre charte : ${o.base} navires.`),
          sale,
          o.watch ? h('p.warn-text', '⚠ Sous surveillance : le palier prudent seulement, sans navire de plus, jusqu\'à une promesse tenue.') : null,
          grantLine(verdict, o, year),
          h('h3', 'Votre promesse pour l\'exercice qui s\'ouvre'),
          h('div.pact-reward', [h('span', 'Elle vous rapporte : '),
            h('button.chip', { class: rewardOn === 'ships' ? 'active' : '', onclick: () => { rewardOn = 'ships'; draw(); } }, 'des navires'),
            h('button.chip', { class: rewardOn === 'buys' ? 'active' : '', onclick: () => { rewardOn = 'buys'; draw(); } }, 'des rachats')]),
          h('p.hint', rewardOn === 'buys'
            ? `Des rachats : pas de navire de plus ; tenue, la promesse vous vaudra des tentatives de rachat à la réunion de fin juin ${year + 1}, jusqu'à la suivante.`
            : `À ${PACT.repHigh} de réputation ou plus, chaque palier donne un navire de plus ; sous ${PACT.repLow}, un de moins.`),
          stepPicker(state, c, { stats, worth: start.worth, rep: start.rep, o, pick, reward: rewardOn, redraw: draw }),
          h('div.dialog-buttons', [h('button.btn.ghost', { onclick: () => pick(null, null) }, 'Aucune promesse')]),
        ].filter(Boolean));
        // Le dédommagement change le verdict, donc les limites de chaque palier : la grille se redessine.
        wrap.querySelector('.pact-make')?.addEventListener('change', (e) => { makeGoodOn = e.target.checked; draw(); });
      };
      draw();
      return wrap;
    },
  });
}
// Le navire que vend le conseil (sim/pact.js saleDue ; choix du propriétaire 2026-12-23, un seul navire, désigné par le
// joueur) : une promesse rompue, pas dédommagée, avec une flotte au-delà de la limite où elle retombe. Les navires du
// moins cher au plus cher, au prix qu'en tirerait une vente aujourd'hui ; coché d'avance, celui que le conseil prendrait
// sans réponse (le dernier acheté). Cocher le dédommagement fait disparaître le bloc : le verdict n'est plus « rompue ».
function saleBlock(state, c, o, redraw) {
  const ships = shipsOf(state, c.id).map((s) => ({ s, price: salePrice(state, s) })).sort((a, b) => a.price - b.price);
  if (!ships.some((x) => x.s.id === saleShip)) saleShip = boardPick(state, c)?.id ?? null;
  const where = (s) => (s.status === 'sea' ? `en mer vers ${portName(s.voyage?.to)}` : s.status === 'laidup' ? `désarmé à ${portName(s.port)}` : `à ${portName(s.port)}`);
  return h('div.card.pact-sale', [h('div.card-main', [
    h('div.card-title.neg', 'Le conseil vend un de vos navires et garde le prix'),
    h('div.card-sub', `Promesse rompue avec ${meetingShips(state, c)} navires pour une limite revenue à ${o.base}. Rien ne vous sera rendu, et les navires encore au-delà de la limite paient la part des actionnaires. Désignez le navire : il part dès qu'il est au port, cales vides, et ne prend plus rien d'ici là.`),
    h('div.pact-sale-list', ships.map(({ s, price }) => h('button.chip', {
      class: s.id === saleShip ? 'active' : '', title: `${SHIP_TYPES[s.type].name}, ${where(s)}`,
      onclick: () => { saleShip = s.id; redraw(); },
    }, `${s.name} · ${money(price)}`))),
  ])]);
}
// Les tentatives de rachat qu'accorde le verdict d'une promesse « rachats » (sim/pact.js buysFor), avant de choisir.
function grantLine(v, o, year) {
  if (v?.reward !== 'buys') return null;
  const n = buysFor(o.grade, v.tier);
  return h('p', { class: n ? 'pos' : 'warn-text' }, n
    ? `Votre promesse vous vaut ${n} tentative(s) de rachat d'ici la réunion de fin juin ${year + 1}.`
    : `Promesse rompue : aucune tentative de rachat d'ici la réunion de fin juin ${year + 1}.`);
}
// Le verdict de l'exercice clos, et le dédommagement s'il est possible.
function verdictBlock(c, v, o) {
  const what = `${KIND_NAMES[v.kind]}, ${TIER_NAMES[v.tier]}`;
  const got = v.money ? `${money(Math.max(0, v.have))} sur ${money(v.need)}` : gapText({ ...v, kind: v.kind });
  const twice = v.grade === 'short' && o.grade === 'broken';
  return h('div.card', [h('div.card-main', [
    h('div.card-title', { class: o.grade === 'broken' ? 'neg' : o.grade === 'kept' ? 'pos' : '' }, `Promesse ${GRADE_NAMES[o.grade]} (${what})`),
    h('div.card-sub', got),
    twice ? h('div.card-sub.warn-text', 'Deuxième promesse à la limite de suite : elle compte comme une promesse rompue.') : null,
    h('div.card-sub', VERDICT_SAY[o.grade]),
    v.makeGood != null ? h('label.check', [
      h('input.pact-make', { type: 'checkbox', checked: makeGoodOn, disabled: c.cash < v.makeGood }),
      h('span', c.cash < v.makeGood ? `Dédommager le conseil · ${money(v.makeGood)} : pas assez de trésorerie.` : `Dédommager le conseil · ${money(v.makeGood)} : le verdict devient « à la limite ».`),
    ]) : null,
  ])]);
}

// An 1, fin juin : le conseil se présente et demande la première promesse (choix du propriétaire 2026-12-20). Ce que dit
// la présidente dans le film d'accueil, avant la fenêtre de la réunion.
export function pactIntroText(state, c) {
  return [
    h('p', 'Le conseil prend place autour de la table. La présidente les présente en deux phrases, puis pose la règle.'),
    h('p', `« Vous voulez plus de navires et plus de marge à la banque ? Promettez-nous quelque chose pour l'exercice qui s'ouvre, et tenez-le : nous jugerons fin juin ${meetingYear(state)}. Nous sommes là pour gagner de l'argent, pas pour entendre des excuses. »`),
    h('p.hint', `Votre charte jusqu'ici : ${pactRoom(c)} navires, la banque prête ${pctOf(PACT.floor)} de la flotte. La fenêtre qui suit montre chaque promesse et ce qu'elle donnerait.`),
  ];
}

// La ligne d'un concurrent (Bureau → Concurrents) : son pacte et son dernier verdict.
export function pactLine(c) {
  const P = c.pact;
  if (!P || P.stage === 'charter' || P.stage === 'legacy') return null;
  return h('div.small.muted', [
    h('span', P.kind ? `💼 Pacte : ${TIER_NAMES[P.tier]}, ${KIND_NAMES[P.kind]}` : '💼 Pacte : aucune promesse'),
    P.last ? h('span', ` · dernière promesse ${GRADE_NAMES[P.last.grade]}`) : null,
    P.watch ? h('span', ' · sous surveillance') : null,
    P.buys ? h('span.warn-text', ` · ${P.buys} tentative(s) de rachat d'ici fin juin`) : null,
    P.kind && P.reward === 'buys' ? h('span', ' · promet des rachats') : null,
  ]);
}

// Après un rachat (Bureau → Concurrents) : la flotte au-delà du pacte, et la part que prendraient les actionnaires.
export function pactAfter(c, after) {
  const k = after - pactRoom(c);
  return k > 0 ? h('span.warn-text', ` 💼 Pacte : ${pactRoom(c)} navires ; ${k} de plus, les actionnaires prendraient ${pctOf(cutShare(k))} du bénéfice du mois.`) : null;
}

// ---------- Les films du pacte (ui/bigboard.js, scène « pact », fil des scènes) ----------
// La feuille des limites : ships navires dessinés (8 au plus), dont les more derniers gagnés par la promesse (pleins
// quand elle est tenue, barrés quand elle est rompue). sheet : { ships, more } d'avant la réunion, pour les films du
// verdict et du dédommagement ; sinon, la limite d'aujourd'hui.
export function pactFilm(c, kind, { text = '', pick = null, sheet = null } = {}) {
  const P = c.pact, ships = Math.min(8, sheet?.ships ?? P.limit), more = Math.max(0, Math.min(ships, sheet?.more ?? P.limit - P.prevLimit));
  return { title: 'Réunion des actionnaires', text, color: c.color, variant: { kind, me: { color: c.color, logo: c.logo }, ships, more, pick } };
}
// Avant la réunion : la feuille du pacte jugé, et le verdict en mots (le film du verdict).
export function verdictFilm(c) {
  const P = c.pact, v = P.open?.verdict;
  if (!v) return null;
  const o = outcome(c, v, false), sheet = { ships: P.limit, more: P.limit - P.prevLimit };
  const got = v.money ? `${money(Math.max(0, v.have))} sur ${money(v.need)}` : gapText({ ...v, kind: v.kind });
  return { sheet, opts: pactFilm(c, o.grade, { sheet, text: `Promesse ${GRADE_NAMES[o.grade]} (${KIND_NAMES[v.kind]}, ${TIER_NAMES[v.tier]}) : ${got}. ${VERDICT_SAY[o.grade]}` }) };
}
// Après le choix : le chèque (s'il y en a un), puis le tampon sur la carte du pacte.
export function pickFilms(c, { kind, tier, paid, sold = null }, sheet) {
  const out = [];
  const signed = (text) => (sold ? `${text} Le conseil vend le ${sold} dès qu'il est libre, et garde le prix.` : text);
  if (paid) out.push(pactFilm(c, 'makegood', { sheet, text: `Dédommagement versé : ${money(paid)}. La présidente prend le chèque sans un mot : le verdict devient « à la limite ».` }));
  out.push(pactFilm(c, 'pick', {
    pick: kind == null ? null : { row: PACT_KINDS.indexOf(kind), col: tier },
    text: signed(kind == null
      ? `Aucune promesse : votre limite reste à ${c.pact.limit} navires, la banque prête ${pctOf(c.pact.bank)} de la flotte.`
      : c.pact.reward === 'buys'
        ? `Promesse signée : ${KIND_NAMES[kind]}, ${TIER_NAMES[tier]}, pour des rachats. Votre limite reste à ${c.pact.limit} navires, la banque prête ${pctOf(c.pact.bank)} de la flotte.`
        : `Promesse signée : ${KIND_NAMES[kind]}, ${TIER_NAMES[tier]}. Votre limite passe à ${c.pact.limit} navires, la banque prête ${pctOf(c.pact.bank)} de la flotte.`),
  }));
  return out;
}
