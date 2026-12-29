// Sauvegardes dans le stockage local du navigateur (ou de la WebView Android).
import { migrate, SAVE_VERSION } from '../sim/migrations.js';
import { PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { formatDate, HOURS_PER_DAY } from '../sim/util.js';
import { KEYS, read, readJSON, writeJSON, writePacked, remove } from './storage.js';

// hardcore : la partie aux issues définitives (une seule à la fois), qui n'a que cette sauvegarde.
// MANUAL : les dix emplacements du joueur (choix du propriétaire, 2026-12-07 ; trois avant), chacun avec le nom qu'il
// lui donne (meta.name). Les emplacements 1 à 3 gardent leurs clés : les parties déjà enregistrées restent.
export const MANUAL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
// rescue : la copie de la sauvegarde automatique d'avant un problème (saveRescue).
export const SLOTS = ['auto', 'hardcore', 'rescue', ...MANUAL];
export const NAME_MAX = 32;
const FIXED = { auto: 'Sauvegarde automatique', hardcore: 'Issues définitives', rescue: 'Avant le problème' };
// Nom montré : celui du joueur, sinon le nom de l'emplacement (sauvegardes d'avant les noms).
export const slotLabel = (slot, m) => m?.name || FIXED[slot] || `Emplacement ${slot}`;

function meta(state, name) {
  const humans = state.companies.filter((c) => c.human).map((c) => c.name);
  return { date: formatDate(state.t), companies: humans.join(', '), savedAt: Date.now(), version: state.version, seed: state.seed, seq: state.saveSeq, ...(name ? { name } : {}) };
}

// Rend false si le stockage est plein ou bloqué : la partie n'est alors pas enregistrée (main.js prévient le joueur ;
// l'ancienne sauvegarde de l'emplacement reste). Les emplacements du joueur sont serrés (writePacked) pour que les
// dix tiennent dans le stockage du navigateur ; l'automatique et les issues définitives, écrites souvent, non.
export function saveGame(state, slot, name = null) {
  const put = MANUAL.includes(slot) ? writePacked : writeJSON;
  return put(KEYS.save(slot), state) && writeJSON(KEYS.saveMeta(slot), meta(state, name));
}

export function deleteSave(slot) {
  remove(KEYS.save(slot));
  remove(KEYS.saveMeta(slot));
}

// Nom proposé : celui de la dernière sauvegarde de cette partie, sinon le nom de la compagnie du joueur.
// Emplacement proposé (Entrée) : celui de cette dernière sauvegarde, sinon le premier libre, sinon le plus ancien.
const ownSaves = (state, saves) => saves.filter((s) => MANUAL.includes(s.slot) && s.meta.seed === state.seed).sort((a, b) => b.meta.savedAt - a.meta.savedAt);
export function suggestName(state, saves) {
  const own = ownSaves(state, saves).find((s) => s.meta.name);
  return (own?.meta.name || state.companies.find((c) => c.human)?.name || '').slice(0, NAME_MAX);
}
export function suggestSlot(state, saves) {
  const own = ownSaves(state, saves)[0];
  if (own) return own.slot;
  const free = MANUAL.find((s) => !saves.some((x) => x.slot === s));
  if (free) return free;
  return saves.filter((s) => MANUAL.includes(s.slot)).sort((a, b) => a.meta.savedAt - b.meta.savedAt)[0].slot;
}

// Issues définitives (choix du propriétaire, 2026-12-05) : la partie n'a qu'une sauvegarde, réécrite dès qu'un
// événement survient (main.js), et jamais remplacée par une copie plus ancienne de la même partie (restée ouverte
// dans un autre onglet) : recharger ne fait pas revenir avant un coup dur. Rend 'stale' quand cet onglet a du retard.
export function saveHardcore(state) {
  const m = readJSON(KEYS.saveMeta('hardcore'));
  if (m && m.seed === state.seed && (m.seq || 0) > (state.saveSeq || 0)) return 'stale';
  state.saveSeq = (state.saveSeq || 0) + 1;
  return saveGame(state, 'hardcore');
}

// Filet de sécurité (ui/safetynet.js) : à la première erreur de la simulation, la sauvegarde automatique (au plus sept jours
// de jeu) est mise de côté avant d'être réécrite. Tant que des erreurs reviennent, la même ou une autre, la copie reste :
// une plus récente daterait d'après elles. Après `calm` jours de jeu sans erreur, l'ennui est passé : la suivante refait une
// copie. Rend la fiche de la copie d'avant l'ennui (sa date), ou null s'il n'y en a pas.
export function saveRescue(state, calm) {
  const kept = readJSON(KEYS.saveMeta('rescue')), D = HOURS_PER_DAY;
  if (kept?.seed === state.seed && kept.t <= state.t && state.t >= kept.badAt && state.t - kept.badAt < calm * D) {
    if (state.t - kept.badAt >= D) writeJSON(KEYS.saveMeta('rescue'), { ...kept, badAt: state.t });
    return kept;
  }
  const m = readJSON(KEYS.saveMeta('auto')), auto = m?.seed === state.seed ? readJSON(KEYS.save('auto')) : null;
  if (!auto || auto.t > state.t) return null; // la sauvegarde automatique est d'une autre partie, ou d'après aujourd'hui
  const copy = { ...m, t: auto.t, badAt: state.t };
  return writePacked(KEYS.save('rescue'), auto) && writeJSON(KEYS.saveMeta('rescue'), copy) ? copy : null;
}

// « Continuer » : la plus récente des deux sauvegardes automatiques (partie ordinaire ou aux issues définitives).
export function latestAuto() {
  const at = (slot) => readJSON(KEYS.saveMeta(slot))?.savedAt ?? -1;
  const slot = at('hardcore') > at('auto') ? 'hardcore' : 'auto';
  return hasSave(slot) ? slot : null;
}

export function listSaves() {
  const out = [];
  for (const slot of SLOTS) {
    const m = readJSON(KEYS.saveMeta(slot));
    if (m) out.push({ slot, meta: m });
  }
  return out;
}

// Toutes les parties enregistrées, lues telles quelles (sans migration) : pour le profil du joueur
// (juke-box). Une sauvegarde illisible est ignorée.
export function* savedStates() {
  for (const slot of SLOTS) {
    const s = readJSON(KEYS.save(slot)); // null si absente, illisible ou stockage indisponible (serrée ou non)
    if (s) yield s;
  }
}

export function hasSave(slot) {
  return !!read(KEYS.save(slot));
}

export function loadGame(slot) {
  try {
    const data = readJSON(KEYS.save(slot)); // telle quelle ou serrée
    const state = data ? migrate(data) : null;
    // Issues définitives : repart du numéro de la sauvegarde en place (saveHardcore compare les deux).
    if (state && slot === 'hardcore') state.saveSeq = Math.max(state.saveSeq || 0, readJSON(KEYS.saveMeta(slot))?.seq || 0);
    return state;
  } catch (e) {
    console.warn('Chargement impossible', e);
    return null;
  }
}

// Export / import d'un fichier (version PC).
export function exportFile(state) {
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `port-dattache-${formatDate(state.t).replace(/\s+/g, '-')}.json`;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// Un fichier choisi par le joueur : illisible, coupé ou pas une partie, il le dit avec des mots de joueur, et la partie en
// cours reste. Un navire d'un modèle ou d'un port inconnu, un marché sans prix : la partie planterait à l'écran.
const whole = (s) => s?.companies?.length && Array.isArray(s.ships) && s.market?.world
  && s.ships.every((x) => SHIP_TYPES[x.type] && s.companies[x.owner] && (x.status === 'sea' ? PORTS[x.voyage?.to] : PORTS[x.port]));
function readGame(text) {
  let state = null;
  try { state = JSON.parse(text); } catch { /* pas du JSON : dit plus bas */ }
  if (state && state.version > SAVE_VERSION) return migrate(state); // migrate dit pourquoi
  try { state = whole(state) ? migrate(state) : null; } catch { state = null; }
  if (!state) throw new Error('Ce fichier n\'est pas une partie de Port d\'attache, ou il est abîmé.');
  return state;
}
export function importFile() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      try { resolve(readGame(await input.files[0].text())); } catch (e) { reject(e); }
    };
    input.click();
  });
}

export const isAndroid = () => !!window.AndroidBridge;
