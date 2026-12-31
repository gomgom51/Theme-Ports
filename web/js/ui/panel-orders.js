// Panneau Courtier, onglet Neuf : commander un navire, choisir ses couleurs et ses options, suivre sa construction.
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { portName } from '../sim/core.js';
import { pctOf } from '../sim/format.js';
import { electricLead } from '../sim/home.js';
import { PERKS, yardK } from '../sim/perks.js';
import { genNow } from '../sim/tech.js';
import { takeYardDeal, YARD_DEAL, yardDealDays, yardDealOpen, yardDealPrice, yardDealResale } from '../sim/yarddeal.js';
import { paintInfo, paintOf, yardPaints } from '../data/paints.js';
import { FLAGS } from '../data/ports.js';
import { SHIP_TYPES, yardLook } from '../data/ships.js';
import { BUILD_OPTIONS, ELECTRIC } from '../data/tech.js';
import { typePick } from './cargolist.js';
import { crewOnBuying } from './crewnext.js';
import { bar, date, dialog, h, money, num1, payText, pct, tonnes } from './dom.js';
import { fleetTags } from './fleetcost.js';
import { freightLine } from './panel-markets.js';
import { shipMarkup } from './shipart.js';
import { buyFoot, compareSets, inspectBody, purchase, resaleEl, shortLock, typeSpecs } from './shipbuy.js';
import { SHIP_ROLES } from './shiproles.js';
import { BUILD_STAGES, SHOWROOMS } from './showroompx.js';
import { optionName, optionRows, techStrip } from './tech.js';
import { but, pro, reasonsEl } from './tile.js';
import { yardBrand, yardChip, yardPlaque, yardRibbon } from './yards.js';

export function newTab(app) {
  const { state } = app;
  const company = app.company();
  const yards = act.yardsFor(company); // chantier national : le port d'attache en plus (sim/home.js)
  const yard = yards[app.form.yard] ? app.form.yard : act.homeYard(company);
  const box = h('div');
  const F = FLAGS[company.flag];
  // Course technologique (ui/tech.js) : génération de l'année, salon naval à rouvrir. Les options de construction se
  // choisissent dans la fenêtre de commande du modèle (orderWindow) : la liste montre le prix sans option.
  const gen = genNow(state);
  box.append(techStrip(app));
  box.append(h('p.hint', `Un navire neuf consomme moins, tombe rarement en panne et se revend bien. Réparations gratuites la première année. Livraison au chantier choisi.${F.subsidy ? ` Votre pavillon (${F.name}) paie ${pct(F.subsidy * 100)} du prix : revendu avant ${eco.NEWBUILD_AID.years} ans, le navire lui en rend une part.` : ''}`));
  // Les chantiers comme des marques (ui/yards.js) : l'icône de leur spécialité sur le bouton, la plaque du chantier choisi.
  box.append(h('div.chips.yard-chips', Object.entries(yards).map(([y, info]) => yardChip(y, info, act.buildDays(state, company, y), y === yard, () => { app.form.yard = y; app.refresh(); }))));
  box.append(yardPlaque(yard, yards[yard], act.buildDays(state, company, yard)));
  if (yardK(state, company.id) < 1) box.append(h('p.hint', `🏆 Record « La flotte complète » : vos navires neufs coûtent ${pctOf(PERKS.newShip)} de moins et sont livrés ${pctOf(PERKS.yard)} plus vite, compris dans ces prix et délais.`));
  const lead = electricLead(company); // ville verte : l'électrique en avance (sim/home.js)
  if (lead) box.append(h('p.hint', `🌿 Ville verte : vos chantiers ont ${lead} ans d'avance sur l'électrique (dès ${ELECTRIC.from - lead}, les gros navires dès ${ELECTRIC.bigFrom - lead}, batterie d'avance d'autant).`));
  box.append(h('div.chips.broker-means', fleetTags(state, company.id)));
  for (const [id, T] of Object.entries(SHIP_TYPES)) {
    if (T.vintage) continue; // plus construit
    const { price, aid, opts: gift } = act.newBuildQuote(state, company, id, yard); // sans option, sauf celle offerte par le chantier
    const model = { type: id, gen, opts: gift };
    const look = { typeId: id, condition: 100, age: 0, name: '', color: company.color, logo: company.logo, laden: true, seed: id, gen, buildOpts: gift, look: yardLook(id, gen, yard) };
    const p = purchase(app, price, true);
    const resale = eco.resaleAt(state, id, { yardK: yards[yard].factor, aid, gen, opts: [] }); // l'option offerte est hors de la cote
    const order = () => orderWindow(app, id, yard);
    box.append(h('div.card.with-art', { class: p.ok ? '' : 'disabled' }, [
      h('button.card-art', { title: 'Inspecter', 'aria-label': `Inspecter : ${T.name}`, onclick: order, html: shipMarkup(id, { ...look, slot: 'card' }) }),
      h('div.card-main', [
        h('div.card-title', [T.name, typePick(state, 'span.tag', T.category, id, { gen, key: 'neuf' })]),
        reasonsEl(((R) => [...R.pros.slice(0, 2).map((x) => pro(x)), but(R.cons[0])])(SHIP_ROLES[id]), 3),
        h('div.card-facts', { title: `${T.blurb}\n${typeSpecs(T, model)}` }, `${tonnes(T.dwt)} · ${num1(T.speed)} nœuds · livré en ${act.buildDays(state, company, yard)} jours`),
        freightLine(state, T),
        p.ok ? p.why : null,
        p.ok ? null : shortLock(app, price),
      ]),
      h('div.card-side', [
        h('div.price', { title: `Revente aujourd'hui : ${money(resale)}` }, money(price)),
        h('button.btn.pay.small', { disabled: !p.ok, onclick: order }, payText(p.label)),
      ]),
    ]));
  }
  return box;
}

// Fenêtre de commande d'un navire neuf (proposition du 28 novembre, choix du propriétaire) : le navire à gauche, tel
// qu'il serait livré, les options de construction à cocher à droite ; prix, délai, revente et bouton suivent.
// ---------- Suivi d'une commande ----------
// Le navire commandé dans la salle de son chantier, bassin vidé : il y prend forme au fil du délai (showroompx.js).
// Une commande annulée rachetée (sim/yarddeal.js) part d'un navire déjà à moitié construit (o.startShare).
export const buildShare = (state, o) => { const s0 = o.startShare || 0; return Math.max(0, Math.min(1, s0 + (1 - s0) * (state.t - o.start) / Math.max(1, o.due - o.start))); };
export function buildArt(app, o, slot) {
  const c = app.state.companies[o.owner], p = Math.floor(buildShare(app.state, o) * 100) / 100;
  const room = SHOWROOMS.includes(o.yard) ? `showroom:${o.yard}@${p}` : null;
  return shipMarkup(o.type, { color: c.color, logo: c.logo, name: o.name || '', seed: o.type, gen: o.gen, buildOpts: o.opts, look: yardLook(o.type, o.gen, o.yard), paint: o.paint, slot, room, sky: slot !== 'thumb' });
}
export function buildWindow(app, orderId) {
  const { state } = app;
  const o = state.orders.find((x) => x.id === orderId);
  if (!o) return;
  const T = SHIP_TYPES[o.type], share = buildShare(state, o), left = Math.max(0, Math.ceil((o.due - state.t) / 24));
  const at = BUILD_STAGES.findLastIndex(([from]) => share >= from);
  const model = { type: o.type, gen: o.gen, opts: o.opts, elecAhead: o.elecAhead };
  const inspect = inspectBody({ typeId: o.type, color: app.state.companies[o.owner].color, logo: app.state.companies[o.owner].logo, name: o.name || '', seed: o.type, ship: model });
  inspect.querySelector('.inspect-art').innerHTML = buildArt(app, o, 'big');
  const side = h('div.order-side', [
    h('div.order-head', 'Au chantier'),
    h('p.muted.small', [h('span', { 'data-no-tr': '' }, yardBrand(o.yard)), h('span', `, commandé le ${date(o.start, true)}`)]),
    // les marques de « La route » des conseillers : ✓ fait, numéro sinon, l'étape en cours en sarcelle
    h('div.build-stages', BUILD_STAGES.map(([, name], i) => h('div.build-stage', { class: i < at ? 'done' : i === at ? 'now' : 'later' }, [h('span.build-dot', i < at ? '✓' : String(i + 1)), h('span', name)]))),
    bar(share, { good: 0, warn: 0 }),
    h('div.order-sum', [
      h('div.order-total', [h('span', 'Livraison'), h('b', date(o.due, true))]),
      h('div.order-line', left > 1 ? `Dans ${left} jours` : 'Demain'),
      o.opts.length ? h('div.order-line', o.opts.map((x) => `${BUILD_OPTIONS[x].icon} ${optionName(x)}`).join(' · ')) : h('div.order-line.muted', 'Modèle de série'),
      o.paint ? h('div.order-line', ['Peinture : ', h('span', paintInfo(o.paint)?.name || '')]) : null,
      h('div.order-line', o.warranty ? `🔧 Réparations gratuites pendant ${Math.round(o.warranty / 365)} ans` : '🔧 Réparations gratuites la première année'),
      h('div.order-line.muted', `Payé à la commande : ${money(o.paid)}`),
    ]),
  ]);
  dialog({ title: o.name || T.name, body: h('div', [h('p.muted', o.paint ? `${T.name} neuf, génération ${o.gen}, peint aux couleurs du chantier.` : `${T.name} neuf, génération ${o.gen}, aux couleurs de ${app.state.companies[o.owner].name}.`), h('div.order-cols', [h('div.order-ship', inspect), side])]), cls: 'order', buttons: [{ label: 'Fermer', value: null, kind: 'shut' }] });
}

// L'en-tête des fenêtres de commande : titre et sous-titre à gauche, la marque du chantier à droite.
const orderTop = (title, sub, tag) => h('div.order-top', [h('div', [h('h2', title), h('p.muted', sub)]), tag]);

// Les couleurs du chantier (data/paints.js, choix du propriétaire 2026-12-24), sous le navire : la livrée du modèle d'abord,
// puis les trois du chantier. now : la peinture choisie, null pour la livrée du modèle.
function paintPicker(app, { id, gen, yard, opts, now, pick }) {
  const company = app.company(), look = yardLook(id, gen, yard);
  const card = (paint, name) => h('button.paint-card', { type: 'button', class: now === paint ? 'on' : '', 'aria-pressed': String(now === paint), onclick: () => pick(paint) }, [
    h('span.paint-pic', { html: shipMarkup(id, { color: company.color, logo: company.logo, laden: true, seed: id, gen, buildOpts: opts, look, paint, slot: 'thumb', sky: true }) }),
    now === paint ? h('span.opt-check', '✔') : null,
    h('span.paint-name', name),
  ]);
  return h('div.paint-box', [
    h('div.paint-top', [h('span.order-head', 'Peinture'), h('span.muted.small', 'Aux couleurs du chantier, sans supplément')]),
    h('div.paint-cards', [card(null, 'De série'), ...yardPaints(yard).map((s) => card(s.id, s.name))]),
  ]);
}

async function orderWindow(app, id, yard) {
  const { state } = app;
  const company = app.company();
  const T = SHIP_TYPES[id], gen = genNow(state), lead = electricLead(company);
  const yards = act.yardsFor(company);
  let on = app.form.buildOpts || [];
  const optsOf = (list) => act.buildOpts(state, id, list, lead); // ce que ce modèle prend cette année
  const quote = (list) => act.newBuildQuote(state, company, id, yard, list);
  // Ce qu'une option ajoute à ce navire, les autres cochées ou non.
  const cost = (x) => {
    const without = on.filter((y) => y !== x), a = quote(without), b = quote([...without, x]);
    return { price: b.price - a.price, days: b.days - a.days };
  };
  const free = yards[yard].free || null; // l'option offerte par le chantier : cochée, sans prix ni délai
  const closed = (x) => (optsOf([x]).length ? null : `Pas de version électrique avant ${ELECTRIC.bigFrom - lead} pour ce modèle.`);
  const nameIn = h('input.input.order-name', { type: 'text', maxlength: 24, placeholder: 'Nom du navire (facultatif)', 'aria-label': 'Nom du navire (facultatif)', autocomplete: 'off' });
  const left = h('div.order-ship'), right = h('div.order-side'), sub = h('span'), foot = buyFoot(null);
  const pick = { bench: false }; // l'équipage qui attend un navire (ui/crewnext.js)
  let p = null, o = [], paint = null;
  const draw = () => {
    const q = quote(optsOf(on));
    o = q.opts; // avec l'option offerte
    const { price, aid, days, warranty } = q;
    p = purchase(app, price, true);
    paint = paintOf(yard, app.form.paint); // celle d'un autre chantier ne compte pas
    const model = { type: id, gen, opts: o, elecAhead: o.includes('electrique') ? lead : 0 }; // le navire tel qu'il serait livré
    left.replaceChildren(inspectBody({ typeId: id, color: company.color, logo: company.logo, laden: true, seed: id, look: yardLook(id, gen, yard), paint, compare: compareSets(app, id, false), ship: model, room: SHOWROOMS.includes(yard) ? `showroom:${yard}` : null,
      under: paintPicker(app, { id, gen, yard, opts: o, now: paint, pick: (v) => { app.form.paint = v; draw(); left.querySelector('.paint-card.on')?.focus(); } }) }));
    sub.textContent = paint ? `Neuf, génération ${gen}, peint aux couleurs du chantier. Payé à la commande.` : `Neuf, génération ${gen}, aux couleurs de ${company.name}. Payé à la commande.`;
    right.replaceChildren(
      h('div.order-head', 'Options de construction'),
      h('p.muted.small', 'Seulement au chantier, à la commande.'),
      optionRows(app, { on: o, cost, closed, free: free && { id: free, text: 'offert par le chantier' }, toggle: (x) => { if (x === free) return; on = on.includes(x) ? on.filter((y) => y !== x) : [...on, x]; app.form.buildOpts = on; draw(); } }),
      h('div.order-sum', [
        h('div.order-total', [h('span', 'Prix'), h('b', money(price))]),
        resaleEl(eco.resaleAt(state, id, { yardK: yards[yard].factor, aid, gen, opts: o, freeOpt: free })),
        h('div.order-line', `🏗 Livraison à ${portName(yard)} dans ${days} jours`),
        h('div.order-line', warranty ? `🔧 Réparations gratuites pendant ${Math.round(warranty / 365)} ans` : '🔧 Réparations gratuites la première année'),
        aid ? h('div.order-line.muted', `Aide de l'État : ${money(aid)}, en partie à rendre si vous le revendez avant ${eco.NEWBUILD_AID.years} ans.`) : null,
      ]),
      ...[crewOnBuying(state, company, id, pick, { days })].filter(Boolean),
      nameIn,
    );
    foot.replaceChildren(...[p.note].filter(Boolean));
    const btn = right.closest('.dialog')?.querySelector('[data-order-buy]');
    if (btn) { btn.replaceChildren(...payText(p.ok ? p.dialogLabel : 'Commander')); btn.disabled = !p.ok; }
  };
  draw();
  // La marque du chantier en haut à droite, face au titre (choix du propriétaire 2026-12-13 : jamais sur la photo).
  const body = h('div', [orderTop(T.name, sub, yardRibbon(yard, yards[yard])), h('div.order-cols', [left, right])]);
  const opened = dialog({ title: null, body, foot, cls: 'order order-build', buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: p.ok ? p.dialogLabel : 'Commander', value: 'buy', kind: 'pay', attrs: { 'data-order-buy': '', disabled: !p.ok } }] });
  const v = await opened;
  if (v === 'buy' && p.ok) app.act(() => act.orderNewShip(state, company.id, id, yard, nameIn.value, { loan: p.loan, opts: o, paint, bench: pick.bench }), { sound: 'pay' });
}

// Commande annulée (sim/yarddeal.js) : le navire dans la salle de son chantier, bassin à moitié vidé ; à droite ce
// qu'il a, son prix, sa revente, sa livraison, un nom, et l'achat (prêt de la banque possible).
export async function dealWindow(app) {
  const { state } = app;
  const d = state.yardDeal, company = app.company();
  if (!yardDealOpen(state)) return;
  const T = SHIP_TYPES[d.type], days = yardDealDays(state, d, company.id);
  const price = yardDealPrice(state, d, company.id), p = purchase(app, price, false);
  const model = { type: d.type, gen: d.gen, opts: d.opts };
  const inspect = inspectBody({ typeId: d.type, color: company.color, logo: company.logo, seed: d.type, compare: compareSets(app, d.type, false), ship: model });
  const room = SHOWROOMS.includes(d.yard) ? `showroom:${d.yard}@${YARD_DEAL.half}` : null;
  inspect.querySelector('.inspect-art').innerHTML = shipMarkup(d.type, { color: company.color, logo: company.logo, seed: d.type, gen: d.gen, buildOpts: d.opts, look: yardLook(d.type, d.gen, d.yard), slot: 'big', room, sky: true });
  const nameIn = h('input.input.order-name', { type: 'text', maxlength: 24, placeholder: 'Nom du navire (facultatif)', 'aria-label': 'Nom du navire (facultatif)', autocomplete: 'off' });
  const pick = { bench: false };
  const side = h('div.order-side', [
    h('div.order-head', 'Commande annulée'),
    h('p.muted.small', [h('span', { 'data-no-tr': '' }, yardBrand(d.yard)), h('span', ` : ${d.why}. À moitié construit.`)]),
    d.opts.length ? h('div.order-line', d.opts.map((x) => `${BUILD_OPTIONS[x].icon} ${optionName(x)}`).join(' · ')) : h('div.order-line.muted', 'Modèle de série'),
    h('div.order-sum', [
      h('div.order-total', [h('span', 'Prix'), h('b', money(price))]),
      resaleEl(yardDealResale(state, d)),
      h('div.order-line', `🏗 Livraison à ${portName(d.yard)} dans ${days} jours`),
      h('div.order-line', '🔧 Réparations gratuites la première année'),
      h('div.order-line.muted', `${pctOf(YARD_DEAL.cut)} sous le prix du chantier, sans aide de l'État. En vente jusqu'au ${date(d.until, true)} ; vos concurrents peuvent l'acheter avant vous.`),
    ]),
    crewOnBuying(state, company, d.type, pick, { days }),
    nameIn,
  ]);
  const tag = yardRibbon(d.yard, null, `Commande annulée : −${pctOf(YARD_DEAL.cut)}, livré en ${days} jours.`);
  const v = await dialog({ title: null, body: h('div', [orderTop(T.name, `Neuf, génération ${d.gen}, aux couleurs de ${company.name}. Payé à l'achat.`, tag), h('div.order-cols', [h('div.order-ship', inspect), side])]), foot: buyFoot(p.note), cls: 'order',
    buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: p.ok ? p.dialogLabel : 'Acheter', value: 'buy', kind: 'pay', attrs: { disabled: !p.ok } }] });
  if (v === 'buy' && p.ok) app.act(() => takeYardDeal(state, company.id, { loan: p.loan, name: nameIn.value, bench: pick.bench }), { sound: 'pay' });
}

// Ordres permanents dans la liste de la flotte : ↻ ligne régulière, 🧭 capitaine à la barre (📣 s'il vous appelle).
export function ordersBadge(s) {
  if (!s.orders) return null;
  const line = s.orders.kind === 'line';
  return h('span.tag.orders-tag', { title: s.orders.calling ? `Il vous appelle : ${s.orders.calling}.` : line ? 'Ligne régulière' : 'Capitaine à la barre' },
    `${s.orders.calling ? '📣 ' : ''}${line ? '↻' : '🧭'}`);
}
