// Le conseil maritime (choix du propriétaire, 2026-12-08 : « players succeeding at reputation should have another
// impact on the game »). La voix du chef de file de la réputation : une compagnie à réputation COUNCIL.rep avec
// COUNCIL.deeds hauts faits, hors liste noire, y siège (la mieux notée si elles sont plusieurs). Une fois par an
// (pour le monde entier), elle choisit une mesure de six mois, annoncée à tous trente jours avant qu'elle commence ;
// au début de la mesure, l'ordre des mers monte de COUNCIL.order points. Un joueur peut passer son tour (règle n° 2).
// Les règles elles-mêmes se lisent dans sim/order.js (councilOn, charterK), là où chaque règle se calcule.
import { HOURS_PER_DAY, formatDate } from './util.js';
import { news } from './core.js';
import { deedCount } from './honours.js';
import { moveOrder, COUNCIL } from './order.js';

const D = HOURS_PER_DAY;
export const MEASURES = {
  inspections: { name: 'Inspections dans tous les ports', text: 'Les navires usés sont inspectés deux fois plus souvent, dans tous les ports.' },
  // id gardé « patrouilles » (parties sauvées) ; choix du propriétaire 2026-12-09 : la mesure vise aussi l'ombre.
  patrouilles: { name: 'Chasse aux trafics', text: "La douane fouille 1,5 fois plus les colis et les cargaisons noires, et le tampon de l'embargo est contrôlé dans tous les ports (cargaisons prises pendant la mesure)." },
  charte: { name: 'Charte des cargaisons propres', text: 'Les marchandises utiles paient 10 % de plus, le pétrole 10 % de moins, pour tout le monde (contrats proposés pendant la mesure).' },
};
export const MEASURE_IDS = Object.keys(MEASURES);

const book = (state) => (state.council ??= { m: null, next: 0, asked: null });
// Qui siège aujourd'hui (ou null).
export function seatOf(state) {
  let best = null;
  for (const c of state.companies) {
    if (c.bankrupt || c.blacklisted || (c.reputation ?? 0) < COUNCIL.rep || deedCount(c) < COUNCIL.deeds) continue;
    if (!best || c.reputation > best.reputation) best = c;
  }
  return best;
}
// La mesure annoncée ou en cours (ou null), et le jour où le conseil pourra en choisir une autre.
export const councilMeasure = (state) => state.council?.m || null;
export const councilNext = (state) => state.council?.next || 0;
// Le siège attend la mesure d'un joueur ?
export const councilWaits = (state, cid) => !state.council?.m && state.t >= councilNext(state) && seatOf(state)?.id === cid;

// Choisir la mesure de l'année (le joueur dans sa fenêtre, l'ordinateur tout seul).
export function pickMeasure(state, cid, id, notes = null) {
  if (!MEASURES[id]) return { ok: false, msg: 'Mesure inconnue.' };
  if (!councilWaits(state, cid)) return { ok: false, msg: "Le conseil maritime n'attend pas de mesure de vous." };
  const C = book(state), by = state.companies[cid];
  const start = state.t + COUNCIL.notice * D;
  C.m = { id, by: cid, at: state.t, start, end: start + COUNCIL.lasts * D, begun: false };
  C.next = state.t + COUNCIL.every * D;
  C.asked = null;
  const text = `Conseil maritime, à l'appel de ${by.name} : « ${MEASURES[id].name} » du ${formatDate(start)} au ${formatDate(C.m.end)}. ${MEASURES[id].text}`;
  news(state, text, { company: cid, kind: 'event' });
  if (notes) for (const c of state.companies) if (c.human && !c.bankrupt) notes.push({ kind: 'council', company: c.id, text });
  return { ok: true };
}
// Passer son tour : pas de mesure cette année (règle n° 2).
export function skipMeasure(state, cid) {
  if (!councilWaits(state, cid)) return { ok: false, msg: "Le conseil maritime n'attend pas de mesure de vous." };
  const C = book(state);
  C.next = state.t + COUNCIL.every * D;
  C.asked = null;
  return { ok: true };
}
// L'ordinateur : la chasse aux trafics contre une compagnie de l'ombre (un vertueux dès qu'une rivale est sur la liste
// noire), sinon la charte s'il est vertueux, les inspections pour les autres.
function aiMeasure(state, company) {
  const virtuous = company.ai?.leaning === 'vertueux';
  const shadow = state.companies.some((c) => !c.bankrupt && c.id !== company.id && (c.blacklisted || (!virtuous && c.ai?.leaning === 'ombre')));
  return shadow ? 'patrouilles' : virtuous ? 'charte' : 'inspections';
}
// Chaque jour : début et fin de la mesure, puis, le siège libre, la mesure de l'année.
export function councilDaily(state, notes) {
  const C = book(state), m = C.m;
  if (m) {
    if (!m.begun && state.t >= m.start) {
      m.begun = true;
      moveOrder(state, 'council', m.by, COUNCIL.order);
      news(state, `Le conseil maritime applique « ${MEASURES[m.id].name} » jusqu'au ${formatDate(m.end)}.`, { company: m.by, kind: 'event' });
    }
    if (state.t >= m.end) {
      news(state, `Fin de la mesure du conseil maritime « ${MEASURES[m.id].name} ».`, { kind: 'event' });
      C.m = null;
    }
    return;
  }
  if (state.t < C.next) return;
  const seat = seatOf(state);
  if (!seat) return;
  if (seat.ai) { pickMeasure(state, seat.id, aiMeasure(state, seat), notes); return; }
  if (C.asked?.cid === seat.id && state.t - C.asked.t < COUNCIL.ask * D) return;
  C.asked = { cid: seat.id, t: state.t };
  notes.push({ kind: 'councilSeat', company: seat.id, text: 'Vous siégez au conseil maritime : choisissez sa mesure de l\'année, ou passez votre tour.' });
}
