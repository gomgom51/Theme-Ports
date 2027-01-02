// Fiche d'un navire, onglet Négoce : acheter une cargaison à son compte et la revendre, lots douteux, prêt sur cargaison.
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { boxLeft, cargoLoans, contractById, creditLimit, creditRoom, heavyDebt, loanRate, LOAN_FEE, loanOwedAt, portName } from '../sim/core.js';
import { familyDiscount, gradeBonus } from '../sim/home.js';
import { partnerCut } from '../sim/mafia.js';
import { orderK } from '../sim/order.js';
import { piracyNow } from '../sim/piracy.js';
import { isEmbargoed } from '../sim/shady.js';
import { isElectric, shipDwt, tankOf } from '../sim/tech.js';
import {
  buyableStock, buysHere, cargoUnitNow, DUBIOUS, dubiousAt, dubiousRisk, dubiousSellable, dubiousStory, FINANCE, financedShare, lenderTerms, loanQuote,
  lotAt, priceSwing, quoteSellNow, tenderRoom, tenderSeen, tradeVerdict,
} from '../sim/trade.js';
import { briscardsUnlocked } from '../sim/crew.js';
import { GOODS, HOLDS, OIL_GOODS } from '../data/goods.js';
import { PORT_IDS, PORTS } from '../data/ports.js';
import { gangName } from '../data/sanctions.js';
import { SHIP_TYPES } from '../data/ships.js';
import { feedsGranary } from '../sim/trident/grainprice.js';
import { depotShipBox } from './depot.js';
import { confirmBox, date, days, dialog, h, money, num, numMax1, payText, pct, tonnes } from './dom.js';
import { cashQuip } from './eggs.js';
import { flagEl } from './flags.js';
import { feelsTrend, trendReason, trendTag } from './intel.js';
import { maxBlock, maxCall } from './maxcall.js';
import { respectLine, respectReason } from './lowrespect.js';
import { gangCutLine, partnerLine, partnerReason, partnerTag } from './mafia.js';
import { stat } from './panel-kit.js';
import { EMBARGO_TAG, embargoFilter, embargoLine, embargoOk, embargoRisk, pirateReason, pressRoute, shakenOk, shakenRisk, shortCash, tripCash, tripEstimate } from './panel-ship-kit.js';
import { gradeTag, virtueSign } from './panel-ship-tags.js';
import { piracyLine } from './piracy.js';
import { routeChip } from './route.js';
import { grainPaid, receivedTip, saleReceipt, saleReceiptOn } from './salereceipt.js';
import { riskWords } from './shady.js';
import { heavyLine } from './shipbuy.js';
import { but, lockEl, pro, reasonsEl, risk } from './tile.js';

// ---------- Négoce ----------
// Les ventes estimées sont au cours d'aujourd'hui (sim/trade.js quoteSellNow) : le hasard le fera bouger d'ici
// l'arrivée, d'environ ±priceSwing (dit avant d'acheter, règle n° 1). La tendance n'est sentie que par les vieux
// briscards au niveau 3 (ui/intel.js trendTag).
const swingPct = (state, g, nDays) => Math.max(1, Math.round(priceSwing(state, g, nDays) * 100));
function swingHint(state, ship, g) {
  const flair = briscardsUnlocked(ship), record = !flair && feelsTrend(state, ship);
  return h('p.hint.small', [`Cours d'aujourd'hui : il peut bouger d'environ ±${swingPct(state, g, 30)} % en un mois de mer.`, flair || record ? ' ' : null,
    flair ? h('span', 'Vos vieux briscards en sentent la tendance (▲ ▼).') : record ? h('span', 'Votre record « Tout ce qui flotte » en montre la tendance (▲ ▼).') : null]);
}
// Flair à la suite d'une ligne : [' ', tag] ou rien.
function trendAfter(state, ship, p, g, qty, nDays, words = false) {
  const t = trendTag(state, ship, p, g, qty, nDays, words);
  return t ? [' ', t] : [];
}
// Le grenier vide de Grace (sim/trident/granary.js) : ce port compte, à côté de son nom partout où l'on choisit où vendre du grain.
// Il paie un prix fixe, sans bénéfice (sim/trident/grainprice.js) : le résultat y est de zéro, quel que soit le navire.
const grainTag = (state, port, good) => (feedsGranary(state, port, good) ? h('span.tag.good', { title: 'Le grenier vide : le grain que vous vendez ici compte pour le trident.' }, '🔱 grenier') : null);
export function tradeTab(app, ship) {
  const { state, ctx } = app;
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const here = ship.port;
  if (ship.cargo?.contractId) {
    const c = contractById(state, ship.cargo.contractId);
    return h('p.muted', `Cargaison sous contrat, attendue à ${portName(c?.to)} : pas de négoce possible.`);
  }
  const box = h('div');
  // Marchandise préparée pour un appel d'offres (vieux briscards, ui/intel.js prepFocus) : en tête au port d'achat,
  // oubliée une fois la cargaison achetée.
  const focus = app.form.tradeFocus?.[ship.id];
  if (ship.cargo && focus) delete app.form.tradeFocus[ship.id];
  if (ship.cargo) {
    const G = GOODS[ship.cargo.good];
    const q = act.quoteSale(state, ship);
    const dub = q.dubious; // marchandise louche (lot louche) : où la vendre, et le risque ici
    const loan = ship.cargo.loan, mark = q.possible ? q.net + (q.gang?.taken || 0) : 0; // mark : la vente entière, ce qu'elle ajoute à la valeur marquée
    box.append(h('div.card.highlight', [
      h('div.card-main', [
        h('div.card-title', [h('span.good-icon', G.icon), `${G.name} — ${tonnes(ship.cargo.qty)} à bord`, ship.cargo.grade ? gradeTag(G, ship.cargo.grade) : null]),
        ship.cargo.damage > 0.005 ? h('div.card-why', `${pct(ship.cargo.damage * 100)} de la cargaison est perdue ou avariée : elle se vendra d'autant moins.`) : null,
        dub ? dubiousCargoLine(ship, dub) : null,
        // Prix d'achat, prix de vente ici et résultat, côte à côte.
        h('div.ship-stats.sale-compare', [
          stat('Acheté', `${money(ship.cargo.cost / ship.cargo.qty)}/t`, h('div.stat-sub', `${money(ship.cargo.cost)}${ship.cargo.boughtAt ? ' · ' + portName(ship.cargo.boughtAt) : ''}`)),
          q.possible ? stat('Vente ici', `${money(q.net / ship.cargo.qty)}/t`, h('div.stat-sub', `${money(q.net)} net, manutention déduite`)) : null,
          q.possible ? stat('Résultat', h('span', { class: q.profit >= 0 ? 'pos' : 'neg' }, `${money(q.profit, true)}`), h('div.stat-sub', q.profit >= 0 ? `bénéfice de ${pct(q.profit / ship.cargo.cost * 100)}` : `perte de ${pct(-q.profit / ship.cargo.cost * 100)}`)) : null,
        ]),
        q.possible && dub?.sellable !== false ? embargoLine(state, ship, mark) : null,
        q.possible && q.tender ? h('div.card-sub', [h('span.tag.good', '📣 appel d\'offres'), ` ${tonnes(q.tender.qty)} payées ${money(q.tender.tender.unit)}/t ici, le reste au cours.`]) : null,
        q.possible && q.fixed ? h('div.card-sub', [grainTag(state, here, ship.cargo.good), ' ', h('span', grainPaid(q))]) : null,
        q.possible && q.cut ? respectLine(company, ship.cargo.boughtAt, here, { lost: q.lost }) : null, // mauvaise réputation (ui/lowrespect.js)
        // Le gang de la ville (sim/mafia.js PARTNER) : sa part sur cette vente, ou les ventes qu'il a déjà vues.
        q.possible ? gangCutLine(state, ship, q) : null,
        q.possible && q.gang?.kind !== 'racket' ? partnerLine(state, company, here) : null,
        // Chargée dans ce port : reprise au plus au prix payé (une erreur d'achat se défait, sans gain).
        q.possible && q.buyBack ? h('div.card-sub', [h('span.tag', 'chargée ici'), ' Reprise au plus au prix payé : le bénéfice se fait dans un autre port.']) : null,
        q.possible && q.fromDepot && !q.buyBack ? h('div.card-sub', [h('span.tag', 'sortie de l\'entrepôt'), ' Pas d\'appel d\'offres ici : un navire doit les livrer d\'ailleurs.']) : null,
        loan ? h('div.card-sub', [
          h('span.tag', 'prêt'),
          ` ${money(loan.amount)} prêtés par ${portName(loan.lender)} à ${pct(loan.rate * 100)}/an : remboursés à la vente.`, ' ',
          h('span', { title: shortTip() }, loanCostText(q.loan)),
          ` À vendre avant le ${date(loan.due, true)}, sinon le prêt devient une dette bancaire (+${pct(FINANCE.lateFee * 100)}).`,
          loan.dest ? ` Promis à ${portName(loan.dest)} : vendre ailleurs coûte ${pct(FINANCE.destFee * 100)} du prêt.` : null,
        ]) : null,
        q.possible ? null : h('div.card-why', `${portName(here)} ne peut pas décharger ce type de cargaison.`),
        ship.cargo.floor ? h('div.card-sub', ship.cargo.floor.until >= state.t
          ? [h('span.tag.good', 'prix garanti'), ` À ${portName(ship.cargo.floor.port)} : au moins ${money(ship.cargo.floor.unit)}/t si vous y vendez avant le ${date(ship.cargo.floor.until, true)}.`]
          : `La garantie de prix à ${portName(ship.cargo.floor.port)} a expiré.`) : null,
      ]),
      h('div.card-side', [q.possible && dub?.sellable !== false ? h(`button.btn.small.${q.profit >= 0 ? 'primary' : 'danger'}`, { title: receivedTip(q), onclick: async () => {
        // Déjà dit et accepté à l'achat de cette cargaison, pour cette ville (buyDialog) : pas deux fois.
        if (app.form.embargoSaid?.get(ship.cargo) !== here && !(await embargoOk(app, ship, here, mark, q.profit, 'une fois la cargaison payée'))) return;
        // Bilan du négoce (ui/salereceipt.js) : la fenêtre remplace la confirmation de vente à perte, et la caisse
        // sonne avec « Vendre » dans la fenêtre. Papiers réécrits face à la douane : la fenêtre de la douane d'abord.
        const verdict = dub?.risk > 0 || !saleReceiptOn() ? null : tradeVerdict(state, ship, q);
        if (verdict) {
          if (await saleReceipt(app, ship, q, verdict) && app.act(() => act.sellCargo(state, ctx, ship.id), { sound: 'cash' })?.ok) cashQuip(app, ship);
          return;
        }
        if (q.profit < 0 && !(await confirmBox('Vendre à perte ?', `Vous perdrez ${money(-q.profit)} sur cette cargaison.`, 'Vendre'))) return;
        if (dub?.risk > 0) return sellDubiousFlow(app, ship, q);
        if (app.act(() => act.sellCargo(state, ctx, ship.id), { sound: 'cash' })?.ok) cashQuip(app, ship);
      } }, `Vendre ici · ${money(q.received)}`) : null]),
    ]));
    const depotBox = depotShipBox(app, ship); // entrepôt du port d'attache (ui/depot.js)
    if (depotBox) box.append(depotBox);
    // Meilleurs débouchés (appels d'offres compris, intérêts du prêt déduits).
    const outlets = [];
    const sound = ship.cargo.qty * (1 - (ship.cargo.damage || 0));
    for (const p of PORT_IDS) {
      if (p === here || !eco.portHandles(p, ship.cargo.hold) || !eco.fitsPort(p, ship)) continue;
      if (dub && !dubiousSellable(state, ship.cargo, p)) continue; // sans papiers : ports louches seulement
      if (app.form.noEmbargo && isEmbargoed(p)) continue; // filtre « Sans ports sous embargo »
      const fixed = act.grainDeal(state, ctx, ship, p, ship.cargo); // un port du grenier vide : son prix, manutention comprise
      const est = fixed == null ? tripEstimate(app, ship, p, T.speed) : tripEstimate(app, ship, p, T.speed, ship.cargo.qty, ship.cargo.hold);
      if (est.error || !est.nm) continue;
      const fq = quoteSellNow(state, p, ship.cargo.good, sound, est.totalDays, ship.id, undefined, fixed);
      const fl = ship.cargo.floor, floorOk = fl && fl.port === p && state.t + est.totalDays * 24 <= fl.until;
      const unit = floorOk ? Math.max(fq.avg, fl.unit) : fq.avg;
      const sale = unit * sound - ship.cargo.qty * eco.HANDLING_COST[ship.cargo.hold];
      const fin = loan ? loanOwedAt(loan, state.t + est.totalDays * 24) - loan.amount + (loan.dest && loan.dest !== p ? loan.amount * FINANCE.destFee : 0) : 0;
      const gang = partnerCut(state, company, p, sale - ship.cargo.cost - fin); // la part du gang de la ville (sim/mafia.js PARTNER)
      outlets.push({ p, net: Math.round(sale - est.cost - ship.cargo.cost - fin - gang), est, unit, floorOk, tender: fq.tenderQty, qty: sound });
    }
    outlets.sort((a, b) => b.net - a.net);
    box.append(h('h3', 'Meilleurs débouchés (après frais de voyage, au cours d\'aujourd\'hui)'));
    box.append(swingHint(state, ship, ship.cargo.good));
    const lowRep = q.cut || dub ? null : respectLine(company, ship.cargo.boughtAt, null); // déjà dite sur la carte si l'on peut vendre ici
    if (lowRep) box.append(lowRep);
    box.append(embargoFilter(app));
    // Les six meilleurs, et les ports du grenier vide qui manqueraient à la liste.
    const listed = [...outlets.slice(0, 6), ...outlets.slice(6).filter((o) => feedsGranary(state, o.p, ship.cargo.good))];
    box.append(h('div.list.compact', listed.map((o) => pressRoute(app, h('div.row', { onmouseenter: () => app.hoverRoute(o.est.route || null), onmouseleave: () => app.hoverRoute(null) }, [
      h('span.grow', [portName(o.p), feedsGranary(state, o.p, ship.cargo.good) ? [' ', grainTag(state, o.p, ship.cargo.good)] : null, isEmbargoed(o.p) ? [' ', EMBARGO_TAG()] : null, partnerTag(state, company, o.p) ? [' ', partnerTag(state, company, o.p)] : null, o.tender ? [' ', h('span.tag.good', { title: `Appel d'offres : ${tonnes(o.tender)} payées au prix promis.` }, '📣')] : null].flat().filter(Boolean)),
      h('span.muted', `${money(o.unit)}/t · ${days(o.est.totalDays)}`),
      o.floorOk ? null : trendTag(state, ship, o.p, ship.cargo.good, o.qty, o.est.totalDays),
      o.floorOk ? h('span.tag.good', 'garanti') : null,
      dub?.kind === 'papers' && dubiousRisk(o.p) > 0 ? h('span.tag.warn', { title: 'Papiers réécrits : la douane peut découvrir la fraude à la vente.' }, `douane : ${riskWords(dubiousRisk(o.p), ship.crew || 0)}`) : null,
      h('b', { class: o.net >= 0 ? 'pos' : 'neg' }, money(o.net, true)),
      h('button.btn.small.ghost', { onclick: () => app.sailTo(ship, o.p) }, 'Y aller'),
    ]), () => o.est.route || null))));
    return box;
  }

  // Lot louche du gang local : deux façons de l'acheter, chacune avec ce qu'elle implique.
  for (const l of dubiousAt(state, here)) {
    const hold = eco.holdFor(ship.type, l.good);
    if (hold && eco.portHandles(here, hold)) box.append(dubiousBuyCard(app, ship, l, hold));
  }
  const depotBox = depotShipBox(app, ship); // entrepôt du port d'attache : charger un lot du stock
  if (depotBox) box.append(depotBox);
  const goods = Object.keys(PORTS[here].exp).filter((g) => eco.holdFor(ship.type, g) && eco.portHandles(here, eco.holdFor(ship.type, g)));
  const focusGood = focus && focus.port === here && goods.includes(focus.good) ? focus.good : null;
  if (focusGood) goods.sort((a, b) => (b === focusGood) - (a === focusGood));
  if (!goods.length) {
    box.append(h('p.muted', `${portName(here)} n'exporte rien que ce navire puisse charger (${T.holds.map((x) => HOLDS[x].toLowerCase()).join(', ')}).`));
    return box;
  }
  box.append(h('p.hint', { title: 'Achetez une cargaison ici et revendez-la plus cher ailleurs. Les estimations sont au cours d\'aujourd\'hui : il bougera pendant le voyage, c\'est le risque, et la chance, du négoce. Un équipage de vieux briscards sent la tendance (▲ plus haut, ▼ plus bas à l\'arrivée). Les appels d\'offres des villes (📣) paient un prix fixé d\'avance au premier arrivé ; un lot soldé (💰) se vend sous le cours, au premier arrivé aussi. Pas assez de trésorerie ? Les négociants ou les acheteurs avancent une part de la cargaison.' }, 'Achetez ici, revendez plus cher ailleurs, au cours d\'aujourd\'hui : il peut encore bouger. 📣 prix fixé, 💰 sous le cours, prêts possibles.'));
  box.append(embargoFilter(app));
  for (const g of goods) {
    const G = GOODS[g];
    const hold = eco.holdFor(ship.type, g);
    const fd = familyDiscount(state.companies[ship.owner], here); // famille d'abord : 5 % moins cher chez soi
    const unit = eco.buyPrice(state, here, g) * (1 - fd);
    const stock = buyableStock(state, here, g, company); // lot soldé compris (acheté en premier, à son prix)
    const lot = lotAt(state, here, g, company);
    const full = Math.floor(Math.min(shipDwt(ship), stock) / 100) * 100;
    // Meilleures destinations pour une cale pleine (appels d'offres compris).
    const dests = [];
    for (const p of PORT_IDS) {
      if (p === here || !buysHere(state, p, g) || !eco.fitsPort(p, ship) || !eco.portHandles(p, hold)) continue;
      if (app.form.noEmbargo && isEmbargoed(p)) continue; // filtre « Sans ports sous embargo »
      const qty = Math.max(100, full);
      const est = tripEstimate(app, ship, p, T.speed, qty, hold);
      if (est.error || !est.nm) continue;
      const buy = act.quoteBuy(state, ship, g, qty).total;
      const fq = quoteSellNow(state, p, g, qty, est.totalDays, ship.id, undefined, act.grainDeal(state, ctx, ship, p, { good: g, qty, hold, cost: buy }));
      const sell = fq.total - qty * eco.HANDLING_COST[hold];
      dests.push({ p, net: Math.round(sell - buy - est.cost - partnerCut(state, company, p, sell - buy)), unit: fq.avg, est, qty, tender: fq.tender, fixed: fq.fixed });
    }
    dests.sort((a, b) => b.net - a.net);
    const openTenders = (state.tenders || []).filter((t) => t.good === g && t.left > 0 && t.until > state.t && tenderSeen(state, t, company));
    const tender = (g === focusGood && openTenders.find((t) => t.port === focus.to)) || openTenders[0]; // celui pour lequel on l'a préparé d'abord
    box.append(h(g === focusGood ? 'div.card.highlight' : 'div.card', [
      h('div.card-main', [
        h('div.card-title', [h('span.good-icon', G.icon), G.name, h('span.price-inline', { title: `Stock disponible : ${tonnes(stock)} · cours mondial ${money(G.price * state.market.world[g])}/t` }, `acheté ${money(unit)}/t`), fd ? h('span.tag.good', { title: 'Famille d\'abord : vos achats de marchandises coûtent 5 % de moins à votre port d\'attache.' }, '♥ −5 % chez vous') : null, gradeBonus(company, here, g) ? gradeTag(G, gradeBonus(company, here, g)) : null]),
        tender ? h('div.card-sub', [h('span.tag.good', '📣 appel d\'offres'), ` ${portName(tender.port)} achète à ${money(tender.unit)}/t jusqu'au ${date(tender.until, true)} (${tonnes(tenderRoom(tender, ship.id))} encore libres).`]) : null,
        lot ? h('div.card-sub', [h('span.tag.good', '💰 lot soldé'), ` ${tonnes(lot.left)} à ${money(lot.unit)}/t jusqu'au ${date(lot.until, true)}, achetées en premier (le reste au cours).`]) : null,
        dests.length ? null : h('div.card-why', 'Aucun port importateur accessible avec ce navire.'),
        full >= 100 && dests.length ? tradeSlider(app, ship, g, full, dests) : null,
        full < 100 ? h('div.card-why', 'Stock épuisé, revenez plus tard.') : null,
      ]),
    ]));
  }
  return box;
}

// Lot louche (sim/trade.js DUBIOUS), acheté comptant, cales vides : tel quel (ne se revend que dans un port
// louche) ou avec des papiers réécrits (plus cher, se vend partout, au risque de la douane). Le risque de la
// douane, de la plus laxiste à la plus stricte, et la sanction sont dits avant l'achat (règle n° 1).
function dubiousBuyCard(app, ship, l, hold) {
  const { state, ctx } = app;
  const G = GOODS[l.good];
  const company = state.companies[ship.owner];
  const qty = Math.floor(Math.min(SHIP_TYPES[ship.type].dwt, l.left) / 100) * 100;
  const handling = qty * (eco.HANDLING_COST[hold] || 0);
  const price = (papers) => Math.round(qty * l.unit * (papers ? 1 + DUBIOUS.papers : 1) + handling);
  const crewLv = ship.crew || 0, cash = Math.min(company.cash, boxLeft(ship) ?? Infinity); // un navire prêté : la caisse du bord
  const market = eco.buyPrice(state, l.port, l.good), under = Math.max(0, Math.round((1 - l.unit / market) * 100));
  const buy = async (papers) => {
    const text = papers
      ? `${tonnes(qty)} de ${G.name.toLowerCase()} pour ${money(price(true))}, avec des papiers réécrits : vendables partout, mais hors des ports louches la douane peut découvrir la fraude.`
      : `${tonnes(qty)} de ${G.name.toLowerCase()} pour ${money(price(false))}, sans papiers : vendables seulement dans un port louche.`;
    if (!(await confirmBox('Acheter ce lot louche ?', text, `Acheter · ${money(price(papers))}`, { pay: true }))) return;
    app.act(() => act.buyDubious(state, ctx, ship.id, l.id, papers), { sound: 'pay' });
  };
  const btn = (papers, label) => h('button.btn.pay.small', { disabled: price(papers) > cash || qty < 100, title: price(papers) > cash ? `Payé comptant : il faut ${money(price(papers))} en caisse.` : null, onclick: () => buy(papers) }, payText(`${label} · ${money(price(papers))}`));
  return h('div.card.dubious-lot', [
    h('div.card-main', [
      h('div.card-title', [h('span.good-icon', G.icon), G.name, h('span.price-inline', `acheté ${money(l.unit)}/t`), h('span.tag.warn', '🕴 lot louche')]),
      reasonsEl([
        pro(`${under} % sous le cours`, `Cours ici : ${money(market)}/t.`),
        risk('–', 'Tel quel : ne se revend que dans un port louche'),
        risk('–', `Papiers réécrits (+${pct(DUBIOUS.papers * 100)}) : se vend partout, risque à la douane ${riskWords(DUBIOUS.check * 0.08, crewLv)} à ${riskWords(DUBIOUS.check * 0.35, crewLv)}`, 'Hors des ports louches, la douane peut découvrir la fraude à la vente : du plus laxiste au plus strict.'),
        risk('⚠', `Pris : marchandise saisie, amende de la moitié de sa valeur, 🤝 −${DUBIOUS.trust}, 💚 −${DUBIOUS.virtue}`),
        isEmbargoed(l.port) ? embargoRisk(state, ship, price(false), true) : null,
      ]),
      h('div.card-facts', { title: `À ${portName(l.port)}, ${dubiousStory(l)}.` }, `${tonnes(l.left)} à vendre · jusqu'au ${date(l.until, true)}`),
      price(false) > cash ? lockEl(`Il manque ${money(price(false) - cash)} (payé comptant)`) : null,
    ]),
    h('div.card-side', [btn(false, 'Tel quel'), btn(true, 'Papiers réécrits')]),
  ]);
}
// Marchandise louche à bord : où elle se vend, et le risque de la douane ici.
function dubiousCargoLine(ship, dub) {
  if (dub.kind === 'raw') return h('div.card-why', [h('span.tag.warn', '🕴 sans papiers'), dub.sellable ? ' Port louche : personne ne pose de questions.' : ' Invendable ici : seulement dans un port louche.']);
  return h('div.card-sub', [h('span.tag.warn', '🕴 papiers réécrits'), dub.risk > 0
    ? ` Douane ici : ${riskWords(dub.risk, ship.crew || 0)} · prise : saisie, amende ${money(dub.fine)}, 🤝 −${DUBIOUS.trust}, 💚 −${DUBIOUS.virtue} · aucun risque en port louche`
    : ' Port louche : personne ne pose de questions.']);
}
// Vendre des papiers réécrits hors d'un port louche : la douane, dite avant de se décider.
async function sellDubiousFlow(app, ship, q) {
  const { state, ctx } = app;
  const dub = q.dubious;
  const ok = await confirmBox('Passer la douane ?', `Risque que la douane découvre les papiers réécrits : ${riskWords(dub.risk, ship.crew || 0)}. Si elle les découvre : marchandise saisie, amende de ${money(dub.fine)}, 🤝 −${DUBIOUS.trust}, 💚 −${DUBIOUS.virtue}. Aucun risque dans un port louche.`, 'Vendre');
  if (!ok) return;
  const r = app.act(() => app.withRng((rng) => act.sellDubious(state, ctx, rng, ship.id)), { sound: (res) => (res.caught ? 'stamp' : 'cash') });
  if (r?.caught) app.toast(r.msg, { kind: 'bad' });
}
// Ce que coûte un prêt sur cargaison (sim/core.js LOAN_FEE), toujours en deux morceaux : les intérêts, et les frais de prêt court.
const shortTip = () => `Frais de prêt court : ${num(LOAN_FEE.share * 100)} % du prêt s'il est remboursé tout de suite, un peu moins chaque jour, plus rien au bout de ${LOAN_FEE.days} jours. Sur quelques jours, les intérêts ne paient pas les prêteurs. Une reprise au port de chargement n'en paie pas.`;
const tripLoanText = (l) => (l.short > 0 ? `Pour ce voyage, environ ${money(l.interest)} d'intérêts et ${money(l.short)} de frais de prêt court. Remboursé à la vente.` : `Pour ce voyage, environ ${money(l.interest)} d'intérêts, sans frais de prêt court. Remboursé à la vente.`);
const loanCostText = (l) => (l.short > 0 ? `À ce jour : ${money(l.interest)} d'intérêts et ${money(l.short)} de frais de prêt court.` : `À ce jour : ${money(l.interest)} d'intérêts, sans frais de prêt court.`);
// Ce que les derniers achats et ventes ont laissé sur les deux prix d'un négoce (sim/economy.js TRADE_MARK), dès 1 % : en
// orange s'il joue contre vous (acheter plus cher, vendre moins cher), en vert sinon.
function marksLine(state, from, to, g) {
  const tags = [[from, -1], [to, 1]].map(([p, side]) => [p, side, eco.tradeMark(state, p, g)]).filter(([, , m]) => Math.abs(m) >= 0.01)
    .flatMap(([p, side, m]) => [' ', h(`span.tag.${m * side > 0 ? 'good' : 'warn'}`, m > 0 ? `${portName(p)} +${numMax1(m * 100)} %` : `${portName(p)} −${numMax1(-m * 100)} %`)]);
  if (!tags.length) return null;
  return h('div.card-sub', { title: `Chaque achat fait monter le prix d'un port, chaque vente le fait baisser, les vôtres comme ceux de vos concurrents. La trace s'efface peu à peu : la moitié en ${Math.round(eco.TRADE_MARK.days * Math.LN2)} jours environ.` },
    [h('span', 'Trace des derniers échanges sur les prix :'), ...tags, ' ', h('span', 'Déjà compté.')]);
}
// Quantité à acheter : un curseur jusqu'à la cale pleine (ou au stock). La barre montre jusqu'où vont votre
// trésorerie, un prêt sur cargaison puis votre banque ; le bénéfice à la meilleure destination suit le curseur.
// Au départ, la plus grande quantité qui laisse de quoi payer le voyage. La dernière quantité choisie pour cette marchandise
// est retenue (session) : la tournée suivante se fait en un clic.
function tradeSlider(app, ship, g, full, dests) {
  const { state, ctx } = app;
  const company = state.companies[ship.owner];
  const T = SHIP_TYPES[ship.type];
  const hold = eco.holdFor(ship.type, g);
  const oil = OIL_GOODS.includes(g); // sa ligne « vertu 💔 » s'ajoute aux trois raisons, comme sur les contrats
  const cost = (q) => act.quoteBuy(state, ship, g, q).total, purse = boxLeft(ship), box = purse ?? Infinity; // un navire prêté (sim/trident/bottle.js) : la caisse du bord, sans prêt
  // Plus grande quantité (par 100 t) qui satisfait ok(q) : le coût ne fait que croître avec la quantité.
  const maxWhere = (ok) => { let lo = 0, hi = Math.floor(full / 100); while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (ok(m * 100)) lo = m; else hi = m - 1; } return lo * 100; };
  const cashMax = maxWhere((q) => cost(q) <= Math.min(company.cash, box));
  // Prêt sur cargaison (négociants d'ici, ou acheteurs de la meilleure destination) : apport payé comptant.
  const lenders = purse != null ? [] : [lenderTerms(company, ship.port), lenderTerms(company, dests[0].p, true)].filter((t) => !t.why);
  const loansFor = (q) => { const c = cost(q); return lenders.map((t) => { const sh = financedShare(state, company, t, c); return { t, amount: sh >= 0.1 ? Math.round((c * sh) / 1000) * 1000 : 0 }; }).filter((x) => x.amount && company.cash - c + x.amount >= 0); };
  const loanLeft = (q) => Math.max(-1, ...loansFor(q).map((x) => company.cash - cost(q) + x.amount));
  const loanOk = (q) => loanLeft(q) >= 0;
  const loanMax = Math.max(cashMax, lenders.length ? maxWhere(loanOk) : 0);
  // Ce que prendrait le prêteur le moins cher, si cette quantité ne se paie qu'avec un prêt sur cargaison (intérêts et frais).
  const loanPay = (q, nDays) => {
    const costs = q <= cashMax ? [] : loansFor(q).map((x) => { const l = loanQuote(x.amount, x.t.rate, nDays); return l.interest + l.short; });
    return costs.length ? Math.min(...costs) : 0;
  };
  const room = purse != null ? -1 : creditRoom(state, company);
  const bankNeed = (q) => Math.max(0, Math.ceil((cost(q) * 1.01 - company.cash) / 10000) * 10000);
  const bankMax = Math.max(loanMax, maxWhere((q) => bankNeed(q) <= room));
  // Ce qui reste en caisse après l'achat, au paiement le plus simple que permet cette quantité ; null : hors de portée.
  const leftAfter = (q) => (q <= cashMax ? company.cash - cost(q) : q <= loanMax ? loanLeft(q) : q <= bankMax ? company.cash + bankNeed(q) - cost(q) : null);
  // Bénéfice à une destination pour q tonnes : la traversée ne change pas, la manutention suit la quantité.
  const fixedDay = eco.fixedDayCost(T, company.flag, 'active', eco.ageYears(state, ship), ship.crew);
  const atQty = (d, q) => {
    const portH = eco.handlingHours(ship.port, hold, q, ship.type) + eco.handlingHours(d.p, hold, q, ship.type);
    const totalDays = d.est.seaDays + portH / 24, voyage = d.est.fuelCost + d.est.fees + fixedDay * totalDays;
    const fq = quoteSellNow(state, d.p, g, q, totalDays, ship.id, undefined, act.grainDeal(state, ctx, ship, d.p, { good: g, qty: q, hold, cost: cost(q) }));
    const sell = fq.total - q * eco.HANDLING_COST[hold], gang = partnerCut(state, company, d.p, sell - cost(q)); // la part du gang (sim/mafia.js PARTNER)
    const mark = (isEmbargoed(ship.port) ? cost(q) : 0) + (isEmbargoed(d.p) ? sell : 0); // ce que l'affaire ajoute à la valeur marquée par l'embargo
    return { ...d, mark, qty: q, unit: fq.avg, tender: fq.tender, covered: fq.tenderQty, fixed: fq.fixed, net: Math.round(sell - cost(q) - voyage - gang), est: { ...d.est, totalDays, cost: voyage } };
  };
  const best = (q) => dests.slice(0, 5).map((d) => { const x = atQty(d, q); return { ...x, after: x.net - loanPay(q, x.est.totalDays) }; }).sort((a, b) => b.after - a.after)[0];
  // Comptant, voyage compris : la meilleure destination peut changer avec la quantité, on compte la plus chère des deux.
  const paidFor = (trip) => maxWhere((q) => cost(q) + trip <= company.cash && cost(q) <= box);
  const trip0 = cashMax >= 100 ? tripCash(state, ship, best(cashMax).est).total : 0, paid0 = cashMax >= 100 ? paidFor(trip0) : 0;
  const paidMax = paid0 >= 100 ? Math.min(paid0, paidFor(tripCash(state, ship, best(paid0).est).total)) : 0;
  const key = `${ship.id}:${g}`, memo = (app.form.tradeQty ??= {});
  const clampQ = (q) => Math.max(100, Math.min(full, Math.round(q / 100) * 100));
  let q = clampQ(memo[key] ?? (paidMax >= 100 ? paidMax : loanMax >= 100 ? loanMax : full));
  // Zones de la barre, en part de la course du curseur (de 100 t à la cale pleine).
  const at = (x) => (full > 100 ? Math.max(0, Math.min(100, ((x - 100) / (full - 100)) * 100)) : x >= full ? 100 : 0);
  const a = at(cashMax), b = at(loanMax), c = at(bankMax);
  const zones = `linear-gradient(90deg, var(--good) 0 ${a}%, var(--warn) ${a}% ${b}%, var(--navy-2) ${b}% ${c}%, var(--line) ${c}% 100%)`;
  const input = h('input.range.trade-range', { type: 'range', min: 100, max: full, step: 100, value: q, 'aria-label': 'Quantité à acheter' });
  input.style.setProperty('--zones', zones);
  const qtyOut = h('b'), costOut = h('span.muted'), route = h('div'), whys = h('div'), sum = h('div.price'), forQty = h('div.keep'), day = h('div.keep-day'), why = h('div');
  const buy = (to) => { memo[key] = q; buyDialog(app, ship, g, q, dests.map((d) => atQty(d, q)).sort((x, y) => y.net - x.net), to); };
  const buyBtn = h('button.btn.pay.small', { onclick: () => buy() }, payText('Acheter'));
  // Les ports du grenier vide, au milieu des autres une fois triés au résultat : leur nom ouvre l'achat, ce port déjà choisi.
  const grain = dests.filter((d) => feedsGranary(state, d.p, g)), grainBtns = grain.map((d) => h('button.tri-port', { 'data-no-city': true, onclick: () => buy(d.p) }, portName(d.p)));
  const grainRow = grain.length ? h('div.tri-ports', [grainTag(state, grain[0].p, g), ...grainBtns, h('span.small.muted', 'Prix fixe : il couvre l\'achat et le voyage, rien de plus.')]) : null;
  const show = () => {
    const c0 = cost(q), d = best(q), up = Math.round((d.unit / (c0 / q) - 1) * 100), sea = Math.round(d.est.totalDays);
    const short = shortCash(leftAfter(q), tripCash(state, ship, d.est));
    const unsteady = d.fixed == null && !(d.covered >= q) && eco.shakenOf(state, g); // tout au prix fixe d'un appel d'offres : rien ne bouge
    qtyOut.textContent = tonnes(q); costOut.textContent = money(c0);
    route.replaceChildren(routeChip(d.p, { from: ship.port, eta: state.t + d.est.totalDays * 24, estimate: true }));
    whys.replaceChildren(reasonsEl([
      d.fixed != null ? pro('Prix fixe du grenier : l\'achat et le voyage couverts', `${money(d.unit)}/t, il ne bougera pas.`)
        : up >= 0 ? pro(`Se vend ${up} % plus cher là-bas`, `${money(d.unit)}/t au cours d'aujourd'hui.`) : but('Se vend moins cher là-bas', `${money(d.unit)}/t au cours d'aujourd'hui.`),
      d.tender ? pro('Une partie au prix promis de l\'appel d\'offres') : null,
      trendReason(state, ship, d.p, g, q, d.est.totalDays) || (d.tender || d.fixed != null || unsteady ? null : but(sea > 1 ? `Le prix peut bouger pendant ces ${sea} jours` : 'Le prix peut bouger d\'ici là')),
      unsteady ? shakenRisk(state, g, d.est.totalDays) : null, // un prix instable (une crise du monde) : dit à la place, et jamais écarté
      d.mark ? embargoRisk(state, ship, d.mark, !isEmbargoed(d.p)) : null, // à l'achat comme à la vente
      pirateReason(app, ship, d.est),
      short ? risk('⛽', short) : null,
      respectReason(company, ship.port, d.p),
      partnerReason(state, company, d.p),
      oil ? { ...virtueSign({ good: g }), text: '▼', title: 'Pétrole : chaque départ chargé coûte un peu de vertu (l\'image d\'un transporteur de pétrole).' } : null,
    ], oil ? 4 : 3) || '');
    sum.className = `price ${d.after >= 0 ? 'pos' : 'neg'}`; sum.textContent = money(d.after, true);
    forQty.replaceChildren(h('span', d.after === d.net ? {} : { title: shortTip() }, d.after === d.net ? (d.net >= 0 ? 'de bénéfice estimé' : 'de perte estimée') : d.after >= 0 ? 'de bénéfice estimé, prêt payé' : 'de perte estimée, prêt payé'));
    day.textContent = `${money(d.after / Math.max(1, d.est.totalDays), true)}/j`;
    for (const b of [buyBtn, ...grainBtns]) b.disabled = q > bankMax;
    why.replaceChildren(q > bankMax ? lockEl(purse != null ? `La caisse de ce navire : ${money(Math.max(0, purse))}, ${tonnes(cashMax)} au plus` : `Il manque ${money(c0 - cost(bankMax >= 100 ? bankMax : 100))} : au plus ${tonnes(bankMax)} avec vos moyens`) : '');
  };
  let frame = 0;
  input.addEventListener('input', () => { q = clampQ(+input.value); if (!frame) frame = requestAnimationFrame(() => { frame = 0; show(); }); });
  input.addEventListener('change', () => { memo[key] = q; });
  const jump = (v) => { q = clampQ(v); input.value = q; memo[key] = q; show(); };
  show();
  // Plein d'abord (choix du propriétaire 2026-12-21) : le plein ici, puis le curseur sur ce que la caisse paie encore comptant.
  const refuel = refuelChip(app, ship, (left) => maxWhere((x) => cost(x) <= Math.min(left, box)), full, (v) => { memo[key] = clampQ(v); });
  return h('div.trade-tile', [grainRow, h('div.card-main', [route, whys]), h('div.card-side', [sum, forQty, day, buyBtn]), h('div.trade-qty', [
    h('div.trade-qty-head', [h('span', 'Quantité :'), ' ', qtyOut, ' ', costOut]),
    input,
    h('div.trade-zones', [
      cashMax >= 100 ? h('span.z-cash', 'comptant') : null,
      loanMax > cashMax ? h('span.z-loan', 'prêt sur cargaison') : null,
      bankMax > loanMax ? h('span.z-bank', 'emprunt bancaire') : null,
      bankMax < full ? h('span.z-out', 'hors de portée') : null,
    ]),
    h('div.chips', [
      paidMax >= 100 && paidMax < full ? h('button.chip', { title: 'La plus grande quantité que votre caisse paie en gardant de quoi faire le voyage : carburant, ports et équipage, jusqu\'à la vente.', onclick: () => jump(paidMax) }, `Max, voyage payé · ${tonnes(paidMax)}`) : null,
      refuel,
      loanMax > cashMax && loanMax < full ? h('button.chip', { onclick: () => jump(loanMax) }, `Max avec prêt · ${tonnes(loanMax)}`) : null,
      h('button.chip', { onclick: () => jump(full) }, `Cale pleine · ${tonnes(full)}`),
    ]),
    why,
  ])]);
}

// « ⛽ Plein + max comptant » d'une marchandise du négoce : soutes (ou batterie) remplies ici au comptant, au prix du
// port, puis le curseur sur la plus grande quantité que la caisse paie encore comptant (`cashFor(reste)`, par 100 t,
// jusqu'à la cale pleine). Rien si les soutes sont pleines ; grisé, avec la somme, si la caisse ne paie pas le plein.
function refuelChip(app, ship, cashFor, full, setQty) {
  const { state } = app;
  const company = state.companies[ship.owner];
  const electric = isElectric(ship), icon = electric ? '🔋' : '⛽';
  const want = tankOf(ship) - ship.fuel;
  if (want < 1) return null;
  const bill = want * eco.fuelPrice(state, ship.port, ship);
  if (bill > company.cash) return h('button.btn.pay.small', { disabled: true, title: `Il faut ${money(bill)} pour ce plein.` }, payText(`${icon} Plein + max comptant`));
  const after = cashFor(company.cash - bill);
  const label = after >= full ? `${icon} Plein + cale pleine · ${tonnes(full)}` : after >= 100 ? `${icon} Plein + max comptant · ${tonnes(after)}` : `${icon} Plein d'abord · ${money(bill)}`;
  const title = after >= 100
    ? (electric ? `Charge la batterie ici pour ${money(bill)}, puis met le curseur sur ce que la caisse paie encore comptant.` : `Fait le plein ici : ${tonnes(want)} pour ${money(bill)}, puis met le curseur sur ce que la caisse paie encore comptant.`)
    : (electric ? `Charge la batterie ici pour ${money(bill)}. Il ne restera pas de quoi acheter comptant.` : `Fait le plein ici : ${tonnes(want)} pour ${money(bill)}. Il ne restera pas de quoi acheter comptant.`);
  return h('button.btn.pay.small', { title, onclick: () => {
    const r = app.act(() => act.buyFuel(state, ship.id, want), { refresh: false, sound: 'fuel' });
    if (!r?.ok) return;
    if (after >= 100) setQty(after); // le curseur, retenu pour cette marchandise, se pose au nouveau maximum
    app.refresh();
  } }, payText(label));
}

// Tris du tableau des destinations (fenêtre d'achat) ; le dernier choix reste pour la session.
const DEST_SORTS = {
  net: { label: 'Résultat', title: 'Le plus rentable en tête', cmp: (a, b) => b.net - a.net },
  days: { label: 'Durée', title: 'Le plus proche en tête', cmp: (a, b) => a.est.totalDays - b.est.totalDays },
  name: { label: 'Nom', title: 'Par ordre alphabétique', cmp: (a, b) => portName(a.p).localeCompare(portName(b.p), 'fr') },
};
let destSort = 'net';

// Achat d'une cargaison : destination visée (pour l'estimation et le financement par ses
// acheteurs), puis mode de paiement : comptant, négociants du port, acheteurs de la destination,
// ou emprunt à votre banque. Tout ce que coûte chaque option est dit avant d'acheter. to : le port déjà choisi, sinon le plus rentable.
async function buyDialog(app, ship, g, q, dests, to = dests[0].p) {
  const { state, ctx } = app;
  const company = state.companies[ship.owner];
  const G = GOODS[g];
  const quote = act.quoteBuy(state, ship, g, q);
  const first = dests.find((x) => x.p === to);
  if (!(await embargoOk(app, ship, ship.port, first.mark, first.net))) return;
  const est = (p) => {
    const d = dests.find((x) => x.p === p);
    const fq = quoteSellNow(state, p, g, q, d.est.totalDays, ship.id, undefined, d.fixed), sell = fq.total - q * eco.HANDLING_COST[quote.hold];
    return { d, sell, lost: fq.total / (1 - fq.cut) * fq.cut, tender: fq.tenderQty, gang: partnerCut(state, company, p, sell - quote.total) }; // la part du gang (sim/mafia.js PARTNER)
  };
  let dest = to, mode = null, buyBtn = null, reveal = false, short = null, result = 0; // result : ce qu'il reste au cours d'aujourd'hui, prêt payé
  const body = h('div.buy-dialog');
  const render = () => {
    const e = est(dest), days0 = e.d.est.totalDays;
    // Part financée : celle du prêteur, dans la limite du crédit qui vous reste (core.js creditRoom).
    const withShare = (t) => ({ ...t, share: financedShare(state, company, t, quote.total) });
    const origin = withShare(lenderTerms(company, ship.port)), buyer = withShare(lenderTerms(company, dest, true));
    const room = creditRoom(state, company), loans = cargoLoans(state, company.id), purse = boxLeft(ship); // un navire prêté : la caisse du bord, sans prêt
    const lent = (t) => Math.round((quote.total * t.share) / 1000) * 1000;
    const option = (id, title, lines, terms, enabled, why) => {
      return h('label.fin-option', { class: enabled ? '' : 'disabled' }, [
        h('input', { type: 'radio', name: 'fin', value: id, disabled: !enabled, checked: mode === id, onchange: () => { mode = id; render(); } }),
        h('span.grow', [h('b', title), ...lines.map((l) => h('div.small', l)), !enabled && why ? h('div.small.neg', why) : null]),
        terms ? h('span.fin-figure', [h('span.small.muted', 'apport'), h('b', money(quote.total - lent(terms)))]) : null,
      ]);
    };
    const finCost = (terms) => loanQuote(lent(terms), terms.rate, days0);
    const finLine = (terms) => h('span', { title: shortTip() }, [
      h('span', terms.share < terms.ltv - 0.005
        ? `Prêteraient ${pct(terms.ltv * 100)}, limités à ${pct(terms.share * 100)} (${money(lent(terms))}) par votre plafond de crédit, à ${pct(terms.rate * 100)}/an.`
        : `Prêtent ${pct(terms.ltv * 100)} (${money(lent(terms))}) à ${pct(terms.rate * 100)}/an.`), ' ',
      h('span', tripLoanText(finCost(terms))),
    ]);
    const downOk = (terms) => terms.share >= 0.1 && quote.total - lent(terms) <= company.cash;
    const finWhy = (terms) => (terms.why ? `Ils refusent : ${terms.why}.` : terms.share < 0.1 ? 'Plafond de crédit atteint, dette bancaire et prêts sur cargaison ensemble : remboursez la banque ou vendez une cargaison financée.' : 'Apport supérieur à votre trésorerie.');
    const bankNeed = Math.max(0, Math.ceil((quote.total * 1.01 - company.cash) / 10000) * 10000);
    const opts = [
      option('cash', purse != null ? 'La caisse du bord' : 'Comptant', [`Vous payez ${money(quote.total)} maintenant.`], null, quote.total <= Math.min(company.cash, purse ?? Infinity), purse != null && purse < company.cash ? `Il n'y reste que ${money(Math.max(0, purse))}.` : `Trésorerie insuffisante (${money(company.cash)}).`),
      purse != null ? null : option('origin', `Négociants de ${portName(ship.port)} (${origin.label})`, [finLine(origin), 'Vous vendez où vous voulez.'], origin, !origin.why && downOk(origin), finWhy(origin)),
      purse != null ? null : option('dest', `Acheteurs de ${portName(dest)} (${buyer.label})`, [finLine(buyer), `À condition de vendre à ${portName(dest)} avant le ${date(state.t + FINANCE.dueDays * 24, true)} : ailleurs, ${pct(FINANCE.destFee * 100)} du prêt en frais.`], buyer, !buyer.why && downOk(buyer), finWhy(buyer)),
      bankNeed > 0 && purse == null ? option('bank', 'Votre banque', [`Emprunt de ${money(bankNeed)} à ${pct(loanRate(state, company, company.debt + bankNeed) * 100)}/an (intérêts seuls, remboursable quand vous voulez).`], null, room >= bankNeed, `Plafond de crédit atteint (marge : ${money(Math.max(0, room))}).`) : null,
    ].filter(Boolean);
    if (!mode || !opts.some((o) => o.querySelector('input:not(:disabled)')?.value === mode)) {
      const first = opts.map((o) => o.querySelector('input:not(:disabled)')).find(Boolean);
      mode = first?.value || null;
      if (first) first.checked = true;
    }
    // Tableau des destinations : tous les ports importateurs accessibles, toujours ouvert, une barre de
    // résultat par port (une échelle plutôt qu'une colonne de chiffres) et un tri au choix (résultat, durée, nom).
    const prevList = body.querySelector('.dest-list');
    const scroll = prevList ? prevList.scrollTop : 0;
    const sorted = [...dests].sort(DEST_SORTS[destSort].cmp);
    const hi = Math.max(0, ...dests.map((d) => d.net)), lo = Math.max(0, ...dests.map((d) => -d.net));
    const span = hi + lo || 1, zero = (lo / span) * 100; // position du zéro sur la barre, en %
    const destRow = (d) => h('button.dest-row', { type: 'button', class: d.p === dest ? 'on' : '', 'aria-pressed': d.p === dest ? 'true' : 'false', onclick: () => { dest = d.p; render(); } }, [
      flagEl(PORTS[d.p].flag),
      h('span.dest-name', [portName(d.p), d.tender ? ' ' : null, d.tender ? h('span.tag.good', { title: 'Appel d\'offres : une partie payée au prix promis.' }, '📣') : null, feedsGranary(state, d.p, g) ? ' ' : null, grainTag(state, d.p, g), ...trendAfter(state, ship, d.p, g, q, d.est.totalDays), isEmbargoed(d.p) ? ' ' : null, isEmbargoed(d.p) ? EMBARGO_TAG() : null, partnerTag(state, company, d.p) ? ' ' : null, partnerTag(state, company, d.p)].filter(Boolean)),
      h('span.dest-bar', { style: `--zero: ${zero}%` }, h('i', { class: d.net >= 0 ? 'pos' : 'neg', style: d.net >= 0 ? { left: `${zero}%`, width: `${(d.net / span) * 100}%` } : { right: `${100 - zero}%`, width: `${(-d.net / span) * 100}%` } })),
      h('span.dest-days', days(d.est.totalDays)),
      h('b', { class: d.net >= 0 ? 'pos' : 'neg' }, money(d.net, true)),
    ]);
    const board = h('div.dest-board', [
      h('div.dest-head', [
        h('b', 'Destination visée'),
        h('span.muted.grow', dests.length > 1 ? `${dests.length} ports importateurs à portée` : '1 port importateur à portée'),
        h('div.seg', Object.entries(DEST_SORTS).map(([id, o]) => h('button', { type: 'button', class: id === destSort ? 'active' : '', title: o.title, onclick: () => { destSort = id; reveal = true; render(); } }, o.label))),
      ]),
      h('div.dest-list', sorted.map(destRow)),
    ]);
    // Ce qui reste en caisse après l'achat, selon le paiement choisi, face à ce que coûte le voyage jusqu'à la vente.
    const left = !mode ? null : company.cash - quote.total + (mode === 'origin' ? lent(origin) : mode === 'dest' ? lent(buyer) : mode === 'bank' ? bankNeed : 0);
    const trip = tripCash(state, ship, e.d.est);
    const more = mode === 'origin' ? lent(origin) : mode === 'dest' ? lent(buyer) : mode === 'bank' ? bankNeed : 0; // ce que ce paiement ajoute à ce qu'on doit
    const heavier = company.debt + (mode === 'bank' ? more : 0) > 0 && !heavyDebt(state, company) && heavyDebt(state, company, company.debt + more);
    short = shortCash(left, trip);
    sync();
    // Le même résultat une fois payé le prêt choisi : ses intérêts et ses frais de prêt court.
    const L = mode === 'origin' ? finCost(origin) : mode === 'dest' ? finCost(buyer) : null, fin = L ? L.interest + L.short : 0;
    const after = e.sell - quote.total - e.d.est.cost - fin - partnerCut(state, company, dest, e.sell - quote.total - fin);
    result = after;
    const max = () => maxBlock(app, ship, g, dest, days0, e.sell * (1 - Math.min(q, e.tender || 0) / q), e.sell - quote.total - e.d.est.cost - e.gang, render), called = maxCall(app, ship, g, dest);
    body.replaceChildren(...[
      h('p', `Prix moyen ${money(quote.avg)}/t, manutention comprise : ${money(quote.total)}.`),
      board,
      h('p.small', [
        `Vente attendue à ${portName(dest)} : ${money(e.sell)}`,
        e.tender ? ` (dont ${tonnes(e.tender)} au prix de l'appel d'offres)` : null,
        `, voyage ≈ ${money(e.d.est.cost)} (${days(days0)}). Résultat avant financement : `,
        h('b', { class: e.d.net >= 0 ? 'pos' : 'neg' }, money(Math.round(e.sell - quote.total - e.d.est.cost - e.gang), true)),
        e.gang ? ` (${money(e.gang)} pour ${gangName(dest)})` : null,
        '.',
        ...(L ? [' ', h('span', 'Une fois le prêt choisi payé :'), ' ', h('b', { class: after >= 0 ? 'pos' : 'neg', style: 'white-space: nowrap' }, money(after, true)), '.'] : []),
      ]),
      e.d.fixed != null ? null : marksLine(state, ship.port, dest, g),
      respectLine(company, ship.port, dest, { lost: e.lost }),
      partnerLine(state, company, dest),
      e.d.fixed != null ? h('p.small', `🔱 Prix fixe du grenier : ${money(e.d.fixed)}/t. Il couvre l'achat et le voyage, et ne bougera pas d'ici l'arrivée.`)
        : e.tender >= q ? h('p.small', '📣 Prix fixe de l\'appel d\'offres : il ne bougera pas d\'ici l\'arrivée.')
        : called ? max() : h('p.small', [`Au cours d'aujourd'hui : il peut bouger d'environ ±${swingPct(state, g, days0)} % d'ici l'arrivée.`, ...trendAfter(state, ship, dest, g, q, days0, true)]),
      e.d.fixed != null || e.tender >= q || called ? null : max(), // l'appel à Max Mako (ui/maxcall.js)
      piracyLine(ship, e.d.est.route, e.d.est.speed, company, orderK(state, 'pirates'), piracyNow(state, ship)),
      h('h4', 'Paiement'),
      h('div.fin-options', opts),
      mode ? null : h('p.neg', 'Aucun paiement possible pour cette quantité : choisissez-en une plus petite.'),
      short ? h('p.neg', `⛽ ${short}.`) : left == null ? null : h('p.small', `Après l'achat, il vous reste ${money(left)}. Le voyage en prendra ${money(trip.total)} avant la vente.`),
      h('p.small.muted', `Crédit utilisé : ${money(company.debt)} à la banque et ${money(loans)} sur des cargaisons, pour un plafond commun de ${money(creditLimit(state, company))}.`),
      heavier ? heavyLine() : null,
      h('p.hint', { title: `Un prêt sur cargaison doit être remboursé dans les ${FINANCE.dueDays} jours (par la vente) ; au-delà, il devient une dette bancaire, majorée de ${pct(FINANCE.lateFee * 100)}. Si la cargaison est perdue, le prêt reste dû (l'assurance rembourse sa part de la marchandise).` }, `Prêt à rembourser sous ${FINANCE.dueDays} jours, par la vente ; dû même si la cargaison est perdue.`),
    ].filter(Boolean));
    // Après un changement de tri, la destination choisie reste en vue ; sinon le défilement ne bouge pas.
    const list = body.querySelector('.dest-list'), on = list.querySelector('.dest-row.on');
    list.scrollTop = reveal && on ? on.offsetTop - (list.clientHeight - on.offsetHeight) / 2 : scroll;
    reveal = false;
  };
  function sync() { if (buyBtn) buyBtn.disabled = !mode; }
  render();
  const pending = dialog({ title: `Acheter ${tonnes(q)} de ${G.name.toLowerCase()} ?`, body, wide: true, buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: 'Acheter', value: 'buy', kind: 'pay', attrs: { 'data-buy': '' } }] });
  buyBtn = document.querySelector('#dialogs .dialog-wrap:last-child [data-buy]');
  if (to !== dests[0].p) { reveal = true; render(); } // une fois à l'écran : le port déjà choisi, en vue dans la liste
  sync();
  const v = await pending;
  if (v !== 'buy' || !mode) return;
  // Vendre dans un pays sous embargo : l'amende et la vertu en jeu se disent ici, avant de payer la cargaison (règle n° 1) ; la
  // vente là-bas ne le redemandera pas.
  const aim = est(dest), ask = isEmbargoed(dest) && !isEmbargoed(ship.port);
  if (ask && !(await embargoOk(app, ship, dest, aim.sell, aim.d.net))) return;
  if (eco.shakenOf(state, g) && aim.d.fixed == null && aim.tender < q && !(await shakenOk(app, ship, g, dest, aim, result, q))) return;
  if (mode === 'bank') {
    const need = Math.max(0, Math.ceil((quote.total * 1.01 - company.cash) / 10000) * 10000);
    if (!app.act(() => act.borrow(state, company.id, need))?.ok) return;
  }
  const finance = mode === 'origin' ? { source: 'origin' } : mode === 'dest' ? { source: 'dest', dest } : null;
  const r = app.act(() => act.buyCargo(state, ctx, ship.id, g, q, finance), { sound: 'pay', refresh: false });
  if (!r?.ok) { app.refresh(); return; }
  if (ask) (app.form.embargoSaid ??= new WeakMap()).set(ship.cargo, dest); // la réponse suit cette cargaison : la suivante redemande
  // Achat fait pour une destination : on passe droit à l'appareillage, cap déjà réglé dessus.
  // Le temps reste arrêté tant que ce départ n'est pas donné (voir app.tradeHold dans main.js).
  app.tradeHold = ship.id;
  app.sailTo(ship, dest);
}

// Négoce en mer : prix d'achat, cours visé au départ (gardé sur la cargaison, sim/trade.js aimCargo) et cours du port
// visé aujourd'hui, avec ce qu'il a fait depuis le départ. Le passé seulement : la tendance à venir reste aux vieux
// briscards (trendTag). Le bilan se fait à la vente (ui/salereceipt.js).
export function tradeAtSea(state, ship) {
  const c = ship.cargo, G = GOODS[c.good], aim = c.aim;
  const now = cargoUnitNow(state, ship, aim.port), r = now / aim.unit - 1;
  const move = Math.abs(r) < 0.005 ? h('span.muted', 'stable depuis le départ')
    : h('span', { class: r > 0 ? 'pos' : 'neg' }, [`${r > 0 ? '▲ +' : '▼ −'}${pct(Math.abs(r) * 100)}`, ' ', h('span.muted', 'depuis le départ')]);
  return h('div.card.highlight', [h('div.card-main', [
    h('div.card-title', [h('span.good-icon', G.icon), `${G.name} — ${tonnes(c.qty)} à vendre à l'arrivée`]),
    h('div.ship-stats.sale-compare', [
      stat('Acheté', `${money(c.cost / c.qty)}/t`, h('div.stat-sub', portName(c.boughtAt))),
      stat('Visé au départ', `${money(aim.unit)}/t`, h('div.stat-sub', portName(aim.port))),
      stat(`${portName(aim.port)} aujourd'hui`, `${money(now)}/t`, h('div.stat-sub', move)),
    ]),
    c.dubious ? null : respectLine(state.companies[ship.owner], c.boughtAt, aim.port, { counted: false }), // mauvaise réputation, en plus du cours
  ])]);
}
