// Les récifs à l'écran (sim/reefs.js, choix du propriétaire 2026-12-23) : la carte d'opportunité d'un récif à replanter, la
// fenêtre d'un récif (ouverte par son signe sur la carte, ou par la carte d'opportunité), et ce qu'un départ doit en dire
// (règle n° 1) : le détour d'un navire profond, et la marée noire sur un récif que sa route traverse.
import { REEF } from '../data/reefs.js';
import { portName, shipById } from '../sim/core.js';
import { reefById, reefName, reefsOn, reefAid, canHelp, payBlock, payReef } from '../sim/reefs.js';
import { FRAGILE, isPolluting } from '../sim/pollution.js';
import { aidVirtue } from '../sim/dark.js';
import { h, money, num, tonnes, date, numMax1, dialog, payText } from './dom.js';
import { reefEmblem } from './mapflag.js';
import { pixelRatio } from './scale.js';

// Le corail du pavillon des récifs, comme icône.
export function reefIcon(size = 18, hurt = false) {
  const c = h('canvas.reef-icon', { 'aria-hidden': 'true', style: { width: `${size}px`, height: `${size}px` } });
  c.width = c.height = Math.round(size * pixelRatio());
  reefEmblem(c.getContext('2d'), c.width, hurt);
  return c;
}
const CAUSE = {
  maree: 'une marée noire', chaleur: 'une vague de chaleur', etranger: 'la marée noire d\'un pétrolier étranger',
};
const company = (state, id) => h('b', { 'data-no-tr': '' }, state.companies[id]?.name || '?');
export const reefCause = (state, r) => h('span', [h('span', `Blanchi le ${date(r.t, true)} par ${CAUSE[r.cause]}`), ...(r.by != null ? [' (', company(state, r.by), ')'] : []), '.']);

// La fenêtre d'un récif : son état, de quoi le replanter, et ses deux règles.
export function reefWindow(app, id) {
  const { state } = app, z = reefById(id), co = app.company();
  const pay = (close) => {
    if (!app.act(() => payReef(state, co, id), { sound: 'cash' })?.ok) return;
    app.toast(`Récif replanté : ses couleurs reviennent vers le ${date(state.reefs[id].until, true)}, vertu +${REEF.payVirtue}.`, { kind: 'money' });
    close(true);
  };
  const body = (close) => {
    const r = state.reefs[id], aid = reefAid(state, id), ship = aid && shipById(state, aid.takenBy), no = payBlock(state, co, id);
    const ways = r && canHelp(state, id) ? [
      h('div.reef-way', [h('span.grow', [h('b', 'Payer le replantage'), h('span.sub', no || 'Tout de suite, sans navire')]), h('span.reef-gain', `💚 +${REEF.payVirtue}`),
        h('button.btn.pay.small', { disabled: !!no, onclick: () => pay(close) }, payText(money(REEF.pay)))]),
      aid && !ship ? h('div.reef-way', [h('span.grow', [h('b', 'Apporter de jeunes coraux'), h('span.sub', `${tonnes(aid.qty)} de ${portName(aid.from)} à ${portName(aid.to)}, payées ${money(aid.pay)}`)]), h('span.reef-gain', `💚 +${numMax1(aidVirtue(state, co, aid))}`),
        h('button.btn.small', { onclick: () => { close(true); app.open('port', aid.from); } }, portName(aid.from))]) : null,
    ] : [];
    return h('div.reef-body', [
      r ? h('p.reef-state', [reefIcon(34, true), h('span', [reefCause(state, r), ' ', r.helped != null ? h('span', [h('span', 'Replanté par'), ' ', company(state, r.helped), '. ']) : null, h('b', `Couleurs de retour vers le ${date(r.until, true)}.`)])])
        : h('p.reef-state', [reefIcon(34), h('b', 'Ce récif est en bonne santé.')]),
      ...ways,
      ways.length ? h('p.hint', `Replanté, il retrouve ses couleurs en ${num(REEF.heal / 30)} mois. Seule la première compagnie gagne la vertu.`) : null,
      h('ul.reef-rules', [
        h('li', `Une marée noire ici coûte ${FRAGILE.virtue} de vertu, et le nettoyage est au prix d'une côte fragile.`),
        h('li', z.open ? 'Un chenal profond le traverse : tous les navires y passent.' : `Les navires de plus de ${num(REEF.draft)} m de tirant d'eau le contournent d'eux-mêmes.`),
      ]),
    ]);
  };
  return dialog({ title: z.name, body, buttons: [{ label: 'Fermer', value: null, kind: 'shut' }] });
}
export function openReef(app, id) {
  const z = reefById(id);
  app.map.centerOn(z.lon, z.lat, Math.max(app.map.view.scale, 4));
  return reefWindow(app, id);
}

// ---------- Avant un départ ----------
// Trop profond pour les récifs : le détour, en milles (null s'il n'en fait pas).
export function reefDetour(state, ctx, ship, to) {
  const closed = ctx.closedCanals(state, ship);
  if (!closed.includes('recifs')) return null;
  const nm = ctx.distanceInfo(ship.port, to, closed)?.nm, direct = ctx.distanceInfo(ship.port, to, closed.filter((c) => c !== 'recifs'))?.nm;
  const d = Math.round(nm - direct);
  return d >= 5 ? h('div.risk-line', `🧭 Plus de ${num(REEF.draft)} m de tirant d'eau : il contourne les récifs, ${num(d)} milles de plus (déjà comptés).`) : null;
}
// Une cargaison polluante sur une route qui traverse un récif : ce que coûterait une marée noire.
const names = (ids) => ids.map(reefName).join(', ');
export const reefRisk = (ids) => (ids.length ? `Sa route traverse un récif de corail (${names(ids)}) : une marée noire y coûterait ${FRAGILE.virtue} points de vertu, et le blanchirait pour ${REEF.years} ans.` : null);
// La même, avant de signer un contrat (route : celle de ce navire).
export function reefLine(contract, route) {
  const text = isPolluting(contract.good) ? reefRisk(reefsOn(route)) : null;
  return text ? h('div.risk-line.warn-text', text) : null;
}
