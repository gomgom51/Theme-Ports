// Interface des coups bas qui restent hors du QG stratégique (ui/warroom.js) : l'informateur (qui joue sous la table contre
// vous, quels navires rivaux cachent un colis), les colis dénoncés, le débauchage d'un chargeur.
import { PORTS } from '../data/ports.js';
import { CLIENTS } from '../data/clients.js';
import { shipsOf, portName, companyName } from '../sim/core.js';
import { relationOf } from '../sim/clients.js';
import * as P from '../sim/plots.js';
import { h, money, date, dialog, confirmBox, toast, pctOf, payText } from './dom.js';
import { numMax1 } from '../sim/format.js';
import { intelRow } from './warroom.js';

// ---------- Notifications importantes ----------
// Colis et cargaisons noires dénoncés (les coups du QG stratégique : ui/warroom.js warAlerts).
export function plotAlerts(state, cid, add) {
  for (const s of shipsOf(state, cid)) {
    if (s.dark && P.tippedDark(state, s)) add('urgent', '🐀', `Quelqu'un aurait parlé à la douane de la cargaison du ${s.name} : jusqu'au ${date(s.tip.until, true)}, ses chances d'être fouillé sont multipliées par ${numMax1(P.TIP_DARK.k)} (au plus ${pctOf(P.TIP_DARK.cap)}).`, { ship: s.id }, ['Rumeur', 'Douane']);
    if (s.contraband && P.tipped(state, s)) add('urgent', '📦', `Quelqu'un aurait parlé à la douane du colis du ${s.name} : fouille presque certaine (environ ${pctOf(P.TIP_DETECT)}) à sa prochaine escale. Jeter le colis par-dessus bord ?`, { jettison: s.id }, [s.name, `colis dénoncé · fouille ${pctOf(P.TIP_DETECT)}`]);
  }
}

export async function jettisonDialog(app, shipId) {
  const ship = app.state.ships.find((s) => s.id === shipId);
  if (!ship?.contraband) return;
  if (await confirmBox(`Jeter le colis du ${ship.name} ?`, `Vos contacts ne paieront pas (${money(ship.contraband.pay)} perdus), mais la douane ne trouvera rien.`, 'Jeter le colis')) {
    app.act(() => P.jettison(app.state, shipId));
  }
}

// ---------- Lien depuis la fiche d'un navire à quai : l'informateur du port ----------
export function portServicesLink(app, ship) {
  if (ship.owner !== app.ui.activeCompany || ship.status !== 'port' || ship.seized || PORTS[ship.port].far) return null;
  const port = ship.port;
  return h('button.services-link', { type: 'button', title: 'Un informateur dans ce port : qui joue sous la table contre vous au QG stratégique, quels navires rivaux cachent un colis.', onclick: () => app.open('port', port, null, { focus: 'informant' }) }, [
    h('span.services-icon', '🐀'),
    h('b', 'Informateur'),
  ]);
}

// ---------- L'informateur (n'importe quel port où vous avez un navire à quai) ----------
export function informantSection(app, port) {
  const { state } = app;
  const me = app.ui.activeCompany;
  if (!shipsOf(state, me).some((s) => s.status === 'port' && s.port === port)) return null;
  const price = P.intelPrice(port);
  return h('div.informant', [
    h('h3', '🐀 Informateur'),
    h('p.hint', { title: `Pour ${money(price)}, un informateur vous dit qui joue sous la table contre vous au QG stratégique, et quels navires rivaux cachent un colis (vous pourrez les dénoncer à la douane : prime de ${pctOf(P.TIP_REWARD)} de l'amende si la saisie a lieu).` }, `${money(price)} : qui joue sous la table contre vous, quels rivaux cachent un colis (prime de ${pctOf(P.TIP_REWARD)} si vous les dénoncez).`),
    h('button.btn.pay.small', { onclick: async () => {
      const r = app.act(() => P.buyIntel(state, me, port), { sound: 'pay' });
      if (r?.ok) await showIntel(app, r);
    } }, payText(`Payer l'informateur · ${money(price)}`)),
  ]);
}
// Un navire rival qui porte une cargaison noire : le dénoncer coûte un prix fixe et rapporte de la vertu (sim/plots.js TIP_DARK).
function darkRow(app, t) {
  const { state } = app, me = app.ui.activeCompany, T = P.TIP_DARK;
  const why = P.tipDarkCheck(state, me, state.ships.find((s) => s.id === t.shipId));
  const btn = h('button.btn.pay.small', { disabled: !!why, title: why || null, onclick: async () => {
    if (!(await confirmBox(`Dénoncer le ${t.name} ?`, `Pendant ${T.days} jours, la douane fouille ce navire ${numMax1(T.k)} fois plus souvent (au plus ${pctOf(T.cap)}). Prix : ${money(T.price)} ; vertu +${T.virtue}. Une fois par an et par concurrent. Son armateur entendra une rumeur, sans votre nom, avec ses nouvelles chances.`, `Dénoncer · ${money(T.price)}`))) return;
    const res = app.act(() => P.tipDark(state, me, t.shipId), { sound: 'pay' });
    if (res?.ok) { btn.disabled = true; btn.replaceChildren(...payText('Dénoncé')); toast(`La douane est prévenue pour le ${t.name}.`, { timeout: 3000 }); }
  } }, payText(t.tipped ? 'Déjà dénoncé' : `Dénoncer · ${money(T.price)}`));
  return h('div.row', [h('span.grow', [`🐀 Le ${t.name} (`, h('span', { 'data-no-tr': '' }, companyName(state, t.company)), `) porte une cargaison noire pour ${portName(t.to)} ; prochaine escale : ${portName(t.next)}.`]), btn]);
}
export async function showIntel(app, r) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const plots = r.moves.length ? h('div.list.compact', r.moves.map((m) => intelRow(state, m)))
    : h('p.muted', 'Personne ne joue de coup contre vous en ce moment.');
  const rows = r.traffickers.map((t) => {
    if (t.dark) return darkRow(app, t);
    const why = P.tipOffCheck(state, me, state.ships.find((s) => s.id === t.shipId));
    const btn = h('button.btn.small.ghost', { disabled: t.tipped || !!why, title: why || null, onclick: async () => {
      if (!(await confirmBox(`Dénoncer le ${t.name} ?`, `La douane de ${portName(t.next)} le fouillera presque à coup sûr (environ ${pctOf(P.TIP_DETECT)}). Si elle trouve le colis, vous touchez ${pctOf(P.TIP_REWARD)} de l'amende. Son armateur entendra une rumeur, sans votre nom, et pourra jeter le colis.`, 'Dénoncer'))) return;
      const res = app.act(() => P.tipOff(state, me, t.shipId));
      if (res?.ok) { btn.disabled = true; btn.textContent = 'Dénoncé'; toast(`La douane est prévenue pour le ${t.name}.`, { timeout: 3000 }); }
    } }, t.tipped ? 'Déjà dénoncé' : 'Dénoncer à la douane');
    return h('div.row', [h('span.grow', [`📦 Le ${t.name} (`, h('span', { 'data-no-tr': '' }, companyName(state, t.company)), `) cache un colis pour ${portName(t.to)} ; prochaine escale : ${portName(t.next)}.`]), btn]);
  });
  await dialog({
    title: 'Ce que dit l\'informateur',
    body: h('div', [
      h('h3', 'Contre vous'), plots,
      h('h3', 'Colis et cargaisons noires chez vos concurrents'),
      rows.length ? h('div.list.compact', rows) : h('p.muted', 'Aucun navire rival ne cache de colis ni de cargaison noire en ce moment.'),
    ]),
    buttons: [{ label: 'Fermer', value: 'ok', kind: 'shut' }],
    wide: true,
  });
}

// ---------- Partenariats officiels et débauchage ----------
export function partnerInfo(app, clientId) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const partners = P.officialPartners(state, clientId);
  if (!partners.length) return null;
  const tp = P.topPartner(state, clientId, me);
  // Noms laissés tels quels, le reste traduit : un morceau de texte par partie.
  const names = partners.flatMap((c, i) => [i ? ', ' : null, h('span', { 'data-no-tr': '' }, c.name), c.id === me ? ' (vous)' : null]);
  const out = [h('span.muted', [' · partenaires : ', ...names])];
  if (tp && relationOf(state.companies[tp.id], clientId).loyalty >= 4) {
    const price = P.poachPrice(state, clientId, tp.loyalty);
    const rival = state.companies[tp.id];
    out.push(' ', h('button.btn.pay.small', { onclick: async () => {
      const ok = await confirmBox(`Débaucher ${CLIENTS[clientId].name} ?`, `Pour ${money(price)}, ${CLIENTS[clientId].name} rompt son partenariat avec ${rival.name} : sa fidélité retombe à zéro et ses contrats réservés lui échappent. Votre propre fidélité monte un peu. Risque que l'affaire s'ébruite : ${pctOf(P.EXPOSE.poach)} — vertu −${P.SCANDAL.poach.rep}, et ${rival.name} saura.`, `Payer · ${money(price)}`);
      if (!ok) return;
      const r = app.act(() => app.withRng((rng) => P.poachClient(state, rng, me, clientId)), { sound: 'pay' });
      if (r?.ok) toast(r.leaked ? 'Fait… mais l\'affaire s\'est ébruitée.' : `${CLIENTS[clientId].name} rompt avec ${rival.name}.`, { timeout: 4000 });
    } }, payText(`Débaucher · ${money(price)}`)));
  }
  return h('span.partners', out);
}
