// Joueur expert « Compagnie légendaire » : cinq records tenus six mois. L'armateur grandit (base.js) ; le plan vise les
// records les plus à portée (closeness.js recordReach : autant qu'il en faut, plus un en réserve, revus chaque mois) et paie
// ce qui les fait monter, à leur vrai prix : les vrais voyages (cale à moitié pleine et payants : seuls ceux-là comptent)
// vers des marchandises nouvelles (Tout ce qui flotte), les appels d'offres (L'ami des villes), les
// glaces, les ports nouveaux (Toutes les escales), les livraisons à l'heure (Réglé comme une horloge), le plus gros voyage
// (Le coup de l'année) ; les familles qui manquent parmi les navires qui rapportent (La flotte complète) ; L'Armada (une
// flotte de HONOURS.armada gardée six mois, toute au travail en même temps : pas de désarmement) quand le bénéfice de la
// flotte en porte les frais de grande flotte. Règles : sim/honours.js (RECORDS, HONOURS, onTripPaid).
// Choix du propriétaire 2026-12-19 : pas seulement dans la légalité : les pays sous embargo (Toutes les escales les compte)
// et des colis sur une partie de la flotte. Depuis le 2026-12-22 (option retenue par le propriétaire sur la carte du jour),
// un port sous embargo seulement pour l'ajouter à Toutes les escales (needsPort, portBlocked, skip). Avant
// le 2026-12-19 : des sommes fixes par voyage (2,5 M$ une marchandise nouvelle…), « riche » à 150 M$, l'Armada à 60 M$ en
// caisse, et plus que des familles qui manquent passé le niveau 3 ou deux ans et demi.
// L'armateur d'abord (choix du propriétaire 2026-12-21, option A : « the records are design to be reached by a player aiming
// to grow and buy big modern ships, by playing macro early. If they try to reach records early, it will never work ») :
// aucun record visé avant le niveau 4 (RECORDS_FROM) ; dès le niveau 3 (BUILDS_FROM), des navires neufs au chantier quand
// ils passent devant les occasions (base.js grow, bestBuild). Sur les parties des dirigeants de la v0.058, la légende n'a
// jamais tenu plus d'un record, six de ses huit dirigeants ont été rachetés, et la seule compagnie qui en a pris cinq
// (Amani, graine 8, après sa victoire de réputation) les a pris en deux ans et demi, riche de 242 M$ et de 14 grands navires.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { bookTotal, fleetOverhead, fleetFree, levelOf } from '../core.js';
import { GOODS, FUTURE_GOODS } from '../../data/goods.js';
import { goodOpen, goodGen } from '../tech.js';
import { pactRoom, cutShare } from '../pact.js';
import { HONOURS, RECORD_IDS, FAMILIES, recordHolder, recordsHeld, recordWeight, hon } from '../honours.js';
import { recordReach } from '../closeness.js';
import { VICTORY } from '../victory.js';
import { dateOf } from '../util.js';
import { recordGain, recordNeed } from './counter.js';
import { D } from './base.js';
import { shadow } from './shadow.js';
import { isEmbargoedPort } from '../economy.js';
import { imageDefects } from '../defects.js';
import { proofGain, proofPorts } from '../warroom.js';

const ICE = new Set(PORT_IDS.filter((p) => PORTS[p].ice));
const fam = (type) => SHIP_TYPES[type].holds[0];
// Les sept familles les moins chères à réunir (La flotte complète) ; toutes quand il en faut plus (families).
const SEVEN = ['divers', 'vrac', 'conteneurs', 'liquide', 'chimique', 'lourd', 'frigo'];
// Les cales qui ouvrent les dernières marchandises de « Tout ce qui flotte » (gaz, voitures).
const EXTRA = ['gpl', 'gnl', 'vehicules'];
const GIANT = 150000; // un géant (port en lourd) : les plus gros voyages, pour « Le coup de l'année »
const SHADY = 1 / 3; // part de la flotte au plus avec un colis à bord
// Niveaux de bureau (levelOf, indices de data/offices.js) : les records à partir du niveau 4 (« L'étage de direction »,
// 100 M$), le chantier à partir du niveau 3 (« Le siège de la compagnie », 35 M$).
const RECORDS_FROM = 3, BUILDS_FROM = 2;

export const legend = {
  id: 'legend', kind: 'legend', homes: ['hambourg'], // initié des appels d'offres : L'ami des villes
  avoidEmbargo: () => false, // les ports sous embargo se trient un par un (portBlocked) ; l'amende attendue entre dans le calcul du voyage (ai.js embargoCost)
  finance: true,
  promise: ['honours', 'profit', 'respect'], // un record compte double dans la promesse « honneurs » (sim/pact.js)
  init(x) { x.mem = { targets: [], planM: null }; },
  denounce: () => false,
  // Les records visés : les plus à portée, jusqu'à VICTORY.legendRecords plus un, comptés comme la victoire les compte
  // (« Toutes les escales » pour deux, recordWeight, depuis la revue des distinctions du 2026-12-20). L'Armada seulement quand
  // la flotte en porte les frais de grande flotte (armadaOk).
  // Avant le niveau 4 (RECORDS_FROM), aucun : l'armateur grandit seul.
  replan(x) {
    const { st, c } = x;
    if (levelOf(c) < RECORDS_FROM) { x.mem.targets = []; return; }
    const rows = RECORD_IDS.filter((id) => id !== 'armada' || this.armadaOk(x)).map((id) => ({ id, r: recordReach(st, id, c) })).sort((a, b) => b.r - a.r);
    const out = [];
    for (let i = 0, n = 0; i < rows.length && n < VICTORY.legendRecords + 1; i++) { out.push(rows[i].id); n += recordWeight(rows[i].id); }
    x.mem.targets = out;
  },
  // Les familles à réunir : les sept moins chères, toutes quand le détenteur en a déjà sept ou plus (le record se prend en
  // faisant plus que lui, jusqu'à dix : revue des distinctions, X2).
  families(x) { return recordNeed(x.st, 'familles', x.cid) > SEVEN.length ? FAMILIES : SEVEN; },
  // La flotte complète visée et pas encore à soi : le seul navire d'une famille ne s'échange pas (un navire ne compte
  // qu'après HONOURS.solidDays jours dans la flotte, X1 ; base.js improve et overLimit).
  keepShip(x, s) {
    if (!this.target(x, 'familles') || recordsHeld(x.st, x.cid).includes('familles')) return false;
    const f = fam(s.type);
    return x.ships.filter((o) => fam(o.type) === f).length === 1;
  },
  target(x, id) { return (x.mem.targets || []).includes(id); }, // (une sauvegarde d'avant le 2026-12-19 : rien avant le premier jour)
  // La flotte de L'Armada : la sienne s'il la tient, sinon un navire de plus que le détenteur (HONOURS.armada au moins).
  armadaSize(x) { const h = recordHolder(x.st, 'armada'); return h?.holder === x.cid ? h.value : recordNeed(x.st, 'armada', x.cid); },
  // L'Armada se paie en frais de grande flotte et, au-delà de la limite du pacte des actionnaires, en part de leur bénéfice
  // (sim/pact.js cutShare) : le résultat du mois écoulé, frais de grande flotte et rachats mis à part, moins cette part, doit couvrir
  // les frais de grande flotte d'une flotte à sa taille.
  armadaOk(x) {
    const L = x.c.lastMonth || {}, n = this.armadaSize(x);
    const result = (bookTotal(L) - (L.siege || 0) - (L.rachats || 0)) * (1 - cutShare(n - pactRoom(x.c)));
    return result > fleetOverhead(n, fleetFree(x.st, x.cid));
  },
  keepWorking(x) { return this.target(x, 'armada'); }, // L'Armada : aucun navire désarmé, les désarmés repartent
  // Les contrats seulement avec de la marge (un retard remet la série à zéro).
  keep(x, ship, o) {
    if (o.kind === 'contract' && this.target(x, 'ponctuel') && x.st.t + (o.days * 1.15 + 2) * D > o.c.deadline) return false;
    return true;
  },
  // Le gain d'un voyage : ce qu'il fait monter des records visés (counter.js recordGain, la même mesure que closeness.js), plus
  // ce qu'il fait pour la preuve d'une enquête ouverte sur un de ses records (sim/warroom.js proofGain : son compte à rebours
  // attend cette preuve).
  gain(x, ship, o) { return (x.mem.targets || []).reduce((g, id) => g + recordGain(x, ship, o, id), 0) + proofGain(x.st, x.c, ship, o); },
  repositionBonus(x, ship, p) {
    if (proofPorts(x.c).includes(p)) return 3; // un port nommé par une enquête « Toutes les escales »
    if (this.target(x, 'glace') && ICE.has(p)) return 3;
    return this.target(x, 'ports') && !(x.c.portsServed || []).includes(p) ? 2 : 0;
  },
  // Un port sous embargo ne sert qu'à « Toutes les escales » : la légende y va pour un port qui lui manque tant qu'elle vise
  // ce record, ou pour un port que nomme une enquête sur lui (sim/warroom.js proofPorts) ; l'affaire faite, elle n'y charge
  // plus rien et n'y revient pas. Avant le 2026-12-22, tout commerce sous embargo dont le prix couvrait l'amende attendue :
  // le calcul comptait l'amende en argent, pas les SANCTION_VIRTUE points de vertu de chaque amende (sim/shady.js). Sur
  // quatre parties rejouées avec le relevé de la vertu, 22 à 55 amendes par partie pour la compagnie de la légende, plus de la
  // moitié de la vertu qu'elle perdait ; sur les huit parties, sa réputation sous 30 dans 69 % des mois de la quatrième à la
  // sixième année, et un navire de moins à chaque promesse aux actionnaires (sim/pact.js).
  // (un record complet tenu par un autre ne se prend plus, recordReach 0 : plus de raison d'y aller)
  needsPort(x, p) {
    if (proofPorts(x.c).includes(p)) return true;
    return this.target(x, 'ports') && !(x.c.portsServed || []).includes(p) && recordReach(x.st, 'ports', x.c) > 0;
  },
  portBlocked(x, ship, p) { return isEmbargoedPort(p) && !this.needsPort(x, p); },
  skip(x, ship) { return isEmbargoedPort(ship.port) && !this.needsPort(x, ship.port); },
  // La coque rouillée à vue se répare dès qu'un chantier du port le peut, comme le fait la réputation (même carte) : un
  // point de vertu par escale dans un port soucieux de son image, 21 points par an sur ces parties.
  mustFix: (x, ship) => imageDefects(ship),
  // Un contrat signé : le colis qu'on propose avec, s'il passe (le calcul de l'ombre), sur une partie de la flotte.
  afterLoad(x, ship, o) {
    if (x.ships.filter((s) => s.contraband).length >= Math.max(1, Math.floor(x.ships.length * SHADY))) return;
    shadow.afterLoad(x, ship, o);
  },
  // Le chantier (base.js grow, bestBuild) : à partir du niveau 3.
  builds: (x) => levelOf(x.c) >= BUILDS_FROM,
  // Tout l'avenir à bord : les marchandises d'avenir ouvertes, pas encore transportées pour de vrai, qu'aucun de ses navires
  // ni de ses commandes au chantier ne peut porter (une coque de leur année ou plus récente, sim/actions.js checkContract).
  futureMissing(x) {
    const done = hon(x.c).solid?.future || {};
    const hulls = [...x.ships, ...x.st.orders.filter((o) => o.owner === x.cid)];
    return FUTURE_GOODS.filter((g) => goodOpen(x.st, g) && !(done[g] > 0)
      && !hulls.some((s) => (s.gen || 0) >= goodGen(g) && SHIP_TYPES[s.type].holds.some((h) => GOODS[g].holds.includes(h))));
  },
  // Une coque de génération `gen` qui ouvre une de ces marchandises.
  carriesFuture(x, type, gen) {
    return this.futureMissing(x).some((g) => gen >= goodGen(g) && SHIP_TYPES[type].holds.some((h) => GOODS[g].holds.includes(h)));
  },
  // Les achats de l'armateur, à rendement presque égal (base.js grow, K.tie) : une famille qui manque, une cale des
  // dernières marchandises, un géant, une coque pour une marchandise d'avenir (gen : sa génération), selon les records visés.
  shipWish(x, type, gen = 0) {
    const f = fam(type);
    if (this.target(x, 'familles') && this.families(x).includes(f) && !x.ships.some((s) => fam(s.type) === f)) return true;
    if (this.target(x, 'produits') && EXTRA.includes(f) && !x.ships.some((s) => EXTRA.includes(fam(s.type)))) return true;
    if (this.target(x, 'avenir') && gen && this.carriesFuture(x, type, gen)) return true;
    return this.target(x, 'coup') && SHIP_TYPES[type].dwt >= GIANT;
  },
  day(x) {
    const d = dateOf(x.st.t), month = d.getUTCFullYear() * 12 + d.getUTCMonth();
    if (x.mem.planM !== month) { x.mem.planM = month; this.replan(x); }
    if (x.retire.keys().length) return; // un échange en cours : un à la fois
    const held = recordsHeld(x.st, x.cid), ships = x.ships;
    // La flotte complète : une famille qui manque, à la place d'un doublon quand la flotte est faite.
    if (this.target(x, 'familles') && !held.includes('familles')) {
      const have = new Set(ships.map((s) => fam(s.type))), want = this.families(x);
      const missing = (l) => want.includes(fam(l.type)) && !have.has(fam(l.type));
      if (have.size < recordNeed(x.st, 'familles', x.cid)) {
        const twice = x.fleetCount() >= x.shipTarget() ? ships.filter((s) => ships.filter((o) => fam(o.type) === fam(s.type)).length > 1).sort((a, b) => x.shipYearly(a) - x.shipYearly(b))[0] : null;
        if (x.buyPlan(missing, { swap: twice, why: 'familles' })) return;
      }
    }
    // Tout ce qui flotte : une cale de gaz ou de voitures pour les dernières marchandises.
    if (this.target(x, 'produits') && !held.includes('produits') && !ships.some((s) => EXTRA.includes(fam(s.type)))
      && x.buyPlan((l) => EXTRA.includes(fam(l.type)), { why: 'marchandises' })) return;
    // Le coup de l'année : un géant.
    if (this.target(x, 'coup') && !held.includes('coup') && !ships.some((s) => SHIP_TYPES[s.type].dwt >= GIANT)
      && x.buyPlan((l) => SHIP_TYPES[l.type].dwt >= GIANT, { why: 'coup', score: (l, y) => y.yearly / Math.max(1, l.price) })) return;
    // Tout l'avenir à bord : une coque neuve pour une marchandise d'avenir (les occasions assez jeunes sont rares).
    if (this.target(x, 'avenir') && !held.includes('avenir') && this.futureMissing(x).length
      && x.buildPlan((l) => this.carriesFuture(x, l.type, l.gen), { why: 'avenir' })) return;
    // L'Armada : des navires qui paient, au meilleur rendement par dollar, le temps de la tenir (HONOURS.armadaDays).
    if (this.target(x, 'armada') && ships.length < this.armadaSize(x)) x.buyPlan(() => true, { why: 'Armada', months: HONOURS.armadaDays / 30, score: (l, y) => y.yearly / Math.max(1, l.price) });
  },
  marks(x) {
    for (const id of recordsHeld(x.st, x.cid)) x.mark(`rec_${id}`);
    if (x.c.legendHold) x.mark('holdStart');
    if (this.target(x, 'armada')) x.mark('armadaPush');
  },
};
