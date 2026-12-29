// La salle des ventes (sim/auction.js) : s'ouvre quand le joueur clique sur la carte « Enchères ». Le navire,
// ce qu'il vaut et ce qu'il rapporterait revendu tout de suite (règle n° 1 : on sait quand s'arrêter), puis les
// enchères, palier par palier : chaque enchère du joueur reçoit la réponse des autres acheteurs un instant plus
// tard. Quitter la salle garde la vente ouverte jusqu'à sa date ; « Se retirer » y renonce pour de bon.
import { SHIP_TYPES } from '../data/ships.js';
import { portName } from '../sim/core.js';
import { auctionBid, auctionQuit, auctionOpen, nextBid, auctionResale } from '../sim/auction.js';
import { h, money, pct, num1, dialog, date, payText } from './dom.js';
import { shipMarkup } from './shipart.js';
import { rolesEl } from './shiproles.js';
import { fleetFee } from './fleetcost.js';
import { typePick } from './cargolist.js';
import { listingLogbook } from './logbook.js';

const ANSWER_MS = 700; // la réponse de la salle, un instant après l'enchère

export async function auctionDialog(app) {
  const { state } = app;
  const a = state.auction;
  if (!auctionOpen(state)) return;
  const cid = app.ui.activeCompany;
  const company = state.companies[cid];
  const T = SHIP_TYPES[a.type];
  const log = h('div.auction-log');
  const say = (text, cls = '') => { log.append(h('div', { class: cls }, text)); log.scrollTop = log.scrollHeight; };
  const now = h('div.auction-now');
  const actions = h('div.auction-actions');
  let busy = false, done = false;
  const draw = () => {
    if (done) return;
    const bid = nextBid(a);
    now.replaceChildren(h('span', a.leader ? `En tête : ${a.leader}` : 'Mise à prix'), ' · ', h('b', money(a.leader ? a.price : a.start)));
    actions.replaceChildren(...[
      h('button.btn.pay', { disabled: busy || bid > company.cash, onclick: place }, payText(`Enchérir · ${money(bid)}`)),
      h('button.btn.ghost', { disabled: busy, onclick: quit }, 'Se retirer'),
      bid > company.cash ? h('span.warn-text', `Il faut ${money(bid)} en caisse (paiement comptant).`) : null,
    ].filter(Boolean));
  };
  const place = () => {
    if (busy || done) return;
    const r = app.act(() => app.withRng((rng) => auctionBid(state, rng, cid)), { refresh: false, bell: false }); // rien n'est payé avant l'adjudication
    if (!r?.ok) return;
    say(`Vous : ${money(r.price - (r.outcome === 'raised' ? a.step : 0))}`, 'mine');
    busy = true; draw();
    app.audio.expect(ANSWER_MS); // la salle répond d'abord, la cloche sonne, puis la somme change en haut
    setTimeout(() => {
      for (const who of r.dropped) say(`Se retire : ${who}.`, 'muted');
      if (r.outcome === 'won') {
        done = true;
        app.audio.play('pay');
        say(`Adjugé ! Le ${r.ship.name} est à vous pour ${money(r.price)}, à quai à ${portName(a.port)}.`, 'pos');
        now.replaceChildren(h('b.pos', 'Adjugé !'));
        actions.replaceChildren(h('button.btn.primary', { onclick: () => { close(); app.open('ship', r.ship.id); app.focusShip(r.ship.id, { quiet: true }); } }, 'Voir le navire'));
        app.refresh();
        return;
      }
      say(`Surenchère : ${r.by}, ${money(r.price)}`);
      busy = false; draw();
      app.refresh();
    }, ANSWER_MS);
  };
  const quit = () => { app.act(() => auctionQuit(state, cid)); close(); };
  // La fenêtre se ferme par son bouton ou un clic à côté : la vente reste ouverte jusqu'à sa date.
  let close = () => {};
  const body = h('div.auction-room', [
    h('div.auction-ship', [
      h('div.card-art', { html: shipMarkup(a.type, { condition: a.condition, age: a.age, name: a.name, look: a.look, color: '#5d6b75', seed: a.id + a.name, slot: 'card' }) }),
      h('div', [
        h('div', [h('b', { 'data-no-tr': '' }, a.name), ' · ', typePick(state, 'span', T.name, a.type, { gen: a.gen || 0, key: `a${a.id}` })]),
        h('div', `${num1(a.age)} ans · état ${pct(a.condition)} · à quai à ${portName(a.port)}`),
        h('div.muted', `Mis en vente : ${a.why}.`),
        h('div', [h('span', 'Valeur estimée :'), ' ', h('b', money(a.value)), h('span.muted', ` · revendu aussitôt ≈ ${money(auctionResale(state, a))}`)]),
        h('div.muted', `Vente le ${date(a.until, true)}. Trésorerie : ${money(company.cash)}.`),
        fleetFee(state, cid), // frais de grande flotte du navire de plus (règle n° 1)
      ]),
    ]),
    rolesEl(a.type, { age: a.age }),
    listingLogbook(state, a), // le carnet d'avaries vendu avec le navire (ui/logbook.js)
    h('p.hint', 'Chaque acheteur s\'arrête à son prix, que personne ne connaît. Payé comptant, le navire est livré à quai dans l\'état annoncé.'),
  ]);
  draw();
  if (a.leader) say(`Dernière enchère : ${a.leader}, ${money(a.price)}.`, 'muted');
  // Les enchères au pied de la fenêtre : la mise, les réponses et les boutons ne défilent pas avec la fiche du navire.
  const wait = dialog({ title: `🏛 Enchères à ${portName(a.port)}`, body, foot: h('div.auction-foot', [now, log, actions]), buttons: [{ label: 'Quitter la salle', value: null, kind: 'ghost', attrs: { 'data-leave': '' } }], wide: true, shake: false });
  close = () => body.closest('.dialog-wrap')?.querySelector('[data-leave]')?.click();
  await wait;
  app.refresh();
}
