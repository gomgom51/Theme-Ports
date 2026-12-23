// « En ce moment » dans la barre du haut (choix du propriétaire, 2026-12-05 : le fil qui défilait n'était pas lu).
// Immobiles, une pastille par chose en vigueur qui change vos affaires : canal fermé ou limité, grève, port fermé par un
// ouragan, crise du raffinage,
// glaces, et les événements du monde (pétrole, céréales, acier, fret…) tant que leur histoire dure. Chaque pastille :
// une icône, un ou deux mots, des flèches (vert : ça vous rapporte, rouge : ça vous coûte, à l'encre quand ça dépend
// de vous), les jours restants si la fin est connue, et le nombre de vos navires touchés (le bord rouge le dit aussi).
// Survol : l'histoire et le « Pour vous ». Clic : le journal Le Perroquet bourré (ui/newspaper.js), où vont toutes les autres nouvelles.
// Losange sarcelle sur une pastille de moins de FRESH_H heures ; l'étiquette 📰 luit quand une nouvelle paraît.
// Place comptée : sans assez de place (navire sélectionné), les mots tombent et il reste icônes, flèches et jours.
import { h, date } from './dom.js';
import { animationsOn } from './motion.js';
import { EVENTS } from '../sim/events.js';
import { GOODS, OIL_GOODS } from '../data/goods.js';
import { PORTS } from '../data/ports.js';
import { shipsOf, portName } from '../sim/core.js';
import { CANAL_NAMES } from '../sim/context.js';
import { holdFor, oilCrisis } from '../sim/economy.js';
import { ICE_PLACES, ICE_PASSAGES } from '../sim/ice.js';
import { BIG_KINDS, rumourText } from '../sim/bigjob.js';
import { portStormOf, stormThe } from '../sim/hurricanes.js';
import { portStormText } from './hurricane.js';
import { tr } from '../i18n.js';

// Une nouvelle digne du journal (ui/newspaper.js) : ni une opportunité (sa colonne), ni la date de glace d'un port (sa fiche).
export const frontWorthy = (n) => n.topic !== 'opp' && n.topic !== 'ice';

const FRESH_H = 72;     // heures de jeu : losange sarcelle « nouveau »
const STORY_DAYS = 60;  // jours : durée d'une pastille d'événement sans fin annoncée (récolte, Chine, fret…)
const D = 24;

// Ce que dit chaque événement du monde, en pastille. part : [icône, mot, sens, intérêt] ; intérêt 'cost' (▲ rouge),
// 'pay' (▲ vert), un identifiant de marchandise (vert ou rouge si vous en avez à bord, sinon à l'encre), ou null (à l'encre).
const STORY = {
  petrole_hausse: [['⛽', 'Carburant', 1, 'cost'], [GOODS.brut.icon, null, 1, 'brut']],
  petrole_baisse: [['⛽', 'Carburant', -1, 'cost'], [GOODS.brut.icon, null, -1, 'brut']],
  raffinerie: [['⛽', 'Carburant', 1, 'cost']],
  embargo_leve: [['⚖', 'Embargo Iran, Venezuela', -1, null]],
  embargo_retour: [['⚖', 'Embargo Iran, Venezuela', 1, null]],
  recolte_record: [[GOODS.cereales.icon, 'Céréales', -1, 'cereales'], [null, 'Fret vrac', 1, 'pay']],
  secheresse: [[GOODS.cereales.icon, 'Céréales', 1, 'cereales'], [null, 'Fret vrac', -1, 'pay']],
  chine_relance: [[GOODS.minerai.icon, null, 1, 'minerai'], [GOODS.charbon.icon, null, 1, 'charbon'], [null, 'Fret vrac', 1, 'pay']],
  chine_ralenti: [[GOODS.minerai.icon, null, -1, 'minerai'], [GOODS.charbon.icon, null, -1, 'charbon'], [null, 'Fret vrac', -1, 'pay']],
  acier: [[GOODS.acier.icon, 'Acier', 1, 'acier'], ['🔧', null, 1, 'cost']],
  boom_conteneurs: [['📦', 'Fret conteneurs', 1, 'pay']],
  recession: [[null, 'Fret', -1, 'pay'], ['🚢', null, -1, null]],
  surcapacite: [[null, 'Fret', -1, 'pay'], ['🚢', null, -1, null]],
  reprise: [[null, 'Fret', 1, 'pay']],
};
const AFTER = new Set(EVENTS.filter((e) => e.after).map((e) => e.id));

const daysLeft = (state, until) => `${Math.max(1, Math.ceil((until - state.t) / D))} j`;
// La nouvelle la plus récente d'un événement (pour l'histoire et le « Pour vous » au survol).
const storyOf = (state, ev, test = null) => state.news.find((n) => n.ev === ev && (!test || test(n))) || null;
// « Titre — texte Pour vous : … » : la bulle dit le titre et le « Pour vous » (l'histoire entière est dans le journal).
// Une phrase par ligne (la traduction anglaise reprend chaque phrase à part).
function storyLines(n) {
  if (!n) return [];
  const [body, you] = n.text.split(' Pour vous : ');
  const head = body.includes(' — ') ? body.split(' — ')[0] : body;
  return you ? [`${head}.`, `Pour vous : ${you}`] : [body];
}
const shipsLines = (list) => (!list.length ? [] : list.length > 1 ? [`🚢 Vos navires concernés : ${list.map((s) => s.name).join(', ')}.`] : [`🚢 Votre navire concerné : ${list[0].name}.`]);
const tipOf = (...groups) => groups.flat().filter(Boolean).map((l) => tr(l)).join('\n'); // ligne par ligne : la traduction ne découpe pas une bulle sur plusieurs lignes

// Vos navires qui vont buter sur un canal fermé (ou trop peu profond pour eux) : en mer, le canal encore devant eux.
export function canalShips(state, ctx, cid, canal) {
  return shipsOf(state, cid).filter((s) => {
    const v = s.voyage;
    if (s.status !== 'sea' || !v) return false;
    if (v.waitCanal === canal) return true;
    const r = ctx.shipRoute(s);
    if (!r?.canals.includes(canal)) return false;
    const at = r.canalAt?.[canal];
    return at != null && v.progress < at && ctx.closedCanals(state, s).includes(canal);
  });
}

// Les pastilles du moment, pour la compagnie cid.
export function worldNow(state, ctx, cid) {
  const out = [];
  const mine = shipsOf(state, cid);
  // Canaux
  const suez = state.canals?.suez;
  if (suez?.closed) {
    const list = canalShips(state, ctx, cid, 'suez');
    out.push({ key: 'suez', t: storyOf(state, 'suez_ferme')?.t ?? state.t, parts: [['⛔', 'Suez fermé', 0, null]], days: daysLeft(state, suez.until), ships: list.length,
      tip: tipOf(storyOf(state, 'suez_ferme') ? storyLines(storyOf(state, 'suez_ferme')) : `Le ${CANAL_NAMES.suez} est fermé.`, `Réouverture prévue le ${date(suez.until)}.`, shipsLines(list)) });
  }
  const pan = state.canals?.panama;
  if (pan?.draftLimit) {
    const list = canalShips(state, ctx, cid, 'panama');
    out.push({ key: 'panama', t: storyOf(state, 'panama_secheresse')?.t ?? state.t, parts: [['⛔', `Panama ≤ ${String(pan.draftLimit).replace('.', ',')} m`, 0, null]], days: daysLeft(state, pan.until), ships: list.length,
      tip: tipOf(storyOf(state, 'panama_secheresse') ? storyLines(storyOf(state, 'panama_secheresse')) : `Le ${CANAL_NAMES.panama} limite le tirant d'eau.`, `Jusqu'au ${date(pan.until)}.`, shipsLines(list)) });
  }
  // Grèves
  for (const [p, until] of Object.entries(state.strikes || {})) {
    if (!(until > state.t)) continue;
    const list = mine.filter((s) => s.port === p || s.voyage?.to === p);
    const n = storyOf(state, 'greve', (x) => x.text.includes(portName(p)));
    out.push({ key: `greve:${p}`, t: n?.t ?? state.t, parts: [['⛔', `Grève · ${portName(p)}`, 0, null]], days: daysLeft(state, until), ships: list.length,
      tip: tipOf(n ? storyLines(n) : `Les dockers de ${portName(p)} sont en grève.`, `Jusqu'au ${date(until)}.`, shipsLines(list)) });
  }
  // Ouragans sur les ports (sim/hurricanes.js) : annoncé ou fermé ; vos navires attendus, à quai ou en route.
  for (const p of Object.keys(state.portStorms || {})) {
    const r = portStormOf(state, p);
    if (!r || r.phase === 'engorgé') continue;
    const list = mine.filter((s) => (s.port === p && s.status !== 'sea') || s.voyage?.to === p || s.plan?.to === p);
    out.push({ key: `ouragan:${p}`, t: r.warn, parts: [['⚠', `Ouragan · ${portName(p)}`, 0, null]], days: daysLeft(state, r.until), ships: list.length,
      tip: tipOf(portStormText(state, p), shipsLines(list)) });
  }
  // Ouragans en mer qui barrent la route de vos navires : à décider, contourné, attendu ou traversé.
  for (const s of state.storms || []) {
    const list = mine.filter((x) => x.status === 'sea' && x.voyage && (x.voyage.askHurr?.id === s.id || x.voyage.waitStorm?.id === s.id || x.voyage.hurr?.[s.id]));
    if (!list.length) continue;
    const what = (x) => {
      const v = x.voyage, c = v.hurr?.[s.id]?.c;
      if (v.askHurr?.id === s.id) return `${x.name} attend votre décision.`;
      if (v.waitStorm?.id === s.id) return `${x.name} attend que ${stormThe(s)} passe.`;
      return c === 'avoid' ? `${x.name} contourne ${stormThe(s)}.` : `${x.name} traverse ${stormThe(s)}.`;
    };
    out.push({ key: `tempete:${s.id}`, t: Math.min(...list.map((x) => x.voyage.askHurr?.t ?? state.t)), parts: [['⚠', `${s.name} · force ${Math.round(s.force)}`, 0, null]], ships: list.length,
      tip: tipOf(list.map(what)) });
  }
  // Crise mondiale du raffinage
  if (oilCrisis(state)) {
    const list = mine.filter((s) => OIL_GOODS.some((g) => holdFor(s.type, g)));
    out.push({ key: 'raffinage', t: storyOf(state, 'crise_raffinage')?.t ?? state.t, parts: [[GOODS.brut.icon, 'Crise du raffinage', 0, null]], days: daysLeft(state, state.oilCrisis.until), ships: list.length,
      tip: tipOf(storyOf(state, 'crise_raffinage') ? storyLines(storyOf(state, 'crise_raffinage')) : 'Crise mondiale du raffinage.', `Jusqu'au ${date(state.oilCrisis.until)}.`, shipsLines(list)) });
  }
  // Brut volé écoulé par le chef de l'ombre (sim/bigjob.js) : le fret pétrolier en baisse jusqu'à la date dite
  if (state.oilGlut && state.oilGlut.until > state.t) {
    const list = mine.filter((s) => OIL_GOODS.some((g) => holdFor(s.type, g)));
    const n = storyOf(state, 'brut_vole');
    out.push({ key: 'brut_vole', t: n?.t ?? state.t, parts: [[GOODS.brut.icon, 'Fret pétrolier', -1, list.length ? 'bad' : 'ink']], days: daysLeft(state, state.oilGlut.until), ships: list.length,
      tip: tipOf(n ? storyLines(n) : 'Du brut volé inonde le marché.', `Jusqu'au ${date(state.oilGlut.until)}.`, shipsLines(list)) });
  }
  // Rumeurs de grosses affaires : la région et la date, jusqu'au jour dit (règle n° 1 pour tout le monde)
  for (const j of state.bigJobs || []) {
    if (j.status !== 'open' && j.status !== 'delivered') continue;
    const list = j.kind === 'greve' ? mine.filter((s) => s.port === j.port || s.voyage?.to === j.port) : [];
    const word = j.kind === 'greve' ? `Rumeur · ${portName(j.port)}` : j.kind === 'milice' ? 'Rumeur · Suez' : 'Rumeur · pétrole';
    out.push({ key: `big:${j.id}`, t: j.t, parts: [[BIG_KINDS[j.kind].icon, word, 0, null]], days: daysLeft(state, j.date), ships: list.length,
      tip: tipOf(rumourText(state, j), j.watch ? `La douane de la région « ${j.region} » guette la cargaison.` : null, shipsLines(list)) });
  }
  // Glaces : ports saisonniers fermés, passage du Nord-Est
  const frozen = ICE_PLACES.filter((id) => state.ice?.[id] && !state.ice[id].open);
  if (frozen.length) {
    const ports = frozen.filter((id) => PORTS[id]), nsr = frozen.includes('nsr');
    const list = mine.filter((s) => ports.includes(s.port) || ports.includes(s.voyage?.to));
    const words = [ports.length ? (ports.length > 1 ? `${ports.length} ports` : portName(ports[0])) : null, nsr ? 'Nord-Est' : null].filter(Boolean).join(' · ');
    const season = state.news.find((n) => n.topic === 'season' || n.topic === 'ice');
    out.push({ key: 'glaces', t: season?.t ?? state.t, parts: [['❄', words, 0, null]], ships: list.length,
      tip: tipOf(`Pris par les glaces : ${[...ports.map(portName), nsr ? ICE_PASSAGES.nsr.name : null].filter(Boolean).join(', ')}.`, 'Les dates de chaque port sont sur sa fiche.', shipsLines(list)) });
  }
  // Événements du monde : tant que leur histoire dure (fin annoncée en attente, sinon STORY_DAYS jours)
  const carried = new Set(mine.filter((s) => s.cargo?.good).map((s) => s.cargo.good));
  const seen = new Set();
  for (const n of state.news) {
    if (!n.ev || !STORY[n.ev] || seen.has(n.ev)) continue;
    seen.add(n.ev);
    const pending = AFTER.has(n.ev) && (state.followUps || []).some((f) => f.ev === n.ev);
    const legacy = AFTER.has(n.ev) && !(state.followUps || []).some((f) => f.ev); // ancienne partie : fins sans identifiant
    const live = pending || ((!AFTER.has(n.ev) || legacy) && state.t - n.t < STORY_DAYS * D);
    if (!live) continue;
    const parts = STORY[n.ev].map(([ic, word, dir, why]) => {
      let tone = 'ink';
      if (why === 'cost') tone = dir > 0 ? 'bad' : 'good';
      else if (why === 'pay') tone = dir > 0 ? 'good' : 'bad';
      else if (why && carried.has(why)) tone = dir > 0 ? 'good' : 'bad';
      return [ic, word, dir, tone];
    });
    out.push({ key: `ev:${n.ev}`, t: n.t, parts, ships: 0, tip: tipOf(storyLines(n)) });
  }
  return out;
}

let root = null, row = null, tag = null, lastSig = '', lastTop = null, lastCheck = 0, glintTimer = 0;
const known = new Set(); // pastilles déjà montrées (une nouvelle entre avec un petit mouvement)

export function initWorldNow(app) {
  root = document.getElementById('hud-news');
  if (!root) return;
  tag = h('span.hud-news-tag', { 'aria-hidden': 'true' }, ['📰', h('i.news-new', { id: 'news-new', hidden: true })]); // le losange : une nouvelle pas encore lue
  row = h('button.now-row', { type: 'button' }); // un vrai bouton : le clavier (Tab, Entrée) ouvre aussi le journal
  root.replaceChildren(tag, row);
  root.title = 'En ce moment · clic : Le Perroquet bourré';
  root.addEventListener('click', () => { if (app.mode !== 'game') return; if (app.ui.panel?.type === 'news') app.close(); else app.open('news'); });
}

function chipEl(state, c, enter) {
  const parts = [];
  c.parts.forEach(([ic, word, dir, tone], i) => {
    if (i) parts.push(h('span.now-sep', '·'));
    if (ic) parts.push(h('span.now-ic', ic));
    if (word) parts.push(h('span.now-lb', word));
    if (dir) parts.push(h('span.now-ar', { class: tone }, dir > 0 ? '▲' : '▼'));
  });
  return h('span.now-chip', { class: [c.ships ? 'hurts' : '', enter ? 'in' : ''].join(' ').trim() || null, title: c.tip }, [
    state.t - c.t < FRESH_H ? h('i.now-new') : null,
    ...parts,
    c.days ? h('span.now-days', c.days) : null,
    c.ships ? h('span.now-ships', [h('span.now-ic', '🚢'), String(c.ships)]) : null,
  ]);
}

// Chaque image (boucle principale de main.js) ; recalculé au plus deux fois par seconde.
export function stepWorldNow(app, now) {
  if (!root) return;
  const state = app.mode === 'game' ? app.state : null;
  if (!state) return;
  root.hidden = false;
  // Une nouvelle du journal paraît : l'étiquette luit (pas de bulle, pas de défilement).
  const top = state.news.find(frontWorthy) || null;
  if (top !== lastTop) {
    if (lastTop && top && top.t >= lastTop.t && animationsOn()) {
      tag.classList.remove('glint');
      void tag.offsetWidth; // relance l'animation
      tag.classList.add('glint');
      clearTimeout(glintTimer);
      glintTimer = setTimeout(() => tag.classList.remove('glint'), 1400);
    }
    lastTop = top;
  }
  if (now - lastCheck < 500) return;
  lastCheck = now;
  const cid = app.ui.activeCompany;
  const list = worldNow(state, app.ctx, cid);
  const sig = `${cid}|${Math.floor(state.t / D)}|${list.map((c) => `${c.key}:${c.days ?? ''}:${c.ships}:${state.t - c.t < FRESH_H ? 1 : 0}:${c.parts.map((p) => p[3]).join('')}`).join('|')}`;
  if (sig === lastSig) { fit(); return; }
  const first = !lastSig;
  lastSig = sig;
  if (!list.length) {
    row.replaceChildren(h('span.now-calm', [h('span.now-ic', '🌊'), h('span', 'Mer calme')]));
  } else {
    row.replaceChildren(...list.map((c) => {
      const enter = !first && !known.has(c.key) && animationsOn();
      known.add(c.key);
      return chipEl(state, c, enter);
    }));
  }
  for (const k of [...known]) if (!list.some((c) => c.key === k)) known.delete(k);
  fit();
}

// Trop serré (un navire sélectionné prend la place) : les mots tombent, la bulle garde tout.
function fit() {
  root.classList.remove('tight');
  if (row.scrollWidth > row.clientWidth + 1) root.classList.add('tight');
}
