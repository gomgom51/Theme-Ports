// La fenêtre du capitaine à la barre (choix du propriétaire, 2026-12-31) : à gauche, l'homme à sa barre et ce qu'il prendrait aujourd'hui
// avec ces limites (O.captainPreview, refait à chaque clic) ; à droite, vos limites, toutes les réponses visibles, la vôtre en bleu
// marine. Rien à prendre : le port où il irait à vide chercher du travail (r.lead). Seules les questions qui veulent dire quelque chose pour ce navire se posent (O.captainAsks).
import { GOODS, OIL_GOODS } from '../data/goods.js';
import { PORTS } from '../data/ports.js';
import { portName } from '../sim/core.js';
import * as O from '../sim/orders.js';
import { LEADS } from '../sim/worklead.js';
import { h, money, pctOf, dialog } from './dom.js';
import { flagEl } from './flags.js';
import { segment } from './choice.js';
import { animationsOn } from './motion.js';
import { nextFrame } from './pace.js';
import { drawFilm, filmCanvas } from './scenes.js';
import { sceneShipOf } from './sceneship.js';

const NEVER = [[false, 'jamais'], [true, 'permis']];
const names = (goods) => goods.map((g) => GOODS[g].name).join(', ');
const good = (g) => [GOODS[g].icon, ' ', h('span', GOODS[g].name)];
const port = (p) => [flagEl(PORTS[p].flag), ' ', h('span', portName(p))];
// La limite qui lui fait laisser un chargement, sous le nom qu'elle porte à droite.
const LIMIT = { pirates: '☠ Zones de pirates', embargo: '⚖ Pays sous embargo', oil: 'Pétrole', long: 'Voyage le plus long', trade: 'Négoce', search: 'Chercher du travail' };

export async function captainDialog(app, ship) {
  const { state, ctx } = app;
  if (!O.canCaptain(ship)) return;
  const under = ship.orders?.kind === 'captain', L = O.captainLimits(state, ship), asks = O.captainAsks(state, ship);
  const carries = O.favourChoices(state, ship).sort((a, b) => GOODS[a].name.localeCompare(GOODS[b].name, 'fr'));
  const favour = () => (carries.includes(L.favour) && O.goodAllowed(L, L.favour) ? L.favour : null);

  // ---------- Ce qu'il prendrait aujourd'hui ----------
  const small = (text) => h('small', text);
  const today = h('div.cw-today'), purse = h('small');
  const line = (cls, x, here, more = null) => h(cls, [
    h('span', [...good(x.good), h('span.cw-road', [...(x.from === here ? [] : [...port(x.from), ' ']), '→ ', ...port(x.to)])]),
    h('span.cw-sum', [h('b', `+${money(x.profit)}`), h('small', `${Math.ceil(x.days)} j`)]), more]);
  // Le port où il irait à vide chercher du travail, son prix en rouge.
  const lead = (cls, x, more = null) => h(cls, [
    h('span', [h('span', 'À vide'), ' → ', ...port(x.port), h('span.cw-road', `Contrats pour ce navire : ${x.can}`),
      x.wait && !more ? h('span.cw-road', `Départ après ${LEADS.scoutDays} jours sans rien ici`) : '']),
    h('span.cw-sum', [h('b', `−${money(x.cost)}`), h('small', `${Math.ceil(x.days)} j`)]), more]);
  const locked = (why) => h('span.cw-why', ['🔒 ', h('span', 'Vos limites :'), ' ', h('span', why)]);
  function preview() {
    const r = O.captainPreview(state, ctx, ship, { ...L, favour: favour() });
    if (!r) { today.hidden = true; return; }
    const none = r.none ? 'Vos limites ne lui laissent rien à transporter' : r.left || r.lead || r.far ? 'Aucun chargement pour lui' : 'Aucun chargement, même hors de vos limites';
    today.replaceChildren(
      h('div.cw-label', `Aujourd'hui, à ${portName(r.port)}`),
      r.yard ? h('div.cw-yard', '🔧 D\'abord au chantier') : '',
      r.pick ? line('div.cw-job', r.pick, r.port) : h('b.cw-none', { class: r.none ? 'warn-text' : '' }, none),
      r.lead ? lead('div.cw-job.cw-lead', r.lead) : r.far ? lead('div.cw-left', r.far, locked(LIMIT[r.far.why])) : '',
      r.left ? line('div.cw-left', r.left, r.port, locked(LIMIT[r.left.why] || names(asks.polluting))) : '');
    purse.textContent = L.trade === O.NO_LIMIT ? `${money(r.purse)} aujourd'hui` : 'comptant, sans prêt';
  }

  // ---------- Vos limites ----------
  const favs = h('div.cw-goods', { role: 'radiogroup', 'aria-label': 'Marchandise préférée' });
  const favKeys = () => favs.replaceChildren(...[null, ...carries].map((g) => {
    const no = !!g && !O.goodAllowed(L, g), on = favour() === g;
    return h('button', { type: 'button', role: 'radio', class: on ? 'on' : '', 'aria-checked': on ? 'true' : 'false', disabled: no || null, title: no ? 'Vos limites la refusent.' : null,
      onclick: () => { L.favour = g; changed(); } }, g ? good(g) : 'aucune');
  }));
  // La touche change tout de suite ; la réponse, plus longue à calculer, vient à l'image d'après.
  let asked = 0;
  const changed = () => { favKeys(); clearTimeout(asked); asked = setTimeout(preview, 30); };
  const row = (name, key, options, { note = null, title = null } = {}) => h('div.cw-row', { class: key === 'trade' ? 'sums' : null, title }, [
    h('span.cw-name', [h('span', name), note]), segment(name, options, () => L[key], (v) => { L[key] = v; changed(); })]);
  const { tradeShare, keepDays, keepCash, callDays } = O.ORDERS;
  const limits = h('div.cw-limits', [
    h('h3', 'Vos limites'),
    row('☠ Zones de pirates', 'pirates', NEVER),
    row('⚖ Pays sous embargo', 'embargo', NEVER),
    asks.polluting.length ? row(`${GOODS[asks.polluting[0]].icon} ${names(asks.polluting)}`, 'polluting', NEVER, { note: small('polluant') }) : null,
    asks.oil.length ? row(`${GOODS.brut.icon} Pétrole`, 'oil', NEVER, { note: small('vertu −') }) : null,
    h('hr'),
    row('Voyage le plus long', 'maxDays', O.MAX_DAYS_CHOICES.map((d) => [d, `${d} j`])),
    row('Négoce', 'trade', O.TRADE_CHOICES.map((v) => [v, v === O.NO_LIMIT ? 'sans limite' : v ? money(v) : 'jamais']), { note: purse,
      title: `Il met de côté le plein, ${keepDays} jours de frais et ${money(keepCash)}, et dépense au plus ${pctOf(tradeShare)} du reste. Jamais de prêt.` }),
    row('Passage au chantier sous', 'repairBelow', O.REPAIR_CHOICES.map((v) => [v, `${v} %`])),
    row('Chercher du travail', 'search', O.SEARCH_CHOICES.map((d) => [d, d ? `${d} j` : 'non']), { note: small('à vide'),
      title: 'Quand rien ne paie ici, il part à vide vers le meilleur contrat à portée, ou vers le port qui a d\'ordinaire du travail pour lui.' }),
    h('hr'),
    h('div.cw-fav', { title: 'Elle passe avant tout le reste dès qu\'elle rapporte, ici ou à portée.' }, [h('span.cw-name', 'Marchandise préférée'), favs]),
  ]);

  // ---------- L'homme à sa barre ----------
  const { color, logo } = state.companies[ship.owner], film = { color, logo, ship: sceneShipOf(state, ship) }, { canvas, g } = filmCanvas();
  const start = performance.now();
  const play = (now) => {
    if (!canvas.isConnected && now - start > 1000) return; // fenêtre fermée
    drawFilm(g, 'helmsman', Math.max(0, now - start) / 1000, film);
    if (animationsOn()) nextFrame(play);
  };
  play(start);

  favKeys(); preview();
  const ok = await dialog({
    title: `🧭 Capitaine à la barre · ${ship.name}`, cls: 'captain-win',
    body: h('div.cw', [
      h('div.cw-side', [canvas, today, h('div.cw-facts', [
        h('div', { title: 'Trois fois le salaire d\'un marin d\'élite : il fait le travail du patron.' }, ['💰 ', h('span', 'Honoraires :'), ' ', h('b', `${money(O.captainFeeDay(state, ship))}/jour`)]),
        carries.some((x) => OIL_GOODS.includes(x)) && !asks.oil.length ? h('div', { title: 'Chaque cargaison de pétrole coûte un peu de vertu.' }, [GOODS.brut.icon, ' ', h('span', 'Pétrole : vertu −')]) : null,
        h('div', { title: 'Il cherche toujours : dès qu\'un chargement paie, il repart. Les encaissements restent pour vous, comme les litiges, la douane, les rançons et les glaces.' }, ['📣 ', h('span', `Vous appelle après ${callDays} jours sans travail`)]),
        h('div.warn-text', { title: 'Le vieux briscard quitte le navire. Le niveau perdu se regagne en mer.' }, ['⚠ ', h('span', 'Reprendre la barre sans son appel : un niveau de Vieux briscards perdu')]),
      ])]),
      limits,
    ]),
    buttons: [{ label: 'Annuler', value: false, kind: 'ghost' }, { label: under ? 'Enregistrer' : 'Confier le navire', value: true, kind: 'primary' }],
  });
  if (ok) app.act(() => O.setCaptain(state, ship.id, { ...L, favour: favour() }));
}
