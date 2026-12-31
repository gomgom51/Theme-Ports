// S'arrêter en chemin pour le défi de l'été (sim/trident/stop.js, doc 19 ; choix du propriétaire, 2026-12-31) : dans les fenêtres des
// quatre jeux qui demandent une escale, une ligne par navire qui a déjà où aller, avec ce que l'escale fait au contrat à bord ; un double
// clic sur l'un de ces ports, sur la carte, fait la même chose pour le navire choisi. La fenêtre du oui dit tout avant (règle n° 1).
import { PORTS } from '../data/ports.js';
import { portName, shipById } from '../sim/core.js';
import { haversineNm, makeRoute } from '../sim/routing.js';
import { orderK } from '../sim/order.js';
import { piracyNow, piracyRisk } from '../sim/piracy.js';
import { dropStop, goesTo, stopAt, stopBlock, stopPorts, stopQuote, stopTimes, stopWhy } from '../sim/trident/stop.js';
import { artForShip } from './shipart.js';
import { darkLines, grudgeLine } from './dark.js';
import { h, date, days, dialog, money, tips, tonnes } from './dom.js';
import { portStormText } from './hurricane.js';
import { piracyLine } from './piracy.js';
import { portRiskLines, spillLine } from './risk.js';
import { shadyLines } from './shady.js';
import { line, row, sumLine, whereIs } from './summerkit.js';
import { sign, signBad, signsEl } from './tile.js';

const MOST = 3, LOOK = 6; // lignes montrées ; navires dont on calcule la route, les plus proches à vol d'oiseau
const nm = (a, b) => haversineNm(a.lon, a.lat, b.lon, b.lat);
const lateDays = (L) => { const n = Math.max(1, Math.round(L.days)); return n > 1 ? `${n} jours de retard` : '1 jour de retard'; };
const trustLost = (L) => { const n = Math.round(L.trust); return n > 1 ? `Livré en retard : ${n} points de confiance perdus.` : 'Livré en retard : 1 point de confiance perdu.'; };

// Ce que l'escale fait au contrat, en signes (les mêmes que sur un contrat, ui/panel-ship-contracts.js) ; rien sans contrat à bord.
function stopSigns(ship, q) {
  const L = q.late;
  if (!ship.cargo?.contractId) return null;
  if (!L) return signsEl([sign('⏳', 'contrat toujours à l\'heure')]);
  return signsEl([signBad('⏰', lateDays(L)), L.money >= 500 ? signBad('💰', `−${money(L.money)}`, `Payé ${money(L.money)} de moins, à cause du retard.`) : null, L.trust >= 0.5 ? signBad('🤝', `▼ ${Math.round(L.trust)}`, trustLost(L)) : null]);
}
const costTip = (q) => tips([`Carburant : ${money(q.fuel)}`, `Droits de port : ${money(q.dues)}`, q.tolls ? `Péages : ${money(q.tolls)}` : null]);

// Ce que fait le navire à cette escale, puis où il repart.
const DOES = {
  search: (to) => `Il fouille le port pendant un jour, cargaison à bord, puis repart tout seul vers ${to}.`,
  piece: (to) => `Il charge la pièce en une demi-journée, à côté de sa cargaison, puis repart tout seul vers ${to}.`,
  home: (to) => `Il laisse sa pièce au chantier, puis repart tout seul vers ${to}.`,
  sell: (to) => `Il vend la cargaison de Max au cours du jour, puis repart tout seul vers ${to}.`,
  case: (to) => `Il prend la mallette si elle y est encore, puis repart tout seul vers ${to}.`,
};
// Les pirates de la nouvelle route, s'ils y sont plus à craindre que sur le reste de celle d'aujourd'hui.
function pirates(app, ship, q) {
  const { state, ctx } = app, v = ship.voyage;
  if (!v) return null; // à quai : le risque se lit sur la carte du départ, comme toujours
  const c = state.companies[ship.owner], ok = orderK(state, 'pirates'), now = piracyNow(state, ship), risk = (r) => piracyRisk(ship, r, v.speed, c, ok, now, !!v.guards)?.attack || 0;
  const old = ctx.shipRoute(ship), i = old.cum.findIndex((x) => x >= v.progress), route = makeRoute(q.points);
  return risk(route) > (i >= 0 && i < old.points.length - 1 ? risk(makeRoute(old.points.slice(i))) : 0) + 0.005 ? piracyLine(ship, route, v.speed, c, ok, now) : null;
}
// Ce qu'un retard ferait perdre en plus de l'argent et de la confiance.
const lateMore = (c) => (c.charity ? 'Aide d\'urgence en retard : pas de gain de vertu.' : c.council ? 'Contrat du Conseil maritime en retard : ni confiance ni vertu gagnées.' : c.navy != null ? 'Cargaison promise à la marine : en retard, elle ne compte plus pour l\'opération.' : null);
function tradeLate(state, ship, q) {
  const t = (state.tenders || []).find((x) => x.port === q.to && x.commits.some((k) => k.shipId === ship.id)), l = ship.lotBuy != null ? (state.lots || []).find((x) => x.id === ship.lotBuy) : null;
  if (t && q.eta > t.until) return `L'appel d'offres de ${portName(t.port)} finit le ${date(t.until, true)} : il arriverait trop tard.`;
  return l && q.eta > l.until ? `Le lot soldé de ${portName(l.port)} part le ${date(l.until, true)} : il arriverait trop tard.` : null;
}

// La fenêtre du oui : les jours, ce que cela coûte, le retard, les risques de ce port. Vrai si c'est fait.
export async function askStop(app, ship, port) {
  const { state, ctx } = app, q = stopQuote(state, ctx, ship, port);
  if (q.error) { app.toast(q.error, { kind: 'warn', timeout: 5000 }); return false; }
  const L = q.late, to = portName(q.to), more = L?.first ? lateMore(L.c) : null, trade = tradeLate(state, ship, q), storm = portStormText(state, port);
  const risks = [pirates(app, ship, q), spillLine(state, ship, null, port, makeRoute(q.points), { onlyFragile: true }), ...portRiskLines(state, ship, port), ...shadyLines(state, ship, port, { general: false }),
    ...(ship.cargo ? [grudgeLine(state, state.companies[ship.owner], port)] : darkLines(state, ship, port))].filter(Boolean); // une vendetta ne vise que les cales vides
  const warn = (text) => (text ? h('p.small.warn-text', `⚠ ${text}`) : null), before = app.basePreview;
  app.setPreview({ points: q.points });
  const yes = await dialog({
    title: `Arrêter le ${ship.name} à ${portName(port)} ?`, cls: 'tri-stop', shake: false,
    body: h('div', [
      h('p', DOES[q.k](to)),
      sumLine(`Escale à ${portName(port)}`, date(q.reach, true)), sumLine('Temps perdu', `+${days(q.days)}`),
      sumLine('Carburant', money(q.fuel)), sumLine('Droits de port', money(q.dues)), q.tolls ? sumLine('Péages', money(q.tolls)) : null,
      q.add ? h('p.small', `Ses soutes ont juste de quoi finir sa route : ${tonnes(q.add)} lui sont livrées en mer, ${money(q.addCost)} payés en disant oui.`) : null,
      sumLine(`Ensuite à ${to}`, date(q.eta, true), 'total'),
      L ? h('div.tri-late', [h('b', lateDays(L)), L.money >= 500 ? h('span', `Payé ${money(L.money)} de moins, à cause du retard.`) : null, L.trust >= 0.5 ? h('span', trustLost(L)) : null]) : ship.cargo?.contractId ? h('p.small.pos', '⏳ Le contrat à bord reste à l\'heure.') : null,
      warn(more), warn(trade), warn(storm), risks.length ? h('div.risk-box.compact', risks) : null,
    ]),
    buttons: [{ label: 'Garder ce cap', value: false, kind: 'ghost' }, { label: 'S\'y arrêter', value: true, kind: 'primary' }],
  });
  app.setPreview(before || null);
  return !!yes && !!app.act(() => stopAt(state, ctx, ship.id, port), { sound: 'sail' })?.ok;
}
const resumeButton = (app, ship, redraw) => h('button.btn.small.ghost', { onclick: () => { app.act(() => dropStop(app.state, app.ctx, ship.id), { sound: 'sail' }); redraw?.(); } }, 'Reprendre sa route');
const stopText = (T) => `escale à ${portName(T.port)} le ${date(T.reach, true)}, puis ${portName(T.to)} le ${date(T.eta, true)}`;

// Dans la fenêtre d'un jeu : les navires de `ships` qui vont s'y arrêter, puis ceux qui le peuvent (`offer`), le plus tôt sur place d'abord.
// what(port) : ce qui l'y attend ; worth(port) : ce que cela rapporte, en dollars, quand les ports ne se valent pas (sinon, le plus proche) ;
// side(ship) : ce qui se montre à côté du bouton ; many : plusieurs ports pour un même navire, montré juste au-dessus.
export function stopRows(app, ships, ports, redraw, { offer = true, what = null, worth = null, side = null, many = false } = {}) {
  const { state, ctx } = app, going = ships.map((s) => ({ s, T: stopTimes(state, ctx, s) })).filter((x) => x.T);
  const out = going.map(({ s, T }) => row(state, s, stopText(T), h('div.tri-go', [side?.(s), resumeButton(app, s, redraw)]), 'on'));
  if (!offer || !ports.length) return out;
  // À vol d'oiseau d'abord : la route d'un navire en mer se cherche, on ne le fait que pour les plus proches.
  const aside = ships.filter((s) => !s.stop && !stopBlock(state, s)).map((s) => {
    const here = s.status === 'sea' ? ctx.shipPosition(s) : PORTS[s.port], to = PORTS[goesTo(state, s)];
    const at = ports.filter((p) => p !== goesTo(state, s) && p !== s.port && !stopWhy(state, s, p)).map((p) => ({ p, far: nm(here, PORTS[p]) + (worth ? 0 : nm(PORTS[p], to)) })).sort((a, b) => a.far - b.far);
    return { s, at: many ? at : at.slice(0, 3), near: at[0]?.far };
  }).filter((x) => x.at.length).sort((a, b) => a.near - b.near).slice(0, LOOK);
  const best = aside.flatMap(({ s, at }) => {
    const all = at.map(({ p }) => ({ s, p, q: stopQuote(state, ctx, s, p) })).filter((x) => !x.q.error);
    const net = (x) => (worth ? worth(x.p) - x.q.cost - (x.q.late?.money || 0) : -x.q.days);
    return all.sort((a, b) => net(b) - net(a)).slice(0, many ? MOST : 1);
  });
  if (!many) best.sort((a, b) => a.q.reach - b.q.reach);
  return [...out, ...best.slice(0, MOST).map(({ s, p, q }) => h('div.tri-row', { class: many ? 'tri-stopport' : null }, [
    many ? null : h('span.tri-art', { html: artForShip(state, s, { sky: false, slot: 'thumb' }) }),
    h('div.tri-row-main', [many ? h('div.tri-name', portName(p)) : h('div.tri-name', { 'data-no-tr': '' }, s.name), many ? null : h('div.small.muted', whereIs(state, s)), what ? h('div.small', what(p)) : null, stopSigns(s, q)]),
    h('div.tri-go.tri-stopgo', [side?.(s), h('button.btn.small.primary', { title: 'Sur la carte, un double clic sur ce port fait la même chose pour le navire choisi.', onclick: async () => { if (await askStop(app, s, p)) redraw?.(); } }, ports.length > 1 && !many ? `S'arrêter à ${portName(p)}` : 'S\'y arrêter en chemin'),
      h('span.small.muted', { title: costTip(q) }, `sur place le ${date(q.reach, true)} · voyage +${days(q.days)} · coût ${money(q.cost)}`)]),
  ]))];
}
// Sur la page du navire : l'escale qui l'attend, et de quoi y renoncer.
export function stopLine(app, ship) {
  const T = ship.owner === app.ui.activeCompany ? stopTimes(app.state, app.ctx, ship) : null;
  return T ? line('🔱 ', h('b', 'Pour le Trident :'), h('span', stopText(T)), ' ', resumeButton(app, ship)) : null;
}
// Double clic sur une ville de la carte, un navire déjà en voyage choisi : l'escale, si cette ville sert au défi. Vrai si c'est pris.
export function stopFromMap(app, ship, port) {
  const { state } = app;
  if (!stopPorts(state).includes(port) || goesTo(state, ship) === port || stopWhy(state, ship, port)) return false;
  const why = stopBlock(state, ship);
  if (why && ship.status !== 'sea' && !ship.cargo?.contractId) return false; // libre de partir : le départ ordinaire
  if (why) app.toast(why, { kind: 'warn', timeout: 5000 }); else askStop(app, shipById(state, ship.id), port).then((yes) => yes && app.open('ship', ship.id)); // sa page le dit ; le premier clic avait ouvert celle de la ville
  return true;
}
