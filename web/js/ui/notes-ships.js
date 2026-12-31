// Notifications de vos navires (table de ui/notes.js) : arrivées, encaissements, contrôles, pirates, glaces, ouragans,
// équipage, et l'entrepôt du port d'attache. Naufrages, avaries, tempêtes et détentions : l'avis simple de ui/notes.js.
import * as act from '../sim/actions.js';
import { portName, shipById } from '../sim/core.js';
import { escortFee } from '../sim/ice.js';
import { onOrders } from '../sim/orders.js';
import { PORTS } from '../data/ports.js';
import { dialog, h, money, toast } from './dom.js';
import { piratesAttacked, searchQuip, shipHome } from './eggs.js';
import { hurricaneWindow } from './hurricane.js';
import { PLAIN, companyColor, front, goPort, goShip, muteBox, onSee, parcelOf, prefixOf, say, sceneOpts, seeKey, textOf } from './notekit.js';
import { openPayment } from './payment.js';
import { openRansom, showBattle, showPatrol } from './piracy.js';
import { playScene, popup } from './popups.js';
import { SCENES, crewUpsOn, depotScenesOn, hurricaneScenesOn, setCrewUpsOn, shipKind } from './scenes.js';
import { sceneShipOf } from './sceneship.js';
import { openCase } from './shady.js';

// Entrepôt (sim/depot.js) : la note → [variante du film, titre]. La vente par la banque n'en a pas, l'ouragan a le sien.
const depotFilm = (n) => (n.hurricane ? null : {
  'entrepot-construit': ['built', 'Votre entrepôt ouvre'],
  'entrepot-vol': ['theft', 'Vol à l\'entrepôt'],
  'entrepot-avarie': [{ eau: 'water', feu: 'fire', nuisibles: 'pests' }[n.cause] || 'water', 'Marchandises abîmées'],
  'entrepot-degats': [n.cause === 'feu' ? 'blaze' : 'storm', 'Entrepôt endommagé'],
}[n.kind] || null);
// Ouverture, vol, marchandise abîmée, bâtiment endommagé, stock vendu par la banque : « Entrepôt » ouvre la page du port d'attache.
function depotNote(app, n, q) {
  const see = goPort(app, n), film = depotFilm(n);
  if (q.scenes && film && depotScenesOn()) {
    const logo = app.state.companies[n.company]?.logo;
    playScene(app, 'warehouse', { variant: film[0], title: film[1], text: textOf(app, n), color: companyColor(app, n.company), logo, buttons: seeKey('Entrepôt', 'ghost') }, onSee(see));
  } else say(app, n, { kind: n.kind === 'entrepot-construit' ? 'money' : n.kind === 'depotBank' ? 'bad' : 'warn', timeout: 12000, action: 'Entrepôt', onAction: see });
}
// Un navire arrive : sa sirène, et l'œuf de Pâques du capitaine Ulysse qui rentre au port d'attache (ui/eggs.js).
function arrives(app, n) {
  const sh = n.shipId != null ? shipById(app.state, n.shipId) : null;
  app.audio.play('arrive', sh);
  shipHome(app, sh);
}

export const SHIP_NOTES = {
  depart(app, n) { app.audio.play('depart', shipById(app.state, n.shipId)); },
  // « Arrivé et décharge » : le son suffit, l'encaissement le dira (le message reste en cas de grève au port).
  arrival(app, n) {
    arrives(app, n);
    const sh = shipById(app.state, n.shipId);
    return sh && app.state.strikes[sh.port] > app.state.t ? PLAIN : null;
  },
  // Il attend vos ordres. Il vient de livrer : le message de paiement suffit.
  idle(app, n, q) {
    if (q.delivered.has(n.shipId)) { q.autoPause(); return null; }
    if (/ est arrivé /.test(n.text)) arrives(app, n);
    return PLAIN;
  },
  payment(app, n) {
    const open = () => { front(app, n.company); return openPayment(app, n.paymentId); };
    // Le bouton reste dans le message si l'on choisit « Plus tard ».
    toast(n.text, { kind: 'money', timeout: 15000, action: 'Encaisser', tag: `pay-${n.paymentId}`, onAction: open });
    // L'encaissement s'ouvre de lui-même, au nom de la compagnie (partie à plusieurs : c'est
    // son tour). Ensuite, avec la pause auto, le temps reste arrêté : le navire attend ses ordres
    // (sauf un navire sous ordres permanents, qui repart seul : l'encaissement reste au joueur).
    popup(app, open, () => { const sh = shipById(app.state, n.shipId); return app.state.settings.autoPause && !(sh && onOrders(sh)); });
  },
  // Votre navire charge le lot soldé choisi au départ : le son de l'arrivée et le message, sans pause.
  lotBought(app, n) { arrives(app, n); say(app, n, { kind: 'money', timeout: 9000 }); },
  // Une aide livrée ne rapporte pas d'argent : pas de tiroir-caisse, le son de la vertu qui monte suffit.
  charity(app, n, q) {
    if (q.scenes) playScene(app, 'charity', sceneOpts(app, n)); else say(app, n, { kind: 'money', timeout: 9000 });
  },
  reef(app, n) { say(app, n, { kind: 'money', timeout: 9000 }); }, // jeunes coraux livrés (sim/reefs.js)
  trained(app, n) { say(app, n, { kind: 'money', timeout: 7000, action: 'Équipage', onAction: goShip(app, n, 'equipage') }); }, // une formation finie (sim/crew.js)
  crew(app, n, q) { q.crewUps.push(n); }, // un point de spécialité gagné : une scène par compagnie, à la fin (crewScenes)

  hijack(app, n, q) {
    const pay = async () => { await openRansom(app, n.shipId, n.report); return true; };
    app.speed = 0;
    app.audio.play('sunk');
    toast(n.text, { kind: 'bad', timeout: 20000, action: 'Décider', onAction: pay });
    if (q.scenes) playScene(app, 'hijack', sceneOpts(app, n, { next: true }), pay); else pay();
  },
  // Colis saisi : la scène de la saisie ; fouille sans résultat : l'équipage éclate de rire (choix du propriétaire).
  patrol(app, n, q) {
    const out = n.report?.outcome, seized = out === 'seized', show = () => showPatrol(app, n);
    if (seized) { app.speed = 0; app.audio.play('sunk'); }
    const quip = out === 'searched' ? searchQuip(app.state, n.company) : null; // œuf de Pâques : « Rien à déclarer » (ui/eggs.js)
    const film = q.scenes && (seized || out === 'searched') && sceneOpts(app, n, {
      parcel: parcelOf(n), buttons: [{ label: 'Le contrôle', value: 'more', kind: 'ghost' }], content: quip ? [h('p', textOf(app, n)), h('p.scene-you', quip)] : null,
    });
    if (film && playScene(app, seized ? 'patrol' : 'searched', film, onMore(show))) return;
    toast(quip ? h('span', [h('span', n.text), ' ', h('span', quip)]) : n.text, { kind: seized ? 'bad' : 'info', timeout: 12000, action: 'Le contrôle', onAction: show });
  },
  pirates(app, n, q) {
    const repelled = n.report?.outcome === 'repelled', show = () => showBattle(app, n);
    const film = q.scenes && n.report && sceneOpts(app, n, { buttons: [{ label: 'Le combat', value: 'more', kind: 'ghost' }] });
    const small = film && playScene(app, repelled ? 'repelled' : 'looted', film, onMore(show));
    if (!small) toast(n.text, { kind: repelled ? 'info' : 'warn', timeout: 12000, action: 'Le combat', onAction: show });
    if (n.report) piratesAttacked(app, shipById(app.state, n.shipId), repelled); // œufs de Pâques : Goku, Vegeta, Ichigo (ui/eggs.js)
  },
  customs(app, n, q) {
    const open = async () => { await openCase(app, n.caseId); return true; };
    app.speed = 0;
    toast(n.text, { kind: 'bad', timeout: 20000, action: 'Décider', onAction: open });
    if (q.scenes) playScene(app, 'customs', sceneOpts(app, n, { next: true, parcel: parcelOf(n) }), open); else open();
  },

  // Navire pris par les glaces : attendre (désarmé pour l'hiver) ou partir avec un brise-glace.
  icecaught(app, n, q) {
    const ship = shipById(app.state, n.shipId);
    if (!ship) return;
    const choose = async (v) => {
      if (!shipById(app.state, n.shipId)) return false;
      front(app, n.company);
      if (v === 'layup') { app.act(() => act.layUp(app.state, n.shipId)); app.open('ship', n.shipId); return false; }
      if (v === 'go') { app.open('ship', n.shipId, 'depart'); app.focusShip(n.shipId); return true; } // le temps reste arrêté pendant le choix
      return false;
    };
    const buttons = [{ label: 'Désarmer pour l\'hiver', value: 'layup', kind: 'ghost' }, { label: `Brise-glace · ${money(escortFee(ship))}`, value: 'go', kind: 'pay' }];
    say(app, n, { kind: 'bad', timeout: 15000, action: 'Voir', onAction: goShip(app, n) });
    if (q.scenes) playScene(app, 'icecaught', sceneOpts(app, n, { variant: shipKind(ship.type), buttons }), choose);
    else popup(app, async () => { front(app, n.company); return dialog({ title: 'Pris par les glaces', body: h('p', n.text), buttons }); }, choose);
  },
  // Ouragan droit devant (sim/hurricanes.js) : la fenêtre du choix, le temps arrêté jusqu'à la décision.
  hurricane(app, n, q) {
    q.paused = true;
    popup(app, () => { front(app, n.company); return hurricaneWindow(app, n.shipId); }, (decided) => !decided);
  },
  // Le choix gardé ou le capitaine ont décidé : un mot, sans arrêter le temps.
  hurricaneAuto(app, n) { say(app, n, { kind: 'warn', timeout: 9000, action: 'Voir', onAction: () => app.focusShip(n.shipId) }); },
  // Ouragan sur un de vos ports : annoncé 24 h avant (un mot), puis il frappe (le film, si le fil des scènes l'a dessiné).
  // Le film (ui/bigclime.js) : la ville et ses tours pour un grand port, les palmiers ailleurs ; votre navire à quai s'il y en a un.
  portStorm(app, n, q) {
    if (!(n.phase === 'fermé' && q.scenes && SCENES.hurricanePort && hurricaneScenesOn())) { say(app, n, { kind: 'warn', timeout: 12000, action: 'Port', onAction: goPort(app, n) }); return; }
    const docked = app.state.ships.find((s) => s.owner === n.company && s.port === n.port && s.status !== 'sea');
    playScene(app, 'hurricanePort', {
      force: n.force, variant: (PORTS[n.port]?.size || 0) >= 4 ? 'city' : 'tropical', ship: docked ? sceneShipOf(app.state, docked) : null,
      title: `${n.storm} sur ${portName(n.port)}`, text: textOf(app, n), color: companyColor(app, n.company), logo: app.state.companies[n.company]?.logo,
    });
  },

  'entrepot-construit': depotNote, 'entrepot-vol': depotNote, 'entrepot-avarie': depotNote, 'entrepot-degats': depotNote, depotBank: depotNote,
};
// La suite d'un bouton « Le combat », « Le contrôle » : le détail s'ouvre, puis le temps repart.
const onMore = (show) => async (v) => { if (v === 'more') await show(); return false; };

// Point d'équipage : la scène de l'équipage décoré (une par compagnie), comme celle des navires des concurrents (choix
// du propriétaire, 2026-11-29). Une case pour ne plus la montrer ; coupée (case, menu ☰ ou « Aucun film »), le point
// n'est plus qu'une ligne du journal (sim/game.js) et reste dans les notifications importantes.
export function crewScenes(app, crewUps, scenes) {
  for (const cid of scenes && crewUpsOn() ? new Set(crewUps.map((n) => n.company)) : []) {
    const list = crewUps.filter((n) => n.company === cid), first = list[0];
    const names = list.map((n) => shipById(app.state, n.shipId)?.name).filter(Boolean);
    if (!names.length) continue;
    const text = names.length === 1 ? first.text : `Les équipages de ${names.join(', ')} ont gagné en expérience : une spécialité à choisir pour chacun (fiche du navire → Équipage).`;
    const mute = muteBox('À réactiver dans le menu ☰ (Points d\'équipage).', setCrewUpsOn, ' Ne plus montrer ces scènes (juste une ligne de nouvelles)');
    const crewLevel = shipById(app.state, first.shipId)?.crew || 0; // l'équipage se range sur le pont selon son niveau
    const film = { variant: String(crewLevel), content: [h('p', prefixOf(app, first) + text), mute], buttons: [{ label: 'Choisir la spécialité', value: 'go', kind: 'primary' }] };
    playScene(app, 'crewxp', sceneOpts(app, first, film), async (v) => {
      if (v !== 'go' || !shipById(app.state, first.shipId)) return false;
      goShip(app, first, 'equipage')();
      return true; // le temps reste arrêté pendant le choix
    });
  }
}
