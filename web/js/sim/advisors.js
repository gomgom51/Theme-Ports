// Conseillers (choix du propriétaire, 2026-12-07) : un guide par chemin de victoire, choisi après le premier contrat
// encaissé (Max, le conseiller par défaut, se présente pendant la visite guidée). Aucun bonus de jeu : il annonce les
// caps franchis vers sa victoire et donne au plus un conseil par mois, tiré des chiffres de la compagnie. Changement
// libre une fois par mois du calendrier du jeu (le premier choix ne compte pas). Les compagnies de l'ordinateur n'en
// ont pas ; chaque compagnie d'un joueur a le sien. Aucun tirage au sort : la suite aléatoire de la partie ne bouge pas.
// Règle n° 1 : les alertes officielles (75 % et 90 % d'une victoire) restent celles de sim/victory.js ; un cap qu'une
// scène du jeu fête déjà (niveau, haut fait, record, liste noire) est seulement coché sur la carte, sans parole.
import { HOURS_PER_DAY, dateOf } from './util.js';
import { netWorth, shipsOf, levelOf, portName, bookTotal } from './core.js';
import { VICTORY, VICTORY_INFO, victoryOn, victoryProgress, activeCompanies, dominationRivals } from './victory.js';
import { hon, deedCount, recordsHeld, recordHolder, RECORDS, DARK_COUNTRIES } from './honours.js';
import { TAKEOVER, sizeRatio, mayBuy, takeoverPrice, netCash, nextBuyout } from './takeover.js';
import { DARK, trustAt, darkPort, grudgeAt } from './dark.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { EMBARGOED } from '../data/sanctions.js';
import { PORT_IDS } from '../data/ports.js';
import { OIL_GOODS } from '../data/goods.js';
import { money, pct, pctOf, dec } from './format.js';

const D = HOURS_PER_DAY;
const MONTH = 365 / 12 * D;

export const ADVISOR_IDS = ['max', 'zafir', 'grace', 'leo', 'viktor'];
// Chemin de chaque conseiller : « riche » (finir le plus riche, et qu'aucun autre ne gagne avant) ou une victoire.
export const ADVISOR_PATH = { max: 'riche', zafir: 'domination', grace: 'reputation', leo: 'legend', viktor: 'shadow' };

// Seuils des caps et des conseils du mois (proposition approuvée le 2026-12-07).
export const ADVISE = {
  endMonths: 15,          // Max : « un an et trois mois avant la fin » (parties à durée fixe)
  rivalAt: 0.75,          // Max : un concurrent à 75 % d'une victoire (l'alerte officielle), comment le freiner
  trust: 90, virtue: 90,  // Grace : confiance 90, vertu 90
  domMonths: [6, 12, 18], // Zafir : mois tenus en tête
  holdMonths: 3,          // Grace et Leo : mois tenus (réputation 100, cinq records)
  emptyShare: 0.3, emptyDays: 90, emptyMin: 3, // conseil : part des voyages à vide sur 90 jours (au moins 3 voyages)
  lossMonths: 6,          // conseil : un navire qui perd de l'argent sur six mois
  worn: 60,               // conseil : un navire sous 60 % d'état
  idleCash: 0.2,          // Max : trésorerie au-delà de 20 % de la valeur nette, sans dette
  recordNear: 0.1,        // Leo : un concurrent à moins de 10 % d'un de vos records
  log: 12,                // paroles gardées dans le carnet du conseiller
};

// L'état du conseiller d'une compagnie d'un joueur (nouvelle partie : Max, pas encore choisi).
export const newAdvisor = (picked = false) => ({ id: 'max', picked, changed: null, done: {}, unread: picked, log: [], tip: null, snaps: {}, recs: [], watch: {} });

// ---------- Changement libre, une fois par mois ----------
const monthIndex = (t) => { const d = dateOf(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const canChange = (state, c) => c.advisor?.changed == null || monthIndex(c.advisor.changed) !== monthIndex(state.t);
// Le premier jour du mois qui suit le dernier changement (date à afficher sur la carte).
export function nextChange(c) {
  const t = c.advisor.changed, d = dateOf(t);
  return t + (Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - d.getTime()) / 3600e3;
}

// Choisir (ou garder) un conseiller. Le premier choix ne compte pas comme un changement. Les caps déjà franchis
// avec le nouveau conseiller sont cochés sans un mot.
export function chooseAdvisor(state, companyId, id) {
  const c = state.companies[companyId], A = c?.advisor;
  if (!A || !ADVISOR_PATH[id]) return { ok: false };
  if (A.picked && id !== A.id && !canChange(state, c)) return { ok: false, why: 'Un seul changement par mois.' };
  if (A.picked && id !== A.id) A.changed = state.t;
  const fresh = !A.picked || id !== A.id;
  A.id = id;
  A.picked = true;
  A.unread = false;
  if (fresh) {
    A.done = {};
    for (const s of stepsOf(state, c, id)) if (s.test()) A.done[s.key] = true;
    A.recs = recordsHeld(state, c.id);
    A.watch = rivalMarks(state, c);
    A.tip = null;
  }
  return { ok: true, fresh };
}

// ---------- Les caps de chaque conseiller ----------
// key ; label (carte) ; test() ; say() : la parole (rien pour un cap coché seulement) ; tick : une scène du jeu le fête
// déjà ; again : le cap se ré-arme quand il ne tient plus (compte à rebours perdu, record perdu).
const step = (key, label, test, say = null, opts = {}) => ({ key, label, test, say, ...opts });
const heldMonths = (state, hold) => (hold ? (state.t - hold.since) / MONTH : 0);
const monthsLeft = (state) => (state.settings.duration * 365 * D - state.t) / MONTH;
const holdMonthsOf = (days) => Math.round(days / 365 * 12);
const rankOf = (state, c) => {
  const own = netWorth(state, c.id);
  return 1 + activeCompanies(state).filter((o) => o.id !== c.id && netWorth(state, o.id) > own).length;
};
// Concurrents en course que la compagnie peut viser par un rachat, du plus à portée au moins à portée.
const prey = (state, c) => dominationRivals(state, c).left.slice().sort((a, b) => sizeRatio(state, c, b) - sizeRatio(state, c, a));

function stepsOf(state, c, id) {
  if (id === 'max') {
    const solo = activeCompanies(state).length < 2;
    return [
      ...[1, 2, 3, 4].map((lv) => step(`lv${lv}`, `Niveau ${lv + 1} · ${money(OFFICE_TIERS[lv].min)}`, () => levelOf(c) >= lv, null, { tick: true })),
      ...(solo ? [] : [step('first', 'Numéro un du classement', () => rankOf(state, c) === 1,
        () => 'Numéro un du classement ! Maintenant, on creuse l\'écart : des cales pleines, des contrats enchaînés, et pas un navire qui dort.')]),
      ...(state.settings.duration ? [step('end', `${ADVISE.endMonths} mois avant la fin`, () => monthsLeft(state) <= ADVISE.endMonths, () => {
        const left = Math.max(1, Math.round(monthsLeft(state)));
        const lead = activeCompanies(state).filter((o) => o.id !== c.id).sort((a, b) => netWorth(state, b.id) - netWorth(state, a.id))[0];
        if (!lead || rankOf(state, c) === 1) return `Plus que ${left} mois avant la fin, et vous êtes numéro un. Gardez la tête : des contrats sûrs, pas de pari.`;
        return `Plus que ${left} mois avant la fin. ${lead.name} vaut ${money(netWorth(state, lead.id) - netWorth(state, c.id))} de plus que vous : visez les gros contrats et vendez ce qui ne rapporte pas.`;
      })] : []),
    ];
  }
  if (id === 'zafir') {
    const months = holdMonthsOf(VICTORY.domHoldDays);
    return [
      step('lv', `Niveau ${TAKEOVER.minLevel + 1} : les rachats s'ouvrent`, () => levelOf(c) >= TAKEOVER.minLevel, null, { tick: true }),
      step('reach', `Un concurrent à portée (${dec(TAKEOVER.size, 1)} fois sa valeur)`, () => mayBuy(c) && prey(state, c).some((r) => sizeRatio(state, c, r) >= TAKEOVER.size), () => {
        const r = prey(state, c)[0];
        return levelOf(c) >= TAKEOVER.minLevel
          ? `${r.name} est à portée : vous valez ${dec(TAKEOVER.size, 1)} fois ce qu'il vaut. Un rachat se paie comptant : gardez de la trésorerie nette.`
          : `${r.name} est à portée : vous valez ${dec(TAKEOVER.size, 1)} fois ce qu'il vaut. Les rachats s'ouvrent au niveau ${TAKEOVER.minLevel + 1}.`;
      }),
      step('buy', 'Un premier concurrent racheté (ou ruiné)', () => hon(c).eliminated > 0,
        () => 'Un concurrent de moins. Maintenant, pesez plus lourd que tous les autres réunis.'),
      step('clock', 'Peser plus que tous les autres réunis', () => !!c.domHold,
        () => `Vous pesez plus lourd que tous les autres réunis. Tenez ${months} mois : pas de dette inutile, et surveillez les coups bas.`, { again: true }),
      ...ADVISE.domMonths.filter((m) => m < months).map((m) => step(`dom${m}`, `${m} mois en tête`, () => heldMonths(state, c.domHold) >= m,
        () => `${m} mois en tête. Encore ${months - m} mois, et les mers sont à vous.`, { again: true })),
    ];
  }
  if (id === 'grace') {
    const months = holdMonthsOf(VICTORY.repHoldDays);
    return [
      step('trust', `Confiance ${ADVISE.trust}`, () => (c.confidence ?? 0) >= ADVISE.trust,
        () => `Confiance ${ADVISE.trust} : les chargeurs vous suivent. Gardez vos livraisons à l'heure.`),
      step('virtue', `Vertu ${ADVISE.virtue}`, () => (c.virtue ?? 0) >= ADVISE.virtue,
        () => `Vertu ${ADVISE.virtue} : la presse vous aime. Restez loin du pétrole et des affaires louches.`),
      ...Array.from({ length: VICTORY.repDeeds }, (_, i) => step(`deed${i + 1}`, `Hauts faits : ${i + 1} / ${VICTORY.repDeeds}`, () => deedCount(c) > i, null, { tick: true })),
      step('lv', `Niveau ${VICTORY.repLevel + 1}`, () => levelOf(c) >= VICTORY.repLevel, null, { tick: true }),
      step('rep', 'Réputation 100 : la tenue commence', () => !!c.repHold,
        () => `Réputation parfaite. Tenez-la ${months} mois sans retomber sous ${VICTORY.repHoldFloor} : chaque retard compte.`, { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.repHold) >= ADVISE.holdMonths,
        () => `${ADVISE.holdMonths} mois tenus. Encore ${months - ADVISE.holdMonths} : restez irréprochable.`, { again: true }),
    ];
  }
  if (id === 'leo') {
    const months = holdMonthsOf(VICTORY.legendHoldDays);
    return [
      ...Array.from({ length: VICTORY.legendRecords }, (_, i) => step(`rec${i + 1}`, `Records : ${i + 1} / ${VICTORY.legendRecords}`, () => recordsHeld(state, c.id).length > i, null, { tick: true, again: true })),
      step('hold0', `${VICTORY.legendRecords} records : la tenue commence`, () => !!c.legendHold,
        () => `${VICTORY.legendRecords} records ! Tenez-les ${months} mois. Les autres vont essayer de vous en prendre un : tenez-les pour de vrai, cales pleines.`, { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.legendHold) >= ADVISE.holdMonths,
        () => `${ADVISE.holdMonths} mois avec ${VICTORY.legendRecords} records. Encore ${months - ADVISE.holdMonths} : défendez le plus fragile.`, { again: true }),
    ];
  }
  // viktor
  const H = hon(c);
  const years = c.blacklisted ? (state.t - c.blacklisted.t) / (365 * D) : 0;
  return [
    step('parcel', 'Premier colis discret', () => H.parcels > 0,
      () => 'Premier colis. Personne n\'a rien vu. Continuez : les gangs aiment les habitués.'),
    step('open', 'Affaires noires ouvertes dans un port', () => PORT_IDS.some((p) => darkPort(p) && trustAt(c, p) >= DARK.trust), () => {
      const p = PORT_IDS.find((x) => darkPort(x) && trustAt(c, x) >= DARK.trust);
      return `${portName(p)} vous fait confiance. Les affaires noires vous y attendent.`;
    }),
    step('dark', 'Première affaire noire', () => H.darkDone > 0,
      () => `Première affaire noire. Payée comptant. Maintenant, les ${DARK_COUNTRIES.length} pays sous embargo.`),
    step('list', 'Sur la liste noire', () => !!c.blacklisted, null, { tick: true }),
    ...DARK_COUNTRIES.map((f) => step(`dark${f}`, `Affaire noire : ${EMBARGOED[f].name}`, () => !!H.darkFrom[f], () => {
      const left = DARK_COUNTRIES.filter((x) => !H.darkFrom[x]).length;
      return left ? `${EMBARGOED[f].name} : fait. Encore ${left} pays sous embargo.` : `${EMBARGOED[f].name} : fait. Les ${DARK_COUNTRIES.length} pays sous embargo sont à vous.`;
    })),
    step('fleet', `${VICTORY.shadowShips} navires`, () => shipsOf(state, c.id).length >= VICTORY.shadowShips,
      () => (c.blacklisted ? `${VICTORY.shadowShips} navires. Une vraie flotte fantôme.` : `${VICTORY.shadowShips} navires. Ils compteront une fois sur la liste noire.`)),
    ...Array.from({ length: VICTORY.shadowYears }, (_, i) => step(`year${i + 1}`, `Liste noire : ${i + 1} / ${VICTORY.shadowYears} ans`, () => years >= i + 1,
      () => (i + 1 < VICTORY.shadowYears ? `Liste noire : ${i + 1} / ${VICTORY.shadowYears} ans. Pas de bruit, pas de traces.` : `Liste noire : ${VICTORY.shadowYears} / ${VICTORY.shadowYears} ans.`))),
  ];
}

// Les caps du conseiller de la compagnie, pour sa carte : libellé, franchi, coché seulement.
export const advisorSteps = (state, c) => stepsOf(state, c, c.advisor.id).map((s) => ({ key: s.key, label: s.label, done: !!c.advisor.done[s.key], tick: !!s.tick }));

// Avancement vers le chemin du conseiller : la victoire (0..1), ou le rang au classement pour Max.
export function advisorGoal(state, c) {
  const path = ADVISOR_PATH[c.advisor.id];
  if (path === 'riche') return { path, rank: rankOf(state, c), of: activeCompanies(state).length };
  return { path, frac: victoryProgress(state, c, path).frac, on: victoryOn(state, path) };
}

// ---------- Max : un concurrent à 75 % d'une victoire, et comment le freiner ----------
export const BLOCK_HOW = {
  domination: 'Pour le freiner : grandissez, ou freinez-le (onglet Concurrents) jusqu\'à ce que ses concurrents réunis repassent devant lui.',
  get reputation() { return `Pour le freiner : une campagne de dénigrement le fait retomber sous ${VICTORY.repHoldFloor}, et son compte à rebours repart de zéro.`; },
  legend: 'Pour le freiner : prenez-lui un record. Un record tenu sur le papier se reprend par un coup honnête.',
  shadow: 'Pour le freiner : ruinez-le. Une faillite efface sa flotte fantôme (pression sur sa banque, guerre des prix).',
};
// Concurrents passés à 75 % (ou plus) d'une victoire : { 'id:victoire': true }.
function rivalMarks(state, c) {
  const out = {};
  for (const r of activeCompanies(state)) {
    if (r.id === c.id) continue;
    for (const [kind, step] of Object.entries(r.victoryMarks || {})) if (step >= 1 && victoryOn(state, kind)) out[`${r.id}:${kind}`] = true;
  }
  return out;
}
// Concurrents à surveiller (carte de Max) : à 75 % ou plus d'une victoire.
export const rivalsToBlock = (state, c) => Object.keys(rivalMarks(state, c)).map((k) => {
  const [id, kind] = k.split(':');
  const r = state.companies[+id];
  return { rival: r, kind, frac: victoryProgress(state, r, kind).frac };
});

// ---------- Le conseil du mois ----------
// Au plus un, le plus utile d'abord, seulement quand un test se déclenche ; jamais le même deux mois de suite (pas de
// rengaine : le mois suivant, un autre conseil ou rien).
function tips(state, c) {
  const ships = shipsOf(state, c.id), A = c.advisor, out = [];
  // Voyages à vide sur les 90 derniers jours.
  const trips = ships.flatMap((s) => (s.st?.trips || []).filter((tr) => tr.d0 >= state.t - ADVISE.emptyDays * D));
  const empty = trips.filter((tr) => tr.kind === 'lest').length;
  if (trips.length >= ADVISE.emptyMin && empty / trips.length >= ADVISE.emptyShare) out.push({ key: 'empty', text: `${empty} voyages sur ${trips.length} sont partis à vide ces ${ADVISE.emptyDays} derniers jours. Prenez un contrat dont la destination a déjà des contrats pour ce navire : le nombre est sur chaque port (onglet Appareiller).` });
  // Un navire qui perd de l'argent sur six mois (relevés du 1er de chaque mois).
  const losers = ships.map((s) => { const v = A.snaps[s.id] || []; return { s, d: v.length > ADVISE.lossMonths ? v[v.length - 1] - v[0] : 0 }; }).filter((x) => x.d < 0).sort((a, b) => a.d - b.d);
  if (losers.length) out.push({ key: 'loss', text: `Le ${losers[0].s.name} a perdu ${money(-losers[0].d)} en ${ADVISE.lossMonths} mois. Regardez Bureau › Résultats › Par navire : vendez-le, ou changez-lui de route.` });
  // Un navire usé.
  const worn = ships.filter((s) => s.condition < ADVISE.worn && s.busyWhat !== 'réparation').sort((a, b) => a.condition - b.condition)[0];
  if (worn) out.push({ key: 'worn', text: `Le ${worn.name} est à ${pct(worn.condition)} d'état. Réparez-le avant les incidents et la détention (onglet Escale).` });
  const path = pathTip(state, c);
  if (path) out.push(path);
  const last = A.tip && state.t - A.tip.t <= 32 * D ? A.tip.key : null;
  return out.find((x) => x.key !== last) || null;
}
function pathTip(state, c) {
  const id = c.advisor.id;
  if (id === 'max') {
    const worth = netWorth(state, c.id);
    if (c.debt <= 0 && worth > 0 && c.cash > ADVISE.idleCash * worth) return { key: 'idle', text: `${money(c.cash)} dorment en caisse, sans dette. Un navire de plus quand les autres rapportent : l'argent qui dort ne rapporte rien.` };
  } else if (id === 'zafir') {
    if (!mayBuy(c) || levelOf(c) < TAKEOVER.minLevel || nextBuyout(c) > state.t) return null;
    const near = prey(state, c).filter((r) => sizeRatio(state, c, r) >= TAKEOVER.size).map((r) => ({ r, price: takeoverPrice(state, r, c) })).sort((a, b) => a.price - b.price)[0];
    const nc = netCash(state, c);
    if (near && nc < near.price) return { key: 'buy', text: `${near.r.name} est à portée, mais il manque ${money(near.price - nc)} de trésorerie nette pour le racheter. Remboursez vos prêts : un rachat se paie comptant.` };
  } else if (id === 'grace') {
    const oil = shipsOf(state, c.id).some((s) => (s.st?.trips || []).some((tr) => tr.d0 >= state.t - MONTH && OIL_GOODS.includes(tr.good)));
    if (oil) return { key: 'oil', text: 'Vous avez chargé du pétrole ce mois-ci : chaque départ chargé de pétrole coûte de la vertu. Pour « La plus respectée », laissez-le aux autres.' };
  } else if (id === 'leo') {
    let best = null;
    for (const rid of recordsHeld(state, c.id)) {
      const R = RECORDS[rid], rec = recordHolder(state, rid);
      if (R.binary || !(rec?.value > 0)) continue;
      for (const o of activeCompanies(state)) {
        if (o.id === c.id) continue;
        const v = R.value(state, o), gap = (rec.value - v) / rec.value;
        if (v < rec.value && gap <= ADVISE.recordNear && (!best || gap < best.gap)) best = { o, R, gap };
      }
    }
    if (best) return { key: 'near', text: `${best.o.name} n'est plus qu'à ${pctOf(best.gap)} de votre record « ${best.R.name} ». Creusez l'écart avant qu'il passe devant.` };
  } else if (id === 'viktor') {
    const p = PORT_IDS.find((x) => darkPort(x) && trustAt(c, x) === DARK.trust - 1 && !grudgeAt(state, c, x));
    if (p) return { key: 'trust', text: `Encore un colis discret à ${portName(p)}, et les affaires noires s'y ouvrent.` };
  }
  return null;
}

// ---------- Chaque jour ----------
function speak(state, notes, c, text, title, extra = {}) {
  const A = c.advisor;
  A.log.push({ t: state.t, id: A.id, title, text });
  if (A.log.length > ADVISE.log) A.log.splice(0, A.log.length - ADVISE.log);
  A.unread = true;
  notes.push({ kind: 'advisor', company: c.id, advisor: A.id, title, text, ...extra });
}
// Relevé du 1er du mois : le résultat cumulé de chaque navire (la cargaison de négoce encore à bord compte pour son prix).
function snapshot(state, c) {
  const A = c.advisor, ships = shipsOf(state, c.id), keep = new Set(ships.map((s) => String(s.id)));
  for (const k of Object.keys(A.snaps)) if (!keep.has(k)) delete A.snaps[k];
  for (const s of ships) {
    const v = bookTotal(s.st?.book || {}) + (s.cargo && !s.cargo.contractId ? s.cargo.cost || 0 : 0);
    const row = (A.snaps[s.id] ??= []);
    row.push(Math.round(v));
    if (row.length > ADVISE.lossMonths + 1) row.splice(0, row.length - ADVISE.lossMonths - 1);
  }
}
export function advisorsDaily(state, notes) {
  if (state.over) return;
  const first = dateOf(state.t).getUTCDate() === 1;
  for (const c of state.companies) {
    const A = c.advisor;
    if (!c.human || c.bankrupt || !A) continue;
    if (first) snapshot(state, c);
    if (!A.picked) continue;
    // Les caps : une parole, ou une coche quand une scène du jeu le fête déjà.
    for (const s of stepsOf(state, c, A.id)) {
      const ok = s.test();
      if (A.done[s.key]) { if (s.again && !ok) delete A.done[s.key]; continue; }
      if (!ok) continue;
      A.done[s.key] = true;
      if (s.tick || !s.say) A.unread = true;
      else speak(state, notes, c, s.say(), `Cap franchi · ${s.label}`);
    }
    // Leo : un record perdu (la nouvelle officielle part de sim/honours.js) ; le conseil pour le reprendre.
    const held = recordsHeld(state, c.id);
    if (A.id === 'leo') for (const rid of A.recs.filter((r) => !held.includes(r))) {
      const by = state.companies[recordHolder(state, rid)?.holder];
      speak(state, notes, c, by ? `${by.name} vous a pris le record « ${RECORDS[rid].name} ». Un record, ça se reprend : battez-le pour de vrai.` : `Vous n'avez plus le record « ${RECORDS[rid].name} ». Un record, ça se reprend.`, 'Record perdu');
    }
    A.recs = held;
    // Max : un concurrent passe à 75 % d'une victoire (l'alerte officielle vient de partir) ; comment le freiner.
    const marks = rivalMarks(state, c);
    if (A.id === 'max') for (const k of Object.keys(marks)) {
      if (A.watch[k]) continue;
      const [rid, kind] = k.split(':');
      speak(state, notes, c, `${state.companies[+rid].name} est à ${pctOf(ADVISE.rivalAt)} de la victoire « ${VICTORY_INFO[kind].name} ». ${BLOCK_HOW[kind]}`, 'À freiner');
    }
    A.watch = marks;
    // Le conseil du mois, le 1er.
    if (first) {
      const tip = tips(state, c);
      if (tip) { A.tip = { t: state.t, ...tip }; speak(state, notes, c, tip.text, 'Ce mois-ci', { tip: tip.key }); }
    }
  }
}
// Le conseil de ce mois-ci (carte du conseiller), s'il y en a un.
export const monthTip = (state, c) => (c.advisor?.tip && monthIndex(c.advisor.tip.t) === monthIndex(state.t) ? c.advisor.tip : null);
