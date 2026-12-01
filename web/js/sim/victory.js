// Conditions de victoire (en plus du classement à la fin du temps imparti).
//  Seul maître à bord : tous les concurrents en règle ruinés ou rachetés (une compagnie de la liste noire
//                       est hors du jeu des rachats : elle ne compte pas, sauf pour une autre de la liste noire).
//  La plus respectée  : réputation parfaite (100), cinq hauts faits, niveau 4.
//  Légendaire         : détenir cinq des huit records en même temps.
//  La flotte fantôme  : trois ans sur la liste noire, douze navires, une affaire noire dans
//                       chaque pays sous embargo.
// Chaque compagnie voit la progression de toutes les autres (icônes de victoire de l'écran principal) ; à 75 % puis
// à 90 % d'une victoire, tout le monde est prévenu (règle n° 1 : pas de défaite surprise).
import { HOURS_PER_DAY } from './util.js';
import { netWorth, news, shipsOf, levelOf } from './core.js';
import { OFFICE_TIERS, officeTier } from '../data/offices.js';
import { hon, deedCount, recordsHeld, RECORD_IDS, DARK_COUNTRIES } from './honours.js';
import { EMBARGOED } from '../data/sanctions.js';
import { TAKEOVER, sizeRatio, sizeGauge, mayBuy, outOfTakeovers } from './takeover.js';
import { num1, dec } from './format.js';

const D = HOURS_PER_DAY;
const YEAR = 365 * D;

export const VICTORY = {
  repLevel: 3,          // niveau 4 (index 3) : « L'étage de direction »
  repHoldDays: 180,     // la réputation parfaite doit tenir six mois…
  repHoldFloor: 95,     // …sans retomber sous 95 (sinon le compte à rebours repart de zéro)
  repDeeds: 5,
  legendRecords: 5,
  shadowYears: 7, shadowShips: 16,
  alerts: [0.75, 0.9],
};
export const VICTORY_KINDS = ['domination', 'reputation', 'legend', 'shadow'];
export const VICTORY_INFO = {
  domination: { name: 'Seul maître à bord', icon: '🚩', text: 'Tous vos concurrents ruinés ou rachetés. Ceux de la liste noire ne comptent pas.' },
  reputation: { name: 'La plus respectée', icon: '🌟', get text() { return `Atteindre une réputation parfaite (100) avec au moins cinq hauts faits et le niveau 4, puis la tenir ${Math.round(VICTORY.repHoldDays / 30)} mois sans retomber sous ${VICTORY.repHoldFloor}.`; } },
  legend: { name: 'Compagnie légendaire', icon: '🏆', text: 'Détenir en même temps cinq des huit records.' },
  shadow: { name: 'La flotte fantôme', icon: '🗡', get text() { return `${VICTORY.shadowYears} ans sur la liste noire internationale avec au moins ${VICTORY.shadowShips} navires, et une affaire noire menée à bien dans chaque pays sous embargo.`; } },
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

// Progression d'une compagnie vers une victoire : parts (libellé, avancement 0..1, texte) et total.
export function victoryProgress(state, company, kind) {
  const part = (label, f, text) => ({ label, frac: Math.max(0, Math.min(1, f)), text });
  let parts;
  if (kind === 'domination') {
    const { counted, left, out, aside } = dominationRivals(state, company);
    const count = aside ? `${out} / ${counted.length} (liste noire, hors course : ${aside})` : `${out} / ${counted.length}`;
    if (!counted.length) parts = [part('Concurrents éliminés', 0, count)];
    else if (!left.length) parts = [part('Concurrents éliminés', 1, count)];
    else if (left.length === 1) {
      // Il n'en reste qu'un : la victoire est en vue quand on a bientôt la taille pour le racheter. 50 % + la moitié
      // de la jauge de taille (0 : pas plus gros que lui ; 1 : TAKEOVER.size fois sa valeur nette), elle-même bornée
      // par le chemin vers le niveau qui ouvre les rachats. 75 % : mi-chemin ; 90 % : les quatre cinquièmes.
      // Rien pour qui ne rachète pas (liste noire, ordinateur non conquérant) : il lui reste à le ruiner.
      const last = left[0], lvMin = OFFICE_TIERS[TAKEOVER.minLevel].min;
      const lv = levelOf(company) >= TAKEOVER.minLevel ? 1 : Math.max(0, netWorth(state, company.id) / lvMin);
      const a = mayBuy(company) ? Math.min(sizeGauge(state, company, last), lv) : 0;
      // (plafonné à 99 % : la victoire elle-même exige le rachat, ou sa faillite)
      parts = [part('Dernier concurrent', Math.min(0.99, 0.5 + 0.5 * a), !mayBuy(company) ? `${last.name} : reste à le ruiner (pas de rachat)`
        : lv < 1 ? `${last.name} : ${dec(Math.max(0, sizeRatio(state, company, last)), 1)} fois sa valeur nette sur ${dec(TAKEOVER.size, 1)} (rachats ouverts au niveau ${TAKEOVER.minLevel + 1})`
          : `${last.name} : ${dec(Math.max(0, sizeRatio(state, company, last)), 1)} fois sa valeur nette sur ${dec(TAKEOVER.size, 1)}`)];
    } else parts = [part('Concurrents éliminés', (out / counted.length) * 0.5, count)];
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
    parts = [part('Records détenus', n / VICTORY.legendRecords, `${n} / ${VICTORY.legendRecords} (sur ${RECORD_IDS.length})`)];
  } else {
    const H = hon(company);
    const years = company.blacklisted ? (state.t - company.blacklisted.t) / YEAR : 0;
    const ships = shipsOf(state, company.id).length;
    const done = DARK_COUNTRIES.filter((f) => H.darkFrom[f]);
    parts = [
      part('Sur la liste noire', years / VICTORY.shadowYears, company.blacklisted ? `${num1(years)} / ${VICTORY.shadowYears} ans` : 'pas encore'),
      // la flotte ne compte qu'une fois sur la liste noire (une grosse flotte honnête n'est pas une flotte fantôme)
      company.blacklisted ? part('Navires', ships / VICTORY.shadowShips, `${ships} / ${VICTORY.shadowShips}`) : part('Navires', 0, `${ships} / ${VICTORY.shadowShips}, comptés une fois sur la liste noire`),
      part('Pays sous embargo', done.length / DARK_COUNTRIES.length, [`${done.length} / ${DARK_COUNTRIES.length}`, ...(done.length < DARK_COUNTRIES.length // pays un à un (traduits chacun à l'écran)
        ? [' ', '(reste :', ' ', ...DARK_COUNTRIES.filter((f) => !H.darkFrom[f]).flatMap((f, i) => [i ? ', ' : null, EMBARGOED[f].name]), ')'] : [])]),
    ];
  }
  const won = parts.every((p) => p.frac >= 1);
  return { parts, frac: parts.reduce((a, p) => a + p.frac, 0) / parts.length, won };
}

// Niveaux de toutes les compagnies (maturité) : un niveau atteint est acquis.
export function levelsDaily(state, notes) {
  for (const co of state.companies) {
    if (co.bankrupt) continue;
    const t = officeTier(netWorth(state, co.id));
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
          const prey = kind === 'domination' ? dominationRivals(state, c).left : [];
          const lastPrey = h.id !== c.id && prey.length === 1 && prey[0] === h;
          notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: kind, step, text: h.id === c.id
            ? (kind === 'domination' ? `Il ne vous reste qu'un concurrent, et vous aurez bientôt la taille pour le racheter : victoire « ${VICTORY_INFO[kind].name} » en vue (${pc} %).` : `Vous approchez de la victoire « ${VICTORY_INFO[kind].name} » : ${pc} % du chemin.`)
            : lastPrey
              ? `${c.name} n'a plus que vous en face, et aura bientôt la taille pour racheter votre compagnie : victoire « ${VICTORY_INFO[kind].name} » en vue pour lui (${pc} %). Pour lui échapper : grandir plus vite que lui (il doit peser ${dec(TAKEOVER.size, 1)} fois votre valeur nette).${dominationRivals(state, c).out ? ' Si vous passez sur la liste noire, il gagne aussi.' : ''}`
              : `${c.name} approche de la victoire « ${VICTORY_INFO[kind].name} » : ${pc} % du chemin. Touchez l'icône de cette victoire pour voir où il en est.` });
        }
      } else if (step < (marks[kind] || 0) && p.frac < VICTORY.alerts[0] - 0.1) marks[kind] = step; // reparti en arrière : on pourra prévenir de nouveau
    }
  }
}
