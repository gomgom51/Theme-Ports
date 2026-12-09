// Interface des campagnes entre concurrents (côté cible et invitations ; le lancement est sur la carte du
// concurrent, ui/rivals.js), de l'informateur et du débauchage d'un chargeur.
import { CLIENTS } from '../data/clients.js';
import { shipsOf, portName } from '../sim/core.js';
import { relationOf } from '../sim/clients.js';
import * as P from '../sim/plots.js';
import { h, money, date, dialog, confirmBox, toast, pctOf } from './dom.js';
import { numMax1 } from '../sim/format.js';

const nameOf = (state, id) => state.companies[id]?.name || '?';
// Qui mène une campagne : un nom, ou deux (campagne commune), en phrases entières pour la traduction.
function behind(state, p) {
  const [a, b] = P.payersOf(p).map((id) => nameOf(state, id));
  return b ? `Derrière : ${a} et ${b}.` : `Derrière : ${a}.`;
}

// ---------- Notifications importantes ----------
// Campagnes contre vous (parer), colis dénoncés, vos campagnes en cours, invitations à une campagne commune.
export function plotAlerts(state, cid, add) {
  for (const p of P.plotsAgainst(state, cid)) {
    const who = p.known.includes(cid) ? behind(state, p) : 'Un informateur peut dire qui est derrière.';
    const short = [`campagne contre ${P.FRONT_YOURS[p.front]}`, p.dealt ? `${P.dealtText(p)} perdus` : null, `jusqu'au ${date(p.until, true)}`].filter(Boolean).join(' · ');
    add('watch', P.FRONTS[p.front].icon, `${P.campaignRumour(state, p)} ${who}`, p.countered ? { plot: p.id } : { counter: p.id }, ['Rumeur', short]);
  }
  for (const s of shipsOf(state, cid)) {
    if (s.dark && P.tippedDark(state, s)) add('urgent', '🐀', `Quelqu'un aurait parlé à la douane de la cargaison du ${s.name} : jusqu'au ${date(s.tip.until, true)}, ses chances d'être fouillé sont multipliées par ${numMax1(P.TIP_DARK.k)} (au plus ${pctOf(P.TIP_DARK.cap)}).`, { ship: s.id }, ['Rumeur', 'Douane']);
    if (s.contraband && P.tipped(state, s)) add('urgent', '📦', `Quelqu'un aurait parlé à la douane du colis du ${s.name} : fouille presque certaine (environ ${pctOf(P.TIP_DETECT)}) à sa prochaine escale. Jeter le colis par-dessus bord ?`, { jettison: s.id }, [s.name, `colis dénoncé · fouille ${pctOf(P.TIP_DETECT)}`]);
  }
  const rivals = { panel: 'victory', id: 'domination', tab: 'concurrents' };
  for (const p of P.plotsBy(state, cid)) {
    const tg = nameOf(state, p.target);
    add('info', P.FRONTS[p.front].icon, `Votre campagne contre ${tg} (${P.FRONTS[p.front].name.toLowerCase()}) court jusqu'au ${date(p.until, true)} : ${P.dealtText(p)} pour elle jusqu'ici.`, rivals,
      [`Campagne contre ${tg}`, `${P.dealtText(p)} · jusqu'au ${date(p.until, true)}`]);
  }
  for (const inv of P.openInvites(state, cid)) {
    add('urgent', '📞', `${nameOf(state, inv.from)} vous propose une campagne commune contre ${nameOf(state, inv.target)}. Réponse avant le ${date(inv.until, true)}.`, { invite: inv.id },
      [nameOf(state, inv.from), `campagne commune contre ${nameOf(state, inv.target)} · avant le ${date(inv.until, true)}`]);
  }
}

// ---------- Invitation à une campagne commune (une compagnie de l'ordinateur vous la propose) ----------
export async function inviteDialog(app, inviteId) {
  const { state } = app;
  const inv = P.openInvites(state, app.ui.activeCompany).find((i) => i.id === inviteId);
  if (!inv) return;
  const from = state.companies[inv.from], tg = state.companies[inv.target];
  const f = P.campaignForecast(state, inv.target, 4, inv.front, [inv.from, inv.to]);
  const solo = P.campaignForecast(state, inv.target, 3, inv.front, [inv.from]);
  const S = P.CAMPAIGN.steps[4];
  const front = P.FRONTS[inv.front].name.toLowerCase();
  const image = inv.front === 'image';
  const end = date(inv.until, true);
  const why = P.inviteCheck(state, inv);
  const v = await dialog({
    title: 'Campagne commune ?',
    dark: inv.front === 'ships',
    body: h('div', [
      h('p', `${from.name} vous propose de frapper ${tg.name} ensemble, pendant deux mois : ${front}.`),
      h('p', image ? `Attendu pour elle : confiance et vertu −${f.points}.` : `Attendu pour elle : ≈ ${money(f.mid)} (${money(f.lo)} à ${money(f.hi)}), deux fois et demie une guerre ouverte.`),
      f.mafia > 0 ? h('p.small', `Dont liens avec la Mafia, à deux : +${pctOf(f.mafia)}.`) : null,
      h('p', f.clean ? `Votre part : ${money(f.price)}. Liste noire : campagne propre, sans vertu perdue ni fuite · elle peut parer pour ${money(f.counter)}.`
        : `Votre part : ${money(f.price)}. Vous : vertu −${S.virtue} · ${pctOf(f.expose)} de fuite (les deux noms sortent : vertu −${S.scandal}, amende) · elle peut parer pour ${money(f.counter)}.`),
      h('p.small.muted', image ? `Si vous refusez, ${from.name} part seule, en guerre ouverte (confiance et vertu −${solo.points} pour ${tg.name}). Réponse avant le ${end}.`
        : `Si vous refusez, ${from.name} part seule, en guerre ouverte (≈ ${money(solo.mid)} pour ${tg.name}). Réponse avant le ${end}.`),
      why ? h('p.warn-text', why) : null,
    ]),
    buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }, { label: 'Refuser', value: 'no', kind: 'ghost' }, { label: `Rejoindre · ${money(f.price)}`, value: 'join', kind: 'primary', attrs: why ? { disabled: true } : {} }],
  });
  if (!v) return;
  const r = app.act(() => app.withRng((rng) => P.answerInvite(state, rng, inviteId, v === 'join')), { sound: v === 'join' ? 'pay' : null });
  if (r?.ok) toast(v === 'join' ? `C'est lancé : ${from.name} et vous contre ${tg.name}, deux mois.` : `Vous restez en dehors. ${from.name} ira seule.`, { timeout: 5000 });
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
  if (ship.owner !== app.ui.activeCompany || ship.status !== 'port' || ship.seized) return null;
  const port = ship.port;
  return h('button.services-link', { type: 'button', title: 'Qui mène une campagne contre vous, quels navires rivaux cachent un colis.', onclick: () => app.open('port', port, null, { focus: 'informant' }) }, [
    h('span.services-icon', '🐀'),
    h('span.grow', h('b', 'Un informateur dans ce port')),
    h('span.services-go', 'Voir →'),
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
    h('p.hint', { title: `Pour ${money(price)}, un informateur vous dit qui mène une campagne contre vous, et quels navires rivaux cachent un colis (vous pourrez les dénoncer à la douane : prime de ${pctOf(P.TIP_REWARD)} de l'amende si la saisie a lieu).` }, `${money(price)} : qui mène une campagne contre vous, quels rivaux cachent un colis (prime de ${pctOf(P.TIP_REWARD)} si vous les dénoncez).`),
    h('button.btn.small', { onclick: async () => {
      const r = app.act(() => P.buyIntel(state, me, port), { sound: 'pay' });
      if (r?.ok) await showIntel(app, r);
    } }, `Payer l'informateur · ${money(price)}`),
  ]);
}
// Un navire rival qui porte une cargaison noire : le dénoncer coûte un prix fixe et rapporte de la vertu (sim/plots.js TIP_DARK).
function darkRow(app, t) {
  const { state } = app, me = app.ui.activeCompany, T = P.TIP_DARK;
  const why = P.tipDarkCheck(state, me, state.ships.find((s) => s.id === t.shipId));
  const btn = h('button.btn.small.ghost', { disabled: !!why, title: why || null, onclick: async () => {
    if (!(await confirmBox(`Dénoncer le ${t.name} ?`, `Pendant ${T.days} jours, la douane fouille ce navire ${numMax1(T.k)} fois plus souvent (au plus ${pctOf(T.cap)}). Prix : ${money(T.price)} ; vertu +${T.virtue}. Une fois par an et par concurrent. Son armateur entendra une rumeur, sans votre nom, avec ses nouvelles chances.`, `Dénoncer · ${money(T.price)}`))) return;
    const res = app.act(() => P.tipDark(state, me, t.shipId), { sound: 'pay' });
    if (res?.ok) { btn.disabled = true; btn.textContent = 'Dénoncé'; toast(`La douane est prévenue pour le ${t.name}.`, { timeout: 3000 }); }
  } }, t.tipped ? 'Déjà dénoncé' : `Dénoncer · ${money(T.price)}`);
  return h('div.row', [h('span.grow', [`🐀 Le ${t.name} (`, h('span', { 'data-no-tr': '' }, nameOf(state, t.company)), `) porte une cargaison noire pour ${portName(t.to)} ; prochaine escale : ${portName(t.next)}.`]), btn]);
}
export async function showIntel(app, r) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const plots = r.plots.length ? h('div.list.compact', r.plots.map((p) => h('div.row', [h('span.grow', [P.FRONTS[p.front].icon, ' ', h('span', `Campagne contre ${P.FRONT_YOURS[p.front]} jusqu'au ${date(p.until, true)}. ${behind(state, p)}`)])])))
    : h('p.muted', 'Personne ne mène de campagne contre vous en ce moment.');
  const rows = r.traffickers.map((t) => {
    if (t.dark) return darkRow(app, t);
    const btn = h('button.btn.small.ghost', { disabled: t.tipped, onclick: async () => {
      if (!(await confirmBox(`Dénoncer le ${t.name} ?`, `La douane de ${portName(t.next)} le fouillera presque à coup sûr (environ ${pctOf(P.TIP_DETECT)}). Si elle trouve le colis, vous touchez ${pctOf(P.TIP_REWARD)} de l'amende. Son armateur entendra une rumeur, sans votre nom, et pourra jeter le colis.`, 'Dénoncer'))) return;
      const res = app.act(() => P.tipOff(state, me, t.shipId));
      if (res?.ok) { btn.disabled = true; btn.textContent = 'Dénoncé'; toast(`La douane est prévenue pour le ${t.name}.`, { timeout: 3000 }); }
    } }, t.tipped ? 'Déjà dénoncé' : 'Dénoncer à la douane');
    return h('div.row', [h('span.grow', [`📦 Le ${t.name} (`, h('span', { 'data-no-tr': '' }, nameOf(state, t.company)), `) cache un colis pour ${portName(t.to)} ; prochaine escale : ${portName(t.next)}.`]), btn]);
  });
  await dialog({
    title: 'Ce que dit l\'informateur',
    body: h('div', [
      h('h3', 'Contre vous'), plots,
      h('h3', 'Colis et cargaisons noires chez vos concurrents'),
      rows.length ? h('div.list.compact', rows) : h('p.muted', 'Aucun navire rival ne cache de colis ni de cargaison noire en ce moment.'),
    ]),
    buttons: [{ label: 'Fermer', value: 'ok', kind: 'primary' }],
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
    out.push(' ', h('button.btn.small.ghost', { onclick: async () => {
      const ok = await confirmBox(`Débaucher ${CLIENTS[clientId].name} ?`, `Pour ${money(price)}, ${CLIENTS[clientId].name} rompt son partenariat avec ${rival.name} : sa fidélité retombe à zéro et ses contrats réservés lui échappent. Votre propre fidélité monte un peu. Risque que l'affaire s'ébruite : ${pctOf(P.EXPOSE.poach)} — vertu −${P.SCANDAL.poach.rep}, et ${rival.name} saura.`, `Payer · ${money(price)}`);
      if (!ok) return;
      const r = app.act(() => app.withRng((rng) => P.poachClient(state, rng, me, clientId)), { sound: 'pay' });
      if (r?.ok) toast(r.leaked ? 'Fait… mais l\'affaire s\'est ébruitée.' : `${CLIENTS[clientId].name} rompt avec ${rival.name}.`, { timeout: 4000 });
    } }, `Débaucher · ${money(price)}`));
  }
  return h('span.partners', out);
}
