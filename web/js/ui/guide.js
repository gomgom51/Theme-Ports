// La première partie guidée (choix du propriétaire, 2026-12-22, « Build all eight moments ») : Petruța dit une chose à la
// fois, le jour où elle commence à compter, dans une seule carte en haut à gauche ; un anneau doré montre le vrai bouton. Une
// carte se termine quand le joueur fait le geste (ou touche « Compris »). Ce qui est caché en attendant : ui/firstgame.js.
// Proposée à l'écran « Nouvelle partie » (« Première partie ? »), arrêtée ou reprise dans le menu ☰ (« Tout montrer »),
// l'avancement est gardé dans la partie. Elle ne touche jamais au temps et ne passe jamais devant une fenêtre ou une scène.
// Remplace les bulles de la visite guidée (2026-12-12 à 2026-12-22).
import { shipsOf, hasCargo, portName } from '../sim/core.js';
import { toast, money, date } from './dom.js';
import { KEYS, read, write } from './storage.js';
import { guideFace } from './advisors.js';
import { firstGame, newGuide, stepGates, isOpen } from './firstgame.js';
import { showCalm, hideCalm, calmKey } from './calm.js';

// « Oui » d'office pour une première partie sur cet appareil.
export const guideDefault = () => !read(KEYS.guideDone);
const remember = () => write(KEYS.guideDone, '1');

const DAY = 24;
const GAP = 3 * DAY; // jours de jeu entre deux cartes qui expliquent (celles à « Compris ») : jamais deux d'affilée
const $ = (sel) => document.querySelector(sel);
// L'élément, s'il est réellement visible : dans l'écran, et dans la zone visible de ce qui le fait défiler.
function shown(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth)) return null;
  const box = el.parentElement?.closest('.panel-body, .tabs');
  if (box) {
    const b = box.getBoundingClientRect();
    if (r.bottom < b.top + 4 || r.top > b.bottom - 4 || r.right < b.left + 4 || r.left > b.right - 4) return null;
  }
  return el;
}
// Une cible dans le panneau : si elle existe mais est hors de vue, on l'amène à l'écran (une fois par carte).
let scrolledTo = '';
function inPanel(sel) {
  const el = $(`#panel ${sel}`);
  if (!el) return null;
  if (!shown(el) && el.offsetParent && scrolledTo !== sel + (current?.id || '')) {
    scrolledTo = sel + (current?.id || '');
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
  return shown(el);
}
const rail = (p) => shown($(`.rail [data-panel="${p}"]`));
const mine = (app) => shipsOf(app.state, app.ui.activeCompany);
const company = (app) => app.state.companies[app.ui.activeCompany];
const panelIs = (app, type, id) => app.ui.panel?.type === type && (id === undefined || app.ui.panel.id === id);
const shipTab = () => $('#panel .tabs .tab.active')?.dataset.tab || null;
const idleShip = (app) => mine(app).find((s) => s.status === 'port' && !s.busyWhat && !s.plan && !hasCargo(s) && !s.pendingDelivery && !s.seized);
const worn = (s) => s.status === 'port' && !s.busyWhat && !s.plan && s.condition < 75;
const ordered = (app) => app.state.orders.some((o) => o.owner === app.ui.activeCompany);
const openShip = (app, ship, tab = 'contrats') => { app.open('ship', ship.id, tab); app.focusShip(ship.id); };
const advisedCard = () => $('#panel .card.contract.advised');
const contractOf = (app, el) => app.state.contracts.find((c) => String(c.id) === el?.dataset.contract);

// Le contrat que Petruța montre, ou le départ à vide quand le port n'a rien pour ce navire. first : la toute première fois.
function cargoCard(app, ship, first) {
  if (!panelIs(app, 'ship', ship.id)) return { title: first ? 'Un navire vide ne gagne rien' : 'Il attend vos ordres', text: `Le ${ship.name} est à quai, sans cargaison. Ouvrez-le pour lui en trouver une.`, el: rail('fleet'), buttons: [{ label: 'Ouvrir le navire', kind: 'primary', on: () => openShip(app, ship) }] };
  const tab = shipTab();
  if (tab === 'contrats') {
    const el = advisedCard(), c = contractOf(app, el);
    app.form.noCargoHere = !el && !$('#panel [data-guide="accept"]');
    if (el && c) {
      return { title: first ? 'Un navire vide ne gagne rien' : 'Il attend vos ordres', el: inPanel('.card.contract.advised [data-guide="accept"]') || el,
        text: first ? `Prenez ces marchandises pour ${portName(c.to)}. Le navire charge, part et décharge tout seul.` : `Le jeu s'est arrêté pour vous. Ces marchandises pour ${portName(c.to)} lui laissent le temps d'arriver à l'heure : c'est ce qui compte le plus.` };
    }
    if (!app.form.noCargoHere) return { title: first ? 'Un navire vide ne gagne rien' : 'Il attend vos ordres', text: 'Choisissez une cargaison : le prix, ce qu\'il vous reste, et les raisons de la prendre ou non sont sur chaque carte.', el: inPanel('[data-guide="accept"]') };
    return { title: 'Rien pour lui ici', text: 'Aucune cargaison ne convient à ce navire dans ce port. Partez à vide vers un port qui en a, tout près.', el: inPanel('.tabs [data-tab="depart"]'), buttons: [{ label: 'Choisir un port', kind: 'primary', on: () => app.openTab('depart') }] };
  }
  if (tab === 'depart') {
    if (!app.form.noCargoHere) return null;
    const sail = inPanel('[data-guide="sail"]');
    return sail ? { title: 'Rien pour lui ici', text: 'Le trajet et le carburant sont calculés. Appareillez : une cargaison l\'attend là-bas.', el: sail }
      : { title: 'Rien pour lui ici', text: 'Le chiffre sur chaque port compte les cargaisons qui y attendent ce navire. Choisissez-en un tout près.', el: inPanel('[data-guide="dest"]') };
  }
  return null;
}

// Les cartes, par ordre de priorité. when : le bon moment ; done : le geste est fait ; show : { title, text, el (à entourer),
// buttons, ok (« Compris ») } ou null (attendre). info : une explication, espacée des autres (GAP).
const STEPS = [
  {
    id: 'navire',
    when: () => true,
    done: (app) => mine(app).length > 0 || ordered(app),
    show: (app) => (panelIs(app, 'broker')
      ? { title: 'Commencez petit', text: 'Un petit navire entre dans presque tous les ports, et vous laisse de quoi le réparer.', el: inPanel('.card.advised [data-guide="buy"]:not(:disabled)') || inPanel('[data-guide="buy"]:not(:disabled)') }
      : { title: 'Bienvenue à bord', text: `Vous avez ${money(company(app).cash)} et pas encore de navire. Un petit navire d'occasion suffit pour commencer à gagner de l'argent.`, el: rail('broker'),
        buttons: [{ label: 'Choisir mon premier navire', kind: 'primary', on: () => app.open('broker') }, { label: 'Je connais le jeu : tout montrer', kind: 'link', on: () => finish(app, true) }] }),
  },
  {
    // Le navire est perdu ou vendu : on repart, avec trois navires au choix comme au premier jour (jamais « faite »).
    id: 'repartir',
    when: (app) => mine(app).length === 0 && !ordered(app),
    show: (app) => ({ title: 'On repart', text: `Plus de navire, mais il vous reste ${money(company(app).cash)}. Un petit navire suffit pour recommencer à gagner de l'argent.`, el: panelIs(app, 'broker') ? inPanel('.card.advised [data-guide="buy"]:not(:disabled)') : rail('broker'),
      buttons: panelIs(app, 'broker') ? [] : [{ label: 'Voir les navires', kind: 'primary', on: () => app.open('broker') }] }),
  },
  {
    id: 'contrat',
    when: (app) => company(app).delivered === 0 && !!idleShip(app),
    done: (app) => company(app).delivered > 0 || mine(app).some((s) => s.cargo?.contractId || s.pendingDelivery),
    show: (app) => cargoCard(app, idleShip(app), true),
  },
  {
    id: 'temps',
    when: (app) => app.speed === 0 && mine(app).some((s) => s.busyWhat || s.plan || s.status === 'sea'),
    done: (app) => app.speed > 0,
    show: () => ({ title: 'Lancez le temps', text: 'Touchez ▶. Le jeu s\'arrête tout seul dès qu\'un navire a besoin de vous.', el: shown($('.speed [data-speed="1"]')) }),
  },
  {
    id: 'mer', ok: true,
    when: (app) => mine(app).some((s) => s.status === 'sea'),
    done: (app) => company(app).delivered > 0,
    show: (app) => {
      const s = mine(app).find((x) => x.status === 'sea');
      return { title: 'En mer', text: `Le ${s.name} sera à ${portName(s.voyage.to)} le ${date(s.voyage.eta, true)}. En attendant, survolez ce qui vous intrigue : presque tout s'explique.` };
    },
  },
  {
    // La porte fermée (choix du propriétaire : c'est là qu'on comprend la confiance) : la carte du chargeur qui en demande plus.
    id: 'porte', ok: true,
    when: (app) => company(app).delivered > 0 && panelIs(app, 'ship') && !!$('#panel .card.contract.door'),
    show: (app) => {
      const el = inPanel('.card.contract.door .lock') || shown($('#panel .card.contract.door')), c = contractOf(app, $('#panel .card.contract.door'));
      return el && c ? { title: 'Une porte encore fermée', text: `Ce chargeur ne confie ses cargaisons qu'à ceux en qui il a confiance 🤝 : ${Math.ceil(c.minRep || 0)} au moins. Livrez à l'heure, et il vous ouvrira.`, el } : null;
    },
  },
  {
    id: 'ordres',
    when: (app) => company(app).delivered > 0 && company(app).delivered < 3 && !!idleShip(app),
    done: (app) => company(app).delivered >= 3 || (company(app).delivered > 0 && mine(app).some((s) => s.cargo?.contractId)),
    show: (app) => cargoCard(app, idleShip(app), false),
  },
  {
    // L'escale : quand il y a vraiment quelque chose à réparer. Le plein se fait seul au départ.
    id: 'escale', ok: true, info: true,
    when: (app) => company(app).delivered > 1 && mine(app).some(worn),
    show: (app) => {
      const s = mine(app).find(worn);
      return { title: 'Avant de repartir', text: `Le ${s.name} a besoin de réparations 🔧. Un navire usé tombe en panne et arrive en retard. Le plein ⛽, lui, se fait tout seul au départ.`, el: panelIs(app, 'ship', s.id) ? inPanel('.g-hull') : null,
        buttons: panelIs(app, 'ship', s.id) ? [] : [{ label: 'Voir le navire', on: () => openShip(app, s, 'chantier') }] };
    },
  },
  {
    id: 'alertes', ok: true, info: true,
    when: (app) => isOpen(app, 'alerts') && !!shown($('#badge-alerts:not([hidden])')),
    done: (app) => panelIs(app, 'alerts'),
    show: () => ({ title: 'La cloche', text: 'Elle rassemble ce qui demande votre attention : retards, risques, navires immobilisés. Un chiffre rouge, c\'est du nouveau.', el: rail('alerts') }),
  },
  {
    id: 'vertu', ok: true, info: true,
    when: (app) => isOpen(app, 'virtue') && !!shown($('#hud-virtue')),
    show: () => ({ title: 'Votre nom, dans la presse', text: '💚 La vertu dit si votre nom est propre : céréales et aide d\'urgence la font monter, pétrole et affaires douteuses la font baisser. Certains chargeurs paient mieux un nom propre.', el: shown($('#hud-virtue')) }),
  },
  {
    id: 'commerce', ok: true, info: true,
    when: (app) => isOpen(app, 'trade') && !!rail('markets'),
    show: (app) => ({ title: 'La compagnie grandit', el: rail('markets'),
      text: mine(app).length > 1 ? 'Avec deux navires, vous pouvez choisir. 📈 Marchés dit où chaque marchandise se vend cher. À gauche, les opportunités : des affaires à saisir avant les autres.'
        : 'Il est temps de voir plus grand. 📈 Marchés dit où chaque marchandise se vend cher. À gauche, les opportunités : des affaires à saisir avant les autres.' }),
  },
  {
    id: 'monde', ok: true, info: true,
    when: (app) => isOpen(app, 'world') && !!rail('news'),
    show: () => ({ title: 'Le monde bouge', text: 'Le journal 📰 raconte ce qui change les prix et les routes : tempêtes, grèves, pirates, embargos.', el: rail('news') }),
  },
  {
    id: 'fin', ok: true, last: true,
    when: (app) => isOpen(app, 'victory') && !!company(app).advisor?.picked,
    show: () => ({ title: 'Bon vent !', text: 'Tout l\'écran est ouvert. Votre conseiller vous dira la suite, une étape à la fois. L\'aide complète est dans le menu ☰.', el: shown($('#hud-menu')) }),
  },
];

// ---------- Affichage ----------
let target = null, current = null, lastRun = 0;
function ring(el) {
  if (target === el) return;
  target?.classList.remove('guide-target');
  target = el || null;
  target?.classList.add('guide-target');
}
function hide() { ring(null); hideCalm('guide'); current = null; }

function finish(app, early) {
  app.state.guide.on = false;
  if (early) app.state.guide.open.order = true; // « Tout montrer » : la jauge de l'ordre des mers aussi (ui/firstgame.js gaugeWaits)
  remember();
  hide();
  stepGates(app);
  app.refresh();
  if (early) toast('Tout l\'écran est ouvert. Le menu ☰ permet de reprendre la première partie guidée.', { timeout: 5000 });
}

// À chaque image (au plus toutes les 150 ms) : quoi ouvrir, quelle carte montrer.
export function guideTick(app) {
  const now = performance.now();
  if (now - lastRun < 150) return;
  lastRun = now;
  stepGates(app);
  const g = firstGame(app);
  if (!g) { if (current) hide(); return; }
  for (const s of STEPS) if (!g.done[s.id] && s.done?.(app)) g.done[s.id] = true;
  // Une fenêtre, une scène, la lettre du mois ou la boîte du conseiller parlent déjà : la carte attend.
  if ($('.dialog-wrap, .scene-wrap, .adv-box:not([hidden])') || app.sceneQueue?.length || calmKey()?.startsWith('letter')) { ring(null); hideCalm('guide'); return; }
  let pick = null, view = null;
  for (const s of STEPS) {
    if (g.done[s.id] || !s.when(app) || (s.info && current?.id !== s.id && app.state.t - (g.said ?? -1e9) < GAP)) continue;
    view = s.show(app);
    if (view) { pick = s; break; }
  }
  if (!pick) { if (current) hide(); return; }
  current = pick;
  const buttons = [...(view.buttons || [])];
  if (pick.ok) buttons.push({ label: pick.last ? 'Terminer' : 'Compris', kind: buttons.length ? '' : 'primary', on: () => { g.done[pick.id] = true; g.said = app.state.t; if (pick.last) finish(app, false); else hide(); } });
  showCalm('guide', `${pick.id}|${view.title}|${view.text}|${view.buttons?.length || 0}`, { face: guideFace(company(app).advisor?.picked ? company(app).advisor.id : 'petruta'), title: view.title, body: view.text, buttons });
  ring(view.el);
}

// Nouvelle partie guidée, ou reprise depuis le menu ☰.
export function startGuide(state) { state.guide = newGuide(state); }
export function toggleGuide(app, on) {
  const g = app.state.guide;
  if (!on) { if (g?.on) finish(app, true); return; }
  if (!g) { startGuide(app.state); app.state.guide.t0 = 0; } else g.on = true;
  stepGates(app);
  app.refresh();
}
