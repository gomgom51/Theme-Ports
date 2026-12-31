// Scènes d'événements : les films (600 × 336, ui/bigfilm.js), montrés dans une fenêtre ou dans le petit écran de gauche. Ce
// fichier dit seulement quel film pour quelle scène ; chacun est dessiné dans son module « big… », cité à côté.
// Une scène : title, mood (la couleur de la fenêtre), draw(g, t, o) avec o = { color, variant, force, ship, … tout ce que donne
// l'appel }. Le film se joue une fois et sa dernière image reste vivante. wait : sa durée en secondes (ou selon la variante),
// quand une fenêtre le suit (next) et dans le petit écran (WAIT sinon). still : l'instant montré en image fixe (la une du journal).
// sound : [son des œufs, seconde]. big (choix du propriétaire, 2026-12-25 : « big events should still bigger center screen. Endings,
// pirate wave, parcels propositions... things that are part of decision making too. Dark jobs, mafia star winning ») : il s'ouvre au milieu et arrête le temps ; sans
// lui, il joue dans le petit écran de gauche, sans arrêter la partie (ui/smallfilm.js). Un appel peut le demander aussi
// (opts.big), et les événements du monde ont leur liste (BIG_EVENTS, scenes-world.js).
// Les films des événements mondiaux sont dans scenes-world.js, ceux du bureau (nouveau niveau, liste noire) dans scenes-office.js.
import { h, keyText } from './dom.js';
import { nextFrame } from './pace.js';
import { W, H, RES } from './pixel.js';
import { WORLD_SCENES } from './scenes-world.js';
import { OFFICE_SCENES } from './scenes-office.js';
import { SHIP_TYPES } from '../data/ships.js';
import { getLang } from '../i18n.js';
import { KEYS, readFlag, writeFlag } from './storage.js';
import { paintBigHostile, paintBigTrophy, paintBigGrim } from './bighonours.js';
import { paintCouncil } from './councilscene.js';
import { BROKER } from './broker.js';
import { paintBigStorm, paintBigSunk, paintBigFire } from './bigevents.js';
import { paintBigBreakdown, paintBigLeak, paintBigReefer, paintBigDetention, paintBigGrounding, paintBigIce, paintBigCustoms, paintBigAid } from './bigsmall.js';
import { paintBigHijack, paintBigRepelled, paintBigLooted, paintBigCollision, paintBigSpill } from './bigsea.js';
import { paintBigFreeze, paintBigThaw, paintBigHurricane, paintBigTitanic } from './bigclime.js';
import { paintBigGang, paintBigPatrol, paintBigSearched, paintBigDeal, paintBigPlan, paintBigDropOff } from './bigshade.js';
import { paintBigOffer, paintBigContacts, paintBigPaidHood } from './bigmeet.js';
import { paintBigOfferPaper, paintBigOfferFish, paintBigOfferPram, paintBigOfferPort } from './bigoffers.js';
import { paintBigPaidQuay, paintBigPaidCafe, paintBigPaidScooter, paintBigPaidTaxi, paintBigArms, paintBigDrugs, paintBigPassengers, paintBigFakes, paintBigSmokes, paintBigWaste } from './bigdark.js';
import { paintBigNews } from './bignews.js';
import { paintBigHushed } from './bighush.js';
import { paintBigRacket, paintBigTrust } from './biggang.js';
import { paintBigBanker, paintBigScandal, paintBigSanction, paintBigBrawl } from './bigpower.js';
import { paintBigPrice, paintBigSabotage, paintBigSugar, paintBigHired, paintBigRedTape } from './bigplots.js';
import { paintBigVote, paintBigPact } from './bigboard.js';
import { paintStoreOpen, paintStoreTheft, paintStoreWater, paintStoreFire, paintStoreRats, paintStoreStorm, paintStoreBlaze } from './bigstore.js';
import { paintBigBought, paintBigFound, paintBigChristening, paintBigRival, paintBigCrew, paintBigSeized } from './bigfleet.js';
import { paintBigCap, paintBigWheel, paintHelmsman } from './bighelm.js';
import { GOODBYE, HORN, paintBigGoodbye } from './biggoodbye.js';
import { DIVE, paintBigDive } from './bigdive.js';
import { paintBigNewGood } from './bigwares.js';
import { paintBigNewGear } from './biggear.js';
import { paintBigWorks } from './bigworks.js';
import { rehearse, skipperOf } from './bigfilm.js';
import { timeKeys, paintTimeKeys } from './timekeys.js';

// Silhouette d'un modèle pour les scènes : pétrolier, vraquier ou cargo / porte-conteneurs.
export function shipKind(type) {
  const holds = SHIP_TYPES[type]?.holds || [];
  if (holds.some((h) => ['liquide', 'chimique', 'gpl', 'gnl'].includes(h))) return 'tank';
  return holds[0] === 'vrac' ? 'bulk' : 'box';
}

// ---------- Un film par variante : variante → [film, durée en secondes] ----------
const PAID = { quai: [paintBigPaidQuay, 8], cafe: [paintBigPaidCafe, 8], scooter: [paintBigPaidScooter, 7.8], taxi: [paintBigPaidTaxi, 8], capuche: [paintBigPaidHood, 9.8] };
// Proposition discrète : cinq façons de vous aborder (choix du propriétaire, 2026-12-23 : « it's one of the most recurring videos »).
const OFFER = { capuche: [paintBigOffer, 9.8], journal: [paintBigOfferPaper, 7.8], peche: [paintBigOfferFish, 8.6], landau: [paintBigOfferPram, 8.6], hublot: [paintBigOfferPort, 9.6] };
// Cargaison noire livrée : le film de ce qui a vraiment été livré (choix du propriétaire : « ce n'est pas qu'un colis »).
const DARK = { armes: [paintBigArms, 10.5], drogue: [paintBigDrugs, 9.5], migrants: [paintBigPassengers, 10.5], contrefacons: [paintBigFakes, 9], cigarettes: [paintBigSmokes, 11], dechets: [paintBigWaste, 9.5] };
// Marchandises abîmées : water, fire, pests ; bâtiment endommagé : storm, blaze.
const DEPOT = { built: [paintStoreOpen], theft: [paintStoreTheft], water: [paintStoreWater], fire: [paintStoreFire], pests: [paintStoreRats], storm: [paintStoreStorm], blaze: [paintStoreBlaze] };
// « Frapper ses affaires » (sim/warroom.js, note.hit.kind) : le même sabotage à quai et en mer.
const PLOTS = { price: [paintBigPrice], sabotage: [paintBigSabotage], sabotageSea: [paintBigSugar], pirates: [paintBigHired], officials: [paintBigRedTape] };
// Un navire gagne son capitaine : la casquette, puis la barre, chacune à son tour (choix du propriétaire, 2026-12-29).
const HELM = { cap: [paintBigCap, 10.2], wheel: [paintBigWheel, 10.6] };
const pick = (films, v) => films[v] || Object.values(films)[0];
const byVariant = (films) => (g, t, o) => pick(films, o.variant)[0](g, t, o);
const lengthOf = (films) => (v) => pick(films, v)[1];

export const SCENES = {
  // ---------- En mer ----------
  // Le Titanic (œuf de nom) : votre navire baptisé Titanic, une nuit calme. Note 'sunk' avec titanic (data/eggs.js), sinon « sunk ».
  titanic: { title: 'Iceberg droit devant', mood: 'bad', big: true, draw: paintBigTitanic },
  sunk: { title: 'Naufrage !', mood: 'bad', big: true, draw: paintBigSunk },
  // L'intensité suit la force : coup de vent (8 et 9), orage à partir de 10, creux énormes à 12. Variantes : conteneurs ou cargaison emportés.
  storm: { title: 'Dans la tempête', mood: 'bad', draw: paintBigStorm },
  fire: { title: 'Incendie à bord !', mood: 'bad', draw: paintBigFire },
  collision: { title: 'Collision en mer !', mood: 'bad', wait: 12, draw: paintBigCollision },
  grounding: { title: 'Échouement', mood: 'bad', draw: paintBigGrounding },
  leak: { title: 'Voie d\'eau', mood: 'bad', draw: paintBigLeak },
  breakdown: { title: 'Avarie de machine', mood: 'info', draw: paintBigBreakdown },
  reefer: { title: 'Panne des groupes frigorifiques', mood: 'bad', draw: paintBigReefer },
  // Variante 'etranger' (événement mondial) : le pétrolier d'un autre, coque neutre.
  pollution: { title: 'Marée noire', mood: 'bad', still: 8, draw: paintBigSpill },
  hijack: { title: 'Navire détourné par des pirates', mood: 'bad', big: true, wait: 11.5, draw: paintBigHijack },
  repelled: { title: 'Attaque repoussée', mood: 'good', draw: paintBigRepelled },
  looted: { title: 'Navire pillé, équipage à l\'abri', mood: 'bad', draw: paintBigLooted },

  // ---------- Glaces et ouragans ----------
  freeze: { title: 'Les glaces reviennent', mood: 'info', draw: paintBigFreeze },
  thaw: { title: 'Le dégel', mood: 'good', draw: paintBigThaw },
  icecaught: { title: 'Pris par les glaces', mood: 'bad', big: true, draw: paintBigIce },
  // L'œil d'un ouragan passe près d'un port : variant 'tropical' | 'city', force 10 à 12, o.ship : le navire du joueur à quai.
  hurricanePort: { title: 'Ouragan sur le port', mood: 'bad', draw: paintBigHurricane },

  // ---------- Contrôles, banque, justice ----------
  customs: { title: 'La douane a trouvé le colis', mood: 'bad', big: true, wait: 8, draw: paintBigCustoms },
  patrol: { title: 'Colis saisi par les garde-côtes', mood: 'bad', big: true, draw: paintBigPatrol },
  // La première prise étouffée par la Mafia (note `hushed`, choix du propriétaire, 2026-12-24 : « this calls for a video »). variant : le
  // pays du gang ; o.parcel : le colis trouvé, ou o.cargo : le genre de l'affaire noire.
  hushed: { title: 'L\'affaire est étouffée', mood: 'info', big: true, draw: paintBigHushed },
  // Fouille sans résultat : l'inspecteur regarde sous la casquette du capitaine ; le casque qui cache le colis ne bouge qu'à la fin.
  searched: { title: 'Fouillé, rien trouvé !', mood: 'good', wait: 12, draw: paintBigSearched },
  detention: { title: 'Navire immobilisé par les inspecteurs', mood: 'bad', big: true, draw: paintBigDetention },
  sanction: { title: 'Amende pour violation des sanctions', mood: 'bad', big: true, draw: paintBigSanction },
  banker: { title: 'Votre banquier s\'impatiente', mood: 'bad', big: true, draw: paintBigBanker },
  seizure: { title: 'La banque saisit un navire', mood: 'bad', big: true, draw: paintBigSeized },
  scandal: { title: 'Scandale !', mood: 'bad', big: true, draw(g, t, o) { paintBigScandal(g, t, { ...o, word: getLang() === 'en' ? 'SCANDAL!' : 'SCANDALE!' }); } },

  // ---------- Affaires de l'ombre ----------
  // Proposition discrète (ui/shady.js, avant la fenêtre du choix) : le passeur sous son réverbère, son journal, sa pêche, la mamie au
  // landau, ou votre hublot ; tirée au sort (nextOffer).
  offer: { title: 'Une proposition discrète', mood: 'info', big: true, wait: lengthOf(OFFER), draw: byVariant(OFFER) },
  // Une « vraie » affaire (ui/dark.js) : deux films tirés au sort (nextDeal) ; dropOff : le largage devant un port fermé au blacklisté.
  deal: { title: 'Une « vraie » affaire', mood: 'info', big: true, wait: 10.6, draw: paintBigDeal },
  dealPlan: { title: 'Une « vraie » affaire', mood: 'info', big: true, wait: 10, draw: paintBigPlan },
  dropOff: { title: 'Largage au large', mood: 'info', big: true, wait: 11.5, draw: paintBigDropOff },
  // Colis livré : cinq façons de le remettre (choix du propriétaire 2026-12-08 et 2026-12-23), jamais deux fois de suite la même (ui/notes-shadow.js).
  paid: { title: 'Colis livré', mood: 'good', wait: lengthOf(PAID), draw: byVariant(PAID) },
  darkpaid: { title: 'Cargaison noire livrée', mood: 'info', big: true, wait: lengthOf(DARK), draw: byVariant(DARK) },
  // Les suites d'une affaire noire au journal du soir, dans votre bureau. variant : { key, office }.
  darknews: { title: 'Dans les nouvelles', mood: 'bad', big: true, draw: paintBigNews },
  // Vos contacts ont trouvé (sim/mafia.js) : la taverne, l'homme au capuchon. variant : { flag }.
  contacts: { title: 'Vos contacts ont trouvé', mood: 'info', big: true, wait: 15.6, draw: paintBigContacts },
  // Une étoile gagnée ou perdue auprès d'un gang, aux couleurs du pays : « IR-3 », « IR-down-3 ». La quatrième est un rite par pays (bigmade.js).
  gangLevel: { title: 'La confiance du gang', mood: 'info', big: true, draw: paintBigTrust },
  // Le partenariat d'un gang (le racket) : le bar, la table, un billet rendu, le sourire. variant : le pays.
  partner: { title: 'Le partenariat', mood: 'bad', big: true, wait: 11, draw: paintBigRacket },
  gang: { title: 'Navire aux mains d\'un gang', mood: 'bad', big: true, draw: paintBigGang },
  brawl: { title: 'Bagarre sur le quai', mood: 'bad', draw: paintBigBrawl }, // variant 'win' | 'lose', o.rival + o.rivalColor : le navire d'en face
  // Un coup porté à un concurrent, vu par qui l'a payé (choix du propriétaire, 2026-12-07) : le vrai navire de la cible (o.ship), le vôtre dans o.own.
  campaign: { title: 'Vous frappez ses affaires', mood: 'info', wait: 12, draw: byVariant(PLOTS) },

  // ---------- Votre compagnie ----------
  buyship: { title: 'Un navire de plus dans la flotte', mood: 'good', draw: paintBigBought },
  brokerfound: { title: `${BROKER.first} a trouvé votre navire`, mood: 'info', draw: paintBigFound },
  // Le navire vendu s'en va, son équipage reste (image choisie par le propriétaire, 2026-12-30). port : celui de la vente.
  goodbye: { title: 'Un navire s\'en va', mood: 'info', wait: GOODBYE, horn: HORN, draw: paintBigGoodbye },
  // La plaque d'une épave est à bord (sim/deadship.js, diveDone). wreck : { name, type, own }, le navire coulé.
  dive: { title: 'Plongée sur l\'épave', mood: 'info', wait: DIVE, still: 8.75, draw: paintBigDive },
  newbuild: { title: 'Baptême d\'un navire neuf', mood: 'good', wait: 12, draw: paintBigChristening },
  rivalship: { title: 'Un concurrent agrandit sa flotte', mood: 'info', wait: 12, draw: paintBigRival }, // variant 'kind/new' : navire neuf ; o.own : votre compagnie
  crewxp: { title: 'Un équipage gagne en expérience', mood: 'good', wait: 12, draw: paintBigCrew }, // variant : le niveau de l'équipage
  // L'équipage devient vieux briscards : le capitaine à la barre est débloqué ; le bouton ouvre ses limites (captainArrives, ui/orders.js).
  helm: { title: 'Capitaine à la barre', mood: 'good', big: true, wait: lengthOf(HELM), draw: byVariant(HELM) },
  helmsman: { title: 'Capitaine à la barre', mood: 'good', big: true, draw: paintHelmsman }, // pas un film : l'image vivante de la fenêtre du capitaine (ui/captainwindow.js)
  warehouse: { title: 'Votre entrepôt', mood: 'info', draw: byVariant(DEPOT) },
  // Le vote des actionnaires sur une offre de rachat : variant = { style 'hands' | 'balls', yes, votes, buyer, target }.
  vote: { title: 'Le vote des actionnaires', mood: 'info', big: true, draw: paintBigVote },
  // Le pacte : variant = { kind 'welcome' | 'kept' | 'short' | 'broken' | 'makegood' | 'pick' | 'letter', me, ships, more, pick }.
  pact: { title: 'Le pacte des actionnaires', mood: 'info', big: true, draw: paintBigPact },
  // Un record (le gala, le trophée, l'étagère du bureau) et un méfait (la preuve sur le bureau, l'ombre qui rit, la table des
  // méfaits). variant : { office (bureau sans l'objet, officeShot), item (Image de l'objet), slot (sa place, honourSpot), logo (Image), id }.
  trophy: { title: 'Un nouveau record !', mood: 'good', wait: 12.5, draw: paintBigTrophy },
  grim: { title: 'Un méfait de plus', mood: 'bad', wait: 12.5, sound: ['black-pearl', 3], draw: paintBigGrim },
  // La première offre de rachat : la rivale s'installe déjà dans votre bureau. variant : { office, cert (Image), rival (couleur) }.
  hostile: { title: 'Une offre de rachat', mood: 'bad', big: true, draw: paintBigHostile },
  charity: { title: 'L\'aide d\'urgence est arrivée', mood: 'good', draw: paintBigAid },

  // ---------- Le monde qui change ----------
  // Le conseil maritime (ui/councilscene.js), trois films : variant = { view: 'hemicycle' (vous choisissez, le temps qu'il faut), avec
  // vote: la couleur des cartons levés ; 'table' : la mesure d'un autre, son emblème et sa couleur ; logo }.
  // grand : fenêtre plus large, pour que l'assemblée se lise (choix du propriétaire : « l'écran qu'on attend »).
  council: { title: 'Conseil maritime', mood: 'info', big: true, grand: true,
    draw(g, t, o) { const v = o.variant || {}; paintCouncil(g, t, { captain: o.captain, view: v.view, vote: v.vote, logo: v.logo, color: o.color }); } },
  newGood: { title: 'Nouvelle marchandise', mood: 'good', draw: paintBigNewGood }, // variant : la marchandise (data/goods.js)
  newGear: { title: 'Nouvel équipement', mood: 'good', draw: paintBigNewGear }, // variant : 'ia', 'rotors', 'nanos'
  portWorks: { title: 'Grands travaux', mood: 'good', draw: paintBigWorks }, // variant : la note works (sim/works.js)
  ...WORLD_SCENES,
  ...OFFICE_SCENES,
};

// La durée d'un film (secondes), et son image à l'instant t : la même pour la fenêtre et pour le petit écran.
const WAIT = 10;
export const filmLength = (kind, variant = null) => { const w = SCENES[kind]?.wait; return (typeof w === 'function' ? w(variant) : w) || WAIT; };
// Le bruit d'un film, à sa seconde : `sound`, un son enregistré ; `horn`, la corne du navire (o.ship) ; `cue`, un long bruit [nom du
// fichier, seconde, volume], gardé dans kept et coupé avec le film (hushFilm). Rend vrai une fois joué.
export function filmSound(app, kind, t, ship, kept) {
  const { sound, horn, cue } = SCENES[kind];
  if (cue) {
    if (!kept.asked) { kept.asked = true; app.audio?.loadCues?.([cue[0]]); }
    if (t < cue[1] || !app.audio?.buffers?.[cue[0]]) return false;
    app.audio.playCue(cue[0], cue[2], cue[1] - t, kept); return true;
  }
  if (!(t >= (horn ?? sound?.[1]))) return false;
  if (horn) app.audio?.hoot?.(ship); else app.audio?.playEgg?.({ id: kind }, 0, { file: sound[0] });
  return true;
}
export const hushFilm = (app, kept) => app.audio?.cutCues?.(kept, 0.4);
export function filmCanvas() {
  const canvas = h('canvas.scene-canvas', { width: W * RES, height: H * RES, 'aria-hidden': 'true' }), g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  return { canvas, g };
}
export function drawFilm(g, kind, t, { color = '#c0392b', variant = null, force = null, ship = null, ...more } = {}) {
  g.setTransform(RES, 0, 0, RES, 0, 0);
  g.globalAlpha = 1;
  SCENES[kind].draw(g, t, { ...more, color, variant, force, ship });
}

// Montre une scène dans une fenêtre, avec une croix de fermeture en haut à droite (clic sur
// l'image ou Échap ferment aussi). Renvoie la valeur du bouton choisi, null pour une fermeture.
// content : contenu riche à la place du texte ; clickClose : false pour une décision (un clic
// distrait sur l'image ne doit pas valoir réponse) ; ship : le navire de la partie (sceneShipOf),
// dessiné à son échelle à la place d'un modèle de remplacement.
// Le temps (choix du propriétaire, 2026-12-07) : la scène arrête le jeu et ne le relance plus d'elle-même. En bas à
// gauche, les touches du temps de la barre du haut (ui/timekeys.js, touches 1 à 3) la ferment et notent la vitesse
// choisie (app.sceneSpeed), appliquée quand la dernière fenêtre de la file se ferme (nextScene, ui/popups.js) ; la croix
// laisse le jeu en pause. next : une fenêtre suit toujours cette scène (colis livré → la paie, navire détourné → la
// rançon…) : pas de boutons du temps, la scène se ferme seule après un tour de son animation et la fenêtre s'ouvre.
// content peut être une fonction (close) => nœud : des choix dans le texte qui ferment la scène avec leur valeur.
export function showScene(app, kind, { title, text = '', content = null, color = '#c0392b', variant = null, force = null, ship = null, buttons = [], clickClose = true, next = false, ...more } = {}) {
  const S = SCENES[kind];
  if (!S) return Promise.resolve(null);
  return new Promise((resolve) => {
    const { canvas, g } = filmCanvas(), kept = [];
    let done = false;
    const close = (v) => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey, true);
      hushFilm(app, kept);
      wrap.remove();
      resolve(v);
    };
    // Une vitesse choisie sous la scène : notée pour la fin de la file, ou appliquée tout de suite hors de la file.
    const pick = (v) => {
      if (app.sceneQueue?.length) app.sceneSpeed = v; else app.setSpeed?.(v);
      close(null);
    };
    const onKey = (e) => {
      if (!wrap.isConnected) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(null); return; }
      if (next) return;
      if (e.key >= '1' && e.key <= '3') { e.preventDefault(); e.stopPropagation(); pick(+e.key); }
      else if (e.key === ' ' && !e.target.closest?.('button, input, select, textarea')) { e.preventDefault(); e.stopPropagation(); pick(def); }
    };
    if (clickClose) canvas.addEventListener('click', () => close(null));
    else canvas.style.cursor = 'default';
    const def = app.defaultSpeed?.() || 1;
    const time = next ? null : timeKeys(['', 'Repartir à la vitesse 1 (touche 1)', 'Repartir à la vitesse 2 (touche 2)', 'Repartir à la vitesse 3 (touche 3)'], pick);
    if (time) paintTimeKeys(time, 0, def);
    if (time) app.sceneTimed = true;
    // La suite s'annonce : un mince trait qui se remplit le temps du film.
    const wait = filmLength(kind, variant);
    const bar = next ? h('div.scene-next', { title: 'La suite s\'ouvre d\'elle-même' }, [h('i', { style: `animation-duration: ${wait}s` })]) : null;
    const foot = time || buttons.length ? h('div.scene-foot', [time || h('span'),
      buttons.length ? h('div.dialog-buttons', buttons.map((b) => h('button.btn', { class: b.kind || '', onclick: () => close(b.value) }, keyText(b)))) : null]) : null;
    const asks = buttons.length > 0 || typeof content === 'function' || !clickClose; // une question : la somme du haut reste à jour (ui/ribbon.js)
    const wrap = h('div.dialog-wrap.scene-wrap', { class: asks ? 'asks' : null, onclick: (e) => { if (e.target === wrap) close(null); } }, [
      h('div.dialog.wide.scene-dialog', { class: [S.mood, S.grand ? 'scene-grand' : ''].filter(Boolean).join(' ') }, [
        h('button.dialog-close', { title: next ? 'Passer' : 'Fermer (le jeu reste en pause)', 'aria-label': 'Fermer', onclick: () => close(null) }, '✕'),
        h('h2', title || S.title),
        h('div.scene', [canvas, bar, content ? h('div.scene-text', typeof content === 'function' ? content(close) : content) : text ? h('p.scene-text', text) : null]),
        foot,
      ]),
    ]);
    document.getElementById('dialogs').append(wrap);
    document.addEventListener('keydown', onKey, true);
    let t0 = performance.now(), heard = false, last = null, ready = false;
    const song = app.audio?.sceneSong?.(kind, variant);
    const captain = skipperOf(app.company?.()), paint = (t) => drawFilm(g, kind, t, { captain, ...more, color, variant, force, ship });
    const frame = (now) => {
      if (!wrap.isConnected) { close(null); return; } // retirée autrement (bouton retour Android)
      if (!ready) { // le décor se peint par morceaux, l'image encore noire ; le film part ensuite
        ready = rehearse(() => paint(0));
        if (!ready) { t0 = now; nextFrame(frame); return; }
      }
      // L'heure de l'image peut précéder t0 de quelques ms : un temps négatif donnait une bouffée de fumée au rayon NaN, et l'erreur
      // figeait le film sur sa première image (vu sur « Grève sur les quais »).
      // Une scène à chanson la suit (comme les films de fin) : recalée quand la chanson avance et s'écarte de plus de 0,08 s.
      const at = song ? app.audio.songAt(song) : null;
      if (at && at !== last) { last = at; if (Math.abs((now - t0) / 1000 - at) > 0.08) t0 = now - at * 1000; }
      const t = Math.max(0, now - t0) / 1000;
      if (next && t >= wait) { close(null); return; } // le film est fini : place à la fenêtre qui suit
      heard ||= filmSound(app, kind, t, ship, kept);
      paint(t);
      nextFrame(frame);
    };
    nextFrame(frame);
    app.audio?.playScene?.(kind, variant);
  });
}

// Préférence : illustrations des événements (oui par défaut).
export const scenesOn = () => readFlag(KEYS.scenes, true);
export const setScenesOn = (on) => writeFlag(KEYS.scenes, on);
// Préférence : tous les films au milieu, le temps arrêté, comme avant les petits films (non par défaut ; choix du propriétaire,
// 2026-12-25 : « we leave the option to the player in the menu, but the main is not like this »).
export const centerFilmsOn = () => readFlag(KEYS.centerFilms, false);
export const setCenterFilmsOn = (on) => writeFlag(KEYS.centerFilms, on);
// Ce film joue-t-il en petit, sur le côté (ui/smallfilm.js) ? Non s'il compte (`big`), si une décision le suit (`next`), ou au choix du joueur.
export const playsSmall = (kind, o = {}) => !(o.next || o.big || SCENES[kind].big || centerFilmsOn());
// Préférence : la scène « un concurrent lance un navire » (oui par défaut). Choix du propriétaire : la scène garde une
// case « ne plus montrer » ; cochée, ces annonces arrivent en une ligne de nouvelles (réglable aussi dans le menu ☰).
export const rivalScenesOn = () => readFlag(KEYS.rivalScenes, true);
export const setRivalScenesOn = (on) => writeFlag(KEYS.rivalScenes, on);
// Préférence : la scène d'un point d'équipage (oui par défaut), même principe (choix du propriétaire, 2026-11-29) :
// case « ne plus montrer » sur la scène, ou menu ☰ ; coupée, le point n'est plus qu'une ligne du journal.
export const crewUpsOn = () => readFlag(KEYS.crewUps, true);
export const setCrewUpsOn = (on) => writeFlag(KEYS.crewUps, on);
// Préférence : la scène d'un navire qui gagne son capitaine (oui par défaut). Coupée, la notification d'avant.
export const helmScenesOn = () => readFlag(KEYS.helmScenes, true);
export const setHelmScenesOn = (on) => writeFlag(KEYS.helmScenes, on);
// Préférence : la scène « le courtier a trouvé votre navire » (oui par défaut ; choix du propriétaire, 2026-11-29 : l'avis
// passait inaperçu). Case « ne plus montrer » dans la scène ; cochée, l'alerte revient en notification avec « Voir ».
export const brokerScenesOn = () => readFlag(KEYS.brokerScenes, true);
export const setBrokerScenesOn = (on) => writeFlag(KEYS.brokerScenes, on);
// Préférence : les scènes des événements du monde, du grand gel et du dégel (oui par défaut ; choix du propriétaire,
// 2026-11-30 : « garder seulement les scènes de mes navires »). Coupées, la nouvelle passe dans le fil, sans pause.
export const worldScenesOn = () => readFlag(KEYS.worldScenes, true);
export const setWorldScenesOn = (on) => writeFlag(KEYS.worldScenes, on);
// Préférence : la scène « une rivale veut racheter votre compagnie » (oui par défaut), jouée une fois par partie, à la
// première offre. Coupée, l'avis reste une notification (avec « Réagir »).
export const campaignScenesOn = () => readFlag(KEYS.campaignScenes, true);
export const setCampaignScenesOn = (on) => writeFlag(KEYS.campaignScenes, on);
// Préférence : le conseil maritime en scène (l'hémicycle pour choisir, la grande table pour une mesure annoncée), oui par défaut.
export const councilScenesOn = () => readFlag(KEYS.councilScenes, true);
export const setCouncilScenesOn = (on) => writeFlag(KEYS.councilScenes, on);
// Préférence : les petits films de votre entrepôt (oui par défaut). Coupée, l'avis reste une notification (avec « Entrepôt »).
export const depotScenesOn = () => readFlag(KEYS.depotScenes, true);
// Ouragan sur un de vos ports (port d'attache, entrepôt, navire à quai ou attendu : sim/hurricanes.js) : le film, ou la notification.
export const hurricaneScenesOn = () => readFlag(KEYS.hurricaneScenes, true);
export const setHurricaneScenesOn = (on) => writeFlag(KEYS.hurricaneScenes, on);
export const setDepotScenesOn = (on) => writeFlag(KEYS.depotScenes, on);
// Le gang présente une affaire noire : la voiture noire et le camion, ou le plan de cale ; au hasard, jamais deux fois de
// suite (choix du propriétaire 2026-12-09 : de la variété, comme pour les colis, car la scène revient souvent).
const another = (all) => { let last = null; return () => { const pool = all.filter((k) => k !== last); last = pool[Math.floor(Math.random() * pool.length)]; return last; }; };
export const nextDeal = another(['deal', 'dealPlan']);
export const nextOffer = another(Object.keys(OFFER)); // la proposition discrète et le colis livré, même règle
export const nextPaid = another(Object.keys(PAID));
export const darkNewsOn = () => readFlag(KEYS.darkNews, true);
export const setDarkNewsOn = (on) => writeFlag(KEYS.darkNews, on);
export const hostileScenesOn = () => readFlag(KEYS.hostileScenes, true);
export const setHostileScenesOn = (on) => writeFlag(KEYS.hostileScenes, on);
// Préférence : le film d'une bagarre d'équipage sur les quais (sim/brawl.js), oui par défaut. Coupée, une notification.
export const voteScenesOn = () => readFlag(KEYS.voteScenes, true);
export const setVoteScenesOn = (on) => writeFlag(KEYS.voteScenes, on);
export const brawlScenesOn = () => readFlag(KEYS.brawlScenes, true);
export const setBrawlScenesOn = (on) => writeFlag(KEYS.brawlScenes, on);
