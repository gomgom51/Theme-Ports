// Le journal : « Le Perroquet bourré » (nom choisi par le propriétaire, 2026-12-05), le panneau du bouton 📰
// de la barre du haut, à lire quand on veut (rien ne s'ouvre tout seul, sauf l'édition spéciale du Trident : ui/specialedition.js). Sa page est celle d'un quotidien classique, en
// couleurs (choix du propriétaire, 2026-12-23) : le titre en gothique et le perroquet de l'imprimeur, un seul
// grand titre avec son image et son « Pour vous », puis trois colonnes de nouvelles courtes : les concurrents (la dernière
// nouvelle de chacun), les marchés (autres événements et leurs fins), les brèves (vos nouvelles, les glaces, les faits divers).
// La phrase entière et sa date sont au survol, et toutes les nouvelles se déplient au pied de la page.
// Les opportunités (appels d'offres, lots, aide, enchères) restent dans leur colonne et les dates de glace port par port sur
// la fiche des ports. Ce qui est en vigueur est aussi dans la barre du haut, en pastilles (ui/worldnow.js).
import { h, date, money, num, fold, tips } from './dom.js';
import { logoBadge, nameInks } from './logos.js';
import { SCENES } from './scenes.js';
import { EVENT_SCENES } from './scenes-world.js';
import { sceneShipOf } from './sceneship.js';
import { drawTrident } from './trident.js';
import { CLOTH } from './tridentfilm.js';
import { FH, FW, HUE } from './tridentkit.js';
import { sparkle, spots, theatre } from './tridentstage.js';
import { W, H, RES, puff } from './pixel.js';
import { GW, GH, bigFilm, grad, bank, shine, swell, calm, mirror, vessel, sail, foam } from './bigfilm.js';
import { leaderPortrait } from './leaders.js';
import { companyFigure } from './figures.js';
import { worldNow, frontWorthy } from './worldnow.js';
import { GOODS } from '../data/goods.js';
import { formatDay } from '../sim/util.js';
import { shipsOf } from '../sim/core.js';
import { shipValue } from '../sim/economy.js';
import { tr, getLang } from '../i18n.js';

const FRONT_DAYS = 90;   // jours de nouvelles sur la une
const RIVALS_MAX = 4, MARKETS_MAX = 3, BRIEFS_MAX = 4, OWN_MAX = 2; // lignes par colonne ; vos nouvelles parmi les brèves
const LONG = 130;        // signes : au-delà, le texte de la une prend plus de place et « Pour vous » passe sous l'image
const TRIDENT_DAYS = 16; // une nouvelle du Trident (sim/trident.js) tient la une jusqu'à la suivante, ou deux semaines
const D = 24;
// Les événements dont la fin se lit dans l'état du monde : leur pastille de la barre du haut (ui/worldnow.js) dit s'ils durent.
const WHILE = { suez_ferme: 'suez', panama_secheresse: 'panama', greve: 'greve:', crise_raffinage: 'raffinage', brut_vole: 'brut_vole' };

// ---------- Les textes ----------
// « Titre — texte Pour vous : … » (événements du monde) : les trois morceaux.
function split(n) {
  const [head, rest] = n.text.includes(' — ') ? n.text.split(' — ') : [null, n.text];
  const [body, you] = rest.split(' Pour vous : ');
  return { head, body, you: you || null };
}
// Les lignes courtes : la nouvelle entière est d'abord traduite (le dictionnaire connaît la phrase, pas ses morceaux), puis
// raccourcie dans la langue affichée. En anglais, elles ne repassent donc pas par la traduction (data-no-tr) ; en français,
// elles y passent pour l'accord (« de acier » devient « d'acier »).
const said = (tag, text) => (text ? h(tag, { 'data-no-tr': getLang() === 'en' }, text) : null);
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plain = (s) => capital(s.replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '')); // sans l'icône du début
// Les premières phrases, assez pour dire quelque chose (« 12 déc. 2029 » n'est pas une fin de phrase).
function opening(text, min = 25) {
  let out = '';
  for (const s of text.split(/(?<=[.!?…])\s+(?=[\p{Lu}«“])/u)) {
    if (out.length >= min) break;
    out += `${out ? ' ' : ''}${s}`;
  }
  return out;
}
// « Tema : la police signale… » : ce qui précède les deux points fait le titre ; sinon une première phrase courte, sinon rien.
function headline(text) {
  const m = text.match(/^(.{3,60}?)\s?: (.+)$/su);
  if (m && !/[.!?…] /.test(m[1])) return { head: plain(m[1]), line: opening(capital(m[2])) };
  const first = opening(text, 1), rest = text.slice(first.length).trim();
  return first.length <= 70 ? { head: plain(first).replace(/\.$/, ''), line: rest ? opening(rest) : null } : { head: null, line: plain(opening(text)) };
}
// La nouvelle d'une compagnie, sous son nom : on ne le répète pas, et la suite des deux points part quand le début se suffit.
function ofCompany(text, name, short) {
  let s = text;
  for (const co of [name, tr(name)]) { // un nom peut avoir sa traduction (« Cabinet des Mers »)
    s = s.replace(` (${co})`, '');
    const rest = s.startsWith(co) && s.slice(co.length).match(/^(?:\s?:)? (.+)$/su); // « X achète… », « X : … »
    if (rest) s = capital(rest[1]);
  }
  s = opening(s);
  const cut = s.search(/\s?: /);
  return short && cut >= 25 ? `${s.slice(0, cut)}.` : s;
}
const whole = (n) => tips([formatDay(n.t), n.text]); // au survol : la date et la phrase entière

// ---------- Les images ----------
// Une scène arrêtée sur une image, gardée : le panneau se reconstruit souvent.
const pictures = new Map();
function still(key, draw) {
  if (!pictures.has(key)) {
    const c = h('canvas', { width: W * RES, height: H * RES }), g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.setTransform(RES, 0, 0, RES, 0, 0);
    let src = null;
    try { draw(g); src = c.toDataURL(); } catch { /* une scène qui veut des données de partie : pas d'image, la page reste lisible */ }
    pictures.set(key, src);
    if (pictures.size > 12) pictures.delete(pictures.keys().next().value);
  }
  const src = pictures.get(key);
  return src ? h('img.np-pic', { src, alt: '' }) : null;
}
// Le trident de l'hôte, sur la scène du 1er juin : la une du Trident, ici et dans l'édition spéciale (ui/specialedition.js).
export const tridentPicture = (host) => still(`trident|${host}`, (g) => {
  const t = 40, hue = CLOTH[host] || HUE[host];
  g.setTransform(1, 0, 0, 1, (W * RES - FW) / 2, (H * RES - FH) / 2);
  theatre(g, t, { hue }); spots(g, t, 320, 210, 1, HUE[host]); shine(g, 320, 170, 150, 150, HUE[host], 0.5);
  drawTrident(g, 320, 300, 262, { host, turn: 0.3, glint: 0.8, base: true, lit: 0 }); sparkle(g, t, 320, 138, 78, 104, 9);
});
// L'image d'un événement : sa scène. Une fin n'en a pas : l'image de l'événement dirait qu'il dure encore.
function picture(n, color) {
  if (n.ev === 'trident') return n.host ? tridentPicture(n.host) : null;
  const S = n.topic === 'end' ? null : SCENES[EVENT_SCENES[n.ev]];
  return S ? still(`${n.t}|${n.ev}|${color}`, (g) => S.draw(g, S.still ?? 3, { color, variant: null, force: null, ship: null })) : null;
}
// En mer par beau temps : les jours calmes, et deux histoires de la une de la partie (ui/chronicle.js). fleet : les navires,
// du plus loin au plus proche ({ ship, len : longueur, x : milieu, wl : flottaison }, en pixels de grand film).
export const fairSea = bigFilm((g, t, { fleet = [] }) => {
  g.drawImage(grad(['#4f94c4', '#86bcdc', '#cfe6ee', '#f4ecd4'], GW, 190), 0, 0);
  shine(g, 470, 60, 260, 120, '#fff0c0', 0.5);
  g.drawImage(bank(77, 300, 70, ['#ffffff', '#f0f4f6', '#c4d8e4', '#a4c0d4']), 20, 78);
  g.drawImage(bank(78, 230, 54, ['#ffffff', '#f0f4f6', '#c4d8e4', '#a4c0d4']), 360, 100);
  calm(g, t, 182, GH, ['#8cc0cc', '#4a94ac', '#2a6c8c', '#1c4f70'], ['#c8e8ec', '#74b4c4', '#e8f6f4'], 150);
  for (const { ship, len, x, wl } of fleet) {
    const v = vessel({ color: ship.color, logo: ship.logo }, 0, len, { ship, laden: ship.laden ?? true }), bx = Math.round(x + v.len / 2), f = v.funnel || [v.x(0.12), -60], k = len / 470;
    for (let j = 0; j < 14; j++) { const q = j / 14; puff(g, bx + f[0] - q * 90 * k, wl + f[1] - 4 * k - q * 34 * k, (4 + q * 11) * k, '#c8d0d4', '#eef2f2', 0.35 + q * 0.6); }
    sail(g, v, bx, wl);
    mirror(g, t, wl + 2, Math.min(GH, wl + 2 + Math.round(72 * k)), { a: 0.35, squash: 2, x0: Math.max(0, bx - v.len - 10), x1: Math.min(GW, bx + 10) });
    foam(g, t, bx, wl, v.len, '#ffffff', 1.4 * k);
  }
  swell(g, t, 322, { amp: 5, len: 90, sp: 0.7, seed: 3, body: '#1c4f70', top: '#2a6c8c', crest: '#c8e8ec' });
});
function calmPicture(state, cid) {
  const ship = shipsOf(state, cid).sort((a, b) => shipValue(state, b) - shipValue(state, a))[0], look = sceneShipOf(state, ship);
  return still(`sea|${cid}|${ship?.id}|${ship?.name}`, (g) => fairSea(g, 2.2, { fleet: look ? [{ ship: look, len: 470, x: 310, wl: 264 }] : [] }));
}

// ---------- La page ----------
// Le titre en gothique, coupé par le perroquet en marque d'imprimeur (tools/journal/mark.mjs) ; aussi celui de l'édition spéciale de
// fin de partie (ui/chronicle.js). Deux textes, chacun a sa traduction (i18n/en.js, « The Drunken » et « Parrot »).
export const mastTitle = () => h('h1.np-title', { 'aria-label': 'Le Perroquet bourré' }, [h('span', 'Le Perroquet'), h('i.np-crest', { 'aria-hidden': 'true' }), h('span', 'bourré')]);
export const dateLine = (t, right = h('span', `Prix : ${money(1)}`)) => h('div.np-date', [h('span', `N° ${num(Math.floor(t / D) + 1)}`), h('b', date(t)), right]);

// « Pour vous » : les pastilles de la barre du haut (ui/worldnow.js) avec le nom de chaque marchandise ; rouge = cela vous coûte.
const BARE = { '🔧': 'Réparations', '🚢': 'Navires' }; // les icônes que la barre du haut laisse sans mot
const wordOf = (icon) => BARE[icon] || Object.values(GOODS).find((g) => g.icon === icon)?.name;
const chip = ([icon, word, dir, tone]) => h('span.np-chip', { class: tone }, [icon ? h('i', icon) : null, h('b', word || wordOf(icon)), dir ? h('em', dir > 0 ? '▲' : '▼') : null]);

function leadStory(app, n, now) {
  const { state } = app, s = split(n), text = s.head ? null : headline(tr(n.text));
  const parts = now.find((c) => c.key === `ev:${n.ev}`)?.parts || [];
  const long = s.body.length > LONG, beside = parts.length > 0 && !long;
  const pic = picture(n, app.company()?.color || '#c0392b') || (n.topic === 'end' ? calmPicture(state, app.ui.activeCompany) : null);
  const forYou = (tag) => (parts.length ? h(tag, { title: s.you ? tips([`Pour vous : ${s.you}`]) : null }, [h('b.np-you', 'Pour vous'), ...parts.map(chip)])
    : s.you ? h(tag, [h('p', [h('b.np-you', 'Pour vous'), ' ', said('span', capital(tr(`Pour vous : ${s.you}`).replace(/^[^:]+: /, '')))])]) : null);
  return h('article.np-lead', { class: [pic ? '' : 'bare', long ? 'long' : ''].join(' ').trim() || null }, [
    s.head ? h('h2', s.head) : said('h2', text.head || text.line),
    h('div.np-story', { title: formatDay(n.t) }, [
      pic ? h('figure', [pic]) : null,
      h('div.np-side', [s.head ? h('p', s.body) : text.head ? said('p', text.line) : null, beside ? forYou('div.np-pv') : null]),
    ]),
    beside ? null : forYou('div.np-strip'),
  ]);
}
function rivalStory(state, n) {
  const c = state.companies[n.company], leader = c.ai?.leader?.id;
  return h('article.np-rival', { title: whole(n) }, [
    leader ? leaderPortrait(leader, 88) : companyFigure(c, 88),
    h('div', [h('h4', { 'data-no-tr': true, 'data-no-name': true, style: { '--co-ink': nameInks(c.color)?.ink } }, c.name), said('p', ofCompany(tr(n.text), c.name, true))]),
  ]);
}
function marketStory(app, n, lead) {
  const s = split(n);
  // Un événement : son titre, et la première chose qu'il change pour vous (des pirates : où ils sont). Une fin : ce qu'elle dit.
  const you = s.you && n.ev !== 'pirates' && opening(tr(`Pour vous : ${s.you}`).replace(/^[^:]+: /, '').split(/\s?; /)[0], 1).replace(/[.\s]*$/, '.');
  const t = s.head ? null : headline(tr(n.text));
  return h('article', { title: whole(n) }, [
    lead ? picture(n, app.company()?.color || '#c0392b') : null,
    s.head ? h('h4', s.head) : said('h4', t.head),
    s.head && !you ? h('p', opening(s.body)) : said('p', s.head ? capital(you) : t.line),
  ]);
}
function briefStory(state, n) {
  const mine = n.company != null, t = mine ? { line: ofCompany(tr(n.text), state.companies[n.company].name, false) } : headline(tr(n.text));
  return h('article', { title: whole(n) }, [mine ? h('h4', 'Votre compagnie') : said('h4', t.head), said('p', t.line)]);
}

function frontPage(app) {
  const { state } = app, cid = app.ui.activeCompany;
  const recent = state.news.filter((n) => frontWorthy(n) && state.t - n.t < FRONT_DAYS * D);
  const now = worldNow(state, app.ctx, cid), ends = recent.filter((n) => n.topic === 'end');
  // En une : le dernier événement qui dure encore, sinon la dernière fin.
  const over = (n) => (n.ev === 'trident' ? state.t - n.t > TRIDENT_DAYS * D : WHILE[n.ev] ? !now.some((c) => c.key.startsWith(WHILE[n.ev])) : ends.some((x) => x.ev === n.ev && x.t >= n.t));
  const lead = recent.find((n) => n.ev && n.topic !== 'end' && !over(n)) || ends[0] || null;
  // Une nouvelle périmée ne paraît plus : un événement fini (sa fin le dit), « le port de X fermera » quand X a rouvert.
  const reopened = (n) => ends.some((x) => x.t >= n.t && x.text.includes(' rouvre ') && n.text.includes(` ${x.text.split(' rouvre ')[0]} fermera `));
  const rest = recent.filter((n) => n !== lead && !reopened(n) && !(n.ev && n.topic !== 'end' && over(n))), told = new Set();
  const rivals = rest.filter((n) => n.company != null && n.company !== cid && state.companies[n.company] && !told.has(n.company) && told.add(n.company)).slice(0, RIVALS_MAX);
  const world = (n) => n.company == null && n.ev !== 'trident' && (n.ev || n.topic === 'end' || split(n).head);
  const markets = rest.filter(world).slice(0, MARKETS_MAX);
  let own = 0;
  const briefs = rest.filter((n) => !world(n) && (n.company == null || (n.company === cid && own++ < OWN_MAX))).slice(0, BRIEFS_MAX);

  const column = (title, list, story) => h('section.np-col', [h('h3', title), ...(list.length ? list.map(story) : [h('p.np-none', 'Rien à signaler.')])]);
  return h('div.np-page', [
    lead ? leadStory(app, lead, now) : h('article.np-lead.calm', [h('h2', 'Mer calme'), h('div.np-story', [h('figure', [calmPicture(state, cid)])])]),
    h('div.np-cols', [
      column('Concurrents', rivals, (n) => rivalStory(state, n)),
      column('Marchés', markets, (n, i) => marketStory(app, n, i === 0)),
      column('En bref', briefs, (n) => briefStory(state, n)),
    ]),
    fold('archives', h('span.news-archives', `Toutes les nouvelles (${num(state.news.length)})`), () => archives(state), { cls: 'np-all' }),
  ]);
}

// Toutes les nouvelles, de la plus récente à la plus ancienne (l'ancien Journal), dépliées au pied de la page.
function archives(state) {
  const icon = { event: '📰', fleet: '🚢', disaster: '⚠️', info: '•' };
  return h('div.np-log', state.news.map((n) => {
    const c = state.companies[n.company];
    return h('p', [h('i', date(n.t, true)), h('span.np-mark', c ? { html: logoBadge(c.logo, c.color, 20) } : {}, c ? [] : icon[n.kind] || '•'), h('span', n.text)]);
  }));
}

export const newspaperPanel = (app) => ({ title: 'Le Perroquet bourré', mast: h('div.np-mast', [mastTitle(), dateLine(app.state.t)]), body: frontPage(app) });

// Losange sarcelle sur le 📰 de la barre du haut : une nouvelle digne du journal depuis sa dernière ouverture.
export function hasUnread(state, seenT) {
  for (const n of state.news) { // de la plus récente à la plus ancienne
    if (n.t <= seenT) return false;
    if (frontWorthy(n)) return true;
  }
  return false;
}
