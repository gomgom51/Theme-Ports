// « En ce moment » dans la barre du haut (choix du propriétaire, 2026-12-05 : le fil qui défilait n'était pas lu).
// Une plaque noire à bascule (ui/flap.js, son choix du 2026-12-24) par chose en vigueur qui change vos affaires : canal fermé
// ou limité, grève, port fermé par un ouragan, crise du raffinage, glaces, et les événements du monde (pétrole, céréales,
// acier, fret…) tant que leur histoire dure. Tout ce qui va ensemble est sur la même plaque : une icône, un ou deux mots, des
// flèches (rouge : ça vous coûte ; sinon ivoire), les jours restants si la fin est connue, et vos navires touchés en rouge.
// Survol : l'histoire et le « Pour vous ». Clic : le journal Le Perroquet bourré (ui/newspaper.js), où vont toutes les autres nouvelles.
// Une nouvelle finie : sa plaque bascule sur la suivante ; sans suivante, elle se vide puis s'enroule. Rien ne paraît d'un coup.
// Losange sarcelle sur une plaque de moins de FRESH_H heures ; la touche 📰 luit quand une nouvelle paraît.
// Plume allumée (ui/hudpen.js) : les premières nouvelles à fin connue passent sur le papier (onPaper), les autres sur deux étages.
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
import { tr, getLang } from '../i18n.js';
import { flap, widthOf } from './flap.js';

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

export const daysLeft = (state, until) => `${Math.max(1, Math.ceil((until - state.t) / D))} j`;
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

// Les nouvelles du moment, pour la compagnie cid. until : l'heure de la fin, quand elle est connue.
export function worldNow(state, ctx, cid) {
  const out = [];
  const mine = shipsOf(state, cid);
  // Canaux
  const suez = state.canals?.suez;
  if (suez?.closed) {
    const list = canalShips(state, ctx, cid, 'suez');
    out.push({ key: 'suez', t: storyOf(state, 'suez_ferme')?.t ?? state.t, parts: [['⛔', 'Suez fermé', 0, null]], until: suez.until, ships: list.length,
      tip: tipOf(storyOf(state, 'suez_ferme') ? storyLines(storyOf(state, 'suez_ferme')) : `Le ${CANAL_NAMES.suez} est fermé.`, `Réouverture prévue le ${date(suez.until)}.`, shipsLines(list)) });
  }
  const pan = state.canals?.panama;
  if (pan?.draftLimit) {
    const list = canalShips(state, ctx, cid, 'panama');
    out.push({ key: 'panama', t: storyOf(state, 'panama_secheresse')?.t ?? state.t, parts: [['⛔', `Panama ≤ ${String(pan.draftLimit).replace('.', ',')} m`, 0, null]], until: pan.until, ships: list.length,
      tip: tipOf(storyOf(state, 'panama_secheresse') ? storyLines(storyOf(state, 'panama_secheresse')) : `Le ${CANAL_NAMES.panama} limite le tirant d'eau.`, `Jusqu'au ${date(pan.until)}.`, shipsLines(list)) });
  }
  // Grèves
  for (const [p, until] of Object.entries(state.strikes || {})) {
    if (!(until > state.t)) continue;
    const list = mine.filter((s) => s.port === p || s.voyage?.to === p);
    const n = storyOf(state, 'greve', (x) => x.text.includes(portName(p)));
    out.push({ key: `greve:${p}`, t: n?.t ?? state.t, parts: [['⛔', `Grève · ${portName(p)}`, 0, null]], until, ships: list.length,
      tip: tipOf(n ? storyLines(n) : `Les dockers de ${portName(p)} sont en grève.`, `Jusqu'au ${date(until)}.`, shipsLines(list)) });
  }
  // Ouragans sur les ports (sim/hurricanes.js) : annoncé ou fermé ; vos navires attendus, à quai ou en route.
  for (const p of Object.keys(state.portStorms || {})) {
    const r = portStormOf(state, p);
    if (!r || r.phase === 'engorgé') continue;
    const list = mine.filter((s) => (s.port === p && s.status !== 'sea') || s.voyage?.to === p || s.plan?.to === p);
    out.push({ key: `ouragan:${p}`, t: r.warn, parts: [['⚠', `Ouragan · ${portName(p)}`, 0, null]], until: r.until, ships: list.length,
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
    out.push({ key: 'raffinage', t: storyOf(state, 'crise_raffinage')?.t ?? state.t, parts: [[GOODS.brut.icon, 'Crise du raffinage', 0, null]], until: state.oilCrisis.until, ships: list.length,
      tip: tipOf(storyOf(state, 'crise_raffinage') ? storyLines(storyOf(state, 'crise_raffinage')) : 'Crise mondiale du raffinage.', `Jusqu'au ${date(state.oilCrisis.until)}.`, shipsLines(list)) });
  }
  // Brut volé écoulé par le chef de l'ombre (sim/bigjob.js) : le fret pétrolier en baisse jusqu'à la date dite
  if (state.oilGlut && state.oilGlut.until > state.t) {
    const list = mine.filter((s) => OIL_GOODS.some((g) => holdFor(s.type, g)));
    const n = storyOf(state, 'brut_vole');
    out.push({ key: 'brut_vole', t: n?.t ?? state.t, parts: [[GOODS.brut.icon, 'Fret pétrolier', -1, list.length ? 'bad' : 'ink']], until: state.oilGlut.until, ships: list.length,
      tip: tipOf(n ? storyLines(n) : 'Du brut volé inonde le marché.', `Jusqu'au ${date(state.oilGlut.until)}.`, shipsLines(list)) });
  }
  // Rumeurs de grosses affaires : la région et la date, jusqu'au jour dit (règle n° 1 pour tout le monde)
  for (const j of state.bigJobs || []) {
    if (j.status !== 'open' && j.status !== 'delivered') continue;
    const list = j.kind === 'greve' ? mine.filter((s) => s.port === j.port || s.voyage?.to === j.port) : [];
    const word = j.kind === 'greve' ? `Rumeur · ${portName(j.port)}` : j.kind === 'milice' ? 'Rumeur · Suez' : 'Rumeur · pétrole';
    out.push({ key: `big:${j.id}`, t: j.t, parts: [[BIG_KINDS[j.kind].icon, word, 0, null]], until: j.date, ships: list.length,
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

const PAPER_NEWS = 2; // nouvelles à fin connue sur le papier de la plume : au-delà, il ne resterait pas de place aux navires
const PAPER_MIN = 330; // px laissés au papier avant que les mots des plaques ne tombent
export const onPaper = (list) => list.filter((c) => c.until).sort((a, b) => a.until - b.until).slice(0, PAPER_NEWS);

let root = null, row = null, tag = null, lastSig = '', lastTop = null, lastCheck = 0, glintTimer = 0, lastList = [], lastGame = null, lastPen = null;
let slots = []; // les plaques, dans l'ordre de la barre : { el, face, key }

export function initWorldNow(app) {
  root = document.getElementById('hud-news');
  if (!root) return;
  tag = h('button.hud-key.hud-news-tag', { type: 'button', 'aria-label': 'Le Perroquet bourré', title: 'En ce moment · clic : Le Perroquet bourré' },
    ['📰', h('i.news-new', { id: 'news-new', hidden: true })]); // le losange : une nouvelle pas encore lue
  row = h('div.now-row', { 'data-no-tr': '', 'data-no-name': '' });
  root.prepend(tag, row);
  const news = () => { if (app.mode !== 'game') return; if (app.ui.panel?.type === 'news') app.close(); else app.open('news'); };
  tag.addEventListener('click', news);
  row.addEventListener('click', news);
}

// Ce qu'une plaque montre ; words : false quand la place manque.
function tileFace(state, c, words) {
  if (!c.parts) return { key: `calm|${getLang()}`, build: () => [h('span.flap-ic', '🌊'), h('span', tr('Mer calme'))] };
  const fresh = state.t - c.t < FRESH_H, days = c.until ? tr(daysLeft(state, c.until)) : '', part = c.parts.map(([ic, word, dir, tone]) => [ic, words && word ? tr(word) : '', dir, tone]);
  return {
    key: [fresh ? 1 : 0, ...part.flat(), days, c.ships].join('|'),
    build: () => [
      fresh ? h('i.now-new') : null,
      ...part.flatMap(([ic, word, dir, tone]) => [ic ? h('span.flap-ic', ic) : null, word ? h('span', word) : null, dir ? h('span.now-ar', { class: tone === 'bad' ? 'bad' : null }, dir > 0 ? '▲' : '▼') : null]),
      days ? h('span', days) : null,
      c.ships ? h('span.bad', [h('span.flap-ic', '🚢'), ` ${c.ships}`]) : null,
    ].filter(Boolean),
  };
}

// Chaque image (boucle principale de main.js) ; recalculé au plus deux fois par seconde. pen : le papier de la plume est là.
// Rend les nouvelles du moment (la plume en prend sa part).
export function stepWorldNow(app, now, pen) {
  if (!root) return [];
  const state = app.mode === 'game' ? app.state : null;
  if (!state) return [];
  // Une nouvelle du journal paraît : la touche luit (pas de bulle, pas de défilement).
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
  if (now - lastCheck < 500 && pen === lastPen && state === lastGame) return lastList;
  lastCheck = now;
  const cid = app.ui.activeCompany, list = lastList = worldNow(state, app.ctx, cid);
  const taken = pen ? onPaper(list) : [], left = list.filter((c) => !taken.includes(c));
  const all = root.clientWidth - tag.offsetWidth - 20, room = Math.floor(pen ? Math.max(all * 0.4, all - PAPER_MIN) : all);
  if (room < 40) return list; // barre cachée (première partie) ou trop étroite
  const sig = `${cid}|${getLang()}|${pen}|${room}|${Math.floor(state.t / D)}|${left.map((c) => `${c.key}:${c.ships}:${c.parts.map((p) => p[3]).join('')}`).join('|')}`;
  if (sig === lastSig && state === lastGame) return list;
  const quiet = state !== lastGame;
  const move = !quiet && pen !== lastPen ? slots.map((s) => [s.el, s.el.getBoundingClientRect()]) : [];
  lastSig = sig; lastGame = state; lastPen = pen;
  root.classList.toggle('pen', pen);
  showTiles(state, left.length || taken.length ? left : [{ key: 'calm' }], pen, room, quiet);
  glide(move);
  return list;
}

// Une plaque par nouvelle. Celle d'une nouvelle finie sert à la prochaine arrivée ; en trop, elle se vide puis s'enroule.
function showTiles(state, list, pen, room, quiet) {
  const cls = pen ? 'flap-tile low' : 'flap-tile', free = slots.filter((s) => !list.some((c) => c.key === s.key));
  for (const c of list) {
    let s = slots.find((x) => x.key === c.key && !free.includes(x)) || free.shift();
    if (!s) {
      s = { el: h('div', { class: cls, style: { width: '0px' } }, [h('span.flap')]) };
      s.face = s.el.firstElementChild;
      if (!quiet) flap(s.face, '');
      row.append(s.el);
      slots.push(s);
    }
    s.key = c.key; s.news = c;
  }
  for (const s of free) {
    slots = slots.filter((x) => x !== s);
    flap(s.face, '', { quiet });
    s.el.title = '';
    setTimeout(() => { s.el.style.width = '0px'; s.el.classList.add('gone'); setTimeout(() => s.el.remove(), 400); }, quiet ? 0 : 340);
  }
  // Deux étages : une colonne prend la largeur de sa plaque la plus large.
  const measure = (words) => {
    const F = slots.map((s) => tileFace(state, s.news, words)), W = F.map((f) => widthOf(cls, f.key, f.build));
    if (pen) for (let i = 0; i < W.length; i += 2) W[i] = Math.max(W[i], W[i + 1] || 0);
    if (pen) for (let i = 1; i < W.length; i += 2) W[i] = W[i - 1];
    return { F, W, sum: W.reduce((a, w, i) => a + (pen && i % 2 ? 0 : w + 9), 0) };
  };
  let m = measure(true);
  if (m.sum > room) m = measure(false);
  void row.offsetWidth; // une plaque neuve part de zéro
  slots.forEach((s, i) => {
    s.el.className = cls;
    s.el.style.width = `${m.W[i]}px`;
    if (s.el.title !== s.news.tip) s.el.title = s.news.tip || '';
    flap(s.face, m.F[i].key, { build: m.F[i].build, wait: i * 40, quiet });
  });
}
// La plume entre ou sort : les plaques changent d'étage et glissent à leur nouvelle place.
function glide(before) {
  if (!animationsOn()) return;
  for (const [el, a] of before) {
    const b = el.getBoundingClientRect(), k = b.height / (el.offsetHeight || 1) || 1;
    el.animate([{ transform: `translate(${(a.left - b.left) / k}px, ${(a.top - b.top) / k}px)` }, { transform: 'none' }], { duration: 380, easing: 'ease-in-out' });
  }
}
