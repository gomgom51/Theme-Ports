// Une petite vérification par bug trouvé par l'équipe QA (docs/testing/qa.md) et corrigé dans les règles du jeu : ce que le
// joueur voyait, rejoué en quelques jours de jeu. Un bug corrigé en laisse une ici ; ceux de l'écran sont dans
// tools/qa/saboteur.mjs. Usage : node tests/qa-bugs.test.mjs [mot du nom] ; QA_WEB=chemin/vers/web vérifie une autre version.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WEB = process.env.QA_WEB ? resolve(process.env.QA_WEB) : fileURLToPath(new URL('../web', import.meta.url));
const js = (p) => import(pathToFileURL(`${WEB}/js/${p}`).href);
const [{ makeContext }, { tick }, { migrate }, util, core, victory, honours, warroom, stunts, advisors, actions, eco, home, { TRIDENT_HOSTS }, { PORT_IDS }] = await Promise.all([
  'sim/context.js', 'sim/game.js', 'sim/migrations.js', 'sim/util.js', 'sim/core.js', 'sim/victory.js', 'sim/honours.js', 'sim/warroom.js', 'sim/stunts.js', 'sim/advisors.js', 'sim/actions.js', 'sim/economy.js', 'sim/home.js', 'data/trident.js', 'data/ports.js'].map(js));
const D = 24, ctx = makeContext();
const SAVE = gunzipSync(readFileSync(new URL('./saves/v12-bundle70.json.gz', import.meta.url))).toString('utf8'); // 31 décembre 2029, cinq compagnies
const load = () => migrate(JSON.parse(SAVE));
// Jour par jour jusqu'à l'heure 0 du jour (mois 1 à 12, jour).
function until(st, c, month, day, onDay) {
  for (let i = 0; i < 800; i++) {
    const x = util.dateOf(st.t);
    if (i && x.getUTCMonth() + 1 === month && x.getUTCDate() === day) return;
    tick(st, c, D); onDay?.();
  }
  throw new Error('ce jour ne vient jamais');
}
// Le jeu de l'été, choisi.
function summer(st, game) {
  const host = Object.keys(TRIDENT_HOSTS).find((h) => TRIDENT_HOSTS[h].games.includes(game));
  st.trident.next = { host, ship: null }; st.trident.done = TRIDENT_HOSTS[host].games.filter((x) => x !== game);
}
let kept = null; // la partie en mai, partagée : chaque vérification en reçoit une copie
const inMay = () => { if (!kept) { const st = load(); until(st, ctx, 5, 31); kept = JSON.stringify(st); } return migrate(JSON.parse(kept)); };
const war = (target, move, more = {}) => ({ target, move, route: 'official', kinds: ['argent'], picks: {}, partner: null, record: null, ...more });
const same = (a, b, what) => { if (a !== b) throw new Error(`${what} : ${a} au lieu de ${b}`); };

const CHECKS = {
  // Le journaliste de la v0.115 : « Golden Sabre Holding joue … contre vous. Il perd ≈ 2,24 M$ sur ses navires » (et la date en double).
  'un coup du QG joué contre vous dit ce que vous perdez'() {
    const st = load(), me = st.companies.find((c) => c.human), by = st.companies.find((c) => !c.human && !c.bankrupt);
    by.cash = 1e9; by.warT = {}; me.defences = {}; st.war = []; st.queuedNotes = [];
    const r = warroom.launchWar(st, new util.Rng(1), by.id, war(me.id, 'frapper', { route: 'under' }));
    if (!r.ok) throw new Error(r.msg);
    const text = st.queuedNotes.find((n) => n.kind === 'threat')?.text || '';
    if (!text.includes('Vous perdez') || text.includes('Il perd')) throw new Error(text);
    same(text.split('deux coups').length + text.split('Deux coups').length - 2, 1, 'fois où la date des deux coups est dite');
  },
  // Le même jour de jeu : « Kijani Shipping livrera … à Karachi » les 2 et 3 juillet, au chargement puis au départ.
  async 'un navire engagé pour une ville n\'est annoncé qu\'une fois'() {
    const { commitOnDeparture } = await js('sim/trade.js'), st = load(), ship = st.ships.find((s) => s.status === 'port');
    st.tenders = [{ id: 1, port: 'karachi', good: 'cereales', qty: 9e4, left: 9e4, unit: 300, t0: st.t - D, until: st.t + 60 * D, commits: [], served: {}, by: {} }];
    ship.cargo = { good: 'cereales', qty: 5000, cost: 1, damage: 0 }; st.queuedNotes = [];
    const said = () => st.queuedNotes.filter((n) => n.kind === 'tenderCommit').length;
    commitOnDeparture(st, ship, 'karachi', st.t + 10 * D); commitOnDeparture(st, ship, 'karachi', st.t + 11 * D);
    same(said(), 1, 'annonces');
    ship.cargo.qty = 4000; commitOnDeparture(st, ship, 'karachi', st.t + 11 * D);
    same(said(), 2, 'annonces, la quantité changée');
  },
  // Même partie : « Retard de 0 jour : pénalité de 0 % », et 4 517 $ retirés.
  async 'quelques heures de retard ne se disent pas « 0 jour »'() {
    const { resolution } = await js('sim/payments.js'), st = load();
    const p = { company: 0, client: null, pay: 3e6, penalty: 0.0015, deadline: st.t - 1, deliveredT: st.t, damage: 0, good: 'brut' };
    same(resolution(st, new util.Rng(1), p).lines[1].label, 'Quelques heures de retard', 'ligne du reçu');
  },
  // « Contester un record » suspend le compte à rebours de la Légende ; elle gagnait quand même au dernier exploit.
  'une légende contestée attend sa preuve'() {
    const st = inMay(), L = st.companies[3], ids = ['ponctuel', 'glace', 'villes', 'produits', 'ports'];
    L.blacklisted = false; L.defences = {}; L.contests = {};
    for (const id of Object.keys(st.records)) if (st.records[id]?.holder === L.id) st.records[id] = { ...st.records[id], holder: 1 };
    for (const id of ids) st.records[id] = { ...(st.records[id] || {}), holder: L.id, value: 1e6, t: st.t };
    if (honours.legendCount(st, L) > 5) st.records.produits.holder = 1; // cinq places tout juste : celle qu'on conteste manque
    stunts.drawStunts(st, L);
    L.legendHold = { since: st.t - 200 * D, told: true };
    L.stunts.list.forEach((id, i) => { if (i < 2) L.stunts.done[id] = st.t - 20 * D; });
    Object.assign(st.companies[0], { human: true, cash: 5e8, blacklisted: false });
    const r = warroom.launchWar(st, new util.Rng(3), 0, war(L.id, 'contester', { record: 'glace' }));
    if (!r.ok) throw new Error(`coup refusé : ${r.msg}`);
    L.stunts.done[L.stunts.list[2]] = st.t; st.t += D;
    same(victory.victoryProgress(st, L, 'legend').won, false, 'gagnée pendant l\'enquête');
    L.contests = {};
    same(victory.victoryProgress(st, L, 'legend').won, true, 'gagnée, la preuve faite');
  },
  // « Semer le doute » suspend celui de la plus respectée ; même faute.
  'une réputation mise en doute attend'() {
    const st = inMay(), R = st.companies[1], h = honours.hon(R);
    Object.assign(R, { blacklisted: false, infamy: 0, cash: 9e8, confidence: 100, virtue: 100, reputation: 100, level: 2, defences: {}, repHold: { since: st.t - 200 * D, below: null }, repNavy: victory.VICTORY.repNavy });
    h.deeds = Object.fromEntries(honours.DEED_IDS.slice(0, victory.VICTORY.repDeeds).map((id) => [id, st.t]));
    same(victory.victoryProgress(st, R, 'reputation').won, true, 'gagnée sans doute');
    st.companies[0].cash = 5e8;
    const r = warroom.launchWar(st, new util.Rng(3), 0, war(1, 'doute'));
    if (!r.ok) throw new Error(`coup refusé : ${r.msg}`);
    st.t += D;
    same(victory.victoryProgress(st, R, 'reputation').won, false, 'gagnée pendant le doute');
  },
  // « Qui a le tableau ? » : personne ne trouve le navire et sa compagnie fait faillite ; le jeu s'arrêtait le 31 août.
  'le tableau d\'une compagnie en faillite'() {
    const st = inMay(), errors = [], c = makeContext();
    c.onError = (e) => errors.push(e.message);
    summer(st, 'paint'); until(st, c, 6, 2);
    const X = st.trident.now.data, aim = X.list.find((x) => x.cid === 1);
    X.target = aim.id; st.companies[1].cash = -5e8;
    until(st, c, 9, 2, () => { for (const [k, g] of Object.entries(X.sealed)) if (g.ship === X.target) delete X.sealed[k]; });
    same(st.companies[1].bankrupt, true, 'faillite');
    same(errors.length, 0, `erreurs (${errors[0]})`);
  },
  // Le navire prêté pour l'été payait un coup du QG stratégique ; il restait sur la carte après la faillite de sa compagnie.
  'le navire prêté ne se dépense pas et part avec la faillite'() {
    const st = inMay(), me = st.companies.find((x) => x.human) || st.companies[0], other = st.companies.find((x) => x.id !== me.id && !x.bankrupt);
    summer(st, 'bottle'); until(st, ctx, 6, 3);
    const lent = st.ships.find((s) => s.owner === me.id && s.lent);
    if (!lent) throw new Error('aucun navire prêté');
    same(warroom.resChoices(st, me, 'navire').some((x) => x.v === lent.id), false, 'proposé en paiement');
    const c = st.ships.find((s) => s.lent && s.owner === other.id) ? other : st.companies.find((x) => x.id !== me.id && st.ships.some((s) => s.lent && s.owner === x.id));
    c.cash = -5e8;
    for (let i = 0; i < 80 && !c.bankrupt; i++) tick(st, ctx, D);
    same(c.bankrupt, true, 'faillite');
    same(st.ships.filter((s) => s.owner === c.id && !s.dark).length, 0, 'navires restés');
  },
  // QG stratégique, « Faire tomber un contact » : « une étoile de moins chez undefined ».
  'aucun texte troué au QG stratégique'() {
    const st = inMay(), me = st.companies[0]; me.cash = 5e7;
    for (const t of st.companies) for (const move of Object.keys(warroom.WAR.moves || { contact: 1, contester: 1, doute: 1, frapper: 1 })) {
      if (t.id === me.id || t.bankrupt) continue;
      const plan = war(t.id, move), text = warroom.effectText(st, warroom.warForecast(st, me.id, plan), move, t);
      if (/undefined|NaN|\[object/.test(text)) throw new Error(`${move} contre ${t.name} : ${text}`);
    }
  },
  // Un appel d'offres entendu en secret (« L'oreille des villes ») perdait son annonce publique au rechargement.
  'un appel d\'offres secret reste à annoncer après un rechargement'() {
    const st = load(); st.companies[0].homePort = PORT_IDS.find((p) => home.portKind(p) === 'oreille');
    let t = null;
    for (let i = 0; i < 200 && !t; i++) { tick(st, ctx, D); t = (st.tenders || []).find((x) => x.pub > st.t && !x.relief); }
    if (!t) throw new Error('aucun appel d\'offres secret en 200 jours');
    const again = migrate(JSON.parse(JSON.stringify(st))).tenders.find((x) => x.id === t.id);
    same(again.announced, false, 'annoncé');
    const old = JSON.parse(JSON.stringify(st)); delete old.tenders.find((x) => x.id === t.id).announced; // une sauvegarde d'avant
    same(migrate(old).tenders.find((x) => x.id === t.id).announced, false, 'annoncé (ancienne sauvegarde)');
  },
  // Contrat livré à l'heure mais avarié : la fenêtre disait « la confiance monte » pendant qu'elle baissait.
  'une livraison avariée dit la vraie variation de confiance'() {
    const st = load(), me = st.companies[0];
    honours.hon(me).deeds = {}; // ni crédit moral, qui pardonne une avarie par an
    me.human = true; me.confidence = 70; if (me.trustQ) me.trustQ.start = 70;
    const s = core.shipsOf(st, 0)[0], k = st.contracts.find((x) => x.takenBy == null && !x.charity && !x.special && !x.embargo && eco.holdFor(s.type, x.good));
    Object.assign(k, { takenBy: s.id, deadline: st.t + 90 * D });
    Object.assign(s, { status: 'port', port: k.to, voyage: null, busyWhat: 'déchargement', busyUntil: st.t + 1, pendingDelivery: k.id, plan: null });
    s.cargo = { good: k.good, qty: k.qty, hold: eco.holdFor(s.type, k.good), contractId: k.id, damage: 0.37, boughtAt: k.from, cost: 0, passed: [] };
    const was = me.confidence; let pay = null;
    for (let h = 0; h < 48 && !pay; h++) { tick(st, ctx, 1); pay = st.payments.find((p) => p.company === 0 && p.damage > 0.3) || null; }
    if (!pay) throw new Error('aucun paiement');
    if (!(me.confidence < was)) throw new Error('la confiance n\'a pas baissé : vérification à revoir');
    if (!(pay.trust < 0)) throw new Error(`la fenêtre annonce ${pay.trust}, la confiance passe de ${was} à ${me.confidence}`);
  },
  // Une cargaison avariée redevenait intacte dès qu'on la complétait dans un port.
  'compléter une cargaison avariée ne la répare pas'() {
    const st = load(); st.companies[0].cash = 1e9;
    for (const s of core.shipsOf(st, 0)) {
      Object.assign(s, { status: 'port', voyage: null, busyWhat: null, busyUntil: 0, plan: null, cargo: null, dark: null, contraband: null });
      for (const from of PORT_IDS) for (const good of Object.keys(st.ports[from])) {
        if (!eco.exportsGood(from, good) || !eco.holdFor(s.type, good)) continue;
        s.port = from; s.cargo = null; s.busyWhat = null; s.busyUntil = 0;
        if (!actions.buyCargo(st, ctx, s.id, good, 2000).ok) continue;
        s.busyWhat = null; s.busyUntil = 0; s.cargo.damage = 0.4;
        const lost = s.cargo.qty * 0.4;
        if (!actions.buyCargo(st, ctx, s.id, good, 500).ok) continue;
        same(Math.round((s.cargo.damage || 0) * s.cargo.qty), Math.round(lost), 'tonnes perdues');
        return;
      }
    }
    throw new Error('aucun achat possible');
  },
  // L'été des appels au secours écrivait « true » au journal : la page ne s'ouvrait plus, et le jeu s'arrêtait avec elle.
  'chaque nouvelle de l\'été des appels est une phrase'() {
    const st = inMay(), odd = (s) => s.news.filter((n) => typeof n.text !== 'string').length;
    summer(st, 'call'); until(st, ctx, 8, 1);
    if (!st.trident.now.data.calls.length) throw new Error('aucun appel en deux mois : vérification à revoir');
    same(st.news.some((n) => /^Un appel au secours/.test(n.text)), true, 'appel au journal');
    same(odd(st), 0, 'nouvelles sans phrase');
    st.news.unshift({ t: st.t, text: true, company: null, kind: 'event' }); // une partie sauvée cet été-là
    same(odd(migrate(JSON.parse(JSON.stringify(st)))), 0, 'nouvelles sans phrase après chargement');
  },
  // Le grenier vide : du grain acheté puis vendu dans l'un des trois ports ne comptait pas, et le joueur qui en apportait le plus perdait.
  // Chaque tonne achetée puis vendue là compte ; celle d'un contrat est au client. Le plus de tonnes l'emporte.
  async 'le grain acheté et vendu dans un port du grenier compte, pas celui d\'un client'() {
    const st = inMay(); summer(st, 'granary'); until(st, ctx, 6, 3);
    const { GRANARY } = await js('sim/trident/granary.js'), now = st.trident.now, [port] = now.data.ports, seller = st.companies[0], other = st.companies[1];
    now.data = { ...now.data, goal: 1e9, got: 0, by: {} };
    const s = st.ships.find((x) => x.owner === 0 && eco.holdFor(x.type, 'cereales')) || Object.assign(st.ships.find((x) => eco.holdFor(x.type, 'cereales')), { owner: 0 });
    const sell = (good) => { Object.assign(s, { status: 'port', port, voyage: null, plan: null, busyWhat: null, busyUntil: 0, dark: null, cargo: { good, qty: 9000, hold: 'vrac', cost: 1e6, contractId: null, boughtAt: null } }); const r = actions.sellCargo(st, ctx, s.id); if (!r.ok) throw new Error(r.msg); };
    const brings = (contract) => GRANARY.unload(st, now, { company: other, ship: { id: -1, owner: other.id }, port, qty: 4000, good: 'cereales', contract });
    same(brings({ good: 'cereales' }), null, 'grain d\'un client');
    brings({ good: 'cereales', charity: { granary: now.year } }); // confié par Grace avant la v0.115, encore en route dans une partie sauvée
    sell('cereales');
    same(now.data.by[seller.id]?.qty, 9000, 'tonnes du grain vendu');
    same(GRANARY.rows(st, now).map((r) => `${r.cid}:${r.qty}`).join(' '), `${seller.id}:9000 ${other.id}:4000`, 'classement');
    sell('engrais');
    same(now.data.got, 13000, 'grenier après une cargaison d\'engrais');
  },
  // Dans ces trois ports, un prix fixe qui couvre l'achat et le voyage : ni gain ni perte, et le prix montré avant d'acheter est celui de la vente.
  async 'le grain du grenier se vend au prix convenu, sans gain ni perte'() {
    const st = inMay(); summer(st, 'granary'); until(st, ctx, 6, 3);
    const [to] = st.trident.now.data.ports, from = PORT_IDS.find((p) => eco.exportsGood(p, 'cereales'));
    const s = Object.assign(st.ships.find((x) => eco.holdFor(x.type, 'cereales')), { owner: 0, status: 'port', port: from, voyage: null, plan: null, busyWhat: null, busyUntil: 0, dark: null, cargo: null, contracts: [], damage: 0, condition: 100 });
    st.companies[0].cash = 1e9;
    const load = { good: 'cereales', qty: 4000, hold: 'vrac', cost: 1e6 }, unit = actions.grainDeal(st, ctx, s, to, load);
    s.cargo = { ...load, contractId: null, boughtAt: from };
    const p = actions.planVoyage(st, ctx, s, to), m = actions.moveCost(st, s, p), sea = m.fuel + m.canals + m.port + m.fixed;
    const r = actions.depart(st, ctx, s.id, to, p.speed); if (!r.ok) throw new Error(r.msg);
    same(s.cargo.fixed?.port === to && Math.abs(s.cargo.fixed.unit - unit) < 0.01, true, 'prix convenu au départ');
    Object.assign(s, { status: 'port', port: to, voyage: null, busyWhat: null, busyUntil: 0 });
    const q = actions.quoteSale(st, s), left = q.profit - sea, days = m.fixed / p.seaDays;
    same(q.fixed && Math.abs(q.avg - unit) < 0.01, true, 'vendu au prix convenu');
    if (left < 0 || left > days * 30) throw new Error(`le voyage coûte ${Math.round(sea)}, la vente rend ${Math.round(q.profit)}`); // l'écart : les jours à quai
  },
  // Dix drapeaux ; Deux villes, un port : une livraison dont on avait oublié de cocher la case ne plantait rien, ne votait pas. Elle compte
  // d'elle-même ; la case décochée garde le drapeau, moins d'un quart de cale ne compte pas.
  async 'livrer plante un drapeau ou donne une voix, sans rien cocher'() {
    const { TEN } = await js('sim/trident/ten.js'), { CITIES } = await js('sim/trident/cities.js'), { setErrand } = await js('sim/trident/acts.js');
    const st = inMay(); summer(st, 'ten'); until(st, ctx, 6, 3);
    const now = st.trident.now, company = st.companies[0], ship = Object.assign(st.ships[0], { owner: 0, errand: null }), [a, b, c] = PORT_IDS;
    now.data = TEN.open();
    const brings = (game, port, share = 1) => game.unload(st, st.trident.now, { company, ship, port, share })?.k ?? null;
    same(brings(TEN, a), 'flag', 'livraison sans rien toucher');
    setErrand(st, ship.id, b, false);
    same(brings(TEN, b), null, 'case décochée');
    same(brings(TEN, b), 'flag', 'livraison suivante au même port');
    same(brings(TEN, c, 0.2), 'flagLight', 'cargaison trop petite');
    same(now.data.used[0], 2, 'drapeaux sortis');
    const st2 = inMay(); summer(st2, 'cities'); until(st2, ctx, 6, 3);
    const X = st2.trident.now, [town] = X.data.ports; X.data.votes[town] = {};
    same(CITIES.unload(st2, X, { company: st2.companies[0], ship: st2.ships[0], port: town, share: 1 })?.k, 'vote', 'livraison dans une des deux villes');
    same(X.data.votes[town][0].n, 1, 'voix');
  },
  // En anglais, « Avantage : Contrats : +3 % » restait en français (pris pour un nom propre), comme le nom d'un gang.
  async 'un record et un contact perdu s\'annoncent en anglais'() {
    Object.defineProperty(globalThis, 'navigator', { value: { language: 'en' }, configurable: true });
    const { setLang, tr, frenchWords } = await js('i18n.js'); setLang('en');
    const says = Object.values(honours.RECORDS).flatMap((R) => { let f; try { f = R.fmt(320); } catch { return []; } return [`Record « ${R.name} » : ${f}. Avantage : ${R.perk}.`]; });
    for (const flag of ['IR', 'RU']) says.push(warroom.effectText({}, { n: 1, level: 1, order: 4, flags: [flag] }, 'contact'));
    for (const t of says) same(frenchWords(tr(t)).join(', '), '', `reste en français dans « ${tr(t)} »`);
  },
  // Un joueur loin derrière avec Max, Grace ou Leo : le jeu s'arrêtait le 1er d'un trimestre, dès le 18e mois (v0.104 à v0.110).
  'chaque conseiller parle à un joueur loin derrière'() {
    for (const id of Object.keys(advisors.ADVISOR_PATH)) {
      const st = load(), me = st.companies[0], top = st.companies[1]; // le 31 décembre : le conseiller juge le cap le 1er (sim/course.js courseDue)
      Object.assign(me, { human: true, cash: 2e5, debt: 0, level: 0, confidence: 20, virtue: 20, reputation: 20, history: [], repHold: null, legendHold: null });
      Object.assign(top, { blacklisted: false, infamy: 0, cash: 9e9, confidence: 100, virtue: 100, reputation: 100, level: 3 });
      honours.hon(me).deeds = {}; honours.hon(top).deeds = Object.fromEntries(honours.DEED_IDS.slice(0, 6).map((k) => [k, st.t]));
      for (const r of Object.values(st.records)) if (r?.holder === 0) r.holder = 1;
      for (const k of Object.keys(honours.RECORDS).slice(0, 6)) st.records[k] = { ...(st.records[k] || {}), holder: 1, value: 1e6, t: st.t };
      st.ships = st.ships.filter((s) => s.owner !== 0 || s === core.shipsOf(st, 0)[0]);
      advisors.chooseAdvisor(st, 0, id);
      tick(st, ctx, 2 * D);
      if (id !== 'viktor') same(me.advisor.tip?.key, 'far', `parole de ${id}`); // sur le chemin de l'ombre, personne ne devance assez dans cette sauvegarde
    }
  },
  // Le cri de Luffy au baptême : ses deux prises de langue cherchées, son fichier unique jamais trouvé, le silence (v0.044 à
  // v0.113). Chaque son demandé par un nom reconnu (baptême, couple, départ, arrivée…) doit trouver son
  // fichier, sauf s'il a un son synthétisé de secours (`synth`).
  async 'chaque nom reconnu trouve ses sons'() {
    const [{ EASTER_EGGS, comboFor }, eggs, { AudioManager }] = await Promise.all(['data/eggs.js', 'ui/eggs.js', 'ui/audio.js'].map(js));
    const st = load(), ship = core.shipsOf(st, 0)[0], asked = [], real = globalThis.fetch;
    st.companies[0].human = true;
    const audio = Object.assign(Object.create(AudioManager.prototype), {
      ctx: { state: 'running', currentTime: 0, decodeAudioData: async () => ({ duration: 1 }) }, settings: { sfx: true }, play() {}, playSong() {}, playSample() {},
      playEgg(egg, delay, other) { if (!egg.synth) asked.push([`${egg.id} (${other?.file || egg.file})`, AudioManager.prototype.playEgg.call(audio, egg, delay, other)]); },
    });
    const app = { state: st, ctx, audio, toast() {}, sailTo() {} };
    const name = (s, c) => { Object.assign(ship, { name: s || 'Essai', captainName: c || null }); if (s) eggs.shipNamed(app, ship); if (c) eggs.captainNamed(app, ship); };
    globalThis.fetch = async (url) => ({ ok: existsSync(`${WEB}/${url}`), arrayBuffer: async () => null });
    try {
      const of = (kind) => EASTER_EGGS.filter((e) => e.kind === kind && !e.song), ships = of('ship'), captains = of('captain'); // une chanson passe par le juke-box
      for (const e of ships) name(e.names[0]);
      for (const e of captains) { name(null, e.names[0]); name(e.names[0]); } // un nom de capitaine donne aussi sa voix à un navire
      for (const s of ships) for (const c of captains) if (comboFor(s, c)?.file) name(s.names[0], c.names[0]);
      for (const e of EASTER_EGGS) {
        if (e.file) audio.playEgg(e, 0);
        for (const f of ['home', 'arrive', 'repel', 'fight', 'lose', 'breath']) if (e[`${f}File`]) audio.playEgg(e, 0, { file: e[`${f}File`], voice: e[`${f}Voice`] });
      }
      const silent = [];
      for (const [what, len] of asked) if (!(await len)) silent.push(what);
      same([...new Set(silent)].join(', '), '', 'sons introuvables');
      if (!asked.some(([what]) => what === 'luffy (luffy)')) throw new Error('le cri de Luffy n\'est plus demandé');
    } finally { globalThis.fetch = real; }
  },
  // Une rançon laissée sans réponse : au bout d'un an le navire repartait, arrivait, et restait « détourné » ; payer prenait l'argent pour rien (jusqu'à la v0.115).
  async 'un navire détourné reste retenu tant que la rançon n\'est pas payée'() {
    const { resolveHijack } = await js('sim/piracy.js'), st = load(), ship = st.ships.find((s) => s.status === 'sea' && !s.dark), v = ship.voyage;
    st.companies[ship.owner].human = true; v.stalledUntil = st.t - 1; ship.hijacked = { ransom: 5e5, t: st.t - 366 * D, zone: 'essai', by: null };
    const before = v.progress;
    tick(st, ctx, 5 * D);
    same(ship.status === 'sea' && ship.voyage.progress, before, 'milles faits pendant la prise');
    same(resolveHijack(st, new util.Rng(1), ship.id, 'payer').ok, true, 'rançon payée');
    tick(st, ctx, 20 * D);
    if (ship.status === 'sea' && ship.voyage?.progress === before) throw new Error('payé, il ne repart pas');
  },
  // En faillite, on peut continuer à regarder la partie : la page « Maître des mers » affichait « Votre taille : ×NaN la sienne » (jusqu'à la v0.115).
  async 'après une faillite, la taille face à un concurrent reste un nombre'() {
    const { canTakeover } = await js('sim/takeover.js'), st = load(), me = st.companies.find((c) => c.human), r = st.companies.find((c) => !c.human && !c.bankrupt);
    me.bankrupt = true;
    same(canTakeover(st, me.id, r.id).ratio, 0, 'taille d\'une compagnie en faillite');
  },
  // « i dont hear the signature sound when i sign » (Clement, v0.116) : le son était dans SAMPLES, rien dans play() ne le jouait (v0.114 à v0.116).
  'chaque son enregistré a son fichier, et quelque chose le joue'() {
    const code = readFileSync(`${WEB}/js/ui/audio.js`, 'utf8'), at = code.indexOf('const SAMPLES = {'), end = code.indexOf('\n};', at), rest = code.slice(end);
    const list = [...code.slice(at, end).replace(/\/\/.*/g, '').matchAll(/'?([\w-]+)'?: '(sons\/[^']+)'/g)];
    if (list.length < 30) throw new Error(`liste des sons mal lue (${list.length})`);
    const made = [...rest.matchAll(/playSample\(`([\w-]+)\$\{/g)].map((m) => m[1]); // « skill-… », « flap… » : le nom se compose
    const mute = list.filter(([, name]) => !rest.includes(`playSample('${name}'`) && !made.some((p) => name.startsWith(p)) && !new RegExp(`(SEQ_ORDER = .*|SHUFFLE_END = .*|=== )'?${name}\\b`).test(rest)).map(([, name]) => name);
    if (mute.length) throw new Error(`jamais joué : ${mute.join(', ')}`);
    const lost = list.filter(([, , src]) => !existsSync(`${WEB}/${src}`)).map(([, , src]) => src);
    if (lost.length) throw new Error(`fichier absent : ${lost.join(', ')}`);
  },
  // La vertu de l'allure économique ne lisait que la vitesse à l'arrivée : à fond puis 6 nœuds pour finir la payait entière, et lent puis
  // à fond pour finir n'en donnait aucune (jusqu'à la v0.116).
  async 'la vertu d\'un voyage lent compte chaque mille, pas la vitesse à l\'arrivée'() {
    const { SHIP_TYPES } = await js('data/ships.js');
    const sail = (first, last) => {
      const st = load(), ship = st.ships.find((s) => s.status === 'port' && !s.cargo && !s.dark), T = SHIP_TYPES[ship.type], c = st.companies[ship.owner], left = () => ctx.shipRoute(ship).nm - ship.voyage.progress;
      Object.assign(c, { human: true, ai: null, virtue: 50, cash: 1e9 }); Object.assign(ship, { condition: 100, defects: [] });
      st.ships = st.ships.filter((s) => s.owner !== c.id || s === ship); // lui seul : la vertu notée est la sienne
      const to = PORT_IDS.find((p) => { const nm = p !== ship.port && actions.planVoyage(st, ctx, ship, p, T.speed * first).nm; return nm > 2000 && nm < 4000 && actions.depart(st, ctx, ship.id, p, T.speed * first, true).ok; });
      if (!to) throw new Error('aucun port à bonne distance');
      const won = () => (c.standingMonth?.virtue?.['allure économique'] || 0) + (c.standingLast?.virtue?.['allure économique'] || 0), had = won();
      for (let i = 0; i < 90 * D && ship.status === 'sea'; i++) { if (left() < 12 * T.speed * last) actions.setSpeed(st, ship.id, T.speed * last); st.storms = []; ship.fuel = Math.max(ship.fuel, 50); tick(st, ctx, 1); }
      if (ship.status === 'sea') throw new Error('jamais arrivé');
      return won() - had;
    };
    const slow = sail(0.7, 0.7), late = sail(1, 0.7), hurried = sail(0.7, 1);
    if (!(slow > 0.2)) throw new Error(`lent tout du long : +${slow}`);
    if (late > slow * 0.15) throw new Error(`lent à la fin seulement : +${late} contre +${slow}`);
    if (hurried < slow * 0.7) throw new Error(`lent, puis pressé à la fin : +${hurried} contre +${slow}`);
  },
  // Essai des paroles sur la v0.116 : « Ce navire rentre à vide, et c'est déjà payé ! Son contrat couvrait le retour ! », d'un pétrolier acheté la veille.
  async '« son contrat a payé le retour » ne se dit qu\'après un contrat livré'() {
    const said = (trips) => {
      const st = load(), me = st.companies.find((c) => c.human), ship = st.ships.find((s) => s.status === 'sea' && !s.cargo && !s.dark) || st.ships.find((s) => s.status === 'sea' && !s.dark);
      Object.assign(me, { bankrupt: false, cash: 1e8 }); Object.assign(me.advisor, { id: 'max', picked: true });
      Object.assign(ship, { owner: me.id, type: 'petrolier_vlcc', cargo: null, hijacked: null, seized: null }); ship.st = { ...ship.st, trips };
      st.ships = st.ships.filter((s) => s.owner !== me.id || s === ship);
      const notes = []; advisors.advisorsDaily(st, notes);
      return [...notes, ...(st.queuedNotes || [])].some((n) => /contrat couvrait le retour/.test(n.text || ''));
    };
    const empty = { kind: 'lest', d0: 1, rev: null };
    same(said([empty]), false, 'dit d\'un navire sans contrat');
    same(said([{ kind: 'negoce', d0: 0, rev: 1e6 }, empty]), false, 'dit après du négoce');
    same(said([{ kind: 'contrat', d0: 0, rev: 1e6 }, empty]), true, 'dit après un contrat livré');
  },
  // Même essai : « les magasins se préparent pour les fêtes », un 9 janvier.
  async 'les fêtes et l\'hiver d\'un appel d\'offres ne se disent qu\'en leur saison'() {
    const { tenderWhys } = await js('sim/trade.js'), at = (m, d, y = 2027) => (Date.UTC(y, m - 1, d) - util.dateOf(0)) / 3600e3;
    const says = (port, good, from, until) => tenderWhys(port, good, from, until).map((r) => r.why).join(' / ');
    for (let m = 1; m <= 12; m++) for (const [port, good] of [['rotterdam', 'manufactures'], ['santos', 'charbon'], ['singapour', 'gnl']]) if (!says(port, good, at(m, 9), at(m, 9) + 60 * D)) throw new Error(`aucune raison : ${port}, ${good}, mois ${m}`);
    same(/fêtes/.test(says('rotterdam', 'manufactures', at(1, 9), at(3, 12))), false, 'les fêtes en janvier');
    same(/fêtes/.test(says('rotterdam', 'manufactures', at(10, 9), at(12, 12))), true, 'les fêtes en octobre');
    same(/fêtes/.test(says('rotterdam', 'manufactures', at(12, 9), at(2, 12, 2028))), false, 'les fêtes jusqu\'en février');
    same(/hiver/.test(says('rotterdam', 'charbon', at(3, 9), at(5, 12))), false, 'l\'hiver du Nord en mars');
    same(/hiver/.test(says('singapour', 'gnl', at(10, 9), at(12, 12))), false, 'l\'hiver sous les tropiques');
  },
  // Même essai : « votre crédit libre paie la suite », puis « pas assez d'argent pour faire le plein » le même jour, 3,19 M$ de crédit libre.
  'le crédit libre paie aussi le carburant du départ'() {
    const go = (credit) => {
      const st = load(), ship = st.ships.find((s) => s.status === 'port' && !s.cargo && !s.dark && !s.busyWhat && !s.plan && !s.seized), c = st.companies[ship.owner];
      Object.assign(c, { human: true, ai: null, bankrupt: false, cash: 0 }); ship.fuel = 1; ship.orders = null;
      c.debt = Math.max(0, core.creditLimit(st, c) - core.cargoLoans(st, c.id) - (credit ? 5e6 : 0));
      const to = PORT_IDS.find((p) => p !== ship.port && !actions.planVoyage(st, ctx, ship, p, 12).error), debt = c.debt, r = actions.depart(st, ctx, ship.id, to, 12, true);
      const paid = -c.cash; tick(st, ctx, D);
      return { r, c, paid, more: c.debt - debt };
    };
    const a = go(true);
    if (!a.r.ok) throw new Error(`resté à quai : ${a.r.msg}`);
    if (!(a.paid > 0 && a.more >= a.paid - 1e4 && a.c.cash >= 0)) throw new Error(`payé ${a.paid}, emprunté ${a.more}, caisse ${a.c.cash}`);
    same(go(false).r.why, 'carburant-fonds', 'sans crédit, le départ');
  },
};

let failed = 0;
for (const [name, run] of Object.entries(CHECKS)) {
  if (process.argv[2] && !name.includes(process.argv[2])) continue;
  const t0 = Date.now();
  try { await run(); console.log(`ok     ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); } catch (e) { failed++; console.log(`ÉCHEC  ${name} : ${e.stack.split('\n').slice(0, 3).join(' | ')}`); }
}
console.log(failed ? `${failed} bug(s) revenu(s).` : 'Aucun bug revenu.');
process.exit(failed ? 1 : 0);
