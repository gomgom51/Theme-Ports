// Conseillers (choix du propriétaire, 2026-12-07) : un guide par chemin de victoire, choisi après le premier contrat
// encaissé (Max, le conseiller par défaut, se présente pendant la visite guidée). Aucun bonus de jeu : il annonce les
// caps franchis vers sa victoire et donne au plus un conseil par mois, tiré des chiffres de la compagnie. Changement
// libre une fois par mois du calendrier du jeu (le premier choix ne compte pas). Les compagnies de l'ordinateur n'en
// ont pas ; chaque compagnie d'un joueur a le sien. Aucun tirage au sort : la suite aléatoire de la partie ne bouge pas.
// Règle n° 1 : les alertes officielles (75 % et 90 % d'une victoire) restent celles de sim/victory.js ; un cap qu'une
// scène du jeu fête déjà (niveau, haut fait, record, liste noire) est seulement coché sur la carte, sans parole.
import { HOURS_PER_DAY, dateOf } from './util.js';
import { netWorth, shipsOf, levelOf, portName, bookTotal, TRUST } from './core.js';
import { VICTORY, VICTORY_INFO, victoryOn, victoryProgress, activeCompanies, dominationRivals } from './victory.js';
import { hon, deedCount, recordsHeld, recordHolder, RECORDS, DARK_COUNTRIES, HONOURS } from './honours.js';
import { TAKEOVER, sizeRatio, mayBuy, takeoverPrice, netCash, nextBuyout } from './takeover.js';
import { DARK, trustAt, darkPort, grudgeAt } from './dark.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { EMBARGOED } from '../data/sanctions.js';
import { PORT_IDS } from '../data/ports.js';
import { OIL_GOODS } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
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
  // Les deux actions pour être en bonne position (route la plus rapide des essais du 2026-12-07, choix du propriétaire
  // le même jour) ; les autres cibles sont lues dans le jeu (HONOURS, VICTORY).
  bulk: 10,               // Max : vraquiers
  domShips: 15,           // Zafir : navires d'occasion bon marché
  darkMonths: 6,          // Viktor : la première affaire noire
};

// L'état du conseiller d'une compagnie d'un joueur (nouvelle partie : Max, pas encore choisi).
export const newAdvisor = (picked = false) => ({ id: 'max', picked, changed: null, done: {}, unread: picked, log: [], tip: null, snaps: {}, recs: [], watch: {}, ready: false });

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
    A.ready = advisorActions(state, c).every((a) => a.done);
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
        () => 'Numéro un du classement ! Maintenant, on creuse l\'écart, capitaine : des cales pleines, des contrats enchaînés, et pas un navire qui dort.')]),
      ...(state.settings.duration ? [step('end', `${ADVISE.endMonths} mois avant la fin`, () => monthsLeft(state) <= ADVISE.endMonths, () => {
        const left = Math.max(1, Math.round(monthsLeft(state)));
        const lead = activeCompanies(state).filter((o) => o.id !== c.id).sort((a, b) => netWorth(state, b.id) - netWorth(state, a.id))[0];
        if (!lead || rankOf(state, c) === 1) return `Plus que ${left} mois avant la fin, et vous êtes numéro un ! Gardez la tête, capitaine : des contrats sûrs, pas de pari.`;
        return `Plus que ${left} mois avant la fin, et ${lead.name} vaut ${money(netWorth(state, lead.id) - netWorth(state, c.id))} de plus que vous ! Les gros contrats, capitaine, et vendez ce qui ne rapporte pas.`;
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
          ? `Mon ami, ${r.name} est à portée : vous valez ${dec(TAKEOVER.size, 1)} fois ce qu'il vaut. Gardez de la trésorerie nette, un rachat se paie comptant.`
          : `Mon ami, ${r.name} est à portée : vous valez ${dec(TAKEOVER.size, 1)} fois ce qu'il vaut. Les rachats s'ouvrent au niveau ${TAKEOVER.minLevel + 1}, un peu de patience.`;
      }),
      step('buy', 'Un premier concurrent racheté (ou ruiné)', () => hon(c).eliminated > 0,
        () => 'Bienvenue dans la famille, chers nouveaux employés ! Maintenant, mon ami, pesons plus lourd que tous les autres réunis.'),
      step('clock', 'Peser plus que tous les autres réunis', () => !!c.domHold,
        () => `Magnifique, mon ami : vous pesez plus que tous les autres réunis ! Tenez ${months} mois, sans dette inutile, et méfiez-vous des coups bas.`, { again: true }),
      ...ADVISE.domMonths.filter((m) => m < months).map((m) => step(`dom${m}`, `${m} mois en tête`, () => heldMonths(state, c.domHold) >= m,
        () => `${m} mois en tête, mon très cher ami ! Encore ${months - m} mois, et les mers sont à vous.`, { again: true })),
    ];
  }
  if (id === 'grace') {
    const months = holdMonthsOf(VICTORY.repHoldDays);
    return [
      step('trust', `Confiance ${ADVISE.trust}`, () => (c.confidence ?? 0) >= ADVISE.trust,
        () => `Confiance ${ADVISE.trust}, bravo ! Les chargeurs vous adorent : continuez à livrer à l'heure.`),
      step('virtue', `Vertu ${ADVISE.virtue}`, () => (c.virtue ?? 0) >= ADVISE.virtue,
        () => `Vertu ${ADVISE.virtue}, merveilleux ! La presse ne parle que de vous. Restez loin du pétrole et des affaires louches.`),
      ...Array.from({ length: VICTORY.repDeeds }, (_, i) => step(`deed${i + 1}`, `Hauts faits : ${i + 1} / ${VICTORY.repDeeds}`, () => deedCount(c) > i, null, { tick: true })),
      step('lv', `Niveau ${VICTORY.repLevel + 1}`, () => levelOf(c) >= VICTORY.repLevel, null, { tick: true }),
      step('rep', 'Réputation 100 : la tenue commence', () => !!c.repHold,
        () => `Réputation parfaite, capitaine, quelle fierté ! Tenez-la ${months} mois sans retomber sous ${VICTORY.repHoldFloor} : vous en êtes capable.`, { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.repHold) >= ADVISE.holdMonths,
        () => `${ADVISE.holdMonths} mois tenus, magnifique ! Plus que ${months - ADVISE.holdMonths}, et vous serez la compagnie la plus respectée des mers.`, { again: true }),
    ];
  }
  if (id === 'leo') {
    const months = holdMonthsOf(VICTORY.legendHoldDays);
    return [
      ...Array.from({ length: VICTORY.legendRecords }, (_, i) => step(`rec${i + 1}`, `Records : ${i + 1} / ${VICTORY.legendRecords}`, () => recordsHeld(state, c.id).length > i, null, { tick: true, again: true })),
      step('hold0', `${VICTORY.legendRecords} records : la tenue commence`, () => !!c.legendHold,
        () => `${VICTORY.legendRecords} records ! Moi, j'en avais ${VICTORY.legendRecords + 1} à votre âge. Tenez-les ${months} mois, pour de vrai, cales pleines : on va essayer de vous en prendre un.`, { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.legendHold) >= ADVISE.holdMonths,
        () => `${ADVISE.holdMonths} mois avec ${VICTORY.legendRecords} records. Moi, je n'ai jamais lâché les miens. Encore ${months - ADVISE.holdMonths} : défendez le plus fragile.`, { again: true }),
    ];
  }
  // viktor
  const H = hon(c);
  const years = c.blacklisted ? (state.t - c.blacklisted.t) / (365 * D) : 0;
  return [
    step('parcel', 'Premier colis discret', () => H.parcels > 0,
      () => 'Premier colis. Personne n\'a rien vu. Pour une fois.'),
    step('open', 'Affaires noires ouvertes dans un port', () => PORT_IDS.some((p) => darkPort(p) && trustAt(c, p) >= DARK.trust), () => {
      const p = PORT_IDS.find((x) => darkPort(x) && trustAt(c, x) >= DARK.trust);
      return `${portName(p)} vous fait confiance. Je me demande bien pourquoi. Les affaires noires vous y attendent.`;
    }),
    step('dark', 'Première affaire noire', () => H.darkDone > 0,
      () => `Première affaire noire. Payée comptant. Ne vous y habituez pas : maintenant, les ${DARK_COUNTRIES.length} pays sous embargo.`),
    step('list', 'Sur la liste noire', () => !!c.blacklisted, null, { tick: true }),
    ...DARK_COUNTRIES.map((f) => step(`dark${f}`, `Affaire noire : ${EMBARGOED[f].name}`, () => !!H.darkFrom[f], () => {
      const left = DARK_COUNTRIES.filter((x) => !H.darkFrom[x]).length;
      return left ? `${EMBARGOED[f].name} : fait. Encore ${left} pays sous embargo. Je ne vais pas applaudir.` : `${EMBARGOED[f].name} : fait. Les ${DARK_COUNTRIES.length} pays sous embargo. Pas mal, pour un amateur.`;
    })),
    step('fleet', `${VICTORY.shadowShips} navires`, () => shipsOf(state, c.id).length >= VICTORY.shadowShips,
      () => (c.blacklisted ? `${VICTORY.shadowShips} navires. Une vraie flotte fantôme. Enfin.` : `${VICTORY.shadowShips} navires. Ils ne comptent qu'une fois sur la liste noire. Vous le saviez, j'espère.`)),
    ...Array.from({ length: VICTORY.shadowYears }, (_, i) => step(`year${i + 1}`, `Liste noire : ${i + 1} / ${VICTORY.shadowYears} ans`, () => years >= i + 1,
      () => (i + 1 < VICTORY.shadowYears ? `Liste noire : ${i + 1} / ${VICTORY.shadowYears} ans. Pas de bruit, pas de traces, pas de fautes.` : `Liste noire : ${VICTORY.shadowYears} / ${VICTORY.shadowYears} ans.`))),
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
  get reputation() { return `Pour le freiner : une campagne contre son image le fait retomber sous ${VICTORY.repHoldFloor}, et son compte à rebours repart de zéro.`; },
  legend: 'Pour le freiner : prenez-lui un record. Un record tenu sur le papier se reprend par un coup honnête.',
  shadow: 'Pour le freiner : ruinez-le. Une faillite efface sa flotte fantôme (campagnes contre ses navires ou ses clients, à deux c\'est plus fort).',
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
// Les conseils communs, dans la voix de chaque conseiller (choix du propriétaire, 2026-12-07 : « Viktor presque jamais
// aimable, voire moqueur ; Grace toujours positive ; le prince extrêmement amical » ; Leo parle toujours de lui).
const VOICE = {
  empty: {
    max: (n, m) => `${n} voyages à vide sur ${m} en ${ADVISE.emptyDays} jours ? Vous transportez de l'air, capitaine ! Prenez un contrat vers un port qui en a d'autres pour ce navire (le nombre est sur chaque port, onglet Appareiller).`,
    zafir: (n, m) => `Mon ami, ${n} de vos ${m} voyages sont partis à vide, quel dommage ! Choisissez une destination qui a d'autres contrats pour ce navire : le nombre est sur chaque port (onglet Appareiller).`,
    grace: (n, m) => `${n} voyages à vide sur ${m} : rien de grave, ça se corrige ! Choisissez une destination qui a d'autres contrats pour ce navire (le nombre est sur chaque port, onglet Appareiller).`,
    leo: (n, m) => `${n} voyages à vide sur ${m}. Moi, je n'ai jamais fait partir un navire à vide. Jamais. Choisissez une destination qui a d'autres contrats pour ce navire (le nombre est sur chaque port, onglet Appareiller).`,
    viktor: (n, m) => `${n} voyages à vide sur ${m}. Vous promenez de l'air. Prenez un contrat vers un port qui en a d'autres pour ce navire, si vous savez lire (onglet Appareiller).`,
  },
  loss: {
    max: (s, x) => `Le ${s} vous a coûté ${x} en ${ADVISE.lossMonths} mois. Un boulet ! Vendez-le, ou changez-lui de route (Bureau › Résultats › Par navire).`,
    zafir: (s, x) => `Ce cher ${s} a perdu ${x} en ${ADVISE.lossMonths} mois. Séparons-nous-en avec élégance, ou offrons-lui une autre route (Bureau › Résultats › Par navire).`,
    grace: (s, x) => `Le ${s} a perdu ${x} en ${ADVISE.lossMonths} mois, mais chaque navire mérite sa chance ! Une nouvelle route, ou un nouveau propriétaire (Bureau › Résultats › Par navire).`,
    leo: (s, x) => `Le ${s} : moins ${x} en ${ADVISE.lossMonths} mois. Moi, j'aurais vendu ce navire il y a trois mois. Vendez-le ou changez sa route (Bureau › Résultats › Par navire).`,
    viktor: (s, x) => `Le ${s} a perdu ${x} en ${ADVISE.lossMonths} mois. Même les gangs n'en voudraient pas. Vendez-le, ou changez-lui de route (Bureau › Résultats › Par navire).`,
  },
  worn: {
    max: (s, x) => `Le ${s} est à ${x} d'état. Une avarie, c'est de l'argent qui coule : réparez-le (onglet Escale) !`,
    zafir: (s, x) => `Votre ${s} est à ${x} d'état, mon ami. Prenez soin de lui : une réparation (onglet Escale) vous évitera bien des soucis.`,
    grace: (s, x) => `Le ${s} est à ${x} d'état. Un petit passage au chantier (onglet Escale), et il repartira comme neuf !`,
    leo: (s, x) => `Le ${s} est à ${x} d'état. Mes navires, eux, brillaient comme ma première coupe. Réparez-le (onglet Escale).`,
    viktor: (s, x) => `Le ${s} est à ${x} d'état. Il va couler, et je ne viendrai pas vous repêcher. Réparez-le (onglet Escale).`,
  },
};
// Navires qui perdent de l'argent sur six mois (relevés du 1er de chaque mois), le pire d'abord.
const losingShips = (state, c) => shipsOf(state, c.id).map((s) => { const v = c.advisor.snaps[s.id] || []; return { s, d: v.length > ADVISE.lossMonths ? v[v.length - 1] - v[0] : 0 }; }).filter((x) => x.d < 0).sort((a, b) => a.d - b.d);
function tips(state, c) {
  const ships = shipsOf(state, c.id), A = c.advisor, out = [];
  // Voyages à vide sur les 90 derniers jours.
  const trips = ships.flatMap((s) => (s.st?.trips || []).filter((tr) => tr.d0 >= state.t - ADVISE.emptyDays * D));
  const empty = trips.filter((tr) => tr.kind === 'lest').length;
  if (trips.length >= ADVISE.emptyMin && empty / trips.length >= ADVISE.emptyShare) out.push({ key: 'empty', text: VOICE.empty[A.id](empty, trips.length) });
  // Un navire qui perd de l'argent sur six mois.
  const losers = losingShips(state, c);
  if (losers.length) out.push({ key: 'loss', text: VOICE.loss[A.id](losers[0].s.name, money(-losers[0].d)) });
  // Un navire usé.
  const worn = ships.filter((s) => s.condition < ADVISE.worn && s.busyWhat !== 'réparation').sort((a, b) => a.condition - b.condition)[0];
  if (worn) out.push({ key: 'worn', text: VOICE.worn[A.id](worn.name, pct(worn.condition)) });
  const path = pathTip(state, c);
  if (path) out.push(path);
  // En dernier : la première des deux actions pas encore faite, avec où vous en êtes.
  const next = advisorActions(state, c).find((a) => !a.done);
  if (next) out.push({ key: `act-${next.key}`, text: next.say, title: `Pour être en bonne position · ${next.prog}` });
  const last = A.tip && state.t - A.tip.t <= 32 * D ? A.tip.key : null;
  return out.find((x) => x.key !== last) || null;
}

// ---------- Pour être en bonne position : deux actions par conseiller ----------
// Tirées de la route la plus rapide vers chaque victoire (156 parties d'essai, 2026-12-07) ; textes approuvés par le
// propriétaire le même jour. Libellé (carte), parole (dans sa voix), avancement, fait. Les nombres écrits en toutes
// lettres (« une dizaine », « sept familles », « cinq records », « six mois », « sept ans ») suivent ADVISE.bulk,
// HONOURS.families, VICTORY.legendRecords, ADVISE.darkMonths et VICTORY.shadowYears : à réécrire s'ils changent.
const act = (key, label, say, prog, done) => ({ key, label, say, prog, done: !!done });
const familyCount = (state, c, fam) => shipsOf(state, c.id).filter((s) => SHIP_TYPES[s.type].holds[0] === fam).length;
export function advisorActions(state, c, id = c.advisor.id) {
  const n = shipsOf(state, c.id).length, H = hon(c);
  if (id === 'max') {
    const bulk = familyCount(state, c, 'vrac'), losers = losingShips(state, c).length;
    return [
      act('bulk', 'Achetez une dizaine de vraquiers', 'Achetez-moi une dizaine de vraquiers, capitaine ! Des cales pleines tous les jours : c\'est comme ça qu\'on fait fortune.', `Vraquiers : ${bulk} / ${ADVISE.bulk}`, bulk >= ADVISE.bulk),
      act('sell', 'Vendez tout navire qui perd de l\'argent', 'Un navire qui perd de l\'argent ? Vendez ! Dix navires qui rapportent battent vingt qui coûtent, toujours.', `Navires en perte sur ${ADVISE.lossMonths} mois : ${losers}`, n > 0 && !losers),
    ];
  }
  if (id === 'zafir') {
    const lv = TAKEOVER.minLevel + 1;
    return [
      act('ships', `Achetez ${ADVISE.domShips} navires d'occasion bon marché`, `Mon très cher ami, offrez-vous ${ADVISE.domShips} navires d'occasion bon marché ! Pour racheter un concurrent, il faut valoir ${dec(TAKEOVER.size, 1)} fois plus que lui, et rien ne grandit plus vite qu'une belle flotte.`, `Navires : ${n} / ${ADVISE.domShips}`, n >= ADVISE.domShips),
      act('debt', `Soldez toutes vos dettes avant le niveau ${lv}`, `Je vous en prie, mon ami, soldez vos dettes avant le niveau ${lv}. Entre gens de bonne compagnie, un rachat se paie comptant.`, c.debt > 0 ? `Dette : ${money(c.debt)}` : 'Aucune dette', !(c.debt > 0)),
    ];
  }
  if (id === 'grace') {
    const deeds = deedCount(c);
    return [
      // Avec le bonus de confiance des hauts faits (TRUST.deed, version 0.030), Grace en donne la mesure.
      act('deeds', 'Décrochez vos premiers hauts faits tôt', TRUST.deed
        ? `Vos premiers hauts faits, dès maintenant ! Dénoncez un chargeur malhonnête, répondez à un appel à l'aide : chacun des cinq premiers fait monter votre confiance de ${TRUST.deed} points. Vous allez briller !`
        : 'Vos premiers hauts faits, dès maintenant ! Dénoncez un chargeur malhonnête, répondez à un appel à l\'aide : la réputation 100 demande les cinq premiers. Vous allez briller !',
      `Hauts faits : ${Math.min(deeds, VICTORY.repDeeds)} / ${VICTORY.repDeeds}`, deeds >= VICTORY.repDeeds),
      act('fleet', `Montez à ${HONOURS.school} navires`, `Quelle belle compagnie vous bâtissez ! Visez ${HONOURS.school} navires : « Sans tache » et « École de la mer » n'attendent que vous.`, `Navires : ${n} / ${HONOURS.school}`, n >= HONOURS.school),
    ];
  }
  if (id === 'leo') {
    const fams = new Set(shipsOf(state, c.id).map((s) => SHIP_TYPES[s.type].holds[0])).size;
    return [
      act('families', `Ayez ${HONOURS.families} familles de navires en même temps`, 'Moi, j\'avais sept familles de navires en même temps. Sept. Une flotte d\'une seule famille n\'a jamais tenu cinq records : la mienne en tenait six.', `Familles : ${fams} / ${HONOURS.families}`, fams >= HONOURS.families),
      act('early', 'Gagnez des appels d\'offres et chargez vers les glaces dès le début', 'Une dernière chose. Mon premier record ? Un appel d\'offres, à vingt-deux ans. Gagnez-en, et chargez vers les glaces dès aujourd\'hui : ces records-là mettent des années à s\'écrire. Je le sais.',
        `Appels d'offres : ${Math.min(H.cities, HONOURS.cities)} / ${HONOURS.cities} · Glaces : ${Math.min(H.iceTrips, HONOURS.ice)} / ${HONOURS.ice}`, H.cities >= HONOURS.cities && H.iceTrips >= HONOURS.ice),
    ];
  }
  // viktor : les petits cargos (famille « divers ») sont les plus discrets à la douane.
  const cargos = familyCount(state, c, 'divers');
  return [
    act('dark', 'Menez une première affaire noire dans les six premiers mois', 'Une affaire noire. Dans les six mois. Sept ans de liste noire, ça ne commence pas tout seul, et vous n\'êtes pas éternel.', H.darkDone > 0 ? 'Affaire noire : faite' : 'Affaire noire : pas encore', H.darkDone > 0),
    act('fleet', `Achetez ${VICTORY.shadowShips} vieux petits cargos`, `${VICTORY.shadowShips} vieux petits cargos. Pas moins. Les gros, la douane les voit venir de loin. Comme vous.`, `Petits cargos : ${cargos} / ${VICTORY.shadowShips}`, cargos >= VICTORY.shadowShips),
  ];
}
// Les deux actions faites : le conseiller le dit, une fois (rien ne se répète si l'une se défait puis se refait).
const READY = {
  max: 'Des vraquiers pleins et pas un boulet dans la flotte. Ça, c\'est une machine à cash, capitaine !',
  zafir: 'Une belle flotte, et pas un sou de dette : mon ami, vous êtes prêt à faire vos courses !',
  grace: 'Vos hauts faits et une vraie flotte : je suis si fière de vous, capitaine !',
  leo: 'Des familles, des villes et des glaces. Vous me rappelez quelqu\'un. Moi, évidemment.',
  viktor: 'Une affaire noire et une flotte. Je ne dirai pas bravo.',
};
function pathTip(state, c) {
  const id = c.advisor.id;
  if (id === 'max') {
    const worth = netWorth(state, c.id);
    if (c.debt <= 0 && worth > 0 && c.cash > ADVISE.idleCash * worth) return { key: 'idle', text: `${money(c.cash)} dorment en caisse, sans dette. Un scandale, capitaine ! L'argent qui dort ne rapporte rien : un navire de plus, tant que les autres rapportent.` };
  } else if (id === 'zafir') {
    if (!mayBuy(c) || levelOf(c) < TAKEOVER.minLevel || nextBuyout(c) > state.t) return null;
    const near = prey(state, c).filter((r) => sizeRatio(state, c, r) >= TAKEOVER.size).map((r) => ({ r, price: takeoverPrice(state, r, c) })).sort((a, b) => a.price - b.price)[0];
    const nc = netCash(state, c);
    if (near && nc < near.price) return { key: 'buy', text: `Mon ami, ${near.r.name} est à portée, mais il manque ${money(near.price - nc)} de trésorerie nette pour le racheter. Remboursez vos prêts, je vous en prie : un rachat se paie comptant.` };
  } else if (id === 'grace') {
    const oil = shipsOf(state, c.id).some((s) => (s.st?.trips || []).some((tr) => tr.d0 >= state.t - MONTH && OIL_GOODS.includes(tr.good)));
    if (oil) return { key: 'oil', text: 'Un peu de pétrole ce mois-ci… rien de grave ! Mais chaque départ chargé de pétrole coûte de la vertu : pour « La plus respectée », laissez-le aux autres.' };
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
    if (best) return { key: 'near', text: `${best.o.name} n'est plus qu'à ${pctOf(best.gap)} de votre record « ${best.R.name} ». À moi, personne n'a jamais rien pris. Creusez l'écart avant qu'il passe devant.` };
  } else if (id === 'viktor') {
    const p = PORT_IDS.find((x) => darkPort(x) && trustAt(c, x) === DARK.trust - 1 && !grudgeAt(state, c, x));
    if (p) return { key: 'trust', text: `Encore un colis discret à ${portName(p)}, et les affaires noires s'y ouvrent. Même vous, vous devriez y arriver.` };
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
      speak(state, notes, c, by ? `${by.name} vous a pris le record « ${RECORDS[rid].name} ». Moi, quand on m'en prenait un, je le reprenais le mois suivant. Battez-le pour de vrai.` : `Vous n'avez plus le record « ${RECORDS[rid].name} ». Moi, je reprenais toujours les miens. Un record, ça se reprend.`, 'Record perdu');
    }
    A.recs = held;
    // Max : un concurrent passe à 75 % d'une victoire (l'alerte officielle vient de partir) ; comment le freiner.
    const marks = rivalMarks(state, c);
    if (A.id === 'max') for (const k of Object.keys(marks)) {
      if (A.watch[k]) continue;
      const [rid, kind] = k.split(':');
      speak(state, notes, c, `Alerte, capitaine ! ${state.companies[+rid].name} est à ${pctOf(ADVISE.rivalAt)} de la victoire « ${VICTORY_INFO[kind].name} ». ${BLOCK_HOW[kind]}`, 'À freiner');
    }
    A.watch = marks;
    // Les deux actions faites : une parole, une seule fois.
    if (!A.ready && advisorActions(state, c).every((a) => a.done)) { A.ready = true; speak(state, notes, c, READY[A.id], 'En bonne position'); }
    // Le conseil du mois, le 1er.
    if (first) {
      const tip = tips(state, c);
      if (tip) { A.tip = { t: state.t, ...tip }; speak(state, notes, c, tip.text, tip.title || 'Ce mois-ci', { tip: tip.key }); }
    }
  }
}
// Le conseil de ce mois-ci (carte du conseiller), s'il y en a un.
export const monthTip = (state, c) => (c.advisor?.tip && monthIndex(c.advisor.tip.t) === monthIndex(state.t) ? c.advisor.tip : null);
