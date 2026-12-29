// Rouvrir un record (QG stratégique, « Pour votre propre victoire », sim/owntools.js ; approuvé par le propriétaire le 2026-12-26,
// « yes it works » ; pas encore mesuré). L'outil de « Compagnie légendaire » : un record d'un concurrent remis en jeu.
//  Prix : OWN.share de la valeur de la compagnie, pour les juges du livre des records ; une fois par an. Et un de vos records en gage.
//  Quels records : les cinq de taille (honours.js SIZE_IDS). Une collection reste à la première qui la complète : ni visée, ni
//    laissée en gage. Il faut avoir déjà fait REOPEN.half de ce que le record demande de battre.
//  Le duel : REOPEN.days jours. Chacun refait la preuve du record (sim/proofs.js) : le détenteur au premier cran (la preuve d'une
//    enquête à une sorte payée), le demandeur au deuxième (une fois et demie). Les voyages, livraisons et appels d'offres comptent à
//    partir de ce jour-là, des deux côtés.
//     - Le demandeur le premier : le record est à lui.
//     - Le détenteur le premier (ou le même jour) : il le garde, et prend le record laissé en gage.
//     - Personne : rien ne bouge, l'argent est perdu.
//  D'ici là, aucun des deux records ne compte pour la légende (sim/victory.js legendClear : un compte à rebours attend, comme pour
//    une enquête) ; leurs avantages restent où ils sont. Ni enquête, ni autre duel sur ces deux-là.
//  Public et loyal : le concurrent est prévenu le jour même, avec ce que chacun doit faire (règle n° 1) ; pas un coup bas.
//  Le record change de mains hors du jeu, battu par un autre, ou sa compagnie disparaît : le duel tombe, l'argent est rendu.
// L'état vit dans state.war, comme les autres coups : { move: 'rouvrir', record, stake, until, done ('won', 'lost', 'none' ou 'void') } ;
// chaque compagnie compte sa preuve dans company.duels[record].
import { HOURS_PER_DAY, formatDate } from './util.js';
import { book, news } from './core.js';
import { RECORDS, SIZE_IDS, recordHolder, recordsHeld, recordWeight, legendCount, openProof, duelOf, moveRecord } from './honours.js';
import { PROOF, PROOF_MULT, newProof, proofDone, proofSlips, proofMonths } from './proofs.js';
import { VICTORY, VICTORY_INFO, legendClear } from './victory.js';
import { ownPrice, ownWhy, ownUsed } from './owntools.js';
import { leaderSay, leaderSigned } from './leadersay.js';
import { money, num } from './format.js';

const D = HOURS_PER_DAY;
export const REOPEN = {
  name: 'Rouvrir un record', // le coup au QG stratégique (sim/warroom.js MOVES.rouvrir)
  days: 180,    // six mois pour refaire la preuve
  half: 0.5,    // la part du record déjà faite pour pouvoir le rouvrir
  by: 2,        // le cran de la preuve du demandeur (PROOF_MULT : une fois et demie)…
  holder: 1,    // …et celui du détenteur
  aiMonths: 5,  // l'ordinateur n'essaie que s'il peut refaire sa preuve en cinq mois à son rythme…
  aiLead: 0.9,  // …et plus vite que le détenteur
};
// Ce qu'une preuve faite ajoute à la barre du record pris (honours.js moveRecord) : pour les records qui se comptent.
const EXTRA = { villes: PROOF.villes, glace: PROOF.glace, ponctuel: PROOF.ponctuel };

const mine = (state, c) => recordsHeld(state, c.id).filter((id) => SIZE_IDS.includes(id));
// Les records que cette compagnie peut laisser en gage : de taille, à elle, ni en gage au QG, ni sous enquête, ni déjà en jeu.
export const stakesOf = (state, c) => mine(state, c).filter((id) => c.pawned?.record?.[id] == null && !openProof(c, id) && !duelOf(state, id));
// Son duel en cours, ou null (un par an : jamais deux).
export const reopenOn = (state, cid) => (state.war || []).find((m) => m.move === 'rouvrir' && m.open && m.by === cid) || null;

// Pourquoi rien ne se rouvre chez cette cible aujourd'hui (null : un de ses records au moins peut l'être).
export function reopenWhy(state, byId, targetId) {
  const by = state.companies[byId], tg = state.companies[targetId], run = reopenOn(state, byId);
  if (run) return `« ${RECORDS[run.record].name} » est déjà rouvert.`;
  const why = ownWhy(state, by, 'rouvrir');
  if (why) return why;
  if (!stakesOf(state, by).length) return 'Il vous faut un record de taille à laisser en gage : les collections ne se rouvrent pas.';
  if (!mine(state, tg).length) return `${tg.name} ne détient aucun record de taille.`;
  if (!rowsOf(state, by, tg).some((r) => !r.why)) return `Vous n'avez fait la moitié d'aucun de ses records de taille.`;
  return null;
}
// Ses records de taille : ce qu'il a, ce que vous avez fait, et pourquoi pas celui-là.
function rowsOf(state, by, tg) {
  return mine(state, tg).map((id) => {
    const R = RECORDS[id], bar = recordHolder(state, id).value, yours = R.value(state, by), half = Math.ceil(bar * REOPEN.half);
    const why = duelOf(state, id) ? 'déjà rouvert' : openProof(tg, id) ? 'sous enquête en ce moment' : yours < half ? `il vous faut la moitié : ${R.fmt(half)}` : null;
    return { id, bar, yours, why };
  }).sort((a, b) => !!a.why - !!b.why || b.yours / b.bar - a.yours / a.bar);
}
export const reopenRows = (state, byId, targetId) => rowsOf(state, state.companies[byId], state.companies[targetId]);
// La preuve que l'un des deux doit refaire : { n, text } ; yours : dit à celle qui la fait.
export function reopenAsk(state, id, side, yours, k = null) {
  const n = k?.need ?? k?.per ?? Math.ceil(PROOF[id] * PROOF_MULT[REOPEN[side]]), min = money(k?.min ?? barTrip(state));
  const text = id === 'villes' ? `${n} appels d'offres remportés` : id === 'glace' ? `${n} vrais voyages depuis ou vers un port pris par les glaces l'hiver`
    : id === 'ponctuel' ? `${num(n)} livraisons à l'heure d'affilée` : id === 'coup' ? (n > 1 ? `${n} voyages à ${min} ou plus` : `un voyage à ${min} ou plus`)
      : yours ? `${n} vrais voyages pour chacun de vos navires` : `${n} vrais voyages pour chacun de ses navires`;
  return { n, text };
}
const barTrip = (state) => Math.round(PROOF.coupShare * (recordHolder(state, 'coup')?.value || 0)); // « Le coup de l'année » : la même barre pour les deux

function tell(state, company, kind, text, notes, extra = {}) {
  if (company?.human && !company.bankrupt) (notes || (state.queuedNotes ??= [])).push({ kind, company: company.id, text, ...extra });
}
export function startReopen(state, rng, byId, targetId, record, stake) {
  const why = reopenWhy(state, byId, targetId);
  if (why) return { ok: false, msg: why };
  const by = state.companies[byId], tg = state.companies[targetId], row = rowsOf(state, by, tg).find((r) => r.id === record), R = RECORDS[record];
  if (!row || row.why) return { ok: false, msg: row ? `« ${R.name} » : ${row.why}.` : 'Ce record n\'est plus à elle.' };
  if (!stakesOf(state, by).includes(stake)) return { ok: false, msg: 'Choisissez le record que vous laissez en gage.' };
  const price = ownPrice(state, by), until = state.t + REOPEN.days * D;
  book(state, by, -price, 'divers');
  ownUsed(state, by, 'rouvrir');
  for (const [c, side] of [[by, 'by'], [tg, 'holder']]) {
    const k = newProof(state, rng, c, record, REOPEN[side], byId);
    if (record === 'coup') k.min = barTrip(state);
    (c.duels ??= {})[record] = k;
  }
  const m = {
    id: state.nextId++, move: 'rouvrir', route: 'official', by: byId, partner: null, target: targetId, t: state.t, kinds: [], costs: [], level: 1, raw: 1, shield: null,
    price, paid: { [byId]: price }, known: [byId, targetId], open: true, until, leakAt: 0, leaked: false, hits: [], plan: [], end: null,
    record, stake, done: null,
  };
  (state.war ??= []).push(m);
  news(state, `${by.name} fait rouvrir le record « ${R.name} » de ${tg.name} : la première des deux qui refait la preuve d'ici le ${formatDate(until, true)} le garde.`, { company: byId, kind: 'event' });
  tell(state, tg, 'threat', `${by.name} fait rouvrir votre record « ${R.name} ». Refaites la preuve avant elle, d'ici le ${formatDate(until, true)} : ${reopenAsk(state, record, 'holder', true).text}. Il lui en faut plus : ${reopenAsk(state, record, 'by', false).text}. La première garde le record ; si c'est vous, son record « ${RECORDS[stake].name} » est à vous aussi. D'ici là, ce record ne compte pas pour « ${VICTORY_INFO.legend.name} ».`, null, { warId: m.id });
  leaderSigned(state, [byId], tg, REOPEN.name);
  return { ok: true, move: m };
}

function close(state, m, done) {
  m.done = done; m.open = false; m.end = state.t;
  for (const id of [m.by, m.target]) delete state.companies[id].duels?.[m.record];
}
// Le record `id` passe à `to` : les deux compagnies l'apprennent, et un dirigeant de l'ordinateur le dit de sa voix.
function hand(state, id, from, to, notes) {
  const R = RECORDS[id];
  moveRecord(state, id, to, EXTRA[id] || 0);
  tell(state, to, 'record', `Record « ${R.name} » : il est à vous. Avantage : ${R.perk}.`, notes, { record: id, from: from.id });
  tell(state, from, 'recordLost', `Le record « ${R.name} » passe à ${to.name}. Vous perdez son avantage : ${R.perk}.`, notes, { record: id, evil: false });
  leaderSay(state, to, from, 'record', { record: R.name }); leaderSay(state, from, to, 'lostRecord', { record: R.name });
}
// Chaque jour (sim/game.js, avant warDaily) : la première preuve faite, l'échéance, ou un duel qui n'a plus d'objet.
export function reopenDaily(state, notes) {
  for (const m of state.war || []) {
    if (m.move !== 'rouvrir' || m.done) continue; // done, pas open : un rachat ferme les coups en cours (sim/takeover.js), celui-ci se règle ici
    const by = state.companies[m.by], tg = state.companies[m.target], R = RECORDS[m.record], holder = recordHolder(state, m.record)?.holder;
    if (by.bankrupt || tg.bankrupt || holder !== tg.id) {
      const beaten = holder === by.id;
      close(state, m, beaten ? 'won' : 'void');
      if (beaten || by.bankrupt) continue; // battu pour de bon entre-temps : il est déjà à elle
      book(state, by, m.price, 'divers');
      tell(state, by, 'info', `« ${R.name} » n'est plus à ${tg.name} : le duel tombe, vos ${money(m.price)} vous sont rendus.`, notes);
      continue;
    }
    for (const c of [by, tg]) if (proofSlips(state, c, m.record, c.duels[m.record])) tell(state, c, 'warn', `« ${R.name} » : votre flotte est passée sous ${c.duels[m.record].size} navires, la preuve repart de zéro.`, notes);
    if (proofDone(state, tg, m.record, tg.duels[m.record])) {
      close(state, m, 'lost');
      const taken = recordHolder(state, m.stake)?.holder === by.id;
      news(state, taken ? `${tg.name} refait la preuve de « ${R.name} » la première : elle le garde, et prend « ${RECORDS[m.stake].name} » à ${by.name}.` : `${tg.name} refait la preuve de « ${R.name} » la première : elle le garde.`, { company: tg.id, kind: 'event' });
      tell(state, tg, 'info', `Preuve faite : « ${R.name} » reste à vous.`, notes);
      tell(state, by, 'warn', `${tg.name} a refait la preuve de « ${R.name} » avant vous : elle le garde.`, notes);
      if (taken) hand(state, m.stake, by, tg, notes);
    } else if (proofDone(state, by, m.record, by.duels[m.record])) {
      close(state, m, 'won');
      news(state, `${by.name} refait la preuve de « ${R.name} » la première et prend ce record à ${tg.name}.`, { company: by.id, kind: 'event' });
      hand(state, m.record, tg, by, notes);
    } else if (m.until <= state.t) {
      close(state, m, 'none');
      news(state, `Personne n'a refait la preuve de « ${R.name} » : ce record reste à ${tg.name}.`, { company: tg.id, kind: 'event' });
      tell(state, tg, 'info', `Personne n'a refait la preuve de « ${R.name} » en ${Math.round(REOPEN.days / 30)} mois : il reste à vous.`, notes);
      tell(state, by, 'warn', `Personne n'a refait la preuve de « ${R.name} » en ${Math.round(REOPEN.days / 30)} mois : rien ne bouge, vos ${money(m.price)} sont perdus.`, notes);
    }
  }
}

// ---------- L'ordinateur ----------
// Le duel à lancer aujourd'hui, ou null ({ target, record, stake }). Deux raisons : il manque une seule place à sa propre légende
// (legend : c'est son chemin), ou celle du concurrent tient à ce record, et son compte à rebours attendrait. Seulement s'il a de
// quoi refaire la preuve à temps, et la première.
export function aiReopen(state, cid, legend) {
  const c = state.companies[cid], stakes = stakesOf(state, c), count = legendCount(state, c);
  if (!stakes.length || (count >= VICTORY.legendRecords && legendClear(state, c) - 1 < VICTORY.legendRecords)) return null; // jamais au prix de son propre compte à rebours
  let best = null;
  for (const tg of state.companies) {
    if (tg === c || tg.bankrupt || reopenWhy(state, cid, tg.id)) continue;
    const near = legendCount(state, tg) >= VICTORY.legendRecords;
    for (const r of rowsOf(state, c, tg)) {
      if (r.why) continue;
      const w = recordWeight(r.id), stops = near && legendClear(state, tg) - w < VICTORY.legendRecords, wins = legend && count < VICTORY.legendRecords && count + w >= VICTORY.legendRecords;
      if (!stops && !wins) continue;
      const months = proofMonths(state, c, r.id, REOPEN.by), theirs = proofMonths(state, tg, r.id, REOPEN.holder);
      if (months > REOPEN.aiMonths || months > REOPEN.aiLead * theirs) continue;
      const score = (stops ? 1 : 0) + (wins ? 1 : 0) + (1 - months / theirs);
      if (!best || score > best.score) best = { target: tg, record: r.id, stake: stakes[0], score };
    }
  }
  return best;
}
