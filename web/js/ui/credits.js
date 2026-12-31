// Générique de fin, comme à la fin d'un film : les crédits défilent sur la chanson « Port d'attache »,
// et des extraits des scènes du jeu apparaissent çà et là, en fondu, dérivant lentement vers le haut.
// Pas de titre de scène (choix du propriétaire) : seuls les chiffres de la compagnie du joueur légendent
// quelques extraits. Joué après l'écran de victoire (et à la demande depuis l'accueil).
import { h, tonnes, num } from './dom.js';
import { SCENES } from './scenes.js';
import { skipperOf } from './bigfilm.js';
import { W, H, RES } from './pixel.js';
import { logoBadge } from './logos.js';
import { brandTitle, sealSVG } from './brand.js';
import { unlockTracks } from './profile.js';
import { reducedMotion } from './motion.js';

// L'auteur du jeu (nom choisi par lui pour le générique).
export const AUTHOR = 'Clement Gomes';

// Sections du générique : [titre, lignes]. Une ligne peut être [texte, détail en petit].
const SECTIONS = [
  ['Conception, règles du jeu et direction', [AUTHOR]],
  ['Développement', [['Claude (Anthropic)', 'programmation, illustrations, scènes animées, textes et équilibrage']]],
  ['Musique', [['Suno', 'toutes les chansons du jeu'], ['Chanson du générique', '« Port d\'attache »']]],
  ['Bruitages', [
    ['Pompe à carburant', '« basement water pump », freesound_community'],
    ['Cloche', '« opening bell », u_7xr5ffk4oq'],
    ['Caisse des achats', '« cash register open ding », universfield'],
    ['Signature d\'un prêt', '« signature », oxidvideos'],
    ['Tic-tac', '« clock ticking sound effect »'],
    ['Tasse vide', '« empty cup », freesound_community'],
    ['Strike au bowling', '« bowling strike », freesound_community'],
    ['Corbeau', '« crow », freesound_community'],
    ['Feu de papier', '« lighting a fire », freesound_community'],
    ['Compteuse de billets', '« 100 bank notes counted on loose note counter », arunangshubanerjee'],
    ['Harpe', '« harp transition music cue », freesound_community'],
    ['Monte-charge', '« freight elevator »'],
    ['Tableau des départs', '« split flap display », freesound_community'],
    ['Tableau de la liste noire', '« dark mystery intro »'],
    ['Projecteur', '« 8mm Film Camera », JamesMontour (Freesound)'],
    ['Bouton du QG stratégique', '« cassette recorder stop button mechanical click sound », arunangshubanerjee'],
    ['Boutons du panneau de commande', '« button click vintage sound fx », thepixelguymaker'],
    ['Médailles des victoires', '« toggle button on », milanwulf'],
    ['Interrupteur de la musique', '« click button », universfield'],
    ['Sas du QG stratégique', '« starwars_inspired_andor_interrogation_room_door_opening_and_closing_sound_06262025 », Artninja (freesound.org/s/813566), licence CC BY 4.0, extrait'],
    ['Voile', '« saildeploy », freesound_community'],
    ['Téléphone du gang', '« mobile phone nokia 8210 three ringtones », freesound_community'],
    ['Embouteillage', '« india street traffic horns voices calcutta 10 », freesound_community'],
    ['Combattants', '« pistol shot », mrfriends'],
    ['Spécialistes de l\'entretien', '« cleaning oven », freesound_community'],
    ['Mécaniciens experts', '« ratchet socket wrench tool », freesound_community'],
    ['Contrebandiers', '« creaking door 03 », universfield'],
    ['Logisticiens', '« crane », freesound_community'],
    ['Beaux parleurs', '« cat is purring », freesound_community'],
    ['Vieux briscards', '« zundholz und pfeife anstecken », « blowing_smoke_3 », freesound_community'],
    ['Feux d\'artifice', '« firework display », freesound_community'],
    ['Feux d\'artifice (explosions)', '« fireworks 08 », dragon-studio'],
    ['Foule du Trident', '« crowd cheer and applause », dragon-studio'],
    ['Père Noël', '« Ho Ho Ho, Merry Christmas! », Cloud-10 (Freesound) ; grelots : ElevenLabs'],
    ['Mouettes', '« seagulls », dammafra ; « seagulls in coastal village », jonathanslattermusic ; « seagull sound effect », u_up4clmd95a'],
    ['Tous sur Pixabay', 'la mer, les cornes et le reste sont synthétisés par le jeu'],
  ]],
  ['Carte', [['Natural Earth', 'domaine public, via world-atlas'], ['NASA Blue Marble', 'textures des styles de carte, domaine public'], ['NASA Black Marble', 'lumières des villes, via FreeTiler.com et NASA Earth Observatory'], ['GMTED2010 (USGS) et ETOPO1 (NOAA)', 'altitude, via Terrain Tiles'], ['Noms des pays', 'i18n-iso-countries']]],
  ['Polices', [['Stardos Stencil', 'logo, par Vernon Adams, SIL Open Font License'], ['Libre Baskerville', 'titres du jeu, SIL Open Font License'], ['Saira', 'texte du jeu, par Omnibus-Type, SIL Open Font License'], ['Manufacturing Consent', 'titre du journal, SIL Open Font License'], ['Tinos', 'texte du journal, par Steve Matteson, SIL Open Font License']]],
  ['Tests', ['Les testeurs insomniaques de la Galaxie']],
  ['', ['Aucun pétrolier n\'a été coulé pendant le tournage.', 'Toute ressemblance avec des armateurs existants serait purement fortuite.']],
];

// Les extraits : toutes les animations du jeu, chacune une fois. D'abord l'histoire de la compagnie
// (légendée avec ses chiffres), puis les autres scènes, sans légende, dans un ordre tiré au hasard.
const NOT_ALONE = new Set(['office', 'blacklist', 'trophy', 'grim', 'hostile', 'helmsman']); // dessinées avec les images d'une partie (bureau, trophée, méfait), ou la même que le film (l'homme à la barre)
function clipsFor(company) {
  const H_ = company?.hon || {};
  const clips = [], used = new Set();
  const add = (kind, caption, o = {}) => {
    if (!SCENES[kind] || used.has(kind)) return;
    used.add(kind);
    clips.push({ kind, caption: caption || '', o });
  };
  add('newbuild', H_.best?.fleet ? `Plus grande flotte : ${num(H_.best.fleet)} navires` : null, { variant: 'box' });
  add('storm', null, { force: 11 });
  add('harvest', H_.tons ? `Marchandises livrées : ${tonnes(H_.tons)}` : null);
  if (H_.repelled) add('repelled', `Attaques de pirates repoussées : ${num(H_.repelled)}`);
  add('thaw', company?.portsServed?.length ? `Ports desservis : ${num(company.portsServed.length)}` : null);
  if (H_.aid) add('charity', `Aides d'urgence livrées : ${num(H_.aid)}`);
  if (H_.best?.crew) add('crewxp', `Expérience des équipages : ${num(H_.best.crew)} points`);
  if (H_.parcels) add('paid', `Colis discrets livrés : ${num(H_.parcels)}`);
  const rest = Object.keys(SCENES).filter((k) => !used.has(k) && !NOT_ALONE.has(k));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const VARIANTS = { buyship: { variant: 'bulk' }, rivalship: { variant: 'tank' }, storm: { force: 11 }, vote: { variant: { style: 'balls', yes: true } } };
  for (const k of rest) add(k, null, VARIANTS[k] || {});
  return clips;
}

// creditsScreen(app, { company, header, onDone }) : company = la compagnie du joueur (légendes et
// couleur), header = une ligne sous le titre (la victoire), onDone = la suite (accueil, fin de partie).
export function creditsScreen(app, { company = null, header = null, onDone = () => {} } = {}) {
  const root = document.getElementById('screen');
  const color = company?.color || '#c4362c', captain = skipperOf(company);
  const reduced = reducedMotion();
  app.audio.setScene('credits'); // sa chanson passe même musique coupée (musicOn dans audio.js)
  unlockTracks(['credits']); // juke-box : débloqué même sans le son

  const line = (l) => (Array.isArray(l) ? h('div.cr-line', [h('span', l[0]), h('small', l[1])]) : h('div.cr-line', h('span', l)));
  const endCard = h('div.cr-end', [
    h('span.cr-anchor', { html: sealSVG(64) }),
    h('p.cr-thanks', 'Merci d\'avoir joué !'),
    h('p.cr-wind', 'Bon vent.'),
  ]);
  const roll = h('div.cr-roll', [
    h('div.cr-head', [
      brandTitle('h1'),
      company ? h('div.cr-company', [h('span.badge-wrap', { html: logoBadge(company.logo, company.color, 40) }), h('b', { 'data-no-tr': '' }, company.name)]) : null,
      header ? h('p.cr-tag', header) : null,
    ]),
    ...SECTIONS.map(([title, lines]) => h('section.cr-section', [title ? h('h3', title) : null, ...lines.map(line)])),
    endCard,
  ]);
  const viewport = h('div.cr-viewport', { class: reduced ? 'static' : '' }, roll);

  // Deux cadres d'extraits (un seul sur téléphone), qui changent de place à chaque scène.
  const frames = [0, 1].map((side) => {
    const S0 = SCENES.storm;
    const canvas = h('canvas.cr-canvas', { width: W * RES, height: H * RES, 'aria-hidden': 'true' });
    const caption = h('div.cr-caption');
    const el = h('figure.cr-frame', { class: side ? 'right' : 'left' }, [canvas, caption]);
    return { el, canvas, caption, g: canvas.getContext('2d'), clip: null, start: 0, scene: S0 };
  });
  const skip = h('button.btn.ghost.cr-skip', { onclick: () => done() }, 'Passer ⏭');
  const after = h('button.btn.primary.cr-after', { hidden: true, onclick: () => done() }, 'Continuer');
  root.className = 'screen end-credits';
  root.replaceChildren(viewport, ...frames.map((f) => f.el), skip, after);
  root.hidden = false;

  const clips = clipsFor(company);
  let next = 0, finished = false, raf = 0, anim = null;
  // Secondes : durée d'un extrait, pause entre deux, durée de chaque fondu. Pendant tout l'extrait, le cadre
  // monte de DRIFT pixels (le sens du défilé, en plus lent) ; immobile quand les animations sont coupées.
  const CLIP = 10, GAP = 1.2, FADE = 1.6, DRIFT = reduced ? 0 : 150;
  const ease = (x) => x * x * (3 - 2 * x);
  const place = (f) => {
    const narrow = innerWidth < 900;
    f.el.style.top = narrow ? '' : `${8 + Math.random() * 46}vh`;
  };
  const startClip = (f, now) => {
    if (!clips.length) return;
    f.clip = clips[next++ % clips.length];
    f.scene = SCENES[f.clip.kind];
    f.start = now;
    f.caption.textContent = f.clip.caption;
    f.caption.hidden = !f.clip.caption;
    place(f);
  };
  const t0 = performance.now();
  frames.forEach((f, i) => { f.start = t0 + i * (CLIP + GAP) * 500 - (CLIP + GAP) * 1000; }); // le second cadre démarre à mi-course
  const frame = (now) => {
    if (!root.contains(viewport)) return; // écran remplacé
    const single = innerWidth < 900;
    frames.forEach((f, i) => {
      if (single && i === 1) { f.el.style.setProperty('--fade', 0); return; }
      const age = (now - f.start) / 1000;
      if (age >= CLIP + GAP) { startClip(f, now); return; }
      // Fondu d'entrée, fondu de sortie, et une dérive continue de +DRIFT/2 à −DRIFT/2.
      const fade = f.clip && age < CLIP ? ease(Math.min(1, age / FADE, (CLIP - age) / FADE)) : 0;
      f.el.style.setProperty('--fade', fade.toFixed(3));
      f.el.style.setProperty('--drift', `${((single ? DRIFT * 0.4 : DRIFT) * (0.5 - Math.min(age, CLIP) / CLIP)).toFixed(1)}px`);
      if (!f.clip || age >= CLIP) return;
      try {
        f.g.setTransform(RES, 0, 0, RES, 0, 0); f.g.globalAlpha = 1; f.g.imageSmoothingEnabled = false;
        f.scene.draw(f.g, age, { color, captain, ...f.clip.o });
      } catch { f.clip = null; } // une scène qui ne se dessine pas sans contexte : on passe à la suivante
    });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  // Le défilé : du bas de l'écran jusqu'à la carte finale, qui reste au centre.
  const roll_ = () => {
    if (reduced) { after.hidden = false; return; }
    const vh = viewport.clientHeight;
    const stop = vh / 2 - (endCard.offsetTop + endCard.offsetHeight / 2);
    const dist = vh - stop;
    const ms = Math.max(60, Math.min(170, dist / 22)) * 1000; // calé à peu près sur la chanson
    anim = roll.animate([{ transform: `translateY(${vh}px)` }, { transform: `translateY(${stop}px)` }], { duration: ms, easing: 'linear', fill: 'forwards' });
    anim.onfinish = () => { finished = true; skip.hidden = true; after.hidden = false; };
  };
  requestAnimationFrame(roll_);

  // Espace : pause ; Échap : passer. Un clic sur le défilé le met aussi en pause.
  const toggle = () => { if (!anim || finished) return; if (anim.playState === 'paused') anim.play(); else anim.pause(); viewport.classList.toggle('paused', anim.playState === 'paused'); };
  viewport.addEventListener('click', toggle);
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); }
    else if (e.key === ' ') { e.preventDefault(); toggle(); }
  };
  document.addEventListener('keydown', onKey, true);
  let closed = false;
  function done() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    anim?.cancel();
    document.removeEventListener('keydown', onKey, true);
    if (!app.audio.settings.music) app.audio.setScene(null); // musique coupée : la chanson s'en va avec le générique (elle boucle, et tournerait sur les résultats)
    onDone();
  }
}
