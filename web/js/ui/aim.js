// Faire passer un navire par un point de la mer pour le défi de l'été (sim/trident/detour.js, doc 19). Le joueur vise sur la carte
// (map.aim, ui/map.js), lit ce que cela coûte, puis dit oui (règle n° 1). Le même chiffre se lit partout : la fenêtre du défi, la page
// du navire en mer et la carte du départ (ui/panel-ship-sail.js).
import { TRIDENT } from '../data/trident.js';
import { callSpot, detourQuote, detourWhy, nextSpot, sendBy, spotHours, whaleSpot } from '../sim/trident/detour.js';
import { live } from '../sim/trident/kit.js';
import { isEntered } from '../sim/trident/enter.js';
import { openCall, openCalls } from '../sim/trident/call.js';
import { podName } from '../sim/trident/whales.js';
import { haversineNm } from '../sim/routing.js';
import { portName } from '../sim/core.js';
import { h, date, days, dialog, money, num, tonnes } from './dom.js';
import { uiScale } from './scale.js';
import { closeWindow, sumLine } from './summerkit.js';

const D = 24, BESIDE = 40; // BESIDE : la place gardée entre la fenêtre du prix et le cercle du point choisi, en px de l'interface
// La carte attend un clic en mer : { lon, lat }, ou null (Annuler, Échap). Le temps s'arrête (main.js regarde map.aim).
function aimAt(app, text, ring) {
  return new Promise((resolve) => {
    const { map } = app, land = app.ctx.router;
    const end = (v) => { map.aim = null; map.over.style.cursor = ''; bar.remove(); document.removeEventListener('keydown', key, true); document.removeEventListener('pointerdown', away, true); resolve(v); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); end(null); } };
    const away = (e) => { if (e.target !== map.over && !bar.contains(e.target) && !e.target.closest?.('.toast, .panel-grip')) end(null); }; // il clique ailleurs : il fait autre chose
    const bar = h('div.aim-bar', { role: 'status' }, [h('span', text), h('button.btn.small', { onclick: () => end(null) }, 'Annuler')]);
    document.getElementById('dialogs').before(bar);
    document.addEventListener('keydown', key, true);
    document.addEventListener('pointerdown', away, true);
    map.aim = { ring, at: null, pick: (lon, lat) => { if (land.land[land.cellOf(lon, lat)]) app.toast('Il faut viser la mer.', { kind: 'warn', timeout: 3500 }); else end({ lon, lat }); } };
  });
}
// Ce que coûte ce passage, en quelques lignes.
const quoteLines = (ship, q, to) => [
  sumLine('Au point choisi', date(q.reach, true)),
  sumLine('Temps perdu', q.days < 0.05 ? 'aucun' : `+${days(q.days)}`),
  sumLine('Carburant du détour', q.fuelT < 0.5 ? 'aucun' : `${tonnes(q.fuelT)}, ${money(q.cost)}`),
  q.add ? h('p.small', `Ses soutes ont juste de quoi finir sa route : ${tonnes(q.add)} lui sont livrées en mer, ${money(q.pay)} payés en disant oui.`) : null,
  sumLine(`Arrivée à ${portName(to)}`, date(q.eta, true), 'total'),
  q.late ? h('p.small.warn-text', '⚠ Avec ce détour, le contrat à bord arrivera en retard.') : null,
];
// Une ligne pour ce passage : « +1,5 j · 14 000 $ · sur place le 12 juillet ».
const quoteLine = (q) => [q.days < 0.05 ? 'sur sa route' : `+${days(q.days)}`, q.fuelT < 0.5 ? null : money(q.cost), `sur place le ${date(q.reach, true)}`].filter(Boolean).join(' · ');

// Le groupe le plus proche du point, et ce que lundi permet d'en dire ce jour-là.
function podHint(now, spot, q) {
  const W = TRIDENT.whales, p = now.data.pods.map((o) => ({ o, nm: haversineNm(o.seen.lon, o.seen.lat, spot.lon, spot.lat) })).sort((a, b) => a.nm - b.nm)[0], d = (q.reach - p.o.seen.t) / D;
  return h('p.small', `Le groupe le plus proche : ${podName(p.o.id).replace(/^Les/, 'les')}, à ${num(p.nm)} milles de ce point le ${date(p.o.seen.t, true)}. Quand votre navire y sera, elles auront fait entre ${num(W.slow * d)} et ${num(W.fast * d)} milles. Il voit à ${W.near} milles.`);
}
// La fenêtre du prix est au milieu de l'écran, comme les autres (choix du propriétaire, 2026-12-31). Quand elle cache le point
// choisi, la carte glisse de côté, juste assez pour le montrer à côté d'elle : du côté le plus proche qui n'est pas pris.
function showBeside(map, { at, ring }) {
  const box = document.querySelector('.dialog.aimed');
  if (!box) return;
  // Les tailles de mise en page, pas getBoundingClientRect : la fenêtre arrive en grandissant (ui/motion.js).
  const z = uiScale(), gap = BESIDE * z + (ring / 60) * map.view.scale / Math.max(0.3, Math.cos((at.lat * Math.PI) / 180)), [x, y] = map.toScreen(at.lon, at.lat);
  const left = box.offsetLeft * z - gap, right = (box.offsetLeft + box.offsetWidth) * z + gap, top = box.offsetTop * z - gap, bottom = (box.offsetTop + box.offsetHeight) * z + gap;
  if (x <= left || x >= right || y <= top || y >= bottom) return;
  const sides = [left, right].sort((a, b) => Math.abs(a - x) - Math.abs(b - x)), to = sides.find((v) => v > 0 && v < map.visibleRight() && !map.covered(v, y)) ?? sides[0], V = map.view;
  map.glideTo(V.cx - (to - x) / V.scale, V.cy, V.scale);
}
// Viser un point pour ce navire (en mer, ou à quai vers `to`), jusqu'au oui ou à l'abandon. done : ensuite.
export async function pickSpot(app, ship, { to = null, speed = null, done = null } = {}) {
  const { state, ctx } = app, now = live(state, 'whales');
  closeWindow();
  if (now) for (;;) {
    const at = await aimAt(app, `Où faire passer le ${ship.name} ? Cliquez un point de la mer.`, TRIDENT.whales.near);
    if (!at) break;
    const spot = whaleSpot(at), why = detourWhy(state, ship, spot), q = why ? { error: why } : detourQuote(state, ctx, ship, spot, to, speed);
    if (q.error) { app.toast(q.error, { kind: 'warn', timeout: 5000 }); continue; }
    const before = app.basePreview;
    app.setPreview({ points: q.points }); app.map.aimed = { at, ring: TRIDENT.whales.near };
    const asked = dialog({ title: `Faire passer le ${ship.name} par ici ?`, cls: 'aimed', shake: false, body: h('div', [...quoteLines(ship, q, to || ship.voyage.to), podHint(now, spot, q), h('p.muted.small', `Il ralentit à ${TRIDENT.whales.kn} nœuds dans ces eaux, puis reprend sa route.`)]),
      buttons: [{ label: 'Renoncer', value: null, kind: 'ghost' }, { label: 'Un autre point', value: 'again' }, { label: 'Passer par ici', value: 'yes', kind: 'primary' }] });
    showBeside(app.map, app.map.aimed);
    const v = await asked;
    app.setPreview(before || null); app.map.aimed = null;
    if (v === 'again') continue;
    if (v === 'yes') app.act(() => sendBy(state, ctx, ship.id, spot, to), { sound: 'sail' });
    break;
  }
  done?.();
}

// ---------- Sur la page du navire, dans la fenêtre du défi ----------
// Ce navire va-t-il déjà passer quelque part ? « Appel numéro 3, sur place le 12 juillet », ou null.
export function spotText(state, ship) {
  const s = nextSpot(ship), now = s && live(state, s.k);
  if (!now) return null;
  const when = ship.status === 'sea' ? `, sur place le ${date(state.t + spotHours(ship, s), true)}` : '';
  return s.k === 'call' ? `Il va vers l'appel numéro ${now.data.calls.find((c) => c.id === s.id)?.n}${when}` : ship.status === 'sea' ? `Il passera par le point choisi le ${date(state.t + spotHours(ship, s), true)}` : 'Il passera par le point choisi';
}
// Le bouton d'un détour vers cet appel, avec ce qu'il coûte ; ou pourquoi non.
export function callButton(app, ship, c, redraw = null) {
  const { state, ctx } = app, spot = callSpot(c), why = detourWhy(state, ship, spot), now = nextSpot(ship);
  if (why) return h('span.small.muted', why);
  if (now?.k === 'call' && now.id === c.id) return h('b.small.pos', spotText(state, ship));
  if (ship.status !== 'sea') return h('span.small.muted', 'À quai : le détour se choisit avec la destination.');
  const q = detourQuote(state, ctx, ship, spot);
  if (q.error) return h('span.small.muted', q.error);
  const late = q.reach > c.until;
  return h('div.tri-go', [h('button.btn.small', { class: late ? '' : 'primary', disabled: late, onclick: () => { app.act(() => sendBy(state, ctx, ship.id, spot), { sound: 'sail' }); redraw?.(); } }, 'Y envoyer le navire'), h('span.small', { class: late || q.late ? 'neg' : 'muted' }, late ? `trop loin : ${quoteLine(q)}` : q.late ? `${quoteLine(q)} · le contrat à bord sera en retard` : quoteLine(q))]);
}
// La carte du départ (à quai) : les points en mer que ce navire peut passer en allant vers `dest`, ou rien.
export function departSpots(app, ship, dest, speed) {
  const { state, ctx } = app, now = live(state);
  if (!now || (now.game !== 'call' && now.game !== 'whales') || !isEntered(now, ship)) return null;
  const on = ship.via?.to === dest && (ship.via.k !== 'call' || openCall(now.data.calls.find((c) => c.id === ship.via.id) || { over: true })) ? ship.via : null;
  const drop = () => app.act(() => sendBy(state, ctx, ship.id, null));
  if (now.game === 'whales') return h('div.tri-tick', on ? [`🔱 Il passera par le point choisi pour les baleines, ${quoteLine(detourQuote(state, ctx, ship, on, dest, speed))}`, ' ', h('button.btn.small.ghost', { onclick: drop }, 'Y renoncer')]
    : ['🔱 ', h('button.btn.small', { onclick: () => pickSpot(app, ship, { to: dest, speed }) }, 'Passer voir les baleines : choisir un point'), h('span.muted', ` · il voit à ${TRIDENT.whales.near} milles`)]);
  const list = openCalls(now).map((c) => ({ c, spot: callSpot(c) })).map((x) => ({ ...x, q: detourQuote(state, ctx, ship, x.spot, dest, speed) })).filter((x) => !x.q.error);
  return list.length ? h('div', list.map(({ c, spot, q }) => {
    const late = q.reach > c.until, tick = on?.id === c.id;
    if (late) return h('div.tri-tick.off', `🔱 Appel numéro ${c.n} : trop loin, ${quoteLine(q)}`);
    return h('label.check.tri-tick', [h('input', { type: 'checkbox', checked: tick, onchange: (e) => (e.target.checked ? app.act(() => sendBy(state, ctx, ship.id, spot, dest)) : drop()) }), ' ', h('span', `🔱 Passer par l'appel numéro ${c.n}, ${c.people} personnes`), ' ', h('span', { class: q.late ? 'neg' : 'muted' }, ['· ', h('span', q.late ? `${quoteLine(q)} · le contrat à bord sera en retard` : quoteLine(q))])]);
  })) : null;
}
