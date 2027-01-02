// La réputation dans la barre du haut (choix du propriétaire, 2026-12-24 : « D », « could we have the star bigger? »). On doit
// comprendre sans explication : deux barres nommées, Confiance et Vertu, et l'étoile ★ de la réputation arrêtée au bout de la
// plus courte ; ce que l'autre a de plus est pâle, il ne compte pas. Dessous, la phrase du milieu.
// Au survol (ou d'un appui long) : une carte, une colonne par note, avec ce que la note change aujourd'hui et ce qui l'a fait bouger
// ce mois-ci. Ni animal ni personnage (essayés, refusés par le propriétaire le 2026-12-24).
// Un clic ouvre Bureau → Réputation (main.js). Règles du dessin : docs/conventions.md « Top ribbon ».
import { h, num, numMax1, pct } from './dom.js';
import { localRect, viewport } from './scale.js';
import { longPress } from './tooltip.js';
import { standingCauses } from './standing.js';
import { repQuote, standingEffects } from './reputation.js';
import { standing, repLimit, trustCap, virtueCap } from '../sim/core.js';
import { clientRefusal, trustedPay, trustedNext } from '../sim/clients.js';
import { lowRespect } from '../sim/lowrespect.js';

const CELL = 12, GAP = 2; // dix cases, une par dizaine (mêmes nombres dans style.css, .hud-seg)
const xOf = (v) => { const k = Math.min(9, Math.floor(v / 10)); return k * (CELL + GAP) + ((v - k * 10) / 10) * CELL; };
const SIDES = {
  trust: { el: 'hud-trust', key: 'confidence', icon: '🤝', name: 'Confiance', cap: trustCap,
    words: [[20, 'Évitée'], [40, 'Douteuse'], [55, 'À l\'essai'], [70, 'Fiable'], [85, 'Sûre'], [Infinity, 'Solide comme un roc']] },
  virtue: { el: 'hud-virtue', key: 'virtue', icon: '💚', name: 'Vertu', cap: virtueCap,
    words: [[20, 'Honnie'], [40, 'Trouble'], [55, 'Ignorée'], [70, 'Honorable'], [85, 'Admirée'], [Infinity, 'Adorée']] },
};
const repOf = (c) => Math.floor(Math.min(c.confidence, c.virtue)); // la plus basse des deux, comme à l'écran
const monthDelta = (c, key) => Object.values(c.standingMonth?.[key] || {}).reduce((a, b) => a + b, 0);

// ---------- L'étoile ----------
// Dessinée au trait (nette à toutes les tailles d'écran), dorée, de jour comme de nuit (choix du propriétaire, 2027-01-02,
// après l'avoir vue crème : « it needs to be golden ») : cinq pointes à deux pans, cernées d'encre pour tenir sur chaque matière.
const R = 25.5, HOLLOW = 0.58; // rayon en px de l'interface : la plus grande qui tienne au-dessus de la phrase
const at = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
function starSVG() {
  const tips = Array.from({ length: 5 }, (_, i) => (i * 2 * Math.PI) / 5 - Math.PI / 2), half = Math.PI / 5;
  const outline = `M${tips.map((a) => `${at(R, a)}L${at(R * HOLLOW, a + half)}`).join('L')}Z`;
  const facets = tips.map((a) => `<path d="M0 0L${at(R, a)}L${at(R * HOLLOW, a + half)}Z" fill="${Math.cos(a + 0.3) > -0.2 && Math.sin(a + 0.3) > -0.9 ? '#cd9222' : '#ffe59a'}"/>`).join('');
  return `<svg viewBox="-27 -27 54 54" aria-hidden="true"><path d="${outline}" fill="#f2bd3a"/>${facets}<circle r="${R * 0.6}" fill="#f2bd3a"/><path d="${outline}" fill="none" stroke="#1c2a33" stroke-width="1.6" stroke-linejoin="round"/><text text-anchor="middle" fill="#1c2a33"></text></svg>`;
}

// ---------- La zone, à chaque image ----------
let zone = null, painted = '';
function build() {
  zone = document.getElementById('hud-rep');
  for (const S of Object.values(SIDES)) {
    document.getElementById(S.el).append(
      h('span.hud-ico', { 'aria-hidden': 'true' }, S.icon), h('span.hud-lane-name', S.name),
      h('span.hud-seg', [...Array.from({ length: 10 }, (_, i) => h('i', { style: `--i:${i * 10}` })), h('em')]), h('b'), h('small.hud-delta'));
  }
  document.getElementById('hud-star').innerHTML = starSVG();
}
export function paintRespect(app, c) {
  if (!zone) { build(); initCard(app); }
  standing(c);
  const rep = repOf(c), lim = repLimit(c), quote = repQuote(c).main, rows = {};
  for (const [side, S] of Object.entries(SIDES)) rows[side] = [Math.floor(c[S.key]), Math.floor(S.cap(c)), Math.round(monthDelta(c, S.key))];
  const key = `${c.id}|${rep}|${lim}|${rows.trust}|${rows.virtue}|${quote}`;
  if (key === painted) return;
  painted = key;
  for (const [side, S] of Object.entries(SIDES)) {
    const lane = document.getElementById(S.el), [v, cap, d] = rows[side], [, , seg, value, delta] = lane.children;
    lane.classList.toggle('low', lim === side);
    lane.style.setProperty('--rep-v', v);
    lane.style.setProperty('--rep-low', rep);
    seg.lastChild.style.left = `${xOf(Math.min(100, cap)) - 1}px`; // « Mers propres » : plafond 110, le repère reste au bout
    value.textContent = v;
    delta.className = `hud-delta ${d > 0 ? 'up' : 'down'}`;
    delta.textContent = d ? `${d > 0 ? '▲' : '▼'}${Math.abs(d)}` : '';
  }
  const star = document.getElementById('hud-star'), n = star.querySelector('text');
  star.style.transform = `translateX(${xOf(rep)}px)`;
  n.textContent = rep;
  n.setAttribute('font-size', rep > 99 ? 17 : 21);
  n.setAttribute('y', rep > 99 ? 6.6 : 7.8);
  const said = document.getElementById('hud-quote');
  if (said.dataset.key !== quote) { said.dataset.key = quote; said.textContent = quote; } // la clé évite de réécrire le texte une fois traduit
  const [T, V] = [rows.trust[0], rows.virtue[0]];
  zone.setAttribute('aria-label', lim === 'virtue' ? `Réputation ${rep} : la plus basse de la confiance (${T}) et de la vertu (${V}). Votre vertu la retient.`
    : lim === 'trust' ? `Réputation ${rep} : la plus basse de la confiance (${T}) et de la vertu (${V}). Votre confiance la retient.`
    : `Réputation ${rep} : confiance et vertu à égalité.`);
  if (card?.isConnected) fillCard(app);
}

// ---------- La carte du survol ----------
const MARK = { good: '✔', bad: '✖', so: '–' };
const row = (kind, text, mark = MARK[kind]) => h('p', [h('i', { class: kind }, mark), h('span', text)]);
// Ce que la confiance change aujourd'hui : les contrats qu'elle ferme, le taux de la banque.
function trustRows(app, c) {
  const { state } = app, e = standingEffects(c), lost = e.rate - e.rate100;
  const shut = state.contracts.filter((k) => (k.minRep || 0) > c.confidence || clientRefusal(state, c, k)?.kind === 'exigence').length;
  return [
    shut ? row('bad', `${num(shut)} contrats sur ${num(state.contracts.length)} fermés faute de confiance`, '🔒') : row('good', 'Aucun contrat fermé faute de confiance'),
    e.shadow ? row('so', `L'ombre vous prête à ${numMax1(e.rate * 100)} %`) : row(lost <= 0.015 ? 'good' : lost <= 0.03 ? 'so' : 'bad', `Vos emprunts coûtent ${numMax1(e.rate * 100)} %`),
  ];
}
// Ce que la vertu change aujourd'hui : le fret des chargeurs soucieux de leur image, les inspections.
function virtueRows(app, c) {
  const e = standingEffects(c), pay = (e.imagePay - 1) * 100, seen = Math.round((e.inspectK - 1) * 100);
  return [
    Math.abs(pay) < 0.5 ? row('so', 'Les chargeurs soucieux de leur image paient le prix courant')
      : pay > 0 ? row('good', `Les chargeurs soucieux de leur image paient ${numMax1(pay)} % de plus`)
        : row('bad', `Les chargeurs soucieux de leur image paient ${numMax1(-pay)} % de moins`),
    Math.abs(seen) < 3 ? row('so', 'Vos navires usés sont inspectés comme les autres')
      : seen < 0 ? row('good', `Vos navires usés sont inspectés ${num(-seen)} % moins souvent`)
        : row('bad', `Vos navires usés sont inspectés ${num(seen)} % plus souvent`),
  ];
}
// Ce que la réputation change aujourd'hui, ou ce qu'elle peut encore apporter.
function starText(c, rep) {
  const L = lowRespect(c);
  if (L?.k) return `Les acheteurs honnêtes vous paient ${numMax1(L.k * 100)} % de moins`;
  if (L) return 'Les gangs signent pour vous : vos acheteurs paient le plein prix';
  const pay = trustedPay(rep), next = trustedNext(rep);
  if (!pay) return `À ${next[0]}, chaque chargeur vous paie ${pct(next[1] * 100)} de plus`;
  return next ? `Chaque chargeur vous paie ${pct(pay * 100)} de plus (${pct(next[1] * 100)} à ${next[0]})` : `Chaque chargeur vous paie ${pct(pay * 100)} de plus`;
}
function column(app, c, side) {
  const S = SIDES[side], v = Math.floor(c[S.key]), causes = standingCauses(c.standingMonth, S.key).slice(0, 2);
  return h('div.rep-tip-col', { class: side }, [
    h('div.rep-tip-head', [h('span.rep-tip-icon', { 'aria-hidden': 'true' }, S.icon), h('div', [
      h('strong', S.name),
      h('div', [h('b', { class: repLimit(c) === side ? 'low' : '' }, `${v}`), ' ', h('span', S.words.find(([max]) => v < max)[1])]),
      h('small', [h('em'), h('span', `plafond ${num(Math.floor(S.cap(c)))}`)]),
    ])]),
    ...(side === 'trust' ? trustRows : virtueRows)(app, c),
    causes.length ? h('ul', causes.map(([why, d]) => h('li', [h('b', { class: d > 0 ? 'good' : 'bad' }, `${d > 0 ? '+' : '−'}${numMax1(Math.abs(d))}`), h('span', why)]))) : null,
  ]);
}
let card = null, timer = 0;
function fillCard(app) {
  const c = app.company(), rep = repOf(c), said = document.getElementById('hud-quote');
  card.replaceChildren(
    h('div.rep-tip-two', [column(app, c, 'trust'), column(app, c, 'virtue')]),
    h('div.rep-tip-foot', [h('span.star', '★'), h('b', `${rep}`), h('span', starText(c, rep))]),
    ...(said.scrollWidth > said.clientWidth + 1 ? [h('div.rep-tip-quote', repQuote(c).main)] : [])); // la phrase coupée dans la barre se lit ici en entier
}
function showCard(app) {
  if (app.mode !== 'game') return false;
  card ||= h('div.rep-tip', { role: 'tooltip' });
  fillCard(app);
  document.body.append(card);
  const r = localRect(zone);
  card.style.left = `${Math.round(Math.max(8, Math.min(viewport().w - card.offsetWidth - 8, r.left)))}px`;
  card.style.top = `${Math.round(localRect(document.getElementById('hud')).bottom + 5)}px`;
  return true;
}
const hideCard = () => { clearTimeout(timer); card?.remove(); };
function initCard(app) {
  zone.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(timer); timer = setTimeout(showCard, 200, app); } });
  zone.addEventListener('pointerleave', hideCard);
  zone.addEventListener('click', hideCard);
  addEventListener('blur', hideCard);
  longPress(zone, () => showCard(app), hideCard);
}
