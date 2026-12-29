// Page d'une victoire (les médailles de l'écran principal) : la course, puis ce qui s'y rattache.
import { darkPorts } from '../sim/dark.js';
import { VICTORY_INFO } from '../sim/victory.js';
import { h } from './dom.js';
import { rankingTab } from './rivals.js';
import { stuntPorts, stuntsTab } from './stunts.js';
import { deedsTab, raceTab, recordsTab, victoryHead } from './victory.js';

// Une victoire (médailles de l'écran principal) : une seule page (choix du propriétaire, 2026-12-22), sous le même en-tête à la
// matière de sa médaille (2026-12-27) : la course puis ce qui s'y rattache. « Records » ou « Classement » dans un lien mènent
// à leur partie de la page (ui/places.js).
const VICTORY_PARTS = {
  domination: (app) => [rankingTab(app)],
  reputation: (app) => [raceTab(app, 'reputation'), deedsTab(app)],
  legend: (app) => [raceTab(app, 'legend'), stuntsTab(app), recordsTab(app, 'record')],
  shadow: (app) => [raceTab(app, 'shadow'), recordsTab(app, 'evil')],
};
export function victoryPanel(app, kind) {
  const k = VICTORY_INFO[kind] ? kind : 'domination';
  return {
    banner: victoryHead(app, k),
    body: h('div.victory-page', { 'data-vic': k }, VICTORY_PARTS[k](app)),
    // La flotte fantôme : les ports noirs s'allument sur la carte (comme la recherche de ports). La légende, quand il lui faut une bagarre :
    // les ports où des équipages rivaux sont à quai.
    ...(k === 'shadow' ? { mapPorts: darkPorts() } : k === 'legend' ? { mapPorts: stuntPorts(app.state, app.ui.activeCompany) } : {}),
  };
}
