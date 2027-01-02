// Entrepôt du port d'attache (sim/depot.js) : sa section sur la page du port d'attache (construire, frais, risques,
// assurance, stock, achats, chargement d'un navire à quai), l'onglet Entrepôt d'un navire à quai chez lui et sa case dans
// l'onglet Négoce (entreposer, charger). Charger se fait partout avec la même touche (demande du propriétaire, 2026-12-31).
import { DEPOT } from '../data/depot.js';
import { GOODS, HOLDS } from '../data/goods.js';
import { PORTS } from '../data/ports.js';
import * as eco from '../sim/economy.js';
import * as dep from '../sim/depot.js';
import { portName, shipsOf } from '../sim/core.js';
import { onOrders } from '../sim/orders.js';
import { crisisTitle } from '../sim/events.js';
import { h, money, tonnes, pctOf, chance, num, bar, confirmBox, payText, date } from './dom.js';
import { gradeEl } from './grade.js';
import { RESPECT_TIP } from './lowrespect.js';
import { embargoLine } from './panel-ship-kit.js';

// Chance par mois → cran de l'échelle à barres (1 à 5) et « environ une fois tous les N ans ».
const level = (monthly) => Math.max(1, Math.min(5, Math.ceil(dep.yearlyChance(monthly) * 10)));
const every = (monthly) => Math.max(1, Math.round(1 / (monthly * 12)));
const oddsTitle = (monthly) => `Environ une fois tous les ${num(every(monthly))} ans`;

// Les trois risques (règle n° 1) : leur fréquence en barres, ce qu'ils coûteraient, et qui les couvre.
function riskRows(state, d) {
  const R = dep.depotRisks(state, d);
  const row = (label, R1, what, amount, cover) => h('div.row', [
    h('span.grow', label),
    gradeEl(level(R1.chance), { title: oddsTitle(R1.chance), cls: level(R1.chance) >= 4 ? 'bad' : level(R1.chance) >= 3 ? 'warn' : '' }),
    h('span.muted.small', what),
    amount ? h('span.muted.small', amount) : null,
    h('span.tag', { class: cover ? 'good' : null }, cover ? 'assurable' : 'non assuré'),
  ]);
  const range = (lo, hi) => (hi > 0 ? `· ${money(lo)} à ${money(hi)}` : null);
  return h('div.list.compact.depot-risks', [
    row(R.theft.shady ? 'Vol (port louche)' : 'Vol', R.theft, `${pctOf(DEPOT.theft.min)} à ${pctOf(DEPOT.theft.max)} du stock`, range(R.theft.lo, R.theft.hi), true),
    row(R.spoil.fragile ? 'Marchandise abîmée (fragile)' : 'Marchandise abîmée', R.spoil, `${pctOf(DEPOT.spoil.min)} à ${pctOf(DEPOT.spoil.max)} d'une marchandise`, range(R.spoil.lo, R.spoil.hi), true),
    row('Bâtiment endommagé', R.damage, `réparations ${money(R.damage.cost)}`, null, false),
  ]);
}

// La touche qui charge un lot sur un navire, sa manutention dessus ; named : le nom du navire aussi (page du port). Chez vous sous
// embargo, charger marque le navire : la ligne ⚖ des autres affaires, devant la touche (propriétaire, 2027-01-02).
function loadKey(app, ship, i, named = false) {
  const { state, ctx } = app, q = dep.loadQuote(state, ship, i);
  const key = h('button.btn.pay.small', { title: `Manutention ${money(q.handling)} · cale ${HOLDS[q.hold].toLowerCase()}`, onclick: () => app.act(() => dep.loadFromDepot(state, ctx, ship.id, i)) },
    payText(named ? `Charger ${tonnes(q.qty)} sur ${ship.name} · ${money(q.handling)}` : `Charger ${tonnes(q.qty)} · ${money(q.handling)}`));
  const line = embargoLine(state, ship, q.cost);
  return line ? h('div.depot-mark', [line, key]) : key;
}
// Navires à quai chez eux, cales vides, qui attendent vos ordres : ceux que la page du port peut charger.
const emptyShips = (state, c, d) => shipsOf(state, c.id).filter((s) => s.port === d.port && s.status === 'port' && !s.busyWhat && !s.cargo && !s.dark && !onOrders(s));

// Page du port d'attache : l'entrepôt, à construire ou à gérer.
export function depotSection(app) {
  const { state } = app;
  const c = app.company();
  const d = dep.depotOf(c);
  const box = h('div.depot', [h('h3', 'Votre entrepôt')]);
  if (!d) {
    const S = DEPOT.sizes[0];
    const draft = { port: c.homePort, size: 1, paid: S.price, insured: false, lots: [] };
    // Une ligne et le bouton (choix du propriétaire, 2026-12-22) : place, frais et risques sont dans la fenêtre, avant de payer.
    box.append(h('p.hint', `Gardez ${tonnes(S.cap)} de marchandises chez vous en attendant un meilleur cours. ${money(S.upkeep)} par mois, plein ou vide.`));
    box.append(h('button.btn.pay.small', { disabled: S.price > c.cash, title: S.price > c.cash ? `Il faut ${money(S.price)} en caisse.` : null, onclick: async () => {
      if (!(await confirmBox(`Construire un entrepôt à ${portName(c.homePort)} ?`, h('div', [
        h('p', `${tonnes(S.cap)} de place. Frais fixes de ${money(S.upkeep)} par mois, plein ou vide, plus ${pctOf(DEPOT.fee)} de la valeur du stock.`),
        h('p', `Pas de périssables. Le stock ne sert pas les appels d'offres de ${portName(c.homePort)}, et une marchandise achetée ici n'y rapporte que son prix.`),
        riskRows(state, draft),
        h('p.small.muted', `Revendu, il rend ${pctOf(DEPOT.resale)} de son prix.`),
      ]), `Construire · ${money(S.price)}`, { pay: true }))) return;
      const r = app.act(() => dep.buildDepot(state, c.id));
      if (r?.ok && r.note) app.handleNotes([r.note]);
    } }, payText(`Construire · ${money(S.price)}`)));
    return box;
  }
  // Place, frais du mois, assurance.
  const used = dep.depotUsed(d), cap = dep.depotCap(d), cost = dep.monthlyCost(state, d);
  box.append(h('div.kv', [h('span.kv-label', 'Place'), h('span.kv-value', `${tonnes(used)} / ${tonnes(cap)}`)]));
  box.append(bar(used / cap, { invert: true, good: 0.7, warn: 0.15, label: `${tonnes(dep.depotFree(d))} libres` }));
  box.append(h('div.kv', { title: `Frais fixes ${money(cost.upkeep)} · stockage ${money(cost.fee)} · assurance ${money(cost.insurance)}` }, [h('span.kv-label', 'Frais du mois'), h('span.kv-value', money(cost.total))]));
  box.append(h('div.kv', [h('span.kv-label', 'Valeur du stock'), h('span.kv-value', money(dep.stockValue(state, d)))]));
  box.append(h('div.inline', [
    h('button.chip', {
      class: d.insured ? 'on' : '', 'aria-pressed': String(d.insured),
      title: `L'assurance rembourse les vols et les marchandises abîmées, moins ${pctOf(DEPOT.excess)} de franchise. Pas le bâtiment.`,
      onclick: () => { dep.setDepotInsurance(state, c.id, !d.insured); app.refresh(); },
    }, d.insured ? `✓ Stock assuré · ${chance(DEPOT.insurance)} par mois` : `Assurer le stock · ${chance(DEPOT.insurance)} par mois`),
  ]));
  box.append(riskRows(state, d));
  // Le stock, lot par lot ; sous chacun, une touche par navire à quai qui peut le charger.
  const empty = emptyShips(state, c, d);
  box.append(h('h3', 'En stock'));
  if (d.lots.length && !empty.length) box.append(h('p.hint', `Pour charger : un navire à quai à ${portName(d.port)}, cales vides.`));
  if (!d.lots.length) box.append(h('p.muted', 'Vide. Achetez ci-dessous, ou déchargez un navire depuis son onglet Entrepôt.'));
  else box.append(h('div.list.compact', d.lots.map((l, i) => {
    const q = dep.quoteDepotSale(state, c, i);
    const G = GOODS[l.good], takers = empty.filter((s) => !dep.loadWhy(state, s, i));
    return h('div.row.depot-lot', [
      h('span.goods-icon', G.icon),
      h('span.grow', [h('b', G.name), h('span.muted.small', ` ${tonnes(l.qty)} · payé ${money(l.cost / l.qty)}/t`), l.from !== d.port ? h('span.muted.small', ` · de ${portName(l.from)}`) : null]),
      q.buyBack ? h('span.tag', { title: 'Achetée ici : reprise au plus au prix payé. Le bénéfice se fait dans un autre port.' }, 'achetée ici') : null,
      q.lost ? h('span.tag.warn', { title: RESPECT_TIP }, `★ ${money(-q.lost)}`) : null, // mauvaise réputation
      h('span', { class: q.profit >= 0 ? 'pos' : 'neg' }, money(q.profit, true)),
      h('button.btn.small.danger', { onclick: async () => {
        if (q.profit < 0 && !(await confirmBox('Vendre à perte ?', `Vous perdrez ${money(-q.profit)} sur ce stock.`, 'Vendre'))) return;
        app.act(() => dep.sellFromDepot(state, c.id, i), { sound: 'cash' });
      } }, `Vendre · ${money(q.net)}`),
      empty.length ? h('div.depot-load', takers.length ? takers.map((s) => loadKey(app, s, i, true)) : h('span.muted.small', 'Aucun navire vide à quai ne peut charger ce produit.')) : null,
    ]);
  })));
  // Acheter ici, droit dans l'entrepôt.
  const goods = Object.keys(PORTS[d.port].exp).filter((g) => dep.storable(g));
  if (goods.length) {
    box.append(h('h3', 'Acheter pour le stock'));
    box.append(h('div.list.compact', goods.map((g) => {
      const G = GOODS[g], why = dep.depotBuyWhy(state, c, g), max = dep.depotBuyMax(state, c, g);
      const sizes = [...new Set([1000, 10000, max].filter((q) => q >= 100 && q <= max))];
      const chips = why ? [h('span.muted.small', why)] : sizes.map((q) => {
        const quote = dep.quoteDepotBuy(state, c, g, q);
        return h('button.btn.pay.small', { disabled: quote.total > c.cash, title: `Acheter ${tonnes(q)} · ${money(quote.total)}, manutention comprise`, onclick: () => app.act(() => dep.buyIntoDepot(state, c.id, g, q)) }, payText(`${tonnes(q)} · ${money(quote.total)}`));
      });
      const wild = eco.shakenOf(state, g); // un prix instable (une crise du monde) : dit avant d'acheter, comme sur un navire
      return h('div.row', [h('span.goods-icon', G.icon), h('span.grow', [h('b', G.name), h('span.muted.small', ` ${money(eco.buyPrice(state, d.port, g))}/t`)]),
        wild ? h('span.tag.warn', { title: `${crisisTitle(wild.why)} jusqu'au ${date(wild.until, true)} : ce prix bouge ${eco.SHAKEN.k} fois plus que d'habitude.` }, 'prix instable') : null, ...chips]);
    })));
  }
  // Agrandir, revendre.
  const next = DEPOT.sizes[d.size];
  box.append(h('div.inline', [
    next ? h('button.btn.pay.small', { disabled: next.price > c.cash, onclick: async () => {
      if (await confirmBox('Agrandir l\'entrepôt ?', `${tonnes(next.cap)} de place ; frais fixes de ${money(next.upkeep)} par mois au lieu de ${money(dep.depotUpkeep(d))}.`, `Agrandir · ${money(next.price)}`, { pay: true })) app.act(() => dep.enlargeDepot(state, c.id));
    } }, payText(`Agrandir à ${tonnes(next.cap)} · ${money(next.price)}`)) : null,
    h('button.btn.small.danger', { disabled: d.lots.length > 0, title: d.lots.length ? 'Videz d\'abord l\'entrepôt.' : null, onclick: async () => {
      if (await confirmBox('Vendre l\'entrepôt ?', `Vous récupérez ${money(dep.depotResale(d))}, la moitié de ce qu'il a coûté.`, 'Vendre')) app.act(() => dep.sellDepot(state, c.id), { sound: 'cash' });
    } }, `Vendre l'entrepôt · ${money(dep.depotResale(d))}`),
  ]));
  return box;
}

// L'entrepôt, si ce navire est à quai devant.
const depotHere = (state, ship) => { const d = dep.depotOf(state.companies[ship.owner]); return d && ship.port === d.port ? d : null; };
// Onglet Négoce et onglet Entrepôt d'un navire à quai à son port d'attache, quand il y a un entrepôt : entreposer sa
// cargaison, ou charger un lot du stock (cales vides).
export function depotShipBox(app, ship) {
  const { state, ctx } = app;
  const d = depotHere(state, ship);
  if (!d) return null;
  if (ship.cargo) {
    if (ship.cargo.contractId) return null;
    const why = dep.storeWhy(state, ship);
    const q = why ? null : dep.storeQuote(state, ship);
    return h('div.card', [
      h('div.card-main', [
        h('div.card-title', 'Entrepôt'),
        h('div.card-sub', `${tonnes(dep.depotFree(d))} de place libre.`),
        why ? h('div.card-why', why) : q.whole ? null : h('div.card-sub', `Place pour ${tonnes(q.qty)} : le reste reste à bord.`),
      ]),
      h('div.card-side', why ? [] : [h('button.btn.pay.small', { onclick: () => app.act(() => dep.storeCargo(state, ctx, ship.id)) }, payText(`Mettre en entrepôt · ${money(q.handling)}`))]),
    ]);
  }
  if (!d.lots.length) return null;
  return h('div.card', [
    h('div.card-main', [
      h('div.card-title', 'Charger depuis l\'entrepôt'),
      h('div.list.compact', d.lots.map((l, i) => {
        const why = dep.loadWhy(state, ship, i);
        return h('div.row.depot-lot', [
          h('span.goods-icon', GOODS[l.good].icon),
          h('span.grow', [h('b', GOODS[l.good].name), h('span.muted.small', ` ${tonnes(l.qty)}`)]),
          why ? h('span.muted.small', why) : loadKey(app, ship, i),
        ]);
      })),
      h('div.card-sub.muted', 'Sortie de l\'entrepôt, la cargaison ne sert pas les appels d\'offres d\'ici.'),
    ]),
  ]);
}

// L'onglet Entrepôt de la fiche (ui/panel-ship.js) : là où est l'entrepôt, seulement ; grisé tant que les cales portent un
// contrat ou une cargaison noire.
export function depotTabDef(app, ship) {
  const d = depotHere(app.state, ship);
  if (!d) return null;
  const full = ship.cargo?.contractId || ship.dark ? 'Videz d\'abord les cales.' : null;
  return ['entrepot', 'Entrepôt', () => h('div', [
    full ? h('p.muted', full) : depotShipBox(app, ship) || h('p.muted', 'Votre entrepôt est vide.'),
    h('div.inline', h('button.btn.small', { onclick: () => app.open('port', d.port, null, { focus: 'depot' }) }, 'Voir l\'entrepôt')),
  ]), full ? { off: true, title: full } : null];
}
