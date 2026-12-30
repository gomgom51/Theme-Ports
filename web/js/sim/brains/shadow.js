// Joueur expert « La flotte fantôme » : depuis un port de l'ombre, des cargos à transpondeur libre (avant 2030) avec
// cachettes et équipage discret ; des colis pour gagner la confiance des gangs des quatre pays, puis des affaires noires
// dans chacun ; la liste noire franchie exprès ; le prêteur de l'ombre ; la grosse affaire de l'année ; et tirer l'ordre des
// mers vers 10 plus fort que les autres. Jamais la flotte en jeu : une affaire n'est prise que si la douane la trouve
// rarement et que le pire (amende, caution du navire) reste petit devant les actifs.
// Règles : sim/dark.js, sim/shady.js, sim/bigjob.js, sim/order.js (pullOf), sim/victory.js (shadow).
import { PORTS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { assetWorth, shipsOf, creditRoom } from '../core.js';
import { darkPort, darkPorts, boardOf, boardPay, jobFor, acceptDark, jobOdds, darkCapable, kindCapable, grudgeAt, vendettaOf, jobKind, sanctionCapable, darkFine, bailOf } from '../dark.js';
import { MAFIA, DARK_FLAGS, starAt, starIn, familyIn, contactsWhy, startContacts, acceptFavour, declineFavour, hideoutOdds } from '../mafia.js';
import { detectionChance, cargoSteps, cargoCustomsK, firstCatch, seizureFine, acceptOffer, proposeParcel, acceptProposal } from '../shady.js';
import { patrolRisk } from '../patrols.js';
import { acceptBig, bigFits } from '../bigjob.js';
import { setLender } from '../home.js';
import { sealedTransponder } from '../tech.js';
import { fakeQuote } from '../survey.js';
import { tipDark, tipDarkCheck, TIP_DARK } from '../plots.js';
import { pullOf, orderOf } from '../order.js';
import { FAMILY_MOVES, FAMILY_IDS, familyCheck, buyFamily, councilAhead } from '../family.js';
import { VICTORY, shadowFrozen, shadowReady } from '../victory.js';
import { SUPPLY, aiSupply, startSupply, supplyOdds, supplyPay, supplyShut } from '../supplies.js';
import { zoneById } from '../piracy.js';
import { m, D } from './base.js';

// Les limites de risque d'un appétit neutre ; celui du dirigeant les multiplie (base.js, R.odds : Hector ×0,5 … Lucía ×1,5).
const RISK_MAX = 0.25; // chance de fouille au-delà de laquelle on laisse une affaire
const WORST_SHARE = 0.5; // le pire d'une affaire (amende + navire perdu) au plus cette part des actifs
const FINE_CASH = 0.8; // l'amende payable sans la banque : au plus cette part de la trésorerie et du crédit libre
const KEEP_RISK = 0.05; // une affaire de la seule ville ✮4 d'un pays : au plus cette chance de fouille (sinon l'étoile part)
const flagOf = (p) => PORTS[p].flag;
// Les amendes déjà en route : celles des affaires noires et des colis à bord de la flotte, s'ils étaient tous trouvés.
export const finesAtSea = (x) => x.ships.reduce((s, sh) => s + (sh.dark ? darkFine(sh.dark.pay) : 0) + (sh.contraband ? seizureFine(sh.contraband.pay) : 0), 0);
// Une amende de plus n'est prise que si, ajoutée à celles en route, elle tient dans la caisse au-dessus de la sécurité et
// le crédit que le dirigeant s'autorise (base.js room : la part de la ligne gardée libre et la dette au plus R.debt de la
// flotte suivent son appétit), × l'appétit pour le risque (R.odds). Choix du propriétaire, 2026-12-19, « Risk sized to
// cash » : avant, Lucía mettait un colis ou une affaire noire sur chaque navire avec environ 1 M$ en caisse, et finissait
// en faillite trois parties sur huit vers quatre ans (sept saisies dans une partie, cautions impayées). Le crédit compte
// depuis le 2026-12-20 (le propriétaire : « your shadow player, the biggest apetite for risk of the game, does not risk
// working for the mafia ») : sur la caisse seule (0,9 M$ au-dessus de la sécurité en médiane, partie 4 de la v0.056), la
// règle refusait 393 colis sur 474 essayés, et sans colis aucun gang ne passait ✮3 : pas une affaire noire en 52 mois.
const finesFit = (x, fine) => finesAtSea(x) + fine <= (Math.max(0, x.c.cash - x.safety()) + x.room()) * x.R.odds;

export const shadow = {
  id: 'shadow', kind: 'shadow', homes: ['bandar_abbas', 'novorossiysk', 'puerto_la_cruz', 'nampo'],
  avoidEmbargo: () => false,
  finance: true,
  promise: ['honours', 'profit', 'respect'], // ses méfaits comptent dans la promesse « honneurs » (sim/pact.js)
  sabotage: true, // l'écluse du salon naval sabotée : l'ordre des mers recule (base.js sabotage)
  init(x) { x.mem = { lender: false }; },
  denounce: () => false,
  // Les ports noirs dont les gangs nous prennent pour associé (★3 : leurs tableaux s'ouvrent, sim/mafia.js).
  trusted(x) { return darkPorts().filter((p) => starAt(x.c, p) >= MAFIA.board); },
  // Les pays où l'on n'est pas encore « de la famille » (★4), comme la victoire les compte.
  missingCountries(x) { const fam = familyIn(x.c); return DARK_FLAGS.filter((f) => !fam.includes(f)); },
  // Où porter les affaires d'abord : le pays où un coup du QG stratégique a fait tomber une étoile (« Faire tomber un
  // contact » : le compte à rebours attend qu'elle la regagne, sim/victory.js shadowFrozen), sinon les pays qui manquent.
  // Choix du propriétaire 2026-12-23.
  firstCountries(x) {
    const owed = (x.c.contactDebt || []).filter((d) => starIn(x.c, d.flag) < d.back).map((d) => d.flag);
    return owed.length ? owed : this.missingCountries(x);
  },
  // Une affaire trouvée coûte une étoile au gang qui l'a confiée (sim/mafia.js loseStar) : quand ce gang est la seule
  // ville ✮4 de son pays, le pays sort du compte de la victoire et il faut cinq missions pour y revenir. Sans cette
  // prudence, l'expert tenait ses quatre ✮4 quelques jours puis en perdait un pour des années (2026-12-11, v0.037).
  keepsStar(x, from) {
    if (starAt(x.c, from) < 4) return false;
    const f = flagOf(from);
    return darkPorts().filter((p) => flagOf(p) === f && starAt(x.c, p) >= 4).length === 1;
  },
  // Près de la victoire : le compte à rebours de la flotte fantôme tourne (ou attend une étoile à regagner, « Faire tomber
  // un contact », sim/warroom.js) et elle y est en lice. Choix du propriétaire : 2026-12-21 (S1, « kinda obvious »), sur les
  // parties de la v0.058 Lucía gardait les mêmes limites jusqu'au bout, tenait ses quatre ✮4 un ou deux mois par partie et
  // perdait un pays ✮4 trente-sept fois en cinq parties ; puis 2026-12-22 (proposition A retenue : elle ne se cache que
  // pendant son compte à rebours) : la première règle se déclenchait dès ✮4 dans tous les pays sauf un, sans lire l'ordre des mers, que seules ses affaires
  // livrées font descendre (sim/order.js). Sur la v0.061 (graine 2), ses quatre ✮4 tenus dès l'an 5, elle ne prenait plus
  // d'affaire pendant quatre ans, l'ordre des mers remontait de 48 à 97 et une créance la brisait à 9,6 ans ; elle
  // disparaissait dans quatre de ses cinq parties de l'ombre.
  closeToWin(x) { return !!x.st.shadowHold && (shadowReady(x.c) || shadowFrozen(x.c)); },
  // La chance de fouille au-delà de laquelle on laisse une affaire du gang de `from`. Pendant le compte à rebours, aucune
  // affaire dont la prise coûterait un pays ✮4 (seulement là où personne ne fouille), et les autres au plus KEEP_RISK. Avant
  // lui : la seule ville ✮4 d'un pays au plus KEEP_RISK, les autres RISK_MAX (× 1,2 dans un pays qui manque).
  riskCap(x, from) {
    const last = this.keepsStar(x, from);
    if (this.closeToWin(x)) return last ? 0 : KEEP_RISK * x.R.odds;
    return (last ? KEEP_RISK : this.missingCountries(x).includes(flagOf(from)) ? RISK_MAX * 1.2 : RISK_MAX) * x.R.odds;
  },
  // Ce que coûte au pire une affaire noire prise (amende de la moitié de la paie, plus la caution ou le navire, le moindre des
  // deux) et ce qu'on en attend. Refusée si la douane la trouve trop souvent, si l'amende ne se paie pas sans la banque, si
  // les amendes en route la dépassent avec elle (finesFit), ou si le pire pèse trop lourd devant les actifs : la compagnie
  // n'est jamais en jeu sur une seule cargaison.
  // La chance de fouille est celle que l'écran montre et que la douane tire (sim/dark.js jobOdds : la sorte d'affaire, le
  // passager de marque jamais sous 20 %, le port de largage, un tuyau à la douane). Avant le 2026-12-21, le cerveau la
  // comptait sans la sorte d'affaire : un passager de marque lui semblait cinq fois moins risqué qu'il ne l'était.
  darkOk(x, ship, j, pay) {
    const { st, c } = x;
    const p = jobOdds(st, x.ctx, ship, j);
    const value = eco.shipValue(st, ship), fine = darkFine(pay), loss = fine + Math.min(value, Math.max(1e6, value * 0.6));
    const ev = pay * (1 - p) - p * loss;
    const liquid = c.cash + creditRoom(st, c);
    if (p > this.riskCap(x, j.from) || fine > FINE_CASH * liquid || !finesFit(x, fine) || loss > WORST_SHARE * Math.max(5e6, assetWorth(st, x.cid)) || ev <= 0) return null;
    return { p, ev };
  },
  // Ravitailler les pirates (sim/supplies.js), d'un port ✮4, tant que le cap moral est au-dessus de la ligne : un navire discret, et le pire
  // payable comme pour toute affaire noire. { zone, port, plan, p, pay, ev } ou null.
  supplyFor(x, ship) {
    const { st, ctx, c } = x;
    if (orderOf(st) <= VICTORY.shadowOrder || supplyShut(st, c)) return null;
    const a = aiSupply(st, ctx, ship);
    if (!a) return null;
    const p = supplyOdds(st, ship), pay = supplyPay(st, x.cid), fine = darkFine(pay), loss = fine + Math.min(eco.shipValue(st, ship), bailOf(st, ship));
    if (p > SUPPLY.aiRisk * x.R.odds || !finesFit(x, fine) || loss > WORST_SHARE * Math.max(5e6, assetWorth(st, x.cid))) return null;
    return { ...a, p, pay, ev: pay * (1 - p) - p * loss };
  },
  supplyGo(x, ship, a) {
    if (!x.cashFor((a.plan.fuelCost || 0) + (a.plan.fees || 0)) || !startSupply(x.st, x.ctx, ship.id, a.zone.id, a.port).ok) return false;
    x.note(`ravitaille les pirates (${zoneById(a.zone.id).name}) : ${m(a.pay)}, marine ${Math.round(a.p * 100)} %`);
    return true;
  },
  // Un navire capable peut aller embarquer pour les pirates : le port ✮4 le plus proche, quand la livraison du trimestre est possible.
  supplyPort(x, ship) {
    const { st, ctx, c } = x;
    if (orderOf(st) <= VICTORY.shadowOrder || supplyShut(st, c) || !darkCapable(ship) || supplyOdds(st, ship) > SUPPLY.aiRisk * x.R.odds) return null;
    return darkPorts().filter((p) => p !== ship.port && starAt(c, p) >= SUPPLY.star && !vendettaOf(st, c, p) && eco.fitsPort(p, ship))
      .map((p) => ({ p, d: ctx.distanceInfo(ship.port, p)?.nm })).filter((r) => r.d).sort((a, b) => a.d - b.d)[0] || null;
  },
  // Un colis : le risque des escales et des patrouilles, l'amende à sa taille (FINE_SHARE, comme l'écran l'annonce), et les
  // amendes en route (finesFit).
  parcelOk(x, ship, o) {
    const route = x.ctx.route(ship.port, o.to, x.ctx.closedCanals(x.st, ship));
    const pr = patrolRisk({ ...ship, contraband: o }, route, SHIP_TYPES[ship.type].speed);
    const p = 1 - (1 - detectionChance(ship, o.to, x.c, cargoSteps(x.st, ship), cargoCustomsK(x.st))) * (1 - (pr?.caught || 0));
    const light = firstCatch(x.st, x.c) && !x.ships.some((s) => s.id !== ship.id && s.contraband); // une seule prise par an est légère
    const fine = seizureFine(o.pay, light), worth = Math.max(5e6, assetWorth(x.st, x.cid));
    const trust = darkPort(o.from) && starAt(x.c, o.from) < MAFIA.contactsFrom; // il ouvre les contacts (★2)
    if (fine > 0.25 * worth || p * fine > 0.04 * worth || !finesFit(x, fine)) return null;
    return p <= (trust ? 0.3 : 0.18) * x.R.odds && o.pay * (1 - p) - p * fine > 0 ? { p, light } : null;
  },
  shipHook(x, ship) {
    const { st, ctx } = x, here = ship.port, T = SHIP_TYPES[ship.type];
    // 0. Un service trouvé par les contacts : le prêt si la caisse en a quatre fois le montant, la planque avec un navire
    // discret, l'enveloppe toujours (elle voyage avec n'importe quelle cargaison).
    for (const f of [...(x.c.favours || [])].filter((f) => f.shipId === ship.id || f.kind === 'pret')) {
      const yes = f.kind === 'pret' ? x.c.cash >= f.amount * 4 : f.kind === 'planque' ? hideoutOdds(st, ship) < 0.15 : true;
      if (yes && acceptFavour(st, x.cid, f.id).ok) { x.note(`service (${f.kind}) pour ${PORTS[f.port].name}`); if (f.kind === 'planque') return true; }
      else declineFavour(st, x.cid, f.id);
    }
    if (ship.contraband || ship.cargo) return false;
    // 0 bis. L'enveloppe à bord : la porter avant sa date (un chargement vers ce port s'il y en a, sinon à vide) ; en
    // retard, la rapporter au gang qui l'a confiée sous 30 jours, sinon il retire une étoile. L'expert l'oubliait à bord
    // et perdait ainsi des ✮4 (2026-12-11, v0.037).
    const E = ship.envelope;
    if (E) {
      const to = E.back ? E.from : E.to;
      if (to !== here) {
        const job = x.options(ship).find((op) => op.to === to && op.profit > 0);
        if (job && x.take(ship, job)) return true;
        if (x.sail(ship, to, T.speed)) return true;
      }
    }
    // 0 ter. Les pirates d'abord : une livraison pèse cinq affaires noires sur le cap moral (sim/supplies.js).
    const supply = this.supplyFor(x, ship);
    if (supply && this.supplyGo(x, ship, supply)) return true;
    // 1. Une affaire au tableau d'ici, pour ce navire : la prendre si elle passe.
    if (darkPort(here)) {
      const jobs = boardOf(st, x.c, here).filter((j) => j.until > st.t).map((j) => ({ j, q: jobFor(st, ctx, ship, j) })).filter((r) => r.q.ok);
      for (const { j, q } of jobs.sort((a, b) => b.q.pay - a.q.pay)) {
        const ok = this.darkOk(x, ship, j, q.pay);
        if (!ok) continue;
        if (!x.fuelFor(ship, j.to, T.speed)) break;
        if (acceptDark(st, ctx, ship.id, j).ok) {
          x.note(`affaire noire (${jobKind(j).low}) de ${PORTS[here].name} pour ${PORTS[j.to].name} : ${m(q.pay)}, fouille ${Math.round(ok.p * 100)} %`);
          act.depart(st, ctx, ship.id, j.to, T.speed, true);
          return true;
        }
      }
    }
    // 1 bis. Les contacts d'ici (★2 et plus), tant qu'il manque une étoile dans ce pays : ils trouvent un service ou une affaire.
    if (darkPort(here) && this.missingCountries(x).includes(flagOf(here)) && !contactsWhy(st, ship)) {
      const r = x.withRng((rng) => startContacts(st, rng, ship));
      if (r.ok) { x.note(`contacts activés à ${PORTS[here].name} (★${starAt(x.c, here)})`); return true; }
    }
    // 2. Un colis d'ici (port louche) : le prendre et partir avec un chargement vers sa destination, ou à vide.
    if (!sealedTransponder(ship)) {
      const offers = (st.offers || []).filter((o) => o.from === here && o.deadline > st.t).sort((a, b) => b.pay - a.pay);
      for (const o of offers) {
        if (grudgeAt(st, x.c, o.to) || !eco.fitsPort(o.to, ship) || !this.parcelOk(x, ship, o)) continue;
        if (act.planVoyage(st, ctx, ship, o.to, T.speed).error) continue;
        if (!acceptOffer(st, ship.id, o.id).ok) continue;
        x.mem.parcelTo = o.to;
        const job = x.options(ship).find((op) => op.to === o.to && op.profit > -o.pay * 0.5);
        if (job && x.take(ship, job)) return true;
        if (x.sail(ship, o.to, T.speed)) return true;
        return false;
      }
    }
    // 2 bis. La livraison aux pirates est possible : un navire, un seul, va embarquer au port ✮4 le plus proche.
    const gang = this.supplyPort(x, ship), chase = x.mem.supplyGo;
    if (gang && !(chase && chase.until > st.t && chase.ship !== ship.id) && x.sail(ship, gang.p, T.speed)) { x.mem.supplyGo = { ship: ship.id, until: st.t + (gang.d / (24 * T.speed) + 4) * D }; return true; }
    // 3. Une affaire attend à un tableau ailleurs (de préférence dans un pays à gagner d'abord, firstCountries) et elle passerait pour ce
    // navire : y aller à vide, un seul navire par affaire.
    if (darkCapable(ship) || SHIP_TYPES[ship.type].holds.some((h) => h === 'vrac' || h === 'liquide')) {
      const first = this.firstCountries(x), chased = x.mem.chased ??= {};
      for (const [id, v] of Object.entries(chased)) if (v.until < st.t || v.ship === ship.id) delete chased[id];
      let best = null;
      for (const p of this.trusted(x)) {
        if (p === here || grudgeAt(st, x.c, p) || !eco.fitsPort(p, ship)) continue;
        const d = ctx.distanceInfo(here, p)?.nm;
        if (!d) continue;
        const days = d / (24 * T.speed) + 1, eta = st.t + days * D;
        const fits = boardOf(st, x.c, p).filter((j) => j.until > eta && !chased[j.id] && (j.kind === 'sanction' ? sanctionCapable(ship, j.good) : kindCapable(ship, j.kind)));
        // la paie d'une cargaison sous sanctions dépend du navire à quai : ici, seule la chance de fouille compte
        const ok = fits.map((j) => ({ j, r: this.darkOk(x, ship, j, j.kind === 'sanction' ? 0 : boardPay(st, x.c, j)) })).filter((o) => o.r || (o.j.kind === 'sanction' && jobOdds(st, ctx, ship, o.j) <= this.riskCap(x, p)));
        if (!ok.length) continue;
        const w = (first.includes(flagOf(p)) ? 3 : 1) / (d + 1000);
        if (!best || w > best.w) best = { p, w, j: ok[0].j, eta };
      }
      if (best && x.sail(ship, best.p, T.speed)) { chased[best.j.id] = { ship: ship.id, until: best.eta + 2 * D }; return true; }
    }
    return false;
  },
  // Après un contrat signé : la proposition spontanée d'un colis (comme l'écran du joueur), prise si elle passe.
  afterLoad(x, ship, o) {
    if (ship.contraband || o.kind !== 'contract') return;
    const offer = x.withRng((rng) => proposeParcel(x.st, x.ctx, rng, ship, o.to));
    if (offer && this.parcelOk(x, ship, offer)) acceptProposal(x.st, ship.id, offer);
  },
  // Vers un port noir où l'on manque encore de confiance (colis) ou d'affaire : un petit bonus de repositionnement.
  repositionBonus(x, ship, p) {
    if (!darkPort(p) || !darkCapable(ship)) return 0;
    const first = this.firstCountries(x).includes(flagOf(p));
    return starAt(x.c, p) < MAFIA.contactsFrom ? (first ? 4 : 1) : first ? 3 : 1;
  },
  // Visite du chantier : le certificat de complaisance quand on est dans un pays sous embargo (moins cher, un jour).
  survey(x, ship) {
    const q = fakeQuote(x.st, ship);
    return !!q && x.cashFor(q.cost) && act.survey(x.st, ship.id, { fake: true }).ok;
  },
  equipment: (x, sh) => (darkCapable(sh) ? ['cachettes'] : []),
  skills: () => ['contrebande', 'briscard', 'entretien', 'mecanique', 'logistique', 'combat'],
  crewLevel: () => 1,
  bigOffer(x, n) {
    const { st } = x, o = n.offer, ship = st.ships.find((s) => s.id === (n.shipId ?? o.shipId));
    if (!ship) return;
    // La grève payée chez le concurrent le plus proche d'une victoire ; sinon les armes, sinon le brut.
    const t = x.topThreat(0.3);
    const greve = o.jobs.find((j) => j.kind === 'greve')?.targets?.find((g) => t && g.cid === t.c.id);
    const pick = greve ? ['greve', greve.cid] : o.jobs.find((j) => j.kind === 'milice' && j.trip) ? ['milice'] : o.jobs.find((j) => j.kind === 'brut' && j.trip) ? ['brut'] : null;
    if (!pick || !bigFits(ship, pick[0]) || this.keepsStar(x, ship.port)) return; // trouvée, elle coûte une étoile
    if (!finesFit(x, darkFine(o.pay))) return; // trouvée, l'amende d'une affaire noire (dark.js darkCaught)
    const r = acceptBig(st, ship.id, o, pick[0], pick[1] ?? null);
    if (r.ok) { x.note(`GROSSE AFFAIRE « ${pick[0]} » pour ${m(o.pay)}`); act.depart(st, x.ctx, ship.id, r.job.to, SHIP_TYPES[ship.type].speed, true); }
  },
  day(x) {
    const { st, c } = x;
    if (!x.mem.lender) { x.mem.lender = setLender(st, c, true).ok || true; }
    // Une autre compagnie de l'ombre tire plus fort : la dénoncer à la douane (payé par la bourse du plan).
    for (const r of st.companies) {
      if (r.id === x.cid || r.bankrupt || !r.blacklisted || pullOf(st, r.id) < pullOf(st, x.cid) * 0.8) continue;
      const sh = shipsOf(st, r.id).find((s) => s.dark && !tipDarkCheck(st, x.cid, s));
      if (sh && x.spendable() >= TIP_DARK.price && tipDark(st, x.cid, sh.id).ok) { x.spend(TIP_DARK.price, 'dénonciations'); x.note(`dénonce la cargaison noire du ${sh.name} (${r.name})`); }
    }
    // Les coups de la famille (sim/family.js) : dès qu'ils s'ouvrent et que la bourse du plan les paie (« l'ombre ne regarde
    // pas à la dépense », le propriétaire 2026-12-19 : pendant un compte à rebours, toute la trésorerie au-dessus de la
    // sécurité) ; le conseil acheté seulement s'il peut servir dans les six mois.
    for (const id of FAMILY_IDS) {
      const price = FAMILY_MOVES[id].price;
      if (familyCheck(st, c, id) || x.spendable() < price || (id === 'conseil' && !councilAhead(st))) continue;
      if (buyFamily(st, x.cid, id).ok) { x.spend(price, 'famille'); x.note(`coup de la famille : ${FAMILY_MOVES[id].name} pour ${m(price)}`); }
    }
  },
  // Les achats de l'armateur (base.js grow) : à transpondeur libre (avant 2030) ; une fois un tableau de gang ouvert (★3),
  // des navires qui portent les affaires noires (cargos et porte-conteneurs, cachettes) ou les cargaisons sous sanctions
  // (vraquiers, pétroliers), et les cargos et porte-conteneurs valent 1,5 fois leur rendement (les affaires noires paient
  // ce que la fiche du courtier ne montre pas). Avant le 2026-12-19 : la même chose à partir du cinquième navire.
  buyFilter(x, l) {
    if (sealedTransponder({ gen: l.gen || 0 })) return false;
    return !this.trusted(x).length || SHIP_TYPES[l.type].holds.some((h) => ['divers', 'conteneurs', 'vrac', 'liquide'].includes(h));
  },
  yieldK(x, type) { return this.trusted(x).length && this.shipWish(x, type) ? 1.5 : 1; },
  shipWish: (x, type) => SHIP_TYPES[type].holds.some((h) => h === 'divers' || h === 'conteneurs'),
  marks(x) {
    for (const f of familyIn(x.c)) x.mark(`star4_${f}`);
    for (const p of darkPorts()) { const n = starAt(x.c, p); if (n >= 2) x.mark(`star${n}_${flagOf(p)}`); }
    if (orderOf(x.st) <= 25) x.mark('order25');
    if (orderOf(x.st) <= 10) x.mark('order10');
  },
};
