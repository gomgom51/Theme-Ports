// Les notifications de la simulation (tick() rend une liste de notes) mises à l'écran : message, film, fenêtre, son, pause.
//
// Où ajouter une notification :
//   - sa sorte (`kind`) va dans la table du sujet : notes-ships.js (vos navires), notes-offers.js (affaires à prendre),
//     notes-office.js (votre compagnie), notes-rivals.js (concurrents), notes-shadow.js (affaires noires), notes-world.js (le monde).
//   - la fonction reçoit (app, n, q) : le jeu, la note { kind, company, text… }, et le lot du moment (`q`, batch ci-dessous).
//   - elle ne rend rien quand elle a tout fait ; `PLAIN` (ui/notekit.js) pour que l'avis simple (plainNote) prenne la suite.
//   - une sorte sans fonction passe par plainNote : un message, et la fiche du navire à portée de main.
//   - nom de la compagnie, couleur, navire, boutons : ui/notekit.js. Films et fenêtres : playScene et popup (ui/popups.js).
//     Ce qui arrête le temps : q.autoPause(), q.pauseFor(), PAUSE_KINDS et isLoss (ui/pause.js).
import { depart } from '../sim/actions.js';
import { shipById } from '../sim/core.js';
import { asNews, num1, toast } from './dom.js';
import { brawlVoices, farewell } from './eggs.js';
import { quietNote } from './firstgame.js';
import { PLAIN, companyColor, front, noteShip, onSee, ownOf, parcelOf, sceneOpts, textOf } from './notekit.js';
import { OFFICE_NOTES } from './notes-office.js';
import { OFFER_NOTES } from './notes-offers.js';
import { RIVAL_NOTES, saleThreat, warThreat } from './notes-rivals.js';
import { SHADOW_NOTES, bigJobThreat, supplyThreat } from './notes-shadow.js';
import { SHIP_NOTES, crewScenes } from './notes-ships.js';
import { WORLD_NOTES, iceScenes } from './notes-world.js';
import { PAUSE_KINDS, isLoss, openWaitingShip } from './pause.js';
import { playScene } from './popups.js';
import { spillReport } from './risk.js';
import { caught } from './safetynet.js';
import { SCENES, brawlScenesOn, campaignScenesOn, playsSmall, scenesOn, shipKind } from './scenes.js';
import { sceneShipOf } from './sceneship.js';

// « threat » : quatre menaces différentes, reconnues au numéro qu'elles portent ; sinon l'avis simple.
function threat(app, n, q) {
  const act = n.bigJob != null ? bigJobThreat : n.supply != null ? supplyThreat : n.saleId != null ? saleThreat : n.warId != null ? warThreat : null;
  return act ? act(app, n, q) : PLAIN;
}
const NOTES = { ...SHIP_NOTES, ...OFFER_NOTES, ...OFFICE_NOTES, ...RIVAL_NOTES, ...SHADOW_NOTES, ...WORLD_NOTES, threat };

// Le lot de notes d'une même heure : ce que les fonctions partagent, et ce qui se dit une seule fois à la fin.
function batch(app, notes) {
  let turned = false; // partie à plusieurs : une seule compagnie passe à l'écran par lot
  const q = {
    notes, scenes: scenesOn(), paused: false, over: false,
    delivered: new Set(notes.filter((n) => n.kind === 'payment').map((n) => n.shipId)), // navires qui viennent de livrer : le message de paiement suffit
    crewUps: [], // points de spécialité gagnés : une scène par compagnie (ou rien de plus que la ligne de nouvelles)
    iceChanges: [], // gel et dégel du jour : une scène par sorte (port ou passage, gel ou dégel)
    // Le temps s'arrête, si le joueur a gardé la pause automatique.
    autoPause() { if (app.state.settings.autoPause) q.paused = true; },
    // Il s'arrête pour un navire de cette compagnie, qui passe à l'écran.
    pauseFor(cid) {
      q.paused = true;
      if (cid !== app.ui.activeCompany && !turned) { front(app, cid); turned = true; }
    },
  };
  return q;
}

// Rend true si le temps doit s'arrêter. Une notification qui échoue ne perd pas les suivantes ; le temps s'arrête, une
// décision a pu passer à la trappe.
export function showNotes(app, notes) {
  const at = { note: null };
  try { return asNews(() => showAll(app, notes, at)); } catch (e) {
    caught(e, `note ${at.note?.kind ?? ''}`);
    const rest = notes.slice(notes.indexOf(at.note) + 1);
    if (at.note && rest.length) showNotes(app, rest);
    app.speed = 0;
    return true;
  }
}
function showAll(app, notes, at) {
  const q = batch(app, notes);
  for (const n of notes) {
    at.note = n;
    if (quietNote(app, n)) continue; // première partie : une affaire à saisir attend que son coin de l'écran soit ouvert
    if (isLoss(n)) { app.moneyHold = true; q.paused = true; } // coup dur : le temps attend que vous le relanciez
    const show = NOTES[n.kind];
    if (!show || show(app, n, q) === PLAIN) plainNote(app, n, q);
    if (q.over) return true; // la partie est finie : l'écran de fin est là
  }
  iceScenes(app, q.iceChanges);
  crewScenes(app, q.crewUps, q.scenes);
  if (app.sceneQueue.length) q.paused = true; // une scène est ouverte : on n'avance plus
  if (q.paused) app.speed = 0;
  // Les navires qui attendent vos ordres : la fiche du premier s'ouvre.
  if (q.paused && app.state.settings.autoPause) openWaitingShip(app, notes.filter((n) => n.kind === 'idle' || n.kind === 'prospect' || n.kind === 'contacts'));
  return q.paused;
}

// ---------- L'avis simple ----------
const BAD = new Set(['sunk', 'bankrupt', 'bank', 'banker', 'detention', 'pollution', 'sanction', 'scandal']);
const WARN = new Set(['storm', 'breakdown', 'fuel', 'incident', 'threat', 'campaignHit']);
// Incidents en mer : incendie, abordage, échouement, voie d'eau, avarie de machine, panne
// des frigos ; la cargaison qui ripe ou des conteneurs perdus par gros temps : la tempête.
const INCIDENT_SCENES = { incendie: 'fire', abordage: 'collision', echouement: 'grounding', voie_eau: 'leak', machine: 'breakdown', froid: 'reefer', gros_temps: 'storm' };
const CAMPAIGN_TITLES = { sabotage: 'Sabotage', sabotageSea: 'Sabotage en mer', pirates: 'Pirates payés', officials: 'Fonctionnaires achetés', price: 'Guerre des prix', press: 'Campagne de presse' };
// Un coup de « Frapper ses affaires » contre une rivale : son vrai navire, à ses couleurs (la note porte le détail, sim/warroom.js).
function campaignFilm(app, { hit, company }) {
  return {
    variant: hit.kind, own: ownOf(app, company), logo: app.state.companies[hit.target]?.logo, title: CAMPAIGN_TITLES[hit.kind] || 'Vous frappez ses affaires',
    color: companyColor(app, hit.target), ship: noteShip(app, { shipId: hit.shipId, company: hit.target }),
  };
}
// Bagarre d'équipage sur les quais (sim/brawl.js) : votre navire et celui de la rivale, à quai dans ce port ; la fin du
// film dit qui l'a emporté (variante win / lose).
function brawlFilm(app, n) {
  const rival = shipById(app.state, n.rivalShipId);
  return { variant: n.won ? 'win' : 'lose', title: n.won ? 'Bagarre gagnée' : 'Bagarre perdue', rival: sceneShipOf(app.state, rival), rivalColor: rival ? companyColor(app, rival.owner) : null };
}
// Le film d'un avis : [scène, ses options], ou null. Naufrage, marée noire, détention ou saisie, banquier, et tempête quand
// elle compte : cyclone tropical, force 11 et plus, ou cargaison avariée (un simple coup de
// vent sans dégâts ne mérite pas d'arrêter le jeu). L'image suit la force de la tempête.
function plainFilm(app, n) {
  const ship = shipById(app.state, n.shipId), incident = INCIDENT_SCENES[n.incident];
  if (n.kind === 'sunk') return [n.titanic && SCENES.titanic ? 'titanic' : 'sunk'];
  if (n.kind === 'pollution') return ['pollution', { big: true, ...(n.spill ? { content: spillReport(n.spill) } : {}) }]; // la vôtre
  if (incident === 'storm') return ['storm', { variant: n.lost, force: Math.max(n.force || 8, 8) }];
  if (incident && ship) return [incident, { variant: shipKind(ship.type) }];
  if (n.kind === 'detention') return [n.seizure ? 'customs' : 'detention', { parcel: parcelOf(n), ...(n.sceneTitle ? { title: n.sceneTitle } : {}) }];
  if (n.storm && (/^(Ouragan|Typhon|Cyclone)/.test(n.storm) || n.force >= 11 || n.lost)) return ['storm', { variant: n.lost === 'boxes' ? 'boxes' : n.lost ? 'cargo' : null, force: n.force }];
  if (n.kind === 'scandal' || n.kind === 'banker') return [n.kind];
  if (n.kind === 'bank') return ['seizure'];
  if (n.kind === 'sanction' && n.fine) return ['sanction']; // les trois amendes de l'embargo (la coque simple n'a pas de scène)
  if (n.kind === 'campaign' && n.hit && campaignScenesOn()) return ['campaign', campaignFilm(app, n)];
  if (n.kind === 'brawl' && SCENES.brawl && brawlScenesOn()) return ['brawl', brawlFilm(app, n)];
  if (n.kind === 'dive' && n.wreck) return ['dive', { wreck: n.wreck }];
  if (n.newbuild && ship) return ['newbuild', { variant: shipKind(ship.type) }];
  return null;
}
function plainNote(app, n, q) {
  if (n.noFuelCash) app.audio.play('nofuel'); // départ programmé impossible : pas de quoi payer le plein
  if (n.kind === 'sunk') { app.audio.play('sunk'); farewell(app, { shipId: n.shipId, delay: 4 }); }
  const [scene, extra] = (q.scenes && plainFilm(app, n)) || [null];
  const go = () => {
    if (n.company != null) front(app, n.company);
    // Départ annulé faute d'argent pour le carburant : il part plus lentement, avec ce qu'il a (sim/game.js, note slow).
    if (n.slow) app.act(() => depart(app.state, app.ctx, n.shipId, n.to, n.slow));
    app.open('ship', n.shipId);
    app.focusShip(n.shipId);
  };
  const action = !n.shipId || !shipById(app.state, n.shipId) ? null : n.slow ? `Ralentir à ${num1(n.slow)} nœuds` : 'Voir';
  const buttons = action && scene && playsSmall(scene, extra) ? { buttons: [{ label: action, value: 'see', kind: 'ghost' }] } : {};
  const small = scene && playScene(app, scene, sceneOpts(app, n, { ...extra, ...buttons }), onSee(go));
  if (n.kind === 'brawl') brawlVoices(app, shipById(app.state, n.shipId), shipById(app.state, n.rivalShipId), n.won, scene === 'brawl'); // œufs de Pâques : Goku, Vegeta, Ichigo (ui/eggs.js)
  const kind = BAD.has(n.kind) ? 'bad' : WARN.has(n.kind) || (n.kind === 'brawl' && !n.won) ? 'warn' : 'info', stops = PAUSE_KINDS.has(n.kind);
  if (!small) toast(textOf(app, n), { kind, timeout: stops ? 12000 : 7000, action, onAction: go });
  if (!stops || !app.state.settings.autoPause) return;
  if (app.state.companies[n.company]) q.pauseFor(n.company); else q.paused = true; // à plusieurs, la compagnie du navire passe à l'écran
}
