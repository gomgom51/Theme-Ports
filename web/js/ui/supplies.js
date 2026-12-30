// Les pirates ravitaillés à l'écran (sim/supplies.js, choix du propriétaire 2026-12-28) : le bouton de la carte « Vos contacts »
// (ui/mafia.js), la fenêtre où l'on choisit la mer puis le port où finir la route, la marine qu'un concurrent paie pour attendre
// le navire, la cargaison qu'on jette, et les lignes des notifications importantes. Tout est dit avant d'embarquer (règle n° 1) :
// la paie, le risque au rendez-vous (et ce qu'il devient si un concurrent paie), la rumeur publique, ce que coûte une prise,
// l'infamie, le cap moral.
import { portName, shipById, repCap, infamyTotal, companyName } from '../sim/core.js';
import { DARK, SUPPLY_LOAD, bailOf, darkFine } from '../sim/dark.js';
import { PIRACY, PIRACY_ZONES, suppliedAt, zoneById } from '../sim/piracy.js';
import { SUPPLY, supplyJob, supplyPay, supplyOdds, supplyRisk, supplyWhy, supplySeas, supplyPorts, startSupply, supplyRumour, supplyWatchText, watchSupply, dumpSupply } from '../sim/supplies.js';
import { cargoSteps } from '../sim/shady.js';
import { SKILLS } from '../sim/crew.js';
import { watchedOdds, watchPrice } from '../sim/bigjob.js';
import { gangName } from '../data/sanctions.js';
import { h, money, num, num1, date, dialog, confirmBox, toast, pctOf } from './dom.js';
import { riskWords } from './shady.js';
import { crewHint, justWarn } from './risk.js';
import { crewPic } from './intel.js';
import { concealEl } from './shiproles.js';
import { coverLine } from './cover.js';
import { restText } from './seaorder.js';
import { darkSong } from './dark.js';

const ICON = SUPPLY_LOAD.icon;
const MOVE = Math.abs(SUPPLY.order);
const days = (d) => `${num(Math.ceil(d))} jours de mer`;

/** Le bouton, sur la carte « Vos contacts » d'un navire à quai (✮4 avec ce gang). */
export function supplyButton(app, ship) {
  const { state } = app, why = supplyWhy(state, ship);
  return h('div.mafia-go', [
    h('button.btn.mafia-btn', { disabled: !!why, title: why, onclick: () => supplyDialog(app, ship.id) }, `${ICON} Ravitailler les pirates`),
    h('div.small', `Armes et carburant pour les pirates d'une mer au choix : ${money(supplyPay(state, ship.owner))} en liquide, et ${MOVE} points de cap moral en moins.`),
    why ? h('div.small.mafia-dim', why) : null,
  ]);
}

// ---------- Choisir la mer, puis le port ----------
const seaState = (x) => (x.why ? x.why : x.quiet ? `Nettoyée par la marine jusqu'au ${date(x.quiet.until, true)} : votre livraison y ramène les pirates.` : x.asleep ? 'Endormie : votre livraison la réveille.' : `Piraterie ${x.zone.level} aujourd'hui.`);
export async function supplyDialog(app, shipId) {
  const { state, ctx } = app, ship = shipById(state, shipId);
  if (!ship || supplyWhy(state, ship)) return;
  const company = state.companies[ship.owner], from = ship.port, crew = ship.crew || 0, pay = supplyPay(state, company.id), p = supplyOdds(state, ship), price = watchPrice({ pay });
  const cap = (more) => repCap({ ...company, infamy: infamyTotal(company) + SUPPLY_LOAD.infamy + more });
  let sea = null, to = null, ports = [];
  // Où finir la route après chaque rendez-vous, calculé une fois à l'ouverture : une mer que ce navire ne peut pas rejoindre le dit.
  const reach = supplySeas(state).map((x) => ({ ...x, ends: x.why ? [] : supplyPorts(state, ctx, ship, x.zone) })).map((x) => ({ ...x, why: x.why || (x.ends.length ? null : 'Hors de portée de ce navire.') }));
  const body = (close) => {
    const seas = h('div.supply-seas'), trip = h('div.supply-trip');
    const draw = () => {
      seas.replaceChildren(...reach.map((x) => h('button.supply-sea', { type: 'button', class: sea === x.zone.id ? 'on' : null, disabled: !!x.why, 'aria-pressed': sea === x.zone.id ? 'true' : 'false',
        onclick: () => { sea = x.zone.id; ports = x.ends; to = ports[0]?.port ?? null; app.map.centerOn(x.zone.lon, x.zone.lat, Math.max(app.map.view.scale, 2)); draw(); } },
      [h('b', x.zone.name), h('small', seaState(x))])));
      const t = ports.find((k) => k.port === to);
      trip.replaceChildren(...(!t ? [h('p.hint', 'Choisissez une mer.')] : [
        h('label.supply-to', [h('span', 'Puis finir la route à'), h('select', { onchange: (e) => { to = ports[e.target.selectedIndex].port; draw(); } }, ports.map((k) => h('option', { selected: k.port === to ? true : null }, portName(k.port)))),
          h('span.muted', `${num(t.plan.nm)} milles en tout · ${days(t.plan.seaDays)} · carburant ${money(t.plan.fuelCost)}`)]),
        h('button.btn.danger', { onclick: () => close({ sea, to }) }, `Embarquer et partir · cap sur ${portName(to)}`),
      ]));
    };
    draw();
    return h('div.offer-body', [crewPic(SKILLS.contrebande.icon), h('div', [
      h('p', [`Une commande de ${gangName(from)} : le ${ship.name} passe par le pavillon des pirates sur la carte, puis finit sa route au port que vous choisissez. Payé `, h('b.pos', money(pay)), ` en liquide au rendez-vous, et ${pctOf(PIRACY.supply.ransom)} de chaque rançon versée dans cette mer tant que la vague dure.`]),
      seas, trip,
      h('p', `Pendant ${PIRACY.supply.days} jours, les attaques y sont ${num1(PIRACY.supply.k)} fois plus fréquentes, et les pirates épargnent vos navires. Un navire déjà en mer garde le risque de son départ.`),
      h('p', [h('span', `Risque que la marine le trouve au rendez-vous : ${riskWords(p, crew)} ; si un concurrent la paie : ${riskWords(watchedOdds(p), crew)}.`), crewHint(crew)]),
      h('p', `Si elle le trouve : ni paie, ni vague de pirates, le navire est escorté à son port et confisqué (caution de ${money(bailOf(state, ship))}), amende de ${money(darkFine(pay))}, scandale (infamie +${DARK.caughtInfamy}, vertu −${DARK.caughtVirtue}, confiance et vertu plafonnées à ${cap(DARK.caughtInfamy)}/100).`),
      h('p.warn-text', `📣 Tout le monde le saura dès le départ, et chaque concurrent peut payer ${money(price)} la marine pour attendre votre navire. Vous en seriez prévenu aussitôt, et pourriez jeter la cargaison par-dessus bord.`),
      coverLine(company, { dark: true }),
      concealEl(ship, cargoSteps(state, ship), { navy: true }),
      justWarn(company),
      h('p.warn-text', [h('span', `☠ Infamie +${SUPPLY_LOAD.infamy} : confiance et vertu plafonnées à ${cap(0)}/100. Au rendez-vous, le cap moral perd ${MOVE} points, comptés dans votre traction.`), ' ', h('span', restText(state, -1))]),
      h('p.hint', `Une livraison tous les ${SUPPLY.every} jours au plus. Elle compte comme une affaire noire dans ce pays.`),
    ])]);
  };
  const v = await dialog({ title: `${ICON} Ravitailler les pirates`, body, wide: true, dark: true, cls: 'supply-offer', buttons: [{ label: 'Pas maintenant', value: null, kind: 'ghost' }] });
  if (!v) return;
  const r = app.act(() => startSupply(state, ctx, ship.id, v.sea, v.to), { sound: 'crates' });
  if (!r?.ok) return;
  darkSong(app, company, from);
  toast(`Armes et carburant embarqués. Le ${ship.name} part pour le rendez-vous des pirates (${zoneById(v.sea).name}) : la rumeur court déjà.`, { kind: 'warn', timeout: 7000 });
  app.focusShip(ship.id);
}

// ---------- La marine qui attend (côté concurrent), la cargaison qu'on jette (côté transporteur) ----------
export async function watchSupplyDialog(app, jobId) {
  const { state } = app, j = supplyJob(state, jobId), cid = app.ui.activeCompany;
  if (!j || j.status !== 'open' || j.watch || j.by === cid) return;
  const price = watchPrice(j);
  const v = await dialog({
    title: 'Payer la marine pour l\'attendre ?',
    body: h('div', [
      h('p', supplyRumour(state, j)),
      h('p', supplyWatchText(j)),
      h('p', 'Si elle trouve : pas de nouvelle vague de pirates, et vous en serez prévenu. Sinon, l\'argent est perdu. Le transporteur saura que la marine l\'attend (pas qui l\'a payée), et peut jeter sa cargaison.'),
    ]),
    buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }, { label: `Payer la marine · ${money(price)}`, value: 'pay', kind: 'pay', attrs: state.companies[cid].cash < price ? { disabled: true } : {} }],
  });
  if (!v) return;
  const r = app.act(() => watchSupply(state, cid, jobId), { sound: 'pay' });
  if (r?.ok) toast('La marine attend le navire au rendez-vous. Vous saurez si elle le trouve.', { timeout: 6000 });
}
export async function dumpSupplyDialog(app, shipId) {
  const { state } = app, ship = shipById(state, shipId), j = ship?.dark?.kind === 'supply' && !ship.dark.found ? supplyJob(state, ship.dark.id) : null;
  if (!j) return;
  if (await confirmBox(`Jeter la cargaison du ${ship.name} ?`, `Ni paie (${money(j.pay)} perdus), ni vague de pirates, et la marine ne trouvera plus rien. L'infamie déjà prise reste, et la prochaine livraison sera possible le ${date(state.companies[ship.owner].supplyNext, true)}.`, 'Jeter la cargaison', { dark: true })) {
    app.act(() => dumpSupply(state, shipId));
  }
}

// ---------- Notifications importantes ----------
/** Votre livraison en route (son risque, la marine payée, la prise), celles des autres (payer la marine ?), et les vagues en cours. */
export function supplyAlerts(state, cid, add) {
  for (const ship of state.ships) {
    if (ship.owner !== cid || ship.dark?.kind !== 'supply') continue;
    const z = zoneById(ship.dark.zone).name, j = supplyJob(state, ship.dark.id), p = supplyRisk(state, ship);
    if (ship.dark.found) add('urgent', ICON, `La marine a trouvé les armes à bord du ${ship.name} : elle l'escorte à ${portName(ship.dark.to)}, où la justice l'attend.`, { ship: ship.id }, [ship.name, `pris par la marine · escorté à ${portName(ship.dark.to)}`]);
    else if (j?.watch) add('urgent', '👁', `La marine a été payée pour attendre le ${ship.name} au rendez-vous des pirates (${z}) : ${pctOf(p)} de risque d'être pris. Continuer, ou jeter la cargaison par-dessus bord (ni paie, ni vague de pirates) ?`, { supplyDump: ship.id }, [ship.name, `la marine l'attend · ${pctOf(p)} de risque`]);
    else add(p >= 0.2 ? 'urgent' : 'watch', ICON, `Le ${ship.name} porte armes et carburant aux pirates (${z}) : ${pctOf(p)} de risque que la marine le trouve au rendez-vous. Un concurrent peut la payer pour l'attendre.`, { ship: ship.id }, [ship.name, `pirates à ravitailler · ${pctOf(p)} de risque`]);
  }
  for (const j of state.supplies || []) {
    if (j.status !== 'open' || j.by === cid) continue;
    const z = zoneById(j.zone).name;
    if (j.watch) { if (j.watch.by === cid) add('info', '👁', `Vous avez payé la marine pour attendre un navire de ${companyName(state, j.by)} (${z}). Vous saurez si elle le trouve.`, null, ['Marine payée', z]); continue; }
    add('watch', ICON, `${supplyRumour(state, j)} ${supplyWatchText(j)}`, { supplyWatch: j.id }, ['Rumeur', `${companyName(state, j.by)} ravitaille des pirates · ${z}`]);
  }
  for (const zone of PIRACY_ZONES) {
    const S = suppliedAt(state, zone.id), until = S && date(S.until, true);
    if (!S) continue;
    if (S.by === cid) add('info', ICON, `Vos pirates (${zone.name}) épargnent vos navires jusqu'au ${until}, et vous envoient ${pctOf(PIRACY.supply.ransom)} de chaque rançon.`, null, [zone.name, `vos pirates · jusqu'au ${until}`]);
    else add('info', ICON, `Pirates ravitaillés par ${companyName(state, S.by)} (${zone.name}) : attaques ${num1(PIRACY.supply.k)} fois plus fréquentes jusqu'au ${until}.`, null, [zone.name, `vague de pirates · jusqu'au ${until}`]);
  }
}
