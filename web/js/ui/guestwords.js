// Quand l'hôte de passage dit un mot, et lequel (ui/guestvisit.js le montre, à la place de la carte du conseiller). Deux ou trois jours par an
// tirés de la graine de la partie, jamais la première année ni pendant la première partie guidée, jamais deux fois la même phrase dans une
// partie : `state.passage` { said : phrases dites, t : la dernière, upTo : dernier jour regardé, due : attendue, notes : combien des
// autres parties }. Ce qu'une phrase nomme ou compte est vrai au moment où elle s'écrit. En plus, PAST fois par partie au plus, un
// souvenir des trois dernières parties de cet ordinateur (KEYS.passage), dès la première année.
import { GOODS } from '../data/goods.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { PORT_IDS, PORTS } from '../data/ports.js';
import { getLang, tr } from '../i18n.js';
import { checkContract } from '../sim/actions.js';
import { closeness } from '../sim/closeness.js';
import { assetWorth, isIdle, portName, shipsOf } from '../sim/core.js';
import { formatDate, HOURS_PER_DAY, rand01 } from '../sim/util.js';
import { VICTORY_KINDS } from '../sim/victory.js';
import { firstGame } from './firstgame.js';
import { visit, voiced } from './guestvisit.js';
import { filmOn } from './smallfilm.js';
import { KEYS, readJSON, writeJSON } from './storage.js';

const DAY = HOURS_PER_DAY, YEAR = 365, PAST = 2, GAP = 20, FRESH = 5; // GAP : jours entre deux passages ; FRESH : un fait récent, en jours
const GAMES = 4, NAMES = 40; // ce que l'ordinateur garde : cette partie et les trois d'avant, tant de noms de navires chacune

// ---------- Les nombres en lettres (de 2 à 99) ----------
const EN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const FR = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
const FR_TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
function inWords(n, english = getLang() === 'en') {
  if (n > 99) return String(n);
  if (n < 20) return (english ? EN : FR)[n];
  const d = Math.floor(n / 10), u = n % 10;
  if (english) return u ? `${EN_TENS[d]}-${EN[u]}` : EN_TENS[d];
  const rest = d === 7 || d === 9 ? u + 10 : u;
  if (!rest) return d === 8 ? 'quatre-vingts' : FR_TENS[d];
  return `${FR_TENS[d]}${d < 8 && rest % 10 === 1 && rest < 12 ? ' et ' : '-'}${FR[rest]}`;
}

// ---------- Les phrases de toutes les parties ----------
const port = (id) => tr(portName(id));
const pickOf = (list, state, key) => list[Math.floor(rand01(state.seed, 'passage', key, Math.floor(state.t / DAY)) * list.length)];
const nameOf = (c) => { const L = c.ai?.leader ? LEADER_ROSTER[c.ai.leader.id] : null; return tr(L ? L.name : c.name); };
let offers = []; // [{ t, list : contrats qu'un navire à quai pouvait prendre }], un relevé par jour
// Chacune : null, ou { vals : ce que la phrase nomme, at : le port ou le lieu dont elle parle }.
const NOW = {
  ports({ state, me }) {
    const seen = new Set(me.portsServed || []);
    for (const s of shipsOf(state, me.id)) { if (s.port) seen.add(s.port); for (const t of s.st?.trips || []) { seen.add(t.from); seen.add(t.to); } }
    const left = PORT_IDS.filter((p) => !seen.has(p));
    return left.length >= 5 ? { vals: [inWords(left.length)], at: PORTS[pickOf(left, state, 'ports')] } : null;
  },
  lane({ state, me }) {
    const K = state.trident.known, from = me.homePort;
    if (!K.all) return null;
    const under = new Set(state.ships.filter((s) => s.voyage).map((s) => `${s.voyage.from}>${s.voyage.to}`)), to = PORT_IDS.filter((p) => p !== from && !K.r[`${from}>${p}`] && !under.has(`${from}>${p}`));
    return to.length ? { vals: [port(from), port(pickOf(to, state, 'lane'))], at: PORTS[from] } : null;
  },
  rival({ state, me }) {
    const [top] = state.companies.filter((c) => c.id !== me.id && !c.bankrupt && !c.human).sort((a, b) => assetWorth(state, b.id) - assetWorth(state, a.id));
    return top ? { vals: [nameOf(top)] } : null;
  },
  back({ state, me }) {
    let best = null;
    for (const s of shipsOf(state, me.id)) {
      const st = s.st, by = {};
      if (!st || st.n > st.trips.length) continue; // le début de son histoire n'est plus là : le compte serait faux
      for (const t of st.trips) if (t.d1) by[t.to] = (by[t.to] || 0) + 1;
      for (const [p, n] of Object.entries(by)) if (n >= 5 && (!best || n > best.n)) best = { n, p, name: s.name };
    }
    return best ? { vals: [best.name, port(best.p), inWords(best.n)], at: PORTS[best.p] } : null;
  },
  left({ state, me }) {
    const then = offers.find((o) => state.t - o.t >= DAY && state.t - o.t < 2 * DAY);
    const gone = (then?.list || []).filter((x) => { const c = state.contracts.find((k) => k.id === x.id); return !c || (c.takenBy !== null && state.ships.find((s) => s.id === c.takenBy)?.owner !== me.id); });
    return gone.length ? { vals: [port(gone[0].to)], at: PORTS[gone[0].to] } : null;
  },
  storm({ state }) { const s = state.storms[0]; return s ? { at: { lon: s.lon, lat: s.lat } } : null; },
  ends({ state }) { const left = (state.settings.duration || 0) * YEAR - state.t / DAY; return state.settings.duration && left < 90 && left > 0 ? {} : null; },
};
const ANY = { drawer: {}, depth: {}, seas: {}, wind: {}, waves: {}, lighthouse: {}, questions: {}, get world() { return { vals: [inWords(PORT_IDS.length)] }; } };

// ---------- Les notes des autres parties ----------
const readNotes = () => { const L = readJSON(KEYS.passage, []); return Array.isArray(L) ? L.filter((x) => x && typeof x === 'object') : []; };
const mine = (state) => state.companies.find((c) => c.human) || null;
const road = (state, me) => (me.bankrupt ? 0 : Math.max(0, ...VICTORY_KINDS.map((k) => closeness(state, me, k)?.frac ?? 0)));
function keepNotes(state) {
  const me = mine(state); if (!me) return;
  const all = readNotes(), old = all.find((x) => x.seed === state.seed), chron = me.chron || [], of = (k) => chron.filter((e) => e.k === k);
  const asked = [...of('bid').map((e) => e.by), me.absorbed?.by].filter((id) => id != null).map((id) => nameFr(state.companies[id]));
  const x = {
    seed: state.seed, seen: Date.now(), t: Math.max(old?.t ?? 0, state.t), home: me.homePort,
    names: [...new Set([...(old?.names || []), ...shipsOf(state, me.id).map((s) => s.name)])].slice(-NAMES),
    sunk: of('sunk').filter((e) => e.to && PORTS[e.to]).slice(-6).map((e) => ({ name: e.name, to: e.to })),
    best: of('best').map((e) => ({ good: e.good, from: e.from, to: e.to }))[0] || null,
    levels: Object.fromEntries(of('level').map((e) => [e.to, e.t])), asked: [...new Set([...(old?.asked || []), ...asked])],
    road: Math.max(old?.road ?? 0, road(state, me)), told: state.passage.said.filter((k) => THEN[k]),
    met: !!old?.met || state.passage.said.length > 0, // le joueur l'a déjà vu dans cette partie
    over: state.over ? { t: state.over.t, lost: !!(me.bankrupt || me.absorbed) } : old?.over ?? null,
  };
  writeJSON(KEYS.passage, [...all.filter((o) => o.seed !== state.seed), x].slice(-GAMES));
}
const nameFr = (c) => (c?.ai?.leader ? LEADER_ROSTER[c.ai.leader.id].name : c?.name);
const recent = (state, t) => state.t - t >= 0 && state.t - t < FRESH * DAY;
// past : les autres parties, la dernière d'abord ; own : ce que l'ordinateur savait déjà de celle-ci au chargement.
const THEN = {
  away: ({ state, days, from }) => (days >= 7 && state.t - from < 30 * DAY ? { vals: [inWords(days)] } : null),
  twice({ state, own, from }) {
    if (!own || state.t > own.t - DAY || state.t < from + DAY) return null;
    const [d, m] = formatDate(state.t).split(' ');
    return { vals: [tr(`${d} ${m}`)] }; // « 1er mars » : le jour et le mois ensemble, « 1 March » en anglais
  },
  company({ state, past }) { const o = past[0]?.over; return o?.lost && [1, 2].includes(Math.floor(state.t / DAY) - Math.floor(o.t / DAY)) ? {} : null; },
  story({ state, past }) {
    const o = past[0]?.over;
    return o && !o.lost && [0, 1].includes(Math.floor(state.t / DAY) - Math.floor(o.t / DAY)) && (!state.settings.duration || state.settings.duration * YEAR > state.t / DAY + 1) ? {} : null;
  },
  berth({ state, me, past }) {
    for (const s of shipsOf(state, me.id)) { const v = s.voyage; if (!v || !recent(state, v.departT)) continue; const lost = past.flatMap((g) => g.sunk || []).find((x) => x.to === v.to); if (lost) return { vals: [port(lost.to), lost.name], at: PORTS[lost.to] }; }
    return null;
  },
  trip({ state, me, past }) {
    for (const s of shipsOf(state, me.id)) { const v = s.voyage, b = v && s.cargo && recent(state, v.departT) && past.map((g) => g.best).find((x) => x && x.good === s.cargo.good && x.from === v.from && x.to === v.to); if (b && GOODS[b.good]) return { vals: [tr(GOODS[b.good].name), port(b.from), port(b.to)], at: PORTS[b.from] }; }
    return null;
  },
  bid({ state, me, past }) {
    const by = [...(state.bids || []).filter((b) => b.target === me.id).map((b) => b.by), ...(me.chron || []).filter((e) => e.k === 'bid' && recent(state, e.t)).map((e) => e.by)];
    const c = by.map((id) => state.companies[id]).find((x) => x && past.some((g) => (g.asked || []).includes(nameFr(x))));
    return c ? { vals: [nameOf(c)] } : null;
  },
  door({ state, me, past }) {
    for (const e of (me.chron || []).filter((x) => x.k === 'level' && recent(state, x.t))) { const t = past[0]?.levels?.[e.to], n = t ? Math.round((t - e.t) / DAY / 30) : 0; if (n >= 2) return { vals: [inWords(n)] }; }
    return null;
  },
  road({ state, me, past }) { const best = Math.max(0, ...past.map((g) => g.road || 0)); return best >= 0.4 && road(state, me) > best ? {} : null; },
  hull({ state, me, past, names }) { const s = shipsOf(state, me.id).find((x) => !names.has(x.name) && past.some((g) => (g.names || []).includes(x.name))); return s ? { vals: [s.name] } : null; },
  home: ({ state, me, past }) => (past[0]?.home === me.homePort && state.t > 10 * DAY && state.t < 60 * DAY ? { vals: [port(me.homePort)], at: PORTS[me.homePort] } : null),
};

// ---------- Une fois par seconde (main.js loop) ----------
const calm = (app) => app.mode === 'game' && !app.boss && !document.hidden && !filmOn() && !app.map.aim && !firstGame(app) && !app.sceneQueue.length
  && !document.querySelector('.dialog-wrap, .scene-wrap, .trif, .passing-all, .sal, .adv-box:not([hidden]), .calm-card:not([hidden])'); // sa carte prend la place de celles-ci : l'une après l'autre
let game = null, ran = 0; // game : { state, own, past, met, days, from, names } de la partie ouverte ; met : déjà vu sur cet ordinateur
function openGame(state) {
  const all = readNotes(), own = all.find((x) => x.seed === state.seed) || null;
  offers = [];
  game = { state, own, past: all.filter((x) => x !== own).reverse().slice(0, GAMES - 1), met: all.some((x) => x.met || x.told?.length), days: own?.seen ? Math.floor((Date.now() - own.seen) / 864e5) : 0, from: state.t,
    names: new Set(own?.names || []), kept: Math.floor(state.t / DAY), ended: false, checked: -1 }; // names : ceux d'avant l'ouverture, qui ne sont pas « nouveaux »
  if (!state.over) keepNotes(state);
}
export function passingTick(app) {
  const now = performance.now(), { state } = app;
  if (now - ran < 1000 || !state || app.mode === 'title') return;
  ran = now;
  if (game?.state !== state) openGame(state);
  const P = state.passage, today = Math.floor(state.t / DAY), year = Math.floor(today / YEAR);
  if (state.over) { if (!game.ended) { game.ended = true; keepNotes(state); } return; }
  if (today - game.kept >= 7) { game.kept = today; keepNotes(state); }
  const me = app.company();
  if (!me || me.bankrupt) return;
  if (offers[0]?.t !== today * DAY) {
    const list = [];
    for (const s of shipsOf(state, me.id)) if (isIdle(s)) for (const c of state.contracts) if (c.from === s.port && c.takenBy === null && !list.some((x) => x.id === c.id) && !checkContract(state, app.ctx, s, c)) list.push({ id: c.id, to: c.to });
    offers = [{ t: today * DAY, list }, ...offers].slice(0, 3);
  }
  // Un des jours tirés pour cette année est-il passé depuis la dernière fois ?
  if (today > P.upTo) {
    if (year >= 1) for (let i = 0; i < 3; i++) { const d = year * YEAR + 12 + Math.floor(rand01(state.seed, 'passage', year, i) * 340); if ((i < 2 || rand01(state.seed, 'passage', year) < 0.5) && d > P.upTo && d <= today) P.due = true; }
    P.upTo = today;
  }
  if (!calm(app) || (P.t != null && state.t - P.t < GAP * DAY)) return;
  // Coupé par un grand film avant la fin de sa phrase : elle n'est pas dite, il reviendra.
  const see = (key, x, note = false) => {
    const was = P.t;
    if (note) P.notes++;
    P.said.push(key); P.t = state.t;
    visit(app, key, x.vals || [], x.at || null, () => { P.said = P.said.filter((k) => k !== key); P.t = was; if (note) { P.notes--; game.checked = -1; } else P.due = true; });
  };
  const facts = { app, state, me, ...game };
  if (P.notes < PAST && me === mine(state) && (game.past.length || game.own) && game.checked !== today) {
    game.checked = today;
    const told = game.past[0]?.told || [];
    for (const key of Object.keys(THEN)) {
      const x = P.said.includes(key) || told.includes(key) ? null : THEN[key](facts);
      if (!x) continue;
      if (!game.met && !P.said.length && !voiced(key)) { see('goodbye', {}); return; } // la toute première fois, il se fait entendre
      see(key, x, true); return;
    }
  }
  if (!P.due) return;
  if (!P.said.includes('goodbye')) { P.due = false; see('goodbye', {}); return; } // la première fois
  if (!P.said.includes('time') && rand01(state.seed, 'passage', 'pause', P.said.length) < 0.3) { if (app.speed === 0) { P.due = false; see('time', {}); } return; } // celui-ci attend que le temps s'arrête
  P.due = false;
  const live = Object.keys(NOW).filter((k) => !P.said.includes(k)).map((k) => [k, NOW[k](facts)]).filter(([, x]) => x), any = Object.entries(ANY).filter(([k]) => !P.said.includes(k));
  const pool = live.length && (!any.length || rand01(state.seed, 'passage', 'sort', P.said.length) < 0.6) ? live : any;
  if (pool.length) see(...pool[Math.floor(rand01(state.seed, 'passage', 'mot', P.said.length) * pool.length)]);
}
