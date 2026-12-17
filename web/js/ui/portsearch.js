// Recherche de ports (choix du propriétaire, 2026-12-05 : la tuile « Ports » du rail, option B) : des filtres sur
// tout ce qu'un port a de connu (marchandises exportées ou importées, chantier, taille, terminaux, navire accueilli,
// états, atout de port d'attache) ; les ports qui conviennent s'allument en sarcelle sur la carte tant que le panneau
// est ouvert (map.setMatchPorts, ui/map.js), les autres gardent leur point, leurs traits d'état et leurs étiquettes de
// navires, seuls les noms des ports sans rien à signaler s'effacent. Le panneau, étroit (body.narrow-open), laisse
// la carte voir loin ; la liste des ports trouvés, du plus proche au plus loin, les montre sur la carte d'un clic.
import { h } from './dom.js';
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { GOODS, HOLDS } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import { embargoOn, SHADY_PORTS } from '../data/sanctions.js';
import * as eco from '../sim/economy.js';
import { shipsOf, portName } from '../sim/core.js';
import { YARDS } from '../sim/actions.js';
import { homeKind } from '../sim/home.js';
import { homeTag } from './homebonus.js';
import { gradeEl } from './grade.js';
import { flagEl } from './flags.js';
import { isStrict } from './risk.js';
import { tr } from '../i18n.js';

// Rayons des marchandises, comme l'onglet Marchés → Marchandises (une couleur par navire qui les porte).
const SHELVES = [
  ['vrac', ['cereales', 'minerai', 'charbon', 'engrais']],
  ['citernes', ['brut', 'raffines', 'chimie', 'gpl', 'gnl']],
  ['divers', ['manufactures', 'machines', 'cafe_cacao', 'acier', 'bois']],
  ['speciaux', ['fruits', 'vehicules', 'camions', 'colis']],
];
// Chantier : au moins ce niveau (repair 0 à 3 de data/ports.js).
const YARD_STEPS = [['Tous', 0], ['Petit', 1], ['Naval', 2], ['Grand', 3]];
const HOLD_SHORT = { vrac: 'Vrac sec', liquide: 'Vrac liquide', divers: 'Divers', conteneurs: 'Conteneurs', chimique: 'Chimie', gpl: 'GPL', gnl: 'GNL', vehicules: 'Véhicules', frigo: 'Frigo', lourd: 'Colis lourds' };
// États : un clic « seulement ces ports », un deuxième « sauf ces ports », un troisième rien.
const STATES = [
  ['embargo', '⚖', 'Embargo', (p) => embargoOn(PORTS[p].flag)],
  ['louche', '🕴', 'Louche', (p) => SHADY_PORTS.includes(p)],
  ['glaces', '❄', 'Glaces', (p) => !!PORTS[p].ice],
  ['exigeant', '🏛', 'Exigeant', (p) => isStrict(p)],
  ['fragile', '', 'Côte fragile', (p) => !!PORTS[p].fragile],
];
// Atouts de port d'attache (sim/home.js) : l'icône et le mot de l'étiquette, sa bulle (homeTag) au survol.
const PERK_FILTERS = [
  ['ombre', '💀', 'port de l\'ombre'], ['place', '$', 'place financière'], ['hiver', '❄', 'port d\'hiver'], ['famille', '♥', 'famille d\'abord'],
  ['choix', '', 'premier choix'], ['mafia', '🕴', 'la Mafia'], ['marins', '👨', 'nation de marins'], ['oreille', '📣', 'l\'oreille des villes'],
  ['chantier', '🏗', 'chantier national'], ['verte', '🌿', 'ville verte'],
];
const SPEED_DEFAULT = 14; // nœuds : jours de mer depuis le port d'attache quand aucun navire ne sert de repère

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const searchText = (p) => { const name = PORTS[p].name, country = FLAGS[PORTS[p].flag]?.name || ''; return norm(`${name} ${tr(name)} ${country} ${tr(country)}`); };
const blank = () => ({ dir: 'exp', q: '' });

// Le port convient-il à tous les filtres posés ?
function fits(f, p, ships) {
  const P = PORTS[p];
  const q = norm((f.q || '').trim());
  if (q && !searchText(p).includes(q)) return false;
  if (f.good && !(f.dir === 'imp' ? P.imp[f.good] > 0 : eco.exportsGood(p, f.good))) return false;
  if (f.yard && P.repair < f.yard) return false;
  if (f.newbuild && !YARDS[p]) return false;
  if (f.size && P.size < f.size) return false;
  for (const hd of f.holds || []) if (!P.terminals.includes(hd)) return false;
  if (f.ship != null) { const s = ships.find((x) => x.id === f.ship); if (s && !eco.servesType(p, s.type)) return false; }
  for (const [k, , , test] of STATES) { const v = f.states?.[k] || 0; if (v && (v > 0) !== test(p)) return false; }
  if (f.perk && homeKind(p) !== f.perk) return false;
  return true;
}
// Les ports qui conviennent (la carte les allume) ; aucun filtre posé : null, rien d'allumé.
function matches(f, ships) {
  const active = f.q?.trim() || f.good || f.yard || f.newbuild || f.size || f.holds?.length || f.ship != null || f.perk || Object.values(f.states || {}).some(Boolean);
  return active ? PORT_IDS.filter((p) => fits(f, p, ships)) : null;
}

// D'où compter les jours de mer : le navire choisi, sinon le premier de la flotte (son port, ou celui où il va),
// sinon le port d'attache à vitesse moyenne.
function origin(app, ships) {
  const s = ships.find((x) => x.id === app.ui.selectedShip) || ships[0];
  const port = s ? (s.status === 'sea' ? s.voyage?.to : s.port) : null;
  if (s && port) return { port, knots: SHIP_TYPES[s.type].speed };
  return { port: app.company().homePort, knots: SPEED_DEFAULT };
}

function filtersEl(app, f, ships) {
  const set = (k, v) => { f[k] = f[k] === v ? null : v; app.refresh(); };
  const row = (label, kids) => h('div.ps-row', [h('div.ps-label', label), h('div.ps-chips', kids)]);
  const seg = (items, cur, pick) => h('div.seg', items.map(([lab, v]) => h('button', { type: 'button', class: cur === v ? 'active' : '', onclick: () => pick(v) }, lab)));
  const iconWord = (icon, word) => [icon ? h('span.ps-ic', icon) : null, h('span', word)];
  const goods = SHELVES.map(([fam, ids]) => h('span.ps-shelf', { 'data-fam': fam }, ids.filter((g) => GOODS[g]).map((g) => h('button.ps-good', {
    type: 'button', class: f.good === g ? 'active' : '', title: GOODS[g].name, 'aria-label': GOODS[g].name, onclick: () => set('good', g),
  }, GOODS[g].icon))));
  return h('div.ps-filters', [
    row('Marchandise', [...goods, seg([['Exporte', 'exp'], ['Importe', 'imp']], f.dir, (v) => { f.dir = v; app.refresh(); })]),
    row('Chantier', [seg(YARD_STEPS, f.yard || 0, (v) => { f.yard = v; app.refresh(); }),
      h('button.chip', { type: 'button', class: f.newbuild ? 'active' : '', title: 'Chantiers où commander un navire neuf', onclick: () => { f.newbuild = !f.newbuild; app.refresh(); } }, iconWord('🏗', 'Navires neufs'))]),
    row('Taille', [1, 2, 3, 4, 5].map((n) => h('button.chip.ps-size', { type: 'button', class: (f.size || 0) === n ? 'active' : '', title: `Au moins ${n}/5`, onclick: () => set('size', n) }, gradeEl(n)))),
    row('Terminaux', Object.keys(HOLDS).map((k) => h('button.chip', {
      type: 'button', class: f.holds?.includes(k) ? 'active' : '', title: HOLDS[k],
      onclick: () => { f.holds = f.holds?.includes(k) ? f.holds.filter((x) => x !== k) : [...(f.holds || []), k]; app.refresh(); },
    }, HOLD_SHORT[k] || HOLDS[k]))),
    row('Accueille', ships.length ? ships.map((s) => h('button.chip', { type: 'button', class: f.ship === s.id ? 'active' : '', title: 'Ports où ce navire peut entrer et travailler', onclick: () => set('ship', s.id) }, [h('span.ps-ic', '🚢'), h('span.nm', s.name)]))
      : [h('span.muted', 'Aucun navire')]),
    row('Statut', STATES.map(([k, icon, word]) => {
      const v = f.states?.[k] || 0;
      return h('button.chip', {
        type: 'button', class: v > 0 ? 'active' : v < 0 ? 'ps-excl' : '', title: v > 0 ? 'Seulement ces ports' : v < 0 ? 'Tous sauf ces ports' : 'Un clic : seulement · deux : sauf',
        onclick: () => { f.states = { ...(f.states || {}), [k]: v === 0 ? 1 : v > 0 ? -1 : 0 }; app.refresh(); },
      }, [v < 0 ? h('span', 'sans') : null, ...iconWord(icon, word)]);
    })),
    row('Atout', PERK_FILTERS.map(([k, icon, word]) => {
      const port = PORT_IDS.find((p) => homeKind(p) === k);
      return h('button.chip', { type: 'button', class: f.perk === k ? 'active' : '', title: port ? homeTag(port)?.title || '' : '', onclick: () => set('perk', k) }, iconWord(icon, word));
    })),
  ]);
}

export function portSearchPanel(app) {
  const { state } = app;
  const f = (app.form.portFilter ||= blank());
  const ships = shipsOf(state, app.ui.activeCompany);
  const found = matches(f, ships);
  const body = h('div.port-search');
  body.append(h('input.input.search-box', {
    type: 'search', placeholder: 'Rechercher un port…', 'aria-label': 'Rechercher un port…', value: f.q || '', 'data-focus-key': 'portSearch', autocomplete: 'off',
    oninput: (e) => { f.q = e.target.value; app.refresh(); },
  }));
  body.append(filtersEl(app, f, ships));
  const n = found?.length ?? 0;
  const clear = h('button.btn.small.ghost', { type: 'button', onclick: () => { app.form.portFilter = blank(); app.refresh(); } }, 'Effacer');
  if (!found) {
    body.append(h('p.hint.ps-count', 'Choisissez un filtre : les ports qui conviennent s\'allument sur la carte.'));
  } else if (!n) {
    body.append(h('div.ps-count', [h('span.warn-text', 'Aucun port ne convient : retirez un filtre.'), clear]));
  } else {
    const from = origin(app, ships);
    const days = (p) => { if (p === from.port) return 0; const d = app.ctx.distanceInfo(from.port, p); return d ? Math.max(1, Math.round(d.nm / (from.knots * 24))) : null; };
    const rows = found.map((p) => ({ p, d: days(p) })).sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));
    body.append(h('div.ps-count', [h('b', n === 1 ? '1 port allumé sur la carte' : `${n} ports allumés sur la carte`), clear]));
    body.append(h('div.ps-from.muted.small', `Jours de mer depuis ${portName(from.port)}`));
    body.append(h('div.ps-names', rows.map(({ p, d }) => h('button.ps-name', {
      type: 'button', 'data-no-city': '', title: 'Montrer sur la carte', onclick: () => app.focusPort(p),
    }, [flagEl(PORTS[p].flag, FLAGS[PORTS[p].flag].name), h('span', PORTS[p].name), d != null ? h('span.ps-days', d ? `${d} j` : 'ici') : null]))));
  }
  return { title: 'Ports', subtitle: found ? `${n} sur ${PORT_IDS.length}` : `${PORT_IDS.length} ports`, body, narrow: true, mapPorts: found };
}
