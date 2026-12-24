// Menu ☰ du jeu (bouton en haut à droite). Choix du propriétaire (2026-11-29) : des onglets en haut, comme les
// panneaux. Partie, Affichage, Scènes, Son, Aide ; la langue en bouton dans le coin, comme sur l'écran d'accueil.
// Scènes à part (choix du propriétaire, 2026-11-30) : chaque nouvelle scène qu'un joueur peut couper y ajoute sa ligne.
// Les réglages basculent sur place et le menu reste ouvert ; Sauvegarder, Charger, Exporter, Comment jouer et
// Menu principal ferment le menu, puis agissent. Un nouveau réglage : une ligne dans l'onglet qui lui va.
import { h, dialog, confirmBox, toast, money, pctOf } from './dom.js';
import { slideTabLine, animationsOn, setAnimationsOn } from './motion.js';
import { formatDate } from '../sim/util.js';
import { netWorth } from '../sim/core.js';
import { saveGame, exportFile } from './save.js';
import { savePicker, loadList } from './savelist.js';
import { scenesOn, setScenesOn, rivalScenesOn, setRivalScenesOn, crewUpsOn, setCrewUpsOn, brokerScenesOn, setBrokerScenesOn, worldScenesOn, setWorldScenesOn, hostileScenesOn, setHostileScenesOn, campaignScenesOn, setCampaignScenesOn, darkNewsOn, setDarkNewsOn, councilScenesOn, setCouncilScenesOn, depotScenesOn, setDepotScenesOn, hurricaneScenesOn, setHurricaneScenesOn, brawlScenesOn, setBrawlScenesOn, voteScenesOn, setVoteScenesOn } from './scenes.js';
import { shipStyle, setShipStyle } from './pixelship.js';
import { faceStyle, setFaceStyle } from './portraits.js';
import { nightPicked, setNightShown } from './mapambient.js';
import { countryNamesOn, setCountryNamesOn } from './mapnames.js';
import { MAP_STYLES, pickedStyle, setMapStyle, styleChanged, seasonsOn, setSeasonsOn, canShowSeasons } from './mapstyle.js';
import { darkMode, setDarkMode } from './darkmode.js';
import { SEA_LOOKS, seaLook, setSeaLook, surfOn, setSurfOn } from './mapsea.js';
import { MAP_SHIP_VIEWS, mapShipView, setMapShipView } from './mapheading.js';
import { mapKey } from './maptiles.js';
import { UI_SIZES, uiSize, setUiSize } from './scale.js';
import { toggleGuide } from './guide.js';
import { langToggle } from './screens.js';
import { penOn, setPenOn } from './hudpen.js';
import { saleReceiptOn, setSaleReceiptOn } from './salereceipt.js';
import { parcelPayOn, setParcelPayOn } from './parcelpay.js';

// Onglets : id, icône, nom. Le menu s'ouvre sur le premier. Affichage : 👁, dessiné en longue-vue dans la police
// d'icônes (ce que l'on voit à l'écran ; 🔭 est l'équipage confirmé). Scènes : 🎬, le clap du générique.
const TABS = [['partie', '⚓', 'Partie'], ['affichage', '👁', 'Affichage'], ['scenes', '🎬', 'Scènes'], ['son', '🔊', 'Son'], ['aide', '📖', 'Aide']];
// Son : volume général, puis musique, ambiance et bruitages (à zéro, la piste est coupée).
const SOUND_ROWS = [['master', 'Général'], ['music', 'Musique'], ['ambience', 'Ambiance'], ['sfx', 'Bruitages']];
const YES_NO = [[true, 'oui'], [false, 'non']];

// Une ligne de réglage : son nom, puis le sélecteur à cases du jeu (.seg, comme « Joueur / Ordinateur » de la
// nouvelle partie ; la case choisie en bleu marine), qui bascule sur place.
// wide : les cases passent sous le nom et prennent toute la largeur (beaucoup de choix, comme le style de carte).
function choice(label, options, get, set, wide = false) {
  const seg = h('span.seg', { role: 'radiogroup', 'aria-label': label });
  const paint = () => seg.replaceChildren(...options.map(([value, text]) => h('button', {
    type: 'button', role: 'radio', class: value === get() ? 'active' : '', 'aria-checked': value === get() ? 'true' : 'false',
    onclick: () => { if (value !== get()) { set(value); paint(); } },
  }, text)));
  paint();
  return h('div.menu-row', { class: wide ? 'wide' : null }, [h('span.menu-label', label), seg]);
}

// Légende du style de carte choisi (pixel fin, papier découpé, politique : une couleur, un sens), sous son choix ;
// vide pour les autres styles. paint() la refait quand le style change.
function mapKeyBox() {
  const box = h('div.menu-key');
  box.paint = () => box.replaceChildren(...mapKey(darkMode() ? null : pickedStyle()).map(([color, label, hatch]) => h('span.menu-key-item', [
    h('span.menu-key-sw', { class: hatch ? 'hatch' : null, style: { backgroundColor: color } }), label,
  ])));
  box.paint();
  return box;
}

// Une piste du son : curseur et valeur ; aperçu (la cloche) au relâché pour le général et les bruitages.
function volume(audio, kind, label) {
  const out = h('span.vol-val', pctOf(audio.level(kind)));
  const slider = h('input.range', {
    type: 'range', min: 0, max: 100, step: 5, value: Math.round(audio.level(kind) * 100), 'aria-label': label,
    oninput: () => { audio.setLevel(kind, slider.value / 100); out.textContent = pctOf(audio.level(kind)); },
    onchange: () => { if (kind === 'sfx' || kind === 'master') audio.play('bell'); },
  });
  return h('div.menu-row', [h('span.menu-label', label), slider, out]);
}

// Onglet Scènes : Illustrations coupe toutes les scènes ; les lignes en dessous choisissent, scène par scène, entre
// la scène et une ligne discrète. Illustrations coupées, elles n'ont plus d'effet : grisées et inactives.
function sceneRows() {
  const rows = [
    // Événements du monde, grand gel et dégel : la scène, ou une ligne de nouvelles sans pause (seules vos scènes restent).
    choice('Événements du monde', [[true, 'scène'], [false, 'nouvelle']], worldScenesOn, setWorldScenesOn),
    // Un concurrent lance ou achète un navire : petite scène, ou une ligne de nouvelles (case de la scène).
    choice('Navires des concurrents', [[true, 'scène'], [false, 'nouvelle']], rivalScenesOn, setRivalScenesOn),
    // Un équipage gagne un point d'expérience : message animé, ou une ligne de nouvelles (case du message).
    choice('Points d\'équipage', [[true, 'scène'], [false, 'nouvelle']], crewUpsOn, setCrewUpsOn),
    // Le courtier trouve un navire de vos alertes : la scène du quai, ou la notification avec « Voir » (case de la scène).
    choice('Alertes du courtier', [[true, 'scène'], [false, 'notification']], brokerScenesOn, setBrokerScenesOn),
    // La première offre de rachat d'une rivale sur votre compagnie (une fois par partie) : la scène du bureau, ou la notification.
    choice('Offre de rachat', [[true, 'scène'], [false, 'notification']], hostileScenesOn, setHostileScenesOn),
    // Le vote des actionnaires sur une offre de rachat, la vôtre ou celle qui vise votre compagnie : le film, ou la notification.
    choice('Vote des actionnaires', [[true, 'scène'], [false, 'notification']], voteScenesOn, setVoteScenesOn),
    // Les suites d'une de vos affaires noires dans les nouvelles (combats, overdoses, drame en mer) : le film, ou la notification.
    choice('Suites de vos affaires noires', [[true, 'scène'], [false, 'notification']], darkNewsOn, setDarkNewsOn),
    // Un coup de « Frapper ses affaires » contre une rivale (sabotage, pirates, fonctionnaires, guerre des prix) : la scène, ou la notification.
    choice('Vos coups contre une rivale', [[true, 'scène'], [false, 'notification']], campaignScenesOn, setCampaignScenesOn),
    // Le conseil maritime : l'assemblée en scène (choisir la mesure, une mesure annoncée), ou la fenêtre simple et la notification.
    choice('Conseil maritime', [[true, 'scène'], [false, 'notification']], councilScenesOn, setCouncilScenesOn),
    // Votre entrepôt : ouverture, vol de nuit, marchandises abîmées (eau, feu, nuisibles), tempête ou incendie : le film, ou la notification.
    choice('Votre entrepôt', [[true, 'scène'], [false, 'notification']], depotScenesOn, setDepotScenesOn),
    // Ouragan sur un de vos ports (sim/hurricanes.js) : le film de la tempête sur le port, ou la notification.
    choice('Ouragans sur les ports', [[true, 'scène'], [false, 'notification']], hurricaneScenesOn, setHurricaneScenesOn),
    // Une bagarre d'équipage sur les quais contre un navire rival (sim/brawl.js) : le film, gagnée ou perdue, ou la notification.
    choice('Bagarres d\'équipage', [[true, 'scène'], [false, 'notification']], brawlScenesOn, setBrawlScenesOn),
  ];
  const sync = () => {
    for (const row of rows) {
      row.classList.toggle('off', !scenesOn());
      for (const b of row.querySelectorAll('button')) b.disabled = !scenesOn();
    }
  };
  sync();
  // Bilan du négoce à la vente (ui/salereceipt.js) : une fenêtre comme l'encaissement d'un contrat, ou la vente en un
  // clic d'avant. Pas une illustration : la ligne reste active quand les illustrations sont coupées.
  const receipt = choice('Vente au négoce', [[true, 'bilan'], [false, 'en un clic']], saleReceiptOn, setSaleReceiptOn);
  // Colis caché ou cargaison noire livrés (ui/parcelpay.js) : le papier sans reçu ou l'enveloppe, ou le message d'avant.
  const discreet = choice('Paie discrète', [[true, 'en main propre'], [false, 'message']], parcelPayOn, setParcelPayOn);
  return [choice('Illustrations', YES_NO, scenesOn, (v) => { setScenesOn(v); sync(); }), ...rows, receipt, discreet];
}

// Le contenu de chaque onglet. act(v) ferme le menu avec l'action v.
function panes(app, act) {
  const st = app.state.settings, key = mapKeyBox();
  const style = choice('Style de carte', MAP_STYLES, pickedStyle, (v) => { setMapStyle(v); app.map.dirty = true; key.paint(); wait(); }, true);
  // La neige suit le mois de la partie, sur les cinq styles qui la dessinent ; sur les autres, la ligne le dit et attend.
  const seasons = choice('Saisons', YES_NO, seasonsOn, (v) => { setSeasonsOn(v); app.map.dirty = true; });
  const why = h('span.small.muted', 'pas sur cette carte');
  seasons.firstChild.after(why);
  const night = choice('Nuit à l\'heure réelle', YES_NO, nightPicked, (v) => { setNightShown(v); app.map.dirty = true; });
  // En mode sombre, la carte de nuit prend la place du style choisi et il fait nuit partout : ces deux lignes attendent.
  const hold = (row, off) => { row.classList.toggle('off', off); for (const b of row.querySelectorAll('button')) b.disabled = off; };
  const wait = () => { hold(style, darkMode()); hold(night, darkMode()); hold(seasons, !canShowSeasons()); why.hidden = canShowSeasons(); };
  wait();
  return {
    partie: [
      h('div.menu-btns', [
        st.hardcore ? null : h('button.btn', { onclick: () => act('save') }, 'Sauvegarder'),
        h('button.btn', { onclick: () => act('load') }, 'Charger'),
        app.canImport && !st.hardcore ? h('button.btn', { title: 'Exporter la partie dans un fichier', onclick: () => act('export') }, 'Exporter') : null,
      ]),
      // Issues définitives : ni sauvegarde manuelle ni export, et on dit pourquoi.
      st.hardcore ? h('div.small.muted', 'Issues définitives : la partie s\'enregistre seule dès que quelque chose arrive, sans autre sauvegarde ni export.') : null,
      choice('Pause auto', YES_NO, () => !!st.autoPause, (v) => { st.autoPause = v; }),
      choice('Lettres et résumés', YES_NO, () => !st.noLetter, (v) => { st.noLetter = !v; }),
      choice('Colis proposés', YES_NO, () => !st.noParcelOffers, (v) => { st.noParcelOffers = !v; }),
    ],
    affichage: [
      // Taille de l'interface : « Normale » suit la taille de l'écran (pensé pour 1920 × 1080), les autres l'ajustent.
      choice('Taille', UI_SIZES.map((s) => [s.id, s.label]), () => uiSize().id, setUiSize),
      choice('Animations', YES_NO, animationsOn, setAnimationsOn), // ne suit plus le réglage de Windows
      choice('Plume et papier en haut', YES_NO, penOn, setPenOn), // la trésorerie à l'encre et ce qui vient (ui/hudpen.js)
      choice('Navires', [['fine', 'Pixels fins'], ['chunky', 'Gros pixels']], shipStyle, setShipStyle),
      choice('Portraits', [['comic', 'Bande dessinée'], ['tattoo', 'Tatouage de marin'], ['fine', 'Anime'], ['chunky', 'Anime, gros pixels']], faceStyle, setFaceStyle), // ui/portraits.js
      // Navires en mer : de profil, ou tournés vers leur cap (ui/mapheading.js) ; à quai, une étiquette au bout du
      // nom du port (ui/map.js), quelle que soit la vue.
      choice('Navires sur la carte', MAP_SHIP_VIEWS, mapShipView, setMapShipView),
      // Style de carte (ui/mapstyle.js) et nuit à l'heure de l'ordinateur (ui/mapambient.js) ; le fond est redessiné.
      style, key, seasons, night,
      // La mer (ui/mapsea.js) : comment elle bouge, et l'écume des côtes ; la carte suit à l'image suivante.
      choice('Mer', SEA_LOOKS, seaLook, setSeaLook, true),
      choice('Écume sur les côtes', YES_NO, surfOn, setSurfOn),
      // Noms des pays (ui/mapnames.js) : éteints au départ.
      choice('Noms des pays', YES_NO, countryNamesOn, (v) => { setCountryNamesOn(v); app.map.dirty = true; }),
      // Mode sombre (ui/darkmode.js) : la carte de nuit et les panneaux foncés.
      choice('Mode sombre', YES_NO, darkMode, (v) => { setDarkMode(v); styleChanged(); app.map.dirty = true; key.paint(); wait(); }),
    ],
    scenes: sceneRows(),
    son: SOUND_ROWS.map(([kind, label]) => volume(app.audio, kind, label)),
    aide: [
      h('div.menu-btns', [h('button.btn', { onclick: () => act('help') }, 'Comment jouer')]),
      choice('Première partie guidée', [[true, 'Oui, guidez-moi'], [false, 'Tout montrer']], () => !!app.state.guide?.on, (v) => toggleGuide(app, v)),
    ],
  };
}

// Le corps du menu : en-tête (titre, langue, date et valeur nette), onglets, puis les pages empilées. Les pages
// cachées gardent leur place (visibility) : la boîte prend la hauteur de la plus grande et ne saute pas d'un onglet à
// l'autre.
function menuBody(app, close) {
  const content = panes(app, close);
  let cur = TABS[0][0];
  const pages = Object.fromEntries(TABS.map(([id]) => [id, h('div.menu-pane', { role: 'tabpanel', class: id === cur ? 'on' : '' }, content[id])]));
  const tabs = h('div.tabs.menu-tabs', { role: 'tablist' }, TABS.map(([id, icon, label]) => h('button.tab', {
    type: 'button', 'data-tab': id, role: 'tab', class: id === cur ? 'active' : '', 'aria-selected': id === cur ? 'true' : 'false',
    onclick: () => show(id),
  }, [h('span.menu-tab-icon', { 'aria-hidden': 'true' }, icon), label])));
  function show(id) {
    if (id === cur) return;
    const prev = cur;
    cur = id;
    for (const b of tabs.children) { const on = b.dataset.tab === id; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }
    for (const [k, page] of Object.entries(pages)) page.classList.toggle('on', k === id);
    slideTabLine(tabs, prev, id);
  }
  return h('div.menu-body', [
    h('div.menu-head', [h('h2', 'Menu'), langToggle()]),
    h('p.menu-sub', `${formatDate(app.state.t)} · ${app.company().name} · valeur nette ${money(netWorth(app.state, app.ui.activeCompany))}`),
    tabs,
    h('div.menu-panes', Object.values(pages)),
  ]);
}

export async function gameMenu(app) {
  const wasSpeed = app.speed;
  app.speed = 0;
  const v = await dialog({
    cls: 'game-menu',
    body: (close) => menuBody(app, close),
    buttons: [{ label: 'Menu principal', value: 'title', kind: 'ghost' }, { label: 'Reprendre', value: 'resume', kind: 'primary' }],
  });
  if ((v === 'save' || v === 'export') && app.state.settings.hardcore) app.speed = wasSpeed; // issues définitives : pas de copie
  else if (v === 'save') {
    // Nom choisi par le joueur, dix emplacements (ui/savelist.js). Échec = stockage plein : l'ancienne sauvegarde reste.
    const got = await savePicker(app.state);
    if (got && saveGame(app.state, got.slot, got.name)) toast(got.name ? `Partie sauvegardée : ${got.name}.` : `Partie sauvegardée (emplacement ${got.slot}).`, { timeout: 3000 });
    else if (got) toast('Échec de la sauvegarde (stockage plein ?) : supprimez une ancienne sauvegarde dans Charger, ou exportez la partie.', { kind: 'bad', timeout: 0 });
  } else if (v === 'load') {
    const slot = await dialog({ title: 'Charger', cls: 'save-dialog', body: (close) => loadList(close), buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }] });
    if (slot && (await confirmBox('Charger cette partie ?', 'La partie en cours non sauvegardée sera perdue.', 'Charger'))) app.loadSlot(slot);
  } else if (v === 'export') exportFile(app.state);
  else if (v === 'help') app.open('help');
  else if (v === 'title') { if (await confirmBox('Retour au menu principal ?', 'La partie est sauvegardée automatiquement.', 'Quitter')) app.toTitle(); }
  else if (v === 'resume') app.speed = wasSpeed;
}
