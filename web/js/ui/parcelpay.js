// Paie discrète en main propre (choix du propriétaire, 2026-12-02) : une variante du reçu officiel, qui n'en est pas
// un. Colis caché livré (sim/shady.js) : un bout de papier gras, « Reçu » barré, une empreinte de pouce au lieu du
// cachet ; un seul bouton, « Empocher, brûler le papier », et le papier part en fumée. Cargaison noire livrée
// (sim/dark.js) : la fenêtre sombre de la Mafia, une enveloppe kraft, une goutte de cire sans armoiries. Affichage
// seulement : l'argent est déjà compté à la livraison ; le bouton joue la flamme ou la compteuse de billets, puis
// la caisse. ☰ → Scènes « Paie discrète : message » : le message d'avant.
import { portName, shipById } from '../sim/core.js';
import { h, money, dialog } from './dom.js';
import { artForShip } from './shipart.js';
import { animationsOn } from './motion.js';
import { KEYS, readFlag, writeFlag } from './storage.js';

export const parcelPayOn = () => readFlag(KEYS.parcelPay, true);
export const setParcelPayOn = (on) => writeFlag(KEYS.parcelPay, on);

// Durée de la flamme sur le papier (animation scrap-burn de style.css, son sons/papier-brule.mp3).
const BURN_MS = 900;
// La compteuse de billets de l'enveloppe (son sons/billets-comptes.mp3) : la caisse tombe quand le comptage s'arrête.
const COUNT_MS = 950;

// L'empreinte de pouce : des ellipses à l'encre, en pointillés irréguliers.
function thumbSVG(size) {
  let p = '';
  for (let i = 0; i < 9; i++) {
    const rx = 4 + i * 3.4, ry = rx * 1.32, dash = i % 3 === 0 ? 'none' : `${8 + i * 3} ${2 + (i % 2) * 3}`;
    p += `<ellipse cx="32" cy="34" rx="${rx}" ry="${ry}" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="${dash}" stroke-linecap="round"/>`;
  }
  return `<svg width="${size}" height="${Math.round(size * 1.25)}" viewBox="0 0 64 80" aria-hidden="true">${p}</svg>`;
}
const SCRIBBLE = '<svg class="scrib" width="120" height="26" viewBox="0 0 120 26" aria-hidden="true"><path d="M2 18 C 10 2, 16 24, 24 10 S 36 4, 40 16 S 52 22, 58 8 S 70 2, 74 16 C 78 24, 86 6, 92 12 S 104 20, 118 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
// Ce que le papier prétend, barré (le joueur ne sait jamais ce que contenait le colis).
const COVERS = ['pièces détachées', 'matériel agricole', 'souvenirs de voyage', 'échantillons'];

function shipHead(app, ship, port) {
  if (!ship) return null;
  return h('div.pay-ship', [
    h('span.pay-ship-art', { html: artForShip(app.state, ship, { sky: false, slot: 'thumb' }) }),
    h('div', [h('div.pay-ship-name', { 'data-no-tr': '' }, ship.name), h('div.pay-ship-sub', `à quai à ${portName(port)}, de nuit`)]),
  ]);
}

// Colis caché : le papier sans reçu. Le bouton allume le papier, la caisse suit, puis la fenêtre se ferme.
function scrap(app, ship, n) {
  const pay = money(n.amount);
  const cover = COVERS[((n.shipId || 0) + Math.round((n.amount || 0) / 1000)) % COVERS.length];
  return dialog({
    title: h('span', [h('s', 'Reçu'), ' ', 'Pas de reçu']), shake: false, cls: 'no-receipt', buttons: [],
    body: (close) => {
      const paper = h('div.scrap-wrap', h('div.scrap', [
        h('div.scrap-ring'),
        h('div', `1 colis, remis à ${portName(n.port)}.`),
        h('div', ['Contenu : ', h('s', cover), ' ', 'on ne demande pas.']),
        h('div.scrap-sum', [h('span', 'Convenu'), h('span.scrap-dots'), h('span.scrap-amt', pay)]),
        h('div', 'En liquide. Compté deux fois.'),
        h('div.scrap-sig', [h('span', 'Signé :'), ' ', h('span', { html: SCRIBBLE })]),
        h('span.scrap-thumb', { html: thumbSVG(58) }),
        h('span.scrap-note', 'ce papier n\'existe pas'),
      ]));
      let gone = false;
      const take = () => {
        if (gone) return;
        gone = true;
        // L'allumette, la flamme, puis la caisse quand le papier a fini de brûler (choix de Clement, 2026-12-10).
        app.audio.play('burn');
        setTimeout(() => app.audio.play('cash'), BURN_MS - 100);
        if (!animationsOn()) { close('take'); return; }
        paper.classList.add('burning');
        setTimeout(() => close('take'), BURN_MS);
      };
      return h('div', [
        shipHead(app, ship, n.port),
        paper,
        n.gang ? h('p.hint.scrap-gang', n.gang) : null, // la confiance d'un gang a changé de niveau (sim/shady.js)
        h('div.dialog-buttons', h('button.btn.primary', { onclick: take }, 'Empocher, brûler le papier')),
      ]);
    },
  });
}

// Cargaison noire : l'enveloppe, dans la fenêtre sombre.
async function envelope(app, ship, n) {
  const v = await dialog({
    title: 'Une enveloppe pour vous', shake: false, dark: true,
    body: h('div', [
      shipHead(app, ship, n.port),
      h('div.cash-env', [
        h('div.cash-env-bills'),
        h('div.cash-env-flap'),
        h('div.cash-env-wax', { html: thumbSVG(26) }),
        h('div.cash-env-scrawl', [h('small', 'pour le capitaine'), h('span', money(n.amount))]),
      ]),
      h('p.cash-env-lines', `Cargaison livrée à ${portName(n.port)}.`),
      h('p.cash-env-lines.muted', 'Pas de nom, pas de papier, pas de reçu. Personne n\'a rien vu.'),
    ]),
    buttons: [{ label: 'Empocher l\'enveloppe', value: 'take', kind: 'primary' }],
  });
  if (v === 'take') {
    // La compteuse de billets, puis la caisse à la fin du comptage (choix de Clement, 2026-12-10).
    app.audio.play('count');
    setTimeout(() => app.audio.play('cash'), COUNT_MS);
  }
  return v;
}

// La fenêtre d'une paie discrète (notification 'paid' avec parcel) ; rend quand elle se ferme.
export function parcelPay(app, n) {
  const ship = shipById(app.state, n.shipId);
  return n.dark ? envelope(app, ship, n) : scrap(app, ship, n);
}
