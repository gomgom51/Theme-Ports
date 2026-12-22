// La pompe à carburant (ou la borne de recharge d'un navire électrique) : la cuve graduée, l'écran qui défile pendant le
// plein, les boutons de plein. Deux tailles (choix du propriétaire, 2026-12-19 : le carburant moins central) : petite
// dans l'onglet Escale (petite cuve, écran sur une ligne, boutons dessous), grande dans la fenêtre qui s'ouvre d'un clic
// sur la cuve de l'en-tête.
import { SHIP_TYPES } from '../data/ships.js';
import { ELECTRIC } from '../data/tech.js';
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { portName } from '../sim/core.js';
import { isElectric, tankOf, canCharge, autoFuel } from '../sim/tech.js';
import { fuelAdvice } from '../sim/advice.js';
import { h, money, num, pctOf, dialog } from './dom.js';
import { gaugeInfo, tankEl, animateTank, fuelForLeg } from './gauge.js';
import { fuelTipCard, fuelTipShort, fuelPick, advisedTag } from './intel.js';

// Navires de 2030 et après : le prix au plus de leur plein automatique, le même pour toute la flotte (actions.autoRefuel).
function autoLine(app, ship) {
  if (!autoFuel(ship)) return null;
  const electric = isElectric(ship), cap = act.autoFuelCap(app.state.companies[ship.owner], ship);
  const choices = electric ? [[null, 'dans tous les ports'], ['borne', 'aux bornes seulement'], [0, 'jamais']]
    : [[null, 'à tout prix'], ...act.AUTO_FUEL_CHOICES.slice(1).reverse().map((v) => [v, `jusqu'à ${money(v)} la tonne`]), [0, 'jamais']];
  return h('label.pump-auto', { title: 'Le même réglage pour tous vos navires qui font le plein seuls. Au-delà, ils gardent ce qu\'ils ont ; au départ, la case du plein automatique achète toujours de quoi faire l\'étape.' }, [
    h('span', electric ? '⛽ Recharge automatique à l\'arrivée :' : '⛽ Plein automatique à l\'arrivée :'), ' ',
    h('select.input.orders-select', { onchange: (e) => app.act(() => act.setAutoFuel(app.state, ship.owner, electric, choices[+e.target.value][0])) },
      choices.map(([v, label], i) => h('option', { value: i, selected: v === cap || null }, label))),
    ' ', h('span.muted', 'toute la flotte'),
  ]);
}

// tip : le conseil des mécaniciens experts (sim/advice.js) ; slim : la petite pompe de l'onglet Escale ; onDone : appelé
// une fois le plein fini (la fenêtre se ferme).
export function pumpEl(app, ship, { tip = null, slim = false, onDone = null } = {}) {
  const { state, ctx } = app;
  const T = SHIP_TYPES[ship.type], here = ship.port;
  const price = eco.fuelPrice(state, here, ship), world = eco.worldFuelPrice(state);
  const electric = isElectric(ship), tank = tankOf(ship);
  const qty = (t) => (electric ? pctOf(t / tank) : `${num(t)} t`);
  const diff = (price / world - 1) * 100;
  const gap = h('small', { class: diff > 0 ? 'neg' : 'pos' }, `${diff > 0 ? '+' : ''}${num(diff)} %`);
  // La cuve graduée (trait du besoin si un départ est programmé), l'écran : prix, quantité et montant qui défilent.
  const G = gaugeInfo(state, ctx, ship);
  const gauge = tankEl(ship, G, slim ? { w: 64, h: 104, big: true } : { w: 92, h: 150, big: true });
  const qtyOut = h('span.lcd-value', qty(0)), costOut = h('span.lcd-value', '0 $');
  const note = electric ? (canCharge(here) ? `Batterie ${qty(ship.fuel)} · électricité : suit le fuel, en bien plus calme` : `Batterie ${qty(ship.fuel)} · pas de borne ici : groupe électrogène loué, prix ×${ELECTRIC.generator}`)
    : `${num(ship.fuel)} / ${num(T.tank)} t à bord · moyenne mondiale ${num(world)} $/t`;
  let screen;
  if (slim) {
    const cell = (label, value) => h('div.lcd-cell', [h('span.lcd-label', label), value]);
    screen = h('div.pump-screen.slim', { title: note }, [
      electric ? cell('Plein complet', h('span.lcd-value', money(tank * price))) : cell('Prix / t', h('span.lcd-value', [`${num(price)} $ `, gap])),
      cell(electric ? 'Charge' : 'Quantité', qtyOut),
      cell('Montant', costOut),
    ]);
  } else {
    screen = h('div.pump-screen', [
      electric ? h('div.lcd-row', [h('span.lcd-label', 'Plein complet'), h('span.lcd-value', money(tank * price))]) : h('div.lcd-row', [h('span.lcd-label', 'Prix / t'), h('span.lcd-value', `${num(price)} $`)]),
      h('div.lcd-row', [h('span.lcd-label', electric ? 'Charge' : 'Quantité'), qtyOut]),
      h('div.lcd-row', [h('span.lcd-label', 'Montant'), costOut]),
      h('div.pump-note', electric ? note : [note, ' ', h('span', { class: diff > 0 ? 'neg' : 'pos' }, `(${diff > 0 ? '+' : ''}${num(diff)} %)`)]),
    ]);
  }

  const fills = [[0.25, '+25 %'], [0.5, '+50 %'], [1, 'Plein']].map(([f, label]) => {
    const want = f === 1 ? tank - ship.fuel : Math.min(tank - ship.fuel, tank * f);
    return { label, want, full: f === 1 };
  }).filter((x) => x.want >= 1);
  // Juste assez pour l'étape programmée (besoin + la marge du plein automatique).
  const leg = fuelForLeg(ship, G);
  if (leg >= 1) fills.unshift({ label: `Assez pour ${portName(G.to)}`, want: leg, leg: true });
  const fill = (want, btns) => {
    const before = ship.fuel;
    const r = app.act(() => act.buyFuel(state, ship.id, want), { refresh: false });
    if (!r?.ok) return;
    btns.forEach((b) => { b.disabled = true; });
    app.audio.play('fuel');
    animateTank(gauge, (before + r.qty) / tank, 1700);
    const start = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - start) / 1700);
      qtyOut.textContent = qty(r.qty * k);
      costOut.textContent = money(r.cost * k);
      if (k < 1) requestAnimationFrame(tick); else setTimeout(() => { onDone?.(); app.refresh(); }, 700);
    };
    setTimeout(() => requestAnimationFrame(tick), 350);
  };
  // Le bouton conseillé par les mécaniciens porte la pastille « conseillé ». Batterie : « +25 % » dit déjà la charge.
  const advised = fuelPick(tip, fills);
  const btns = fills.map((x, i) => h('button.chip', { title: electric ? `Charger la batterie : ${money(x.want * price)}` : `Acheter ${qty(x.want)} de carburant : ${money(x.want * price)}` },
    [electric && !x.leg ? `${x.label} · ${money(x.want * price)}` : `${x.label} · ${qty(x.want)} · ${money(x.want * price)}`, i === advised ? ' ' : null, i === advised ? advisedTag() : null]));
  btns.forEach((b, i) => b.addEventListener('click', () => fill(fills[i].want, btns)));
  const chips = fills.length ? h('div.chips', btns) : h('p.muted', electric ? 'Batterie chargée.' : 'Soutes pleines.');
  if (slim) return h('div', [h('div.pump.slim', [gauge, h('div.pump-main', [screen, chips])]), tip ? fuelTipShort(app, ship, tip) : null, autoLine(app, ship)]);
  // Soutes pleines : la carte ne reste que pour la case du plein automatique (niveau 3).
  return h('div', [h('div.pump', [gauge, screen]), tip ? fuelTipCard(app, ship, tip) : null, chips, autoLine(app, ship)]);
}

// La pompe en fenêtre, depuis la cuve de l'en-tête (au port).
export function openPump(app, ship) {
  const aim = ship.plan?.to || app.form.dest?.[ship.id] || null;
  const tip = fuelAdvice(app.state, app.ctx, ship, aim);
  dialog({
    title: isElectric(ship) ? `Recharge · ${ship.name}` : `Carburant · ${ship.name}`, wide: true, shake: false, cls: 'pump-dialog',
    body: (close) => pumpEl(app, ship, { tip, onDone: () => close(null) }),
    buttons: [{ label: 'Fermer', value: null, kind: 'ghost' }],
  });
}
