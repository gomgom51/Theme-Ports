// Les panneaux du jeu : quel fichier dessine lequel. main.js (renderPanel) appelle PANELS[type](app, id, onglet), qui rend
// { title, body } ou { title, tabs, tab, top… } ; un nouveau panneau s'ajoute ici. La fiche d'un navire est à part : ui/panel-ship.js.
import { advisorPanel } from './advisorpage.js';
import { alertsPanel } from './alerts.js';
import { looksPanel } from './looks.js';
import { newspaperPanel } from './newspaper.js';
import { brokerPanel } from './panel-broker.js';
import { fleetPanel } from './panel-fleet.js';
import { helpPanel } from './panel-help.js';
import { marketsPanel } from './panel-markets.js';
import { officePanel } from './panel-office.js';
import { portPanel } from './panel-port.js';
import { victoryPanel } from './panel-victory.js';
import { portSearchPanel } from './portsearch.js';

// Clés : les noms donnés à app.open(…) et au bouton de la barre (data-panel).
export const PANELS = {
  fleet: fleetPanel, port: portPanel, broker: brokerPanel, office: officePanel,
  markets: marketsPanel, ports: portSearchPanel, news: newspaperPanel, help: helpPanel, alerts: alertsPanel, victory: victoryPanel,
  advisor: advisorPanel, looks: looksPanel,
};
