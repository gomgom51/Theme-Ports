// Conditions de victoire (en plus du classement à la fin du temps imparti).
//  Seul maître à bord : trois étapes. Racheter ou ruiner un concurrent ; peser plus lourd que tous les
//                       concurrents en règle restants réunis ; le rester deux ans. Les éliminer tous gagne
//                       aussitôt (une compagnie de la liste noire est hors du jeu des rachats : elle ne compte
//                       pas, sauf pour une autre de la liste noire).
//  La plus respectée  : réputation parfaite (100), cinq hauts faits, niveau 3.
//  Légendaire         : détenir cinq des huit records en même temps.
//  La flotte fantôme  : sur la liste noire, ✮4 avec un gang dans chaque pays sous embargo (sim/mafia.js, choix du
//                       propriétaire 2026-12-10), et l'ordre des mers tombé à 10 puis tenu six mois (tout le monde
//                       prévenu ; au-dessus de 10, le compte repart de zéro) : la compagnie qui l'a le plus fait descendre
//                       sur douze mois l'emporte, si elle tient toujours ses quatre ✮4.
// Chaque compagnie voit la progression de toutes les autres (icônes de victoire de l'écran principal) ; à 75 % puis
// à 90 % d'une victoire, tout le monde est prévenu (règle n° 1 : pas de défaite surprise).
import { HOURS_PER_DAY } from './util.js';
import { netWorth, assetWorth, news, levelOf } from './core.js';
import { OFFICE_TIERS, officeTier } from '../data/offices.js';
import { hon, deedCount, recordsHeld, RECORD_IDS } from './honours.js';
import { familyIn, DARK_FLAGS } from './mafia.js';
import { EMBARGOED } from '../data/sanctions.js';
import { TAKEOVER, sizeRatio, sizeGauge, mayBuy, outOfTakeovers } from './takeover.js';
import { dec, money } from './format.js';
import { orderOf, pullOf, ORDER } from './order.js';

const D = HOURS_PER_DAY;
const YEAR = 365 * D;

export const VICTORY = {
  repLevel: 2,          // niveau 3 (index 2) : « Le siège de la compagnie » (choix du propriétaire 2026-12-10 : le niveau 4 en
                        // demandait 100 M$, la mesure du seul maître ; l'expert attendait un an et demi après son 5e haut fait)
  repHoldDays: 180,     // la réputation parfaite doit tenir six mois…
  repHoldFloor: 95,     // …sans retomber sous 95 (sinon le compte à rebours repart de zéro)
  repDeeds: 5,
  legendRecords: 5,
  legendHoldDays: 180,  // …tenus six mois (proposition 2026-12-06) : la fenêtre où les concurrents peuvent en voler un
  shadowOrder: 10,      // « La flotte fantôme » : l'ordre des mers à faire tomber (de 60 au repos)…
  shadowHoldDays: 180,  // …et à y tenir six mois (choix du propriétaire 2026-12-10) ; au bout, la plus forte traction gagne
  domLead: 1,           // « numéro un » : valoir plus que domLead × les concurrents en course réunis…
  domHoldDays: 730,     // …et le rester deux ans (le compte à rebours repart de zéro dès que l'avance est perdue)
  domRetell: 90,        // jours : un compte à rebours qui repart aussitôt n'est pas annoncé une seconde fois
  alerts: [0.75, 0.9],
};
export const VICTORY_KINDS = ['domination', 'reputation', 'legend', 'shadow'];
export const VICTORY_INFO = {
  domination: { name: 'Seul maître à bord', icon: '🚩', get text() { return `Racheter ou ruiner un concurrent, peser plus lourd que tous les autres réunis, et le rester ${Math.round(VICTORY.domHoldDays / 365 * 12)} mois. Ceux de la liste noire ne comptent pas.`; } },
  reputation: { name: 'La plus respectée', icon: '🌟', get text() { return `Atteindre une réputation parfaite (100) avec au moins cinq hauts faits et le niveau ${VICTORY.repLevel + 1}, puis la tenir ${Math.round(VICTORY.repHoldDays / 30)} mois sans retomber sous ${VICTORY.repHoldFloor}.`; } },
  legend: { name: 'Compagnie légendaire', icon: '🏆', get text() { return `Détenir en même temps cinq des huit records, et les garder ${Math.round(VICTORY.legendHoldDays / 30)} mois.`; } },
  shadow: { name: 'La flotte fantôme', icon: '🗡', get text() { return `Sur la liste noire internationale, de la famille (✮4) pour un gang de chaque pays sous embargo, faire tomber l'ordre des mers à ${VICTORY.shadowOrder} et l'y tenir ${Math.round(VICTORY.shadowHoldDays / 30)} mois : la compagnie qui l'a le plus fait descendre sur ${ORDER.pullMonths} mois l'emporte.`; } },
};

// Victoires activées pour cette partie (toutes par défaut, anciennes sauvegardes comprises).
export const victoryOn = (state, kind) => !state.victoryClaimed && (state.settings.victories?.[kind] ?? true)
  && (kind !== 'domination' || state.companies.length > 1);
export const activeCompanies = (state) => state.companies.filter((c) => !c.bankrupt);
export { levelOf }; // (défini dans core.js)

// Concurrents qui comptent pour « Seul maître à bord » : une compagnie de la liste noire encore debout est hors
// du jeu des rachats, elle ne compte pas (sauf pour une autre compagnie de la liste noire, qui ne peut que ruiner).
export function dominationRivals(state, company) {
  const rivals = state.companies.filter((c) => c.id !== company.id);
  const counted = outOfTakeovers(company) ? rivals : rivals.filter((c) => c.bankrupt || !outOfTakeovers(c));
  const left = counted.filter((c) => !c.bankrupt);
  return { counted, left, out: counted.length - left.length, aside: rivals.length - counted.length };
}

// Qui deviendrait « seul maître à bord » si cette compagnie passait sur la liste noire aujourd'hui ? (règle n° 1 :
// à dire avant de franchir la ligne)
export function crownedByBlacklist(state, company) {
  if (!victoryOn(state, 'domination') || outOfTakeovers(company)) return null;
  return activeCompanies(state).find((c) => {
    if (c.id === company.id || outOfTakeovers(c)) return false;
    const r = dominationRivals(state, c);
    return r.out > 0 && r.left.length === 1 && r.left[0] === company;
  }) || null;
}

// Les deux premières étapes de « Seul maître à bord » : first = un concurrent racheté ou ruiné par cette compagnie
// (le compte du « fossoyeur » : une faillite revient au dernier concurrent qui l'a attaquée dans l'année) ;
// ahead = sa valeur nette dépasse celle de tous les concurrents en course réunis (own contre rest).
export function dominationLead(state, company) {
  const { left } = dominationRivals(state, company);
  const own = netWorth(state, company.id);
  const rest = left.reduce((a, c) => a + Math.max(0, netWorth(state, c.id)), 0);
  return { own, rest, first: hon(company).eliminated > 0, ahead: left.length > 0 && own > rest * VICTORY.domLead };
}
// Mois (entiers) depuis le début du compte à rebours, et mois restants.
const domMonths = (state, company) => {
  const held = company.domHold ? (state.t - company.domHold.since) / D : 0;
  return { held, done: Math.floor(held / 365 * 12), left: Math.max(1, Math.ceil((VICTORY.domHoldDays - held) / 365 * 12)) };
};

// Progression d'une compagnie vers une victoire : parts (libellé, avancement 0..1, texte) et total.
// « La flotte fantôme » : la traction de la compagnie sur la jauge (ce qu'elle l'a fait descendre sur ORDER.pullMonths mois)
// face à la plus forte d'une autre compagnie qui pourrait gagner (liste noire et les quatre pays). frac 1 : elle mène.
export const shadowReady = (c) => !!c.blacklisted && familyIn(c).length === DARK_FLAGS.length;
// Le compte à rebours de la flotte fantôme (state.shadowHold : { since, told }), en jours.
const shadowHeld = (state) => (state.shadowHold ? (state.t - state.shadowHold.since) / D : 0);
const shadowRival = (state, company) => state.companies.filter((c) => c.id !== company.id && !c.bankrupt && shadowReady(c))
  .map((c) => ({ c, pull: pullOf(state, c.id) })).sort((a, b) => b.pull - a.pull)[0] || null;
export function shadowLead(state, company) {
  const mine = pullOf(state, company.id), best = shadowRival(state, company);
  const frac = mine <= 0 ? 0 : !best || mine > best.pull ? 1 : mine / Math.max(best.pull, 0.1);
  return { mine, best, frac, text: best && best.pull > 0 ? `${dec(mine, 1)} (${best.c.name} : ${dec(best.pull, 1)})` : dec(mine, 1) }; // la meilleure autre compagnie qui pourrait gagner, entre parenthèses
}
export function victoryProgress(state, company, kind) {
  const part = (label, f, text) => ({ label, frac: Math.max(0, Math.min(1, f)), text });
  let parts;
  if (kind === 'domination') {
    const { counted, left, out, aside } = dominationRivals(state, company);
    const count = aside ? `${out} / ${counted.length} (liste noire, hors course : ${aside})` : `${out} / ${counted.length}`;
    if (!counted.length) parts = [part('Concurrents éliminés', 0, count)];
    else if (!left.length) parts = [part('Concurrents éliminés', 1, count)];
    else {
      // Trois étapes (il reste au moins un concurrent en course). 1 : un premier rachat (ou une ruine) ; tant qu'il
      // manque, la jauge de taille face au concurrent le plus à portée (0 : pas plus gros que lui ; 1 :
      // TAKEOVER.size fois sa valeur nette), bornée par le chemin vers le niveau qui ouvre les rachats ; rien pour
      // qui ne rachète pas (liste noire, ordinateur non conquérant) : il lui reste à en ruiner un. 2 : peser plus
      // lourd que tous les concurrents en course réunis. 3 : le rester VICTORY.domHoldDays jours.
      const L = dominationLead(state, company), m = domMonths(state, company);
      const lvMin = OFFICE_TIERS[TAKEOVER.minLevel].min;
      const lv = levelOf(company) >= TAKEOVER.minLevel ? 1 : Math.max(0, assetWorth(state, company.id) / lvMin);
      const near = left.slice().sort((a, b) => sizeRatio(state, company, b) - sizeRatio(state, company, a))[0];
      const ratio = dec(Math.max(0, sizeRatio(state, company, near)), 1);
      const vs = left.length === 1 ? `${money(L.own)} contre ${money(L.rest)} pour ${left[0].name}` : `${money(L.own)} contre ${money(L.rest)} pour ses ${left.length} concurrents réunis`;
      parts = [
        L.first ? part('1. Premier rachat', 1, 'fait')
          : part('1. Premier rachat', mayBuy(company) ? Math.min(0.99, sizeGauge(state, company, near), lv) : 0, !mayBuy(company) ? 'reste à ruiner un concurrent (pas de rachat)'
            : lv < 1 ? `${near.name} : ${ratio} fois sa valeur nette sur ${dec(TAKEOVER.size, 1)} (rachats ouverts au niveau ${TAKEOVER.minLevel + 1})`
              : `${near.name} : ${ratio} fois sa valeur nette sur ${dec(TAKEOVER.size, 1)}`),
        part('2. Numéro un', L.ahead ? 1 : Math.min(0.99, L.rest > 0 ? L.own / (L.rest * VICTORY.domLead) : 0), aside ? `${vs} (liste noire, hors course : ${aside})` : vs),
        part('3. Tenue', m.held / VICTORY.domHoldDays, company.domHold ? `${m.done} / ${Math.round(VICTORY.domHoldDays / 365 * 12)} mois en tête` : 'pas encore (étapes 1 et 2)'),
      ];
    }
  } else if (kind === 'reputation') {
    const n = deedCount(company), lv = levelOf(company);
    const hold = company.repHold ? (state.t - company.repHold.since) / D : 0;
    parts = [
      part('Réputation', company.repHold ? 1 : (company.reputation - 80) / 20, `${company.repHold ? `${Math.floor(company.reputation)} (100 atteint)` : `${Math.floor(company.reputation)} / 100`} · confiance ${Math.floor(company.confidence ?? company.reputation)}, vertu ${Math.floor(company.virtue ?? company.reputation)}`),
      part('Hauts faits', n / VICTORY.repDeeds, `${n} / ${VICTORY.repDeeds}`),
      part('Niveau', (lv + 1) / (VICTORY.repLevel + 1), `${lv + 1} / ${VICTORY.repLevel + 1}`),
      part('Tenue', hold / VICTORY.repHoldDays, company.repHold ? `${Math.floor(hold)} / ${VICTORY.repHoldDays} jours au-dessus de ${VICTORY.repHoldFloor}` : 'pas encore (atteindre 100)'),
    ];
  } else if (kind === 'legend') {
    const n = recordsHeld(state, company.id).length;
    const hold = company.legendHold ? (state.t - company.legendHold.since) / D : 0;
    parts = [
      part('Records détenus', n / VICTORY.legendRecords, `${n} / ${VICTORY.legendRecords} (sur ${RECORD_IDS.length})`),
      part('Tenue', hold / VICTORY.legendHoldDays, company.legendHold ? `${Math.floor(hold)} / ${VICTORY.legendHoldDays} jours avec ${VICTORY.legendRecords} records` : `pas encore (${VICTORY.legendRecords} records)`),
    ];
  } else {
    const done = familyIn(company);
    const v = orderOf(state), fall = (ORDER.rest - v) / (ORDER.rest - VICTORY.shadowOrder);
    const lead = shadowLead(state, company), held = shadowHeld(state), months = Math.round(VICTORY.shadowHoldDays / 30);
    parts = [
      part('Sur la liste noire', company.blacklisted ? 1 : 0, company.blacklisted ? 'oui' : 'pas encore'),
      part('De la famille (✮4)', done.length / DARK_FLAGS.length, [`${done.length} / ${DARK_FLAGS.length}`, ...(done.length < DARK_FLAGS.length // pays un à un (traduits chacun à l'écran)
        ? [' ', '(reste :', ' ', ...DARK_FLAGS.filter((f) => !done.includes(f)).flatMap((f, i) => [i ? ', ' : null, EMBARGOED[f].name]), ')'] : [])]),
      part('Ordre des mers', Math.max(0, Math.min(1, fall)), `${Math.round(v)} → ${VICTORY.shadowOrder}`),
      part('Tenue', held / VICTORY.shadowHoldDays, state.shadowHold ? `${Math.floor(held / 30)} / ${months} mois à ${VICTORY.shadowOrder} ou moins` : `pas encore (ordre des mers à ${VICTORY.shadowOrder})`),
      part('Traction sur 12 mois', lead.frac, lead.text),
    ];
  }
  const won = parts.every((p) => p.frac >= 1);
  return { parts, frac: parts.reduce((a, p) => a + p.frac, 0) / parts.length, won };
}

// Niveaux de toutes les compagnies (maturité) : un niveau atteint est acquis.
export function levelsDaily(state, notes) {
  for (const co of state.companies) {
    if (co.bankrupt) continue;
    const t = officeTier(assetWorth(state, co.id)); // les niveaux ne comptent que les actifs (pas l'image)
    if (co.level == null) { co.level = t; continue; } // nouvelle partie ou ancienne sauvegarde : sans fanfare
    if (t <= co.level) continue;
    const from = co.level;
    co.level = t;
    if (co.human) notes.push({ kind: 'level', company: co.id, from, to: t });
    else if (t >= 2) news(state, `${co.name} passe au niveau ${t + 1} : ${OFFICE_TIERS[t].name.toLowerCase()}.`, { company: co.id, kind: 'fleet' });
  }
}

// Chaque jour : alertes à 75 % et 90 %, puis victoire éventuelle (fin de partie).
export function victoryDaily(state, notes) {
  if (state.over || state.victoryClaimed) return;
  // Compte à rebours de la réputation parfaite : il démarre à 100 (niveau requis atteint) et
  // repart de zéro si la réputation retombe sous le plancher.
  for (const c of activeCompanies(state)) {
    if (c.repHold && c.reputation < VICTORY.repHoldFloor) c.repHold = null;
    else if (!c.repHold && c.reputation >= 100 && levelOf(c) >= VICTORY.repLevel) c.repHold = { since: state.t };
  }
  // Compte à rebours du numéro un : il démarre quand les étapes 1 et 2 sont réunies (tout le monde est prévenu,
  // règle n° 1) et repart de zéro dès que l'avance est perdue.
  if (victoryOn(state, 'domination')) for (const c of activeCompanies(state)) {
    const L = dominationLead(state, c), on = L.first && L.ahead;
    const humans = state.companies.filter((x) => x.human && !x.bankrupt);
    const months = Math.round(VICTORY.domHoldDays / 365 * 12);
    if (c.domHold && !on) {
      if (c.domHold.told) {
        news(state, `${c.name} ne pèse plus autant que ses concurrents réunis : son compte à rebours repart de zéro.`, { company: c.id, kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: 'domination', step: 0, lost: true, text: h.id === c.id
          ? `Vos concurrents réunis pèsent de nouveau plus lourd que vous : le compte à rebours de « ${VICTORY_INFO.domination.name} » repart de zéro.`
          : `${c.name} ne pèse plus autant que ses concurrents réunis : son compte à rebours repart de zéro.` });
      }
      c.domHold = null;
      if (c.victoryMarks) c.victoryMarks.domination = 0; // les alertes à 75 % et 90 % préviendront de nouveau
    } else if (!c.domHold && on) {
      const told = c.domTold == null || state.t - c.domTold > VICTORY.domRetell * D;
      c.domHold = { since: state.t, told };
      if (told) {
        c.domTold = state.t;
        news(state, `${c.name} pèse plus lourd que tous ses concurrents réunis : « ${VICTORY_INFO.domination.name} » dans ${months} mois si rien ne change.`, { company: c.id, kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: 'domination', step: 0, text: h.id === c.id
          ? `Vous pesez plus lourd que tous vos concurrents réunis : gardez cette avance ${months} mois et la victoire « ${VICTORY_INFO.domination.name} » est à vous. Le compte repart de zéro si vous la perdez.`
          : `${c.name} pèse plus lourd que tous ses concurrents réunis : s'il garde cette avance ${months} mois, il remporte la victoire « ${VICTORY_INFO.domination.name} ». Pour l'arrêter : que ses concurrents réunis repassent devant lui (grandir, ou le freiner).` });
      }
    }
  }
  // Compte à rebours de la légende : il démarre avec cinq records (tout le monde est prévenu, règle n° 1) et repart
  // de zéro dès qu'un record est perdu. Les concurrents ont ces six mois pour en voler un.
  if (victoryOn(state, 'legend')) for (const c of activeCompanies(state)) {
    const on = recordsHeld(state, c.id).length >= VICTORY.legendRecords;
    const humans = state.companies.filter((x) => x.human && !x.bankrupt);
    const months = Math.round(VICTORY.legendHoldDays / 30);
    if (c.legendHold && !on) {
      if (c.legendHold.told) {
        news(state, `${c.name} perd un record : son compte à rebours de « ${VICTORY_INFO.legend.name} » repart de zéro.`, { company: c.id, kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: 'legend', step: 0, lost: true, text: h.id === c.id
          ? `Vous n'avez plus ${VICTORY.legendRecords} records : le compte à rebours de « ${VICTORY_INFO.legend.name} » repart de zéro.`
          : `${c.name} perd un record : son compte à rebours de « ${VICTORY_INFO.legend.name} » repart de zéro.` });
      }
      c.legendHold = null;
      if (c.victoryMarks) c.victoryMarks.legend = 0; // les alertes à 75 % et 90 % préviendront de nouveau
    } else if (!c.legendHold && on) {
      const told = c.legendTold == null || state.t - c.legendTold > VICTORY.domRetell * D;
      c.legendHold = { since: state.t, told };
      if (told) {
        c.legendTold = state.t;
        news(state, `${c.name} détient ${VICTORY.legendRecords} records : « ${VICTORY_INFO.legend.name} » dans ${months} mois s'il les garde.`, { company: c.id, kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: 'legend', step: 0, text: h.id === c.id
          ? `Vous détenez ${VICTORY.legendRecords} records : gardez-les ${months} mois et la victoire « ${VICTORY_INFO.legend.name} » est à vous. Le compte repart de zéro si vous en perdez un.`
          : `${c.name} détient ${VICTORY.legendRecords} records : s'il les garde ${months} mois, il remporte la victoire « ${VICTORY_INFO.legend.name} ». Pour l'arrêter : lui prendre un record (un record tenu sur le papier se reprend par un coup honnête).` });
      }
    }
  }
  // Compte à rebours de la flotte fantôme (choix du propriétaire 2026-12-10 : « it leaves some room for players to react,
  // and a bit of tension for the others ») : il démarre quand l'ordre des mers tombe à 10 avec au moins une compagnie en
  // lice (liste noire, ✮4 dans les quatre pays), tout le monde est prévenu ; il repart de zéro si la jauge remonte
  // au-dessus de 10 ou s'il ne reste personne en lice.
  if (victoryOn(state, 'shadow')) {
    const on = orderOf(state) <= VICTORY.shadowOrder && activeCompanies(state).some(shadowReady);
    const humans = state.companies.filter((x) => x.human && !x.bankrupt);
    const months = Math.round(VICTORY.shadowHoldDays / 30), name = VICTORY_INFO.shadow.name;
    if (state.shadowHold && !on) {
      if (state.shadowHold.told) {
        news(state, `L'ordre des mers remonte : le compte à rebours de « ${name} » repart de zéro.`, { kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: h.id, victory: 'shadow', step: 0, lost: true, text: `L'ordre des mers n'est plus à ${VICTORY.shadowOrder} (ou plus personne n'est en lice) : le compte à rebours de « ${name} » repart de zéro.` });
      }
      state.shadowHold = null;
    } else if (!state.shadowHold && on) {
      const told = state.shadowTold == null || state.t - state.shadowTold > VICTORY.domRetell * D;
      state.shadowHold = { since: state.t, told };
      if (told) {
        state.shadowTold = state.t;
        const top = activeCompanies(state).filter(shadowReady).sort((x, y) => pullOf(state, y.id) - pullOf(state, x.id))[0];
        news(state, `L'ordre des mers est tombé à ${VICTORY.shadowOrder} : « ${name} » dans ${months} mois s'il y reste.`, { kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: top.id, victory: 'shadow', step: 0, text: shadowReady(h)
          ? `L'ordre des mers est tombé à ${VICTORY.shadowOrder} : tenez-le là ${months} mois, gardez vos quatre ✮4, et la compagnie qui l'a le plus fait descendre sur ${ORDER.pullMonths} mois gagne « ${name} ».`
          : `L'ordre des mers est tombé à ${VICTORY.shadowOrder} : s'il y reste ${months} mois, la flotte fantôme gagne « ${name} ». Pour l'arrêter : le remonter au-dessus de ${VICTORY.shadowOrder} (aides d'urgence, dénonciations, conseil maritime), ou faire perdre une étoile à son chef (dénoncer ses cargaisons noires).` });
      }
    }
  }
  for (const kind of VICTORY_KINDS) {
    if (!victoryOn(state, kind)) continue;
    for (const c of activeCompanies(state)) {
      const p = victoryProgress(state, c, kind);
      if (p.won) {
        state.victoryClaimed = kind;
        const reason = `${c.name} remporte la victoire « ${VICTORY_INFO[kind].name} » !`;
        news(state, reason, { company: c.id, kind: 'event' });
        state.over = { reason, t: state.t, winner: c.id, kind };
        notes.push({ kind: 'over', text: reason, winner: c.id, victory: kind });
        return;
      }
      const marks = (c.victoryMarks ??= {});
      const step = VICTORY.alerts.filter((a) => p.frac >= a).length;
      if (step > (marks[kind] || 0)) {
        marks[kind] = step;
        const pc = Math.round(VICTORY.alerts[step - 1] * 100);
        news(state, `${c.name} approche de la victoire « ${VICTORY_INFO[kind].name} » (${pc} %).`, { company: c.id, kind: 'event' });
        for (const h of state.companies.filter((x) => x.human && !x.bankrupt)) {
          const m = kind === 'domination' ? domMonths(state, c) : null;
          notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: kind, step, text: h.id === c.id
            ? (m ? `Vous pesez plus lourd que tous vos concurrents réunis depuis ${m.done} mois : encore ${m.left} mois et la victoire « ${VICTORY_INFO[kind].name} » est à vous (${pc} %).` : `Vous approchez de la victoire « ${VICTORY_INFO[kind].name} » : ${pc} % du chemin.`)
            : m
              ? `${c.name} pèse plus lourd que tous ses concurrents réunis depuis ${m.done} mois : encore ${m.left} mois et il remporte la victoire « ${VICTORY_INFO[kind].name} » (${pc} %). Pour l'arrêter : que ses concurrents réunis repassent devant lui (grandir, ou le freiner).`
              : `${c.name} approche de la victoire « ${VICTORY_INFO[kind].name} » : ${pc} % du chemin. Touchez l'icône de cette victoire pour voir où il en est.` });
        }
      } else if (step < (marks[kind] || 0) && p.frac < VICTORY.alerts[0] - 0.1) marks[kind] = step; // reparti en arrière : on pourra prévenir de nouveau
    }
  }
}
