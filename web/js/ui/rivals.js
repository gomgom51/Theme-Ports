// Victoire ⚓ → Concurrents : racheter une compagnie, la briser (créance sur une compagnie endettée au-delà de sa limite),
// ou mener une campagne contre elle (seul ou à deux). Et, côté victime : l'offre de rachat (demander six mois, vendre),
// parer une campagne.
import { pactLine, pactAfter } from './pact.js';
import { buysLeft } from '../sim/pact.js';
import { creditLimit } from '../sim/core.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { netWorth, shipsOf, rivalsOf, imageValue } from '../sim/core.js';
import { honoursHeld } from '../sim/honours.js';
import * as P from '../sim/plots.js';
import * as TK from '../sim/takeover.js';
import { crossesLine, BLACKLIST } from '../sim/shadow.js';
import { h, money, num, numMax1, dec, date, pct, pctOf, oddsText, dialog, confirmBox, toast } from './dom.js';
import { gradeEl } from './grade.js';
import { HOURS_PER_DAY } from '../sim/util.js';
import { logoBadge } from './logos.js';
import { AI_STYLES } from '../data/aistyles.js';
import { leaderLine } from './leaders.js';
import { SHIP_TYPES } from '../data/ships.js';
import { ageYears } from '../sim/economy.js';
import { justWarn } from './risk.js';
import { MAFIA, mafiaTies } from '../sim/mafia.js';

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
      able ? ` Son offre peut arriver d'un jour à l'autre. À +${pctOf(T.offerMax)}, vos actionnaires vendraient avec ${oddsText(TK.takeoverOdds(state, o, me, T.offerMax).p)} de chances.`
        : (o.level ?? 0) >= T.minLevel ? ` À ${times(T.size)}, elle pourra faire une offre à vos actionnaires.`
          : ` À ${times(T.size)} et au niveau ${T.minLevel + 1}, elle pourra faire une offre à vos actionnaires.`,
    ]),
    h('div.stake', [
      h('div.stake-top', [h('span', 'Sa taille : '), h('b', `${times(ratio)} la vôtre`), h('span', ` · rachat possible à ${times(T.size)}`)]),
      sizeTiles(o, TK.sizeGauge(state, o, me), `rachat : ${times(T.size)}`),
    ]),
    h('div.stake-foot', [h('span.grow', `Pour lui échapper : grandir plus vite qu'elle ; votre réputation retient aussi vos actionnaires. Si l'offre arrive, ils votent au bout de ${T.bidDays} jours, et vous pourrez leur demander six mois.`)]),
  ]);
}
export function rivalsTab(app) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany];
  const T = TK.TAKEOVER;
  const box = h('div.rivals');
  box.append(h('p.small.muted', { title: takeoverRuleTip() },
    `Racheter un concurrent : peser ${dec(T.size, 1)} fois sa valeur nette, puis faire une offre à ses actionnaires, de +${pctOf(T.offerMin)} à +${pctOf(T.offerMax)} au-dessus de sa valeur nette, payée comptant s'ils acceptent. Chaque tentative coûte ${pctOf(T.fee)} de sa valeur nette. Dès le niveau ${T.minLevel + 1}.`));
  box.append(h('p.small.muted', { title: breakRuleTip() },
    `Briser un concurrent : endetté au-delà de sa limite de crédit, il se reprend sans vote ni frais, par celui qui a le plus dépensé contre lui en un an (campagnes, chargeurs débauchés, dénonciations). Il a ${TK.BREAK.graceDays} jours pour se redresser ; ${TK.BREAK.virtue} points de vertu en moins pour vous.`));
  const left = buysLeft(me);
  if (Number.isFinite(left)) box.append(h('p.small', { class: left ? '' : 'muted' }, left
    ? `Vos actionnaires vous ont accordé ${left} tentative(s) de rachat d'ici la réunion de fin juin : chaque offre ou créance en use une, qu'elle aboutisse ou non.`
    : 'Vos actionnaires ne vous ont accordé aucune tentative de rachat d\'ici la réunion de fin juin : promettez-leur des rachats (Bureau → Actionnaires), et tenez la promesse.'));
  const mine = TK.reprieveOf(state, me);
  if (mine) box.append(h('p.vic-claimed', `Vos actionnaires vous ont donné jusqu'au ${date(mine.until, true)} : aucun rachat de votre compagnie possible d'ici là.`));
  const bid = TK.pendingBid(state, me.id);
  if (bid) box.append(h('div.bid-banner', [h('b', `Offre de rachat de ${state.companies[bid.by].name} : ${money(bid.price)}`), ` · vos actionnaires votent le ${date(bid.until, true)} si elle tient toujours : ${oddsText(bid.odds ?? 1)} de chances qu'ils vendent. `, h('button.btn.small', { onclick: () => bidDialog(app, bid.id) }, 'Réagir')]));
  const rivals = rivalsOf(state, me.id);
  if (TK.outOfTakeovers(me)) box.append(h('p.vic-claimed', 'Sur la liste noire, votre compagnie ne rachète plus personne : il reste à ruiner vos concurrents. Rachetée, elle serait démantelée.'));
  // Qui approche de la taille requise pour vous racheter (le plus gros d'abord) ?
  const near = rivals.filter((o) => TK.mayBuy(o) && o.id !== bid?.by && TK.sizeRatio(state, o, me) >= T.size * T.warnAt)
    .sort((a, b) => TK.sizeRatio(state, b, me) - TK.sizeRatio(state, a, me));
  for (const o of near) box.append(preyBox(state, me, o));
  for (const c of rivals) {
    const chk = TK.canTakeover(state, me.id, c.id);
    const lv = c.level ?? 0;
    const lo = TK.takeoverPrice(state, c, me, T.offerMin), hi = TK.takeoverPrice(state, c, me, T.offerMax);
    const pLo = TK.takeoverOdds(state, me, c, T.offerMin).p, pHi = TK.takeoverOdds(state, me, c, T.offerMax).p;
    const own = TK.ownBid(state, me.id), waiting = own?.target === c.id ? own : null; // votre offre sur elle, en attente du vote
    box.append(h('div.rival-card', [
      h('div.rival-head', [
        badge(c),
        h('div.grow', [
          h('b', { 'data-no-tr': '' }, c.name), c.human ? null : h('span.muted.small', ' (ordinateur)'),
          h('div.small.muted', `Niveau ${lv + 1} · ${shipsOf(state, c.id).length} navires · réputation ${Math.floor(c.reputation)} (🤝 ${Math.floor(c.confidence ?? c.reputation)} · 💚 ${Math.floor(c.virtue ?? c.reputation)}) · valeur nette ${money(netWorth(state, c.id))}`),
          styleLine(c),
          imageLine(state, c),
          pactLine(c), // son pacte des actionnaires et son dernier verdict (ui/pact.js)
        ]),
      ]),
      c.ai?.leader ? h('div.rival-leader', [leaderLine(c.ai.leader.id, 56)]) : null,
      TK.outOfTakeovers(me) ? null
        : h('div.stake', [
            h('div.stake-top', [h('span', 'Votre taille : '), h('b', `${times(chk.ratio)} la sienne`), h('span', ` · il faut ${times(T.size)}`)]),
            sizeTiles(me, TK.sizeGauge(state, me, c), chk.ratio >= T.size ? 'taille atteinte' : `rachat : ${times(T.size)}`),
            h('div.stake-foot', [
              h('div.grow', [
                h('div', { title: takeoverRuleTip() }, [h('span', `Offre de +${pctOf(T.offerMin)} à +${pctOf(T.offerMax)} : `), h('b', `${money(lo)} à ${money(hi)}`)]),
                h('div', { title: takeoverRuleTip() }, [h('span', 'Ses actionnaires vendraient : '), h('b', { style: { whiteSpace: 'nowrap' } }, `${oddsText(pLo)} à ${oddsText(pHi)}`)]),
                h('div.small.muted', `Frais à chaque tentative : ${money(TK.takeoverFee(state, c))}, perdus s'ils refusent.`),
                waiting ? h('div.bid-wait', [h('b', 'Offre déposée : '), `vote de ses actionnaires le ${date(waiting.until, true)}, ${oddsText(waiting.odds ?? 1)} de chances qu'ils vendent.`])
                  : chk.ok ? null : h('div.small.muted', chk.small ? 'Pas encore : grandissez, ou affaiblissez-la.' : chk.why)]),
              h('button.btn.small.primary', { disabled: !chk.ok, onclick: () => takeoverDialog(app, c.id) }, 'Faire une offre'),
            ]),
          ]),
      TK.dismantled(c) && !TK.outOfTakeovers(me) ? dismantleLine(state, c) : null,
      chk.embargo && !chk.out ? h('div.small.warn-text', `⚠ Pays sous embargo : en plus du prix, amende de ${money(chk.embargo.fine)}, et votre siège partirait à ${PORTS[chk.embargo.port].name}.`) : null,
      TK.outOfTakeovers(me) ? null : breakBox(app, me, c),
      campaignBox(app, c),
    ]));
  }
  if (!rivals.length) box.append(h('p.muted', 'Plus aucun concurrent en lice.'));
  return box;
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
    h('div', { title: breakRuleTip() }, [h('span', 'Sa dette : '), h('b', { class: TK.overLimit(state, c) ? 'neg' : '' }, `${money(debt)} pour une limite de crédit de ${money(limit)}`)]),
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
const breakRuleTip = () => `Une compagnie dont la dette dépasse sa limite de crédit (la part de sa flotte que la banque prête selon son pacte, plus sa confiance) peut être brisée par le concurrent qui a le plus dépensé contre elle en un an : campagnes, chargeurs débauchés, dénonciations. Il dépose une créance, dès le niveau ${TK.TAKEOVER.minLevel + 1}, avec une tentative accordée par ses actionnaires ; elle a ${TK.BREAK.graceDays} jours pour ramener sa dette sous sa limite, sinon ses créanciers la lui cèdent : sans vote ni frais, pour sa valeur nette + ${pctOf(TK.TAKEOVER.offerMin)}, payée comptant, ses dettes reprises. Les navires gardés comptent pour la limite de vos actionnaires ; ${TK.BREAK.virtue} points de vertu en moins. Une compagnie de la liste noire est démantelée.`;
async function breakDialog(app, targetId) {
  const { state } = app;
  const me = app.ui.activeCompany, buyer = state.companies[me], c = state.companies[targetId];
  const chk = TK.canBreak(state, me, targetId);
  if (!chk.ok) { toast(chk.why, { kind: 'warn' }); return; }
  const B = TK.BREAK, pv = TK.takeoverPreview(state, me, targetId), sell = new Set(), gone = TK.dismantled(c);
  const ok = await dialog({ title: `Briser ${c.name} ?`, wide: !gone && pv.ships > 0, buttons: [], body: (close) => h('div', [
    h('p', `Sa dette (${money(chk.debt)}) dépasse sa limite de crédit (${money(chk.limit)}). Vous déposez une créance : si sa dette n'est pas revenue sous sa limite dans ${B.graceDays} jours, ses créanciers vous la cèdent, sans vote ni frais.`),
    h('p', chk.embargo
      ? `Prix : ${money(chk.price)} (sa valeur nette + ${pctOf(TK.TAKEOVER.offerMin)}), payé comptant ce jour-là, plus ${money(chk.embargo.fine)} d'amende. Vous reprendriez ses ${money(pv.cash)} de liquidités et ses ${money(pv.debt)} de dettes.`
      : `Prix : ${money(chk.price)} (sa valeur nette + ${pctOf(TK.TAKEOVER.offerMin)}), payé comptant ce jour-là. Vous reprendriez ses ${money(pv.cash)} de liquidités et ses ${money(pv.debt)} de dettes.`),
    gone ? dismantleLine(state, c) : buyoutShips(state, me, targetId, sell),
    gone ? null : h('p', `Votre confiance passerait de ${Math.floor(buyer.confidence ?? 0)} à environ ${Math.floor(pv.confidence)}, votre vertu de ${Math.floor(buyer.virtue ?? 0)} à environ ${Math.floor(pv.virtue - B.virtue)} (${B.virtue} points de moins pour l'avoir brisée).`),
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
// Style de jeu d'un concurrent de l'ordinateur (data/aistyles.js) : à qui l'on a affaire.
function styleLine(c) {
  const S = AI_STYLES[c.ai?.style];
  return S ? h('div.small.rival-style', [h('span', S.icon), ' ', h('b', S.name), h('span.muted', ' · '), h('span.muted', S.line)]) : null;
}
// ---------- Campagne contre un concurrent (choix du propriétaire, 2026-12-07 : une campagne par concurrent, trois
// fronts, quatre crans, le dernier mené à deux) ----------
const picks = new Map(); // choix en cours par concurrent (front, cran, associée) : gardés quand le panneau se redessine
function pickOf(state, c) {
  let k = picks.get(c.id);
  if (!k) picks.set(c.id, k = { front: 'ships', step: 2, partner: null });
  if (P.FRONTS[k.front].ships && !shipsOf(state, c.id).length) k.front = 'image';
  return k;
}
const fineOf = (price) => Math.round(price * P.CAMPAIGN.fine / 1e4) * 1e4;
function campaignBox(app, c) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const run = P.plotsBy(state, me).find((p) => p.target === c.id);
  const last = (state.plots || []).filter((p) => p.target === c.id && p.end && P.payersOf(p).includes(me)).pop();
  return h('div.camp', run ? [runStrip(state, me, run)] : [...campaignForm(app, c), last ? reportLine(last) : null]);
}
function campaignForm(app, c) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const k = pickOf(state, c);
  const pick = (key, v) => () => { k[key] = v; app.refresh(); };
  const hasShips = shipsOf(state, c.id).length > 0;
  const others = rivalsOf(state, me).filter((o) => o.id !== c.id);
  if (!others.length && k.step === 4) k.step = 3;
  if (k.partner != null && !others.some((o) => o.id === k.partner)) k.partner = null;
  const answers = new Map(others.map((o) => [o.id, P.partnerAnswer(state, o.id, c.id, me)]));
  if (k.step === 4 && k.partner == null) k.partner = others.find((o) => answers.get(o.id).ok)?.id ?? others[0]?.id ?? null;
  const ties = mafiaTies(state.companies[me]); // vos liens avec la Mafia : le front de ses navires frappe plus fort
  const fronts = P.FRONT_IDS.map((id) => {
    const F = P.FRONTS[id], off = F.ships && !hasShips, on = k.front === id, mafia = id === 'ships';
    const title = off ? `${c.name} n'a aucun navire.` : mafia ? `+${pctOf(MAFIA.ties)} de pertes pour elle par étoile au-dessus de la première auprès des gangs (tous gangs confondus), jusqu'à +${pctOf(MAFIA.tiesMax)}.` : null;
    return h('button.camp-front', { type: 'button', class: [mafia ? 'mafia' : '', on ? 'on' : ''].join(' ') || null, disabled: off, 'aria-pressed': on ? 'true' : 'false', title, onclick: pick('front', id) },
      [h('b', [h('span.camp-ic', F.icon), ' ', F.name]), h('div', F.line),
        mafia ? h('div.camp-ties', ties > 0 ? `Vos liens : +${pctOf(ties)}` : 'Plus fort avec des étoiles chez les gangs') : null,
        on ? h('span.camp-check', '✓') : null]);
  });
  const steps = [1, 2, 3, 4].map((n) => {
    const S = P.CAMPAIGN.steps[n], on = k.step === n, price = P.campaignPrice(state, c.id, n);
    const off = S.joint && !others.length;
    return h('button.camp-step', { type: 'button', class: on ? 'on' : null, disabled: off, 'aria-pressed': on ? 'true' : 'false', title: off ? 'Il faut un autre concurrent avec qui faire équipe.' : S.joint ? `À deux : chacune paie ${money(price)}, l'effet vaut ${dec(P.CAMPAIGN.jointBoost, 1)} fois une guerre ouverte.` : null, onclick: pick('step', n) },
      [on ? h('span.camp-check', '✓') : null, gradeEl(n, { max: 4 }), h('span', S.name), h('small', S.joint ? `${money(price)} chacune` : money(price))]);
  });
  const S = P.CAMPAIGN.steps[k.step];
  const f = P.campaignForecast(state, c.id, k.step, k.front, S.joint && k.partner != null ? [me, k.partner] : [me]);
  const ans = S.joint && k.partner != null ? answers.get(k.partner) : null;
  const why = P.campaignCheck(state, me, { target: c.id, front: k.front, step: k.step, partner: k.partner });
  const end = date(state.t + f.days * HOURS_PER_DAY, true);
  const expect = k.front === 'image'
    ? [h('span', 'Attendu : sa confiance et sa vertu '), h('b.camp-amt', `−${f.points}`), h('span', " d'ici le "), h('span', `${end}.`)]
    : [h('span', 'Attendu : elle perd '), h('b.camp-amt', `≈ ${money(f.mid)}`), h('span', ` (${money(f.lo)} à ${money(f.hi)}) d'ici le ${end}.`),
      f.mafia > 0 ? h('div.small', S.joint ? `Dont liens avec la Mafia, à deux : +${pctOf(f.mafia)}.` : `Dont vos liens avec la Mafia : +${pctOf(f.mafia)}.`) : null];
  return [
    h('div.camp-head', [h('b', `Campagne contre ${c.name}`), h('span.muted', 'Deux mois. Elle lui coûte environ deux fois ce que vous payez.')]),
    h('div.camp-lbl', 'Où frapper'),
    h('div.camp-fronts', fronts),
    h('div.camp-lbl', 'Jusqu\'où'),
    h('div.camp-steps', steps),
    S.joint ? h('div.camp-lbl', 'Avec qui') : null,
    S.joint ? h('div.camp-partners', others.map((o) => {
      const on = k.partner === o.id, a = answers.get(o.id);
      return h('button.camp-partner', { type: 'button', class: on ? 'on' : null, 'aria-pressed': on ? 'true' : 'false', title: a.why, onclick: pick('partner', o.id) },
        [on ? h('span.camp-check', '✓') : null, badge(o, 20), h('span', { 'data-no-tr': '' }, o.name), a.ok ? null : h('span.muted', ' ✕')]);
    })) : null,
    ans ? h('div.small', { class: ans.ok ? 'good' : 'warn-text' }, ans.why) : null,
    h('div.camp-go', [
      h('div.grow', [...expect,
        h('div.small.muted', f.clean
          ? `Liste noire : campagne propre, sans vertu perdue ni fuite · elle peut parer pour ${money(f.counter)}.`
          : S.joint
          ? `Chacune : vertu −${S.virtue} · ${pctOf(f.expose)} de fuite (vertu −${S.scandal}, amende ${money(fineOf(f.price))}, elle saura) · elle peut parer pour ${money(f.counter)}.`
          : `Vous : vertu −${S.virtue} · ${pctOf(f.expose)} de fuite (vertu −${S.scandal}, amende ${money(fineOf(f.price))}, elle saura) · elle peut parer pour ${money(f.counter)}.`),
        why && !(ans && !ans.ok) ? h('div.small.warn-text', why) : null]),
      h('button.btn.small.primary', { disabled: !!why, onclick: () => launchCampaign(app, c, k) }, `Lancer · ${money(f.price)}`),
    ]),
  ];
}
async function launchCampaign(app, c, k) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const S = P.CAMPAIGN.steps[k.step], F = P.FRONTS[k.front];
  const pa = S.joint ? state.companies[k.partner] : null;
  const price = P.campaignPrice(state, c.id, k.step);
  const ok = await confirmBox(`Lancer la campagne contre ${c.name} ?`, h('div', [
    h('p', pa ? `${F.name} · ${S.name} avec ${pa.name}, pendant deux mois.` : `${F.name} · ${S.name}, pendant deux mois.`),
    h('p.small.muted', pa ? `${c.name} entendra une rumeur, sans vos noms (deux compagnies), avec le prix pour parer.` : `${c.name} entendra une rumeur, sans votre nom, avec le prix pour parer.`),
    c.blacklisted ? null : justWarn(state.companies[me]), // contre la liste noire, une campagne n'est pas un coup bas
  ]), `Lancer · ${money(price)}`, { dark: k.front === 'ships' });
  if (!ok) return;
  const r = app.act(() => app.withRng((rng) => P.orderCampaign(state, rng, me, { target: c.id, front: k.front, step: k.step, partner: pa ? pa.id : null })), { sound: 'pay' });
  if (r?.ok) toast('C\'est lancé : premiers coups dans quelques jours.', { timeout: 4000 });
}
// Campagne en cours : chaque coup porté, et la part de l'effet déjà infligée (barre bleu marine : la perte de la
// cible est votre gain, jamais en rouge ici).
function runStrip(state, me, p) {
  const F = P.FRONTS[p.front];
  const other = P.payersOf(p).find((id) => id !== me);
  const image = p.front === 'image';
  const hits = p.hits.filter((x) => x.v);
  return h('div.camp-run', [
    h('div.camp-run-top', [
      h('span', F.icon), h('b', `Campagne en cours · ${F.name.toLowerCase()}`),
      other != null ? h('span', ['avec ', h('span', { 'data-no-tr': '' }, state.companies[other]?.name || '?')]) : null,
      h('span.muted', `jusqu'au ${date(p.until, true)}`), h('span.grow'),
      h('b', image ? `−${p.dealt}` : money(p.dealt)), h('span.muted', image ? `sur −${p.impact}` : `sur ${money(p.impact)}`),
    ]),
    h('div.camp-bar', h('i', { style: { width: `${Math.round(Math.min(1, p.impact ? p.dealt / p.impact : 0) * 100)}%` } })),
    ...hits.map((x) => h('div.camp-hit', [h('span.muted', date(x.t, true)), ' · ', h('span', x.text)])),
    hits.length ? null : h('div.camp-hit.muted', 'Premiers coups dans quelques jours.'),
  ]);
}
function reportLine(p) {
  const n = p.hits.filter((x) => x.v).length, d = date(p.until, true), dealt = P.dealtText(p);
  const text = { done: `Campagne terminée le ${d} : ${n} coup(s), ${dealt} pour elle.`, parried: `Campagne parée le ${d} : ${n} coup(s), ${dealt} pour elle.`,
    exposed: `Campagne ébruitée le ${d} : ${n} coup(s), ${dealt} pour elle.` }[p.end];
  return h('div.camp-report', [h('span', '📋'), ' ', h('b', 'Rapport'), ' · ', h('span', text)]);
}

// ---------- Racheter ----------
// Les navires de la cible : ceux que le racheteur garde (cochés), les autres repris par le courtier le jour même
// (sim/takeover.js, buyoutFleet). Tout est gardé par défaut : vendre ne se défait pas. `sell` : les navires à vendre.
function buyoutShips(state, me, targetId, sell) {
  const pick = TK.buyoutFleet(state, me, targetId).ships;
  if (!pick.length) return null;
  const sum = h('p.buyout-sum'), list = h('div.buyout-list');
  const draw = () => {
    const f = TK.buyoutFleet(state, me, targetId, [...sell]);
    sum.replaceChildren(...[
      h('span', `Votre flotte après le rachat : ${f.after} navires.`), ' ',
      h('span', { class: f.overhead > f.overheadNow ? 'warn-text' : '' }, `🏢 Frais de siège : ${money(f.overhead)} par mois (aujourd'hui : ${money(f.overheadNow)}).`),
      pactAfter(state.companies[me], f.after), // la part des actionnaires au-delà du pacte (ui/pact.js)
      f.sold ? h('span.pos', ` Vendus le jour même : ${f.sold} pour ${money(f.proceeds)}.`) : null,
    ].filter(Boolean));
    list.replaceChildren(...pick.map(({ ship, price, lock }) => h('label.check.buyout-ship', { class: lock ? 'locked' : sell.has(ship.id) ? 'sold' : '' }, [
      h('input', { type: 'checkbox', checked: lock || !sell.has(ship.id), disabled: !!lock, 'aria-label': `Garder le ${ship.name}`, onchange: (e) => { if (e.target.checked) sell.delete(ship.id); else sell.add(ship.id); draw(); } }),
      h('span.nm', { 'data-no-tr': '' }, ship.name),
      h('span.muted', `${SHIP_TYPES[ship.type].name} · ${dec(ageYears(state, ship), 0)} ans · état ${pct(ship.condition)}`),
      lock ? h('span.tag', `reste à vous : ${lock}`) : h('span.buyout-price', sell.has(ship.id) ? `vendu ${money(price)}` : `vaut ${money(price)} au courtier`),
    ])));
  };
  const all = (on) => { sell.clear(); if (on) for (const x of pick) if (!x.lock) sell.add(x.ship.id); draw(); };
  draw();
  return h('div.buyout-fleet', [
    h('div.buyout-head', [
      h('b', 'Ses navires : lesquels gardez-vous ?'),
      h('button.chip', { onclick: () => all(false) }, 'Tout garder'),
      h('button.chip', { onclick: () => all(true) }, 'Tout vendre'),
    ]),
    list, sum,
    h('p.small.muted', 'Un navire décoché est repris par le courtier le jour du rachat, voyage en cours compris : sa cargaison de négoce vous est payée au prix d\'achat, son contrat en cours part avec lui sans pénalité.'),
  ]);
}

// La règle entière (survol) : taille, offre, frais, vote, attente, rythme (sim/takeover.js, choix du propriétaire 2026-12-17).
function takeoverRuleTip() {
  const T = TK.TAKEOVER, O = T.odds;
  return `Taille : votre valeur nette doit atteindre ${dec(T.size, 1)} fois celle de la cible (les valeurs nettes du classement). Offre : de +${pctOf(T.offerMin)} à +${pctOf(T.offerMax)} au-dessus de sa valeur nette (une place financière paie moins), payée avec votre trésorerie nette (liquidités moins dettes et prêts sur cargaison), sans emprunt, seulement si ses actionnaires acceptent. Frais : ${pctOf(T.fee)} de sa valeur nette à chaque tentative, perdus quoi qu'il arrive. Vote des actionnaires : +${num(O.offer * 10)} points de chance par 10 % d'offre ; −${numMax1(O.rep * 100)} point par point de réputation de la cible (−${numMax1(O.repTop * 100)} au-dessus de ${O.repKnee}), et autant par point de son infamie publique, sur la même échelle ; votre réputation, de −${num(O.buyerRep * 50)} points (0) à +${num(O.buyerRep * 50)} (100) ; −${numMax1(O.buyerInfamy * 100)} point par point de votre infamie publique ; ${pctOf(O.max)} au plus. Après un refus, pas de nouvelle offre à ces actionnaires avant ${Math.round(T.waitDays / 30)} mois. Les rachats s'ouvrent au niveau ${T.minLevel + 1} ; chaque offre use une tentative accordée par vos actionnaires (une promesse « rachats » tenue, réunion de fin juin). Une compagnie de la liste noire n'achète personne ; rachetée, elle est démantelée. Parmi les compagnies de l'ordinateur, seules les conquérantes rachètent, avec la même règle. Les actionnaires se réunissent et votent ${T.voteDays} jours après l'offre (ceux d'un joueur au bout de ${T.bidDays} jours), à la chance affichée ce jour-là, si l'offre tient toujours ; une offre en attente à la fois.`;
}
// Ce qui fait la chance du vote (takeoverOdds) : chaque part en points, signée, sans les parts nulles.
const ODDS_PARTS = { offer: 'votre offre', rep: 'sa réputation', infamy: 'son infamie', buyerRep: 'votre réputation', buyerInfamy: 'votre infamie' };
function oddsParts(odds) {
  const out = [];
  for (const x of odds.parts) {
    const n = Math.round(x.v * 100);
    if (!n) continue;
    if (out.length) out.push(h('span', ' · '));
    out.push(h('span', { class: n > 0 ? 'pos' : 'neg' }, `${n > 0 ? '+' : '−'}${num(Math.abs(n))}`), ' ', h('span', ODDS_PARTS[x.key]));
  }
  return h('div.small.buyout-parts', out);
}

export async function takeoverDialog(app, targetId) {
  const { state } = app;
  const me = app.ui.activeCompany, buyer = state.companies[me];
  const c = state.companies[targetId];
  const chk = TK.canTakeover(state, me, targetId);
  if (!chk.ok) { toast(chk.why, { kind: 'warn' }); return; }
  const T = TK.TAKEOVER;
  const top = TK.maxOffer(state, me, targetId) ?? T.offerMin; // la plus haute offre que votre trésorerie nette paie
  let offer = Math.min(top, TK.offerOf(0.5));
  const pv = TK.takeoverPreview(state, me, targetId, offer);
  const sell = new Set(), gone = TK.dismantled(c); // liste noire : démantelée, pas reprise
  const offerBox = h('div.buyout-offer');
  const slider = h('input.range', { type: 'range', min: Math.round(T.offerMin * 100), max: Math.round(top * 100), step: Math.round(T.offerStep * 100), value: Math.round(offer * 100), disabled: top <= T.offerMin, 'aria-label': 'Votre offre' });
  const go = h('button.btn.primary');
  const drawOffer = () => {
    const x = TK.takeoverPreview(state, me, targetId, offer), odds = TK.takeoverOdds(state, buyer, c, offer);
    const fine = TK.canTakeover(state, me, targetId, { offer }).embargo?.fine || 0;
    offerBox.replaceChildren(...[
      h('div.buyout-offer-top', [h('span', 'Votre offre : '), h('b', `sa valeur nette + ${pctOf(offer)}`), h('span', ' = '), h('b', money(x.price))]),
      slider,
      top < T.offerMax ? h('div.small.muted', `Au-delà de +${pctOf(top)}, votre trésorerie nette ne suit pas.`) : null,
      h('div.buyout-odds', { title: takeoverRuleTip() }, [h('span', 'Ses actionnaires vendraient : '), h('b', oddsText(odds.p))]),
      oddsParts(odds),
      h('p', fine
        ? `Frais de la tentative : ${money(x.fee)}, payés tout de suite et perdus s'ils refusent. S'ils acceptent : ${money(x.price)} comptant, plus ${money(fine)} d'amende.`
        : `Frais de la tentative : ${money(x.fee)}, payés tout de suite et perdus s'ils refusent. S'ils acceptent : ${money(x.price)} comptant.`),
      odds.p <= 0 ? h('p.warn-text', 'À cette offre, ils refuseraient à coup sûr : montez-la.') : null,
    ].filter(Boolean));
    go.disabled = odds.p <= 0;
    go.textContent = `Faire l'offre · ${money(x.fee)} de frais`;
  };
  slider.oninput = () => { offer = TK.offerOf(Number(slider.value) / 100); drawOffer(); };
  drawOffer();
  const ok = await dialog({ title: `Racheter ${c.name} ?`, wide: !gone && pv.ships > 0, buttons: [], body: (close) => {
    go.onclick = () => close(true);
    return h('div', [
      offerBox,
      gone ? h('p', `Vous reprendriez ${money(pv.cash)} de liquidités et ${money(pv.debt)} de dettes. Rien ne rejoint votre flotte, et rien de sa réputation ni de son infamie ne déteint sur vous.`)
        : h('p', `Vous reprendriez ${pv.ships} navire(s), ses commandes et ses contrats, ${money(pv.cash)} de liquidités et ${money(pv.debt)} de dettes.`),
      gone ? dismantleLine(state, c) : buyoutShips(state, me, targetId, sell),
      gone ? null : h('p', [`Votre confiance passerait de ${Math.floor(buyer.confidence ?? 0)} à environ ${Math.floor(pv.confidence)}, votre vertu de ${Math.floor(buyer.virtue ?? 0)} à environ ${Math.floor(pv.virtue)}.`, pv.infamy > (buyer.infamy || 0) + 0.5 ? ' Vous hériteriez aussi d\'une part de son infamie.' : null]),
      !gone && crossesLine(buyer, pv.infamy - (buyer.infamy || 0)) ? h('p.warn-text', `⛔ Son infamie porterait la vôtre à ${Math.round(pv.infamy + (buyer.secretInfamy || 0))} : à ${BLACKLIST.infamy}, votre compagnie entrerait sur la liste noire internationale, pour toujours.`) : null,
      h('p.small.muted', `L'offre use une tentative de rachat accordée par vos actionnaires, qu'ils vendent ou non. S'ils refusent, pas de nouvelle offre à ces actionnaires avant ${Math.round(T.waitDays / 30)} mois.`),
      c.human ? h('p.warn-text', `${c.name} est dirigée par un joueur : ses actionnaires voteront dans ${T.bidDays} jours, avec la chance affichée ici, si votre offre tient toujours (taille, trésorerie). D'ici là, son dirigeant peut leur demander six mois.`)
        : h('p.warn-text', `Ses actionnaires se réunissent et votent dans ${T.voteDays} jours, avec la chance affichée ici, si votre offre tient toujours : gardez la taille et le prix en trésorerie nette jusque-là. Une offre en attente à la fois.`),
      chk.embargo ? embargoWarning(state, chk.embargo, buyer) : null,
      h('div.dialog-buttons', [h('button.btn.ghost', { onclick: () => close(false) }, 'Annuler'), go]),
    ]);
  } });
  if (!ok) return;
  const r = app.act(() => TK.makeBid(state, me, targetId, state.queuedNotes ??= [], { sell: [...sell], offer }), { sound: 'pay' });
  if (r?.ok) toast(`Offre déposée : les actionnaires de ${c.name} voteront le ${date(r.bid.until, true)} (${oddsText(r.p)} de chances qu'ils vendent).`, { kind: 'money', timeout: 8000 });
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
      h('p', `L'offre tombe d'elle-même si, d'ici là, il ne pèse plus ${dec(TK.TAKEOVER.size, 1)} fois votre valeur nette (${dec(Math.max(0, TK.sizeRatio(state, buyer, me)), 1)} fois aujourd'hui) ou n'a plus de quoi payer.`),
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
// Parer une campagne : payer ce qu'elle a coûté à ceux qui la mènent ; ce qui a déjà frappé reste perdu.
export async function counterDialog(app, plotId) {
  const { state } = app;
  const me = app.ui.activeCompany;
  const p = P.plotsAgainst(state, me).find((x) => x.id === plotId);
  if (!p || p.countered) return;
  const ok = await confirmBox('Parer la campagne ?', h('div', [
    h('p', P.campaignRumour(state, p)),
    p.dealt ? h('p', `Déjà perdu : ${P.dealtText(p)}. Ce qui a frappé reste perdu.`) : null,
    h('p.small.muted', 'Le prix pour parer suit ce que la campagne a coûté à ceux qui la mènent.'),
  ]), `Parer · ${money(p.counter)}`);
  if (!ok) return;
  const r = app.act(() => P.counterPlot(state, me, plotId), { sound: 'pay' });
  if (r?.ok) toast('Campagne parée : la suite s\'arrête.', { timeout: 4000 });
}
