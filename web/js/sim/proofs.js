// Refaire la preuve d'un record : ce qu'une enquête (« Contester un record », sim/warroom.js) demande à son détenteur, et ce qu'un
// record rouvert (« Rouvrir un record », sim/reopen.js) demande aux deux compagnies. La preuve se compte au même geste que le
// record (sim/honours.js openProof), dans company.contests (une enquête) ou company.duels (un record rouvert), un objet simple par
// record : { by, t, level, done, need, got… }.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { GOODS, FUTURE_GOODS } from '../data/goods.js';
import { HOURS_PER_DAY } from './util.js';
import { shipsOf, portName } from './core.js';
import { closedPort } from './shadow.js';
import { isEmbargoed } from './shady.js';
import { hon, LEGAL_GOODS, recordHolder, openProof, HONOURS } from './honours.js';
import { shipDwt } from './tech.js';
import { seaOf } from './regions.js';
import { money, pctOf, tonnes } from './format.js';
import { setProof } from './closeness.js';

const D = HOURS_PER_DAY;
// Environ un quart du seuil du record, × le cran (PROOF_MULT, arrondi au-dessus).
// Des cibles nommées quand un simple compte serait trop facile (marchandises, ports).
export const PROOF = { ponctuel: 80, glace: 8, villes: 5, coup: 1, coupShare: 0.9, produits: 5, ports: 7, familles: 2, armada: 2, avenir: 0.25 };
export const PROOF_MULT = [0, 1, 1.5, 2]; // par cran : une, deux ou trois sortes payées (WAR.mult)
const familyOf = (type) => SHIP_TYPES[type].holds[0];

const need = (n, level) => Math.ceil(n * PROOF_MULT[level]);
// Les ports d'une enquête « Toutes les escales » : un par mer (regions.js), puis un deuxième par mer, parmi ceux qui lui
// sont ouverts (ni fermés par la liste noire, ni sous embargo pour une compagnie qui n'y est pas).
function namedPorts(state, rng, tg, n) {
  const open = PORT_IDS.filter((p) => !closedPort(tg, p) && (tg.blacklisted || !isEmbargoed(p)));
  const bySea = {};
  for (const p of open) (bySea[seaOf(p)] ??= []).push(p);
  const seas = Object.keys(bySea).filter((s) => s >= 0);
  const out = [];
  for (let round = 0; out.length < n && round < 4; round++) {
    for (const s of seas) {
      if (out.length >= n) break;
      const left = bySea[s].filter((p) => !out.includes(p));
      if (left.length) out.push(rng.pick(left));
    }
  }
  return out;
}
// Une preuve à refaire, comptée à partir de zéro : le record, qui la demande (byId), et son cran.
export function newProof(state, rng, tg, id, level, byId) {
  const H = hon(tg), k = { by: byId, t: state.t, level, done: false };
  if (id === 'ponctuel') Object.assign(k, { need: need(PROOF.ponctuel, level), got: 0 });
  if (id === 'glace') Object.assign(k, { need: need(PROOF.glace, level), got: 0 });
  if (id === 'villes') Object.assign(k, { need: need(PROOF.villes, level), got: 0 });
  if (id === 'coup') Object.assign(k, { need: need(PROOF.coup, level), got: 0, min: Math.round(PROOF.coupShare * (H.bestTrip || 0)) });
  if (id === 'produits') {
    const S = H.solid || {}, carried = LEGAL_GOODS.filter((g) => S.goods?.[g]);
    const order = carried.map((g) => ({ g, n: S.goodsN?.[g] || 0, r: rng.next() })).sort((a, b) => a.n - b.n || a.r - b.r);
    Object.assign(k, { named: order.slice(0, Math.min(carried.length, need(PROOF.produits, level))).map((x) => x.g), got: {} });
  }
  if (id === 'ports') Object.assign(k, { named: namedPorts(state, rng, tg, need(PROOF.ports, level)), got: {} });
  if (id === 'familles') Object.assign(k, { per: need(PROOF.familles, level), got: Object.fromEntries([...new Set(shipsOf(state, tg.id).map((s) => familyOf(s.type)))].map((f) => [f, 0])) });
  if (id === 'armada') Object.assign(k, { per: need(PROOF.armada, level), size: Math.min(recordHolder(state, 'armada')?.value || HONOURS.armada, H.best.fleet || HONOURS.armada), got: {} });
  if (id === 'avenir') {
    const S = H.solid?.future || {}, top = FUTURE_GOODS.filter((g) => S[g] > 0).sort((a, b) => S[b] - S[a]).slice(0, HONOURS.future || 6);
    Object.assign(k, { named: top, tons: Math.ceil(PROOF.avenir * PROOF_MULT[level] * (recordHolder(state, 'avenir')?.value || 0)), got: Object.fromEntries(top.map((g) => [g, 0])) });
  }
  return k;
}
// Avant de payer : ce que demandera la preuve (les cibles nommées le seront à l'ouverture).
export function proofPreview(state, tg, id, level) {
  if (id === 'ponctuel') return `${need(PROOF.ponctuel, level)} contrats livrés à l'heure d'affilée (un retard remet la preuve à zéro)`;
  if (id === 'glace') return `${need(PROOF.glace, level)} vrais voyages depuis ou vers un port pris par les glaces l'hiver`;
  if (id === 'villes') return `${need(PROOF.villes, level)} appels d'offres remportés`;
  if (id === 'coup') return `${need(PROOF.coup, level)} voyage(s) à ${pctOf(PROOF.coupShare)} de son meilleur (${money(PROOF.coupShare * (hon(tg).bestTrip || 0))})`;
  if (id === 'produits') return `les ${need(PROOF.produits, level)} marchandises qu'il a le moins transportées, chacune sur un vrai voyage (nommées à l'ouverture)`;
  if (id === 'ports') return `affaire dans ${need(PROOF.ports, level)} ports nommés, un par mer d'abord, parmi ceux qui lui sont ouverts`;
  if (id === 'familles') return `${need(PROOF.familles, level)} vrais voyages pour chaque famille de navires de sa flotte`;
  if (id === 'armada') return `${need(PROOF.armada, level)} vrais voyages pour chacun de ses navires, sans que sa flotte passe sous la taille du record`;
  if (id === 'avenir') return `chacune de ses marchandises d'avenir de nouveau, ${pctOf(PROOF.avenir * PROOF_MULT[level])} de son record en tonnes`;
  return '';
}
// Où en est la preuve : { have, need, text }.
export function proofProgress(state, tg, id, k = openProof(tg, id) ?? tg.contests?.[id]) {
  if (!k) return null;
  if (['ponctuel', 'glace', 'villes', 'coup'].includes(id)) {
    const unit = { ponctuel: 'livraisons à l\'heure d\'affilée', glace: 'voyages des glaces', villes: 'appels d\'offres', coup: `voyages à ${money(k.min)} ou plus` }[id];
    return { have: Math.min(k.got, k.need), need: k.need, text: `${Math.min(k.got, k.need)} / ${k.need} ${unit}` };
  }
  if (id === 'produits' || id === 'ports') {
    const have = k.named.filter((x) => k.got[x]).length;
    const left = k.named.filter((x) => !k.got[x]).map((x) => (id === 'ports' ? portName(x) : GOODS[x]?.name || x));
    return { have, need: k.named.length, left, text: left.length ? `${have} / ${k.named.length} · reste : ${left.join(', ')}` : `${have} / ${k.named.length}` };
  }
  if (id === 'familles') {
    const fams = Object.keys(k.got), have = fams.filter((f) => k.got[f] >= k.per).length;
    return { have, need: fams.length, text: `${have} / ${fams.length} familles ont fait ${k.per} vrais voyages` };
  }
  if (id === 'armada') {
    const ships = shipsOf(state, tg.id), have = ships.filter((s) => (k.got[s.id] || 0) >= k.per).length;
    return { have, need: ships.length, text: `${have} / ${ships.length} navires ont fait ${k.per} vrais voyages · flotte de ${k.size} navires au moins` };
  }
  if (id === 'avenir') {
    const have = k.named.filter((g) => (k.got[g] || 0) >= k.tons).length;
    return { have, need: k.named.length, text: `${have} / ${k.named.length} marchandises d'avenir à ${tonnes(k.tons)}` };
  }
  return null;
}
export function proofTodo(state, tg, id, k) {
  const p = proofProgress(state, tg, id, k);
  if (id === 'produits') return `transporter sur un vrai voyage ${k.named.map((g) => GOODS[g]?.name || g).join(', ')}`;
  if (id === 'ports') return `faire affaire à ${k.named.map(portName).join(', ')}`;
  if (id === 'avenir') return `transporter de nouveau ${tonnes(k.tons)} de chacune : ${k.named.map((g) => GOODS[g]?.name || g).join(', ')}`;
  if (id === 'coup') return `${k.need} voyage(s) d'au moins ${money(k.min)} de bénéfice`;
  if (id === 'familles') return `${k.per} vrais voyages pour chaque famille de navires (${Object.keys(k.got).length} familles)`;
  if (id === 'armada') return `${k.per} vrais voyages pour chacun de vos navires, sans passer sous ${k.size} navires`;
  return p ? `${k.need} ${{ ponctuel: 'contrats livrés à l\'heure d\'affilée (un retard remet la preuve à zéro)', glace: 'vrais voyages depuis ou vers un port pris par les glaces l\'hiver', villes: 'appels d\'offres remportés' }[id]}` : '';
}
export const proofDone = (state, tg, id, k) => {
  const p = proofProgress(state, tg, id, k);
  if (!p) return false;
  if (id === 'armada') return shipsOf(state, tg.id).length >= k.size && p.have >= shipsOf(state, tg.id).length;
  return p.have >= p.need;
};


// « L'Armada » : une flotte passée sous la taille demandée remet la preuve à zéro ; vrai le jour où cela arrive.
export function proofSlips(state, c, id, k) {
  if (id !== 'armada' || shipsOf(state, c.id).length >= k.size || !Object.keys(k.got).length) return false;
  k.got = {};
  return true;
}
// Les mois qu'il faudrait à cette compagnie pour refaire la preuve d'un record à son rythme connu.
export function proofMonths(st, tg, id, level) {
  const H = hon(tg), n = Math.max(1, shipsOf(st, tg.id).length), need = Math.ceil(PROOF[id] * PROOF_MULT[level]), life = Math.max(12, st.t / (30 * D));
  const pace = (v) => (2 * Math.max(1, v)) / life; // le rythme d'aujourd'hui : à peu près le double de la moyenne depuis le début
  if (id === 'villes') return need / pace(H.cities);
  if (id === 'glace') return need / pace(H.solid?.ice);
  if (id === 'ponctuel') return need / (0.6 * n);
  if (id === 'coup') return 4 * need;
  if (id === 'familles' || id === 'armada') return need; // le plus lent de ses navires : un vrai voyage par mois
  if (id === 'avenir') return 3 * PROOF_MULT[level];
  return 1.5 + need / n; // des ports, des marchandises nommés : plusieurs navires y vont à la fois
}

// ---------- Pour l'ordinateur qui joue la légende : ce qu'un voyage fait pour une preuve à refaire ----------
// En unités de l'échelle « Compagnie légendaire » (comme brains/counter.js recordGain) : son compte à rebours (la moitié de
// l'échelle) attend la preuve (un record rouvert de même) ; chaque pas de la preuve en vaut une part.
export function proofGain(state, c, ship, o) {
  const open = [...Object.entries(c.contests || {}), ...Object.entries(c.duels || {})].filter(([, k]) => !k.done);
  if (!open.length) return 0;
  const g = o.kind === 'contract' ? o.c.good : o.good, to = o.to, qty = o.kind === 'contract' ? o.c.qty : o.qty;
  const real = qty >= shipDwt(ship) * HONOURS.solidFill && o.profit > 0; // un vrai voyage (sim/honours.js onTripPaid)
  let gain = 0;
  for (const [id, k] of open) {
    const p = proofProgress(state, c, id, k);
    if (!p || !p.need) continue;
    let u = 0;
    if (id === 'ponctuel') u = o.kind === 'contract' && state.t + (o.days * 1.15 + 2) * D <= o.c.deadline ? 1 : 0;
    else if (id === 'glace') u = real && (PORTS[ship.port]?.ice || PORTS[to]?.ice) ? 1 : 0;
    else if (id === 'coup') u = o.profit >= k.min ? 1 : 0;
    else if (id === 'produits') u = real && k.named.includes(g) && !k.got[g] ? 1 : 0;
    else if (id === 'ports') u = (k.named.includes(ship.port) && !k.got[ship.port] ? 1 : 0) + (k.named.includes(to) && !k.got[to] ? 1 : 0);
    else if (id === 'familles') u = real && (k.got[familyOf(ship.type)] ?? Infinity) < k.per ? 1 : 0;
    else if (id === 'armada') u = real && (k.got[ship.id] || 0) < k.per ? 1 : 0;
    else if (id === 'avenir') u = real && k.named.includes(g) && (k.got[g] || 0) < k.tons ? 1 : 0;
    gain += (u / p.need) / 2;
  }
  return gain;
}
// Les ports d'une enquête « Toutes les escales » encore à faire (repositionnement).
export const proofPorts = (c) => { const k = c.contests?.ports; return k && !k.done ? k.named.filter((p) => !k.got[p]) : []; };

// Le % de la légende (sim/closeness.js) lit où en est la preuve d'un record contesté.
setProof(proofProgress);
