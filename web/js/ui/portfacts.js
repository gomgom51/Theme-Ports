// Les cinq cases d'un port (choix du propriétaire, 2027-01-02) : fond, carburant, taxes, inspections, douane. Chacune est une petite scène
// peinte qui change avec le port (web/img/ports/, peintes par tools/yard-pictures/portscenes.js : une case garde son lieu, seul change ce
// qui dit l'état), avec sa valeur dessous, verte quand elle vous arrange, rouge quand elle vous coûte.
import * as eco from '../sim/economy.js';
import { corruption } from '../data/sanctions.js';
import { draftParts, PORT_IDS, PORTS } from '../data/ports.js';
import { h, num } from './dom.js';
import { isStrict } from './risk.js';
import { customsWord } from './shady.js';

const DRAUGHT = [14, 18]; // mètres : en dessous du premier, peu de fond ; à partir du second, les plus gros navires passent
const FUEL_GAP = 0.04; // un carburant est bon marché ou cher à partir de cet écart au prix moyen des ports
const FEES = [0.92, 1.05]; // taxes faibles en dessous du premier, élevées au-dessus du second (fees de data/ports.js, 1 = normal)
const CUSTOMS = { laxiste: 'lax', moyenne: 'average', 'sérieuse': 'serious', stricte: 'strict' };
const TONE = { '-1': 'pos', 0: '', 1: 'neg' };

const fact = (pic, label, value, cls, title = null) => h('div.pt-fact', { title }, [
  h('img.pt-box', { src: `img/ports/${pic}.webp`, alt: '', draggable: 'false' }), h('span.stat-label', label), h('b', { class: cls }, value)]);

export function portFacts(state, id) {
  const P = PORTS[id], price = eco.fuelPrice(state, id), mean = PORT_IDS.reduce((sum, p) => sum + eco.fuelPrice(state, p), 0) / PORT_IDS.length;
  const gap = price / mean - 1, fuel = gap > FUEL_GAP ? 1 : gap < -FUEL_GAP ? -1 : 0, dues = P.fees > FEES[1] ? 1 : P.fees < FEES[0] ? -1 : 0;
  const strict = isStrict(id), customs = customsWord(P.flag), pic = CUSTOMS[customs];
  return h('div.pt-facts', [
    fact(`draught-${P.draft < DRAUGHT[0] ? 'shallow' : P.draft < DRAUGHT[1] ? 'middle' : 'deep'}`, 'Tirant d\'eau max', draftParts(P), P.deep ? 'two' : ''),
    fact(`fuel-${['cheap', 'average', 'dear'][fuel + 1]}`, 'Carburant', `${num(price)} $/t`, TONE[fuel], `Prix moyen des ports : ${num(mean)} $/t.`),
    fact(`dues-${['low', 'average', 'high'][dues + 1]}`, 'Taxes portuaires', ['faibles', 'moyennes', 'élevées'][dues + 1], TONE[dues]),
    fact(`inspections-${strict ? 'strict' : 'rare'}`, 'Inspections', strict ? 'sévères' : 'rares', TONE[strict ? 1 : -1]),
    fact(`customs-${pic}`, 'Douane', customs, pic === 'lax' ? 'pos' : pic === 'average' ? '' : 'neg', corruption(P.flag) > 0.15 ? 'Fonctionnaires réputés accommodants.' : null),
  ]);
}
