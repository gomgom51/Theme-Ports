// Ce que partagent les notifications (ui/notes.js et ui/notes-*.js) et les films d'une compagnie : son nom devant le texte,
// sa couleur, son navire, son bureau, les boutons. Rien ici ne décide de ce qui s'affiche.
import { assetWorth, shipById, shipsOf } from '../sim/core.js';
import { shipValue } from '../sim/economy.js';
import { recordsHeld } from '../sim/honours.js';
import { shownTier } from '../data/offices.js';
import { h, toast } from './dom.js';
import { officeShot } from './officescene.js';
import { parcelLook } from './parcelart.js';
import { sceneShipOf } from './sceneship.js';

// Ce que rend une notification traitée à moitié : l'avis simple (ui/notes.js, plainNote) prend la suite.
export const PLAIN = 'plain';

// ---------- Le message ----------
export const several = (app) => app.state.companies.filter((c) => c.human).length > 1; // partie à plusieurs
export const prefixOf = (app, n) => (n.company != null && several(app) ? `${app.state.companies[n.company].name} : ` : '');
export const textOf = (app, n) => prefixOf(app, n) + n.text;
export const say = (app, n, opts) => toast(textOf(app, n), opts);
// La compagnie de la notification passe à l'écran (partie à plusieurs).
export function front(app, cid) { if (cid !== app.ui.activeCompany) app.switchCompany(cid); }
// Les panneaux que ses boutons ouvrent.
export const goPort = (app, n) => () => { front(app, n.company); app.open('port', n.port); };
export const goOffice = (app, n, tab) => () => { front(app, n.company); app.open('office', null, tab); };
export const goVictory = (app, n, kind, tab) => () => { front(app, n.company); app.open('victory', kind, tab); };
export const goShip = (app, n, tab = null) => () => { front(app, n.company); app.open('ship', n.shipId, tab); app.focusShip(n.shipId); };

// ---------- Les boutons d'un film ou d'une fenêtre ----------
export const OK = [{ label: 'Compris', value: 'ok', kind: 'primary' }];
export const seeKey = (label, kind = 'primary') => [{ label, value: 'see', kind }];
// La suite du bouton « see » : le panneau s'ouvre et le temps reste arrêté ; fermé autrement, il repart.
export const onSee = (see) => (v) => { if (v !== 'see') return false; see(); return true; };
// La case « Ne plus montrer » sous un film ; setOn : le réglage du menu ☰ → Scènes qu'elle coupe.
export const muteBox = (title, setOn, label) => h('label.check', { title }, [h('input', { type: 'checkbox', onchange: (e) => setOn(!e.target.checked) }), label]);

// ---------- Ce qu'un film montre de la compagnie ----------
export const companyColor = (app, id) => app.state.companies[id ?? app.ui.activeCompany]?.color || '#c0392b';
// Le navire d'une notification, pour la scène : celui de la partie, ou sa fiche d'ancien navire
// s'il vient de disparaître (naufrage, saisie).
export function noteShip(app, n) {
  if (n.shipId == null) return null;
  const ship = shipById(app.state, n.shipId);
  if (ship) return sceneShipOf(app.state, ship);
  const past = app.state.companies[n.company]?.pastShips?.find((p) => p.id === n.shipId);
  return past ? sceneShipOf(app.state, { ...past, owner: n.company, condition: 40, cargo: true }) : null;
}
// Le navire le plus cher d'une compagnie : la maquette du bureau, et celui qui la représente dans un film.
const flagship = (app, co) => shipsOf(app.state, co.id).sort((a, b) => shipValue(app.state, b) - shipValue(app.state, a))[0];
// Votre compagnie dans un film qui montre d'abord le navire d'une autre.
export function ownOf(app, id) {
  const co = app.state.companies[id ?? app.ui.activeCompany], ship = flagship(app, co);
  return { color: co.color, logo: co.logo, ship: ship ? sceneShipOf(app.state, ship) : null };
}
// Les objets exposés dans le bureau d'une compagnie : ses records et ses méfaits.
export const heldBy = (app, co) => ({ record: recordsHeld(app.state, co.id), evil: recordsHeld(app.state, co.id, 'evil') });
// Le bureau d'une compagnie à un niveau donné, pour une scène (la maquette : son navire le plus cher).
// held : les records et méfaits exposés (par défaut, tous ceux de la compagnie).
export function officeOf(app, co, tier, shadow = !!co.blacklisted, held = heldBy(app, co)) {
  const best = flagship(app, co);
  const model = best ? { typeId: best.type, color: co.color, logo: co.logo, name: best.name } : null;
  return officeShot({ tier, shadow, color: co.color, logo: co.logo, model, held });
}
export const tierOf = (app, co) => shownTier(co, assetWorth(app.state, co.id));

// Les options d'un film (showScene) tirées de la notification : son texte, sa compagnie, son navire.
export const sceneOpts = (app, n, extra = {}) => ({
  text: textOf(app, n), color: companyColor(app, n.company), logo: app.state.companies[n.company ?? app.ui.activeCompany]?.logo, ship: noteShip(app, n), ...extra,
});
export const parcelOf = (n) => { const o = n.offer || n.report?.offer; return o && parcelLook(o); }; // le colis de l'offre, le même dans tous ses films
// Un dessin SVG en image, pour la toile d'un film.
export function svgImage(svg) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return img;
}
