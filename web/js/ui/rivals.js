// Victoire ⚓ → Concurrents : racheter une compagnie, ou lui compliquer la vie (coups de concurrence).
// Et, côté victime : l'offre de rachat (demander six mois, vendre), parer un coup.
import { CLIENTS } from '../data/clients.js';
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { netWorth, shipsOf, portName, rivalsOf } from '../sim/core.js';
import { relationOf, LOYAL } from '../sim/clients.js';
import { pointsEarned, XP_STEPS } from '../sim/crew.js';
import * as P from '../sim/plots.js';
import * as TK from '../sim/takeover.js';
import { crossesLine, BLACKLIST } from '../sim/shadow.js';
import { h, money, dec, date, pct, dialog, confirmBox, toast } from './dom.js';
import { logoBadge } from './logos.js';
import { AI_STYLES } from '../data/aistyles.js';

const badge = (c, size = 34) => h('span.badge-wrap', { html: logoBadge(c.logo, c.color, size) });

// ---------- L'onglet ----------
const times = (x) => `×${dec(Math.max(0, x), 1)}`;
// Jauge de taille : dix tuiles au médaillon de l'acheteur, remplies à mesure qu'il approche de la taille requise
// (TAKEOVER.size fois la valeur nette de la cible) ; le repère au bout dit le seuil.
function sizeTiles(holder, gauge, label) {
  const n = Math.floor(gauge * 10 + 1e-9);
  return h('div.stake-tiles', [
    ...Array.from({ length: 10 }, (_, i) => (i < n
      ? h('div.stake-tile.held', { style: { borderColor: holder.color } }, [h('span.badge-wrap', { html: logoBadge(holder.logo, holder.color, 28) })])
      : h('div.stake-tile'))),
    h('div.stake-ctrl', [h('span', label)]),
  ]);
}
// Encadré rose : un concurrent approche de la taille qui lui permet de racheter votre compagnie (règle n° 1).
function preyBox(state, me, o) {
  const T = TK.TAKEOVER, ratio = TK.sizeRatio(state, o, me), able = TK.canTakeover(state, o.id, me.id).ok;
  return h('div.bid-banner.stake-alert', [
    h('div', [
      h('b', able ? `⚠ ${o.name} peut racheter votre compagnie.` : `⚠ ${o.name} pèse ${times(ratio)} votre compagnie.`),
      able ? ` Son offre peut arriver d'un jour à l'autre (${money(TK.takeoverPrice(state, me, o))}).`
        : (o.level ?? 0) >= T.minLevel ? ` À ${times(T.size)}, elle pourra faire une offre à vos actionnaires.`
          : ` À ${times(T.size)} et au niveau ${T.minLevel + 1}, elle pourra faire une offre à vos actionnaires.`,
    ]),
    h('div.stake', [
      h('div.stake-top', [h('span', 'Sa taille : '), h('b', `${times(ratio)} la vôtre`), h('span', ` · rachat possible à ${times(T.size)}`)]),
      sizeTiles(o, TK.sizeGauge(state, o, me), `rachat : ${times(T.size)}`),
    ]),
    h('div.stake-foot', [h('span.grow', `Pour lui échapper : grandir plus vite qu'elle. Si l'offre arrive, vous aurez ${T.bidDays} jours et pourrez demander six mois à vos actionnaires.`)]),
  ]);
}
export function rivalsTab(app) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany];
  const T = TK.TAKEOVER, lo = Math.round(T.premium * 100), hi = Math.round((T.premium + 100 * T.premiumTrust) * 100);
  const box = h('div.rivals');
  box.append(h('p.small.muted', { title: `Taille : votre valeur nette doit atteindre ${dec(T.size, 1)} fois celle de la cible (les valeurs nettes du classement). Prix : sa valeur nette plus une prime de ${lo} % (confiance 0) à ${hi} % (confiance 100), payé avec votre trésorerie nette (liquidités moins dettes et prêts sur cargaison), sans emprunt. Les rachats s'ouvrent au niveau ${T.minLevel + 1}, un seul par an. Une compagnie de la liste noire ne s'achète pas, n'achète personne et ne compte pas pour « Seul maître à bord ». Parmi les compagnies de l'ordinateur, seules les conquérantes rachètent. Une compagnie de l'ordinateur accepte aussitôt ; un joueur a ${T.bidDays} jours pour réagir. Chaque coup contre un concurrent vous coûte de la vertu, peut faire scandale, et la victime en entend parler.` },
    `Racheter un concurrent : peser ${dec(T.size, 1)} fois sa valeur nette, puis payer sa valeur nette + ${lo} à ${hi} % (selon sa confiance), comptant. Un rachat par an, dès le niveau ${T.minLevel + 1}.`));
  const mine = TK.reprieveOf(state, me);
  if (mine) box.append(h('p.vic-claimed', `Vos actionnaires vous ont donné jusqu'au ${date(mine.until, true)} : aucun rachat de votre compagnie possible d'ici là.`));
  const bid = TK.pendingBid(state, me.id);
  if (bid) box.append(h('div.bid-banner', [h('b', `Offre de rachat de ${state.companies[bid.by].name} : ${money(bid.price)}`), ` · elle aboutira le ${date(bid.until, true)} si elle tient toujours. `, h('button.btn.small', { onclick: () => bidDialog(app, bid.id) }, 'Réagir')]));
  const rivals = rivalsOf(state, me.id);
  if (TK.outOfTakeovers(me)) box.append(h('p.vic-claimed', 'Sur la liste noire, votre compagnie est hors du jeu des rachats : personne ne peut la racheter, elle ne rachète personne. Il reste à ruiner vos concurrents.'));
  else {
    // Qui approche de la taille requise pour vous racheter (le plus gros d'abord) ?
    const near = rivals.filter((o) => TK.mayBuy(o) && o.id !== bid?.by && TK.sizeRatio(state, o, me) >= T.size * T.warnAt)
      .sort((a, b) => TK.sizeRatio(state, b, me) - TK.sizeRatio(state, a, me));
    for (const o of near) box.append(preyBox(state, me, o));
  }
  for (const c of rivals) {
    const chk = TK.canTakeover(state, me.id, c.id);
    const lv = c.level ?? 0;
    const price = chk.price ?? TK.takeoverPrice(state, c, me);
    const pc = Math.round((price / Math.max(T.minWorth, netWorth(state, c.id)) - 1) * 100);
    box.append(h('div.rival-card', [
      h('div.rival-head', [
        badge(c),
        h('div.grow', [
          h('b', { 'data-no-tr': '' }, c.name), c.human ? null : h('span.muted.small', ' (ordinateur)'),
          h('div.small.muted', `Niveau ${lv + 1} · ${shipsOf(state, c.id).length} navires · réputation ${Math.floor(c.reputation)} (🤝 ${Math.floor(c.confidence ?? c.reputation)} · 💚 ${Math.floor(c.virtue ?? c.reputation)}) · valeur nette ${money(netWorth(state, c.id))}`),
          styleLine(c),
        ]),
      ]),
      TK.outOfTakeovers(me) ? null
        : TK.outOfTakeovers(c) ? h('div.rival-buy', [h('div.grow.small.muted', 'Sur la liste noire : elle ne s\'achète pas et ne compte plus pour « Seul maître à bord ». On peut encore la ruiner.')])
          : h('div.stake', [
            h('div.stake-top', [h('span', 'Votre taille : '), h('b', `${times(chk.ratio)} la sienne`), h('span', ` · il faut ${times(T.size)}`)]),
            sizeTiles(me, TK.sizeGauge(state, me, c), chk.ratio >= T.size ? 'taille atteinte' : `rachat : ${times(T.size)}`),
            h('div.stake-foot', [
              h('div.grow', [h('span', { title: `Prime de ${lo} % à ${hi} % selon sa confiance ; une place financière la réduit.` }, `Prix : sa valeur nette + ${pc} % = `), h('b', money(price)),
                chk.ok ? null : h('div.small.muted', chk.small ? 'Pas encore : grandissez, ou affaiblissez-la.' : chk.why)]),
              h('button.btn.small.primary', { disabled: !chk.ok, onclick: () => takeoverDialog(app, c.id) }, `Racheter · ${money(price)}`),
            ]),
          ]),
      chk.embargo && !chk.out ? h('div.small.warn-text', `⚠ Pays sous embargo : en plus du prix, amende de ${money(chk.embargo.fine)}, et votre siège partirait à ${PORTS[chk.embargo.port].name}.`) : null,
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
  if (!rivals.length) box.append(h('p.muted', 'Plus aucun concurrent en lice.'));
  return box;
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
// Le prix sur le bouton (revue des boutons, 2026-12-07) ; « dès » quand il dépend d'un choix fait dans la fenêtre (port, navire).
function attackFrom(state, target, kind) {
  if (kind === 'pricewar') return { price: Math.min(...PORT_IDS.map((port) => P.attackPrice(state, kind, { target, port }))), from: true };
  if (kind === 'crew') {
    const prices = shipsOf(state, target).filter((s) => pointsEarned(s) > 0).map((s) => P.attackPrice(state, kind, { target, ship: s.id }));
    return prices.length ? { price: Math.min(...prices), from: new Set(prices).size > 1 } : { price: P.attackPrice(state, kind, { target }), from: false };
  }
  return { price: P.attackPrice(state, kind, { target }), from: false };
}
function attackButton(app, c, kind) {
  const A = P.ATTACKS[kind];
  const me = app.state.companies[app.ui.activeCompany];
  const locked = (me.level ?? 0) < A.minLevel;
  const { price, from } = attackFrom(app.state, c.id, kind);
  return h('button.btn.small.ghost.attack-btn', { title: locked ? `Niveau ${A.minLevel + 1} requis` : ATTACK_TEXT[kind](), disabled: locked, onclick: () => attackDialog(app, c.id, kind) },
    from ? `${A.name} · dès ${money(price)}` : `${A.name} · ${money(price)}`);
}

// ---------- Racheter ----------
export async function takeoverDialog(app, targetId) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const c = state.companies[targetId];
  const chk = TK.canTakeover(state, me, targetId);
  if (!chk.ok) { toast(chk.why, { kind: 'warn' }); return; }
  const pv = TK.takeoverPreview(state, me, targetId);
  const ok = await confirmBox(`Racheter ${c.name} ?`, h('div', [
    h('p', `Prix : ${money(pv.price)} payés comptant (sa valeur nette, ${money(pv.worth)}, plus la prime à ses actionnaires).`),
    h('p', `Vous reprenez ${pv.ships} navire(s), ses commandes et ses contrats, ${money(pv.cash)} de liquidités et ${money(pv.debt)} de dettes.`),
    h('p', [`Votre confiance passerait de ${Math.floor(state.companies[me].confidence ?? 0)} à environ ${Math.floor(pv.confidence)}, votre vertu de ${Math.floor(state.companies[me].virtue ?? 0)} à environ ${Math.floor(pv.virtue)}.`, pv.infamy > (state.companies[me].infamy || 0) + 0.5 ? ' Vous hériteriez aussi d\'une part de son infamie.' : null]),
    crossesLine(state.companies[me], pv.infamy - (state.companies[me].infamy || 0)) ? h('p.warn-text', `⛔ Son infamie porterait la vôtre à ${Math.round(pv.infamy + (state.companies[me].secretInfamy || 0))} : à ${BLACKLIST.infamy}, votre compagnie entrerait sur la liste noire internationale, pour toujours.`) : null,
    h('p.small.muted', 'Un rachat par an : le suivant devra attendre douze mois.'),
    c.human ? h('p.warn-text', `${c.name} est dirigée par un joueur : il aura ${TK.TAKEOVER.bidDays} jours pour réagir (demander un délai à ses actionnaires).`) : null,
    chk.embargo ? embargoWarning(state, chk.embargo, state.companies[me]) : null,
  ]), c.human ? 'Faire l\'offre' : `Racheter · ${money(pv.price + (chk.embargo?.fine || 0))}`);
  if (!ok) return;
  const r = app.act(() => TK.makeBid(state, me, targetId, state.queuedNotes ??= []), { sound: 'cash' });
  if (r?.ok) toast(r.bid ? `Offre déposée : ${c.name} a ${TK.TAKEOVER.bidDays} jours pour réagir.` : `${c.name} est à vous.`, { kind: 'money', timeout: 6000 });
}

// Place financière qui rachèterait une compagnie d'un pays sous embargo (règle n° 1 : avant de décider).
function embargoWarning(state, e, buyer) {
  const F = FLAGS[PORTS[e.port].flag];
  return h('div.warn-card.card', [h('div.card-main', [
    h('div.card-title', '⚠ Sanctions : votre place financière vous expulserait'),
    h('div.card-sub', `Cette compagnie est installée dans un pays sous embargo (${F.name}). Basée sur une place financière, la vôtre paierait une amende de ${money(e.fine)} en plus du prix, et devrait quitter son port : votre siège partirait à ${PORTS[e.port].name}, sous pavillon ${F.name} (impôt ${Math.round(F.tax * 100)} %, prêts à ${Math.round(F.rate * 100)} %, réputation de départ basse), et vous perdriez l'avantage de la place financière.`),
    buyer.depot ? h('div.card-sub', 'Votre entrepôt fermerait aussi : stock vendu au cours, bâtiment revendu à moitié prix.') : null,
    h('div.card-sub.muted', 'Pour un conquérant, mieux vaut la racheter en dernier : la victoire tombe avant l\'expulsion.'),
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
export async function bidDialog(app, bidId) {
  const { state } = app;
  const bid = (state.bids || []).find((b) => b.id === bidId && b.status === 'pending');
  if (!bid) return;
  const me = state.companies[bid.target], buyer = state.companies[bid.by];
  const chance = TK.reprieveChance(me);
  const v = await dialog({
    title: `${buyer.name} veut racheter ${me.name}`,
    body: h('div', [
      h('p', `${buyer.name} propose ${money(bid.price)} à vos actionnaires. Sans réaction, la vente se fera le ${date(bid.until, true)} si l'offre tient toujours : la partie serait alors finie pour ${me.name}.`),
      h('p', `L'offre tombe d'elle-même si, d'ici là, il ne pèse plus ${dec(TK.TAKEOVER.size, 1)} fois votre valeur nette (${dec(Math.max(0, TK.sizeRatio(state, buyer, me)), 1)} fois aujourd'hui) ou n'a plus de quoi payer.`),
      bid.asked ? h('p.muted', 'Vous avez déjà demandé un délai pour cette offre.')
        : h('p', `Vous pouvez demander six mois à vos actionnaires pour redresser la barre : ${pct(chance * 100)} de chances qu'ils acceptent (selon votre confiance ; moins à chaque nouvelle demande). Ils vous protégeraient alors de tout rachat pendant six mois.`),
    ]),
    buttons: [
      { label: 'Vendre maintenant', value: 'sell', kind: 'ghost' },
      { label: 'Plus tard', value: null, kind: 'ghost' },
      bid.asked ? null : { label: `Demander six mois (${pct(chance * 100)})`, value: 'ask', kind: 'primary' },
    ].filter(Boolean),
  });
  if (v === 'ask') {
    const r = app.act(() => app.withRng((rng) => TK.askReprieve(state, rng, bidId)));
    if (r?.ok) toast(r.granted ? `Vos actionnaires vous font confiance : six mois, jusqu'au ${date(r.until, true)}.` : 'Vos actionnaires refusent : l\'offre tient toujours.', { kind: r.granted ? 'money' : 'bad', timeout: 8000 });
  } else if (v === 'sell') {
    if (await confirmBox('Vendre votre compagnie ?', `${buyer.name} rachète ${me.name} pour ${money(bid.price)} : la partie est finie pour vous.`, 'Vendre')) app.act(() => TK.acceptBid(state, bidId, state.queuedNotes ??= []));
  }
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
