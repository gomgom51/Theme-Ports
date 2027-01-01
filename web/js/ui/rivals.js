import { pactLine } from './pact.js';
import { buysLeft, grantedNext } from '../sim/pact.js';
import { creditLimit } from '../sim/core.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { rivalsOf, imageValue } from '../sim/core.js';
import { honoursHeld } from '../sim/honours.js';
import { raceTab } from './victory.js';
import { lotCard, purse } from './companylot.js';
import { worthChart } from './worthchart.js';
import { afterLine, offerWindow, shipShelf } from './companyoffer.js';
import { tr } from '../i18n.js';
import * as TK from '../sim/takeover.js';
import { FORCED } from '../sim/forcedsale.js';
import { forcedWarning } from './forcedsale.js';
import { CHEST, distressSale, chestWhy, buyDistressed } from '../sim/chest.js';
import { h, money, num, numMax1, dec, date, pct, pctOf, oddsText, dialog, confirmBox, toast, } from './dom.js';
import { logoBadge } from './logos.js';

// ---------- La page de la médaille 🚩 ----------
const times = (x) => `×${dec(Math.max(0, x), 1)}`;
const SIZE = () => `×${numMax1(TK.TAKEOVER.size)}`; // la taille requise pour un rachat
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
  const T = TK.TAKEOVER, ratio = TK.sizeRatio(state, o, me), able = TK.canTakeover(state, o.id, me.id).ok, odds = TK.takeoverOdds(state, o, me, T.offerMax).p;
  return h('div.bid-banner.stake-alert', [
    h('div', [
      h('b', able ? `⚠ ${o.name} peut racheter votre compagnie.` : `⚠ ${o.name} pèse ${times(ratio)} votre compagnie.`),
      able ? ` Son offre peut arriver d'un jour à l'autre. À +${pctOf(T.offerMax)}, vos actionnaires vendraient avec ${oddsText(odds)} de chances.`
        : (o.level ?? 0) >= T.minLevel ? ` À ${times(T.size)}, elle pourra faire une offre à vos actionnaires.`
          : ` À ${times(T.size)} et au niveau ${T.minLevel + 1}, elle pourra faire une offre à vos actionnaires.`,
    ]),
    h('div.stake', [
      h('div.stake-top', [h('span', 'Sa taille : '), h('b', `${times(ratio)} la vôtre`), h('span', ` · rachat possible à ${times(T.size)}`)]),
      chestLine(o),
      sizeTiles(o, TK.sizeGauge(state, o, me), `rachat : ${SIZE()}`),
    ]),
    h('div.stake-foot', [h('span.grow', `Pour lui échapper : grandir plus vite qu'elle ; votre réputation retient aussi vos actionnaires. Si l'offre arrive, ils votent au bout de ${T.bidDays} jours, et vous pourrez leur demander six mois.`)]),
    able && odds < FORCED.aiOdds ? h('div.small', forcedWarning()) : null, // règle n° 1 : ce qu'elle peut faire d'abord, avant qu'elle le fasse
  ]);
}
// ---------- Le trésor de guerre (sim/chest.js) ----------
// La compagnie en difficulté de l'année, en vente un mois : son prix, ce qu'elle met dans le trésor de guerre, ce qui manque pour l'acheter.
function saleBox(app, me) {
  const { state } = app, S = distressSale(state), why = S && chestWhy(state, me.id);
  if (!S) return null;
  return h('div.sale-box', [
    h('div.grow', [
      h('b', `À vendre jusqu'au ${date(S.until, true)} : ${S.name}, en difficulté`),
      h('div', [h('span', 'Prix : '), h('b', money(S.price)), h('span', ' · dans votre trésor de guerre : '), h('b', money(S.value))]),
      h('div.small.muted', why || 'La première compagnie qui paie l\'a.'),
    ]),
    h('button.btn.small.primary', { disabled: !!why, title: chestTip(), onclick: () => distressDialog(app) }, 'Racheter et démanteler'),
  ]);
}
const chestTip = () => `Une fois par an à partir de la troisième année, une compagnie en difficulté est à vendre ${CHEST.days} jours, à la moitié de sa valeur. Elle est démantelée le jour même, et toute sa valeur va au trésor de guerre. Il ne paie que le prix et les frais d'un rachat, et compte dans votre taille quand vous visez un concurrent. Il ne vous protège pas, et ne compte ni au classement, ni à la banque, ni pour vos actionnaires.`;
export async function distressDialog(app) {
  const { state } = app, me = app.ui.activeCompany, c = state.companies[me], S = distressSale(state), why = chestWhy(state, me);
  if (why) { toast(why, { kind: 'warn' }); return; }
  const left = buysLeft(c), before = c.virtue ?? 0;
  const ok = await confirmBox(`Racheter ${S.name} ?`, h('div', [
    h('p', `${S.name} est démantelée le jour même : aucun navire ne rejoint votre flotte. Toute sa valeur, ${money(S.value)}, va à votre trésor de guerre.`),
    h('p', 'Ce trésor ne paie que le prix et les frais d\'un rachat, et compte dans votre taille quand vous visez un concurrent. Il ne vous protège pas d\'un rachat.'),
    h('p', `Prix : ${money(S.price)} comptant. Votre vertu passerait de ${Math.floor(before)} à ${Math.floor(Math.max(0, before - TK.BREAK.virtue))}.`),
    Number.isFinite(left) ? h('p', left === 1 ? 'Elle use votre dernière tentative de rachat.' : `Elle use une de vos ${left} tentatives de rachat.`) : null,
  ]), `Racheter et démanteler · ${money(S.price)}`, { pay: true });
  if (!ok) return;
  const r = app.act(() => buyDistressed(state, me), { sound: 'pay' });
  if (r?.ok) toast(`${r.sale.name} est démantelée. Votre trésor de guerre : ${money(r.chest)}.`, { kind: 'money', timeout: 8000 });
}
// Sur la carte d'une compagnie qui en a un, la vôtre ou une autre : chacun voit ce qu'elle peut mettre dans un rachat (règle n° 1).
const chestLine = (c) => (TK.chestOf(c) > 0 ? h('div.rank-chest', { title: chestTip() }, [h('span', 'Trésor de guerre : '), h('b', money(TK.chestOf(c)))]) : null);
// La page 🚩 : la course (ui/victory.js raceTab), où chaque concurrente est une compagnie à vendre (ui/companylot.js) ; une
// compagnie sortie dit comment. Au-dessus, côté victime : l'offre de rachat
// (demander six mois, vendre), qui approche de la taille pour vous racheter.
export function rankingTab(app) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany];
  const T = TK.TAKEOVER, notes = [], barred = TK.outOfTakeovers(me);
  // Vos tentatives sont comptées dans l'en-tête ; ici, seulement quand il n'y en a plus : comment en gagner.
  const left = buysLeft(me), waiting = grantedNext(me);
  if (!left && waiting) notes.push(h('p.small.muted', waiting ? `${waiting} tentative(s) de rachat vous attendent : signez votre prochaine promesse (Bureau → Actionnaires).`
    : 'Aucune tentative de rachat : promettez des rachats à vos actionnaires (Bureau → Actionnaires), et tenez la promesse.'));
  const mine = TK.reprieveOf(state, me);
  if (mine) notes.push(h('p.vic-claimed', `Vos actionnaires vous ont donné jusqu'au ${date(mine.until, true)} : aucun rachat de votre compagnie possible d'ici là.`));
  const sale = saleBox(app, me);
  if (sale) notes.push(sale);
  const bid = TK.pendingBid(state, me.id);
  if (bid) notes.push(h('div.bid-banner', [h('b', `Offre de rachat de ${state.companies[bid.by].name} : ${money(bid.price)}`), ` · vos actionnaires votent le ${date(bid.until, true)} si elle tient toujours : ${oddsText(bid.odds ?? 1)} de chances qu'ils vendent. `, h('button.btn.small', { onclick: () => bidDialog(app, bid.id) }, 'Réagir')]));
  if (barred) notes.push(h('p.vic-claimed', 'Sur la liste noire, votre compagnie ne rachète plus personne : il reste à ruiner vos concurrents. Rachetée, elle serait démantelée.'));
  // Qui approche de la taille requise pour vous racheter (le plus gros d'abord) ?
  const near = rivalsOf(state, me.id).filter((o) => TK.mayBuy(o) && o.id !== bid?.by && TK.sizeRatio(state, o, me) >= T.size * T.warnAt)
    .sort((a, b) => TK.sizeRatio(state, b, me) - TK.sizeRatio(state, a, me));
  for (const o of near) notes.push(preyBox(state, me, o));
  return h('div.rivals', [
    raceTab(app, 'domination', { notes, more: (c, alive) => (!alive ? h('span.tag.bad', outText(state, c)) : [chestLine(c), barred ? null : purse(state, me)]),
      lot: (c, x) => lotCard(app, c, { ...x, sold: x.alive ? null : outText(state, c), tips: { rule: takeoverRuleTip(), road: x.road }, onOffer: () => takeoverDialog(app, c.id),
        // Une créance possible ou déposée se voit sans ouvrir la fiche ; sinon, sa dette est dans le détail.
        claim: claimOpen(state, me, c) ? breakBox(app, me, c) : null,
        more: () => [chestLine(c), TK.dismantled(c) && !barred ? dismantleLine(state, c) : null, barred || claimOpen(state, me, c) ? null : breakBox(app, me, c), imageLine(state, c), pactLine(c)] }) }),
    worthChart(state, me, { hunted: near.length > 0 }),
  ]);
}
const claimOpen = (state, me, c) => !!TK.breakOf(state, c.id) || TK.canBreak(state, me.id, c.id).ok;
// Pourquoi une compagnie n'est plus dans la partie.
function outText(state, r) {
  const A = r.absorbed, by = A ? state.companies[A.by]?.name || '?' : null;
  if (!A) return 'faillite';
  if (A.dismantled) return `démantelée par ${by}`;
  if (A.broken) return `brisée par ${by}`;
  return `rachetée par ${by}`;
}
// Sur la liste noire : rachetée, elle serait démantelée (sim/takeover.js dismantleFleet, règle n° 1 : avant l'offre).
function dismantleLine(state, c) {
  const F = TK.dismantleFleet(state, c.id), M = TK.DISMANTLE;
  return h('div.small.warn-text', F.pirates
    ? `⛔ Sur la liste noire : rachetée ou brisée, elle serait démantelée. ${F.sold} navire(s) vendu(s) pour vous (${money(F.proceeds)} aujourd'hui) ; ${F.pirates} navire(s) marqué(s) par l'embargo passeraient aux pirates, qui chasseraient vos navires ${M.huntDays} jours (+${pctOf(F.k)} d'attaques en zone de pirates).`
    : `⛔ Sur la liste noire : rachetée ou brisée, elle serait démantelée. ${F.sold} navire(s) vendu(s) pour vous (${money(F.proceeds)} aujourd'hui) ; aucun n'est marqué par l'embargo aujourd'hui, aucun ne passerait aux pirates.`);
}
// La porte de la créance (« briser », sim/takeover.js) : sa dette face à sa limite, qui a le plus dépensé contre elle, et
// le bouton quand vous pouvez la déposer.
function breakBox(app, me, c) {
  const { state } = app, chk = TK.canBreak(state, me.id, c.id), claim = TK.breakOf(state, c.id);
  const limit = creditLimit(state, c), debt = c.debt || 0, top = TK.breakerOf(state, c);
  const spent = TK.spentAgainst(state, c).find((x) => x.c === me);
  const lines = [
    h('div', { title: breakRuleTip() }, [h('span', 'Sa dette : '), h('b', { class: TK.overLimit(state, c) ? 'over' : '' }, `${money(debt)} pour une limite de crédit de ${money(limit)}`)]),
    h('div.small.muted', top
      ? (top.c === me ? `Vous avez le plus dépensé contre elle en un an : ${money(top.cost)}.` : `${top.c.name} a le plus dépensé contre elle en un an : ${money(top.cost)}. Vous : ${money(spent?.cost || 0)}.`)
      : 'Personne n\'a dépensé contre elle en un an.'),
    claim ? h('div.bid-wait', [h('b', claim.by === me.id ? 'Votre créance : ' : `Créance de ${state.companies[claim.by].name} : `), `échéance le ${date(claim.until, true)}, si sa dette reste au-dessus de sa limite.`])
      : chk.ok ? null : h('div.small.muted', chk.why),
  ];
  return h('div.rival-break', [
    h('div.grow', lines),
    h('button.btn.small', { class: chk.ok ? 'danger' : '', disabled: !chk.ok, onclick: () => breakDialog(app, c.id) }, 'Déposer une créance'),
  ]);
}
const breakRuleTip = () => `Une compagnie dont la dette dépasse sa limite de crédit (la part de sa flotte que la banque prête selon son pacte, plus sa confiance) peut être brisée par le concurrent qui a le plus dépensé contre elle en un an : coups du QG stratégique, chargeurs débauchés, dénonciations. Il dépose une créance, dès le niveau ${TK.TAKEOVER.minLevel + 1}, avec une tentative accordée par ses actionnaires ; elle a ${TK.BREAK.graceDays} jours pour ramener sa dette sous sa limite, sinon ses créanciers la lui cèdent : sans vote ni frais, pour sa valeur nette + ${pctOf(TK.TAKEOVER.offerMin)}, payée comptant, ses dettes reprises. Les navires gardés comptent pour la limite de vos actionnaires ; ${TK.BREAK.virtue} points de vertu en moins. Une compagnie de la liste noire est démantelée.`;
async function breakDialog(app, targetId) {
  const { state } = app;
  const me = app.ui.activeCompany, buyer = state.companies[me], c = state.companies[targetId];
  const chk = TK.canBreak(state, me, targetId);
  if (!chk.ok) { toast(chk.why, { kind: 'warn' }); return; }
  const B = TK.BREAK, pv = TK.takeoverPreview(state, me, targetId), sell = new Set(), gone = TK.dismantled(c), after = h('div.deal-after'), then = { ...pv, virtue: pv.virtue - B.virtue };
  const shelf = gone ? dismantleLine(state, c) : shipShelf(state, me, targetId, sell, (f) => after.replaceChildren(...afterLine(state, buyer, then, f)));
  if (gone) after.replaceChildren(...afterLine(state, buyer, then, null, true));
  const ok = await dialog({ title: `Briser ${c.name} ?`, wide: !gone && pv.ships > 0, buttons: [], body: (close) => h('div', [
    h('p', `Sa dette (${money(chk.debt)}) dépasse sa limite de crédit (${money(chk.limit)}). Vous déposez une créance : si sa dette n'est pas revenue sous sa limite dans ${B.graceDays} jours, ses créanciers vous la cèdent, sans vote ni frais.`),
    h('p', chk.embargo
      ? `Prix : ${money(chk.price)} (sa valeur nette + ${pctOf(TK.TAKEOVER.offerMin)}), payé comptant ce jour-là, plus ${money(chk.embargo.fine)} d'amende.`
      : `Prix : ${money(chk.price)} (sa valeur nette + ${pctOf(TK.TAKEOVER.offerMin)}), payé comptant ce jour-là.`),
    shelf, h('div.deal-title', 'Après le rachat'), after,
    gone ? h('p', `Votre vertu : ${B.virtue} points de moins pour l'avoir brisée.`) : null,
    h('p.small.muted', `La créance use une tentative de rachat accordée par vos actionnaires, qu'elle aboutisse ou non. Gardez le prix en trésorerie nette jusqu'à l'échéance : sinon, elle tombe.`),
    c.human ? h('p.warn-text', `${c.name} est dirigée par un joueur : il est prévenu aujourd'hui, avec la date.`) : null,
    chk.embargo ? embargoWarning(state, chk.embargo, buyer) : null,
    h('div.dialog-buttons', [h('button.btn.ghost', { onclick: () => close(false) }, 'Annuler'), h('button.btn.danger', { onclick: () => close(true) }, 'Déposer la créance')]),
  ]) });
  if (!ok) return;
  const r = app.act(() => TK.fileBreak(state, me, targetId, state.queuedNotes ??= [], { sell: [...sell] }));
  if (r?.ok) toast(`Créance déposée : si la dette de ${c.name} reste au-dessus de sa limite jusqu'au ${date(r.claim.until, true)}, elle est à vous.`, { kind: 'money', timeout: 8000 });
}
// Son image (distinctions tenues), comptée dans sa valeur nette, donc dans la taille et le prix d'un rachat (sim/core.js).
function imageLine(state, c) {
  const v = imageValue(state, c);
  return v > 0 ? h('div.small.muted', `Image : ${money(v)} (${honoursHeld(state, c)} distinction${honoursHeld(state, c) > 1 ? 's' : ''}), comptée dans sa valeur nette`) : null;
}
// La règle entière (survol) : taille, offre, frais, vote, attente, rythme (sim/takeover.js, choix du propriétaire 2026-12-17).
function takeoverRuleTip() {
  const T = TK.TAKEOVER, O = T.odds;
  return `Taille : votre valeur nette doit atteindre ${numMax1(T.size)} fois celle de la cible (les valeurs nettes du classement). Offre : de +${pctOf(T.offerMin)} à +${pctOf(T.offerMax)} au-dessus de sa valeur nette (une place financière paie moins), payée avec votre trésorerie nette (liquidités moins dettes et prêts sur cargaison), sans emprunt, seulement si ses actionnaires acceptent. Frais : ${pctOf(T.fee)} de sa valeur nette à chaque tentative, perdus quoi qu'il arrive. Vote des actionnaires : +${num(O.offer * 10)} points de chance par 10 % d'offre ; −${numMax1(O.rep * 100)} point par point de réputation de la cible (−${numMax1(O.repTop * 100)} au-dessus de ${O.repKnee}), et autant par point de son infamie publique, sur la même échelle, jusqu'à ${O.infamyMax} ; votre réputation, de −${num(O.buyerRep * 50)} points (0) à +${num(O.buyerRep * 50)} (100) ; face à une compagnie de la liste noire, chaque point de votre réputation au-dessus de ${O.cleanFrom} efface un point de son infamie ; −${numMax1(O.buyerInfamy * 100)} point par point de votre infamie publique (${O.infamyMax} au plus) ; chaque navire que vous lui avez pris de force depuis un an (QG stratégique) ajoute ${num(O.scare * 10)} points par 10 % de sa flotte, ${num(O.scareMax * 100)} au plus, pour une seule offre ; ${pctOf(O.max)} au plus. Après un refus, pas de nouvelle offre à ces actionnaires avant ${Math.round(T.waitDays / 30)} mois. Les rachats s'ouvrent au niveau ${T.minLevel + 1} ; chaque offre use une tentative accordée par vos actionnaires (une promesse « rachats » tenue, réunion de fin juin). Une compagnie de la liste noire n'achète personne ; rachetée, elle est démantelée. Parmi les compagnies de l'ordinateur, seules les conquérantes rachètent, avec la même règle. Les actionnaires se réunissent et votent ${T.voteDays} jours après l'offre (ceux d'un joueur au bout de ${T.bidDays} jours), à la chance affichée ce jour-là, si l'offre tient toujours ; une offre en attente à la fois.`;
}
// Une compagnie de la liste noire : ce que votre réputation efface de son infamie dans ce vote, ou ce qu'elle effacerait.
function clearedLine(buyer, target) {
  if (!target.blacklisted) return null;
  const n = Math.round(TK.clearedInfamy(buyer, target)), from = TK.TAKEOVER.odds.cleanFrom;
  return h('div.small.buyout-parts', n > 0
    ? `Votre réputation efface ${n} point(s) de son infamie : un pour chaque point au-dessus de ${from}.`
    : `Au-dessus de ${from}, chaque point de votre réputation efface un point de son infamie.`);
}

export const takeoverDialog = (app, targetId) => offerWindow(app, targetId, { ruleTip: takeoverRuleTip(), dismantle: dismantleLine, embargoWarning,
  cleared: clearedLine(app.state.companies[app.ui.activeCompany], app.state.companies[targetId]) });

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

// ---------- Côté victime ----------
export async function bidDialog(app, bidId) {
  const { state } = app;
  const bid = (state.bids || []).find((b) => b.id === bidId && b.status === 'pending');
  if (!bid) return;
  const me = state.companies[bid.target], buyer = state.companies[bid.by];
  const ask = TK.reprieveChance(me);
  const v = await dialog({
    title: `${buyer.name} veut racheter ${me.name}`,
    body: h('div', [
      h('p', `${buyer.name} propose ${money(bid.price)} à vos actionnaires (votre valeur nette + ${pctOf(bid.offer ?? TK.TAKEOVER.offerMin)}). Ils voteront le ${date(bid.until, true)} si l'offre tient toujours : ${oddsText(bid.odds ?? 1)} de chances qu'ils vendent. S'ils vendent, la partie est finie pour ${me.name}.`),
      bid.odds != null && bid.odds < 1 ? h('p.small.muted', 'Cette chance a été fixée le jour de l\'offre : son offre, votre réputation et votre infamie, les siennes.') : null,
      h('p', `L'offre tombe d'elle-même si, d'ici là, il ne pèse plus ${numMax1(TK.TAKEOVER.size)} fois votre valeur nette (${dec(Math.max(0, TK.sizeRatio(state, buyer, me)), 1)} fois aujourd'hui) ou n'a plus de quoi payer.`),
      bid.asked ? h('p.muted', 'Vous avez déjà demandé un délai pour cette offre.')
        : h('p', `Vous pouvez demander six mois à vos actionnaires pour redresser la barre : ${pct(ask * 100)} de chances qu'ils acceptent (selon votre confiance ; moins à chaque nouvelle demande). Ils vous protégeraient alors de tout rachat pendant six mois.`),
    ]),
    buttons: [
      { label: 'Vendre maintenant', value: 'sell', kind: 'ghost' },
      { label: 'Plus tard', value: null, kind: 'ghost' },
      bid.asked ? null : { label: `Demander six mois (${pct(ask * 100)})`, value: 'ask', kind: 'primary' },
    ].filter(Boolean),
  });
  if (v === 'ask') {
    const r = app.act(() => app.withRng((rng) => TK.askReprieve(state, rng, bidId)));
    if (r?.ok) toast(r.granted ? `Vos actionnaires vous font confiance : six mois, jusqu'au ${date(r.until, true)}.` : 'Vos actionnaires refusent : l\'offre tient toujours.', { kind: r.granted ? 'money' : 'bad', timeout: 8000 });
  } else if (v === 'sell') {
    if (await confirmBox('Vendre votre compagnie ?', `${buyer.name} rachète ${me.name} pour ${money(bid.price)}, sans attendre le vote : la partie est finie pour vous.`, 'Vendre')) app.act(() => TK.acceptBid(state, bidId, state.queuedNotes ??= [], app.ctx));
  }
}
