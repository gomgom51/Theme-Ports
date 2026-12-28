// Bagarres d'équipage (idée et règles du propriétaire, 2026-12-14) : deux navires de compagnies rivales à quai dans le
// même port peuvent en venir aux mains. Chaque jour, dans chaque port où des équipages rivaux sont à quai ensemble :
// `chance` d'une bagarre (une au plus par port et par jour), entre deux de ces navires tirés au hasard.
// Gagne l'équipage qui a le plus de points de Combattants, puis le meilleur niveau d'équipage, puis le plus de points
// d'expérience, puis le plus gros navire (port en lourd), puis pile ou face (ordre du propriétaire).
// Le vainqueur gagne `trust` point de confiance. Le perdant reste `days` jours de plus à quai, le temps que l'équipage se
// remette : ce qu'il faisait (chargement, déchargement, réparation) prend autant de plus, un navire qui attendait se
// repose (« convalescence »), un départ programmé attend ; le contrat à bord reçoit autant de délai, pour qu'une bagarre
// ne mette jamais une livraison en retard (règle n° 1). Appels d'offres et affaires noires gardent leurs dates.
// Un navire qui s'est battu ne se bat plus pendant `rest` jours (un perdant retenu à quai n'est pas battu deux fois).
// Entre concurrents : mêmes règles, sans nouvelle. Choix du propriétaire 2026-12-14 (« Build as proposed »).
// Œufs de Pâques (choix du propriétaire, 2026-12-14) : un capitaine bagarreur d'un joueur (`fight` dans data/eggs.js : Goku,
// Vegeta) cherche toujours la bagarre. Dès que son navire peut se battre avec un équipage d'une autre compagnie à quai,
// elle a lieu, sans tirage de `chance`, et se joue à pile ou face ; son repos de `rest` jours reste. Un bagarreur qui en
// bat toujours un autre (`beats` : Goku bat Vegeta) se bat avec lui dès qu'ils sont dans le même port, même dans la même
// flotte (sans confiance gagnée entre navires d'une même compagnie). Avec la saisie (« Hitler ») et l'iceberg
// (« Titanic »), les seuls œufs qui touchent aux règles, voulus par le propriétaire.
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY } from './util.js';
import { companyOf, contractById, changeTrust, news, portName, shipLog } from './core.js';
import { rank, pointsEarned } from './crew.js';
import { eggFor } from '../data/eggs.js';
import { fightWon } from './stunts.js';

export const BRAWL = { chance: 0.02, trust: 1, days: 2, rest: 30 };
// Ce que fait un navire qui peut se battre : l'équipage est à bord (ni en mer, ni désarmé, ni retenu, ni à recruter).
const BUSY_OK = new Set(['chargement', 'déchargement', 'réparation']);

const canBrawl = (state, ship) => ship.status === 'port' && (!ship.busyWhat || BUSY_OK.has(ship.busyWhat))
  && !ship.seized && !ship.hijacked && !ship.detention && !companyOf(state, ship).bankrupt
  && !(ship.brawlT != null && state.t - ship.brawlT < BRAWL.rest * HOURS_PER_DAY);

// Les ports où des équipages d'autres compagnies sont à quai aujourd'hui, prêts à se battre : { port, n (leurs navires), who (ces
// compagnies), mine (les navires de cette compagnie dans ce port) }, d'abord ceux où les siens y sont, puis les plus pleins.
export function rivalDocks(state, cid) {
  const by = {};
  for (const s of state.ships) {
    if (!canBrawl(state, s)) continue;
    const e = (by[s.port] ??= { port: s.port, n: 0, who: [], mine: 0 });
    if (s.owner === cid) e.mine++;
    else { e.n++; if (!e.who.includes(s.owner)) e.who.push(s.owner); }
  }
  return Object.values(by).filter((e) => e.n).sort((a, b) => !!b.mine - !!a.mine || b.n - a.n);
}

// Force d'un équipage, critère par critère, dans l'ordre du propriétaire ; et ce qui a décidé, vu du vainqueur et du
// perdant, pour la note (le joueur apprend ce qui compte).
const STRENGTH = [
  ['combat', (s) => rank(s, 'combat')],
  ['crew', (s) => s.crew || 0],
  ['xp', (s) => pointsEarned(s)],
  ['size', (s) => SHIP_TYPES[s.type].dwt],
];
const WHY = {
  combat: ['Vos combattants ont fait la différence.', 'Leurs combattants ont fait la différence.'],
  crew: ['Votre équipage était plus aguerri.', 'Leur équipage était plus aguerri.'],
  xp: ['Vos marins avaient plus d\'expérience.', 'Leurs marins avaient plus d\'expérience.'],
  size: ['Plus gros navire, plus de marins : vous étiez plus nombreux.', 'Plus gros navire, plus de marins : ils étaient plus nombreux.'],
  luck: ['Un coup de chance.', 'Pas de chance.'],
  // Œufs de Pâques : le capitaine bagarreur du joueur, à pile ou face ; celui qui bat toujours l'autre.
  fighter: ['Votre capitaine ne refuse jamais une bagarre, et la chance était avec vous.', 'Votre capitaine ne refuse jamais une bagarre ; cette fois, la chance n\'était pas avec vous.'],
  beats: ['Votre capitaine a toujours le dessus sur le leur.', 'Leur capitaine a toujours le dessus sur le vôtre.'],
};
const SAME_FLEET = 'Ces deux capitaines se cherchent toujours, et c\'est toujours le même qui gagne.';
export function brawlWinner(rng, a, b) {
  for (const [by, f] of STRENGTH) {
    const d = f(a) - f(b);
    if (d) return { win: d > 0 ? a : b, lose: d > 0 ? b : a, by };
  }
  const aWins = rng.chance(0.5);
  return { win: aWins ? a : b, lose: aWins ? b : a, by: 'luck' };
}

// Le capitaine bagarreur d'un navire du joueur (data/eggs.js, `fight`), ou null.
const fighter = (state, ship) => {
  if (!ship.captainName || !companyOf(state, ship).human) return null;
  const egg = eggFor(ship.captainName, 'captain');
  return egg?.fight ? egg : null;
};
// La bagarre que cherche un capitaine bagarreur dans ce port ({ win, lose, by }), ou null (sans toucher au tirage : un
// port sans bagarreur garde exactement le tirage d'avant).
function eggBrawl(state, rng, ships) {
  const f = ships.map((s) => [s, fighter(state, s)]).filter(([, e]) => e);
  if (!f.length) return null;
  for (const [s, e] of f) {
    const o = f.find(([x, xe]) => x !== s && e.beats?.includes(xe.id));
    if (o) return { win: s, lose: o[0], by: 'beats' };
  }
  const [s] = f.find(([x]) => ships.some((o) => o.owner !== x.owner)) || [];
  if (!s) return null;
  const o = rng.pick(ships.filter((x) => x.owner !== s.owner));
  const sWins = rng.chance(0.5);
  return { win: sWins ? s : o, lose: sWins ? o : s, by: 'luck' };
}

// Le perdant : `days` jours de plus à quai, et autant de délai pour le contrat à bord.
function laidLow(state, ship) {
  const h = BRAWL.days * HOURS_PER_DAY;
  if (ship.busyWhat) ship.busyUntil = Math.max(ship.busyUntil || 0, state.t) + h;
  else { ship.busyWhat = 'convalescence'; ship.busyUntil = state.t + h; }
  const c = ship.cargo?.contractId != null ? contractById(state, ship.cargo.contractId) : null;
  if (c) c.deadline += h;
  return c;
}

export function brawlDaily(state, rng, notes) {
  const byPort = new Map();
  for (const s of state.ships) if (canBrawl(state, s)) (byPort.get(s.port) || byPort.set(s.port, []).get(s.port)).push(s);
  for (const [port, ships] of byPort) {
    const egg = eggBrawl(state, rng, ships);
    if (!egg && (new Set(ships.map((s) => s.owner)).size < 2 || !rng.chance(BRAWL.chance))) continue;
    let r = egg;
    if (!r) {
      const a = rng.pick(ships);
      const b = rng.pick(ships.filter((s) => s.owner !== a.owner));
      r = brawlWinner(rng, a, b);
    }
    const W = companyOf(state, r.win), L = companyOf(state, r.lose);
    r.win.brawlT = r.lose.brawlT = state.t;
    if (W !== L) { changeTrust(W, BRAWL.trust, 'bagarres gagnées'); fightWon(state, W, notes); } // l'exploit de la légende (sim/stunts.js)
    const c = laidLow(state, r.lose);
    shipLog(state, r.win, `Bagarre sur les quais de ${portName(port)} contre l'équipage du ${r.lose.name} (${L.name}) : gagnée`);
    shipLog(state, r.lose, `Bagarre sur les quais de ${portName(port)} contre l'équipage du ${r.win.name} (${W.name}) : perdue, ${BRAWL.days} jours à quai`);
    if (!W.human && !L.human) continue; // entre concurrents : rien dans le journal
    news(state, `Bagarre sur les quais de ${portName(port)} : l'équipage du ${r.win.name} (${W.name}) a corrigé celui du ${r.lose.name} (${L.name}).`, { company: (W.human ? W : L).id, kind: 'fleet' });
    const base = { kind: 'brawl', port, by: r.by };
    if (W === L) { // deux capitaines de la même flotte (œufs de Pâques) : une seule note, vue du vainqueur
      notes.push({ ...base, won: true, company: W.id, shipId: r.win.id, rivalShipId: r.lose.id, text: c
        ? `Bagarre sur les quais de ${portName(port)} entre deux navires de votre flotte : l'équipage du ${r.win.name} a eu le dessus sur celui du ${r.lose.name}. ${SAME_FLEET} Le perdant reste ${BRAWL.days} jours de plus à quai, le temps de se remettre ; le chargeur lui accorde ${BRAWL.days} jours de délai.`
        : `Bagarre sur les quais de ${portName(port)} entre deux navires de votre flotte : l'équipage du ${r.win.name} a eu le dessus sur celui du ${r.lose.name}. ${SAME_FLEET} Le perdant reste ${BRAWL.days} jours de plus à quai, le temps de se remettre.` });
      continue;
    }
    // Ce qui a décidé, vu de chaque côté : le capitaine bagarreur parle de lui à pile ou face (œufs de Pâques).
    const why = (ship, i) => (r.by === 'luck' && fighter(state, ship) ? WHY.fighter : WHY[r.by])[i];
    if (W.human) notes.push({ ...base, won: true, company: W.id, shipId: r.win.id, rivalShipId: r.lose.id, text: `Bagarre sur les quais de ${portName(port)} : l'équipage du ${r.win.name} a eu le dessus sur celui du ${r.lose.name} (${L.name}). ${why(r.win, 0)} Confiance +${BRAWL.trust}.` });
    if (L.human) notes.push({ ...base, won: false, company: L.id, shipId: r.lose.id, rivalShipId: r.win.id, text: c
      ? `Bagarre sur les quais de ${portName(port)} : l'équipage du ${r.lose.name} a pris une raclée face à celui du ${r.win.name} (${W.name}). ${why(r.lose, 1)} Il reste ${BRAWL.days} jours de plus à quai, le temps de se remettre ; le chargeur lui accorde ${BRAWL.days} jours de délai.`
      : `Bagarre sur les quais de ${portName(port)} : l'équipage du ${r.lose.name} a pris une raclée face à celui du ${r.win.name} (${W.name}). ${why(r.lose, 1)} Il reste ${BRAWL.days} jours de plus à quai, le temps de se remettre.` });
  }
}
