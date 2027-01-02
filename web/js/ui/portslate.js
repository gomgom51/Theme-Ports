// La page d'un port (ui/panel-port.js), ses affaires (choix du propriétaire, 2027-01-02) : ses marchandises sur l'ardoise, un côté à la
// fois comme sur Marchés, et ses contrats sur des bons de papier, le mieux payé d'abord (« the port's screen shouldn't use the slate for
// contracts »). La ligne sous le pointeur répond sur la carte : où revendre ce que l'on achète ici, où va ce contrat.
import * as eco from '../sim/economy.js';
import { portName } from '../sim/core.js';
import { isEmbargoed } from '../sim/shady.js';
import { loadText } from '../sim/trident/mandate.js';
import { GOODS } from '../data/goods.js';
import { PORTS } from '../data/ports.js';
import { h, money, tonnes } from './dom.js';
import { flagEl } from './flags.js';
import { priceText, sideList, sideToggle, slatePorts } from './marketslate.js';
import { contractPay } from './panel-ship-contracts.js';
import { shipperLogo } from './shipperlogo.js';

const GOOD_RANK = 5; // « bon prix » : parmi les cinq meilleurs ports du monde, au prix seul (embargo compris)
const JOBS = 8; // contrats montrés avant « Tous les contrats »
const LESS = { buy: 'Moins cher ailleurs', sell: 'Mieux payé ailleurs' };

// Ce que la carte montre pour la ligne pointée, gardé quand le panneau se refait sous le pointeur, oublié dès que plus rien n'est pointé.
let pointed = null;
export const pointedPorts = (id) => {
  if (!document.querySelector('.port-page :is(.mk-row, .pt-job):hover')) pointed = null;
  return pointed?.id === id ? pointed.ports : null;
};
function answers(app, id, list, key) {
  const show = (ports) => { pointed = ports && { id, ports }; app.map.setMatchPorts(ports); };
  const enter = () => { const tags = list(); show(Object.assign(tags.map((o) => o.to), { prices: { id: key, still: true, from: id, list: tags } })); };
  return { onmouseenter: enter, onmouseleave: () => show(null) };
}

// Ses marchandises d'un côté, chacune avec son rang parmi les ports du monde ; les bons prix d'abord.
function ranked(state, id, side) {
  return Object.keys(side === 'buy' ? PORTS[id].exp : PORTS[id].imp).map((g) => {
    const ports = sideList(state, g, side), own = ports.find((r) => r.p === id);
    if (!own) return null;
    const rank = 1 + ports.filter((r) => !r.fixed && (side === 'buy' ? r.v < own.v : r.v > own.v)).length;
    return { g, rank, of: ports.length, good: !own.fixed && rank <= GOOD_RANK };
  }).filter(Boolean).sort((a, b) => b.good - a.good || a.rank / a.of - b.rank / b.of);
}

// Deux colonnes, lues de haut en bas : une pour « bon prix ici », une pour le reste quand elles se valent, sinon le tout coupé au milieu ;
// un titre ne reste jamais seul au bas de la première.
function halves(good, less, row, side) {
  const head = (text) => h('div.mk-less', text);
  if (!good.length || !less.length) { const rows = [...good, ...less].map(row), cut = Math.ceil(rows.length / 2); return [rows.slice(0, cut), rows.slice(cut)]; }
  const cells = [head('Bon prix ici'), ...good.map(row), head(LESS[side]), ...less.map(row)], half = Math.ceil(cells.length / 2);
  const cut = Math.max(good.length, less.length) <= half || half === good.length + 2 ? good.length + 1 : half;
  return [cells.slice(0, cut), cells.slice(cut)];
}

export function portSlate(app, id) {
  const { state } = app, side = app.form.portSide || 'buy', other = side === 'buy' ? 'sell' : 'buy', rows = ranked(state, id, side);
  const elsewhere = (g) => () => slatePorts(g, other, sideList(state, g, other).filter((r) => r.p !== id)).prices.list;
  const row = ({ g, rank, of }) => h('button.mk-row', {
    type: 'button', onclick: () => { Object.assign(app.form, { good: g, marketSide: other }); app.open('markets'); }, ...answers(app, id, elsewhere(g), `${g}|${other}`) }, [
    h('span.mk-ic', GOODS[g].icon), h('span.mk-name', GOODS[g].name), side === 'buy' ? h('span.mk-stock', tonnes(eco.availableStock(state, id, g))) : null,
    h('b.mk-price', { title: `Prix n° ${rank} sur ${of} ports, le meilleur d'abord.` }, priceText(state, id, g, side))]);
  return h('div.mk-slate.pt-slate', [sideToggle(side, (k) => { app.form.portSide = k; app.refresh(); }),
    rows.length ? h('div.mk-halves', halves(rows.filter((r) => r.good), rows.filter((r) => !r.good), row, side).map((half) => h('div.mk-side', half))) : h('p.mk-wait', 'Rien')]);
}

// Un contrat est un bon de chargement : la plaque du chargeur, où il va, ce qu'il emporte et ce qu'il paie. L'aide d'urgence d'abord :
// sa carte d'opportunité mène ici.
export function portJobs(app, id) {
  const { state } = app, all = !!app.form.allJobs;
  const jobs = state.contracts.filter((c) => c.from === id && c.takenBy === null && eco.cargoOpen(c, app.ui.activeCompany))
    .map((c) => ({ c, pay: contractPay(state, app.company(), c) })).sort((a, b) => !!b.c.charity - !!a.c.charity || b.pay - a.pay);
  const slip = ({ c, pay }) => h('button.pt-job', { type: 'button', 'data-no-city': '', onclick: () => app.focusPort(c.to),
    ...answers(app, id, () => [{ to: c.to, emb: isEmbargoed(c.to), sum: money(pay), top: true }], `c${c.id}`) }, [
    shipperLogo(c.client) || h('span.shipper-logo', c.charity ? '❤' : GOODS[c.good].icon),
    h('span.pt-jmain', [h('b', [flagEl(PORTS[c.to].flag), h('span', portName(c.to))]), h('span.muted', [GOODS[c.good].icon, ' ', h('span', GOODS[c.good].name), ' · ', loadText(c)])]),
    h('b.pt-jpay', money(pay))]);
  return [h('div.pt-jobs-head', [h('h3', `Contrats au départ (${jobs.length})`), jobs.length > JOBS ? h('button.btn.small', {
    type: 'button', onclick: () => { app.form.allJobs = !all; app.refresh(); } }, all ? 'Les mieux payés' : `Tous les contrats (${jobs.length})`) : null]),
  jobs.length ? h('div.pt-jobs', (all ? jobs : jobs.slice(0, JOBS)).map(slip)) : h('p.muted', 'Aucun pour le moment.')];
}
