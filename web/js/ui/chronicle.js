// « La une de la partie » (demande du propriétaire 2026-12-20, présentation A « La une ») : à la fin, l'édition spéciale du
// Perroquet bourré (ui/newspaper.js) raconte la partie d'une compagnie avec ce que la sauvegarde garde jusqu'au bout :
// sa chronique (sim/core.js chron : premier navire, naufrages, plus beau voyage, bureaux, offres repoussées), sa valeur
// nette de chaque semaine (company.history : le jour où elle passe en tête), ses rachats (company.absorbed des autres),
// ses hauts faits, records et méfaits. Une grande histoire avec le bureau, jusqu'à quatre autres dans l'ordre des dates,
// les distinctions, quelques chiffres, le classement et la courbe. Les images sont des scènes du jeu arrêtées sur une image
// qui dit la même chose que l'histoire ; le plus beau voyage et la course en tête sont posés en mer (seaStill).
// Ouverte par « 📰 La une de la partie » sur l'écran de fin (ui/screens.js endScreen), après le film : elle ne change rien.
// La page est dessinée pour 1920 × 1080 px de l'interface et mise à l'échelle de l'écran (fit).
import { h, money, num } from './dom.js';
import { SCENES } from './scenes.js';
import { W, H, RES, bands, sea, cloud, gulls, wake, DAY } from './pixel.js';
import { sceneShip, sceneShipOf } from './sceneship.js';
import { artKey } from './futureships.js';
import { wearOf } from './shipart.js';
import { officeShot, officeReady, officeLayers, officeLeft, drawOfficeShot } from './officescene.js';
import { honourSVG, deedIcon } from './trophyart.js';
import { logoBadge, shareCertificate } from './logos.js';
import { registerShipNames } from './shipnames.js';
import { mastTitle } from './newspaper.js';
import { viewport } from './scale.js';
import { shipsOf, assetWorth } from '../sim/core.js';
import { ranking } from '../sim/game.js';
import { DEEDS, RECORDS, EVIL, recordsHeld } from '../sim/honours.js';
import { VICTORY_INFO } from '../sim/victory.js';
import { OFFICE_TIERS, shownTier } from '../data/offices.js';
import { SHIP_TYPES } from '../data/ships.js';
import { PORTS } from '../data/ports.js';
import { GOODS } from '../data/goods.js';
import { formatDate, yearOf } from '../sim/util.js';
import * as eco from '../sim/economy.js';

const D = 24;
const STORIES = 4; // histoires sous la une, au plus
// Les histoires gardées quand il y en a plus de STORIES, de la plus forte à la plus faible ; puis rangées par date.
const WEIGHT = ['lead', 'buy', 'best', 'sunk', 'first', 'bid'];
// Le titre d'une compagnie qui ne finit pas première : sa place en toutes lettres (une phrase entière par place).
const PLACES = [(n) => `Deuxième place pour ${n}`, (n) => `Troisième place pour ${n}`, (n) => `Quatrième place pour ${n}`]; // quatre compagnies au plus
const placeHead = (rank, name) => (PLACES[rank - 2] || PLACES.at(-1))(name);

const day = (t) => formatDate(t, true);
const port = (p) => PORTS[p]?.name || p;
// Une somme arrondie pour un titre de journal : « 463 M$ », « 450 k$ ».
const round = (v) => money(Math.abs(v) >= 1e6 ? Math.round(v / 1e6) * 1e6 : Math.round(v / 1e4) * 1e4);

// ---------- Les images ----------
// Une scène du jeu arrêtée à l'instant t, sur un canevas à sa résolution.
function still(kind, t, o = {}) {
  const c = h('canvas.une-pic.fine', { width: W * RES, height: H * RES });
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.setTransform(RES, 0, 0, RES, 0, 0);
  SCENES[kind].draw(g, t, { color: '#c0392b', variant: null, force: null, ship: null, ...o });
  return c;
}
// En mer, par beau temps : un ou deux navires en route, chacun avec son sillage ; fit : la longueur la plus grande en pixels
// de scène (le navire est dessiné plus loin, plus petit, pour tenir à côté de l'autre).
function seaStill(ships) {
  const c = h('canvas.une-pic', { width: W, height: H }), g = c.getContext('2d');
  g.drawImage(bands('sky-une', ['#78b3d6', '#8fc1de', '#a8d0e6', '#c4e1ef'], 50), 0, 0);
  cloud(g, 26, 10, 26); cloud(g, 120, 18, 30); cloud(g, 172, 8, 20);
  sea(g, 2.2, DAY, 44);
  gulls(g, 1.3, 2, [182, 26]);
  for (const s of ships) {
    const o = { color: s.look?.color }, full = sceneShip(o, 'box', { ship: s.look }).len;
    const far = Math.min(1, (s.fit || Infinity) / full);
    const sh = sceneShip(o, 'box', { ship: s.look, far, laden: s.laden });
    wake(g, s.bow - sh.len, s.wy, 1, 1.7, Math.round(12 * far));
    sh.draw(g, s.bow, s.wy);
  }
  return c;
}
// Le bureau tel qu'il est, sans l'ascenseur ni les confettis (une fin sans fête).
function officeStill(shot) {
  const c = h('canvas.une-pic', { width: W * 3, height: H * 3 }), g = c.getContext('2d');
  g.setTransform(3, 0, 0, 3, 0, 0);
  g.fillStyle = '#1b1410'; g.fillRect(0, 0, W, H);
  const s = shot();
  drawOfficeShot(g, s, officeLeft(s));
  return c;
}
const loadImg = (svg) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(i); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });

// Un navire de la partie pour une scène : encore dans la flotte, ou parti (vendu, perdu : son modèle et son nom).
function lookOf(state, co, { name, type, gen = 0, look = 0, paint = null }) {
  const live = state.ships.find((s) => s.owner === co.id && s.name === name);
  if (live) return sceneShipOf(state, live);
  return { type, art: artKey(type, gen, [], look, paint), name, wear: wearOf(type, 80, 12), dmg: 0.15, laden: false, color: co.color, logo: co.logo, seed: `${type}${name}` };
}
// Le plus beau navire d'une compagnie (le plus cher), celui du bureau.
const bestShip = (state, cid) => shipsOf(state, cid).sort((a, b) => eco.shipValue(state, b) - eco.shipValue(state, a))[0] || null;
const officeOf = (state, co, tier) => {
  const best = bestShip(state, co.id);
  const model = best ? { typeId: artKey(best.type, best.gen, best.opts, best.look, best.paint), color: co.color, logo: co.logo, name: best.name } : null;
  return officeShot({ tier, shadow: !!co.blacklisted, color: co.color, logo: co.logo, model, held: { record: recordsHeld(state, co.id), evil: recordsHeld(state, co.id, 'evil') } });
};

// ---------- Ce que la partie raconte ----------
// Le premier navire : la chronique (depuis 0.059), sinon le plus ancien encore suivi (flotte et 30 derniers départs).
function firstShip(state, co) {
  const e = (co.chron || []).find((x) => x.k === 'ship');
  if (e) return e;
  const all = [...shipsOf(state, co.id).map((s) => ({ t: s.boughtT ?? s.st?.since ?? 0, name: s.name, type: s.type })),
    ...(co.pastShips || []).map((p) => ({ t: p.boughtT ?? p.since, name: p.name, type: p.type, gen: p.gen, look: p.look, paint: p.paint }))];
  return all.sort((a, b) => a.t - b.t)[0] || null;
}
// Le plus beau voyage : la chronique, sinon (partie d'avant 0.059) le meilleur montant retrouvé dans les 20 derniers
// voyages d'un navire de la flotte.
function bestTrip(state, co) {
  const e = (co.chron || []).find((x) => x.k === 'best');
  if (e) return e;
  const best = co.hon?.bestTrip || 0;
  if (best <= 0) return null;
  for (const s of shipsOf(state, co.id)) {
    for (const tr of s.st?.trips || []) {
      if (tr.rev != null && Math.round(tr.rev - (tr.cost || 0)) === best) return { t: tr.d1 ?? tr.d0, name: s.name, type: s.type, from: tr.from, to: tr.to, good: tr.good ?? null, profit: best };
    }
  }
  return null;
}
// La semaine depuis laquelle la compagnie reste première pour de bon (company.history de chaque compagnie), et celle
// qu'elle a doublée ce jour-là.
function takesLead(state, co) {
  const n = co.history.length;
  const top = (w) => state.companies.reduce((a, c) => ((c.history[w]?.nw ?? -Infinity) > (a.history[w]?.nw ?? -Infinity) ? c : a));
  let since = null;
  for (let w = n - 1; w >= 0 && top(w) === co; w--) since = w;
  if (!since) return null; // jamais en tête à la fin, ou en tête depuis le premier jour
  return { t: co.history[since].t, passed: top(since - 1) };
}

async function storiesOf(state, co) {
  const out = [];
  const first = firstShip(state, co);
  if (first) {
    const T = SHIP_TYPES[first.type];
    out.push({ id: 'first', t: first.t, head: `Tout commence avec le ${first.name}`, line: `${co.name} prend la mer avec son premier navire (${T?.name || first.type}).`,
      pic: () => still('buyship', 10, { ship: lookOf(state, co, first), color: co.color }), names: [first.name] });
  }
  // Les navires perdus en mer (la chronique ; pour une partie d'avant 0.059, aussi les 30 derniers départs) : le dernier.
  const sunk = (co.chron || []).filter((e) => e.k === 'sunk');
  const older = (co.pastShips || []).filter((p) => (p.why === 'naufrage' || p.why === 'iceberg') && !sunk.some((e) => e.name === p.name && Math.abs(e.t - p.end) < D))
    .map((p) => ({ t: p.end, name: p.name, type: p.type, gen: p.gen, look: p.look, paint: p.paint, n: p.n }));
  const lost = [...sunk, ...older].sort((a, b) => b.t - a.t)[0];
  if (lost) {
    const line = lost.to ? `En route pour ${port(lost.to)}, il coule après ${num(lost.n || 0)} voyages. L'équipage est sauf.` : `Il coule après ${num(lost.n || 0)} voyages. L'équipage est sauf.`;
    out.push({ id: 'sunk', t: lost.t, head: `Le ${lost.name} sombre`, line, pic: () => still('sunk', 5.2, { ship: lookOf(state, co, lost), color: co.color }), names: [lost.name] });
  }
  const lead = takesLead(state, co);
  if (lead) {
    // Son navire le plus vaillant (le plus de voyages) devant le plus beau de celle qu'elle double.
    const mine = shipsOf(state, co.id).sort((a, b) => (b.st?.n || 0) - (a.st?.n || 0))[0], theirs = bestShip(state, lead.passed.id);
    out.push({ id: 'lead', t: lead.t, head: `${co.name} passe en tête`, line: `Elle double ${lead.passed.name} au classement, et ne sera plus rejointe.`,
      pic: () => seaStill([
        { look: theirs ? sceneShipOf(state, theirs) : { type: 'feeder', art: 'feeder', name: '', color: lead.passed.color }, fit: 64, bow: 82, wy: 62, laden: true },
        { look: mine ? sceneShipOf(state, mine) : null, fit: 104, bow: 194, wy: 90, laden: true },
      ]) });
  }
  const best = bestTrip(state, co);
  if (best) {
    const good = GOODS[best.good]?.name;
    out.push({ id: 'best', t: best.t, head: `${round(best.profit)} en un seul voyage`,
      line: good ? `Le ${best.name} relie ${port(best.from)} à ${port(best.to)} (${good}) : le plus beau voyage de ${co.name}.` : `Le ${best.name} relie ${port(best.from)} à ${port(best.to)} : le plus beau voyage de ${co.name}.`,
      pic: () => seaStill([{ look: lookOf(state, co, best), laden: true, bow: 190, wy: 88 }]), names: [best.name] });
  }
  // Les rachats réussis (company.absorbed des compagnies rachetées) : le plus récent.
  const bought = state.companies.filter((c) => c.absorbed?.by === co.id).sort((a, b) => b.absorbed.t - a.absorbed.t)[0];
  if (bought) {
    const A = bought.absorbed;
    const line = A.dismantled ? `${co.name} reprend ${bought.name} pour ${round(A.price)} et la démantèle.`
      : A.broken ? `Les créanciers de ${bought.name} la cèdent à ${co.name} pour ${round(A.price)}.`
        : `Les actionnaires de ${bought.name} acceptent ${round(A.price)} : sa flotte passe sous les couleurs de ${co.name}.`;
    out.push({ id: 'buy', t: A.t, head: `${co.name} rachète ${bought.name}`, line,
      pic: () => still('vote', 8.6, { color: co.color, variant: { yes: true, buyer: { color: co.color, logo: co.logo }, target: { color: bought.color, logo: bought.logo } } }) });
  }
  // Une offre de rachat repoussée (la chronique) : la dernière.
  const bid = (co.chron || []).filter((e) => e.k === 'bid').at(-1);
  if (bid && !co.absorbed) {
    const by = state.companies[bid.by];
    out.push({ id: 'bid', t: bid.t, head: `${co.name} ne se vend pas`, line: `Ses actionnaires repoussent l'offre de rachat de ${by?.name || '?'}.`,
      pic: () => still('vote', 8.6, { color: co.color, variant: { yes: false, buyer: { color: by?.color, logo: by?.logo }, target: { color: co.color, logo: co.logo } } }) });
  }
  const kept = out.sort((a, b) => WEIGHT.indexOf(a.id) - WEIGHT.indexOf(b.id)).slice(0, STORIES);
  return kept.sort((a, b) => a.t - b.t);
}

// La grande histoire : la fin de la partie pour cette compagnie, et son bureau.
async function leadOf(state, co, r) {
  const rank = r.findIndex((x) => x.company === co) + 1, me = r[rank - 1];
  const other = r[rank === 1 ? 1 : 0];
  const over = state.over || {}, info = over.kind ? VICTORY_INFO[over.kind] : null;
  const start = co.history[0]?.nw ?? 0;
  const tier = shownTier(co, assetWorth(state, co.id));
  const won = rank === 1 && !co.bankrupt;
  let kicker = `Fin de la partie · ${day(over.t ?? state.t)}`, head, line;
  if (co.absorbed) {
    const by = state.companies[co.absorbed.by];
    head = `${co.name} rachetée par ${by?.name || '?'}`;
    line = `Le ${day(co.absorbed.t)}, ${by?.name || '?'} la rachète pour ${round(co.absorbed.price)}. Elle était partie avec ${round(start)}.`;
  } else if (co.bankrupt) {
    head = `${co.name} fait faillite`;
    line = `Plus aucun navire, et une dette au-delà de sa limite de crédit. Elle était partie avec ${round(start)}.`;
  } else if (info && over.winner === co.id) {
    kicker = `Victoire : ${info.name} · ${day(over.t ?? state.t)}`;
    head = `${co.name} l'emporte`;
    line = other ? `Elle finit avec ${round(me.worth)}, devant ${other.company.name} (${round(other.worth)}). Elle était partie avec ${round(start)}.` : `Elle finit avec ${round(me.worth)}. Elle était partie avec ${round(start)}.`;
  } else if (info) {
    const w = state.companies[over.winner];
    head = rank === 1 ? `${co.name} termine en tête` : placeHead(rank, co.name);
    line = `${w?.name || '?'} remporte la victoire « ${info.name} ». ${co.name} finit avec ${round(me.worth)}.`;
  } else if (won) {
    head = `${co.name} termine en tête`;
    line = !other ? `Elle finit avec ${round(me.worth)}. Elle était partie avec ${round(start)}.`
      : me.worth >= other.worth * 1.5 ? `Elle finit avec ${round(me.worth)}, loin devant ${other.company.name} (${round(other.worth)}). Elle était partie avec ${round(start)}.`
        : `Elle finit avec ${round(me.worth)}, devant ${other.company.name} (${round(other.worth)}). Elle était partie avec ${round(start)}.`;
  } else {
    head = placeHead(rank, co.name);
    line = `Elle finit avec ${round(me.worth)}, derrière ${other.company.name} (${round(other.worth)}). Elle était partie avec ${round(start)}.`;
  }
  // L'image : le bureau qui monte d'un niveau (une fin heureuse), le bureau tel qu'il est, ou l'offre qui tombe sur le bureau.
  let pic;
  if (co.absorbed) {
    const by = state.companies[co.absorbed.by] || {};
    const cert = await loadImg(shareCertificate(by.logo, by.color)), office = officeOf(state, co, tier);
    await officeReady(office);
    pic = () => still('hostile', 4.2, { color: co.color, variant: { office, cert, rival: by.color } });
  } else if ((won || over.winner === co.id) && tier > 0) {
    const rooms = [officeOf(state, co, tier - 1), officeOf(state, co, tier)];
    await officeReady(...rooms, officeLayers(rooms[1])); // le film s'y joue : ses couches aussi
    pic = () => still('office', 9, { color: co.color, variant: { rooms, from: tier - 1, to: tier, levels: OFFICE_TIERS.length } });
  } else {
    const shot = officeOf(state, co, tier);
    await officeReady(shot);
    pic = () => officeStill(shot);
  }
  const reached = (co.chron || []).filter((e) => e.k === 'level' && e.to === tier).at(-1);
  const caption = reached ? `${OFFICE_TIERS[tier].name} : niveau ${tier + 1} depuis le ${day(reached.t)}` : `${OFFICE_TIERS[tier].name} : niveau ${tier + 1}`;
  return { kicker, head, line, pic, caption, rank };
}

// Les distinctions tenues à la fin, chacune avec sa date : hauts faits (gagnés), records et méfaits (pris).
function honoursOf(state, co) {
  const deeds = Object.entries(co.hon?.deeds || {}).filter(([id]) => DEEDS[id]).map(([id, t]) => ({ kind: 'deed', id, t, name: DEEDS[id].name }));
  const recs = recordsHeld(state, co.id).map((id) => ({ kind: 'record', id, t: state.records[id].t, name: RECORDS[id].name }));
  const evil = recordsHeld(state, co.id, 'evil').map((id) => ({ kind: 'evil', id, t: state.evil[id].t, name: EVIL[id].name }));
  const by = (a, b) => a.t - b.t;
  return [['Hauts faits', deeds.sort(by)], ['Records', recs.sort(by)], ['Méfaits', evil.sort(by)]].filter(([, l]) => l.length);
}
function figuresOf(state, co) {
  const H = co.hon || {}, tons = H.tons || 0;
  return [
    tons >= 1e6 ? [num(Math.round(tons / 1e6)), 'millions de tonnes transportées'] : [num(Math.round(tons / 1e3)), 'milliers de tonnes transportées'],
    [num((co.portsServed || []).length), 'ports servis'],
    [num(H.best?.streak || 0), 'livraisons à l\'heure d\'affilée'],
    [num(H.repelled || 0), 'abordages repoussés'],
    [num(shipsOf(state, co.id).length), 'navires à la fin'],
  ];
}

// ---------- La page ----------
const badge = (c, size) => h('span.une-badge', { html: logoBadge(c.logo, c.color, size) });
function medal(x) {
  if (x.kind === 'deed') return h('span.une-medal.deed', { html: `<span class="deed-medal"><span class="deed-ribbon"></span><span class="deed-disc">${deedIcon(x.id, DEEDS[x.id].icon)}</span></span>` });
  return h('span.une-medal', { html: honourSVG(x.kind, x.id, { size: 56 }) });
}
// La valeur nette de chaque compagnie, chaque semaine ; la sienne par-dessus, plus épaisse.
function curve(state, co, w, hh) {
  const [pl, pt, pb, pr] = [62, 6, 24, 8], t1 = Math.max(D, state.t);
  const max = Math.max(1, ...state.companies.flatMap((c) => c.history.map((p) => p.nw)));
  const step = [1e6, 2e6, 5e6, 10e6, 20e6, 50e6, 100e6, 200e6, 500e6, 1e9, 2e9, 5e9].find((s) => max / s <= 5) || 1e10;
  const top = Math.ceil(max / step) * step;
  const X = (t) => pl + (t / t1) * (w - pl - pr), Y = (v) => pt + (1 - Math.max(0, v) / top) * (hh - pt - pb);
  let s = `<svg class="une-curve" viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}">`;
  for (let v = 0; v <= top; v += step) s += `<line x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}" class="g"/><text x="${pl - 8}" y="${Y(v) + 4}" class="ya">${v ? round(v) : '0'}</text>`;
  const y0 = yearOf(0), y1 = yearOf(t1), every = Math.ceil((y1 - y0 + 1) / 12);
  for (let y = y0; y <= y1; y += every) {
    const t = (y - y0) * 365 * D;
    if (t >= t1) break;
    s += `<line x1="${X(t)}" x2="${X(t)}" y1="${hh - pb}" y2="${hh - pb + 5}" class="tick"/><text x="${X(Math.min(t1, t + (365 * D * every) / 2))}" y="${hh - 6}" class="xa">${y}</text>`;
  }
  const path = (c) => c.history.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.nw).toFixed(1)}`).join('');
  for (const c of state.companies) if (c !== co) s += `<path d="${path(c)}" class="other" stroke="${c.color}"/>`;
  return `${s}<path d="${path(co)}" class="halo"/><path d="${path(co)}" class="me" stroke="${co.color}"/></svg>`;
}

async function sheetOf(state, co) {
  const r = ranking(state);
  const [lead, stories] = await Promise.all([leadOf(state, co, r), storiesOf(state, co)]);
  registerShipNames(stories.flatMap((s) => s.names || [])); // navires partis : leur nom au pochoir aussi (ui/shipnames.js)
  const honours = honoursOf(state, co);
  const start = co.history[0]?.t ?? 0;
  return h('div.une-sheet', [
    h('header.une-mast', [
      h('div.une-ears', [h('span.une-special', 'Édition spéciale'), h('span', 'Prix : 1 $')]),
      mastTitle(),
      h('div.une-dateline', [h('span', 'Le journal des armateurs'), h('span.une-day', day(state.over?.t ?? state.t)), h('span', `Depuis le ${day(start)}`)]),
    ]),
    h('section.une-lead', [
      h('figure', [lead.pic(), h('figcaption', lead.caption)]),
      h('div.une-lead-txt', [
        h('div.une-kicker', lead.kicker),
        h('h2', lead.head),
        h('p', lead.line),
        honours.length
          ? h('div.une-hons', honours.map(([title, list]) => h('div.une-hon-group', [h('h5', title), h('div.une-hon-row', list.map((x) => h('div.une-hon', { title: x.name }, [medal(x), h('b', x.name), h('i', day(x.t))])))])))
          : h('p.une-none', 'Aucune distinction cette fois.'),
        h('div.une-figs', figuresOf(state, co).map(([v, l]) => h('div', [h('b', v), h('span', l)]))),
      ]),
    ]),
    stories.length ? h('section.une-row', stories.map((s) => h('article.une-story', [s.pic(), h('div.une-date', day(s.t)), h('h3', s.head), h('p', s.line)]))) : null,
    h('footer.une-foot', [
      h('div.une-rank', [h('h4', 'Classement final'), ...r.map((x, i) => h('div.une-rk', { class: x.company === co ? 'me' : '' }, [
        h('b', `${i + 1}`), badge(x.company, 26), h('span', { 'data-no-tr': '' }, x.company.name),
        x.company.absorbed ? h('i', 'rachetée') : x.company.bankrupt ? h('i', 'faillite') : null, h('em', round(x.worth)),
      ]))]),
      h('div.une-chart', [h('h4', 'La valeur nette, semaine après semaine'), h('div', { html: curve(state, co, 825, 130) })]),
    ]),
  ]);
}

// Ouvre la page d'une compagnie (celle du joueur par défaut) ; Échap, « Fermer » ou un clic à côté la ferment.
export async function openChronicle(app, cid = app.ui.activeCompany) {
  const { state } = app;
  const co = state.companies[cid] || state.companies.find((c) => c.human) || state.companies[0];
  document.querySelector('.une-wrap')?.remove();
  const sheet = await sheetOf(state, co);
  const close = () => { wrap.remove(); removeEventListener('resize', fit); document.removeEventListener('keydown', onKey, true); };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  // Une .dialog-wrap : un clic à côté la ferme, comme toute fenêtre du jeu.
  const wrap = h('div.dialog-wrap.une-wrap', { onclick: (e) => { if (e.target === wrap || e.target === stage) close(); } });
  const stage = h('div.une-stage', [sheet, h('div.une-buttons', [h('button.btn.primary', { onclick: close }, 'Fermer')])]);
  wrap.append(stage);
  const fit = () => { const v = viewport(); stage.style.setProperty('--k', String(Math.min(v.w / 1920, v.h / 1080))); };
  fit();
  addEventListener('resize', fit);
  document.addEventListener('keydown', onKey, true);
  document.getElementById('dialogs').append(wrap);
}
