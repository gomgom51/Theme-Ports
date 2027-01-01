// Notifications importantes : tout ce qui demande votre attention, rassemblé en un
// seul endroit (navires non assurés, retenus, à court de fuel, découvert, etc.),
// pour ne pas avoir à ouvrir chaque navire et chaque port.
import { SHADOW_LENDER, shadowRate } from '../sim/core.js';
import { portStormOf } from '../sim/hurricanes.js';
import { portStormText } from './hurricane.js';
import { SHIP_TYPES } from '../data/ships.js';
import { PORTS } from '../data/ports.js';
import { GOODS, OIL_GOODS } from '../data/goods.js';
import { shipsOf, creditLimit, creditRoom, heavyDebt, cargoLoans, contractById, infamyTotal, seizureLimit, BANK, levelOf } from '../sim/core.js';
import { waitsForOrders } from '../sim/orders.js';
import { dateOf } from '../sim/util.js';
import { PACT, KIND_NAMES, track, provision, missText, pactRoom, cutShare, saleWarn, buysLeft } from '../sim/pact.js';
import { provisionLine, trackText, trackTag } from './pact.js';
import { isStrict, inspectionThreshold, SEAWORTHY, certRisk, holdSerious } from '../sim/incidents.js';
import { holdingDefects, worseningSoon, daysToWorse, defectName, lostKnots } from '../sim/defects.js';
import { surveyStage, surveyEstimate, refitDue } from '../sim/survey.js';
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { h, money, num, pct, pctOf, oddsText, date, dec, numMax1 } from './dom.js';
import { FLAGS } from '../data/ports.js';
import { isPolluting, hullBanShip, hullBanUntil } from '../sim/pollution.js';
import { sanctionRisk, detectionChance, papersRisk } from '../sim/shady.js';
import { canBribe } from '../sim/bribe.js';
import { dueAt, etaOf } from './panel-ship-kit.js';
import { openCase } from './shady.js';
import { openRansom } from './piracy.js';
import { plotAlerts, jettisonDialog } from './plots.js';
import { warAlerts } from './warroom.js';
import { councilAlerts, councilDialog } from './council.js';
import { boatShowAlerts, boatShowDialog } from './boatshow.js';
import { challengeAlerts, challengeDialog, crateDialog, tridentEvening } from './challenge.js';
import { rescueDialog } from './summersea.js';
import { bidDialog } from './rivals.js';
import { saleDialog, forcedWarning } from './forcedsale.js';
import { FORCED } from '../sim/forcedsale.js';
import { pendingBid, ownBid, canTakeover, takeoverOdds, mayBuy, sizeRatio, TAKEOVER, BREAK, breakOf, ownBreak, breakerOf, overLimit, canBreak } from '../sim/takeover.js';
import { BLACKLIST, shadowCreditFull, shadowLoan } from '../sim/shadow.js';
import { VICTORY, VICTORY_INFO, victoryOn, repGraceLeft, navyWon, navyLeft } from '../sim/victory.js';
import { navyCall, navyNext, navyOp } from '../sim/navy.js';
import { distressSale } from '../sim/chest.js';
import { STUNTS, stuntsLeft } from '../sim/stunts.js';
import { FAMILY_MOVES, FAMILY_IDS } from '../sim/family.js';
import { pointsFree as crewPoints } from '../sim/crew.js';
import { isSeasonal, iceRisk, iceForecast, forecastText, escortText, ICE } from '../sim/ice.js';
import { DARK, darkDetect, jobKind } from '../sim/dark.js';
import { gangName } from '../data/sanctions.js';
import { tipK } from '../sim/plots.js';
import { seizedDialog, vendettaDialog } from './dark.js';
import { partnerDialog } from './mafia.js';
import { PARTNER, partnerState, partnerKeep } from '../sim/mafia.js';
import { COVER_JOBS, coverOwed, coverReady } from '../sim/cover.js';
import { bigAlerts, watchDialog, dumpDialog } from './bigjob.js';
import { supplyAlerts, watchSupplyDialog, dumpSupplyDialog } from './supplies.js';
import { openTool } from './owntools.js';
import { isElectric } from '../sim/tech.js';
import { CANAL_NAMES } from '../sim/context.js';
import { canalShips } from './worldnow.js';
import { taxDue, taxDay, taxDateText, TAX } from '../sim/home.js';
import { worksAt, projectOf, worksEffects } from '../sim/works.js';
import { pirateAlerts } from './sequels.js';

const LEVELS = { urgent: 0, watch: 1, info: 2 };

// Les nombres et unités de somme (k$, M$, Md$) sont retirés : une valeur qui passe de « 998 k$ » à « 1 M$ » ne refait pas
// une alerte non lue.
const alertKey = (level, icon, text, t) => `${level}|${icon}|${t ? (t.ship ?? t.ransom ?? t.customs ?? t.held ?? t.jettison ?? t.seized ?? t.bigWatch ?? t.bigDump ?? t.supplyWatch ?? t.supplyDump ?? t.warTool ?? t.panel ?? '') : ''}|${text.replace(/(Md|M|k)\$/g, '$').replace(/[\d\s.,%$−+-]+/g, '')}`;

// ---------- Lu / non lu, comme des courriels ----------
// Les compteurs rouges ne comptent que ce que vous n'avez pas encore vu. Une alerte vue
// reste dans la liste tant que la situation dure ; si elle disparaît puis revient, elle
// compte de nouveau. Gardé par compagnie dans la partie (sauvegardé avec elle).
export function seenOf(state, cid) {
  state.seen ??= {};
  return (state.seen[cid] ??= { alerts: [], fleet: [], news: state.t });
}
// Ce que compte le bouton Flotte : navires qui attendent vos ordres, paiements à encaisser.
export function fleetItems(state, cid) {
  return [...shipsOf(state, cid).filter(waitsForOrders).map((s) => `s${s.id}`), ...state.payments.filter((p) => p.company === cid).map((p) => `p${p.id}`)];
}
export function unreadCounts(state, ctx, cid) {
  const seen = seenOf(state, cid);
  const alerts = computeAlerts(state, ctx, cid);
  const keys = new Set(alerts.map((a) => a.key));
  seen.alerts = seen.alerts.filter((k) => keys.has(k));
  const unread = alerts.filter((a) => a.level <= 1 && !seen.alerts.includes(a.key));
  const items = fleetItems(state, cid);
  seen.fleet = seen.fleet.filter((k) => items.includes(k));
  return { alerts: unread.length, urgent: unread.some((a) => a.level === 0), fleet: items.filter((k) => !seen.fleet.includes(k)).length, unreadKeys: new Set(unread.map((a) => a.key)) };
}
// what : 'alerts' (tout le panneau), 'fleet' (navires et paiements), 'news' (le journal), ou 's<id>' (un navire).
export function markSeen(state, ctx, cid, what) {
  const seen = seenOf(state, cid);
  if (what === 'alerts') seen.alerts = computeAlerts(state, ctx, cid).map((a) => a.key);
  else if (what === 'fleet') seen.fleet = fleetItems(state, cid);
  else if (what === 'news') seen.news = state.t; // le journal ouvert : plus de losange sur son bouton
  else if (!seen.fleet.includes(what)) seen.fleet.push(what);
}

export function computeAlerts(state, ctx, companyId) {
  const company = state.companies[companyId];
  const out = [];
  const add = (level, icon, text, target = null, short = null) => out.push({ level: LEVELS[level], icon, text, target, short, key: alertKey(LEVELS[level], icon, text, target) });
  if (!company || company.bankrupt) return out;

  // Sanctions sur l'Iran et le Venezuela : levée ou retour annoncés (sim/events.js), dit à tous jusqu'au jour dit.
  const emb = state.embargo?.next;
  if (emb) add('watch', '⚖', emb.kind === 'lift'
    ? `Sanctions levées le ${date(emb.at, true)} : l'Iran et le Venezuela sortent de l'embargo (plus de tampon ni d'amende pour y commercer).`
    : `Retour des sanctions le ${date(emb.at, true)} : après cette date, commercer avec l'Iran ou le Venezuela marquera vos navires. Les contrats signés avant gardent leurs conditions.`);
  // Grands travaux annoncés dans votre port d'attache (sim/works.js) : ce qui change, et quand.
  const works = worksAt(state, company.homePort), wp = works && !works.done && projectOf(works);
  if (wp) add('info', '🚧', `Grands travaux chez vous, à ${PORTS[wp.port].name} : ${wp.name}, ouverture le ${date(works.open, true)}. Ce qui change : ${worksEffects(wp).join(', ')}.`, { panel: 'port', id: wp.port }, [`Grands travaux à ${PORTS[wp.port].name}`, `ouverture le ${date(works.open, true)}`]);
  // Crise mondiale du raffinage : les pétroliers n'ont plus de contrats hors des pays sous embargo.
  if (eco.oilCrisis(state) && shipsOf(state, companyId).some((s) => OIL_GOODS.some((g) => eco.holdFor(s.type, g)))) {
    add('watch', '🛢', `Crise mondiale du raffinage : plus aucun contrat ni appel d'offres de pétrole hors des pays sous embargo jusqu'au ${date(state.oilCrisis.until, true)}. Les contrats signés sont honorés ; désarmer un pétrolier coûte moins cher que l'attente.`, { panel: 'fleet' }, ['Crise du raffinage', `aucun contrat pétrolier jusqu'au ${date(state.oilCrisis.until, true)}`]);
  }
  // Canal fermé (ou trop peu profond pour eux) sur la route de vos navires en mer : ils attendront devant (règle 1 ; les
  // départs suivants passent ailleurs d'eux-mêmes). Aussi en pastille dans la barre du haut (ui/worldnow.js).
  for (const c of ['suez', 'panama']) {
    const ev = state.canals?.[c];
    if (!ev?.closed && !ev?.draftLimit) continue;
    const list = canalShips(state, ctx, companyId, c);
    if (!list.length) continue;
    const until = date(ev.until, true), names = list.map((s) => s.name).join(', ');
    const text = ev.closed
      ? (list.length > 1 ? `Le ${CANAL_NAMES[c]} est fermé jusqu'au ${until} : ${list.length} de vos navires attendront devant (${names}).` : `Le ${CANAL_NAMES[c]} est fermé jusqu'au ${until} : le ${list[0].name} attendra devant.`)
      : (list.length > 1 ? `Le ${CANAL_NAMES[c]} limite le tirant d'eau jusqu'au ${until} : ${list.length} de vos navires, trop profonds, attendront devant (${names}).` : `Le ${CANAL_NAMES[c]} limite le tirant d'eau jusqu'au ${until} : le ${list[0].name}, trop profond, attendra devant.`);
    add('watch', '⛔', text, { ship: list[0].id }, [list.length > 1 ? `${list.length} navires` : list[0].name, ev.closed ? `${CANAL_NAMES[c]} fermé jusqu'au ${until}` : `${CANAL_NAMES[c]} limité jusqu'au ${until}`]);
  }

  // Ouragans (sim/hurricanes.js) : un navire qui attend votre choix, et les ports fermés qui vous concernent (port
  // d'attache, entrepôt, navire à quai, en route ou programmé pour y aller).
  for (const s of shipsOf(state, companyId)) {
    if (s.voyage?.askHurr) add('urgent', '⚠', `Un ouragan barre la route du ${s.name} : il attend votre choix, contourner ou traverser (fiche du navire → Voyage). S'il est rattrapé, il le traverse.`, { ship: s.id }, [s.name, 'ouragan : contourner ou traverser ?']);
  }
  for (const port of Object.keys(state.portStorms || {})) {
    const r = portStormOf(state, port);
    if (!r || r.phase === 'engorgé') continue;
    const mine = company.homePort === port || company.depot?.port === port
      || shipsOf(state, companyId).some((s) => (s.port === port && s.status !== 'sea') || s.voyage?.to === port || s.plan?.to === port);
    if (mine) add('watch', '⚠', portStormText(state, port), { panel: 'port', id: port }, [r.phase === 'fermé' ? `${PORTS[port].name} fermé` : `${PORTS[port].name} fermera`, r.phase === 'fermé' ? `ouragan · jusqu'au ${date(r.until, true)}` : `ouragan · du ${date(r.from, true)} au ${date(r.until, true)}`]);
  }

  pirateAlerts(state, companyId, add); // pirates autour d'un port que personne n'a aidé (ui/sequels.js)

  // Côtes fragiles fermées à vos pétroliers sans coque renforcée après votre marée noire (règle n° 1).
  if (shipsOf(state, companyId).some(hullBanShip)) {
    for (const port of Object.keys(company.hullBans)) {
      const until = hullBanUntil(company, port);
      if (until > state.t) add('watch', '🐦', `Marée noire à ${PORTS[port].name} : la ville refuse vos pétroliers sans coque renforcée jusqu'au ${date(until, true)}. Les navires déjà en route et les contrats signés passent ; une coque renforcée se pose au chantier.`, null, [`Marée noire à ${PORTS[port].name}`, `vos pétroliers sans coque renforcée · jusqu'au ${date(until, true)}`]);
    }
  }

  // Trésorerie.
  const limit = seizureLimit(state, company);
  // Au-delà de la limite : le préavis de la banque (BANK.noticeDays jours) et sa date, puis une saisie par jour (règle n° 1).
  if (company.cash < -limit && company.bankNotice > state.t) {
    add('urgent', '🏦', `La banque saisira un navire le ${date(company.bankNotice, true)} si votre découvert (${money(-company.cash)}) reste au-delà de ${money(limit)}. Votre crédit est épuisé : encaissez, vendez une cargaison ou un navire.`,
      { panel: 'office' }, [`Saisie le ${date(company.bankNotice, true)}`, `découvert ${money(-company.cash)} · limite ${money(limit)}`]);
  } else if (company.cash < -limit && company.bankNotice) {
    add('urgent', '🏦', `La banque saisit un navire par jour tant que votre découvert (${money(-company.cash)}) reste au-delà de ${money(limit)}. Votre crédit est épuisé : encaissez, vendez une cargaison ou un navire.`,
      { panel: 'office' }, ['Saisies de la banque', `découvert ${money(-company.cash)} · limite ${money(limit)}`]);
  } else if (company.cash < 0 && creditRoom(state, company) < -company.cash) { // le crédit libre couvre le reste à la fin du jour (sim/loan.js)
    add(company.cash < -limit * 0.6 ? 'urgent' : 'watch', '🏦',
      `Découvert de ${money(-company.cash)} : au-delà de ${money(limit)}, la banque vous laisse ${BANK.noticeDays} jours, puis saisit un navire. Votre crédit libre ne le couvre plus : encaissez, ou vendez une cargaison ou un navire.`,
      { panel: 'office' }, [`Découvert ${money(-company.cash)}`, `préavis de saisie à ${money(limit)}`]);
  }
  // Impôt du 1er plus gros que la trésorerie, dans la semaine qui précède (règle n° 1 ; sim/home.js taxDue, game.taxWarn).
  const taxT = taxDue(state, company), taxAt = taxDay(state);
  if (taxAt - state.t <= TAX.warnDays * 24 && taxT.tax > Math.max(0, company.cash)) {
    add('watch', '🏛', `Impôts du ${taxDateText(state)} : environ ${money(taxT.tax)} sur les bénéfices de ce mois, plus que votre trésorerie (${money(company.cash)}). Encaissez ou vendez une cargaison avant, sinon votre crédit libre paiera le reste, puis le découvert.`,
      { panel: 'office' }, [`Impôts le ${taxDateText(state)}`, `environ ${money(taxT.tax)} · trésorerie ${money(company.cash)}`]);
  }
  // Pacte des actionnaires (sim/pact.js, règle n° 1) : la réunion qui attend votre promesse, ce qu'elle coûtera (de la
  // lettre de mars à la réunion, pour une promesse d'argent), la promesse en retard (dès la lettre des six mois), les
  // navires au-delà de la limite.
  const P = company.pact;
  if (P?.open) {
    add('urgent', '💼', `Réunion des actionnaires : choisissez votre promesse avant le ${date(P.open.until, true)}, sinon aucune promesse cette année.`,
      { panel: 'office', tab: 'actionnaires' }, ['Réunion des actionnaires', `promesse à choisir avant le ${date(P.open.until, true)}`]);
  } else if (P?.kind) {
    const m = dateOf(state.t).getUTCMonth();
    const v = m >= PACT.provide && m < PACT.month ? provision(state, company) : null;
    if (v && (v.kind === 'dividend' || v.save)) {
      // Rompue, elle coûterait aussi un navire (sim/pact.js saleWarn) : dit avec ce qu'il faut prévoir.
      const sale = v.grade === 'broken' ? saleWarn(state, company) : '';
      add(v.cash < v.pay ? 'urgent' : 'watch', '💼', sale ? `${provisionLine(v)} ${sale}` : provisionLine(v), { panel: 'office', tab: 'actionnaires' },
        ['Réunion de fin juin', v.kind === 'dividend' ? `gardez ${money(v.pay)}` : `prévoir ${money(v.pay)}`]);
    } else {
      // Toute l'année, la promesse et ce qu'il reste à faire (choix du propriétaire 2026-12-21) : une information tant
      // qu'elle est en bonne voie, à surveiller si elle s.annonce à la limite, urgente en retard dans le dernier trimestre.
      const t = track(state, company), [now, todo] = trackText(t);
      add(t.tone === 'kept' ? 'info' : t.tone === 'short' || t.elapsed < 0.75 ? 'watch' : 'urgent', '💼',
        `Promesse aux actionnaires (${KIND_NAMES[P.kind]}), ${trackTag(t)} : ${now}, ${todo}.${t.tone === 'kept' ? '' : ` ${missText(state, company)}`}`,
        { panel: 'office', tab: 'actionnaires' }, ['Promesse aux actionnaires', `${trackTag(t)} · ${now}`]);
    }
  }
  // Le navire que le conseil a mis en vente après une promesse rompue (sim/pact.js boardSales) : jusqu'à son départ.
  if (P?.sale) {
    add('watch', '💼', `Promesse rompue : le conseil vend le ${P.sale.name} et garde le prix. Il part dès qu'il est au port, cales vides, et ne prend plus rien d'ici là.`,
      { panel: 'office', tab: 'actionnaires' }, ['Pacte des actionnaires', `le conseil vend le ${P.sale.name}`]);
  }
  const over = P ? shipsOf(state, companyId).length - pactRoom(company) : 0;
  if (over > 0) {
    add('watch', '💼', `Flotte au-delà de votre pacte (${pactRoom(company)} navires) : les actionnaires prennent ${pctOf(cutShare(over))} du bénéfice de chaque mois.`,
      { panel: 'office', tab: 'actionnaires' }, ['Pacte des actionnaires', `${pctOf(cutShare(over))} du bénéfice du mois`]);
  }
  const credit = creditLimit(state, company);
  // Sans navire ni commande, la dette au-delà de la limite (game.checkEmpty) : la faillite à l'échéance (règle n° 1).
  if (company.emptyUntil > state.t) {
    const day = date(company.emptyUntil, true);
    add('urgent', '🏦', `Plus aucun navire, et votre dette (${money(company.debt)}) dépasse votre limite de crédit (${money(credit)}) : faillite le ${day}, sauf si vous achetez ou commandez un navire, ou remboursez jusqu'à la limite.`,
      { panel: 'office' }, [`Faillite le ${day}`, `dette ${money(company.debt)} · limite ${money(credit)}`]);
  }
  const owed = company.debt + cargoLoans(state, companyId); // un seul plafond pour les deux (core.js creditRoom)
  if (company.debt > 0 && heavyDebt(state, company)) {
    add('watch', '💳', `Emprunts à ${pct((owed / Math.max(1, credit)) * 100)} de votre plafond de crédit, prêts sur cargaison compris : tout votre prêt coûte ${num(BANK.dear * 100)} points de plus par an tant que vous dépassez ${pctOf(BANK.near)}.`, { panel: 'office' }, ['Crédit', `${pct((owed / Math.max(1, credit)) * 100)} du plafond · prêt plus cher`]);
  }
  // Prêteur de l'ombre : quota de colis avant l'échéance (règle n° 1).
  const L = company.lender;
  if (L && L.done < SHADOW_LENDER.quota && L.due - state.t < 45 * 24) {
    add(L.due - state.t < 15 * 24 ? 'urgent' : 'watch', '💀', `Prêteur de l'ombre : encore ${SHADOW_LENDER.quota - L.done} colis discret(s) à livrer avant le ${date(L.due, true)}, sinon votre taux remonte à celui de la banque (${Math.round(FLAGS[company.flag].rate * 100)} %).`, { panel: 'office' }, ['Prêteur de l\'ombre', `${SHADOW_LENDER.quota - L.done} colis avant le ${date(L.due, true)}`]);
  }

  for (const s of shipsOf(state, companyId)) {
    if (s.hijacked) add('urgent', '☠', `Le ${s.name} est aux mains de pirates (${s.hijacked.zone}) : ils réclament ${money(s.hijacked.ransom)}.`, { ransom: s.id }, [s.name, `pirates · rançon ${money(s.hijacked.ransom)}`]);
  }
  for (const c of state.cases || []) {
    if (c.company !== companyId) continue;
    const s = state.ships.find((x) => x.id === c.shipId);
    add('urgent', '✉', canBribe(company, c.port) ? `La douane de ${PORTS[c.port].name} retient le ${s?.name || 'navire'} : payer l'amende ou tenter un arrangement ? Sans réponse le ${date(c.until, true)}, l'amende est prise.`
      : `La douane de ${PORTS[c.port].name} retient le ${s?.name || 'navire'} et n'attend que l'amende. Sans réponse le ${date(c.until, true)}, elle est prise.`, { customs: c.id }, [s?.name || 'Navire', `retenu par la douane de ${PORTS[c.port].name}`]);
  }
  for (const s of shipsOf(state, companyId)) {
    if (!s.seized) continue;
    add('urgent', s.seized.by === 'justice' ? '⚖' : '🔫', s.seized.by === 'justice' ? `Le ${s.name} est confisqué à ${PORTS[s.seized.port].name} : caution de ${money(s.seized.ransom)}, ou il est perdu.`
      : s.seized.kind === 'crew' ? `L'équipage du ${s.name} est retenu par un gang à ${PORTS[s.seized.port].name} : rançon de ${money(s.seized.ransom)}.` : `Le ${s.name} est aux mains d'un gang à ${PORTS[s.seized.port].name} : rançon de ${money(s.seized.ransom)}.`, { seized: s.id }, [s.name, s.seized.by === 'justice' ? `confisqué à ${PORTS[s.seized.port].name} · caution ${money(s.seized.ransom)}` : s.seized.kind === 'crew' ? `équipage pris à ${PORTS[s.seized.port].name} · rançon ${money(s.seized.ransom)}` : `pris par un gang à ${PORTS[s.seized.port].name} · rançon ${money(s.seized.ransom)}`]);
  }
  for (const [port, until] of Object.entries(company.grudge || {})) {
    if (until > state.t) add('watch', '⚠', `Un gang de ${PORTS[port].name} en veut à votre compagnie jusqu'au ${date(until, true)} : ${Math.round(DARK.grudgeSeize * 100)} % de risque de saisie à chaque escale.`, null, [`Gang de ${PORTS[port].name}`, `${Math.round(DARK.grudgeSeize * 100)} % de saisie par escale · jusqu'au ${date(until, true)}`]);
  }
  // Le partenariat d'un gang (sim/mafia.js PARTNER) : les cargaisons dues et la date, ou la prochaine vente qui sera pour lui.
  for (const port of Object.keys(company.partner || {})) {
    const P = partnerState(state, company, port);
    if (P?.owed) add('watch', '🕴', `Associé de ${gangName(port)} à ${PORTS[port].name} : ${P.owed} cargaison${P.owed > 1 ? 's' : ''} d'au moins ${money(P.min)} à y vendre avant le ${date(P.until, true)}, dont elle garde ${pctOf(1 - partnerKeep(company, port))} du bénéfice. Ou payer ${money(P.cost)} pour en finir. Refus ou retard : sa rancune.`, { partner: port }, [`Partenariat · ${PORTS[port].name}`, `${P.owed} cargaison${P.owed > 1 ? 's' : ''} due${P.owed > 1 ? 's' : ''} · avant le ${date(P.until, true)}`]);
    else if (P?.deals >= PARTNER.free) add('watch', '🕴', `À ${PORTS[port].name}, ${gangName(port)} a vu ${P.deals} ventes avec bénéfice : la prochaine avant le ${date(P.fades, true)} sera pour elle (tout son bénéfice), et un partenariat commencera.`, { panel: 'port', id: port }, [`Gang de ${PORTS[port].name}`, `prochaine vente pour le gang · jusqu'au ${date(P.fades, true)}`]);
  }
  // Une prise étouffée par la Mafia (sim/cover.js) : la mission due, sa date, et l'addition sinon.
  const C = coverOwed(company);
  if (C) add(C.until - state.t < 30 * 24 ? 'urgent' : 'watch', '🕴', `La Mafia a étouffé une prise pour vous. Faites une mission pour elle avant le ${date(C.until, true)} : ${COVER_JOBS}. Sinon, l'addition arrive : ${money(C.bill)} et vertu −${C.virtue}.`, { panel: 'port', id: C.port }, ['Mission due à la Mafia', `avant le ${date(C.until, true)} · sinon ${money(C.bill)}`]);
  // Vendetta de la Mafia (passager de marque arrêté) : les ports du pays, la date, le prix du sang qui l'arrête.
  for (const [flag, v] of Object.entries(company.vendetta || {})) {
    if (v.until > state.t) add('urgent', '🧨', `Vendetta de ${gangName(v.from)} : jusqu'au ${date(v.until, true)}, le premier de vos navires à quai cales vides dans un port de ${FLAGS[flag].name} explosera ou disparaîtra. Chargés, vos navires ne risquent rien. Prix du sang pour l'arrêter : ${money(v.price)}.`, { vendetta: flag }, [`Vendetta · ${FLAGS[flag].name}`, `navires vides à quai visés · jusqu'au ${date(v.until, true)}`]);
  }
  for (const [flag, until] of Object.entries(company.bans || {})) {
    if (until > state.t) add('watch', '⛔', `${FLAGS[flag].name} interdit ses ports à votre compagnie jusqu'au ${date(until, true)} (pollution).`, null, [FLAGS[flag].name, `ports fermés jusqu'au ${date(until, true)}`]);
  }
  const ships = shipsOf(state, companyId);
  for (const ship of ships) {
    const T = SHIP_TYPES[ship.type];
    const go = { ship: ship.id };
    if (ship.busyWhat === 'détention') {
      add('urgent', '🚨', `Le ${ship.name} est immobilisé à ${PORTS[ship.port].name} par les inspecteurs : réparations jusqu'au ${date(ship.busyUntil, true)}, ou vente en l'état.`, go, [ship.name, `immobilisé à ${PORTS[ship.port].name} jusqu'au ${date(ship.busyUntil, true)}`]);
    }
    if (ship.status !== 'laidup' && ship.condition < SEAWORTHY && company.insurance !== 'aucune') {
      const pol = ship.cargo && isPolluting(ship.cargo.good) ? ' Avec sa cargaison polluante, une marée noire vous coûterait aussi le nettoyage et une interdiction d\'escale.' : '';
      add('urgent', '✖', `Le ${ship.name} n'est plus assuré (état ${pct(ship.condition)}) : un naufrage ou une réclamation serait entièrement à vos frais.${pol}`, go, [ship.name, `plus assuré · état ${pct(ship.condition)}`]);
    } else if (ship.status !== 'laidup' && ship.condition < SEAWORTHY + 10) {
      add('watch', '🔧', `Le ${ship.name} s'use (état ${pct(ship.condition)}) : l'assurance cesse sous ${SEAWORTHY} %.`, go, [ship.name, `usé · état ${pct(ship.condition)}`]);
    }
    // Carnet d'avaries (sim/defects.js) : ce qui ferait immobiliser le navire s'il est inspecté (règle n° 1), une mineure
    // qui devient grave dans le mois, les nœuds perdus par les machines.
    if (ship.status !== 'laidup') {
      const age = eco.ageYears(state, ship), hold = holdingDefects(ship, holdSerious(state));
      if (hold.length && ship.condition < inspectionThreshold(age) && ship.busyWhat !== 'détention') {
        const first = defectName(hold[0]), where = ship.status === 'sea' && ship.voyage ? PORTS[ship.voyage.to].name : null;
        const text = where ? (hold.length > 1 ? `Le ${ship.name} arrive à ${where} sous ${inspectionThreshold(age)} % avec ${hold.length} avaries 🏛, dont « ${first} » : immobilisé s'il est inspecté.` : `Le ${ship.name} arrive à ${where} sous ${inspectionThreshold(age)} % avec une avarie 🏛, « ${first} » : immobilisé s'il est inspecté.`)
          : hold.length > 1 ? `Le ${ship.name} est sous ${inspectionThreshold(age)} % avec ${hold.length} avaries 🏛, dont « ${first} » : immobilisé s'il est inspecté.` : `Le ${ship.name} est sous ${inspectionThreshold(age)} % avec une avarie 🏛, « ${first} » : immobilisé s'il est inspecté.`;
        add(where && isStrict(ship.voyage.to) ? 'urgent' : 'watch', '🏛', text, go, [ship.name, where ? `immobilisé s'il est inspecté à ${where}` : 'immobilisé s\'il est inspecté']);
      }
      const soon = worseningSoon(ship, state.t);
      if (soon.length) {
        const left = Math.max(1, Math.ceil(daysToWorse(soon[0], state.t)));
        add('watch', '🔧', `Le ${ship.name} : « ${defectName(soon[0])} » devient grave dans ${left} j si elle n'est pas réparée.`, go, [ship.name, `avarie grave dans ${left} j`]);
      }
      const knots = lostKnots(ship);
      if (knots >= 1) add('watch', '⏳', `Le ${ship.name} perd ${numMax1(knots)} nœuds (avaries des machines) : ses voyages sont plus longs.`, ship.status === 'port' ? { ship: ship.id, tab: 'chantier' } : go, [ship.name, `lent de ${numMax1(knots)} nœuds : moteurs usés`]);
    }
    if (ship.status === 'sea' && ship.voyage) {
      const v = ship.voyage;
      const need = act.fuelToFinish(state, ctx, ship, v.speed);
      if (need > ship.fuel && isElectric(ship)) add('urgent', '⛽', `Le ${ship.name} n'a pas assez de batterie pour atteindre ${PORTS[v.to].name} : il faudra une recharge d'urgence en mer, très chère. Ralentissez-le.`, go, [ship.name, `batterie insuffisante pour ${PORTS[v.to].name}`]);
      else if (need > ship.fuel) add('urgent', '⛽', `Le ${ship.name} n'a pas assez de carburant pour atteindre ${PORTS[v.to].name} : il faudra un soutage d'urgence en mer, très cher. Ralentissez-le.`, go, [ship.name, `carburant insuffisant pour ${PORTS[v.to].name}`]);
      const sr = sanctionRisk(state, ship, v.to);
      if (sr) add('watch', '⚖', `Le ${ship.name}, passé par un pays sous embargo, fait route vers ${PORTS[v.to].name} qui applique les sanctions : risque d'amende de ${money(sr.fine)}.`, go, [ship.name, `amende possible à ${PORTS[v.to].name} : ${money(sr.fine)}`]);
      const pr = papersRisk(state, ship, v.to); // papiers réécrits : la piste du numéro OMI (sim/shady.js)
      if (pr) add('watch', '🕴', `Le ${ship.name}, aux papiers réécrits, fait route vers ${PORTS[v.to].name} qui applique les sanctions : ${Math.round(pr.odds * 100)} % de risque qu'on remonte son numéro OMI (amende de ${money(pr.fine)}, navire retenu).`, go, [ship.name, `papiers réécrits · piste ${Math.round(pr.odds * 100)} % à ${PORTS[v.to].name}`]);
      if (ship.contraband) {
        const p = detectionChance(ship, v.to, company, ship.contraband.steps || 0, ship.contraband.customsK ?? 1);
        if (p >= 0.15) add('watch', '📦', `Le ${ship.name} transporte un colis caché vers ${PORTS[v.to].name}, où la douane est sévère.`, go, [ship.name, `colis caché · fouille ${Math.round(p * 100)} % à ${PORTS[v.to].name}`]);
      }
      const c = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
      if (c && dueAt(state, ctx, ship) > c.deadline) {
        const perish = GOODS[c.good].perishable;
        add(perish ? 'urgent' : 'watch', '⏰', `Le ${ship.name} arrivera en retard à ${PORTS[c.to].name} (délai le ${date(c.deadline, true)}) : 3 % de pénalité par jour${perish ? ', et la marchandise se gâte' : ''}. Accélérez si possible.`, go, [ship.name, perish ? `en retard à ${PORTS[c.to].name} · −3 %/jour · périssable` : `en retard à ${PORTS[c.to].name} · −3 %/jour`]);
      }
    }
    // Glaces : navire pris, gel annoncé dans son port, arrivée qui risque de tomber après le gel.
    if (ship.iced && ship.status !== 'sea') {
      add('watch', '🧊', `Le ${ship.name} est pris par les glaces à ${PORTS[ship.port].name} (${forecastText(state, ship.port, ship)}) : un brise-glace pour partir coûte ${escortText(ship, state)}, ou désarmez-le pour l'hiver.`, go, [ship.name, `pris par les glaces · brise-glace ${escortText(ship, state)}`]);
    } else if (ship.status !== 'sea' && isSeasonal(ship.port)) {
      const f = iceForecast(state, ship.port, ship);
      if (f.open && f.from - state.t < 21 * 24) add(f.known || f.from - state.t < ICE.announce * 24 ? 'urgent' : 'watch', '❄', `Le ${ship.name} est à ${PORTS[ship.port].name} : ${forecastText(state, ship.port, ship)}. Partez avant, ou il faudra un brise-glace (${escortText(ship, state)}).`, go, [ship.name, `glaces à ${PORTS[ship.port].name} dès le ${date(f.known ? f.at : f.from, true)}`]);
    }
    if (ship.status === 'sea' && ship.voyage && isSeasonal(ship.voyage.to)) {
      const to = ship.voyage.to, risk = iceRisk(state, to, etaOf(state, ctx, ship), ship);
      if (risk > 0) add(risk >= 1 ? 'urgent' : 'watch', '❄', `Le ${ship.name} risque de trouver ${PORTS[to].name} pris par les glaces à son arrivée (${risk >= 1 ? 'certain' : pct(risk * 100)}, ${forecastText(state, to, ship)}) : un brise-glace coûterait ${escortText(ship, state)}. Accélérez si possible.`, go, [ship.name, `glaces à l'arrivée à ${PORTS[to].name} (${risk >= 1 ? 'certain' : pct(risk * 100)})`]);
    }
    if (ship.dark && !ship.dark.big && ship.dark.kind !== 'supply' && ship.status === 'sea' && ship.voyage) { // grosse affaire : ui/bigjob.js bigAlerts ; pirates ravitaillés : ui/supplies.js supplyAlerts
      const p = tipK(state, ship, darkDetect(ship, ship.voyage.to, company, ship.dark.steps || 0, ship.dark.customsK ?? 1, ship.dark.kind));
      if (ship.dark.kind === 'vip') add(p >= 0.2 ? 'urgent' : 'watch', jobKind(ship.dark).icon, `Passager de marque à bord du ${ship.name} : la douane de ${PORTS[ship.voyage.to].name} le trouve dans ${Math.round(p * 100)} % des cas (vendetta de la Mafia).`, go, [ship.name, `passager de marque · fouille ${Math.round(p * 100)} % à ${PORTS[ship.voyage.to].name}`]);
      else if (coverReady(company)) add('watch', jobKind(ship.dark).icon, `Cargaison noire à bord du ${ship.name} : la douane de ${PORTS[ship.voyage.to].name} la trouve dans ${Math.round(p * 100)} % des cas (première prise : la Mafia l'étouffe).`, go, [ship.name, `cargaison noire · fouille ${Math.round(p * 100)} % à ${PORTS[ship.voyage.to].name}`]);
      else add(p >= 0.2 ? 'urgent' : 'watch', jobKind(ship.dark).icon, `Cargaison noire à bord du ${ship.name} : la douane de ${PORTS[ship.voyage.to].name} la trouve dans ${Math.round(p * 100)} % des cas (confiscation, scandale).`, go, [ship.name, `cargaison noire · fouille ${Math.round(p * 100)} % à ${PORTS[ship.voyage.to].name}`]);
    }
    // L'enveloppe d'un gang (sim/mafia.js) : à remettre avant sa date ; en retard, à rapporter, sinon une étoile perdue.
    const E = ship.envelope;
    if (E && !E.back) add(E.deadline - state.t < 7 * 24 ? 'urgent' : 'watch', '✉', `Enveloppe à bord du ${ship.name} : à remettre à ${PORTS[E.to].name} avant le ${date(E.deadline, true)} (${money(E.pay)}). En retard, il faudra la rapporter à ${PORTS[E.from].name}.`, go, [ship.name, `enveloppe pour ${PORTS[E.to].name} · avant le ${date(E.deadline, true)}`]);
    else if (E) add('urgent', '✉', `Trop tard pour l'enveloppe du ${ship.name} : rapportez-la à ${PORTS[E.from].name} avant le ${date(E.back, true)}, ou ${gangName(E.from)} vous retirera une étoile.`, go, [ship.name, `rapporter l'enveloppe à ${PORTS[E.from].name} · avant le ${date(E.back, true)}`]);
    // Visite du chantier (sim/survey.js) : un seul rappel, deux mois avant (SURVEY.remind), avec la valeur de revente
    // (vendre avant la visite est un choix), puis le retard.
    const stage = ship.status === 'laidup' ? null : surveyStage(state, ship);
    if (stage) {
      const refit = refitDue(ship), due = date(ship.surveyDue, true), at = { ship: ship.id, tab: 'chantier' };
      if (stage === 'late') {
        if (refit) add('urgent', '🔧', `Le ${ship.name} a passé la date de sa grande refonte (${due}) : les chargeurs le refusent. Refondez-le dans un chantier moyen ou grand, ou vendez-le.`, at, [ship.name, 'grande refonte en retard · chargeurs refusés']);
        else add('urgent', '🔧', `Le ${ship.name} a passé la date de son inspection au chantier (${due}) : les chargeurs le refusent. Faites-la dans un port à chantier, ou vendez-le.`, at, [ship.name, 'inspection au chantier en retard · chargeurs refusés']);
      } else {
        const cost = money(surveyEstimate(state, ship).cost), value = money(eco.salePrice(state, ship));
        if (refit) add('watch', '🔧', `Grande refonte du ${ship.name} avant le ${due} (≈ ${cost}) dans un chantier moyen ou grand, ou vendez-le avant (${value} aujourd'hui). En retard, les chargeurs le refuseront.`, at, [ship.name, `grande refonte avant le ${due}`]);
        else add('watch', '🔧', `Inspection au chantier du ${ship.name} avant le ${due} (≈ ${cost}) dans un port à chantier, ou vendez-le avant (${value} aujourd'hui). En retard, les chargeurs le refuseront.`, at, [ship.name, `inspection au chantier avant le ${due}`]);
      }
    }
    const cert = ship.status === 'sea' && ship.voyage ? certRisk(ship, ship.voyage.to) : null;
    if (cert) add('watch', '📋', `Le ${ship.name} arrive à ${PORTS[ship.voyage.to].name} avec un faux certificat : ${Math.round(cert.odds * 100)} % de risque d'être découvert (détention, vraie inspection au prix fort, amende de ${money(cert.fine)}).`, go, [ship.name, `faux certificat · contrôle ${Math.round(cert.odds * 100)} % à ${PORTS[ship.voyage.to].name}`]);
    if (ship.status === 'laidup' && eco.freightLevel(state, ship.type) >= 1) {
      const cat = T.category.toLowerCase();
      add('info', '📈', `Le fret est remonté pour les ${cat.endsWith('s') ? cat : cat + 's'} : réarmer le ${ship.name} ?`, go, [ship.name, 'fret remonté · réarmer ?']);
    }
  }
  plotAlerts(state, companyId, add); // colis et cargaisons noires dénoncés
  warAlerts(state, companyId, add); // QG stratégique : ce qui vous vise, vos coups en cours (ui/warroom.js)
  councilAlerts(state, companyId, add); // conseil maritime : votre mesure à choisir, la mesure annoncée ou en cours
  challengeAlerts(state, companyId, add); // le défi de l'été : ce qu'il reste à faire, la caisse trouvée, un prix à choisir
  boatShowAlerts(state, ctx, companyId, add); // défilé du salon naval : vos inscrits, ceux qui n'y seront pas à temps
  bigAlerts(state, companyId, add); // grosses affaires : la vôtre, et les rumeurs (guetter, jeter la cargaison)
  supplyAlerts(state, companyId, add); // pirates ravitaillés : la vôtre, les rumeurs et les vagues en cours
  // Coups de la famille en cours (sim/family.js) : les vôtres, et ceux d'une compagnie de l'ombre (ce qu'ils coupent, jusqu'à quand).
  for (const o of state.companies) for (const id of FAMILY_IDS) {
    const u = o.bankrupt ? 0 : o.family?.until?.[id] ?? 0;
    if (u <= state.t) continue;
    const M = FAMILY_MOVES[id];
    if (o.id === companyId) add('info', M.icon, `Votre « ${M.name} » court jusqu'au ${date(u, true)}. ${M.text}`, null, [M.name, `jusqu'au ${date(u, true)}`]);
    else add('watch', M.icon, M.told(o, date(u, true)), null, [`${M.name} · ${o.name}`, `jusqu'au ${date(u, true)}`]);
  }
  // Liste noire : ce qu'elle ferme ; ou l'infamie qui s'en approche.
  if (company.blacklisted) add('info', '⛔', shadowCreditFull(state, company)
    ? `Liste noire internationale depuis le ${date(company.blacklisted.t, true)} : ports d'Europe, d'Amérique du Nord, du Japon, de Corée et d'Océanie fermés à vos navires ; seule la banque de l'ombre vous prête (${pctOf(shadowLoan(state, company))} de votre flotte pour l'Ennemi public numéro un, à ${Math.round(shadowRate(company) * 100)} % avec vos étoiles ✮).`
    : `Liste noire internationale depuis le ${date(company.blacklisted.t, true)} : ports d'Europe, d'Amérique du Nord, du Japon, de Corée et d'Océanie fermés à vos navires ; seule la banque de l'ombre vous prête (${pctOf(shadowLoan(state, company))} de votre flotte, à ${Math.round(shadowRate(company) * 100)} % avec vos étoiles ✮).`, null, ['Liste noire', `depuis le ${date(company.blacklisted.t, true)}`]);
  else if (company.secretInfamy && infamyTotal(company) >= BLACKLIST.warn) add('watch', '⛔', `Dossier secret : infamie ${Math.round(infamyTotal(company))}. À ${BLACKLIST.infamy}, il sort au grand jour et c'est la liste noire internationale pour toujours (ports des pays qui appliquent les sanctions et banques régulières fermés).`, null, [`Dossier secret ${Math.round(infamyTotal(company))}`, `liste noire à ${BLACKLIST.infamy}`]);
  else if ((company.infamy || 0) >= BLACKLIST.warn) add('watch', '⛔', `Infamie ${Math.round(company.infamy)} : à ${BLACKLIST.infamy}, liste noire internationale pour toujours (ports des pays qui appliquent les sanctions et banques régulières fermés).`, null, [`Infamie ${Math.round(company.infamy)}`, `liste noire à ${BLACKLIST.infamy}`]);
  // Rachat : une offre sur la table, ou des concurrents qui en ont les moyens. Médaille de la domination, comme les créances
  // et les coups du QG stratégique : 🤝 ne dit plus que la confiance (2026-12-22).
  const bid = pendingBid(state, companyId);
  if (bid) add('urgent', '🚩', `${state.companies[bid.by].name} veut racheter votre compagnie (${money(bid.price)}) : vos actionnaires votent le ${date(bid.until, true)} si l'offre tient toujours, ${oddsText(bid.odds ?? 1)} de chances qu'ils vendent.`, { bid: bid.id }, [state.companies[bid.by].name, `offre de rachat ${money(bid.price)} · vote le ${date(bid.until, true)} (${oddsText(bid.odds ?? 1)})`]);
  else {
    const buyers = state.companies.filter((o) => o.id !== companyId && !o.bankrupt && canTakeover(state, o.id, companyId).ok);
    // …ou qui approchent de la taille requise (le plus gros).
    const near = state.companies.filter((o) => o.id !== companyId && mayBuy(o) && !buyers.includes(o) && sizeRatio(state, o, company) >= TAKEOVER.size * TAKEOVER.warnAt)
      .sort((a, b) => sizeRatio(state, b, company) - sizeRatio(state, a, company));
    // Les meilleures chances d'un acheteur : son offre la plus haute (règle n° 1, la chance avant l'offre).
    const best = Math.max(0, ...buyers.map((o) => takeoverOdds(state, o, company, TAKEOVER.offerMax).p));
    if (buyers.length) add('watch', '🚩', buyers.length > 1
      ? `${buyers.map((o) => o.name).join(', ')} pourraient faire une offre à vos actionnaires : à +${pctOf(TAKEOVER.offerMax)}, ils vendraient avec ${oddsText(best)} de chances au plus. Pour leur échapper : grandir plus vite qu'eux ; votre réputation retient vos actionnaires.`
      : `${buyers[0].name} pourrait faire une offre à vos actionnaires : à +${pctOf(TAKEOVER.offerMax)}, ils vendraient avec ${oddsText(best)} de chances. Pour lui échapper : grandir plus vite que lui ; votre réputation retient vos actionnaires.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [buyers.length > 1 ? `${buyers.length} rivaux` : buyers[0].name, buyers.length > 1 ? `peuvent faire une offre (${oddsText(best)} au plus)` : `peut faire une offre (${oddsText(best)} au plus)`]);
    // Ses chances sont faibles : il peut d'abord prendre un navire de force (sim/forcedsale.js aiForce), et la fiche du rachat le dit aussi.
    const weak = buyers.find((o) => !o.human && takeoverOdds(state, o, company, TAKEOVER.offerMax).p < FORCED.aiOdds);
    if (weak) add('info', '🚢', forcedWarning(), { panel: 'victory', id: 'domination', tab: 'classement' }, [weak.name, 'peut forcer la vente d\'un de vos navires']);
    if (!buyers.length && near.length) add('watch', '🚩', `${near[0].name} pèse ${dec(sizeRatio(state, near[0], company), 1)} fois votre compagnie : à ${numMax1(TAKEOVER.size)} fois, elle pourra faire une offre à vos actionnaires. Pour lui échapper : grandir plus vite qu'elle.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [near[0].name, `pèse ${dec(sizeRatio(state, near[0], company), 1)} fois votre compagnie`]);
  }
  // Votre offre sur un concurrent, en attente du vote de ses actionnaires ; en rouge si elle ne tient plus (règle n° 1).
  const mine = ownBid(state, companyId);
  if (mine) {
    const tg = state.companies[mine.target], day = date(mine.until, true), odds = oddsText(mine.odds ?? 1);
    const chk = canTakeover(state, companyId, mine.target, { ignoreBid: mine.id, offer: mine.offer, feePaid: true });
    if (chk.ok) add('info', '🚩', `Votre offre sur ${tg.name} (${money(mine.price)}) : ses actionnaires votent le ${day}, ${odds} de chances qu'ils vendent.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [tg.name, `vote sur votre offre le ${day} (${odds})`]);
    else add('urgent', '🚩', `Votre offre sur ${tg.name} ne tient plus : ${chk.why} Si rien ne change d'ici le vote, le ${day}, elle tombera et les frais seront perdus.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [tg.name, `votre offre ne tient plus · vote le ${day}`]);
  }
  // Briser (« Seul maître à bord », sim/takeover.js) : une créance déposée sur vous, ou votre dette qui ouvre la porte à
  // celui qui a le plus dépensé contre vous (règle n° 1 : le risque, la conséquence et comment l'éviter, avant).
  const claim = breakOf(state, companyId); // credit : la limite de crédit, lue plus haut
  if (claim) {
    const by = state.companies[claim.by], day = date(claim.until, true);
    add('urgent', '🚩', `${by.name} a déposé une créance sur votre compagnie : ramenez votre dette (${money(company.debt)}) sous votre limite de crédit (${money(credit)}) d'ici le ${day}, sinon vos créanciers vous cèdent à ${by.name} et la partie est finie.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [by.name, `créance · échéance le ${day}`]);
  } else {
    const top = breakerOf(state, company);
    const able = top && mayBuy(top.c) && levelOf(top.c) >= TAKEOVER.minLevel;
    if (able && overLimit(state, company)) add('urgent', '🚩', `Votre dette (${money(company.debt)}) dépasse votre limite de crédit (${money(credit)}) : ${top.c.name}, qui a dépensé ${money(top.cost)} contre vous en un an, peut déposer une créance et reprendre votre compagnie ${BREAK.graceDays} jours plus tard. Pour l'éviter : rembourser sous votre limite.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [top.c.name, 'peut vous briser']);
    else if (able && company.debt > BREAK.watch * credit) add('watch', '🚩', `Votre dette atteint ${pctOf(company.debt / Math.max(1, credit))} de votre limite de crédit : au-delà, ${top.c.name}, qui a dépensé ${money(top.cost)} contre vous en un an, pourrait vous briser. Pour l'éviter : rembourser, ou ne plus emprunter.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [top.c.name, `dette à ${pctOf(company.debt / Math.max(1, credit))} de la limite`]);
  }
  const myClaim = ownBreak(state, companyId);
  if (myClaim) {
    const tg = state.companies[myClaim.target], day = date(myClaim.until, true);
    const chk = canBreak(state, companyId, myClaim.target, { ignore: myClaim.id, due: true });
    if (chk.ok) add('info', '🚩', `Votre créance sur ${tg.name} : si sa dette reste au-dessus de sa limite jusqu'au ${day}, ses créanciers vous la cèdent pour ${money(chk.price)}.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [tg.name, `créance · échéance le ${day}`]);
    else add('urgent', '🚩', `Votre créance sur ${tg.name} ne tient plus : ${chk.why} Si rien ne change d'ici le ${day}, elle tombera.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [tg.name, `créance · échéance le ${day}`]);
  }
  // Une compagnie en difficulté est à vendre, et la vôtre a une tentative de rachat (sim/chest.js).
  const S = distressSale(state);
  if (S && levelOf(company) >= TAKEOVER.minLevel && !company.blacklisted && buysLeft(company) > 0) {
    add('info', '🚩', `${S.name}, en difficulté, est à vendre jusqu'au ${date(S.until, true)} : ${money(S.price)}, et ${money(S.value)} de plus dans votre trésor de guerre pour racheter vos concurrents. La première qui paie l'a.`, { panel: 'victory', id: 'domination', tab: 'classement' }, [S.name, `à vendre · jusqu'au ${date(S.until, true)}`]);
  }
  // Les pirates d'une compagnie démantelée chassent vos navires (sim/takeover.js DISMANTLE).
  if (company.pirateHunt) {
    const H = company.pirateHunt, day = date(H.until, true);
    add('watch', '☠', `Les pirates de ${H.from} chassent vos navires jusqu'au ${day} : +${pctOf(H.k)} d'attaques en zone de pirates, compris dans le risque de chaque voyage.`, null, [`Pirates de ${H.from}`, `jusqu'au ${day}`]);
  }
  // « La plus respectée » : 100 atteint, il manque des opérations de la marine, et aucune n'est en cours (ui/warroom.js dit la sienne et
  // l'appel). Orange une fois les six mois tenus : la victoire n'attend plus qu'elles.
  if (company.repHold && victoryOn(state, 'reputation') && navyLeft(company) > 0 && !navyOp(state, companyId) && !navyCall(state, companyId)) {
    const all = state.t - company.repHold.since >= VICTORY.repHoldDays * 24, n = `${navyWon(company)} sur ${VICTORY.repNavy}`;
    add(all ? 'watch' : 'info', '🚷', `« ${VICTORY_INFO.reputation.name} » demande ${VICTORY.repNavy} opérations de la marine réussies depuis que vous êtes à 100 : ${n}. Prochain appel de la marine le ${date(navyNext(state), true)}, à la compagnie la mieux réputée ; vous pouvez aussi l'appeler au QG stratégique.`, { warTool: 'libere' }, ['Opérations de la marine', n]);
  }
  // « La plus respectée » : votre réputation parfaite est retombée sous 100 pendant la tenue, le délai pour y revenir court
  // (règle n° 1 : sinon le compte à rebours repart de zéro).
  const graceLeft = victoryOn(state, 'reputation') ? repGraceLeft(state, company) : null;
  if (graceLeft != null) {
    const day = date(company.repHold.below + VICTORY.repHoldGrace * 24, true);
    add('urgent', '🌟', `Votre réputation est retombée sous 100 : revenez-y d'ici le ${day}, sinon le compte à rebours de « ${VICTORY_INFO.reputation.name} » repart de zéro.`, { panel: 'victory', id: 'reputation', tab: 'course' }, ['Réputation sous 100', `y revenir avant le ${day}`]);
  }
  // « Compagnie légendaire » : cinq records tenus, le compte à rebours court (règle n° 1).
  if (victoryOn(state, 'legend')) for (const o of state.companies) {
    if (o.bankrupt || !o.legendHold) continue;
    const day = date(o.legendHold.since + VICTORY.legendHoldDays * 24, true);
    const left = stuntsLeft(o); // ses exploits à faire (sim/stunts.js) : tant qu'il en reste, pas de date sûre
    if (left && o.id === companyId) add('info', '🏆', `Vous détenez ${VICTORY.legendRecords} records : gardez-les jusqu'au ${day}, et finissez vos exploits (${STUNTS.drawn - left} sur ${STUNTS.drawn}) pour la victoire « Compagnie légendaire ».`, { panel: 'victory', id: 'legend', tab: 'course' }, ['Exploits à faire', `${STUNTS.drawn - left} sur ${STUNTS.drawn}`]);
    else if (left) add('watch', '🏆', `${o.name} détient ${VICTORY.legendRecords} records (exploits : ${STUNTS.drawn - left} sur ${STUNTS.drawn}). S'il garde ses records jusqu'au ${day} et finit ses exploits, la victoire « Compagnie légendaire » est à lui. Pour l'arrêter : lui prendre un record en faisant plus que lui (pas une collection), ou en contester un.`, { panel: 'victory', id: 'legend', tab: 'course' }, [o.name, `exploits : ${STUNTS.drawn - left} sur ${STUNTS.drawn}`]);
    else if (o.id === companyId) add('info', '🏆', `Vous détenez ${VICTORY.legendRecords} records : victoire « Compagnie légendaire » le ${day} si vous les gardez.`, { panel: 'victory', id: 'legend', tab: 'records' }, [`${VICTORY.legendRecords} records`, `victoire le ${day}`]);
    else add('watch', '🏆', `${o.name} détient ${VICTORY.legendRecords} records : victoire « Compagnie légendaire » pour lui le ${day} s'il les garde. Pour l'arrêter : lui prendre un record en faisant plus que lui (pas une collection), ou en contester un.`, { panel: 'victory', id: 'legend', tab: 'records' }, [o.name, `légendaire le ${day}`]);
  }
  // Navires qui attendent vos ordres (un navire sous ordres permanents repart seul, sauf s'il vous appelle).
  const idle = ships.filter(waitsForOrders);
  if (idle.length === 1 && idle[0].orders?.calling) add('info', '📣', `Le ${idle[0].name} vous appelle : ${idle[0].orders.calling}.`, { ship: idle[0].id }, [idle[0].name, 'vous appelle']);
  else if (idle.length) add('info', '⚓', idle.length === 1 ? `Le ${idle[0].name} attend vos ordres.` : `${idle.length} navires attendent vos ordres.`, idle.length === 1 ? { ship: idle[0].id } : { panel: 'fleet' }, [idle.length === 1 ? idle[0].name : `${idle.length} navires`, idle.length === 1 ? 'attend vos ordres' : 'attendent vos ordres']);
  const pay = state.payments.filter((p) => p.company === companyId).length;
  if (pay) add('info', '💰', `${pay} paiement${pay > 1 ? 's' : ''} à encaisser.`, { panel: 'fleet', tab: 'navires' }, [pay > 1 ? `${pay} paiements` : '1 paiement', 'à encaisser']);
  // Spécialités d'équipage à choisir : une seule ligne, tout en bas (rien ne presse).
  const learners = ships.filter((s) => crewPoints(s) > 0);
  if (learners.length) add('info', '🎖', learners.length === 1 ? `L'équipage du ${learners[0].name} peut choisir une spécialité.` : `Spécialité d'équipage à choisir : ${learners.map((s) => s.name).join(', ')}.`,
    { ship: learners[0].id, tab: 'equipage' }, [learners.length === 1 ? learners[0].name : `${learners.length} équipages`, 'spécialité d\'équipage à choisir']);
  return out.sort((a, b) => a.level - b.level);
}

export function alertsPanel(app) {
  const alerts = computeAlerts(app.state, app.ctx, app.ui.activeCompany);
  const body = h('div');
  if (!alerts.length) body.append(h('p.muted', 'Rien à signaler : votre flotte navigue sans souci.'));
  // Une ligne par alerte : icône, qui, quoi (le chiffre clé). La phrase complète au survol.
  // Les dates de l'année en cours perdent leur année (« jusqu'au 9 févr. ») ; toute autre la garde : l'an prochain
  // ôté, « victoire le 24 févr. » se lisait comme cette année.
  const yr = +(date(app.state.t).match(/\d{4}/) || [0])[0];
  const near = (txt) => txt.replace(new RegExp(` ${yr}\\b`, 'g'), '');
  const go = (a) => { if (a.target.ransom != null) openRansom(app, a.target.ransom); else if (a.target.customs != null) openCase(app, a.target.customs); else if (a.target.council) councilDialog(app); else if (a.target.boatShow) boatShowDialog(app); else if (a.target.trident) challengeDialog(app); else if (a.target.tridentCrate) crateDialog(app); else if (a.target.tridentCall) rescueDialog(app); else if (a.target.tridentPrize) tridentEvening(app, { alone: true }); else if (a.target.bid != null) bidDialog(app, a.target.bid); else if (a.target.sale != null) saleDialog(app, a.target.sale); else if (a.target.jettison != null) jettisonDialog(app, a.target.jettison); else if (a.target.bigWatch != null) watchDialog(app, a.target.bigWatch); else if (a.target.bigDump != null) dumpDialog(app, a.target.bigDump); else if (a.target.supplyWatch != null) watchSupplyDialog(app, a.target.supplyWatch); else if (a.target.supplyDump != null) dumpSupplyDialog(app, a.target.supplyDump); else if (a.target.warTool) openTool(app, a.target.warTool); else if (a.target.seized != null) seizedDialog(app, a.target.seized); else if (a.target.vendetta != null) vendettaDialog(app, a.target.vendetta); else if (a.target.partner != null) partnerDialog(app, a.target.partner); else if (a.target.ship != null) { app.open('ship', a.target.ship, a.target.tab ?? null); app.focusShip(a.target.ship); } else app.open(a.target.panel, a.target.id ?? null, a.target.tab ?? null); };
  body.append(h('div.alert-list', alerts.map((a) => h(a.target ? 'button.alert-row' : 'div.alert-row', {
    type: a.target ? 'button' : null, class: `lv${a.level}${app.ui.newAlerts?.has(a.key) ? ' unread' : ''}`, title: a.text, onclick: a.target ? () => go(a) : null,
  }, [
    h('span.ar-icon', a.icon),
    h('span.ar-who', { class: a.target?.ship != null ? 'nm' : '' }, a.short ? a.short[0] : ''),
    h('span.ar-what', a.short ? near(a.short[1]) : a.text),
    h('span.ar-go', a.target ? '→' : ''),
  ]))));
  return { title: 'Alertes', subtitle: alerts.length ? `${alerts.filter((a) => a.level === 0).length} urgente(s) · ${alerts.length} au total` : 'Tout va bien', body };
}
