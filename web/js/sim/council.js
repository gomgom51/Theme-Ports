// Le conseil maritime (choix du propriétaire, 2026-12-08 : « players succeeding at reputation should have another
// impact on the game »). La voix du chef de file de la réputation : une compagnie à réputation COUNCIL.rep avec
// COUNCIL.deeds hauts faits, hors liste noire, y siège (la mieux notée si elles sont plusieurs). Une fois par an
// (pour le monde entier), elle choisit une mesure de six mois, annoncée à tous trente jours avant qu'elle commence ;
// au début de la mesure, l'ordre des mers monte de COUNCIL.order points. Un joueur peut passer son tour (règle n° 2).
// Séance d'urgence (choix du propriétaire 2026-12-09) : quand l'ordre tombe sous ORDER.low[0] (Eaux troubles) et qu'aucune
// mesure n'est annoncée ni en cours, le conseil se réunit tout de suite, hors de son tour de l'année : la meilleure
// réputation à COUNCIL.urgent ou plus, hors liste noire, sans haut fait exigé, choisit une mesure comme d'habitude. Une
// fois par chute (`fall`) : toute séance tenue sous 40 compte, et il faut que l'ordre revienne à son point neutre (60 au plus) pour la suivante.
// Les règles elles-mêmes se lisent dans sim/order.js (councilOn, charterK), là où chaque règle se calcule.
import { HOURS_PER_DAY, formatDate } from './util.js';
import { news } from './core.js';
import { deedCount } from './honours.js';
import { moveOrder, orderOf, restOf, familyOn, familyEnd, COUNCIL, ORDER } from './order.js';
import { VICTORY_INFO, victoryOn } from './victory.js';

const D = HOURS_PER_DAY;
export const MEASURES = {
  inspections: { name: 'Inspections dans tous les ports', text: 'Les navires usés sont inspectés deux fois plus souvent, dans tous les ports, et immobilisés aussi pour une avarie grave.' },
  // id gardé « patrouilles » (parties sauvées) ; choix du propriétaire 2026-12-09 : la mesure vise aussi l'ombre.
  patrouilles: { name: 'Chasse aux trafics', text: "La douane fouille 1,5 fois plus les colis et les cargaisons noires, et le tampon de l'embargo est contrôlé dans tous les ports (cargaisons prises pendant la mesure)." },
  charte: { name: 'Charte des cargaisons propres', text: 'Les marchandises utiles paient 10 % de plus, le pétrole 10 % de moins, pour tout le monde (contrats proposés pendant la mesure).' },
  // Le soutien du conseil (choix du propriétaire 2026-12-19, « a super power button … to keep their respect artificially
  // higher for a limited time ») : pas une mesure pour le monde. Au tour de l'année, le siège dont la réputation parfaite
  // tient (« La plus respectée ») peut se la choisir : dès aujourd'hui et pour COUNCIL.backDays jours, sa réputation compte
  // COUNCIL.backBoost points de plus pour la tenue (sim/victory.js). En échange, pas de mesure cette année, et l'ordre des
  // mers ne monte pas.
  soutien: { name: 'Le conseil vous soutient', self: true, get text() { return `Pendant ${COUNCIL.backDays} jours, dès aujourd'hui, votre réputation compte ${COUNCIL.backBoost} points de plus pour tenir « ${VICTORY_INFO.reputation.name} » (jamais plus de 100). En échange, pas de mesure pour le monde cette année, et le cap moral ne monte pas.`; } },
};
// Les mesures pour le monde (le soutien du conseil à part : il ne s'offre qu'au siège qui tient sa réputation parfaite).
export const MEASURE_IDS = Object.keys(MEASURES).filter((id) => !MEASURES[id].self);

const councilState = (state) => (state.council ??= { m: null, next: 0, asked: null, fall: false });
// Qui siège (ou null ; aussi la route de Grace, sim/advisors.js) : en séance de l'année, réputation COUNCIL.rep et COUNCIL.deeds hauts faits ; en séance
// d'urgence, réputation COUNCIL.urgent, sans haut fait.
export function seatOf(state, urgent = false) {
  let best = null;
  for (const c of state.companies) {
    if (c.bankrupt || c.blacklisted || (c.reputation ?? 0) < (urgent ? COUNCIL.urgent : COUNCIL.rep)) continue;
    if (!urgent && deedCount(c) < COUNCIL.deeds) continue;
    if (!best || c.reputation > best.reputation) best = c;
  }
  return best;
}
// La mesure annoncée ou en cours (ou null), et le jour où le conseil pourra en choisir une autre.
export const councilMeasure = (state) => state.council?.m || null;
const councilNext = (state) => state.council?.next || 0;
// Le jour du prochain tour de l'année (la page de l'ombre, sim/family.js councilAhead).
export const councilNextAt = councilNext;
// Le conseil acheté (sim/family.js, choix du propriétaire 2026-12-19) : il se réunit encore, mais toute mesure est rejetée.
const bought = (state) => familyOn(state, 'conseil');
// L'ordre est sous 40 (Eaux troubles) : une séance tenue maintenant compte pour la chute en cours.
const falling = (state) => orderOf(state) < ORDER.low[0];
// La séance ouverte aujourd'hui : { urgent, seat } (le tour de l'année d'abord), ou null. Conseil acheté : aucune, la
// séance qui s'ouvrirait est rejetée par councilDaily.
export const councilSession = (state) => (bought(state) ? null : openSession(state));
function openSession(state) {
  const C = state.council;
  if (C?.m) return null;
  if (state.t >= councilNext(state)) { const seat = seatOf(state); if (seat) return { urgent: false, seat }; }
  if (!C?.fall && falling(state)) { const seat = seatOf(state, true); if (seat) return { urgent: true, seat }; }
  return null;
}
// Le siège attend la mesure d'un joueur ?
export const councilWaits = (state, cid) => councilSession(state)?.seat.id === cid;
// Une séance tenue (mesure ou tour passé) : le tour de l'année repart à zéro, sauf en urgence ; sous 40, la chute a eu
// sa séance.
function held(state, C, urgent) {
  if (!urgent) C.next = state.t + COUNCIL.every * D;
  if (falling(state)) C.fall = true;
  C.asked = null;
}

// Le siège peut-il se choisir le soutien du conseil ? Au tour de l'année seulement (pas en urgence), et pendant que sa
// réputation parfaite tient (le compte à rebours de « La plus respectée » court).
export function canBack(state, cid) {
  const s = councilSession(state);
  return !!s && !s.urgent && s.seat.id === cid && !!state.companies[cid]?.repHold && victoryOn(state, 'reputation');
}
// Choisir la mesure de l'année (le joueur dans sa fenêtre, l'ordinateur tout seul).
export function pickMeasure(state, cid, id, notes = null) {
  if (!MEASURES[id]) return { ok: false, msg: 'Mesure inconnue.' };
  if (bought(state)) return { ok: false, msg: `Des délégués achetés rejettent toute mesure jusqu'au ${formatDate(familyEnd(state, 'conseil'))}.` };
  if (!councilWaits(state, cid)) return { ok: false, msg: "Le conseil maritime n'attend pas de mesure de vous." };
  const C = councilState(state), by = state.companies[cid], { urgent } = councilSession(state);
  if (MEASURES[id].self) {
    if (!canBack(state, cid)) return { ok: false, msg: `Le conseil ne vous soutient qu'au tour de l'année, pendant que votre réputation parfaite tient.` };
    C.m = { id, by: cid, at: state.t, start: state.t, end: state.t + COUNCIL.backDays * D, begun: true, urgent: false };
    held(state, C, false);
    const text = `Le conseil maritime soutient ${by.name} jusqu'au ${formatDate(C.m.end)} : sa réputation compte ${COUNCIL.backBoost} points de plus pour tenir « ${VICTORY_INFO.reputation.name} ». Pas de mesure pour le monde cette année.`;
    news(state, text, { company: cid, kind: 'event' });
    if (notes) for (const c of state.companies) if (c.human && !c.bankrupt) notes.push({ kind: 'council', company: c.id, text });
    return { ok: true };
  }
  const start = state.t + COUNCIL.notice * D;
  C.m = { id, by: cid, at: state.t, start, end: start + COUNCIL.lasts * D, begun: false, urgent };
  held(state, C, urgent);
  const text = urgent
    ? `Conseil maritime d'urgence, le cap moral sous ${ORDER.low[0]}, à l'appel de ${by.name} : « ${MEASURES[id].name} » du ${formatDate(start)} au ${formatDate(C.m.end)}. ${MEASURES[id].text}`
    : `Conseil maritime, à l'appel de ${by.name} : « ${MEASURES[id].name} » du ${formatDate(start)} au ${formatDate(C.m.end)}. ${MEASURES[id].text}`;
  news(state, text, { company: cid, kind: 'event' });
  if (notes) for (const c of state.companies) if (c.human && !c.bankrupt) notes.push({ kind: 'council', company: c.id, text });
  return { ok: true };
}
// Passer son tour : pas de mesure cette année (règle n° 2).
export function skipMeasure(state, cid) {
  if (!councilWaits(state, cid)) return { ok: false, msg: "Le conseil maritime n'attend pas de mesure de vous." };
  held(state, councilState(state), councilSession(state).urgent);
  return { ok: true };
}
// L'ordinateur : la chasse aux trafics contre une compagnie de l'ombre (un vertueux dès qu'une rivale est sur la liste
// noire), sinon la charte s'il est vertueux, les inspections pour les autres.
function aiMeasure(state, company) {
  const virtuous = company.ai?.leaning === 'vertueux';
  const shadow = state.companies.some((c) => !c.bankrupt && c.id !== company.id && (c.blacklisted || (!virtuous && c.ai?.leaning === 'ombre')));
  return shadow ? 'patrouilles' : virtuous ? 'charte' : 'inspections';
}
// Chaque jour : début et fin de la mesure, puis, le siège libre, la mesure de l'année ou celle de la séance d'urgence.
export function councilDaily(state, notes) {
  const C = councilState(state), m = C.m;
  if (orderOf(state) >= Math.min(ORDER.rest, restOf(state))) C.fall = false; // l'ordre revenu à son point neutre, à 60 au plus : la prochaine chute aura sa séance d'urgence
  if (m) {
    if (!m.begun && bought(state)) { // la mesure annoncée tombe (la séance a compté pour l'année)
      news(state, `Des délégués achetés font tomber la mesure annoncée du conseil maritime, « ${MEASURES[m.id].name} ».`, { kind: 'event' });
      C.m = null;
      return;
    }
    if (!m.begun && state.t >= m.start) {
      m.begun = true;
      moveOrder(state, 'council', m.by, COUNCIL.order);
      news(state, `Le conseil maritime applique « ${MEASURES[m.id].name} » jusqu'au ${formatDate(m.end)}.`, { company: m.by, kind: 'event' });
    }
    if (state.t >= m.end) {
      news(state, MEASURES[m.id].self ? `Fin du soutien du conseil maritime à ${state.companies[m.by].name}.` : `Fin de la mesure du conseil maritime « ${MEASURES[m.id].name} ».`, { kind: 'event' });
      C.m = null;
    }
    return;
  }
  const session = openSession(state);
  if (!session) return;
  const { seat, urgent } = session;
  if (bought(state)) { // la séance se tient, et rejette toute mesure : le tour de l'année (ou la séance de la chute) est passé
    held(state, C, urgent);
    news(state, urgent ? 'Le conseil maritime se réunit d\'urgence, mais des délégués achetés font rejeter toute mesure.' : 'Le conseil maritime se réunit, mais des délégués achetés font rejeter toute mesure.', { kind: 'event' });
    return;
  }
  if (seat.ai) { pickMeasure(state, seat.id, aiMeasure(state, seat), notes); return; }
  if (C.asked?.cid === seat.id && state.t - C.asked.t < COUNCIL.ask * D) return;
  C.asked = { cid: seat.id, t: state.t };
  notes.push({ kind: 'councilSeat', company: seat.id, text: urgent
    ? `Le cap moral est tombé sous ${ORDER.low[0]} : le conseil maritime se réunit d'urgence et vous donne sa voix. Choisissez une mesure, ou passez votre tour.`
    : 'Vous siégez au conseil maritime : choisissez sa mesure de l\'année, ou passez votre tour.' });
}
