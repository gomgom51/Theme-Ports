// Pacte des actionnaires (sim/pact.js, doc 12) : l'onglet Bureau → Actionnaires, la réunion de fin juin (le verdict,
// le dédommagement, la promesse de l'exercice), la ligne d'un concurrent. Le conseil est raide : il est là pour gagner de
// l'argent, pas pour entendre des excuses. Les scènes (accueil, verdicts, lettre, auditeur) viendront du fil des scènes.
import { h, money, pctOf, num, numMax1, date, bar, dialog, confirmBox, fold } from './dom.js';
import {
  PACT, PACT_KINDS, KIND_NAMES, GRADE_NAMES, progress, outcome, tierGives, goalOf, risky, pickPact, missText, gapText,
  yearStats, cutShare, pactRoom, provision, buysFor,
} from '../sim/pact.js';
import { shipsOf, assetWorth, bankShare } from '../sim/core.js';
import { creditBonus } from '../sim/perks.js';
import { dateOf } from '../sim/util.js';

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
  if (kind === 'respect') return s.rep >= PACT.holdFrom ? `réputation ${Math.floor(s.rep)}` : `réputation ${s.repGain >= 0 ? '+' : '−'}${num(Math.abs(Math.floor(s.repGain)))}`;
  return s.won > 1 ? `${s.won} distinctions` : `${Math.max(0, s.won)} distinction`;
}
const VERDICT_SAY = {
  kept: 'Le conseil hoche la tête et signe vos nouvelles limites.',
  short: 'Silence. Un trait de crayon rouge sous le chiffre : vos limites restent, le pacte suivant donne un navire de moins à chaque palier.',
  broken: 'Le marteau tombe. Votre limite de navires recule, le pacte suivant donne un navire de moins à chaque palier et moins de crédit, et le marché l\'apprendra.',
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
  if (P.watch) box.append(h('p.warn-text', '⚠ Sous surveillance : deux promesses rompues de suite. Le conseil n\'offre que le palier prudent, sans navire de plus, jusqu\'à ce qu\'une promesse soit tenue.'));
  if (P.stage === 'charter') {
    box.append(h('p', `Charte de départ : jusqu'à ${PACT.charter} navires sans part des actionnaires, et la banque prête ${pctOf(PACT.floor)} de la flotte. Fin juin ${y}, le conseil se présente et vous demande votre première promesse : plus de navires et plus de crédit viendront avec elle. Voici où vous en êtes sur chacune, vos premiers mois portés à une année :`));
  } else if (P.stage === 'legacy') {
    box.append(h('p', `Votre compagnie existait avant le pacte : jusqu'à la réunion de fin juin ${y}, sa flotte d'aujourd'hui (${limit} navires) et le crédit d'avant. Le premier pacte partira de là.`));
  } else if (P.kind) box.append(promiseCard(state, c));
  else box.append(h('p', P.stage === 'intro'
    ? `Le conseil s'est présenté. Fin juin ${y}, il vous demandera une promesse : plus de navires et plus de crédit viendront avec elle. Voici où vous en êtes sur chacune, pour l'exercice en cours :`
    : `Aucune promesse cette année : la limite reste à ${limit} navires, la banque prête ${pctOf(PACT.floor)} de la flotte. Voici où vous en êtes sur chacune, pour l'exercice en cours :`));
  if (!P.kind && P.stage !== 'legacy') box.append(optionsTable(state, c, { stats: yearStats(state, c, true), worth: Math.max(1e6, assetWorth(state, c.id)), rep: c.reputation }));
  if (P.last) {
    const L = P.last, what = `${KIND_NAMES[L.kind]}, ${TIER_NAMES[L.tier]}`;
    box.append(h('p.hint', L.paid
      ? `Exercice clos en juin ${L.year} : promesse ${GRADE_NAMES[L.grade]} (${what}), après un dédommagement de ${money(L.paid)}.`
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
  if (v.grade === 'broken') return `À prévoir fin juin : rien, le conseil ne rachète pas une promesse après un « juste » (à ce rythme, ${money(v.have)} sur ${money(v.need)}).`;
  return `À prévoir fin juin : rien, à ce rythme (${money(v.have)} sur ${money(v.need)}).`;
}
// La promesse en cours : l'objectif, où l'on en est, le rythme, ce qu'il faudra payer, et ce que coûterait de la manquer.
function promiseCard(state, c) {
  const P = c.pact, p = progress(state, c), v = provision(state, c);
  const pace = p.hold || p.kind === 'dividend' ? null : p.elapsed;
  return h('div.card', [h('div.card-main', [
    h('div.card-title', `💼 Promesse : ${KIND_NAMES[P.kind]}, ${TIER_NAMES[P.tier]}`),
    h('div.card-sub', `D'ici fin juin ${meetingYear(state)} : ${goalText(P.kind, P.tier, P.start.worth, P.hold)}.`),
    P.reward === 'buys' ? h('div.card-sub', `Elle vous rapporte des rachats : tenue, ${buysFor('kept', P.tier)} tentative(s) de rachat accordée(s) à la réunion, jusqu'à la suivante ; juste, une de moins ; rompue, aucune.`) : null,
    bar(p.ratio, { good: 1, warn: pace ?? 0.75, label: pace != null ? `${pctOf(Math.max(0, Math.min(1, p.ratio)))} fait, ${pctOf(pace)} de l'exercice passé` : '' }),
    h('div.card-sub', { class: p.behind ? 'warn-text' : '' }, p.kind === 'dividend'
      ? (p.behind ? `Votre trésorerie (${money(Math.max(0, c.cash))}) ne paierait pas le dividende aujourd'hui.` : 'Votre trésorerie paierait le dividende aujourd\'hui.')
      : p.behind ? `En retard sur le rythme : ${gapText(p)}.` : `Dans les temps : ${gapText(p)}.`),
    v ? h('div.card-sub', { class: v.cash < v.pay ? 'warn-text' : '' }, provisionLine(v)) : null,
    h('div.card-sub.muted', missText(c)),
  ])]);
}
// Les douze promesses (genre × palier) : ce que chacune donnerait et ce qu'en dit l'exercice clos. pick : à la réunion,
// un bouton par promesse ; sans lui, la même grille pour se préparer.
// reward : ce que rapportent les promesses de la grille, des navires (tout de suite) ou des tentatives de rachat (tenue).
function optionsTable(state, c, { stats, worth, rep, o = null, pick = null, reward = 'ships' }) {
  const after = o || { base: pactRoom(c), pen: c.pact.pen, watch: c.pact.watch };
  const hold = rep >= PACT.holdFrom;
  return h('table.table.pact-grid', [
    h('thead', h('tr', [h('th', ''), ...TIER_NAMES.map((t, i) => {
      const G = tierGives(c, i, after, reward);
      return reward === 'buys'
        ? h('th', { title: `Navires sans part des actionnaires : ${after.base}, sans navire de plus. La banque prête ${pctOf(G.bank)} de la flotte. Tenue, la promesse vous vaudra ${G.buys} tentative(s) de rachat à la réunion suivante, jusqu'à celle d'après.` }, [h('div', t), h('div.small.muted', `${G.buys} tentative(s) si tenue · banque ${pctOf(G.bank)}`)])
        : h('th', { title: `Navires sans part des actionnaires : ${after.base + G.ships}. La banque prête ${pctOf(G.bank)} de la flotte.` }, [h('div', t), h('div.small.muted', `${after.base + G.ships} navires · banque ${pctOf(G.bank)}`)]);
    })])),
    h('tbody', PACT_KINDS.map((k) => h('tr', [
      h('td', [h('b', KIND_NAMES[k]), h('div.small.muted', `cet exercice : ${statText(k, stats)}`)]),
      ...TIER_NAMES.map((_, i) => {
        const off = after.watch && i > 0, bad = risky(k, i, stats);
        const label = [h('div.small', goalText(k, i, worth, hold)), bad ? h('span.tag.warn', 'risqué') : null];
        return h('td', pick && !off
          ? h('button.btn.small.pact-pick', { class: bad ? 'ghost' : '', onclick: () => pick(k, i) }, label)
          : h('div', { class: off ? 'muted' : '' }, label));
      }),
    ]))),
  ]);
}
function rulesList() {
  return h('ul.small', [
    h('li', `Promesse tenue : vos limites restent, le pacte suivant comme d'habitude. À ${PACT.repHigh} de réputation ou plus, ${pctOf(PACT.repKept)} suffisent, et chaque pacte donne un navire de plus ; sous ${PACT.repLow}, un de moins.`),
    h('li', `Juste (au moins ${pctOf(PACT.short)}, ou une distinction de moins) : vos limites restent, le pacte suivant donne un navire de moins à chaque palier. Deux « justes » de suite comptent comme une promesse rompue.`),
    h('li', `Rompue : la limite de navires revient où elle était avant le pacte, le pacte suivant donne un navire de moins à chaque palier et ${num(PACT.missBank * 100)} points de moins de plafond bancaire, confiance −${PACT.brokenTrust}. Deux de suite : sous surveillance, le palier prudent seulement, sans navire de plus, jusqu'à une promesse tenue.`),
    h('li', `Bénéfice ou dividende manqué : à la réunion, vous pouvez dédommager le conseil, ce qui manque fois ${numMax1(PACT.makeGood)}, et le verdict devient « juste ». Le respect et les honneurs ne s'achètent pas.`),
    h('li', `Rien n'est saisi : une flotte au-delà de sa limite garde ses navires et paie la part des actionnaires ; une dette au-delà du plafond n'est jamais rappelée, la banque ne prête simplement plus. Le plafond ne descend jamais sous ${pctOf(PACT.floor)}.`),
    h('li', `Navires ou rachats, pas les deux : une promesse donne des navires de plus dès la signature, ou des tentatives de rachat (${PACT.buys.join(', ')} selon le palier), accordées à la réunion suivante si elle est tenue (une de moins si elle est juste, aucune si elle est rompue) et valables jusqu'à la réunion d'après. Chaque offre de rachat ou créance en use une, qu'elle aboutisse ou non.`),
    h('li', 'Lettres du conseil à six et à trois mois de la réunion, si la promesse prend du retard.'),
  ]);
}

// ---------- La réunion de fin juin ----------
let makeGoodOn = false; // le dédommagement coché, gardé quand la fenêtre se redessine
let rewardOn = 'ships'; // ce que rapporte la promesse choisie : des navires ou des tentatives de rachat
// Rend la promesse choisie ({ kind, tier, paid }), ou null si la réunion est remise à plus tard.
export async function pactMeeting(app) {
  const { state } = app, c = app.company(), P = c.pact;
  if (!P?.open) return null;
  makeGoodOn = false; rewardOn = 'ships';
  const { verdict, stats, start } = P.open;
  const year = dateOf(state.t).getUTCFullYear() + (dateOf(state.t).getUTCMonth() >= PACT.month ? 0 : -1);
  return dialog({
    title: `💼 Réunion des actionnaires · fin juin ${year}`, wide: true, cls: 'pact-meeting',
    buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }],
    body: (close) => {
      const wrap = h('div');
      const draw = () => {
        const o = outcome(c, verdict, makeGoodOn);
        const pick = async (kind, tier) => {
          const words = kind == null
            ? `Aucune promesse : votre limite reste à ${o.base} navires, la banque prête ${pctOf(PACT.floor)} de la flotte, rien n'est jugé.`
            : rewardOn === 'buys'
              ? `${KIND_NAMES[kind]}, ${TIER_NAMES[tier]} : ${goalText(kind, tier, start.worth, start.rep >= PACT.holdFrom)}. Pas de navire de plus : tenue, elle vous vaudra ${PACT.buys[tier]} tentative(s) de rachat à la réunion de fin juin ${year + 1}. Elle ne se change pas d'ici là.`
              : `${KIND_NAMES[kind]}, ${TIER_NAMES[tier]} : ${goalText(kind, tier, start.worth, start.rep >= PACT.holdFrom)}. Elle ne se change pas avant la réunion de fin juin ${year + 1}.`;
          if (!await confirmBox(kind == null ? 'Aucune promesse' : 'Promesse ferme', words, kind == null ? 'Ne rien promettre' : 'Promettre')) return;
          const paid = makeGoodOn && verdict?.makeGood != null ? verdict.makeGood : 0;
          const r = pickPact(state, c.id, { kind, tier, makeGood: makeGoodOn, reward: rewardOn });
          if (r.ok) { app.refresh(); close({ kind, tier, paid, reward: rewardOn }); }
        };
        wrap.replaceChildren(...[ // sans les absents (replaceChildren écrirait « null » à l'écran)
          h('p', 'Le conseil prend place. Il est là pour gagner de l\'argent, pas pour entendre des excuses.'),
          verdict ? verdictBlock(c, verdict, o) : h('p', P.stage === 'legacy' ? `Votre premier pacte part de votre flotte d'aujourd'hui : ${o.base} navires.` : `Premier pacte. Il part de votre charte : ${o.base} navires.`),
          o.watch ? h('p.warn-text', '⚠ Sous surveillance : le palier prudent seulement, sans navire de plus, jusqu\'à une promesse tenue.') : null,
          grantLine(verdict, o, year),
          h('h3', 'Votre promesse pour l\'exercice qui s\'ouvre'),
          h('div.pact-reward', [h('span', 'Elle vous rapporte : '),
            h('button.chip', { class: rewardOn === 'ships' ? 'active' : '', onclick: () => { rewardOn = 'ships'; draw(); } }, 'des navires'),
            h('button.chip', { class: rewardOn === 'buys' ? 'active' : '', onclick: () => { rewardOn = 'buys'; draw(); } }, 'des rachats')]),
          h('p.hint', rewardOn === 'buys'
            ? `Des rachats : pas de navire de plus ; tenue, la promesse vous vaudra des tentatives de rachat à la réunion de fin juin ${year + 1}, jusqu'à la suivante. « risqué » : l'exercice clos ne l'aurait pas tenue.`
            : `« risqué » : l'exercice clos ne l'aurait pas tenue. À ${PACT.repHigh} de réputation ou plus, chaque palier donne un navire de plus ; sous ${PACT.repLow}, un de moins.`),
          optionsTable(state, c, { stats, worth: start.worth, rep: start.rep, o, pick, reward: rewardOn }),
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
    twice ? h('div.card-sub.warn-text', 'Deuxième « juste » de suite : elle compte comme une promesse rompue.') : null,
    h('div.card-sub', VERDICT_SAY[o.grade]),
    v.makeGood != null ? h('label.check', [
      h('input.pact-make', { type: 'checkbox', checked: makeGoodOn, disabled: c.cash < v.makeGood }),
      h('span', c.cash < v.makeGood ? `Dédommager le conseil · ${money(v.makeGood)} : pas assez de trésorerie.` : `Dédommager le conseil · ${money(v.makeGood)} : le verdict devient « juste ».`),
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

// ---------- Les films du pacte (ui/pactscene.js, scène « pact », fil des scènes) ----------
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
export function pickFilms(c, { kind, tier, paid }, sheet) {
  const out = [];
  if (paid) out.push(pactFilm(c, 'makegood', { sheet, text: `Dédommagement versé : ${money(paid)}. La présidente prend le chèque sans un mot : le verdict devient « juste ».` }));
  out.push(pactFilm(c, 'pick', {
    pick: kind == null ? null : { row: PACT_KINDS.indexOf(kind), col: tier },
    text: kind == null
      ? `Aucune promesse : votre limite reste à ${c.pact.limit} navires, la banque prête ${pctOf(c.pact.bank)} de la flotte.`
      : c.pact.reward === 'buys'
        ? `Promesse signée : ${KIND_NAMES[kind]}, ${TIER_NAMES[tier]}, pour des rachats. Votre limite reste à ${c.pact.limit} navires, la banque prête ${pctOf(c.pact.bank)} de la flotte.`
        : `Promesse signée : ${KIND_NAMES[kind]}, ${TIER_NAMES[tier]}. Votre limite passe à ${c.pact.limit} navires, la banque prête ${pctOf(c.pact.bank)} de la flotte.`,
  }));
  return out;
}
