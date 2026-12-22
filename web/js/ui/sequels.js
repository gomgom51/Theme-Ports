// Les suites d'une opportunité à l'écran (sim/sequels.js) : la ligne « Suite » des cartes, ce qui est arrivé à un port sur sa
// page (activité fermée, pirates, ville qui a grandi) avec de quoi en sortir, et l'alerte des navires cernés par des pirates.
import { PORTS } from '../data/ports.js';
import { GOODS } from '../data/goods.js';
import { SEQUEL, SEQUELS } from '../data/sequels.js';
import { portName, shipsOf, companyOf } from '../sim/core.js';
import { reliefOf, reliefTo } from '../sim/sequels.js';
import { PORT_PIRATES, regionZone } from '../sim/piracy.js';
import { h, money, tonnes, date, pctOf } from './dom.js';

// Sous le titre d'une carte : d'où vient cette suite.
export const followLine = (text) => h('div.opp-follow', [h('b', 'Suite'), ' · ', h('span', text)]);

const name = (g) => GOODS[g].name.toLowerCase();
const company = (state, id) => h('b', { 'data-no-tr': '' }, state.companies[id]?.name || '?');

// Une activité fermée ou qui va l'être, et la commande qui la sauve ou la rouvre.
function closedLines(app, x) {
  const { state } = app, T = SEQUELS[x.good], t = reliefOf(state, x), P = PORTS[x.port];
  const less = x.out ? `Plus aucun contrat à l'arrivée (${name(x.good)}) ni au départ (${name(x.out)}).` : `Plus aucun contrat à l'arrivée (${name(x.good)}).`;
  const look = () => { app.form.good = x.good; app.open('markets', null, 'produits'); };
  return h('div.port-sequel', [
    h('p.warn-text', [h('span', '🏭'), ' ', h('b', x.done ? [h('span', T.mark), ' ', h('span', `jusqu'au ${date(x.until, true)}`), '.'] : `À ${P.name}, ${T.shut} le ${date(x.from, true)}, pour ${SEQUEL.close.years} ans.`), ' ', h('span', less), x.done ? null : h('span', ' Les contrats signés sont honorés.')]),
    t && t.left > 0 ? h('div.row', [
      h('span.grow', x.done ? `Pour la rouvrir : livrer ${tonnes(t.left)} (${name(x.good)}), payées ${money(t.unit)}/t` : `Pour l'éviter : livrer ${tonnes(t.left)} (${name(x.good)}), payées ${money(t.unit)}/t`),
      h('button.btn.small', { onclick: look }, 'Où acheter'),
    ]) : null,
    ...(t?.commits || []).map((c) => h('div.muted.small', [company(state, c.company), ' ', h('span', `livrera ${tonnes(c.qty)} vers le ${date(c.eta, true)}`)])),
  ]);
}

// Les pirates autour d'un port que personne n'a aidé, et l'aide qui les chasse.
function pirateLines(app, x) {
  const { state } = app, c = reliefTo(state, x.port), z = regionZone(x.port), ship = c?.takenBy != null ? state.ships.find((s) => s.id === c.takenBy) : null;
  return h('div.port-sequel', [
    h('p.warn-text', [h('span', '☠'), ' ', h('b', `Pirates autour du port jusqu'au ${date(x.until, true)}.`), ' ', h('span', `Environ ${pctOf(PORT_PIRATES.odds)} de risque d'attaque à chaque entrée ou sortie ; le risque exact se lit avant chaque départ.`),
      z ? h('span', x.told ? ` Ils ont gagné toute la région (${z.name}).` : ` Sans aide, ils gagneront toute la région le ${date(x.spread, true)} (${z.name}).`) : null]),
    ship ? h('div.row', h('span.grow', [h('span', 'Une aide est en route :'), ' ', h('b', { 'data-no-tr': '' }, ship.name), ' (', company(state, companyOf(state, ship).id), ')']))
      : c ? h('div.row', [
        h('span.grow', `Une aide les chasse : ${tonnes(c.qty)} (${name(c.good)}), à charger à ${portName(c.from)}, pour ${money(c.pay)}`),
        h('button.btn.small', { onclick: () => app.open('port', c.from) }, portName(c.from)),
      ]) : null,
  ]);
}

// Tout ce que les suites ont changé à ce port.
export function portSequels(app, id) {
  const S = app.state.sequels;
  return [
    ...S.pirates.filter((x) => x.port === id).map((x) => pirateLines(app, x)),
    ...S.closed.filter((x) => x.port === id).map((x) => closedLines(app, x)),
    ...S.grown.filter((x) => x.port === id).map((x) => h('p.hint', `✨ À ${PORTS[id].name}, ${SEQUELS[x.what].full} : plus de contrats jusqu'au ${date(x.until, true)} (${name(x.good)}).`)),
  ];
}
// Le nom de l'activité fermée, pour la bulle de la carte (ui/portmarks.js).
export const stoppedAt = (state, id) => { const x = (state.sequels?.closed || []).find((y) => y.done && y.port === id); return x ? SEQUELS[x.good].mark : null; };

// Alerte : vos navires à quai dans un port cerné par des pirates, ou en route vers lui (règle n° 1 ; un navire en mer garde le
// risque de son départ, il ne risque l'attaque qu'en repartant).
export function pirateAlerts(state, companyId, add) {
  for (const x of state.sequels.pirates) {
    const list = shipsOf(state, companyId).filter((s) => (s.status !== 'sea' && s.port === x.port) || s.voyage?.to === x.port);
    if (!list.length) continue;
    const text = list.length > 1 ? `Pirates autour de ${portName(x.port)} : ${list.length} de vos navires devront les traverser en repartant (${list.map((s) => s.name).join(', ')}). Embarquez des gardes, ou apportez une aide au port.`
      : `Pirates autour de ${portName(x.port)} : le ${list[0].name} devra les traverser en repartant. Embarquez des gardes, ou apportez une aide au port.`;
    add('watch', '☠', text, { panel: 'port', id: x.port }, [`Pirates : ${portName(x.port)}`, list.length > 1 ? `${list.length} navires` : list[0].name]);
  }
}
