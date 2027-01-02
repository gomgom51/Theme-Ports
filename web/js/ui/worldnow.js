// « En ce moment » dans la barre du haut (choix du propriétaire, 2026-12-05 : le fil qui défilait n'était pas lu).
// Un petit tambour (ui/drum.js, son choix du 2026-12-27) par chose en vigueur qui change vos affaires : canal fermé ou limité,
// grève, port fermé par un ouragan, crise du raffinage, glaces, et les événements du monde (pétrole, céréales, acier, fret…) tant
// que leur histoire dure. Tout ce qui va ensemble est sur le même : une icône et deux lignes, des flèches, les jours restants si la
// fin est connue, et vos navires touchés. Son onglet : rouge, ça vous coûte ; vert, ça vous rapporte ; gris, bon à savoir.
// Survol : l'histoire et le « Pour vous ». Clic : le journal Le Perroquet bourré (ui/newspaper.js), où vont toutes les autres nouvelles.
// Une nouvelle finie : son tambour tourne sur la suivante ; sans suivante, il se vide puis se referme. Rien ne paraît d'un coup.
// Losange sarcelle sur une nouvelle de moins de FRESH_H heures ; la touche 📰 luit quand une nouvelle paraît.
// Elles passent avant la plume (ui/hudpen.js), qui n'a que la place qu'elles laissent (newsWidth).
// Place comptée (navire sélectionné) : elles perdent leurs mots une à une et gardent icône, flèches, jours et navires ; d'abord celles
// qui ne vous coûtent ni ne vous rapportent rien, puis celles qui rapportent, celles qui coûtent en dernier.
import { h, date } from './dom.js';
import { animationsOn } from './motion.js';
import { CRISES, EVENTS, crisisTitle } from '../sim/events.js';
import { GOODS, OIL_GOODS } from '../data/goods.js';
import { PORTS } from '../data/ports.js';
import { shipsOf, portName } from '../sim/core.js';
import { CANAL_NAMES } from '../sim/context.js';
import { holdFor, oilCrisis } from '../sim/economy.js';
import { ICE_PLACES, ICE_PASSAGES } from '../sim/ice.js';
import { BIG_KINDS, rumourText } from '../sim/bigjob.js';
import { portStormOf, stormThe } from '../sim/hurricanes.js';
import { portStormText } from './hurricane.js';
import { tr, tips, getLang } from '../i18n.js';
import { drum, broken, faceWidth, drumEdition } from './drum.js';
import { frontPage } from './keyart.js';

// Une nouvelle digne du journal (ui/newspaper.js) : ni une opportunité (sa colonne), ni la date de glace d'un port (sa fiche).
export const frontWorthy = (n) => n.topic !== 'opp' && n.topic !== 'ice';

const FRESH_H = 72;     // heures de jeu : losange sarcelle « nouveau »
const STORY_DAYS = 60;  // jours : durée d'une pastille d'événement sans fin annoncée (récolte, Chine, fret…)
const D = 24;

// Ce que dit chaque événement du monde. part : [icône, mot, sens, intérêt], sens 0 : pas de flèche (les mots disent tout) ; intérêt 'cost' (▲ rouge),
// 'pay' (▲ vert), un identifiant de marchandise (vert ou rouge si vous en avez à bord, sinon à l'encre), ou null (à l'encre).
// Sens 0 : pas de flèche (les mots disent tout).
const STORY = {
  petrole_hausse: [['⛽', 'Carburant', 1, 'cost'], [GOODS.brut.icon, GOODS.brut.name, 1, 'brut']],
  petrole_baisse: [['⛽', 'Carburant', -1, 'cost'], [GOODS.brut.icon, GOODS.brut.name, -1, 'brut']],
  raffinerie: [['⛽', 'Carburant', 1, 'cost']],
  embargo_leve: [['⚖', 'Embargo levé : Iran, Venezuela', 0, null]],
  embargo_retour: [['⚖', 'Sous embargo : Iran, Venezuela', 0, null]],
  recolte_record: [[GOODS.cereales.icon, 'Céréales', -1, 'cereales'], [null, 'Fret vrac', 1, 'pay']],
  secheresse: [[GOODS.cereales.icon, 'Céréales', 1, 'cereales'], [GOODS.cafe_cacao.icon, 'Café', 1, 'cafe_cacao'], [GOODS.fruits.icon, 'Fruits, viandes', 1, 'fruits'], [null, 'Fret vrac', -1, 'pay']],
  chine_relance: [[GOODS.minerai.icon, GOODS.minerai.name, 1, 'minerai'], [GOODS.charbon.icon, GOODS.charbon.name, 1, 'charbon'], [null, 'Fret vrac', 1, 'pay']],
  chine_ralenti: [[GOODS.minerai.icon, GOODS.minerai.name, -1, 'minerai'], [GOODS.charbon.icon, GOODS.charbon.name, -1, 'charbon'], [null, 'Fret vrac', -1, 'pay']],
  acier: [[GOODS.acier.icon, 'Acier', 1, 'acier'], ['🔧', 'Réparations', 1, 'cost']],
  boom_conteneurs: [['📦', 'Fret conteneurs', 1, 'pay']],
  recession: [[null, 'Fret', -1, 'pay'], ['🚢', 'Navires', -1, null]],
  surcapacite: [[null, 'Fret', -1, 'pay'], ['🚢', 'Navires', -1, null]],
  reprise: [[null, 'Fret', 1, 'pay']],
};
// « Le grain se fait rare » (sim/events.js, cause) et les sécheresses d'avant le 2026-12-29 ne touchent que les céréales : leur texte le dit.
const partsOf = (n) => (n.ev === 'secheresse' && !n.text.includes('café') ? STORY.secheresse.filter((p) => p[3] === 'cereales' || p[3] === 'pay') : STORY[n.ev]);
const AFTER = new Set(EVENTS.filter((e) => e.after).map((e) => e.id));

const daysLeft = (state, until, words) => { const n = Math.max(1, Math.ceil((until - state.t) / D)); return words ? `${n} ${n > 1 ? 'jours' : 'jour'}` : `${n} j`; };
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
const tipOf = (...groups) => tips(groups.flat());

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
  // Prix instables (une crise du monde, sim/events.js CRISES) : un tambour par crise jusqu'à sa fin ; vos navires qui en portent.
  const crises = new Map();
  for (const [g, s] of Object.entries(state.market.shaken || {})) if (s.until > state.t) (crises.get(s.why) ?? crises.set(s.why, { ...s, goods: [] }).get(s.why)).goods.push(g);
  for (const [why, c] of crises) {
    const list = mine.filter((s) => c.goods.includes(s.cargo?.good)), n = storyOf(state, why);
    out.push({ key: `shaken:${why}`, t: n?.t ?? state.t, parts: [[CRISES[why]?.icon ?? GOODS[c.goods[0]].icon, crisisTitle(why), 0, null]], until: c.until, ships: list.length,
      tip: tipOf(n ? storyLines(n) : [`${crisisTitle(why)} : prix instables.`, `Jusqu'au ${date(c.until)}.`], shipsLines(list)) }); // son « Pour vous » dit déjà la date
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
    const parts = partsOf(n).map(([ic, word, dir, why]) => {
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

let root = null, row = null, tag = null, lastSig = '', lastTop = null, lastCheck = 0, glintTimer = 0, lastGame = null, wide = 0;
let slots = []; // les tambours, dans l'ordre de la barre : { el, drum, key, news }
// La place que prennent la touche 📰 et les nouvelles, entières : le papier de la plume n'a que le reste (ui/hudpen.js).
export const newsWidth = () => (tag ? tag.offsetWidth + 11 + wide : 0);

export function initWorldNow(app) {
  root = document.getElementById('hud-news');
  if (!root) return;
  tag = h('button.hud-key.hud-news-tag', { type: 'button', 'aria-label': 'Le Perroquet bourré', title: 'En ce moment · clic : Le Perroquet bourré' },
    [h('span.news-front', { 'aria-hidden': 'true' }, [h('b', 'Perroquet'), h('canvas')]), h('i.news-new', { id: 'news-new', hidden: true })]); // le losange : une nouvelle pas encore lue
  frontPage(tag.querySelector('canvas'));
  row = h('div.now-row', { 'data-no-tr': '', 'data-no-name': '' });
  root.prepend(tag, row);
  const news = () => { if (app.mode !== 'game') return; if (app.ui.panel?.type === 'news') app.close(); else app.open('news'); };
  tag.addEventListener('click', news);
  row.addEventListener('click', news);
}

// Rouge, vert ou crème : ce que la nouvelle vous fait. Un de vos navires touché, elle vous coûte.
const toneOf = (c) => (c.ships || c.parts?.some((p) => p[3] === 'bad') ? 'bad' : c.parts?.some((p) => p[3] === 'good') ? 'good' : 'plain');
// Ce qu'un tambour montre ; words : false quand la place manque.
function faceOf(state, c, words) {
  if (!c.parts) return { key: `calm|${getLang()}`, turn: 'calm', icon: '🌊', lines: broken(tr('Mer calme')) };
  const fresh = state.t - c.t < FRESH_H, days = c.until ? tr(daysLeft(state, c.until, words)) : '', ships = c.ships ? [{ t: `🚢 ${c.ships}`, c: 'bad' }] : [];
  const piece = ([, word, dir, tone], bare) => [words && word && !bare ? { t: tr(word) } : null, dir ? { dir, c: tone } : null].filter(Boolean);
  let lines;
  const half = Math.ceil(c.parts.length / 2);
  if (c.parts.length > 1) lines = [c.parts.slice(0, half), c.parts.slice(half)].map((l) => l.flatMap((p) => piece(p)));
  else if (words) {
    // Un seul mot : ce qui suit « · » ou « : » passe dessous, avec les jours et vos navires.
    const [head, ...rest] = tr(c.parts[0][1]).split(/\s*[·:]\s+/), under = [rest.join(', '), days].filter(Boolean).join(', '), arrow = piece(c.parts[0], true);
    lines = under || ships.length ? [[{ t: head }, ...arrow], [under ? { t: under, w: 600 } : null, ...ships].filter(Boolean)] : broken(head, arrow);
  } else lines = [[...piece(c.parts[0]), days ? { t: days } : null].filter(Boolean), ships];
  lines = lines.filter((l) => l.length);
  return { key: [c.key, words, fresh, days, c.ships, toneOf(c), getLang()].join('|'), turn: c.key, icon: c.parts.find((p) => p[0])?.[0], lines: lines.length ? lines : [[]], paper: toneOf(c), fresh };
}

// Chaque image (boucle principale de main.js) ; recalculé au plus deux fois par seconde.
export function stepWorldNow(app, now) {
  const state = root && app.mode === 'game' ? app.state : null;
  if (!state) return;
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
  if (now - lastCheck < 500 && state === lastGame) return;
  lastCheck = now;
  const cid = app.ui.activeCompany, list = worldNow(state, app.ctx, cid), room = Math.floor(root.clientWidth - tag.offsetWidth - 20);
  // Barre cachée (première partie) ou trop étroite : les tambours s'effacent, sinon ils passent sous la date.
  row.style.display = room < 40 ? 'none' : '';
  if (room < 40) { lastSig = ''; wide = 0; return; }
  const sig = `${cid}|${getLang()}|${room}|${drumEdition()}|${Math.floor(state.t / D)}|${list.map((c) => `${c.key}:${c.ships}:${c.parts.map((p) => p[3]).join('')}`).join('|')}`;
  if (sig === lastSig && state === lastGame) return;
  const quiet = state !== lastGame;
  lastSig = sig; lastGame = state;
  showNews(state, list.length ? list : [{ key: 'calm' }], room, quiet);
}

// Un tambour par nouvelle. Celui d'une nouvelle finie sert à la prochaine arrivée ; en trop, il se vide puis se referme.
const GAP = 7, WAIT = { plain: 0, good: 1, bad: 2 }; // px entre deux ; qui cède ses mots d'abord
function showNews(state, list, room, quiet) {
  const free = slots.filter((s) => !list.some((c) => c.key === s.key));
  for (const c of list) {
    let s = slots.find((x) => x.key === c.key && !free.includes(x)) || free.shift();
    if (!s) {
      s = { el: h('div') };
      row.append(s.el);
      s.drum = drum(s.el);
      slots.push(s);
    }
    s.key = c.key; s.news = c;
  }
  for (const s of free) {
    slots = slots.filter((x) => x !== s);
    s.el.title = '';
    s.drum.close(quiet, () => s.el.remove());
  }
  const off = new Set(), faces = slots.map((s) => faceOf(state, s.news, true)), sum = () => faces.reduce((a, f, i) => a + (off.has(i) ? 0 : faceWidth(f) + GAP), 0);
  const order = slots.map((s, i) => i).sort((a, b) => WAIT[faces[a].paper || 'plain'] - WAIT[faces[b].paper || 'plain'] || a - b);
  const cut = [];
  for (const i of order) { if (sum() <= room) break; cut.push([i, faces[i]]); faces[i] = faceOf(state, slots[i].news, false); }
  for (const [i, full] of cut.reverse()) if (sum() - faceWidth(faces[i]) + faceWidth(full) <= room) faces[i] = full; // il reste de la place : une plus courte la prend
  for (const i of order) { if (sum() <= room) break; off.add(i); } // même sans leurs mots, ils ne tiennent pas tous : le journal 📰 les a tous
  wide = sum();
  slots.forEach((s, i) => {
    s.el.style.display = off.has(i) ? 'none' : '';
    if (s.el.title !== s.news.tip) s.el.title = s.news.tip || '';
    s.drum.show(faces[i], quiet);
  });
}
