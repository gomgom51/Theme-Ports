// Écrans plein écran : accueil, nouvelle partie (choix du port d'attache), fin de partie.
import { homeTag, homeBonusBox } from './homebonus.js';
import { getLang, setLang, registerNames, tr } from '../i18n.js';
import { PORTS, PORT_IDS, FLAGS, draftParts, PORT_REGIONS, STARTER_PORTS } from '../data/ports.js';
import { companyNameFor } from '../data/names.js';
import { refusedName, brandFor } from '../data/eggs.js';
import { HOLDS, GOODS } from '../data/goods.js';
import { COMPANY_COLORS, COMPANY_LOGOS, DEFAULT_YEARS, DIFFICULTIES, DURATIONS, ranking } from '../sim/game.js';
import { START_TRUST, startVirtue } from '../sim/core.js';
import { VICTORY_KINDS, VICTORY_INFO } from '../sim/victory.js';
import { LOGOS, LOGO_IDS, COLORS, logoBadge, initialLogo, isInitialLogo } from './logos.js';
import { guideDefault } from './guide.js';
import { CAPTAIN_MOODS } from './captains.js';
import { companyFigure } from './figures.js';
import { flagEl } from './flags.js';
import { yearOf } from '../sim/util.js';
import { fuelPrice } from '../sim/economy.js';
import { gradeEl } from './grade.js';
import { LEADER_ROSTER, LEADER_IDS } from '../data/leaders.js';
import { castLeaders, leaderHome } from '../sim/leaders.js';
import { leaderLine } from './leaders.js';
// Ports d'attache possibles : pas les ports saisonniers (on ne démarre pas dans les glaces).
// Tous les ports, saisonniers compris (premiers navires au port ouvert le plus proche : sim/home.js).
const HOME_PORTS = [...PORT_IDS];
import { h, money, num1, pct, lineChart } from './dom.js';
import { listSaves, latestAuto } from './save.js';
import { loadList } from './savelist.js';
import { creditsScreen } from './credits.js';
import { creditsUnlocked } from './profile.js';
import { brandTitle } from './brand.js';
import { playEndFilm } from './endfilms.js';
import { openChronicle } from './chronicle.js';
import { showSunset, dockSunset } from './sunsetback.js';

// Noms fictifs qui font un clin d'œil à de grands armateurs (Marseille, Hambourg, Taïwan, Genève)
// sans reprendre leur nom.
const DEFAULT_NAMES = {
  fr: ['Bonne Mère Armement', 'Alster-Lloyd', 'Everbloom Marine', 'Léman Shipping'],
  en: ['Safe Harbour Shipping', 'Alster-Lloyd', 'Everbloom Marine', 'Lake Geneva Shipping'],
};
const defaultNames = () => DEFAULT_NAMES[getLang()];
registerNames(Object.values(DEFAULT_NAMES).flat()); // des noms propres : jamais traduits
registerNames(LEADER_IDS.flatMap((id) => [LEADER_ROSTER[id].name, LEADER_ROSTER[id].company])); // les dirigeants et leurs compagnies
const leaderCompany = (id) => tr(LEADER_ROSTER[id].company); // « Golden Sabre Holding » en anglais (i18n.js, RENAMED)
// Le dirigeant d'une compagnie de l'ordinateur (data/leaders.js) : au hasard, ou choisi (choix du propriétaire 2026-12-18 :
// « des compagnies tirées au hasard à chaque partie, et le choix laissé aux joueurs »). Un dirigeant par siège.
function leaderPick(cfg, s, i, render) {
  const others = new Set(cfg.slots.filter((o, j) => j !== i && o.kind === 'ai').map((o) => o.leader).filter((x) => x && x !== 'random'));
  const cur = s.leader && !others.has(s.leader) ? s.leader : 'random';
  return h('select.input.leader-pick', { 'aria-label': `Dirigeant de la compagnie ${i + 1}`, onchange: (e) => {
    s.leader = e.target.value;
    if (isInitialLogo(s.logo)) s.logo = initialLogo(LEADER_ROSTER[s.leader] ? leaderCompany(s.leader) : s.name); // l'initiale suit la compagnie
    render();
  } }, [
    h('option', { value: 'random', selected: cur === 'random' }, 'Dirigeant au hasard'),
    ...LEADER_IDS.map((id) => h('option', { value: id, selected: cur === id, disabled: others.has(id) }, `${LEADER_ROSTER[id].name} · ${leaderCompany(id)}`)),
  ]);
}
// Sous le siège : qui c'est (ui/leaders.js leaderLine), ou un mot si le dirigeant sera tiré au sort.
function leaderCard(cfg, s, i) {
  const others = new Set(cfg.slots.filter((o, j) => j !== i && o.kind === 'ai').map((o) => o.leader));
  const id = s.leader && s.leader !== 'random' && !others.has(s.leader) ? s.leader : null;
  return id ? h('div.slot-leader', [leaderLine(id, 64)]) : h('div.slot-note.small.muted', 'Un dirigeant de l\'ordinateur, tiré au sort au départ.');
}
const REPAIR = ['aucun', 'petit (70 % max)', 'complet', 'grand chantier'];

function screen(cls, children) {
  const root = document.getElementById('screen');
  root.className = 'screen ' + cls;
  root.replaceChildren(...[].concat(children));
  root.hidden = false;
  showSunset(); // le couchant derrière la carte, sauf pour choisir son port
  return root;
}
export function hideScreen() {
  dockSunset();
  const root = document.getElementById('screen');
  root.hidden = true;
  root.replaceChildren();
}

// ---------- Accueil ----------
// Le navigateur n'autorise le son qu'après un premier clic : tant qu'il n'a pas
// démarré, le bouton invite à l'activer, et ce premier clic ne le coupe pas.
function soundToggle(app) {
  const a = app.audio;
  const on = () => a.settings.ambience || a.settings.sfx || a.settings.music;
  const label = () => (!on() ? '🔇 Son coupé' : a.unlocked ? '🔊 Son activé' : '🔈 Activer le son');
  const btn = h('button.sound-toggle', {
    title: 'Son', 'aria-label': 'Activer ou couper le son',
    onclick: (e) => {
      e.stopPropagation();
      // Ce clic vient de débloquer le son : il l'active, il ne doit pas aussi le couper.
      const unlockingClick = !!a.unlockTarget && btn.contains(a.unlockTarget);
      a.unlockTarget = null;
      if (!(unlockingClick && on())) {
        const v = !on();
        a.setAmbience(v); a.setSfx(v); a.setMusic(v);
      }
      btn.textContent = label();
    },
  }, label());
  btn.refresh = () => { btn.textContent = label(); };
  return btn;
}

// Bouton de langue : affiche la langue vers laquelle il bascule, dans cette langue (écran d'accueil, menu ☰).
export function langToggle() {
  const label = () => (getLang() === 'fr' ? '🌐 English' : '🌐 Français');
  const btn = h('button.lang-toggle', {
    'data-no-tr': '', title: 'Language / Langue',
    onclick: (e) => { e.stopPropagation(); setLang(getLang() === 'fr' ? 'en' : 'fr'); btn.textContent = label(); },
  }, label());
  return btn;
}

export function titleScreen(app) {
  const saves = listSaves();
  const cont = latestAuto(); // la plus récente : partie ordinaire ou aux issues définitives
  const toggle = soundToggle(app);
  app.audio.onUnlock = () => toggle.refresh();
  screen('title', h('div.title-card', [
    langToggle(),
    toggle,
    brandTitle('h1.logo'),
    h('div.title-buttons', [
      cont ? h('button.btn.primary.big', { onclick: () => app.loadSlot(cont) }, 'Continuer') : null,
      h('button.btn.big', { class: cont ? '' : 'primary', onclick: () => setupScreen(app) }, 'Nouvelle partie'),
      saves.length ? h('button.btn.big.ghost', { onclick: () => loadScreen(app) }, 'Charger une partie') : null,
      app.canImport ? h('button.btn.big.ghost', { onclick: () => app.importSave() }, 'Importer un fichier') : null,
    ]),
    // Le générique ne se revoit qu'après une première partie terminée (profile.js).
    creditsUnlocked() ? h('button.link-btn.credits', { onclick: () => creditsScreen(app, { onDone: () => { app.audio.setScene('title'); titleScreen(app); } }) }, '🎬 Générique et crédits') : null,
  ]));
}

// Les sauvegardes, avec leur nom (ui/savelist.js) ; supprimer la dernière ramène à l'accueil.
export function loadScreen(app) {
  screen('title', h('div.title-card.wide', [
    h('h2', 'Charger une partie'),
    loadList((slot) => app.loadSlot(slot), { onEmpty: () => titleScreen(app) }),
    h('button.btn.ghost', { onclick: () => titleScreen(app) }, '← Retour'),
  ]));
}

// Les huit humeurs du capitaine, par quatre : une rangée sur un grand écran, deux sinon.
function moodGrid(s, render) {
  const option = ([mood, name]) => h('button.mood-option', {
    class: mood === s.mood ? 'active' : '', type: 'button', title: name, 'aria-label': name, 'aria-pressed': mood === s.mood ? 'true' : 'false',
    onclick: () => { s.mood = mood; render(); },
  }, companyFigure({ human: true, mood, color: s.color, logo: s.logo }, 72));
  const all = Object.entries(CAPTAIN_MOODS);
  return h('div.mood-grid', { role: 'group', 'aria-label': 'Votre capitaine' }, [all.slice(0, 4), all.slice(4)].map((four) => h('div.mood-four', four.map(option))));
}

// ---------- Nouvelle partie ----------
export function setupScreen(app) {
  const cfg = app.setupCfg || (app.setupCfg = {
    duration: DEFAULT_YEARS, difficulty: 'normal', autoPause: true, guide: guideDefault(), hardcore: false,
    victories: { domination: true, reputation: true, legend: true, shadow: true },
    slots: defaultNames().map((name, i) => ({ name, kind: i === 0 ? 'human' : i < 3 ? 'ai' : 'none', color: COMPANY_COLORS[i], logo: COMPANY_LOGOS[i], mood: Object.keys(CAPTAIN_MOODS)[i], open: i === 0 })),
  });
  const render = () => {
    const humans = cfg.slots.filter((s) => s.kind === 'human').length;
    const active = cfg.slots.filter((s) => s.kind !== 'none').length;
    screen('setup', h('div.setup-card', [
      h('h2', 'Nouvelle partie'),
      // Première partie (choix du propriétaire, 2026-12-22) : l'écran s'ouvre au fil du jeu, Petruța montre les gestes.
      h('div.field', [
        h('div.field-label', 'Est-ce votre première partie ?'),
        h('div.seg', [[true, 'Oui, guidez-moi'], [false, 'Non, montrez-moi tout']].map(([v, label]) => h('button', { type: 'button', class: cfg.guide === v ? 'active' : '', 'aria-pressed': cfg.guide === v ? 'true' : 'false', onclick: () => { cfg.guide = v; render(); } }, label))),
        h('div.small.muted', cfg.guide ? 'L\'écran commence presque vide et s\'ouvre au fil du jeu, chaque chose le jour où elle sert.' : 'Tout est à l\'écran dès le premier jour.'),
      ]),
      // Un seul choix possible (durée, difficulté, sorte de compagnie) : la barre segmentée du menu ☰ ; plusieurs (les
      // victoires) : des pastilles à cocher (revue des boutons, 2026-12-07).
      h('div.field', [h('div.field-label', 'Durée'), h('div.seg', DURATIONS.map((d) => h('button', { type: 'button', class: cfg.duration === d.years ? 'active' : '', 'aria-pressed': cfg.duration === d.years ? 'true' : 'false', onclick: () => { cfg.duration = d.years; render(); } }, d.label)))]),
      h('div.field', [
        h('div.field-label', 'Conditions de victoire'),
        h('div.chips', VICTORY_KINDS.map((k) => h('button.chip.vic-pick', { 'data-vic': k, class: cfg.victories[k] ? 'active' : '', 'aria-pressed': cfg.victories[k] ? 'true' : 'false', title: VICTORY_INFO[k].text, onclick: () => { cfg.victories[k] = !cfg.victories[k]; render(); } }, `${VICTORY_INFO[k].icon} ${VICTORY_INFO[k].name}`))),
        h('div.small.muted', cfg.duration ? 'Si personne ne gagne avant la fin du temps imparti, la plus grande valeur nette l\'emporte.' : 'Sans limite de temps : seule une victoire termine la partie.'),
      ]),
      h('div.field', [
        h('div.field-label', 'Difficulté'),
        h('div.seg', Object.entries(DIFFICULTIES).map(([k, d]) => h('button', { type: 'button', class: cfg.difficulty === k ? 'active' : '', 'aria-pressed': cfg.difficulty === k ? 'true' : 'false', onclick: () => { cfg.difficulty = k; render(); } }, d.label))),
        h('div.small.muted', DIFFICULTIES[cfg.difficulty].text),
      ]),
      h('div.field', [
        h('div.field-label', 'Compagnies (joueurs sur cet appareil ou ordinateur)'),
        h('div.slots', cfg.slots.map((s, i) => {
          const taken = new Set(cfg.slots.filter((o, j) => j !== i && o.kind !== 'none').map((o) => o.color));
          // L'emblème « initiale » suit le nom de la compagnie pendant qu'on le tape.
          const pick = h('button.logo-option.active', { title: 'Choisir l\'emblème et la couleur', 'aria-label': 'Emblème et couleur', disabled: s.kind === 'none', onclick: () => { s.open = !s.open; render(); }, html: logoBadge(s.logo, s.color, 52) });
          const initial = h('button.logo-option', {
            class: isInitialLogo(s.logo) ? 'active' : '', title: 'Initiale', 'aria-label': 'Initiale',
            onclick: () => { s.logo = initialLogo(s.name); render(); }, html: logoBadge(initialLogo(s.name), s.color, 44),
          });
          // Nom refusé (data/eggs.js, refusedName) : le champ tremble, le nom repart, le mot du refus s'affiche dessous.
          const refused = h('div.slot-note.small.warn-text', { hidden: true, role: 'status' });
          // Nom qui impose une marque (brandFor) : Ferrari ne court qu'en rouge, Warhammer porte le marteau.
          const brand = brandFor(s.name);
          return h('div.slot', { class: s.kind === 'none' ? 'off' : '' }, [
            pick,
            s.kind === 'ai' ? leaderPick(cfg, s, i, render) : h('input.input', { value: s.name, maxlength: 28, disabled: s.kind === 'none', 'aria-label': `Nom de la compagnie ${i + 1}`, oninput: (e) => {
              const why = refusedName(e.target.value);
              refused.hidden = !why;
              if (why) {
                refused.textContent = why;
                e.target.value = defaultNames()[i];
                e.target.classList.remove('refused');
                void e.target.offsetWidth; // relance l'animation à chaque refus
                e.target.classList.add('refused');
                app.audio.play('nofuel'); // la tasse vide : pas les moyens
                // Le temps du tremblement, le champ n'écoute plus : la fin du mot tapé (« Lego|s ») ne s'ajoute pas au nom rendu.
                const field = e.target;
                field.readOnly = true;
                setTimeout(() => { field.readOnly = false; }, 600);
              }
              const before = brandFor(s.name);
              s.name = e.target.value;
              if (brandFor(s.name) !== before) { applyBrand(i, before); return; }
              if (isInitialLogo(s.logo)) { s.logo = initialLogo(s.name); pick.innerHTML = logoBadge(s.logo, s.color, 52); }
              initial.innerHTML = logoBadge(initialLogo(s.name), s.color, 44);
            } }),
            h('div.seg', [['human', 'Joueur'], ['ai', 'Ordinateur'], ['none', 'Aucune']].map(([k, label]) => h('button', {
              class: s.kind === k ? 'active' : '',
              disabled: (k === 'none' && i === 0),
              onclick: () => { s.kind = k; render(); },
            }, label))),
            refused,
            s.kind === 'ai' ? leaderCard(cfg, s, i) : h('div.slot-note.small.muted', { hidden: !brand }, brand?.line || ''),
            h('div.slot-identity', { hidden: !s.open || s.kind === 'none' }, [
              h('div.logo-grid', [...LOGO_IDS, ...(brand?.logo ? [brand.logo] : [])].map((id) => h('button.logo-option', {
                class: id === s.logo ? 'active' : '', title: LOGOS[id].name, 'aria-label': LOGOS[id].name,
                onclick: () => { s.logo = id; render(); }, html: logoBadge(id, s.color, 44),
              })).concat(initial)),
              h('div.color-grid', COLORS.map((c) => h('button.color-option', {
                class: c.id === s.color ? 'active' : '', title: c.name, 'aria-label': c.name,
                disabled: taken.has(c.id) || (brand?.color === s.color && c.id !== s.color),
                onclick: () => { s.color = c.id; render(); },
              }, h('span', { style: { background: c.id } })))),
              // Votre capitaine (choix du propriétaire, 2026-12-22) : le même homme, huit humeurs, à votre emblème et votre couleur.
              s.open && s.kind === 'human' ? moodGrid(s, render) : null,
            ]),
          ]);
        })),
        h('div.small.muted', 'Touchez l\'emblème d\'une compagnie pour changer son logo, sa couleur et l\'humeur de son capitaine.'),
        humans === 0 ? h('div.small.warn-text', 'Il faut au moins une compagnie « Joueur ».') : null,
      ]),
      h('label.check', [h('input', { type: 'checkbox', checked: cfg.autoPause, onchange: (e) => { cfg.autoPause = e.target.checked; } }), ' Mettre le jeu en pause quand un navire attend des ordres']),
      // Issues définitives (choix du propriétaire, 2026-12-05) : optionnel, annoncé et expliqué avant de commencer.
      h('label.check', [h('input', { type: 'checkbox', checked: cfg.hardcore, onchange: (e) => { cfg.hardcore = e.target.checked; render(); } }), ' Issues définitives : un coup dur ne s\'efface pas en rechargeant']),
      cfg.hardcore ? h('div.small.muted.check-note', 'Une seule sauvegarde, écrite dès que quelque chose arrive : pas de sauvegarde manuelle ni d\'export pour cette partie. Avarie, amende ou naufrage restent arrivés. Choisi maintenant, pour toute la partie.') : null,
      h('div.setup-buttons', [
        h('button.btn.ghost', { onclick: () => titleScreen(app) }, '← Retour'),
        h('button.btn.primary', { disabled: humans === 0 || active === 0, onclick: () => choosePorts(app, cfg, 0) }, 'Choisir les ports d\'attache →'),
      ]),
    ]));
  };
  // La marque d'un nom vient d'apparaître ou de disparaître : couleur imposée (échangée avec la compagnie qui la portait,
  // sauf si elle porte la même marque), emblème imposé puis rendu ; l'écran se redessine, le curseur reste dans le champ.
  const applyBrand = (i, before) => {
    const s = cfg.slots[i], brand = brandFor(s.name);
    if (brand?.color && s.color !== brand.color) {
      const holder = cfg.slots.find((o, j) => j !== i && o.kind !== 'none' && o.color === brand.color);
      if (!holder || brandFor(holder.name)?.color !== brand.color) { if (holder) holder.color = s.color; s.color = brand.color; }
    }
    if (brand?.logo && s.logo !== brand.logo) { s.logoBefore = s.logo; s.logo = brand.logo; }
    if (before?.logo && brand?.logo !== before.logo && s.logo === before.logo) s.logo = s.logoBefore || COMPANY_LOGOS[i] || 'ancre';
    render();
    const input = document.querySelectorAll('.slot .input')[i];
    if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  };
  render();
}

function choosePorts(app, cfg, index) {
  const humans = cfg.slots.filter((s) => s.kind === 'human');
  if (index >= humans.length) { startFromSetup(app, cfg); return; }
  const slot = humans[index];
  const taken = humans.slice(0, index).map((s) => s.port);
  let sel = slot.port && !taken.includes(slot.port) && HOME_PORTS.includes(slot.port) ? slot.port : HOME_PORTS.find((p) => !taken.includes(p));
  // Liste repliée (choix du propriétaire) : les bons premiers ports ouverts en tête, puis continents → régions → ports.
  const open = new Set();
  let toSel = true; // ramener le port choisi en vue (pas quand on déplie un continent)
  const portRow = (p) => h('button.row.selectable', {
    class: (p === sel ? 'selected ' : '') + (taken.includes(p) ? 'disabled' : ''),
    disabled: taken.includes(p),
    onclick: () => { sel = p; toSel = true; render(); },
  }, [flagEl(PORTS[p].flag, FLAGS[PORTS[p].flag].name), h('span.grow', PORTS[p].name), homeTag(p)]);
  const fold = (key, label, ports, depth, body) => {
    const isOpen = open.has(key);
    return [h('button.port-fold', {
      class: `d${depth}${isOpen ? ' open' : ''}${ports.includes(sel) ? ' has-sel' : ''}`, 'aria-expanded': isOpen ? 'true' : 'false',
      onclick: () => { if (isOpen) open.delete(key); else open.add(key); toSel = false; render(); },
    }, [h('span.fold-arrow', '▾'), h('span.grow', label), h('span.fold-count', String(ports.length))]), isOpen ? body() : null];
  };
  // Tout déplier : chaque continent et chaque région (un continent d'une seule région n'en a pas).
  const foldKeys = PORT_REGIONS.flatMap(([cont, regions]) => [cont, ...(regions.length > 1 ? regions.map(([reg]) => `${cont}/${reg}`) : [])]);
  const regionTree = () => PORT_REGIONS.flatMap(([cont, regions]) => fold(cont, cont, regions.flatMap(([, ps]) => ps), 0, () => h('div.fold-body',
    regions.length === 1 ? h('div.list.compact', regions[0][1].map(portRow))
      : regions.flatMap(([reg, ps]) => fold(`${cont}/${reg}`, reg, ps, 1, () => h('div.fold-body', h('div.list.compact', ps.map(portRow))))))));
  const render = () => {
    const P = PORTS[sel], F = FLAGS[P.flag];
    const keep = document.querySelector('.port-list')?.scrollTop;
    app.map.highlightPorts = new Set([sel]);
    app.map.centerOn(P.lon, P.lat, Math.max(app.map.minScale, 2.4));
    const virtue = startVirtue(P.flag);
    screen('setup ports', h('div.port-choice', [
      h('div.port-list', [
        h('h2', [h('span.badge-wrap', { html: logoBadge(slot.logo, slot.color, 40) }), ` ${slot.name || 'Compagnie'} : port d'attache`]),
        h('div.port-group', 'Pour débuter'),
        h('div.list.compact', STARTER_PORTS.map(portRow)),
        h('div.port-group.with-toggle', [h('span', 'Tous les ports'), h('button.btn.ghost.small.fold-all', {
          onclick: () => { if (open.size) open.clear(); else for (const k of foldKeys) open.add(k); toSel = false; render(); },
        }, open.size ? 'Tout replier' : 'Tout déplier')]),
        ...regionTree(),
      ]),
      h('div.port-detail', [
        h('h2', [flagEl(P.flag, F.name), P.name]),
        h('p.blurb', P.blurb),
        STARTER_PORTS.includes(sel) ? h('p.easy-line', 'Bon premier port pour apprendre.') : null,
        homeBonusBox(sel), // avantage du port d'attache, avant le choix (règle n° 1)
        h('h3', `Pavillon : ${F.name}`),
        // Trois échelles plutôt que cinq chiffres (plus de barres = mieux), les chiffres au survol.
        h('div.flag-scales', [
          flagScale('Charges légères', 1 + 4 * (0.5 * (1 - F.tax / 0.21) + 0.5 * (1 - (F.crew - 0.8) / 0.625)), `Impôt sur les bénéfices ${pct(F.tax * 100)} · salaires des équipages × ${num1(F.crew)}`),
          flagScale('Prêts bon marché', 1 + 4 * (1 - (F.rate - 0.02) / 0.13), `Taux des prêts ${num1(F.rate * 100)} %`),
          flagScale('Vertu de départ', 1 + (4 * (virtue - 25)) / 45, `Vertu de départ ${virtue}/100. La confiance, elle, part de ${START_TRUST} pour toutes les compagnies : elle se gagne.`),
        ]),
        F.subsidy ? h('p.small.muted', `Aide aux navires neufs : ${pct(F.subsidy * 100)} du prix.`) : null,
        h('h3', 'Le port'),
        h('div.ship-stats', [
          kv('Tirant d\'eau max', draftParts(P)),
          kv('Chantier', REPAIR[P.repair], P.repair >= 3 ? 'good' : P.repair === 0 ? 'bad' : ''),
          kv('Fuel', `${Math.round(fuelPrice(app.previewState, sel))} $/t`),
        ]),
        h('p', ['Terminaux : ', ...P.terminals.map((t) => h('span.tag', HOLDS[t]))]),
        h('p', ['Exporte : ', ...Object.keys(P.exp).map((g) => h('span.tag.good', `${GOODS[g].icon} ${GOODS[g].name}`)), Object.keys(P.exp).length ? '' : 'rien']),
        h('p', ['Importe : ', ...Object.keys(P.imp).map((g) => h('span.tag', `${GOODS[g].icon} ${GOODS[g].name}`)), Object.keys(P.imp).length ? '' : 'rien']),
        h('div.setup-buttons', [
          h('button.btn.ghost', { onclick: () => (index ? choosePorts(app, cfg, index - 1) : setupScreen(app)) }, '← Retour'),
          h('button.btn.primary', { onclick: () => { slot.port = sel; choosePorts(app, cfg, index + 1); } }, index + 1 < humans.length ? 'Valider, compagnie suivante →' : 'Prendre la mer !'),
        ]),
      ]),
    ]));
    const list = document.querySelector('.port-list');
    if (keep != null && list) list.scrollTop = keep; // l'écran est redessiné : la liste garde sa position
    if (toSel) document.querySelector('.port-list .selected')?.scrollIntoView({ block: 'nearest' });
  };
  render();
}

// Une échelle du pavillon, de 1 à 5 crans (demi-crans), les chiffres dans la bulle.
function flagScale(label, v, tip) {
  const g = Math.max(1, Math.min(5, Math.round(v * 2) / 2));
  return h('div.flag-scale', { title: tip }, [h('span.flag-scale-label', label), gradeEl(g, { title: tip, cls: g >= 4 ? 'good' : g <= 2 ? 'bad' : '' })]);
}
function kv(label, value, cls = '') {
  return h('div.stat', [h('div.stat-label', label), h('div.stat-value', { class: cls }, value)]);
}

function startFromSetup(app, cfg) {
  const used = new Set(cfg.slots.filter((s) => s.kind === 'human').map((s) => s.port));
  // Les compagnies de l'ordinateur prennent des ports variés et bien équipés.
  const good = HOME_PORTS.filter((p) => !PORTS[p].ice && PORTS[p].size >= 3 && PORTS[p].terminals.length >= 3);
  const companies = [];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  // Les dirigeants de l'ordinateur : ceux choisis, puis au hasard parmi les autres (sim/leaders.js castLeaders).
  const leaders = castLeaders(cfg.slots.map((s) => (s.kind === 'ai' ? s.leader || 'random' : null)), { int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)) });
  // Leurs ports d'abord (le leur, ou un port de même nature s'il est pris par un joueur), avant les autres compagnies.
  const leaderPorts = leaders.map((id) => { if (!id) return null; const p = leaderHome(id, used); used.add(p); return p; });
  cfg.slots.forEach((s, i) => {
    if (s.kind === 'none') return;
    let port = s.port;
    let name = s.name.trim() || tr('Compagnie');
    const leader = leaders[i];
    if (leader) {
      port = leaderPorts[i];
      name = leaderCompany(leader);
      registerNames([name]);
    } else if (s.kind === 'ai') {
      const choices = good.filter((p) => !used.has(p));
      port = pick(choices) || HOME_PORTS.find((p) => !used.has(p));
      used.add(port);
      // Nom laissé par défaut : un nom tiré de sa ville (une « Alster-Lloyd » basée à Busan sonnait faux).
      if (name === defaultNames()[i]) { name = companyNameFor(tr(PORTS[port].name), PORTS[port].flag, pick); registerNames([name]); }
    }
    const logo = leader && isInitialLogo(s.logo) ? initialLogo(name) : s.logo; // un dirigeant tiré au sort : l'initiale de sa compagnie
    companies.push({ name, human: s.kind === 'human', homePort: port, color: s.color, logo, ...(leader ? { leader } : {}), ...(s.kind === 'human' ? { mood: s.mood } : {}) });
  });
  app.map.highlightPorts = null;
  app.newGame({ duration: cfg.duration, difficulty: cfg.difficulty, autoPause: cfg.autoPause, guide: cfg.guide, hardcore: cfg.hardcore, victories: { ...cfg.victories }, companies });
}

// ---------- Fin de partie ----------
// Générique de fin d'une partie : légendé avec les chiffres de la compagnie du joueur.
function rollCredits(app, winner, info, onDone) {
  const me = app.state.companies[app.ui.activeCompany] || winner.company;
  const header = info ? `${info.icon} Victoire : ${info.name} — ${winner.company.name}` : `${winner.company.name} l'emporte`;
  creditsScreen(app, { company: me, header, onDone });
}

export function endScreen(app) {
  const { state } = app;
  // Le film de la chanson de fin passe d'abord, une fois par fin de partie (endfilms.js) ; puis les résultats.
  if (app.endFilmFor !== state.over) { app.endFilmFor = state.over; return playEndFilm(app, () => endScreen(app)); }
  const r = ranking(state);
  const byVictory = state.over.winner != null ? r.find((x) => x.company.id === state.over.winner) : null;
  const winner = byVictory || r[0];
  const info = state.over.kind ? VICTORY_INFO[state.over.kind] : null;
  screen('setup', h('div.setup-card', [
    h('h2', info ? `${info.icon} Victoire : ${info.name}` : 'Fin de la partie'),
    h('p', state.over.reason),
    info ? h('p.muted', info.text) : null,
    h('p.big-result', [h('span.badge-wrap', { html: logoBadge(winner.company.logo, winner.company.color, 64) }), info ? ` ${winner.company.name} l'emporte !` : ` ${winner.company.name} l'emporte avec ${money(winner.worth)} !`]),
    h('div.list.compact', r.map((x, i) => h('div.row', [
      h('span.rank', `${i + 1}`),
      h('span.badge-wrap', { html: logoBadge(x.company.logo, x.company.color, 32) }),
      h('span.grow', [h('b', x.company.name), x.company.human ? '' : h('span.muted.small', ' (ordinateur)')]),
      x.company.absorbed ? h('span.tag.bad', `rachetée par ${state.companies[x.company.absorbed.by]?.name || '?'}`) : x.company.bankrupt ? h('span.tag.bad', 'faillite') : null,
      h('b', money(x.worth)),
    ]))),
    lineChart(state.companies.map((c) => ({ color: c.color, points: c.history.map((p) => [p.t, p.nw]) })), { yFormat: (v) => money(v), xFormat: (t) => String(yearOf(t)) }),
    h('div.setup-buttons', [
      // Le générique de fin roule avant le retour à l'accueil (on peut le passer).
      h('button.btn.ghost', { onclick: () => rollCredits(app, winner, info, () => app.toTitle()) }, 'Menu principal'),
      h('button.btn.ghost', { onclick: () => playEndFilm(app, () => endScreen(app), { force: true }) }, '🎬 Revoir le film'),
      h('button.btn.ghost', { onclick: () => openChronicle(app) }, '📰 La une de la partie'), // l'édition spéciale du journal (ui/chronicle.js)
      h('button.btn.ghost', { onclick: () => rollCredits(app, winner, info, () => endScreen(app)) }, '🎬 Générique'),
      state.companies.some((c) => c.human && !c.bankrupt) ? h('button.btn.primary', { onclick: () => app.continueEndless() }, info ? 'Continuer à jouer' : 'Continuer sans limite de temps') : null,
    ]),
  ]));
}
