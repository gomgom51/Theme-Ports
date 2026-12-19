// Une page par victoire (icônes de l'écran principal) : où en est chaque compagnie sur ce chemin,
// et ce qui s'y rattache (hauts faits, records, méfaits ; concurrents et classement dans panels.js).
import { h, date, money, pctOf, dec, tonnes, tonnesShort, confirmBox } from './dom.js';
import { logoBadge, nameInks } from './logos.js';
import { VICTORY, VICTORY_INFO, victoryOn, victoryProgress, shadowLead } from '../sim/victory.js';
import { DEEDS, DEED_IDS, RECORDS, RECORD_IDS, EVIL, EVIL_IDS, HONOURS, deedCount, recordHolder, hon, recordSolid, onPaper, stealFloor, armadaTrack, moralCredit, MORAL } from '../sim/honours.js';
import { repCap, TRUST, portName } from '../sim/core.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { honourSVG, deedIcon } from './trophyart.js';
import { BLACKLIST } from '../sim/shadow.js';
import { ORDER, COUNCIL, shadyWeight } from '../sim/order.js';
import { darkPorts } from '../sim/dark.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { DARK_FLAGS, starIn } from '../sim/mafia.js';
import { flagEl } from './flags.js';
import { boardLines, listLine } from './dark.js';
import { perkChips } from './mafia.js';
import { SEA_RULE, SEA_FUND, seaLevy, seaShares, seaShare, seaHeld, seaScoreText, seaThreats, ghostPts, seaCap, seaReach, nearSea } from '../sim/seas.js';
import { SEAS, SEA_PERKS, seaPerksText } from '../sim/regions.js';
import { FAMILY, FAMILY_MOVES, FAMILY_IDS, familyCheck, buyFamily, councilAhead } from '../sim/family.js';
import { councilNextAt, seatOf } from '../sim/council.js';

const D = 24;
const badge = (c, size = 26) => h('span.badge-wrap', { html: logoBadge(c.logo, c.color, size) });
const bar = (f, cls = '') => h('span.vic-bar', { class: cls }, [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%` } })]);

// ---------- Victoires ----------
// Bouton vers le guide complet (toutes les victoires, hauts faits, trophées et méfaits, et leurs conditions).
const codexLink = (app, tab) => h('button.btn.small.codex-link', { onclick: () => app.open('codex', null, tab) }, '📖 Toutes les victoires, hauts faits, trophées et méfaits');
// Victoire active (ou déjà gagnée par quelqu'un : on garde l'affichage, sans nouvelle victoire possible).
const shownOn = (state, kind) => victoryOn(state, kind) || (state.victoryClaimed && (state.settings.victories?.[kind] ?? true));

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
        h('div.vic-line', [h('b.nm', { 'data-no-tr': '' }, c.name), h('span.vic-pct', pctOf(Math.max(0, Math.min(1, p.frac))))]),
        bar(p.frac, p.frac >= VICTORY.alerts[1] ? 'hot' : p.frac >= VICTORY.alerts[0] ? 'warm' : ''),
        h('div.vic-parts', p.parts.map((x) => h('span.vic-part', { class: x.frac >= 1 ? 'done' : '' }, [`${x.frac >= 1 ? '✓ ' : ''}${x.label} : `, h('b', x.text)]))),
      ]),
    ]))));
    // Une ligne chacune ; la règle complète au survol.
    if (kind === 'reputation') card.append(h('p.small.muted', { title: `Réputation ordinaire plafonnée à 95 ; chacun des cinq premiers hauts faits (onglet Hauts faits) relève le plafond d'un point, jusqu'à 100, et la cible de votre confiance de ${TRUST.deed} points. Niveau ${VICTORY.repLevel + 1} : ${OFFICE_TIERS[VICTORY.repLevel].name.toLowerCase()} (${money(OFFICE_TIERS[VICTORY.repLevel].min)} de valeur nette, un niveau atteint est acquis). Une fois 100 atteint, le compte à rebours de ${VICTORY.repHoldDays} jours démarre ; retombée sous 100 (retards, scandale, dénigrement), votre réputation a ${VICTORY.repHoldGrace} jours pour y revenir, sinon il repart de zéro. Au conseil maritime, le siège qui tient peut se faire soutenir à son tour de l'année : ${COUNCIL.backBoost} points de plus pour la tenue pendant ${COUNCIL.backDays} jours.` },
      `Plafond 95, +1 par haut fait · niveau ${VICTORY.repLevel + 1} · puis tenir ${VICTORY.repHoldDays} jours à 100 (${VICTORY.repHoldGrace} jours pour y revenir).`));
    if (kind === 'legend') card.append(h('p.small.muted', { title: `${solidTip()} Cinq records, puis les garder ${Math.round(VICTORY.legendHoldDays / 30)} mois : tout le monde est prévenu au départ du compte à rebours, qui repart de zéro si un record est perdu.` },
      `Faire mieux que le détenteur lui prend un record ; un record tenu sur le papier se reprend pour de vrai · puis tenir ${Math.round(VICTORY.legendHoldDays / 30)} mois.`));
    if (kind === 'shadow') card.append(h('p.small.muted', { title: `La liste noire tombe quand l'infamie atteint son maximum (affaires noires) : vous serez prévenu avant de franchir la ligne. Elle sort la compagnie du jeu des rachats : personne ne peut la racheter, elle ne rachète personne. Il reste à la ruiner. Chaque gang vous donne une étoile de confiance (✮1 à ✮4) : colis, services puis affaires noires de sa ville ; une affaire trouvée par la douane en fait perdre une. L'ordre des mers baisse avec chaque affaire noire, colis, mois sur la liste, méfait et grosse affaire ; il remonte avec les aides d'urgence, les dénonciations, les hauts faits, les compagnies très respectées, le conseil maritime, et chaque mois tout seul vers ${ORDER.rest}. Tout le monde est prévenu à ${ORDER.low[0]} et à ${ORDER.low[1]}. Sur la liste noire et ✮4 dans les quatre pays, les coups de la famille (plus bas) coupent pour six mois les dénonciations, les mesures du conseil ou les tuyaux à la douane.` }, `✮4 dans les quatre pays, puis l'ordre des mers à ${VICTORY.shadowOrder} tenu ${Math.round(VICTORY.shadowHoldDays / 30)} mois : les compagnies honnêtes le font remonter, et il remonte seul chaque mois.`));
  } else {
    box.append(h('p.small.muted', 'Cette victoire est désactivée pour cette partie, mais ses autres onglets restent utiles.'));
  }
  box.append(card);
  if (kind === 'domination' && on) box.append(seaTable(state, state.companies[me], app.ctx));
  if (kind === 'shadow') box.append(shadowStatus(app, state, state.companies[me]));
  return box;
}
// La règle des mers en entier (au survol du titre du tableau ; la carte de la course en donne l'essentiel).
const levyPct = () => `${dec(SEA_FUND.levy * 100, 1)} %`; // le droit de la mer, par mer au-delà de la première
const seaRuleTip = () => `Une mer sans maître va à la compagnie qui y fait plus de la moitié des tonnes chargées des douze derniers mois (${tonnesShort(SEA_RULE.floor)} au moins en tout, sinon à personne). Ensuite, elle reste à son maître tant que personne n'y en charge plus que lui, et passe à celle qui le dépasse ; elle n'est plus à personne si son maître n'y a plus une tonne sur douze mois. Un voyage payé (contrat, négoce, aide d'urgence), parti la cale à moitié pleine au moins, compte ${seaScoreText()}, dans la mer où il charge et dans celle où il livre. Les affaires noires et les colis ne comptent pas. Une compagnie tient au plus autant de mers que son niveau de bureau ; à son plafond, elle n'en prend pas d'autre. Droit de la mer : chaque mois, une compagnie paie ${levyPct()} de sa valeur nette pour chaque mer tenue au-delà de la première ; la somme va, à parts égales, à la caisse des chargeurs de chacune de ses mers. La compagnie qui prend une mer à son maître touche ${pctOf(SEA_FUND.share)} de sa caisse ; le conseil des chargeurs garde le reste, et toute la caisse si la mer retombe à personne. À ${VICTORY.domSeas} mers, le compte à rebours de ${Math.round(VICTORY.domHoldDays / 30)} mois démarre et tout le monde est prévenu ; il repart de zéro sous ${VICTORY.domSeas}. Rachats (onglet Concurrents) : les navires gardés comptent pour vous dès le rachat ; les tonnes de la compagnie rachetée restent dans ses mers, à personne, jusqu'à sortir des douze mois. Racheter ou ruiner tous les concurrents en course gagne aussitôt (une compagnie de la liste noire ne s'achète pas et ne compte pas pour cela).`;
// Le tableau des mers (Maître des mers, choix du propriétaire 2026-12-15 ; sept mers le 2026-12-17) : chaque mer, les tonnes
// de chaque compagnie sur douze mois (barre à leurs couleurs ; trait à la moitié pour une mer sans maître), son maître et
// ses tonnes, et les vôtres ; ▲ la plus à portée. Les mers et leurs maîtres sont aussi peints sur la carte tant que la page
// est ouverte (ui/seamap.js).
// Mer à vous : les navires concurrents chargés qui y compteront (sim/seas.js seaThreats, choix du propriétaire 2026-12-16 :
// « a potential ship coming for the steal ») : ⛵ +tonnes, en rouge ⚠ s'ils vous la prennent, la liste au survol.
function threatChip(state, t) {
  const cos = state.companies;
  const lines = t.rivals.map((e) => `${e.ship.name} (${cos[e.co].name}) arrive à ${portName(e.to)} vers le ${date(e.at, true)} : +${tonnesShort(e.pts)}.`);
  const end = !t.lost ? 'À tonnes d\'aujourd\'hui, la mer reste à vous.'
    : `À tonnes d'aujourd'hui, ${cos[t.lost.by].name} vous la prend vers le ${date(t.lost.at, true)}. Pour la garder : y faire des voyages chargés d'ici là.`;
  return h('span.sea-threat', { class: t.lost ? 'lost' : '', title: `Navires concurrents chargés qui vont compter ici.\n${lines.join('\n')}\n${end}` }, `${t.lost ? '⚠' : '⛵'} +${tonnesShort(t.gain)}`);
}
function seaTable(state, me, ctx) {
  const S = seaShares(state), cos = state.companies, n = seaHeld(state, me.id), cap = seaCap(me), funds = state.seaFunds || [];
  const threats = new Map(seaThreats(state, ctx, me.id).map((t) => [t.ix, t]));
  const near = nearSea(state, me.id), full = n >= cap;
  const capTip = cap >= OFFICE_TIERS.length ? `Votre bureau (niveau ${cap}) vous permet de tenir ${cap} mers.`
    : cap > 1 ? `Votre bureau (niveau ${cap}) vous permet de tenir ${cap} mers ; au niveau ${cap + 1} (${money(OFFICE_TIERS[cap].min)} de valeur nette), une de plus.`
    : `Votre bureau (niveau 1) vous permet de tenir une mer ; au niveau 2 (${money(OFFICE_TIERS[1].min)} de valeur nette), une de plus.`;
  const fullTip = n > 1 ? `Vous y chargez assez pour la prendre, mais vous tenez déjà ${n} mers. ${capTip}` : `Vous y chargez assez pour la prendre, mais vous tenez déjà une mer. ${capTip}`;
  const rows = SEAS.map((R) => {
    const r = S[R.ix], ruler = r.ruler;
    // Les tonnes d'une compagnie rachetée restent, à personne (gris), jusqu'à sortir des douze mois (sim/seas.js ghostPts).
    const segs = r.pts.map((p, i) => (p <= 0 ? null : !cos[i].bankrupt ? h('span', { style: { width: `${(p / r.total) * 100}%`, background: cos[i].color }, title: `${cos[i].name} : ${tonnes(p)}` })
      : ghostPts(cos[i]) ? h('span.sea-ghost', { style: { width: `${(p / r.total) * 100}%` }, title: `${cos[i].name}, rachetée : ${tonnes(p)} à personne, jusqu'à sortir des douze mois` }) : null));
    const who = ruler == null ? h('span.muted', r.total < SEA_RULE.floor ? 'trop peu de trafic' : 'personne')
      : ruler === me.id ? h('b', ['à vous', ` · ${tonnesShort(r.pts[me.id])}`]) // votre compagnie à l'encre, comme .co.mine
      : h('span', [badge(cos[ruler], 16), ' ', h('b', { 'data-no-tr': '', style: { color: nameInks(cos[ruler].color)?.ink ?? cos[ruler].color } }, cos[ruler].name), ` ${tonnesShort(r.pts[ruler])}`]);
    const mine = !(r.pts[me.id] > 0) || r.total < SEA_RULE.floor ? '' : ruler == null ? `vous ${pctOf(seaShare(r, me.id))}` : `vous ${tonnesShort(r.pts[me.id])}`;
    const capped = ruler !== me.id && full && seaReach(r, me.id) > 1;
    // La caisse des chargeurs de la mer (choix du propriétaire 2026-12-19) : ce que touchera qui la prend à son maître.
    // Celles des autres maîtres (à prendre) à l'encre, la vôtre en gris ; pas de 💰 (= argent qui vous revient).
    const box = ruler != null ? funds[R.ix] || 0 : 0;
    const fundChip = box >= 1000 ? h('span.sea-fund', { class: ruler === me.id ? '' : 'prize', title: ruler === me.id
      ? `Caisse des chargeurs : ${money(box)}, payés par votre droit de la mer. Qui vous prend cette mer en touche ${pctOf(SEA_FUND.share)} (${money(box * SEA_FUND.share)}).`
      : `Caisse des chargeurs : ${money(box)}, payés par le droit de la mer de son maître. Prendre cette mer à son maître en rapporte ${pctOf(SEA_FUND.share)} (${money(box * SEA_FUND.share)}).` }, [h('span', 'caisse'), ' ', h('span', money(box))]) : h('span.sea-fund');
    return h('div.sea-row', { class: ruler === me.id ? 'mine' : '' }, [
      h('span.sea-name', [h('span', R.name), r === near && !full ? h('span.sea-near', { title: 'La mer la plus proche de basculer pour vous' }, ' ▲ à portée') : null]),
      h('span.sea-bar', { title: ruler == null ? `${tonnes(r.total)} sur douze mois · le trait : la moitié, à dépasser pour la prendre` : `${tonnes(r.total)} sur douze mois` }, [...segs, ruler == null ? h('i') : null]),
      h('span.sea-who', who),
      ruler === me.id && threats.has(R.ix) ? h('span.sea-mine', threatChip(state, threats.get(R.ix)))
        : h('span.sea-mine', capped ? { class: 'capped', title: fullTip } : {}, capped ? (mine ? `${mine} · plafond` : 'plafond') : ruler === me.id ? '' : mine),
      fundChip,
    ]);
  });
  // Le droit de la mer, une phrase entière par cas (la traduction ne recolle pas des morceaux).
  const levy = seaLevy(state, me.id, n);
  const levyLine = n > 1 ? `Droit de la mer : ${money(levy)} par mois pour vos ${n} mers (${levyPct()} de votre valeur nette pour chacune au-delà de la première), versés à leurs caisses des chargeurs. Qui vous prend une mer touche ${pctOf(SEA_FUND.share)} de sa caisse.`
    : `Droit de la mer : rien pour une mer ; au-delà, ${levyPct()} de votre valeur nette par mois pour chaque mer en plus, versés à leurs caisses des chargeurs. Prendre une mer à son maître rapporte ${pctOf(SEA_FUND.share)} de sa caisse.`;
  return h('div.vic-card.sea-table', [
    h('div.sea-title', { title: seaRuleTip() }, [h('b', 'Les sept mers'), h('span.small.muted', `vous en tenez ${n} sur ${VICTORY.domSeas} · tonnes chargées des 12 derniers mois`)]),
    ...rows,
    h('p.small.muted.sea-cap', { title: capTip }, `Une mer par niveau de bureau : vous pouvez en tenir ${cap}.`),
    h('p.small.muted.sea-levy', levyLine),
    h('p.small.muted.sea-perks', { title: `Dans les ports d'une mer que vous tenez, pour vous comme pour vos concurrents : droits de port −${pctOf(SEA_PERKS.fees)} à l'arrivée (en plus du record « Toutes les escales ») ; chaque nouveau contrat a une seconde chance d'être une affaire en or, gardée à vous seul ${SEA_PERKS.goldenDays} jours puis ouverte à tous ; démarchage des chargeurs +${Math.round(SEA_PERKS.prospect * 100)} points de chance. ⛵ sur une mer à vous : des navires concurrents chargés vont y compter (⚠ en rouge : assez pour vous la prendre).` },
      `Mer tenue : ${seaPerksText()}.`),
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
// Ce que « pour de vrai » veut dire (part solide d'un record), au survol.
export const solidTip = () => `Pour de vrai : cale remplie à ${pctOf(HONOURS.solidFill)} au moins et voyage payant, navires gardés ${Math.round(HONOURS.solidDays / 30)} mois. Un record tenu sur le papier se reprend par un concurrent qui fait mieux pour de vrai (dès la moitié du seuil), même un record « complet ».`;
// id : le record, pour dire s'il est tenu sur le papier ou solide (les méfaits n'ont pas de part « papier »).
export function holderLine(state, rec, R, mineId, id = null) {
  if (!rec) return h('span.muted', `Non attribué · seuil : ${R.fmt(R.min())}`);
  const c = state.companies[rec.holder];
  const grade = id && R.solid && rec.solid != null ? (onPaper(rec, id)
    ? h('span.warn-text', { title: solidTip() }, ` · sur le papier (${R.fmt(rec.solid)} pour de vrai)`)
    : h('span.good', { title: solidTip() }, ' · solide')) : null;
  // Un morceau de texte par partie : la traduction anglaise reconnaît chacune.
  return h('span', [rec.holder === mineId ? h('b', 'À vous') : h('b', { 'data-no-tr': '' }, c?.name || '?'), ` · ${R.fmt(rec.value)}`, c?.bankrupt ? ' (compagnie disparue)' : null, grade]);
}
// Où en est la compagnie pour un record ou un méfait : barre vers le seuil (non attribué), vers le détenteur à
// battre, ou, pour un record tenu sur le papier ou « complet », vers la part solide qui le reprend.
export function recordProgress(state, me, kind, id) {
  const R = (kind === 'evil' ? EVIL : RECORDS)[id], rec = recordHolder(state, id, kind), v = R.value(state, me);
  const bar = (k) => h('span.rec-bar', [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%` } })]);
  const solidR = kind !== 'evil' && !!R.solid;
  if (rec?.holder === me.id) return solidR && onPaper(rec, id)
    ? h('div.small.warn-text', { title: solidTip() }, `À vous, sur le papier : ${R.fmt(recordSolid(state, id, me))} pour de vrai. Un concurrent qui fait mieux pour de vrai vous le reprend.`)
    : h('div.small.good', `À vous : ${R.fmt(rec.value)}`);
  const s = solidR ? recordSolid(state, id, me) : 0, hs = rec?.solid ?? rec?.value ?? 0;
  // Se reprend pour de vrai : record « complet », tenu sur le papier, ou part solide encore trop courte pour le battre.
  if (rec && solidR && (R.binary || onPaper(rec, id) || s < hs)) {
    const need = Math.max(hs + 1, stealFloor(id));
    return h('div.rec-progress', { title: solidTip() }, [bar(s / Math.max(1e-9, need)), h('div.small.muted', `Vous : ${R.fmt(s)} pour de vrai · pour le reprendre : ${R.fmt(need)} pour de vrai`)]);
  }
  if (kind !== 'evil' && id === 'armada') return armadaProgress(state, me, rec, bar);
  const target = rec ? rec.value : R.min();
  const miss = R.missing ? R.missing(state, me) : null;
  return h('div.rec-progress', [bar(v / Math.max(1e-9, target)), h('div.small.muted', rec ? `Vous : ${R.fmt(v)} · à battre : plus de ${R.fmt(rec.value)}` : `Vous : ${R.fmt(v)} / ${R.fmt(target)}`),
    miss && miss.length ? h('details.rec-missing', [h('summary.small', `Il vous manque : ${miss.length}`), h('div.small', miss.flatMap((m, i) => [i ? ', ' : null, h('span', m)]))]) : null]);
}
// L'Armada : la flotte à réunir (le seuil, ou un navire de plus que le détenteur), les mois gardés et les fois où tous ses
// navires ont travaillé en même temps (sim/honours.js armadaTrack).
function armadaProgress(state, me, rec, bar) {
  const n = rec ? rec.value + 1 : HONOURS.armada, a = armadaTrack(state, me, n), months = Math.round(HONOURS.armadaDays / 30);
  const fleet = Math.min(a.fleet, n), held = Math.min(months, Math.floor(a.days / 30)), busy = Math.min(a.busy, HONOURS.armadaBusy);
  const k = (fleet / n + held / months + busy / HONOURS.armadaBusy) / 3;
  return h('div.rec-progress', [bar(k), h('div.small.muted', `Pour ${n} navires : flotte ${fleet} / ${n} · gardée ${held} / ${months} mois · tous au travail en même temps ${busy} / ${HONOURS.armadaBusy} fois`)]);
}
// L'avantage d'une distinction (texte `perk`, sim/honours.js et sim/perks.js), dit sur sa carte avant même qu'elle soit
// gagnée (onglets des victoires, guide, fiche du bureau).
export const perkLine = (D) => (D?.perk ? h('div.small.honour-perk', [h('b', 'Avantage :'), ' ', h('span', D.perk)]) : null);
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
    const v = R.value(state, me);
    return h('div.trophy-card', { class: `${kind}${mine ? ' mine' : ''}${rec ? '' : ' free'}` }, [
      h('div.trophy-art', { html: honourSVG(kind, id, { size: 64, dim: !rec }) }),
      h('div.grow', [
        h('b', R.name),
        h('div.small', R.text),
        perkLine(R),
        h('div.small.trophy-holder', holderLine(state, rec, R, me.id, kind === 'evil' ? null : id)),
        mine ? null : recordProgress(state, me, kind, id),
        rec && rec.holder !== me.id && rec.holder != null && state.companies[rec.holder] && rec.t != null ? h('div.small.muted', `Depuis le ${date(rec.t, true)}`) : null,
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
  box.append(h('p.small.muted', `Chaque compagnie peut tous les gagner. La réputation ordinaire plafonne à 95 ; chacun des cinq premiers hauts faits relève le plafond d'un point et la cible de votre confiance de ${TRUST.deed} points. Votre plafond : ${Math.floor(repCap(me))}.`));
  box.append(perkRule('deed'));
  // Crédit moral (sim/honours.js) : les retards et avaries pardonnés par les hauts faits tenus.
  const mc = moralCredit(state, me);
  box.append(h('p.small', { class: mc.total ? 'good' : 'muted' }, mc.total
    ? `Crédit moral : chaque haut fait tenu pardonne une livraison en retard ou avariée par an (la pénalité du chargeur reste, votre confiance ne baisse pas). Il vous en reste ${mc.left} sur ${mc.total} sur les ${MORAL.days} derniers jours.`
    : 'Crédit moral : chaque haut fait tenu pardonnera une livraison en retard ou avariée par an (la pénalité du chargeur reste, votre confiance ne baisse pas).'));
  box.append(h('div.deed-grid', DEED_IDS.map((id) => {
    const Dd = DEEDS[id], got = H.deeds[id];
    const p = got ? null : Dd.progress(state, me);
    return h('div.deed-card', { class: got ? 'got' : p?.impossible ? 'impossible' : '' }, [
      h('span.deed-medal', [h('span.deed-ribbon'), h('span.deed-disc', { html: deedIcon(id, Dd.icon) })]),
      h('div.grow', [
        h('b', Dd.name),
        h('div.small', Dd.text),
        perkLine(Dd),
        got ? h('div.small.good', `Gagné le ${date(got, true)}`) : h('div', [bar(p.frac), h('div.small.muted', p.text)]),
      ]),
    ]);
  })));
  return box;
}
// Records (victoire « Compagnie légendaire ») ou méfaits (côté ombre).
export function recordsTab(app, kind) {
  const box = h('div.trophies');
  box.append(codexLink(app, kind === 'evil' ? 'mefaits' : 'trophees'));
  if (kind === 'evil') {
    box.append(h('h3', 'Méfaits'));
    box.append(h('p.small.muted', 'Les records de l\'ombre, mêmes règles. Personne ne les applaudit, mais chacun sait qui les détient : leurs preuves sinistres s\'étalent sur le bureau.'));
  } else {
    box.append(h('h3', 'Records'));
    box.append(h('p.small.muted', { title: `Un seul détenteur à la fois. Le premier qui atteint le seuil prend le record ; les records chiffrés se battent ensuite en faisant mieux que le détenteur. ${solidTip()} Les trophées trônent sur l'étagère du bureau de leur détenteur.` }, 'Un seul détenteur à la fois ; faire mieux le prend, et un record tenu sur le papier se reprend pour de vrai.'));
  }
  box.append(perkRule(kind === 'evil' ? 'evil' : 'record'));
  box.append(recordCards(app, kind));
  return box;
}
