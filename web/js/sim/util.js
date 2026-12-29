// Générateur pseudo-aléatoire reproductible (mulberry32) : l'état tient dans la
// sauvegarde, donc une partie rechargée continue exactement de la même façon.
export class Rng {
  constructor(state) { this.s = state >>> 0; }
  next() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  normal() {
    const u = Math.max(1e-9, this.next()), v = this.next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  weighted(entries) { // [[valeur, poids], ...]
    const total = entries.reduce((s, e) => s + e[1], 0);
    let r = this.next() * total;
    for (const [v, w] of entries) { r -= w; if (r <= 0) return v; }
    return entries[entries.length - 1][0];
  }
}

// Point dans un contour [[lon, lat], ...] (à plat : les zones sont petites et loin de l'antiméridien).
export function inPoly(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export const HOURS_PER_DAY = 24;
export const START_YEAR = 2027; // une partie commence le 1er janvier de cette année
const START = Date.UTC(START_YEAR, 0, 1);
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
  'septembre', 'octobre', 'novembre', 'décembre'];
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function dateOf(t) { return new Date(START + t * 3600e3); }
const dayOf = (d) => (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()); // « 1er déc. », « 2 déc. »
export function formatDate(t, short = false) {
  const d = dateOf(t);
  return `${dayOf(d)} ${(short ? MONTHS_SHORT : MONTHS)[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
// Jour et mois court, sans l'année (« 28 août ») : les dates du journal (ui/newspaper.js).
export function formatDay(t) {
  const d = dateOf(t);
  return `${dayOf(d)} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}
export const monthName = (t) => MONTHS[dateOf(t).getUTCMonth()];
export function monthOf(t) { return dateOf(t).getUTCMonth(); }
export function yearOf(t) { return dateOf(t).getUTCFullYear(); }
// Le rang du mois depuis l'an 0 : deux heures du même mois donnent le même nombre.
export function monthIndex(t) { const d = dateOf(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }
// Début (heure de jeu) du 1er janvier d'une année.
export const yearStart = (y) => (Date.UTC(y, 0, 1) - Date.UTC(START_YEAR, 0, 1)) / 3600e3;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// La même longitude, dans le tour de la Terre le plus proche de `ref`.
export const nearLon = (lon, ref) => lon + 360 * Math.round((ref - lon) / 360);
// Hasard reproductible, sans toucher au tirage de la partie : graine de la partie et clés (lieu, année, jour…) → [0, 1[.
export function rand01(seed, ...keys) {
  let h = ((seed || 1) ^ 0x9e3779b9) >>> 0;
  for (const ch of keys.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0; h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
