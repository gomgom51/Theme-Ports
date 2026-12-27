import { SHIP_TYPES } from '../data/ships.js';
import { PORTS } from '../data/ports.js';
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { inspectionThreshold, SEAWORTHY, STORM_SINK_BELOW } from '../sim/incidents.js';
import { DEFECT, DEFECTS } from '../data/defects.js';
import { TRIDENT } from '../data/trident.js';
import { HOURS_PER_DAY } from '../sim/util.js';
import { money, num, num1, pctOf } from '../sim/format.js';
import { selfRepairMax, autoFuel, tankOf, isElectric, isSail, realKnots } from '../sim/tech.js';
import { burnMod } from '../sim/equipment.js';
import { defectBurn, defectSpeed } from '../sim/defects.js';

// Jauges d'un navire : cuve graduée et barre de coque marquée (choix du propriétaire, option A).
// La cuve : verre cerclé de laiton, graduations, niveau du fuel, trait bleu du besoin pour l'étape, manque
// hachuré en rouge. La barre de coque : encoches aux seuils (inspections, assurance, tempêtes), part hachurée = l'usure
// attendue d'ici l'arrivée. La vitesse dépend des avaries des machines (carnet d'avaries, sim/defects.js).

const AUTO_MARGIN = 1.12; // marge du plein automatique (actions.depart)

// Ce que disent les deux jauges : carburant pour l'étape (en mer ou départ programmé) et seuils de la coque.
export function gaugeInfo(state, ctx, ship) {
  const T = SHIP_TYPES[ship.type], age = eco.ageYears(state, ship);
  let need = null, legDays = null, speed = T.speed, to = null, topUp = false;
  if (ship.status === 'sea' && ship.voyage) {
    speed = ship.voyage.speed; to = ship.voyage.to;
    need = act.fuelToFinish(state, ctx, ship, speed);
    const route = ctx.shipRoute(ship);
    legDays = route ? Math.max(0, route.nm - ship.voyage.progress) / (HOURS_PER_DAY * realKnots(ship, speed)) : 0;
  } else if (ship.plan && ship.port) {
    const p = act.planVoyage(state, ctx, ship, ship.plan.to, ship.plan.speed);
    if (!p.error) { need = p.needFuel; legDays = p.seaDays; to = ship.plan.to; speed = p.speed; }
    // Le départ achètera ce qui manque (actions.depart) et la caisse peut le payer : rien à faire, donc rien en rouge.
    topUp = !p.error && ship.fuel < need && ship.plan.autoRefuel && !act.fuelTooDear(state, ship, need);
  }
  const thr = inspectionThreshold(age);
  const lines = [
    { v: thr, ic: '🏛' }, { v: SEAWORTHY, ic: '🛡' }, { v: STORM_SINK_BELOW, ic: '🌊' },
  ];
  const wearDay = eco.wearPerHour(age) * HOURS_PER_DAY;
  return {
    T, need, legDays, speed, to, topUp, thr, lines, sail: isSail(ship), // à la voile : ni cuve ni besoin, sa vitesse au vent
    tank: tankOf(ship), electric: isElectric(ship), // batterie d'un navire électrique, en tonnes-équivalent fuel
    dryDays: ship.fuel / (eco.burnPerDay(T, speed, age) * burnMod(ship)),
    after: legDays != null ? Math.max(0, ship.condition - wearDay * legDays) : null,
    next: lines.find((l) => ship.condition >= l.v) || null, // prochain seuil sous l'état actuel
    below: [...lines].reverse().find((l) => ship.condition < l.v) || null, // seuil franchi le plus grave
  };
}

// Ce que les avaries coûtent sur une étape (en mer, ou un départ calculé par planVoyage) : jours de mer et carburant de
// plus que le même navire sans avarie. `need` et `legDays` les comptent déjà.
export function defectLoss(ship, need, legDays) {
  if (need == null || !ship.defects?.length) return null;
  const k = defectSpeed(ship), days = legDays * (1 - k), fuel = need * (1 - k / defectBurn(ship));
  return days >= 0.05 || fuel >= 0.5 ? { days, fuel } : null;
}

// Une quantité de fuel en tonnes, ou la charge d'une batterie en pour cent.
export const qtyText = (I, t) => (I.electric ? pctOf(t / I.tank) : `${num(t)} t`);

const TANK_COLORS = { good: ['#4fae74', '#2c7a4b'], warn: ['#d99a3c', '#a8670b'], bad: ['#de6a5f', '#b8322a'] };
let tankN = 0;
function tankState(ship, I) {
  const f = ship.fuel / I.tank;
  if (I.topUp) return 'good';
  if (I.need != null) return I.need > ship.fuel ? 'bad' : ship.fuel < I.need * 1.15 ? 'warn' : 'good';
  return f < 0.15 ? 'bad' : 'good';
}
export function tankSVG(ship, I, { w = 30, h = 60, big = false } = {}) {
  const f = Math.max(0, Math.min(1, ship.fuel / I.tank));
  const n = I.need != null ? Math.min(1, I.need / I.tank) : null;
  const short = n != null && I.need > ship.fuel && !I.topUp;
  const col = TANK_COLORS[tankState(ship, I)];
  const id = `tk${tankN++}`;
  // cerclages haut et bas, chiffres à gauche (grande cuve), place de la flèche du besoin à droite
  const cap = big ? 8 : 3.5, gx = big ? 30 : 0, tx = gx + (big ? 6 : 2), tw = w - tx - (big ? 10 : 6);
  const y0 = cap + 2, y1 = h - cap - 2, H = y1 - y0, y = (v) => y1 - v * H, rx = big ? 5 : 3;
  let s = `<svg class="tank" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Carburant ${Math.round(f * 100)} %" data-h="${H}">
  <defs>
    <linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="${col[1]}"/><stop offset=".45" stop-color="${col[0]}"/><stop offset="1" stop-color="${col[1]}"/></linearGradient>
    <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#d8d0bd"/><stop offset=".5" stop-color="#f6f2e8"/><stop offset="1" stop-color="#d0c7b2"/></linearGradient>
    <linearGradient id="${id}b" x1="0" x2="1"><stop offset="0" stop-color="#8a6420"/><stop offset=".45" stop-color="#e2b65a"/><stop offset="1" stop-color="#7a561a"/></linearGradient>
    <pattern id="${id}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#f3d6d2"/><rect width="2.4" height="5" fill="#b8322a"/></pattern>
    <clipPath id="${id}c"><rect x="${tx}" y="${y0}" width="${tw}" height="${H}" rx="${rx}"/></clipPath>
  </defs>
  <rect x="${tx}" y="${y0}" width="${tw}" height="${H}" rx="${rx}" fill="url(#${id}g)"/>
  <g clip-path="url(#${id}c)">
    <g class="tank-level" style="transform: translateY(${((1 - f) * H).toFixed(2)}px)">
      <rect x="${tx}" y="${y0}" width="${tw}" height="${H}" fill="url(#${id}l)"/>
      <rect x="${tx}" y="${y0 - 0.5}" width="${tw}" height="${big ? 2.5 : 1.5}" fill="rgba(255,255,255,.55)"/>
    </g>`;
  if (short) s += `\n    <rect x="${tx}" y="${y(n)}" width="${tw}" height="${(n - f) * H}" fill="url(#${id}h)" opacity=".85"/>`;
  for (let i = 1; i < 8; i++) { // graduations : les huitièmes (grande cuve), les quarts (petite)
    if (!big && i % 2) continue;
    s += `\n    <rect x="${tx}" y="${y(i / 8) - 0.5}" width="${i % 2 === 0 ? tw * (big ? 0.42 : 0.45) : tw * 0.24}" height="${big ? 1.4 : 1}" fill="rgba(28,42,51,.55)"/>`;
  }
  s += `\n    <rect x="${tx + tw * 0.72}" y="${y0}" width="${tw * 0.1}" height="${H}" fill="rgba(255,255,255,.35)"/>
  </g>
  <rect x="${tx}" y="${y0}" width="${tw}" height="${H}" rx="${rx}" fill="none" stroke="#5d4a2a" stroke-width="${big ? 1.6 : 1.2}"/>
  <rect x="${tx - (big ? 3 : 2)}" y="1" width="${tw + (big ? 6 : 4)}" height="${cap}" rx="${big ? 3 : 2}" fill="url(#${id}b)" stroke="#5d4a2a" stroke-width="1"/>
  <rect x="${tx - (big ? 3 : 2)}" y="${h - cap - 1}" width="${tw + (big ? 6 : 4)}" height="${cap}" rx="${big ? 3 : 2}" fill="url(#${id}b)" stroke="#5d4a2a" stroke-width="1"/>`;
  if (n != null) { // le besoin pour l'étape : trait et flèche bleus
    const yn = y(n);
    s += `\n  <rect x="${tx - 2}" y="${yn - (big ? 1.5 : 1)}" width="${tw + 4}" height="${big ? 3 : 2}" fill="#1e3a55"/>
  <path d="M${tx + tw + 2} ${yn} l${big ? 7 : 4} ${big ? -5 : -3} v${big ? 10 : 6} z" fill="#1e3a55"/>`;
  }
  if (big) {
    for (const [v, t] of [[0, 'E'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, 'F']]) {
      s += `\n  <text x="${gx}" y="${y(v) + 4}" text-anchor="end" font-size="11" font-weight="700" fill="#6e7a82" font-family="Saira, system-ui, sans-serif">${t}</text>`;
    }
  }
  return `${s}\n</svg>`;
}
export function tankEl(ship, I, opts = {}) {
  const span = document.createElement('span');
  if (I.sail) { span.className = 'g-sail'; span.textContent = '⛵'; return span; }
  span.className = `tank-box${opts.big ? ' big' : ''}`;
  span.innerHTML = tankSVG(ship, I, opts);
  return span;
}
// Fait monter le niveau d'une cuve déjà affichée (plein à l'escale).
export function animateTank(root, toFrac, ms = 1600) {
  const svg = root.querySelector('svg.tank'), level = root.querySelector('.tank-level');
  if (!svg || !level) return;
  const H = +svg.dataset.h;
  level.style.transition = `transform ${ms}ms cubic-bezier(.3,.1,.3,1)`;
  requestAnimationFrame(() => { level.style.transform = `translateY(${((1 - Math.max(0, Math.min(1, toFrac))) * H).toFixed(2)}px)`; });
}

// Barre de coque : remplissage selon l'état, encoches aux seuils (rouges une fois franchis), usure du voyage hachurée.
export function hullBarEl(ship, I, { big = false } = {}) {
  const c = ship.condition;
  const cls = c < I.thr ? 'bad' : c < I.thr + 6 ? 'warn' : 'good';
  const bar = document.createElement('span');
  bar.className = `hull-bar ${cls}${big ? ' big' : ''}`;
  const part = (k, style) => { const e = document.createElement('span'); e.className = k; Object.assign(e.style, style); bar.append(e); };
  part('hb-fill', { width: `${c}%` });
  if (I.after != null && c - I.after > 0.4) part('hb-ghost', { left: `${I.after}%`, width: `${c - I.after}%` });
  for (const l of I.lines) part(`hb-notch${c < l.v ? ' crossed' : ''}`, { left: `${l.v}%` });
  return bar;
}

// Légendes courtes : carburant (arrivée, manque ou jours de mer) et coque (prochain seuil, ou seuil franchi).
export function fuelCaption(state, ship, I) {
  const cap = document.createElement('span');
  cap.className = 'g-cap';
  if (I.sail) { cap.textContent = I.to ? `${num1(I.speed)} nœuds` : 'à la voile'; return cap; }
  if (I.topUp) { cap.textContent = I.electric ? 'recharge au départ' : 'plein au départ'; return cap; }
  if (I.need != null) {
    const left = ship.fuel - I.need;
    if (left < 0) { cap.classList.add('bad'); cap.textContent = `manque ${qtyText(I, -left)}`; } else {
      if (left < I.need * 0.15) cap.classList.add('warn');
      cap.textContent = `arrivée +${qtyText(I, left)}`;
    }
    return cap;
  }
  const days = Math.floor(I.dryDays);
  if (days < 3) cap.classList.add('bad');
  cap.textContent = days < 1 ? 'à sec' : `${days} j de mer`;
  return cap;
}
export function hullCaption(ship, I) {
  const cap = document.createElement('span');
  cap.className = 'g-cap';
  const l = I.below || I.next;
  if (!l) return cap;
  if (I.below) cap.classList.add('bad'); else if (ship.condition < I.thr + 6) cap.classList.add('warn');
  const ic = document.createElement('span');
  ic.className = 'g-ic';
  ic.textContent = l.ic;
  cap.append(I.below ? 'sous ' : '', ic, ` ${l.v} %`);
  return cap;
}
// Le détail, au survol : le carnet, les seuils, l'état et les avaries attendus à l'arrivée.
export function hullTitle(state, ship, I) {
  const dest = I.to ? PORTS[I.to].name : null;
  const list = ship.defects || [];
  const serious = list.filter((e) => e.s === 1).length, legal = list.filter((e) => DEFECTS[e.id].legal).length;
  const parts = [list.length ? `Carnet d'avaries : ${list.length} · graves : ${serious} · 🏛 : ${legal}.` : 'Carnet d\'avaries vide.'];
  parts.push(`Seuils : ${I.thr} % inspections · ${SEAWORTHY} % assurance · ${STORM_SINK_BELOW} % tempêtes.`);
  if (I.after != null) {
    const more = Math.round((ship.condition - I.after) / DEFECT.wearStep);
    const at = Math.round(I.after);
    parts.push(more > 1 ? `≈ ${at} % à l'arrivée à ${dest}, ≈ ${more} avaries de plus.` : more === 1 ? `≈ ${at} % à l'arrivée à ${dest}, ≈ 1 avarie de plus.` : `≈ ${at} % à l'arrivée à ${dest}.`);
  }
  if (selfRepairMax(ship) != null) parts.push(`Nanomachines : une avarie mineure réparée chaque mois, jusqu'à ${selfRepairMax(ship)} %.`);
  return parts.join(' ');
}
// Le plein automatique des navires de 2030 et après, et le prix au plus que le joueur a fixé (actions.autoRefuel).
function autoFuelWords(state, ship) {
  const cap = act.autoFuelCap(state.companies[ship.owner], ship);
  if (cap === 0) return isElectric(ship) ? 'Recharge automatique coupée.' : 'Plein automatique coupé.';
  if (cap === 'borne') return 'Recharge automatique aux bornes seulement.';
  return cap == null ? 'Plein automatique à chaque escale.' : `Plein automatique jusqu'à ${money(cap)} la tonne.`;
}
export function fuelTitle(state, ctx, ship, I) {
  const dest = I.to ? PORTS[I.to].name : null;
  if (I.sail) return dest ? `À la voile, sans carburant : le vent lui donne ${num1(I.speed)} nœuds jusqu'à ${dest}.` : sailWords();
  const auto = autoFuel(ship) ? ` ${autoFuelWords(state, ship)}` : '';
  const q = (t) => qtyText(I, t);
  if (I.need == null) {
    return I.electric ? `Batterie ${q(ship.fuel)} · ${Math.floor(I.dryDays)} jours de mer à ${num1(I.speed)} nœuds. Recharge chère dans les petits ports (groupe électrogène).${auto}`
      : `${num(ship.fuel)} / ${num(I.tank)} t · ${Math.floor(I.dryDays)} jours de mer à ${num1(I.speed)} nœuds.${auto}`;
  }
  if (I.need <= ship.fuel) return `Besoin ${q(I.need)} jusqu'à ${dest} : arrivée avec ${q(ship.fuel - I.need)}.`;
  if (I.topUp) return `Besoin ${q(I.need)} jusqu'à ${dest}. Rien à faire : au départ, le navire achète ce qui manque (${q(fuelForLeg(ship, I))}).`;
  if (ship.status !== 'sea') return `Besoin ${q(I.need)} jusqu'à ${dest} : il manque ${q(I.need - ship.fuel)}.`;
  let slow = null; // à sec avant l'arrivée : la vitesse qui suffit
  for (let v = I.speed - 0.5; v >= 6; v -= 0.5) { if (act.fuelToFinish(state, ctx, ship, v) * 1.03 <= ship.fuel) { slow = v; break; } }
  return slow ? `Il manque ${q(I.need - ship.fuel)} : ralentir à ${num1(slow)} nœuds suffit.` : `Il manque ${q(I.need - ship.fuel)}, même au ralenti.`;
}
// Un voilier (sim/sail.js) : d'où vient sa vitesse.
export const sailWords = () => `À la voile, sans carburant : ${num(TRIDENT.race.good)} nœuds vent arrière, ${num(TRIDENT.race.bad)} vent debout. Le vent porte vers l'ouest sous les tropiques, vers l'est plus au nord et plus au sud.`;
// Ce qu'il faut acheter pour l'étape programmée (plein automatique : besoin + 12 %).
export const fuelForLeg = (ship, I) => (I.need != null ? Math.max(0, Math.min(I.tank, I.need * AUTO_MARGIN) - ship.fuel) : 0);
