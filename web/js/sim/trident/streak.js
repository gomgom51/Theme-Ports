// Le sans-faute (Leo) : chaque compagnie choisit un navire avant le 1er juillet. Une cargaison livrée à l'heure, les trois quarts
// de la cale pleins au moins, ajoute les milles du voyage à la série ; un voyage à vide, trop léger ou en retard la remet à zéro.
// La meilleure série de l'été compte. Seul le dernier voyage d'une cargaison compte : la promener ne rapporte rien.
import { TRIDENT } from '../../data/trident.js';
import { latePenalty } from '../economy.js';
import { lastTrip } from '../core.js';
import { num } from '../format.js';
import { alive, byCount } from './kit.js';
import { isEntered } from './enter.js';

const seenOf = (now, cid) => (now.data.seen[cid] ??= { run: 0, best: 0, t: null, trip: null }); // run : la série en cours ; trip : le départ du dernier voyage compté
function broken(now, ship, why) {
  const S = seenOf(now, ship.owner), had = S.run;
  S.run = 0;
  if (!had) return null;
  const text = { vide: `Le ${ship.name} a navigué à vide : sa série de ${num(had)} milles s'arrête.`, leger: `Trop peu à bord du ${ship.name} : sa série de ${num(had)} milles s'arrête.`, retard: `Le ${ship.name} a livré en retard : sa série de ${num(had)} milles s'arrête.` }[why];
  return { k: 'streakLost', text: `${text} Votre meilleure série reste au classement : ${num(S.best)} milles.`, warn: true };
}
export const STREAK = {
  id: 'streak',
  open: () => ({ ship: {}, seen: {} }),
  arrived: (state, now, ship, trip) => (isEntered(now, ship) && trip?.kind === 'lest' ? broken(now, ship, 'vide') : null),
  late: (state, now, ship) => (isEntered(now, ship) ? broken(now, ship, 'retard') : null),
  unload(state, now, { company, ship, port, share, contract }) {
    if (!isEntered(now, ship)) return null;
    if (contract && latePenalty(contract, state.t) > 0) return broken(now, ship, 'retard');
    if (share < TRIDENT.streak.load) return broken(now, ship, 'leger');
    const S = seenOf(now, company.id), tr = lastTrip(state, ship);
    if (!tr || tr.to !== port || S.trip === tr.d0) return null;
    S.trip = tr.d0; S.run += tr.nm;
    const record = S.run > S.best;
    if (record) { S.best = S.run; S.t = state.t; }
    return { k: 'streak', text: record ? `Le sans-faute : ${num(S.run)} milles de suite pour le ${ship.name}, votre meilleure série.` : `Le sans-faute : ${num(S.run)} milles de suite pour le ${ship.name}. Votre meilleure série : ${num(S.best)}.`, good: true };
  },
  rows: (state, now) => byCount(alive(state).filter((c) => now.data.ship[c.id] != null).map((c) => {
    const S = now.data.seen[c.id];
    return { cid: c.id, v: S?.best || 0, run: S?.run || 0, t: S?.t ?? null, ok: S?.best > 0, ship: now.data.ship[c.id] };
  })),
};
