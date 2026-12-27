// Grands travaux (data/works.js, choix du propriétaire 2026-12-11) : le tirage des projets d'une partie, leur annonce,
// leur ouverture, et les données des ports mises au niveau de la partie en cours. PORTS (data/ports.js) est partagé par
// toutes les parties d'un même onglet (et des tests) : syncWorks le remet à sa base, puis y ajoute les projets ouverts de
// cette partie (comme setLifted pour les embargos levés), les activités qui ont grandi et celles qui ont fermé
// (state.sequels, sim/sequels.js), au début de chaque tick, à la création et au chargement.
import { FAR_IDS, MAP_IDS, PORT_IDS, PORTS } from '../data/ports.js';
import { GOODS, HOLDS } from '../data/goods.js';
import { PROJECTS, WORKS } from '../data/works.js';
import { SEQUEL } from '../data/sequels.js';
import { Rng, START_YEAR, HOURS_PER_DAY as D, formatDate } from './util.js';
import { news, portName } from './core.js';
import { clearPortCaches } from './economy.js';
import { numMax1 } from './format.js';

const byId = Object.fromEntries(PROJECTS.map((p) => [p.id, p]));
export const projectOf = (w) => byId[w.id];
// Les ports, tels que data/ports.js les décrit.
const BASE = Object.fromEntries(Object.entries(PORTS).map(([id, P]) => [id, { draft: P.draft, size: P.size, repair: P.repair, terminals: [...P.terminals], exp: { ...P.exp }, imp: { ...P.imp } }]));
const SIZE_MAX = Math.max(...Object.values(BASE).map((P) => P.size));
const yearT = (y) => (Date.UTC(y, 0, 1) - Date.UTC(START_YEAR, 0, 1)) / 3600e3;

// Les projets d'une partie, tirés à part (la suite aléatoire de la partie ne bouge pas) : ouverture entre `from` +
// WORKS.lead jours et la fin (WORKS.last, ou la fin d'une partie limitée moins WORKS.endGap jours), annonce WORKS.notice
// jours plus tôt (jamais avant `from`). Une fenêtre plus courte que WORKS.span ans en reçoit moins.
export function drawWorks(seed, from, years) {
  const rng = new Rng((seed ^ 0x6a7c3d) >>> 0);
  const end = Math.min(yearT(WORKS.last + 1), years ? years * 365 * D - WORKS.endGap * D : Infinity);
  const t0 = from + WORKS.lead * D;
  if (end <= t0) return [];
  const n = Math.min(PROJECTS.length, Math.round(WORKS.count * Math.min(1, (end - t0) / (WORKS.span * 365 * D))));
  const pool = PROJECTS.map((p) => p.id);
  for (let i = pool.length - 1; i > 0; i--) { const j = rng.int(0, i); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n).map((id) => {
    const open = Math.round(rng.range(t0, end) / D) * D;
    return { id, open, ann: Math.max(from, open - Math.round(rng.range(...WORKS.notice)) * D), told: false, done: false };
  }).sort((a, b) => a.open - b.open);
}

// Ce que le projet change, en morceaux de phrase (nouvelles, fiche du port, alertes).
export function worksEffects(proj) {
  const B = BASE[proj.port], out = [];
  if (proj.draft && proj.draft > B.draft) out.push(`tirant d'eau porté à ${numMax1(proj.draft)} m`);
  if (proj.size && proj.size > B.size) out.push('port agrandi (plus de contrats et des grues plus rapides)');
  for (const t of proj.terminals || []) out.push(`nouveau terminal (${HOLDS[t].toLowerCase()})`);
  for (const g of Object.keys(proj.exp || {})) out.push(`nouvel export (${GOODS[g].name.toLowerCase()})`);
  for (const g of Object.keys(proj.imp || {})) if (!B.imp[g]) out.push(`nouvel import (${GOODS[g].name.toLowerCase()})`);
  return out;
}

// Remet les ports à leur base, puis ajoute les projets ouverts de cette partie, ce qu'un été du Trident y a bâti (state.trident.built :
// { port, by, year, draft (mètres de plus), size (de plus), repair, terminals, imp }), ses activités qui ont grandi, et retire celles qui sont fermées (retirées, pas mises à zéro : plus rien ne les liste). Rien à faire si c'est déjà le cas.
let synced = null, syncedKey = '';
export function syncWorks(state) {
  const open = (state?.works || []).filter((w) => w.done && byId[w.id]);
  const grown = state?.sequels?.grown || [], shut = (state?.sequels?.closed || []).filter((x) => x.done);
  const built = state?.trident?.built || [], far = state?.trident?.far || null;
  const key = [open.map((w) => w.id), built.map((x) => [x.port, x.draft, x.size, x.repair, x.terminals]), grown.map((x) => `${x.port}:${x.side}:${x.good}`), shut.map((x) => x.id), far && [far.id, far.name]].join('|');
  if (synced === state && syncedKey === key) return;
  const changed = syncedKey !== key; // mêmes projets ouverts (une autre partie au même point) : mêmes ports, caches bons
  for (const [id, B] of Object.entries(BASE)) Object.assign(PORTS[id], { draft: B.draft, size: B.size, repair: B.repair, terminals: [...B.terminals], exp: { ...B.exp }, imp: { ...B.imp } });
  for (const w of open) {
    const p = byId[w.id], P = PORTS[p.port];
    if (p.draft) P.draft = Math.max(P.draft, p.draft);
    if (p.size) P.size = Math.max(P.size, p.size);
    for (const t of p.terminals || []) if (!P.terminals.includes(t)) P.terminals.push(t);
    Object.assign(P.exp, p.exp || {});
    Object.assign(P.imp, p.imp || {});
  }
  for (const x of built) {
    const P = PORTS[x.port];
    P.draft += x.draft || 0; P.size = Math.min(SIZE_MAX, P.size + (x.size || 0)); if (x.repair) P.repair = Math.max(P.repair, x.repair);
    for (const t of x.terminals || []) if (!P.terminals.includes(t)) P.terminals.push(t);
    for (const [g, w] of Object.entries(x.imp || {})) P.imp[g] ??= w;
  }
  for (const x of grown) { const W = PORTS[x.port]?.[x.side], w = W?.[x.good]; if (w) W[x.good] = Math.max(w, Math.min(SEQUEL.grow.cap, w * SEQUEL.grow.k)); }
  for (const x of shut) { delete PORTS[x.port].imp[x.good]; if (x.out) delete PORTS[x.port].exp[x.out]; }
  // Un mouillage hors des listes (sim/far.js) : son nom, et sa place sur la carte de cette partie.
  for (const id of FAR_IDS) Object.assign(PORTS[id], { name: far?.id === id ? far.name : 'Haute mer' });
  MAP_IDS.splice(0, Infinity, ...PORT_IDS, ...(far ? [far.id] : []));
  synced = state; syncedKey = key;
  if (changed) clearPortCaches();
}

// Le chantier en cours ou ouvert d'un port, tel qu'on peut le voir (annoncé), ou null.
export const worksAt = (state, port) => (state.works || []).find((w) => w.told && byId[w.id]?.port === port) || null;

// Chaque jour : les annonces (WORKS.notice avant), puis les ouvertures. Les nouvelles vont au journal ; la compagnie
// dont c'est le port d'attache reçoit un mot ; à l'ouverture, une note « works » pour la fenêtre du joueur (main.js).
export function worksDaily(state, notes) {
  let opened = false;
  for (const w of state.works || []) {
    const p = byId[w.id];
    if (!p) continue;
    const where = portName(p.port), eff = worksEffects(p).join(', ');
    if (!w.told && state.t >= w.ann) {
      w.told = true;
      news(state, `🚧 Grands travaux à ${where} : ${p.name}, ouverture prévue le ${formatDate(w.open, true)}. Ce qui change : ${eff}.`, { kind: 'event' });
      for (const c of state.companies) if (c.human && !c.bankrupt && c.homePort === p.port) notes.push({ kind: 'info', company: c.id, text: `🚧 Votre port d'attache s'agrandit : ${p.name}, ouverture prévue le ${formatDate(w.open, true)}. Ce qui change : ${eff}.` });
    }
    if (!w.done && state.t >= w.open) {
      w.done = true; w.told = true; opened = true;
      news(state, `🚧 ${where} inaugure ${p.name}. Ce qui change : ${eff}.`, { kind: 'event' });
      notes.push({ kind: 'works', id: w.id, port: p.port, works: { id: w.id, port: p.port, kind: p.kind, good: Object.keys(p.exp || p.imp || {})[0] || null, hold: (p.terminals || [])[0] || null }, text: `🚧 ${where} inaugure ${p.name}. Ce qui change : ${eff}.` });
    }
  }
  if (opened) syncWorks(state);
}
