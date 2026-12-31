// Menu ☰ du jeu (bouton en haut à droite). Choix du propriétaire (2026-11-29) : des onglets en haut, comme les
// panneaux. Partie, Affichage, Scènes, Son, Aide ; la langue en bouton dans le coin, comme sur l'écran d'accueil.
// Scènes à part (choix du propriétaire, 2026-11-30) : chaque nouvelle scène qu'un joueur peut couper y ajoute sa touche (FILMS).
// Les réglages basculent sur place et le menu reste ouvert ; Sauvegarder, Charger, Exporter, Comment jouer et
// Menu principal ferment le menu, puis agissent. Un nouveau réglage : une ligne dans l'onglet qui lui va.
import { h, dialog, confirmBox, toast, money, pctOf } from './dom.js';
import { slideTabLine, animationsOn, setAnimationsOn } from './motion.js';
import { formatDate } from '../sim/util.js';
import { netWorth } from '../sim/core.js';
import { saveGame, exportFile } from './save.js';
import { savePicker, loadList } from './savelist.js';
import { scenesOn, setScenesOn, centerFilmsOn, setCenterFilmsOn, rivalScenesOn, setRivalScenesOn, crewUpsOn, setCrewUpsOn, helmScenesOn, setHelmScenesOn, brokerScenesOn, setBrokerScenesOn, worldScenesOn, setWorldScenesOn, hostileScenesOn, setHostileScenesOn, campaignScenesOn, setCampaignScenesOn, darkNewsOn, setDarkNewsOn, councilScenesOn, setCouncilScenesOn, depotScenesOn, setDepotScenesOn, hurricaneScenesOn, setHurricaneScenesOn, brawlScenesOn, setBrawlScenesOn, voteScenesOn, setVoteScenesOn } from './scenes.js';
import { choice, YES_NO } from './choice.js';
import { looksButton, pic, tiles } from './looks.js';
import { RATES, frameRate, setFrameRate } from './pace.js';
import { UI_SIZES, uiSize, setUiSize } from './scale.js';
import { toggleGuide } from './guide.js';
import { langToggle } from './screens.js';
import { saleReceiptOn, setSaleReceiptOn } from './salereceipt.js';
import { parcelPayOn, setParcelPayOn } from './parcelpay.js';

// Onglets : id, icône, nom. Le menu s'ouvre sur le premier. Affichage : 👁, dessiné en longue-vue dans la police
// d'icônes (ce que l'on voit à l'écran ; 🔭 est la formation avancée). Scènes : 🎬, le clap du générique.
const TABS = [['partie', '⚓', 'Partie'], ['affichage', '👁', 'Affichage'], ['scenes', '🎬', 'Scènes'], ['son', '🔊', 'Son'], ['aide', '📖', 'Aide']];
// Son : volume général, puis musique, ambiance et bruitages (à zéro, la piste est coupée).
const SOUND_ROWS = [['master', 'Général'], ['music', 'Musique'], ['ambience', 'Ambiance'], ['sfx', 'Bruitages']];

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

// Onglet Scènes. En haut, où jouent les films, en images (tools/looks/pictures.mjs) : sur le côté, la partie continue, au milieu,
// elle s'arrête, ou aucun. En dessous, lesquels : une touche par sujet, bleu marine quand son film joue ; éteinte, la nouvelle arrive en
// une ligne ou en notification (au survol). Sans film, ces touches n'ont plus d'effet : grisées.
const FILM_PLACES = [
  { v: 'side', name: 'Sur le côté', sub: 'La partie continue, sauf grands moments' },
  { v: 'center', name: 'Au milieu', sub: 'La partie s\'arrête' },
  { v: 'off', name: 'Aucun film', sub: 'Des nouvelles et des messages' },
];
const filmPlace = () => (!scenesOn() ? 'off' : centerFilmsOn() ? 'center' : 'side');
function setFilmPlace(v) { setScenesOn(v !== 'off'); if (v !== 'off') setCenterFilmsOn(v === 'center'); }
const NEWS = 'Éteint : une ligne de nouvelles', NOTE = 'Éteint : une notification';
const FILMS = [
  ['Votre flotte', [
    ['Points d\'équipage', NEWS, crewUpsOn, setCrewUpsOn], ['Capitaine à la barre', NOTE, helmScenesOn, setHelmScenesOn],
    ['Bagarres d\'équipage', NOTE, brawlScenesOn, setBrawlScenesOn], ['Alertes du courtier', NOTE, brokerScenesOn, setBrokerScenesOn],
  ]],
  ['Votre compagnie', [
    ['Offre de rachat', NOTE, hostileScenesOn, setHostileScenesOn], ['Vote des actionnaires', NOTE, voteScenesOn, setVoteScenesOn],
    ['Votre entrepôt', NOTE, depotScenesOn, setDepotScenesOn], ['Vos coups contre une rivale', NOTE, campaignScenesOn, setCampaignScenesOn],
    ['Suites de vos affaires noires', NOTE, darkNewsOn, setDarkNewsOn],
  ]],
  ['Le monde', [
    ['Événements du monde', NEWS, worldScenesOn, setWorldScenesOn], ['Navires des concurrents', NEWS, rivalScenesOn, setRivalScenesOn],
    ['Conseil maritime', NOTE, councilScenesOn, setCouncilScenesOn], ['Ouragans sur les ports', NOTE, hurricaneScenesOn, setHurricaneScenesOn],
  ]],
];
function filmKey([name, off, get, set]) {
  const key = h('button.chip', { type: 'button', title: off, onclick: () => { set(!get()); paint(); } }, name);
  const paint = () => { key.classList.toggle('active', get()); key.setAttribute('aria-pressed', get() ? 'true' : 'false'); };
  paint();
  return key;
}
function sceneRows() {
  const which = h('div.film-which', [h('h3', 'Films montrés'), ...FILMS.map(([group, films]) => h('div.film-group', { role: 'group', 'aria-label': group }, [h('span', group), h('div.chips', films.map(filmKey))]))]);
  const sync = () => { const off = !scenesOn(); which.classList.toggle('off', off); for (const b of which.querySelectorAll('button')) b.disabled = off; };
  sync();
  const places = tiles('Où jouent les films', 'film', FILM_PLACES.map((p) => ({ ...p, pic: pic('film', `film-${p.v}`), name: [h('b', p.name), h('small', p.sub)] })), (x) => x.v === filmPlace(), (x) => { setFilmPlace(x.v); sync(); });
  // Bilan du négoce à la vente (ui/salereceipt.js) : une fenêtre comme l'encaissement d'un contrat, ou la vente en un
  // clic d'avant. Pas un film : la ligne reste active sans films.
  const receipt = choice('Vente au négoce', [[true, 'bilan'], [false, 'en un clic']], saleReceiptOn, setSaleReceiptOn);
  // Colis caché ou cargaison noire livrés (ui/parcelpay.js) : le papier sans reçu ou l'enveloppe, ou le message d'avant.
  const discreet = choice('Paie discrète', [[true, 'en main propre'], [false, 'message']], parcelPayOn, setParcelPayOn);
  return [places, which, h('div.film-rest', [receipt, discreet])];
}

// Le contenu de chaque onglet. act(v) ferme le menu avec l'action v.
function panes(app, act) {
  const st = app.state.settings;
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
      looksButton(() => act('looks')), // tout ce qui ne change que l'image : le panneau « L'apparence du jeu »
      // Taille de l'interface : « Normale » suit la taille de l'écran (pensé pour 1920 × 1080), les autres l'ajustent.
      choice('Taille', UI_SIZES.map((s) => [s.id, s.label]), () => uiSize().id, setUiSize),
      choice('Animations', YES_NO, animationsOn, setAnimationsOn), // ne suit plus le réglage de Windows
      choice('Images par seconde', RATES, frameRate, setFrameRate), // 60 suffisent ici ; plus haut, un écran rapide glisse mieux et la machine chauffe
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
  const pages = Object.fromEntries(TABS.map(([id]) => [id, h('div.menu-pane', { role: 'tabpanel', 'data-pane': id, class: id === cur ? 'on' : '' }, content[id])]));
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
  else if (v === 'help' || v === 'looks') app.open(v);
  else if (v === 'title') { if (await confirmBox('Retour au menu principal ?', 'La partie est sauvegardée automatiquement.', 'Quitter')) app.toTitle(); }
  else if (v === 'resume') app.speed = wasSpeed;
}
