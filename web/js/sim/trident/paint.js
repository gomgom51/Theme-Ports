// Qui a le tableau ? (Viktor) : vingt-quatre navires, autant que possible par compagnie ; l'un d'eux porte un tableau, et personne ne le
// lui a dit. Un indice tous les quinze jours raccourcit la liste ; le dernier ne laisse que deux noms. Chaque compagnie a trois
// noms à donner, un au plus entre deux indices : ils restent scellés, puis s'ouvrent tous ensemble juste avant l'indice suivant.
// Le premier à avoir nommé le bon navire l'emporte ; si personne ne le trouve, c'est la compagnie du navire.
import { SHIP_TYPES } from '../../data/ships.js';
import { GOODS } from '../../data/goods.js';
import { TRIDENT } from '../../data/trident.js';
import { ageYears } from '../economy.js';
import { portName, shipById, shipsOf } from '../core.js';
import { shipDwt } from '../tech.js';
import { tonnes } from '../format.js';
import { alive, dayOf, draw, live, oneOf } from './kit.js';

const P = TRIDENT.paint, D = 24;
// Autant de navires par compagnie que possible : chacune à son tour en met un, tant qu'elle en a.
function listShips(state, year) {
  const mix = (list, k) => list.map((x) => ({ x, r: draw(state, year, k, x.id) })).sort((a, b) => a.r - b.r).map((o) => o.x);
  const piles = mix(alive(state), 'tour').map((c) => mix(shipsOf(state, c.id).filter((s) => !s.lent && !s.seized && !s.hijacked), 'liste')), out = [];
  for (let i = 0; out.length < P.ships && piles.some((p) => p[i]); i++) for (const p of piles) if (p[i] && out.length < P.ships) out.push(p[i]);
  return out;
}
const recent = (state, s) => (s.st?.trips || []).filter((t) => t.d0 >= state.t - P.back * D || t.d1 == null);

// Ce qu'un indice peut dire, par sorte : [{ k, is(navire), say: [si oui, si non] }]. Rien que la page d'un navire ne montre.
const STEPS = [2, 4, 6, 8, 10, 12, 15, 18, 20, 25, 30], TONS = [7000, 10000, 13000, 18000, 25000, 40000, 60000, 100000, 170000];
const SIGNS = {
  age: (state) => STEPS.map((n) => ({ k: `age${n}`, is: (s) => ageYears(state, s) > n, say: [`Le navire a plus de ${n} ans.`, `Le navire a moins de ${n} ans.`] })),
  size: () => TONS.map((n) => ({ k: `size${n}`, is: (s) => shipDwt(s) > n, say: [`Il porte plus de ${tonnes(n)}.`, `Il porte moins de ${tonnes(n)}.`] })),
  load: (state, ships) => [...new Set(ships.flatMap((s) => recent(state, s).map((t) => t.good)))].filter((g) => GOODS[g]).map((g) => ({ k: `load-${g}`, is: (s) => recent(state, s).some((t) => t.good === g), say: [`Il a porté ceci ces derniers mois : ${GOODS[g].name.toLowerCase()}.`, `Il n'a pas porté ceci ces derniers mois : ${GOODS[g].name.toLowerCase()}.`] })),
  place: (state, ships) => [...new Set(ships.flatMap((s) => recent(state, s).flatMap((t) => [t.from, t.to])))].map((p) => ({ k: `place-${p}`, is: (s) => recent(state, s).some((t) => t.from === p || t.to === p), say: [`Il est passé à ${portName(p)} ces derniers mois.`, `Il n'est pas passé à ${portName(p)} ces derniers mois.`] })),
  kind: (state, ships) => [...new Set(ships.map((s) => SHIP_TYPES[s.type].category))].map((c) => ({ k: `kind-${c}`, is: (s) => SHIP_TYPES[s.type].category === c, say: [`C'est un navire de cette famille : ${c.toLowerCase()}.`, `Ce n'est pas un navire de cette famille : ${c.toLowerCase()}.`] })),
};
const ORDER = [['age'], ['size', 'kind'], ['load'], ['place', 'load']]; // la sorte de chaque indice ; aucune ne coupe bien : toutes
const dates = (year) => P.clues.map((d) => dayOf(year, d));

export const PAINT = {
  id: 'paint',
  fits: (state, year) => listShips(state, year).length >= P.least,
  // list : { id, cid, name, type } ; left : les noms encore possibles ; sealed : { cid: { ship, t } } ; used : noms donnés ;
  // opened : les noms ouverts { cid, ship, t, ok } ; found : { cid, how: 'guess' | 'owner', ship }.
  open(state, year) {
    const list = listShips(state, year).map((s) => ({ id: s.id, cid: s.owner, name: s.name, type: s.type }));
    return { list, target: oneOf(list, draw(state, year, 'tableau')).id, left: list.map((x) => x.id), clues: [], sealed: {}, used: {}, opened: [], found: null };
  },
  daily(state, now) {
    const X = now.data, due = dates(now.year)[X.clues.length];
    if (X.found || due == null || state.t < due) return null;
    const names = openNames(state, now);
    if (X.found) return null; // trouvé : la une le dit (tell)
    const text = clue(state, now), left = X.left.length;
    return [...(names ? [{ k: 'names', text: names, news: names }] : []), { k: 'clue', text: `Le tableau, un indice : ${text} Encore ${left} navires possibles.`, news: `Qui a le tableau ? ${text}`, left }];
  },
  // Le 31 août : les derniers noms s'ouvrent ; personne n'a trouvé : la compagnie du navire l'emporte.
  last(state, now) {
    const X = now.data;
    if (X.found) return;
    openNames(state, now);
    if (X.found) return;
    const cid = shipById(state, X.target)?.owner ?? X.list.find((x) => x.id === X.target).cid;
    X.found = { cid, how: 'owner', ship: X.target, t: state.t };
  },
  rows: (state, now) => alive(state).map((c) => ({ cid: c.id, v: now.data.used[c.id] || 0, left: guessesLeft(now, c.id), sealed: !!now.data.sealed[c.id], how: now.data.found?.cid === c.id ? now.data.found.how : null, ok: now.data.found?.cid === c.id }))
    .sort((a, b) => (b.ok - a.ok) || b.v - a.v || a.cid - b.cid),
};
export const paintEntry = (now, id) => now.data.list.find((x) => x.id === id);
export const guessesLeft = (now, cid) => P.guesses - (now.data.used[cid] || 0);
export const nextClue = (now) => dates(now.year)[now.data.clues.length] ?? now.end;
// Les noms scellés s'ouvrent, tous ensemble. Rend ce qui s'en dit (null : aucun).
function openNames(state, now) {
  const X = now.data, all = Object.entries(X.sealed).map(([cid, g]) => ({ cid: +cid, ...g, ok: g.ship === X.target })).filter((g) => !state.companies[g.cid].bankrupt).sort((a, b) => a.t - b.t);
  X.sealed = {};
  if (!all.length) return null;
  X.opened.push(...all);
  const win = all.find((g) => g.ok);
  if (win) { X.found = { cid: win.cid, how: 'guess', ship: X.target, t: state.t }; now.won = { cid: win.cid, t: state.t }; return null; }
  const wrong = [...new Set(all.map((g) => g.ship))];
  X.left = X.left.filter((id) => !wrong.includes(id));
  const names = wrong.map((id) => paintEntry(now, id).name).join(', ');
  return wrong.length > 1 ? `Les noms scellés sont ouverts. Le tableau n'est sur aucun de ces navires : ${names}.` : `Les noms scellés sont ouverts. Le tableau n'est pas sur ce navire : ${names}.`;
}
// L'indice du jour : celui qui laisse au plus près de ce qu'il faut (P.left, en part de la liste), jamais moins de trois noms ; le
// dernier en laisse deux.
function clue(state, now) {
  const X = now.data, n = X.clues.length, last = n === P.clues.length - 1, target = paintEntry(now, X.target).id;
  const say = (text) => { X.clues.push({ t: state.t, text, left: X.left.length }); return text; };
  if (last) {
    const other = oneOf(X.left.filter((id) => id !== target), draw(state, now.year, 'dernier'));
    X.left = X.left.filter((id) => id === target || id === other);
    const [a, b] = X.left.map((id) => paintEntry(now, id).name);
    return say(b ? `C'est l'un de ces deux navires : ${a}, ${b}.` : `Il ne reste qu'un nom : ${a}.`);
  }
  const ships = X.left.map((id) => shipById(state, id)).filter(Boolean), S = shipById(state, target), want = Math.max(3, Math.round(X.list.length * P.left[n])), used = new Set(X.clues.map((c) => c.k));
  const best = (kinds) => (!S ? [] : kinds.flatMap((k) => SIGNS[k](state, ships))).filter((c) => !used.has(c.k)).map((c) => {
    const yes = !!c.is(S), left = ships.filter((s) => !!c.is(s) === yes).map((s) => s.id);
    return { ...c, yes, left, off: left.length < 3 || left.length === X.left.length ? Infinity : Math.abs(left.length - want) + draw(state, now.year, 'indice', c.k) };
  }).sort((a, b) => a.off - b.off)[0];
  let c = best(ORDER[n]);
  if (!c || c.off > 3) { const any = best(Object.keys(SIGNS)); if (any && any.off < (c?.off ?? Infinity) - 2) c = any; }
  if (c && c.off < Infinity) { X.left = c.left; const text = say(c.say[c.yes ? 0 : 1]); X.clues.at(-1).k = c.k; return text; }
  // Rien ne les sépare : Viktor en raye de lui-même.
  const drop = X.left.filter((id) => id !== target).map((id) => ({ id, r: draw(state, now.year, 'raye', n, id) })).sort((a, b) => a.r - b.r).slice(0, Math.max(0, Math.min(3, X.left.length - 3))).map((x) => x.id);
  if (!drop.length) return say('Rien de neuf cette fois : personne n\'a parlé.');
  X.left = X.left.filter((id) => !drop.includes(id));
  return say(`Ce n'est aucun de ceux-ci : ${drop.map((id) => paintEntry(now, id).name).join(', ')}.`);
}
// Cette compagnie peut-elle sceller ce nom ? (null : oui)
export function guessWhy(state, cid, shipId = null) {
  const now = live(state, 'paint'), X = now?.data;
  if (!X || X.found) return 'Le défi est fini.';
  if (X.sealed[cid]) return 'Votre nom est scellé jusqu\'au prochain indice.';
  if (guessesLeft(now, cid) <= 0) return `Vos ${P.guesses} noms de l'été sont donnés.`;
  return shipId != null && !X.left.includes(shipId) ? 'Ce navire n\'a pas le tableau.' : null;
}
export function sealGuess(state, cid, shipId) {
  const why = guessWhy(state, cid, shipId);
  if (why) return { ok: false, msg: why };
  const X = live(state, 'paint').data;
  X.sealed[cid] = { ship: shipId, t: state.t };
  X.used[cid] = (X.used[cid] || 0) + 1;
  return { ok: true };
}
