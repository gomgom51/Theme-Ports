// Acheter un navire, d'occasion ou neuf (ui/panel-broker.js, ui/panel-orders.js) : sa grande fiche (dessin, atouts et défauts, radar et
// chiffres repliés), ce que l'achat change à vos comptes, le prêt, la somme qui manque.
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { BANK, bookTotal, shipsOf } from '../sim/core.js';
import { isElectric, rangeDays, shipDraft, shipDwt, techBurn, techKnots } from '../sim/tech.js';
import { HOLDS } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import { dialog, fold, h, money, num, num1, pct, pctOf, tips, tonnes } from './dom.js';
import { fleetFee } from './fleetcost.js';
import { radarSVG, shipStats } from './radar.js';
import { shipMarkup } from './shipart.js';
import { rolesEl } from './shiproles.js';
import { SHIP_ART } from './shipshapes.js';
import { lockEl } from './tile.js';

// Grande fiche d'un navire : dessin, radar, atouts et défauts, caractéristiques.
// compare : [{ label, stats }] : séries qu'on peut superposer au radar (en pointillés) pour comparer.
export function inspectShip({ typeId, condition = 100, age = 0, name = '', color, logo, laden = false, seed, look = 0, subtitle = '', buy = null, note = null, compare = [], extra = null, ship = null }) {
  const T = SHIP_TYPES[typeId];
  const body = inspectBody({ typeId, condition, age, name, color, logo, laden, seed, look, compare, ship });
  // buy : { label } → boutons « Annuler » et achat ; la promesse renvoie 'buy' si le joueur achète. note : à côté d'eux, le
  // prêt ou la somme qui manque (purchase().note).
  const buttons = buy ? [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: buy.label, value: 'buy', kind: 'pay' }] : [{ label: 'Fermer', value: null, kind: 'shut' }];
  return dialog({ title: name ? `${name} — ${T.name}` : T.name, body: h('div', [subtitle ? h('p.muted', subtitle) : null, extra, body]), buttons, wide: true, foot: buyFoot(note) });
}
// Le dessin, les atouts et défauts, le radar et les chiffres repliés (fiche d'inspection, fenêtre de commande).
// room : la salle d'exposition du chantier derrière le navire (fenêtre de commande d'un navire neuf, showroompx.js) ;
// under : ce qui vient sous l'image (les couleurs du chantier).
export function inspectBody({ typeId, condition = 100, age = 0, name = '', color, logo, laden = false, seed, look = 0, compare = [], ship = null, room = null, paint = null, under = null }) {
  const T = SHIP_TYPES[typeId];
  const stats = shipStats(typeId, { condition, age });
  const radar = h('div.radar-wrap', { html: radarSVG(stats, { color, size: 320 }) });
  let picked = null;
  const chips = compare.length ? h('div.chips.compare-chips') : null;
  const drawChips = () => {
    if (!chips) return;
    chips.replaceChildren(h('span.muted.small', 'Comparer avec :'), ...[null, ...compare].map((c, i) => h('button.chip', {
      class: (c ? picked === i - 1 : picked === null) ? 'active' : '',
      onclick: () => {
        picked = c ? i - 1 : null;
        radar.innerHTML = radarSVG(stats, { color, size: 320, compare: c ? c.stats : null });
        drawChips();
      },
    }, c ? c.label : 'rien')));
  };
  drawChips();
  // Revue débutants (2026-11-30) : le dessin, puis les atouts et défauts ; le radar et les chiffres repliés.
  return h('div.inspect', [
    h('div.inspect-art', { html: shipMarkup(typeId, { condition, age, color, logo, name, laden, seed: seed ?? name, gen: ship?.gen, buildOpts: ship?.opts, look, paint, slot: 'big', room }) }),
    under,
    h('div.inspect-specs', [h('p.blurb', T.blurb), rolesEl(typeId, { age, ship })]),
    fold('inspect-carac', 'Caractéristiques', h('div.inspect-row', [
      h('div', [radar, chips]),
      h('div.inspect-specs', [
        h('div.ship-stats', [
          // Chiffres du navire réel ou commandé (génération, options), sinon ceux du modèle.
          ['Longueur', `${SHIP_ART[typeId].L} m`], ['Capacité', tonnes(ship ? shipDwt(ship) : T.dwt)], ['Vitesse', `${num1(T.speed + (ship ? techKnots(ship) : 0))} nœuds (max ${num1(T.maxSpeed + (ship ? techKnots(ship) : 0))})`],
          ...(T.sail ? [['Énergie', 'le vent']] : ship && isElectric(ship) ? [['Énergie', 'électrique'], ['Batterie', `${num(rangeDays(ship))} jours de mer`]]
            : [['Consommation', `${num1(T.burn * (ship ? techBurn(ship) : 1))} t/jour`], ['Soutes', tonnes(T.tank)]]), ['Tirant d\'eau', `${num1(ship ? shipDraft(ship) : T.draft)} m`],
          ['Équipage', `${T.crew} marins`], ['Cales', T.holds.map((x) => HOLDS[x]).join(', ')],
          ['Âge', `${num1(age)} ans`], ['État', pct(condition)],
        ].map(([k, v]) => h('div.stat', [h('div.stat-label', k), h('div.stat-value', v)]))),
      ]),
    ])),
  ]);
}

// ship : un navire à commander ({ type, gen, opts }) dont la génération et les options changent les chiffres.
export function typeSpecs(T, ship = null) {
  const dwt = ship ? shipDwt(ship) : T.dwt, speed = T.speed + (ship ? techKnots(ship) : 0);
  const burn = T.burn * (ship ? techBurn(ship) : 1), draft = ship ? shipDraft(ship) : T.draft;
  const holds = T.holds.map((x) => HOLDS[x].toLowerCase()).join(', ');
  if (T.sail) return `${tonnes(dwt)} · ${num1(speed)} nœuds en moyenne · à la voile, sans carburant · tirant d'eau ${num1(draft)} m · ${holds}`;
  if (ship && isElectric(ship)) return `${tonnes(dwt)} · ${num1(speed)} nœuds · électrique, ${num(rangeDays(ship))} j d'autonomie · tirant d'eau ${num1(draft)} m · ${holds}`;
  return `${tonnes(dwt)} · ${num1(speed)} nœuds · ${num1(burn)} t/j · tirant d'eau ${num1(draft)} m · ${holds}`;
}

// Séries à superposer au radar de la fiche : le même modèle neuf (navire d'occasion), puis vos navires.
export function compareSets(app, typeId, used) {
  const { state } = app;
  const out = [];
  if (used) out.push({ label: 'le même, neuf', stats: shipStats(typeId) });
  for (const s of shipsOf(state, app.ui.activeCompany).slice(0, 5)) {
    out.push({ label: s.name, stats: shipStats(s.type, { condition: s.condition, age: eco.ageYears(state, s) }) });
  }
  return out;
}

// Un emprunt qui fait passer la dette dans la zone chère (core.loanRate) : dit avant de signer (règle n° 1).
// Ce que la banque prête pour cette somme (act.buyingPower), et ce que ça coûte par jour : un navire, du carburant (ui/panel-ship-sail.js, ui/pump.js).
export const loanLine = (p) => h('div', ['💳 Prêt de ', h('b', money(p.miss)), ` · ≈ ${money(p.interestDay)} d'intérêts par jour`]);
// Du carburant que la caisse ne paie pas en entier : la ligne du prêt, et celle de la dette lourde s'il y fait entrer ; null si la caisse suffit, ou si le crédit ne suffit pas.
export function fuelLoan(state, company, bill) {
  const p = act.buyingPower(state, company, bill);
  return bill > 0 && p.miss && !p.short ? h('div.card-sub', [loanLine(p), p.heavy ? heavyLine() : null]) : null;
}
export const heavyLine = () => h('div.warn-text', `Vous devrez plus de ${pctOf(BANK.near)} de votre plafond : tout votre prêt coûtera ${num(BANK.dear * 100)} points de plus par an.`);

// Bouton d'achat du courtier : comptant ; avec un prêt de la banque (« Emprunter X et acheter ») ;
// ou grisé, avec la somme qui manque même avec le crédit et le temps qu'il faudrait pour la gagner. Ce qu'il vous reste
// après l'achat est dit avant de payer, comme au Négoce (choix du propriétaire 2026-12-28 : le prêt ne couvre que ce qui
// manque, et quatre joueurs sur cinq finissaient sans un sou pour le carburant).
export function purchase(app, price, order = false) {
  const company = app.company();
  const p = act.buyingPower(app.state, company, price);
  const verb = order ? 'Commander' : 'Acheter';
  // `why` : la ligne de la carte (prêt, somme qui manque). `note` : la même pour la fenêtre d'inspection, où l'on décide,
  // avec les frais de grande flotte du navire de plus (ui/fleetcost.js ; sur la liste, la ligne en tête d'onglet les dit une fois).
  const fee = fleetFee(app.state, company.id), heavy = p.heavy && !p.short ? heavyLine() : null;
  const out = (r) => ({ ...r, note: r.why && (fee || heavy) ? h('div.buy-notes', [r.why.cloneNode(true), heavy, fee]) : r.why?.cloneNode(true) || fee });
  const left = h('div', `Après l'achat, il vous reste ${money(company.cash + p.miss - price)}.`);
  if (!p.miss) return out({ ok: true, loan: false, label: verb, dialogLabel: `${verb} · ${money(price)}`, why: h('div.card-sub.buy-why', left) });
  if (!p.short) {
    const label = order ? `Emprunter ${money(p.miss)} et commander` : `Emprunter ${money(p.miss)} et acheter`;
    return out({ ok: true, loan: true, label, dialogLabel: label, why: h('div.card-sub.buy-why.loan', [loanLine(p), left]) });
  }
  const profit = bookTotal(company.lastMonth), months = profit > 0 ? Math.ceil(p.short / profit) : 0;
  return out({ ok: false, label: verb, why: h('div.card-sub.buy-why', ['🔒 Il manque ', h('b', money(p.short)), ' même avec le crédit', months ? h('span.muted', ` · ≈ ${months} mois de bénéfices`) : null]) });
}
// Le pied des fenêtres d'achat : cette note à gauche des boutons, qui ne défilent jamais (dialog({ foot }), ui/dom.js).
export const buyFoot = (note) => h('div.buy-foot', note);
export const resaleEl = (v) => h('div.resale', ['revente ', h('b', money(v))]);
// Trop cher : la somme qui manque, seule (choix du propriétaire, 2026-12-29) ; le temps qu'il faudrait pour la gagner, au survol.
export function shortLock(app, price) {
  const q = act.buyingPower(app.state, app.company(), price), profit = bookTotal(app.company().lastMonth), months = profit > 0 ? Math.ceil(q.short / profit) : 0;
  const el = lockEl(`Il vous manque ${money(q.short)}`);
  el.title = tips(['Trésorerie et crédit compris.', months === 1 ? 'Environ un mois de bénéfices comme le dernier.' : months && months <= 24 ? `≈ ${months} mois de bénéfices comme le dernier.` : null]);
  return el;
}
