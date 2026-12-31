// Les tirages d'un voyage faits d'avance. Quand un joueur paie Viktor Grom (sim/viktorcall.js), le sort de ce voyage est tiré ce
// jour-là et gardé sur le navire (ship.viktor[port d'arrivée]) ; les contrôles et les attaques le lisent ensuite au lieu de tirer.
// Ce que Viktor annonce est donc vrai, pas un tirage à part, et les chances restent exactement celles d'un navire sans lui.
// { until, say, sig, lie, u: { danger: nombre de 0 à 1 }, then: { danger: [nombres suivants] }, left, met }. Ce module ne lit rien d'autre.
export const fateOf = (ship, port) => (port && ship.viktor?.[port]) || null;

// Un tirage à l'arrivée (douane, embargo, inspection…) : p, la chance qu'il tombe.
export function drawn(rng, ship, port, id, p) {
  const u = fateOf(ship, port)?.u[id];
  return u == null ? rng.chance(p) : u < p;
}
// Un tirage à chaque heure de mer (pirates, garde-côtes) : l'attaque vient à l'heure où la chance d'y avoir échappé jusque-là passe
// sous le nombre tiré d'avance ; une seule par voyage, les suivantes se tirent comme d'habitude.
export function hourDrawn(rng, ship, id, p) {
  const F = fateOf(ship, ship.voyage?.to), u = F?.u[id];
  if (u == null || F.met?.[id]) return rng.chance(p);
  const left = (F.left ??= {});
  left[id] = (left[id] ?? 1) * (1 - p);
  if (1 - left[id] <= u) return false;
  (F.met ??= {})[id] = true;
  return true;
}
// Le hasard de ce qui suit (échapper à la vedette, repousser l'abordage) : d'abord les nombres gardés, puis ceux de la partie.
export function rngAfter(rng, list) {
  return list?.length ? Object.assign(Object.create(rng), { next: () => (list.length ? list.shift() : rng.next()) }) : rng;
}
export const nextDraws = (rng, ship, id) => rngAfter(rng, fateOf(ship, ship.voyage?.to)?.then[id]);

// Le sort d'un voyage s'oublie au départ suivant (left : le port quitté) et, chaque jour, une fois sa date passée, sauf pour le voyage en
// cours.
export function forgetFate(state, ship, left = null) {
  if (!ship.viktor) return;
  for (const [port, F] of Object.entries(ship.viktor)) if (port === left || (F.until <= state.t && ship.voyage?.to !== port)) delete ship.viktor[port];
  if (!Object.keys(ship.viktor).length) ship.viktor = null;
}
