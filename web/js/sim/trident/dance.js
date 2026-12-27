// La vieille dame danse encore (Augustin) : un navire de plus de quinze ans, choisi avant le 1er juillet. Chaque contrat (ou
// secours) livré à l'heure, un quart de la cale plein au moins, rapporte son âge en points. Le négoce n'a pas de date : rien.
import { TRIDENT } from '../../data/trident.js';
import { ageYears, latePenalty } from '../economy.js';
import { alive, byCount } from './kit.js';
import { isEntered } from './enter.js';

export const DANCE = {
  id: 'dance',
  open: () => ({ ship: {}, seen: {} }),
  unload(state, now, { company, ship, share, contract }) {
    if (!isEntered(now, ship) || !contract) return null;
    if (latePenalty(contract, state.t) > 0) return { k: 'danceLate', text: `Le ${ship.name} a livré en retard : pas de points cette fois.`, warn: true };
    if (share < TRIDENT.load) return { k: 'danceLate', text: `Moins d'un quart de la cale du ${ship.name} était plein : pas de points cette fois.`, warn: true };
    const S = (now.data.seen[company.id] ??= { pts: 0, n: 0, t: null }), age = Math.floor(ageYears(state, ship));
    S.pts += age; S.n += 1; S.t = state.t;
    return { k: 'dance', text: `La vieille dame danse encore : +${age} points pour le ${ship.name}, ${S.pts} en tout.`, good: true };
  },
  rows: (state, now) => byCount(alive(state).filter((c) => now.data.ship[c.id] != null).map((c) => {
    const S = now.data.seen[c.id];
    return { cid: c.id, v: S?.pts || 0, n: S?.n || 0, t: S?.t ?? null, ok: S?.pts > 0, ship: now.data.ship[c.id] };
  })),
};
