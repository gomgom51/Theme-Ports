// Le journal : « Le Perroquet bourré » (nom choisi par le propriétaire, 2026-12-05), le panneau du bouton 📰 du rail et
// de la barre du haut. Onglet « La une » : la page d'un journal, à lire quand on veut (rien ne s'ouvre tout seul) :
// en une, le dernier événement du monde avec son image (celle de sa scène) et son « Pour vous » ; puis les concurrents,
// les marchés (autres événements, leurs fins, le grand gel), et les brèves (vos nouvelles, faits divers…). Les
// opportunités (appels d'offres, lots, aide, enchères) restent dans leur colonne et les dates de glace port par port sur
// la fiche des ports : ni l'une ni les autres ne font la une. Onglet « Archives » : toutes les nouvelles, en liste.
// Ce qui est en vigueur (canal fermé, grève, prix…) est aussi dans la barre du haut, en pastilles (ui/worldnow.js).
import { h, date, money } from './dom.js';
import { logoBadge } from './logos.js';
import { SCENES } from './scenes.js';
import { EVENT_SCENES } from './scenes-world.js';
import { W, H } from './pixel.js';
import { formatDay } from '../sim/util.js';

const FRONT_DAYS = 90;   // jours de nouvelles sur la une
const RIVALS_MAX = 5, MARKETS_MAX = 4, BRIEFS_MAX = 6;
const D = 24;

// Une nouvelle digne du journal : ni une opportunité (sa colonne), ni la date de glace d'un port (sa fiche).
export const frontWorthy = (n) => n.topic !== 'opp' && n.topic !== 'ice';

// « Titre — texte Pour vous : … » (événements du monde) : les trois morceaux.
function split(n) {
  const [head, rest] = n.text.includes(' — ') ? n.text.split(' — ') : [null, n.text];
  const [body, you] = rest.split(' Pour vous : ');
  return { head, body, you: you || null };
}

// L'image de la une : la scène de l'événement, arrêtée sur une image (gardée, le panneau se reconstruit souvent).
const pictures = new Map();
function picture(n, color) {
  const kind = EVENT_SCENES[n.ev], S = kind && SCENES[kind];
  if (!S) return null;
  const key = `${n.t}|${n.ev}|${color}`;
  if (!pictures.has(key)) {
    const c = document.createElement('canvas');
    const res = S.res || 1;
    c.width = W * res; c.height = H * res;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = res > 1 && !S.crisp;
    g.setTransform(res, 0, 0, res, 0, 0);
    try {
      S.draw(g, S.still ?? (S.loop ? (S.loop[0] + S.loop[1]) / 2 : 3), { color, variant: null, force: null, ship: null });
      pictures.set(key, c.toDataURL());
    } catch {
      pictures.set(key, null); // une scène qui veut des données de partie : pas d'image, la une reste lisible
    }
    if (pictures.size > 12) pictures.delete(pictures.keys().next().value);
  }
  const src = pictures.get(key);
  return src ? h('img.np-pic', { class: (S.res || 1) > 1 ? 'fine' : '', src, alt: '' }) : null;
}

// La première phrase (le grand gel : la suite est sur la fiche des ports).
const firstSentence = (text) => { const i = text.indexOf('. '); return i > 0 ? text.slice(0, i + 1) : text; };
const item = (mark, n, children) => h('div.np-item', [
  h('span.np-mark', mark),
  h('span.np-txt', [h('span.np-date', formatDay(n.t)), ...children]),
]);
const companyMark = (state, n) => {
  const co = state.companies[n.company];
  return co ? h('span.badge-wrap', { html: logoBadge(co.logo, co.color, 20) }) : '📰';
};

function frontPage(app) {
  const { state } = app;
  const cid = app.ui.activeCompany, color = app.company()?.color || '#c0392b';
  const recent = state.news.filter((n) => frontWorthy(n) && state.t - n.t < FRONT_DAYS * D);
  const headline = recent.find((n) => n.ev) || null;
  const rivals = recent.filter((n) => n.company != null && n.company !== cid).slice(0, RIVALS_MAX);
  const markets = recent.filter((n) => n !== headline && n.company == null && (n.ev || n.topic === 'end' || n.topic === 'season')).slice(0, MARKETS_MAX);
  const used = new Set([headline, ...rivals, ...markets]);
  const briefs = recent.filter((n) => !used.has(n) && (n.company == null || n.company === cid) && !n.ev && n.topic !== 'end' && n.topic !== 'season').slice(0, BRIEFS_MAX);

  const sheet = [
    h('div.np-dateline', [h('span', date(state.t)), h('span', `Prix : ${money(1)}`)]),
  ];
  if (headline) {
    const s = split(headline);
    sheet.push(h('article.np-front', [
      h('h3.np-head', s.head),
      picture(headline, color),
      h('div.np-story', [
        h('p.np-lead', s.body),
        s.you ? h('p.np-you', [h('b', 'Pour vous :'), ` ${s.you}`]) : null,
      ]),
    ]));
  } else if (!recent.length) {
    sheet.push(h('p.np-calm', 'Mer calme : rien à signaler ces derniers temps.'));
  }
  const col = (title, list, render) => (list.length ? h('section.np-col', [h('h4', title), ...list.map(render)]) : null);
  const cols = [
    col('Concurrents', rivals, (n) => item(companyMark(state, n), n, [h('span', n.text)])),
    col('Marchés', markets, (n) => {
      const s = split(n);
      if (!s.head) return item(n.topic === 'season' ? '❄' : '📈', n, [h('span', firstSentence(n.text))]);
      return item('📈', n, [h('b', `${s.head}.`), ' ', h('span', s.you ? `Pour vous : ${s.you}` : s.body)]);
    }),
  ].filter(Boolean);
  if (cols.length) sheet.push(h('div.np-cols', cols));
  if (briefs.length) {
    sheet.push(h('section.np-briefs', [
      h('h4', 'En bref'),
      h('div.np-brief-grid', briefs.map((n) => item(n.company === cid ? companyMark(state, n) : n.kind === 'disaster' ? '⚠️' : '📰', n, [h('span', n.text)]))),
    ]));
  }
  sheet.push(h('div.np-foot', [
    h('span', '📣 Appels d\'offres, lots et aides : colonne Opportunités'),
    h('button.btn.small', { onclick: () => app.openTab('archives') }, 'Toutes les nouvelles'),
  ]));
  return h('div.np-paper', sheet);
}

// Toutes les nouvelles, de la plus récente à la plus ancienne (l'ancien Journal).
function archives(app) {
  const { state } = app;
  const icon = { event: '📰', fleet: '🚢', disaster: '⚠️', info: '•' };
  return h('div.log', state.news.map((n) => h('div.log-line', { class: n.kind }, [
    h('span.muted', date(n.t, true)), ' ', icon[n.kind] || '•', ' ',
    n.company != null && state.companies[n.company] ? h('span.badge-wrap', { html: logoBadge(state.companies[n.company].logo, state.companies[n.company].color, 20) }) : null, ' ',
    n.text,
  ])));
}

export function newspaperPanel(app, _id, tab) {
  return {
    title: 'Le Perroquet bourré', subtitle: 'Le journal des armateurs', icon: h('span.np-icon', '📰'),
    tabs: [
      ['une', 'La une', () => frontPage(app)],
      ['archives', 'Archives', () => archives(app)],
    ],
    tab,
  };
}

// Losange sarcelle sur le bouton du rail : une nouvelle digne du journal depuis sa dernière ouverture.
export function hasUnread(state, seenT) {
  for (const n of state.news) { // de la plus récente à la plus ancienne
    if (n.t <= seenT) return false;
    if (frontWorthy(n)) return true;
  }
  return false;
}
