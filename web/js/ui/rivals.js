// Victoire ⚓ → Concurrents : acheter les parts d'une compagnie par tranches jusqu'au contrôle, ou lui compliquer la vie
// (coups de concurrence). Et, côté victime : racheter ses parts, demander six mois, parer un coup.
import { CLIENTS } from '../data/clients.js';
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { netWorth, shipsOf, portName, rivalsOf } from '../sim/core.js';
import { relationOf, LOYAL } from '../sim/clients.js';
import { pointsEarned, XP_STEPS } from '../sim/crew.js';
import * as P from '../sim/plots.js';
import * as TK from '../sim/takeover.js';
import { crossesLine, BLACKLIST } from '../sim/shadow.js';
import { h, money, date, pct, dialog, confirmBox, toast } from './dom.js';
import { logoBadge } from './logos.js';
import { AI_STYLES } from '../data/aistyles.js';

const badge = (c, size = 34) => h('span.badge-wrap', { html: logoBadge(c.logo, c.color, size) });

// ---------- L'onglet ----------
const pcOf = (n) => Math.round(n * TK.TAKEOVER.slice * 100);
// Les dix tuiles des parts d'une compagnie : celles de l'acheteur (son médaillon), les libres, les fidèles 🔒 ; un trait
// d'encre après la tranche du contrôle.
function stakeTiles(state, target) {
  const st = TK.stakeOf(state, target), held = st?.n || 0, buyer = st ? state.companies[st.by] : null;
  const loyal = TK.SLICES - TK.freeSlices(target), C = TK.TAKEOVER.control;
  const tiles = Array.from({ length: TK.SLICES }, (_, i) => (i < held
    ? h('div.stake-tile.held', { style: { borderColor: buyer.color }, title: `${buyer.name} : ${pcOf(1)} %` }, [h('span.badge-wrap', { html: logoBadge(buyer.logo, buyer.color, 28) })])
    : i >= TK.SLICES - loyal ? h('div.stake-tile.loyal', { title: 'Actionnaires fidèles : ils ne vendent jamais.' }, '🔒') : h('div.stake-tile', { title: 'Parts libres : leurs porteurs vendraient.' })));
  return h('div.stake-tiles', [...tiles, h('div.stake-ctrl', { style: { left: `${(C / TK.SLICES) * 100}%` } }, [h('span', `contrôle : ${C} tranches`)])]);
}
// Qui détient quoi, en toutes lettres (la couleur ne fait que le répéter). label : « Parts de … : », « Vos parts : ».
function stakeLine(state, target, me, label) {
  const st = TK.stakeOf(state, target), held = st?.n || 0, loyal = TK.SLICES - TK.freeSlices(target);
  const who = !st ? null : st.by === me.id ? `vous ${pcOf(held)} %` : `${state.companies[st.by].name} ${pcOf(held)} %`;
  // Les fidèles en tranches entières, comme les tuiles (la somme fait 100 %) ; leur part exacte au survol.
  return h('div.stake-top', [h('span', label), ' ', who ? h('b', who) : null, who ? ' · ' : null,
    h('span', { title: `Actionnaires fidèles : ${Math.round(TK.loyalShare(target) * 100)} % des parts exactement. Ils ne vendent jamais et bloquent ${loyal} tranche(s) entière(s).` }, `libres ${pcOf(TK.SLICES - loyal - held)} % · fidèles ${pcOf(loyal)} % 🔒`)]);
}

export function rivalsTab(app) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany];
  const C = TK.TAKEOVER.control;
  const box = h('div.rivals');
  box.append(h('p.small.muted', { title: `Une tranche coûte ${pcOf(1)} % du prix de la compagnie (valeur nette × (1 + confiance ÷ ${TK.TAKEOVER.repK})), plus cher à mesure que les vendeurs se font rares, payée comptant avec votre trésorerie nette (liquidités moins dettes et prêts sur cargaison), sans emprunt. La moitié du prix entre dans la caisse de la compagnie visée. Il faut être au moins à son niveau, et un seul acheteur à la fois. Fidèles : sa confiance ÷ 5 (20 % au plus), ou son infamie connue × 0,6 pour une compagnie de l'ombre ; une compagnie de la liste noire ne s'achète pas, et n'en achète aucune (les tranches touchées sont rendues à leur acheteur, au prix payé). Vos tranches ne se revendent pas : elles sont perdues si la compagnie fait faillite avant votre contrôle. Chaque coup contre un concurrent vous coûte de la vertu, peut faire scandale, et la victime en entend parler.` },
    `Racheter par tranches de ${pcOf(1)} %, une par mois, payées comptant : ${C} tranches donnent le contrôle. Les fidèles 🔒 ne vendent jamais.`));
  const mine = TK.reprieveOf(state, me);
  if (mine) box.append(h('p.vic-claimed', `Vos actionnaires vous ont donné jusqu'au ${date(mine.until, true)} : personne ne peut acheter vos parts d'ici là.`));
  const st = TK.stakeOf(state, me);
  if (st) box.append(stakeAlert(app, me, st));
  else {
    const buyers = rivalsOf(state, me.id).filter((o) => TK.couldControl(state, o, me));
    if (buyers.length) box.append(h('p.warn-text', `Ont de quoi prendre votre contrôle aujourd'hui (${money(Math.min(...buyers.map((o) => TK.controlCost(state, me, o))))}) : ${buyers.map((o) => o.name).join(', ')}.`));
  }
  for (const c of rivalsOf(state, me.id)) {
    const chk = TK.canBuySlice(state, me.id, c.id);
    const lv = c.level ?? 0, held = TK.heldBy(state, c, me.id);
    const showWhy = !chk.ok && chk.next == null;
    box.append(h('div.rival-card', [
      h('div.rival-head', [
        badge(c),
        h('div.grow', [
          h('b', { 'data-no-tr': '' }, c.name), c.human ? null : h('span.muted.small', ' (ordinateur)'),
          h('div.small.muted', `Niveau ${lv + 1} · ${shipsOf(state, c.id).length} navires · réputation ${Math.floor(c.reputation)} (🤝 ${Math.floor(c.confidence ?? c.reputation)} · 💚 ${Math.floor(c.virtue ?? c.reputation)}) · valeur nette ${money(netWorth(state, c.id))}`),
          styleLine(c),
        ]),
      ]),
      h('div.stake', [
        stakeLine(state, c, me, `Parts de ${c.name} :`),
        stakeTiles(state, c),
        h('div.stake-foot', [
          h('div.grow', [
            h('span', held ? `Tranche suivante (${pcOf(1)} %) : ` : `Première tranche (${pcOf(1)} %) : `), h('b', money(chk.price)),
            chk.next != null ? h('span', ` · possible dès le ${date(chk.next, true)} (une par mois)`) : null,
            showWhy ? h('div.small.muted', chk.why) : null,
          ]),
          h('button.btn.small.primary', { disabled: !chk.ok, title: chk.ok ? '' : chk.why, onclick: () => sliceDialog(app, c.id) }, `Acheter une tranche · ${money(chk.price)}`),
        ]),
        held ? h('div.small.muted', `Vos ${pcOf(held)} % : ${money(c.stake.paid)} payés, comptés dans votre valeur nette. Ils ne se revendent pas : perdus si ${c.name} fait faillite avant votre contrôle.`) : null,
      ]),
      chk.embargo && !c.blacklisted ? h('div.small.warn-text', `⚠ Pays sous embargo : à la tranche du contrôle, amende d'environ ${money(chk.embargo.fine)}, et votre siège partirait à ${PORTS[chk.embargo.port].name}.`) : null,
      h('div.rival-attacks', [
        attackButton(app, c, 'smear'),
        attackButton(app, c, 'pricewar'),
        attackButton(app, c, 'payments'),
        attackButton(app, c, 'bank'),
        attackButton(app, c, 'crew'),
      ]),
      plotsByMeAgainst(app, c),
    ]));
  }
  if (!rivalsOf(state, me.id).length) box.append(h('p.muted', 'Plus aucun concurrent en lice.'));
  return box;
}
// Côté victime, en tête de l'onglet : qui achète vos parts, où il en est, et vos deux parades.
function stakeAlert(app, me, st) {
  const { state } = app;
  const buyer = state.companies[st.by], C = TK.TAKEOVER.control;
  const back = TK.canBuyBack(state, me.id), chance = TK.reprieveChance(me), rp = TK.reprieveOf(state, me);
  const price = TK.slicePrice(state, me, buyer);
  return h('div.bid-banner.stake-alert', [
    h('div', [h('b', `⚠ ${buyer.name} achète vos parts : ${pcOf(st.n)} %.`), ` Au bout de ${C} tranches, elle prend le contrôle de votre compagnie.`]),
    h('div.stake', [stakeLine(state, me, me, 'Vos parts :'), stakeTiles(state, me)]),
    h('div.stake-foot', [
      h('span.grow', `Chaque tranche qu'elle achète verse ${money(price * TK.TAKEOVER.inject)} dans votre caisse.`),
      h('button.btn.small', { disabled: !back.ok, title: back.ok ? `Vous lui rachetez une tranche au prix du jour : ${money(back.price)} payés comptant.` : back.why, onclick: () => buyBackDialog(app) }, `Racheter une tranche · ${money(back.price)}`),
      h('button.btn.small', { disabled: st.asked || !!rp, title: rp ? `Vos actionnaires vous ont donné jusqu'au ${date(rp.until, true)}.` : st.asked ? 'Une demande par tranche : vous avez déjà demandé depuis la dernière.' : `Vos actionnaires bloquent toute tranche pendant six mois s'ils acceptent : ${pct(chance * 100)} de chances (selon votre confiance ; moins à chaque nouvelle demande).`, onclick: () => reprieveDialog(app) }, `Demander six mois (${pct(chance * 100)})`),
    ]),
  ]);
}
// Style de jeu d'un concurrent de l'ordinateur (data/aistyles.js) : à qui l'on a affaire.
function styleLine(c) {
  const S = AI_STYLES[c.ai?.style];
  return S ? h('div.small.rival-style', [h('span', S.icon), ' ', h('b', S.name), h('span.muted', ' · '), h('span.muted', S.line)]) : null;
}
function plotsByMeAgainst(app, c) {
  const { state } = app;
  const mine = P.plotsBy(state, app.ui.activeCompany).filter((p) => p.target === c.id && P.ATTACKS[p.kind]);
  if (!mine.length) return null;
  return h('div.small.muted', mine.map((p) => `${P.ATTACKS[p.kind].name} en cours jusqu'au ${date(p.until, true)}. `));
}
const ATTACK_TEXT = {
  smear: () => `Une campagne de presse : environ ${P.SMEAR_WEEKLY} point de confiance et de vertu perdu chaque semaine pendant huit semaines. Sa confiance baisse, son prix de rachat aussi.`,
  pricewar: () => `Dans un port de votre choix, pendant deux mois, les chargeurs lui paient le fret ${Math.round(P.PRICEWAR_CUT * 100)} % moins cher.`,
  payments: () => `Un chargeur dont vous êtes le partenaire fidèle fait traîner ses paiements pendant trois mois (${P.PAYMENT_DELAY[0]} à ${P.PAYMENT_DELAY[1]} jours de retard).`,
  bank: () => `Vos relations font pression sur sa banque : son plafond de crédit est divisé par deux pendant six mois.`,
  crew: () => `Vos recruteurs débauchent les meilleurs marins d'un de ses navires : il perd un point d'expérience, un de vos navires en gagne un.`,
};
function attackButton(app, c, kind) {
  const A = P.ATTACKS[kind];
  const me = app.state.companies[app.ui.activeCompany];
  const locked = (me.level ?? 0) < A.minLevel;
  return h('button.btn.small.ghost.attack-btn', { title: locked ? `Niveau ${A.minLevel + 1} requis` : ATTACK_TEXT[kind](), disabled: locked, onclick: () => attackDialog(app, c.id, kind) }, A.name);
}

// ---------- Acheter une tranche ----------
export async function sliceDialog(app, targetId) {
  const { state } = app;
  const me = app.ui.activeCompany, my = state.companies[me];
  const c = state.companies[targetId];
  const chk = TK.canBuySlice(state, me, targetId);
  if (!chk.ok) { toast(chk.why, { kind: 'warn' }); return; }
  const pv = TK.takeoverPreview(state, me, targetId), C = TK.TAKEOVER.control, n = chk.held + 1;
  const ok = await confirmBox(chk.last ? `Prendre le contrôle de ${c.name} ?` : `Acheter une tranche de ${c.name} ?`, h('div', [
    h('p', `Une tranche (${pcOf(1)} % des parts) : ${money(chk.price)} payés comptant. ${money(chk.price * TK.TAKEOVER.inject)} entrent dans la caisse de ${c.name}, le reste va aux porteurs qui vendent.`),
    chk.last
      ? h('p', `C'est la ${C}e tranche : vous prenez le contrôle, sans rien payer de plus. Vous reprenez ${pv.ships} navire(s), ses commandes et ses contrats, ${money(pv.cash)} de liquidités (dont l'argent de vos tranches) et ${money(pv.debt)} de dettes.`)
      : h('p', `Vous en détiendrez ${pcOf(n)} %. Il en faut ${C} pour le contrôle, une par mois au plus : encore ${C - n} après celle-ci, environ ${money((C - n) * chk.price)} au prix du jour (il monte avec sa valeur nette, donc avec l'argent que vos tranches lui versent).`),
    chk.last ? null : h('p', `${c.name} l'apprendra. Elle pourra vous racheter une tranche au prix du jour, ou demander six mois à ses actionnaires (${pct(TK.reprieveChance(c) * 100)} de chances).`),
    chk.last ? null : h('p.small.muted', `Vos tranches ne se revendent pas : si ${c.name} fait faillite avant votre contrôle, elles sont perdues. Si l'une de vous deux entre sur la liste noire, elles vous sont remboursées au prix payé.`),
    h('p', [`Au contrôle, votre confiance passerait de ${Math.floor(my.confidence ?? 0)} à environ ${Math.floor(pv.confidence)}, votre vertu de ${Math.floor(my.virtue ?? 0)} à environ ${Math.floor(pv.virtue)}.`, pv.infamy > (my.infamy || 0) + 0.5 ? ' Vous hériteriez aussi d\'une part de son infamie.' : null]),
    crossesLine(my, pv.infamy - (my.infamy || 0)) ? h('p.warn-text', `⛔ Son infamie porterait la vôtre à ${Math.round(pv.infamy + (my.secretInfamy || 0))} : à ${BLACKLIST.infamy}, votre compagnie entrerait sur la liste noire internationale, pour toujours.`) : null,
    chk.embargo ? embargoWarning(state, chk.embargo) : null,
  ]), chk.last ? `Prendre le contrôle · ${money(chk.price + (chk.embargo?.fine || 0))}` : `Acheter · ${money(chk.price)}`);
  if (!ok) return;
  const r = app.act(() => TK.buySlice(state, me, targetId, state.queuedNotes ??= []), { sound: 'cash' });
  if (r?.ok && !r.control) toast(`Vous détenez ${pcOf(r.n)} % de ${c.name}.`, { kind: 'money', timeout: 6000 });
}

// Place financière qui rachèterait une compagnie d'un pays sous embargo (règle n° 1 : avant de décider).
function embargoWarning(state, e) {
  const F = FLAGS[PORTS[e.port].flag];
  return h('div.warn-card.card', [h('div.card-main', [
    h('div.card-title', '⚠ Sanctions : votre place financière vous expulserait'),
    h('div.card-sub', `Cette compagnie est installée dans un pays sous embargo (${F.name}). Basée sur une place financière, la vôtre paierait au contrôle une amende d'environ ${money(e.fine)} (la moitié de ce que ses parts vous auront coûté), et devrait quitter son port : votre siège partirait à ${PORTS[e.port].name}, sous pavillon ${F.name} (impôt ${Math.round(F.tax * 100)} %, prêts à ${Math.round(F.rate * 100)} %, réputation de départ basse), et vous perdriez l'avantage de la place financière.`),
    h('div.card-sub.muted', 'Pour un conquérant, mieux vaut la prendre en dernier : la victoire tombe avant l\'expulsion.'),
  ])]);
}

// ---------- Un coup de concurrence ----------
async function attackDialog(app, targetId, kind) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const c = state.companies[targetId], A = P.ATTACKS[kind];
  const opts = { kind, target: targetId };
  let picker = null;
  if (kind === 'pricewar') {
    const ports = [...new Set(shipsOf(state, targetId).map((s) => s.voyage?.to || s.port).filter(Boolean))];
    const list = [...ports, ...PORT_IDS.filter((p) => !ports.includes(p))];
    picker = h('select.input', { 'aria-label': 'Port' }, list.map((p) => h('option', { value: p }, `${portName(p)}${ports.includes(p) ? ' — ses navires y vont' : ''}`)));
  } else if (kind === 'payments') {
    const loyal = Object.keys(CLIENTS).filter((id) => relationOf(state.companies[me], id).loyalty >= LOYAL);
    if (!loyal.length) { toast('Aucun chargeur ne vous est assez fidèle pour vous rendre ce service.', { kind: 'warn' }); return; }
    picker = h('select.input', { 'aria-label': 'Chargeur' }, loyal.map((id) => h('option', { value: id, 'data-no-tr': '' }, `${CLIENTS[id].name}${relationOf(c, id).deliveries ? ' ✓' : ''}`)));
  } else if (kind === 'crew') {
    const vets = shipsOf(state, targetId).filter((s) => pointsEarned(s) > 0);
    const mine = shipsOf(state, me).filter((s) => pointsEarned(s) < XP_STEPS.length);
    if (!vets.length || !mine.length) { toast(vets.length ? 'Aucun de vos équipages ne peut encore progresser.' : 'Aucun de ses équipages n\'a encore d\'expérience.', { kind: 'warn' }); return; }
    picker = h('div.form-row', [
      h('select.input.crew-from', { 'aria-label': 'Navire visé' }, vets.map((s) => h('option', { value: s.id }, `${s.name} — ${pointsEarned(s)} pts`))),
      h('span', '→'),
      h('select.input.crew-to', { 'aria-label': 'Votre navire' }, mine.map((s) => h('option', { value: s.id }, s.name))),
    ]);
  }
  const read = () => {
    if (kind === 'pricewar') opts.port = picker.value;
    if (kind === 'payments') opts.client = picker.value;
    if (kind === 'crew') { opts.ship = Number(picker.querySelector('.crew-from').value); opts.toShip = Number(picker.querySelector('.crew-to').value); }
    return opts;
  };
  const priceEl = h('b'), whyEl = h('div.small.warn-text');
  const update = () => { read(); priceEl.textContent = money(P.attackPrice(state, kind, opts)); whyEl.textContent = P.attackCheck(state, me, kind, opts) || ''; };
  picker?.addEventListener?.('change', update);
  update();
  const v = await dialog({
    title: `${A.name} contre ${c.name}`,
    body: h('div', [
      h('p', ATTACK_TEXT[kind]()),
      picker,
      h('p', ['Coût : ', priceEl, ` · vertu −${A.rep} à coup sûr (le milieu jase).`]),
      h('p.small.muted', [`${c.name} en entendra parler (une rumeur, sans votre nom) et pourra parer le coup en payant. Risque que l'affaire s'ébruite : ${pct(A.expose * 100)}.`, A.scandal.fine ? ` Scandale : vertu −${A.scandal.rep} et amende de ${money(A.scandal.fine)}.` : ` Scandale : vertu −${A.scandal.rep}.`]),
      whyEl,
    ]),
    buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: 'Lancer', value: 'go', kind: 'danger' }],
  });
  if (v !== 'go') return;
  read();
  const r = app.act(() => app.withRng((rng) => P.orderAttack(state, rng, me, opts)), { sound: 'pay' });
  if (r?.ok) toast('C\'est lancé.', { timeout: 3000 });
}

// ---------- Côté victime ----------
async function buyBackDialog(app) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany], st = TK.stakeOf(state, me), back = TK.canBuyBack(state, me.id);
  if (!st) return;
  if (!back.ok) { toast(back.why, { kind: 'warn' }); return; }
  const buyer = state.companies[st.by];
  if (!(await confirmBox('Racheter une tranche de vos parts ?', `Vous payez ${money(back.price)} comptant à ${buyer.name}, qui n'en détiendra plus que ${pcOf(st.n - 1)} %. Elle pourra en racheter une le mois suivant.`, `Racheter · ${money(back.price)}`))) return;
  const r = app.act(() => TK.buyBack(state, me.id, state.queuedNotes ??= []), { sound: 'pay' });
  if (r?.ok) toast(r.n ? `${buyer.name} ne détient plus que ${pcOf(r.n)} % de vos parts.` : `${buyer.name} ne détient plus aucune de vos parts.`, { kind: 'money', timeout: 6000 });
}
async function reprieveDialog(app) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany], st = TK.stakeOf(state, me);
  if (!st) return;
  const chance = TK.reprieveChance(me);
  if (!(await confirmBox('Demander six mois à vos actionnaires ?', `S'ils acceptent (${pct(chance * 100)} de chances, selon votre confiance ; moins à chaque nouvelle demande), personne ne pourra acheter vos parts pendant six mois. Une demande par tranche achetée contre vous.`, `Demander (${pct(chance * 100)})`))) return;
  const r = app.act(() => app.withRng((rng) => TK.askReprieve(state, rng, me.id)));
  if (r?.ok) toast(r.granted ? `Vos actionnaires vous font confiance : six mois, jusqu'au ${date(r.until, true)}.` : 'Vos actionnaires refusent : les tranches continuent.', { kind: r.granted ? 'money' : 'bad', timeout: 8000 });
  else if (r?.msg) toast(r.msg, { kind: 'warn' });
}
export async function counterDialog(app, plotId) {
  const { state } = app;
  const p = P.plotsAgainst(state, app.ui.activeCompany).find((x) => x.id === plotId);
  if (!p) return;
  const what = { sabotage: 'Mettre des gardes à bord pour un mois', payments: 'Mandater un cabinet de recouvrement', bank: 'Passer chez une autre banque', pricewar: 'Riposte commerciale', smear: 'Contre-campagne de presse', crew: 'Prime de fidélité à l\'équipage' }[p.kind];
  const ok = await confirmBox(`${what} ?`, P.attackRumour(state, p), `${what} · ${money(p.counter)}`);
  if (!ok) return;
  const r = app.act(() => P.counterPlot(state, app.ui.activeCompany, plotId), { sound: 'pay' });
  if (r?.ok) toast('Coup paré.', { timeout: 3000 });
}
