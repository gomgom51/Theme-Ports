// Ce qui doit toujours être vrai dans une partie, quel que soit le joueur (docs/testing/qa.md). Lu par les robots
// marathon, gremlin et saboteur. Fonctions pures : (partie, repères du jeu) → liste de { key, text } ; key ne change pas
// d'une partie à l'autre (sans nom ni nombre), pour ranger ensemble la même panne.

// Un nombre impossible (NaN, infini) n'importe où dans la partie : JSON l'écrit « null », la sauvegarde serait abîmée.
export function badNumbers(state, max = 5) {
  const out = [], seen = new Set();
  (function walk(o, path) {
    if (out.length >= max) return;
    if (typeof o === 'number') { if (!Number.isFinite(o)) out.push({ key: `nombre ${path.replace(/\[\d+\]|\.\d+(?=\.|$)/g, '[]')}`, text: `${path} = ${o}` }); return; }
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${path}[${i}]`)); else for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k);
  }(state, ''));
  return out;
}

// Un texte montré au joueur où une valeur manque : « undefined », « NaN », « [object Object] », un gabarit non rempli.
const HOLE = /undefined|\bNaN\b|\[object |\$\{|\{\d\}|\bInfinity\b|\bnull\b/;
export function badText(text, where) {
  if (typeof text !== 'string' || !HOLE.test(text)) return [];
  return [{ key: `texte ${where} : ${HOLE.exec(text)[0]}`, text: text.slice(0, 220) }];
}

// La partie se tient : navires, cargaisons, compagnies. G : { PORTS, SHIP_TYPES, GOODS } du jeu testé.
export function badState(state, G) {
  const out = [], add = (key, text) => out.push({ key, text });
  const ids = new Set();
  for (const s of state.ships) {
    const who = `${s.name} (${s.type}, ${state.companies[s.owner]?.human ? 'joueur' : 'ordinateur'})`;
    if (ids.has(s.id)) add('navire en double', who); ids.add(s.id);
    if (!state.companies[s.owner]) add('navire sans compagnie', `${who} owner ${s.owner}`);
    if (!G.SHIP_TYPES[s.type]) add('modèle inconnu', who);
    if (!['sea', 'port', 'laidup'].includes(s.status)) add('état de navire inconnu', `${who} ${s.status}`);
    if (s.status === 'sea' && !s.voyage) add('en mer sans voyage', who);
    if (s.status !== 'sea' && !G.PORTS[s.port]) add('à quai nulle part', `${who} port ${s.port}`);
    if (s.condition < 0 || s.condition > 100) add('état hors de 0 à 100', `${who} ${s.condition}`);
    if (s.fuel < -0.01) add('carburant négatif', `${who} ${s.fuel}`);
    if (s.cargo && !(s.cargo.qty > 0)) add('cargaison vide', `${who} ${s.cargo.qty} ${s.cargo.good}`);
    if (s.cargo && s.cargo.good && G.GOODS && !G.GOODS[s.cargo.good]) add('marchandise inconnue', `${who} ${s.cargo.good}`);
    if (s.voyage && state.t - s.voyage.departT > 24 * 200) add('voyage de plus de 200 jours', `${who} ${s.voyage.from} → ${s.voyage.to}, parti il y a ${Math.round((state.t - s.voyage.departT) / 24)} j, ${Math.round(s.voyage.progress)}/${Math.round(s.voyage.nm)} milles`);
    if (s.status === 'port' && s.busyUntil - state.t > 24 * 400) add('à quai pour plus de 400 jours', `${who} ${s.busyWhat} ${Math.round((s.busyUntil - state.t) / 24)} j`);
  }
  for (const c of state.companies) {
    for (const k of ['reputation', 'confidence', 'virtue']) if (c[k] != null && (c[k] < 0 || c[k] > 110.001)) add(`${k} hors de 0 à 100`, `${c.name} ${c[k]}`);
    if (c.debt < -1) add('dette négative', `${c.name} ${c.debt}`);
    if (c.bankrupt && state.ships.some((s) => s.owner === c.id && !s.dark)) add('faillite avec des navires', `${c.name} ${state.ships.filter((s) => s.owner === c.id).length}`);
  }
  for (const n of state.news || []) if (typeof n.text !== 'string') add('nouvelle sans texte', `${JSON.stringify(n)}`);
  const listed = new Map();
  for (const [k, max] of [['contracts', 3000], ['news', 1000], ['payments', 3000], ['queuedNotes', 200], ['offers', 1000], ['tenders', 200], ['followUps', 500]]) {
    const n = state[k]?.length || 0; listed.set(k, n);
    if (n > max) add(`liste ${k} qui grossit sans fin`, `${n} éléments`);
  }
  return out;
}

// Deux parties qui devraient être pareilles : le premier endroit où elles diffèrent. Un champ absent d'un côté et vide de
// l'autre (null, 0, {}, []) est le même : le chargement pose les valeurs de départ.
const empty = (v) => v == null || v === 0 || v === false || (typeof v === 'object' && !Object.keys(v).length);
export function firstDiff(a, b, path = '') {
  if (Object.is(a, b) || ((a === undefined || b === undefined) && empty(a) && empty(b))) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return `${path} : ${JSON.stringify(a)?.slice(0, 80)} ≠ ${JSON.stringify(b)?.slice(0, 80)}`;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = firstDiff(a[k], b[k], path ? `${path}.${k}` : k); if (d) return d; }
  return null;
}

// Range les pannes : même clé = même panne ; garde les premières parties où elle est vue.
export class Findings {
  constructor() { this.map = new Map(); }
  add({ key, text }, at) {
    const f = this.map.get(key) || { key, text, n: 0, at: [] };
    f.n++; if (f.at.length < 4 && !f.at.includes(at)) f.at.push(at);
    this.map.set(key, f);
  }
  merge(list) { for (const x of list) { const f = this.map.get(x.key); if (!f) this.map.set(x.key, { ...x, at: [...x.at] }); else { f.n += x.n; for (const a of x.at) if (f.at.length < 4) f.at.push(a); } } }
  list() { return [...this.map.values()].sort((a, b) => b.n - a.n); }
}
// Une erreur : sa clé est l'endroit du code (première ligne du jeu dans la pile), pas le message, qui peut porter un nom.
export function crashOf(e, what) {
  const line = (e.stack || '').split('\n').find((l) => /web\/js\/|\/js\//.test(l)) || '';
  const where = /(?:web\/)?(js\/[^)]*)/.exec(line.replace(/\?[^:]*/, ''))?.[1] || '?';
  return { key: `erreur ${what} ${where}`, text: (e.stack || String(e)).split('\n').slice(0, 7).join('\n') };
}
