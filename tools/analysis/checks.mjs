// Les signaux d'alerte du rapport d'analyse (guide docs/testing/analysis.md) : des vérifications fixes, lues sur le relevé
// d'une partie (tools/analysis/recorder.mjs), pour chaque compagnie que mène un cerveau. Chaque raté trouvé à la main dans
// une partie devient une vérification de plus ici (choix du propriétaire 2026-12-20, option A).
//
// Trois domaines, notés chacun bon / faible / en échec :
//   role          : joue-t-il son plan (bloqué au même pas, proximité plate, changements de cap) ;
//   decisions     : l'argent et la flotte (caisse dormante, flotte figée, bourse vide, dette au-delà du plafond, promesses,
//                   navires qui ne paient pas, achat puis revente, offres qui tombent) ;
//   opportunities : ce qu'il a laissé passer (concurrent rachetable, appels d'aide, affaires en or, appels d'offres, salon,
//                   compte à rebours d'un concurrent sans réponse).
// Les seuils (CHECKS) sont ceux de l'outil, pas des règles du jeu ; le texte des faits est en anglais (la page du rapport).

export const CHECKS = {
  idleCash: { months: 12, share: 0.3, min: 5 }, // trésorerie nette au-dessus de 30 % de la valeur (et de 5 M$), flotte sans croissance
  capped: { months: 24, share: 0.3, min: 20 }, // à la limite du pacte, riche (30 % de la valeur et 20 M$ en trésorerie nette)
  unusedBuys: { months: 12 },               // des tentatives de rachat accordées, sans concurrent qu'il puisse acheter
  fleetStalled: { months: 24 },             // aucune coque de plus en 24 mois, bénéficiaire, sous la limite du pacte
  purseStarved: { months: 12, purse: 1 },   // bourse du plan sous 1 M$ avec des pas refusés
  overLimit: { months: 6, days: 15 },       // mois avec au moins 15 jours de dette au-delà du plafond de crédit
  promises: { row: 2 },                     // promesses non tenues d'affilée
  churn: { changes: 3, close: 2, years: 2 },// trois changements de cap, ou deux en deux ans
  empty: { months: 3 },                     // sans navire ni commande
  quickSale: { years: 1, count: 2 },        // navire acheté puis parti en moins d'un an
  notPaying: { share: 0.5, years: 1, count: 2 }, // gagne moins de la moitié de ce qu'il attendait, après un an
  idleShips: { share: 25 },                 // % des navires-jours à quai sans rien
  offersFail: { count: 3 },                 // offres ou créances tombées faute de trésorerie (ou autre) le jour dit
  window: { days: 30 },                     // concurrent rachetable ou cassable sans geste
  reaction: { days: 60 },                   // compte à rebours d'un concurrent sans réponse
  stuck: { months: 36 },                    // même pas bloquant
  flat: { months: 24, points: 5 },          // proximité du plan (sans le compte à rebours) qui ne gagne pas 5 points
  aid: { count: 3 },                        // appels d'aide à sa portée pris par d'autres ou perdus (plan réputation)
  golden: { count: 5, share: 0.5 },         // affaires en or à sa portée laissées
  tenders: { count: 5 },                    // appels d'offres qu'un navire libre pouvait servir à temps, rien livré (tout plan)
  salon: { count: 2 },                      // salons sans navire inscrit (plan réputation)
  campaigns: { share: 0.2, min: 20 },       // QG stratégique (argent des coups et des défenses) : plus de 20 % du résultat de la partie (et 20 M$), sans créance déposée
  earner: { share: 1 / 3 },                 // résultat par navire-année sous le tiers de la médiane des autres dirigeants
  sameHull: { share: 1 / 3, hulls: 3, years: 0.5 }, // un même modèle qui gagne moins du tiers de ce qu'il gagne chez les autres
};

const AREAS = ['role', 'decisions', 'opportunities'];
export const TIERS = ['prudent', 'ambitious', 'bold']; // les paliers du pacte (sim/pact.js PACT.tiers), dans l'ordre
const tierName = (t) => TIERS[t] ?? t;
const paidIn = (p) => (p.reward ?? (p.tries ? 'buys' : 'ships')); // des places changées en tentatives de rachat (reward : avant le 2027-01-02)
// Pourquoi un navire est parti, d'après les notes du cerveau (« remplacera le X », « vendra le X : au-delà de la limite… »,
// « vend le X pour couvrir un découvert ») : la dernière note qui le nomme avant son départ.
const SALE_NOTES = [
  ['swap', /^remplacera le (.+)$/], ['over limit', /^vendra le (.+?) : /], ['overdraft', /^vend le (.+?) pour couvrir/],
  ['sold', /^vend le (.+?) (?:plutôt|:|pour)/],
];
export function saleReason(data, ship) {
  let why = null;
  for (const e of data.events) {
    if (e.cid !== ship.cid || e.k !== 'sell' || e.y < ship.t0 || e.y > ship.t1 + 0.003) continue;
    for (const [k, re] of SALE_NOTES) { const m = re.exec(e.text); if (m && m[1] === ship.name) { why = k; break; } }
  }
  return why;
}
const r1 = (v) => Math.round(v * 10) / 10;
const span = (a, b) => `year ${r1(a)}–${r1(b)}`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// La plus longue suite de mois qui vérifient pred : { len, i0, i1 } (len 0 sinon).
function longest(months, pred) {
  let best = { len: 0, i0: -1, i1: -1 }, start = -1;
  months.forEach((m, i) => {
    if (pred(m, i)) {
      if (start < 0) start = i;
      if (i - start + 1 > best.len) best = { len: i - start + 1, i0: start, i1: i };
    } else start = -1;
  });
  return best;
}
// Une suite trouvée, en faits pour la page.
const run = (months, r) => ({ y0: months[r.i0].y, y1: months[r.i1].y });

// Toutes les vérifications d'une compagnie : [{ code, area, high, title, facts, y0, y1 }].
export function checkCompany(data, cid) {
  const months = data.months[cid] || [], C = data.meta.companies.find((c) => c.id === cid), flags = [];
  const name = (id) => data.meta.companies.find((c) => c.id === Number(id))?.name ?? `#${id}`;
  const add = (code, area, high, title, facts, at = {}) => flags.push({ code, area, high: !!high, title, facts, ...at });
  if (!months.length) return flags;
  const fleet = (m) => m.ships + (m.orders || 0);
  const planAt = (m) => m.plan;

  // ---------- Le plan ----------
  {
    const K = CHECKS.stuck;
    const r = longest(months, (m, i) => !!m.stuck?.step && i > 0 && m.stuck.step === months[i - 1].stuck?.step && m.plan === months[i - 1].plan);
    if (r.len + 1 >= K.months) {
      const m = months[r.i1];
      add('stuck', 'role', r.len + 1 >= K.months * 1.5, 'Stuck on the same step', `${plural(r.len + 1, 'month')} on « ${m.stuck.step} » (${m.stuck.why || '—'}), plan ${m.plan}.`, { y0: months[r.i0 - 1]?.y ?? months[r.i0].y, y1: m.y });
    }
  }
  {
    const K = CHECKS.flat;
    const r = longest(months, (m, i) => {
      if (i < K.months || !m.plan || months[i - K.months].plan !== m.plan) return false;
      const now = m.early?.[m.plan], then = months[i - K.months].early?.[m.plan];
      return now != null && then != null && now < 99 && now - then < K.points;
    });
    if (r.len) {
      const m = months[r.i1], a = months[r.i1 - K.months];
      add('flat', 'role', r.len >= 12, 'Plan not moving', `${m.plan} closeness (before any countdown) went from ${a.early[m.plan]} % to ${m.early[m.plan]} % in ${K.months} months.`, { y0: a.y, y1: m.y });
    }
  }
  {
    const K = CHECKS.churn, turns = data.plans.filter((p) => p.cid === cid);
    const close = turns.some((p, i) => i + 1 < turns.length && turns[i + 1].y - p.y <= K.years);
    if (turns.length >= K.changes || (turns.length >= K.close && close)) {
      add('churn', 'role', turns.length >= K.changes + 1, 'Plan changes', turns.map((p) => `${p.from} → ${p.to} (year ${r1(p.y)})`).join(', '), { y0: turns[0].y, y1: turns.at(-1).y });
    }
  }

  // ---------- L'argent et la flotte ----------
  {
    const K = CHECKS.idleCash;
    const r = longest(months, (m, i) => m.worth > 0 && m.cash - m.debt > Math.max(K.min, K.share * m.worth) && fleet(m) <= fleet(months[Math.max(0, i - 12)])
      && (m.pact == null || fleet(m) < m.pact));
    if (r.len >= K.months) {
      const m = months[r.i1];
      add('idleCash', 'decisions', r.len >= K.months * 2, 'Idle cash', `${plural(r.len, 'month')} with net cash over ${K.share * 100} % of its worth (${m.cash - m.debt} of ${m.worth} M$ at the end), fleet not growing, under the shareholders' limit (${fleet(m)} of ${m.pact ?? '—'}).${planAt(m) === 'domination' ? ' (May be saving for a takeover: see offers.)' : ''}`, run(months, r));
    }
  }
  {
    const K = CHECKS.capped;
    const r = longest(months, (m) => m.pact != null && fleet(m) >= m.pact && m.cash - m.debt > Math.max(K.min, K.share * m.worth));
    if (r.len >= K.months) {
      const m = months[r.i1], P = data.pacts.filter((p) => p.cid === cid && p.promise && p.y >= months[r.i0].y - 1 && p.y <= m.y);
      const rewards = {};
      for (const p of P) rewards[paidIn(p.promise)] = (rewards[paidIn(p.promise)] || 0) + 1;
      add('capped', 'decisions', r.len >= K.months * 2, 'Rich, but held at the shareholders\' limit', `${plural(r.len, 'month')} at its ship limit (${m.pact}) with ${m.cash - m.debt} M$ of net cash (${m.purse ?? 0} M$ saved for the plan) at the end; promises picked meanwhile: ${Object.entries(rewards).map(([k, v]) => `${v} rewarded in ${k}`).join(', ') || 'none'}.`, run(months, r));
    }
  }
  {
    const K = CHECKS.unusedBuys, dead = ['no rival small enough', 'shareholders would refuse'];
    const r = longest(months, (m) => m.buys > 0 && dead.includes(m.stuck?.step));
    if (r.len >= K.months) {
      const m = months[r.i1];
      add('unusedBuys', 'role', r.len >= K.months * 2, 'Buy attempts it could not use', `${plural(r.len, 'month')} holding ${m.buys} buy attempts from the shareholders while « ${m.stuck.step} » (${m.stuck.why}); places kept as ships would have raised its limit instead.`, run(months, r));
    }
  }
  {
    const K = CHECKS.fleetStalled;
    const r = longest(months, (m, i) => i >= K.months && fleet(m) <= fleet(months[i - K.months]) && (m.pact == null || fleet(m) < m.pact)
      && months.slice(i - K.months, i + 1).reduce((a, x) => a + (x.result || 0), 0) > 0);
    if (r.len) {
      const a = months[r.i0 - K.months], m = months[r.i1];
      add('fleetStalled', 'decisions', r.len >= 12, 'Fleet stalled while profitable', `${fleet(a)} → ${fleet(m)} ships and orders from year ${r1(a.y)} to ${r1(m.y)}, under the shareholders' limit (${m.pact ?? '—'}), with a profit over the period.`, { y0: a.y, y1: m.y });
    }
  }
  {
    const K = CHECKS.purseStarved;
    const r = longest(months, (m) => m.purse != null && m.purse < K.purse && m.refused > 0);
    if (r.len >= K.months) {
      const why = {};
      for (const m of months.slice(r.i0, r.i1 + 1)) for (const [k, v] of Object.entries(m.refusedWhy || {})) why[k] = (why[k] || 0) + v;
      const top = Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
      const n = months.slice(r.i0, r.i1 + 1).reduce((a, m) => a + m.refused, 0);
      add('purseStarved', 'decisions', r.len >= K.months * 2, 'Plan savings empty', `${plural(r.len, 'month')} with under ${K.purse} M$ saved for the plan while ${n} plan steps were refused (${top}).`, run(months, r));
    }
  }
  {
    const K = CHECKS.overLimit, over = months.filter((m) => m.overDays >= K.days);
    if (over.length >= K.months) add('overLimit', 'decisions', over.length >= K.months * 2, 'Debt over the credit limit', `${plural(over.length, 'month')} with debt over the credit limit most of the month (first year ${r1(over[0].y)}, last ${r1(over.at(-1).y)}).`, { y0: over[0].y, y1: over.at(-1).y });
  }
  {
    const K = CHECKS.promises, P = data.pacts.filter((p) => p.cid === cid && p.verdict);
    let row = 0, worst = 0, at = null;
    for (const p of P) { row = p.verdict.grade === 'kept' ? 0 : row + 1; if (row > worst) { worst = row; at = p; } }
    if (worst >= K.row) add('promises', 'decisions', worst >= K.row + 1, 'Promises not kept in a row', `${worst} shareholders' promises in a row not kept (last: ${at.verdict.kind} ${tierName(at.verdict.tier)}, rewarded in ${paidIn(at.verdict)}, ${at.verdict.grade}, ${at.year}).`, { y0: at.y, y1: at.y });
  }
  {
    const K = CHECKS.empty, r = longest(months, (m) => fleet(m) === 0);
    if (r.len >= K.months) add('empty', 'decisions', true, 'Company without ships', `${plural(r.len, 'month')} with no ship and no order.`, run(months, r));
  }
  {
    const K = CHECKS.quickSale, all = data.ships.filter((s) => s.cid === cid && (s.how === 'used' || s.how === 'new'));
    const mine = all.filter((s) => s.t1 != null && s.left !== 'changed hands' && s.t1 - s.t0 < K.years);
    if (mine.length >= K.count) {
      const why = {};
      for (const s of mine) { const k = saleReason(data, s) || 'no note'; why[k] = (why[k] || 0) + 1; }
      const words = { swap: 'swapped for a better ship', 'over limit': 'sold over the shareholders\' limit', overdraft: 'sold to cover an overdraft', sold: 'sold', 'no note': 'gone without a note (lost, seized or sold by the bank)' };
      add('quickSale', 'decisions', mine.length >= K.count * 3, 'Bought, then gone within a year', `${mine.length} of ${all.length} ships bought (${Object.entries(why).map(([k, v]) => `${v} ${words[k]}`).join(', ')}): ` + mine.slice(0, 4).map((s) => `${s.type} ${s.price} M$, year ${r1(s.t0)} → ${r1(s.t1)}`).join('; ') + (mine.length > 4 ? '…' : '.'), { y0: mine[0].t0, y1: mine.at(-1).t1 });
    }
  }
  {
    const K = CHECKS.notPaying;
    const known = data.ships.filter((s) => s.cid === cid && s.expected > 0 && s.days >= 365 * K.years && s.perYear != null);
    const bad = known.filter((s) => s.perYear < K.share * s.expected);
    if (bad.length >= K.count) add('notPaying', 'decisions', bad.length / known.length >= 0.5, 'Ships earning far less than expected', `${bad.length} of ${known.length} ships held over a year earn under half the yearly result expected when bought: ${bad.slice(0, 5).map((s) => `${s.type} ${s.perYear} vs ${s.expected} M$/y`).join(', ')}.`);
  }
  {
    const K = CHECKS.idleShips, live = months.filter((m) => m.ships > 0);
    const idle = live.length ? live.reduce((a, m) => a + m.idle, 0) / live.length : 0;
    if (idle > K.share) add('idleShips', 'decisions', idle > K.share * 1.6, 'Ships waiting in port', `${r1(idle)} % of ship-days idle in port over the game (target under ${K.share} %).`);
  }
  {
    const K = CHECKS.offersFail, mine = [...data.bids, ...data.breaks].filter((b) => b.by === cid && b.fate === 'failed');
    if (mine.length >= K.count) {
      const short = mine.filter((b) => b.need > b.cash).length;
      add('offersFail', 'decisions', mine.length >= K.count * 2, 'Offers and claims falling through', `${mine.length} fell through on the day (${short} for lack of net cash: ${mine.filter((b) => b.need > b.cash).slice(0, 4).map((b) => `${b.cash} of ${b.need} M$ for ${name(b.target)}`).join(', ')}).`, { y0: mine[0].end, y1: mine.at(-1).end });
    }
  }

  {
    const K = CHECKS.campaigns, spent = months.reduce((a, m) => a + (m.spent?.campagnes || 0), 0), result = months.reduce((a, m) => a + (m.result || 0), 0);
    if (spent >= K.min && spent > K.share * Math.max(0, result) && !data.breaks.some((b) => b.by === cid)) {
      const t = {};
      for (const e of data.events) if (e.cid === cid && e.k === 'campaign') { const m = /contre (.+?), (?:officiel|sous la table)/.exec(e.text); if (m) t[m[1]] = (t[m[1]] || 0) + 1; }
      add('campaigns', 'decisions', spent > 0.5 * Math.max(1, result), 'War room money with nothing to show', `${Math.round(spent)} M$ on war room moves and defences, ${Math.round((100 * spent) / Math.max(1, result))} % of its whole result, and no claim filed; moves by target: ${Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || '—'}.`);
    }
  }
  {
    const K = CHECKS.earner, per = (id) => { const ms = data.months[id] || []; const sy = ms.reduce((a, m) => a + m.ships, 0); return sy ? (12 * ms.reduce((a, m) => a + (m.result || 0), 0)) / sy : null; };
    const others = data.meta.companies.filter((c) => c.brain && c.id !== cid).map((c) => per(c.id)).filter((v) => v != null).sort((a, b) => a - b);
    const mine = per(cid), med = others.length ? others[Math.floor(others.length / 2)] : null;
    if (mine != null && med > 0 && mine < K.share * med) add('earner', 'decisions', mine < (K.share / 2) * med, 'Ships earn far less than rivals\'', `${r1(mine)} M$ of result per ship and year, against a median of ${r1(med)} M$ for the other leaders.`);
  }

  {
    // Le même modèle de navire, dans la même partie : ce qu'il gagne par an ici contre la médiane chez les autres
    // compagnies. Sépare la façon de faire travailler les navires (le plan, ses règles de voyage) du choix des coques.
    const K = CHECKS.sameHull, long = (s) => s.perYear != null && ((s.t1 ?? data.meta.end) - s.t0) >= K.years;
    const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
    const low = [];
    for (const type of new Set(data.ships.filter((s) => s.cid === cid).map((s) => s.type))) {
      const mine = data.ships.filter((s) => s.cid === cid && s.type === type && long(s)), theirs = data.ships.filter((s) => s.cid !== cid && s.type === type && long(s));
      if (mine.length < K.hulls || !theirs.length) continue;
      const m = med(mine.map((s) => s.perYear)), o = med(theirs.map((s) => s.perYear));
      if (o > 0 && m < K.share * o) low.push({ type, n: mine.length, m, o, k: new Set(theirs.map((s) => s.cid)).size });
    }
    if (low.length) add('sameHull', 'decisions', low.some((x) => x.m < 0), 'Same ships earn less than in rivals\' hands', low.map((x) => `${x.type}: ${r1(x.m)} M$ a year each (${x.n} hulls), against ${r1(x.o)} M$ at ${x.k} other compan${x.k > 1 ? 'ies' : 'y'}`).join('; ') + '.');
  }

  // ---------- Les occasions ----------
  {
    const K = CHECKS.window, miss = data.opps.filter((o) => (o.kind === 'buyable' || o.kind === 'breakable') && o.by === cid && !o.used && (o.t1 - o.t0) * 365 >= K.days);
    if (miss.length) add('window', 'opportunities', miss.some((o) => (o.t1 - o.t0) * 365 >= K.days * 3), 'Rival in reach, no move', miss.slice(0, 5).map((o) => `${name(o.target)} ${o.kind} for ${Math.round((o.t1 - o.t0) * 365)} days (year ${r1(o.t0)})`).join(', '), { y0: miss[0].t0, y1: miss.at(-1).t1 });
  }
  {
    const K = CHECKS.reaction, late = [];
    for (const e of data.threats) {
      if (e.type !== 'countdown' || e.by === cid || !C?.brain) continue;
      const end = e.t1 ?? data.meta.end, r = e.reactions?.[cid];
      const days = Math.round(((r ? r.y : end) - e.t0) * 365);
      if (days >= K.days) late.push({ e, days, r });
    }
    if (late.length) add('reaction', 'opportunities', late.some((x) => !x.r), 'Late or no answer to a rival countdown', late.slice(0, 4).map(({ e, days, r }) => `${name(e.by)} (${e.path}, year ${r1(e.t0)}): ${r ? `${r.how} after ${days} days` : `none in ${days} days`}`).join('; '), { y0: late[0].e.t0, y1: late.at(-1).e.t1 ?? data.meta.end });
  }
  const reachable = (kind) => data.opps.filter((o) => o.kind === kind && o.reach?.includes(cid));
  {
    const K = CHECKS.aid, aid = reachable('aid'), lost = aid.filter((o) => o.taken !== cid);
    if (months.some((m) => m.plan === 'reputation') && lost.length >= K.count) add('aid', 'opportunities', lost.length >= K.count * 2, 'Aid calls left to others', `${lost.length} of ${aid.length} aid calls in reach went to others or expired (${lost.filter((o) => o.taken != null).length} taken by a rival).`);
  }
  {
    const K = CHECKS.golden, g = reachable('golden'), lost = g.filter((o) => o.taken !== cid);
    if (lost.length >= K.count && lost.length / g.length >= K.share) add('golden', 'opportunities', false, 'Golden deals left', `${lost.length} of ${g.length} golden deals with a free ship in reach not taken (${lost.filter((o) => o.taken != null).length} by a rival).`);
  }
  {
    // Enregistrements d'avant la version 2 : la portée d'un appel d'offres n'y tenait compte ni du trajet ni du délai.
    const K = CHECKS.tenders, t = (data.meta.recorder ?? 1) >= 2 ? reachable('tender') : [], none = t.filter((o) => !(o.by?.[cid] > 0));
    // Tout plan (le propriétaire, 2026-12-20 : « free money with benefits, regardless of your victory goal »).
    if (none.length >= K.count) add('tenders', 'opportunities', false, 'City tenders skipped', `${none.length} of ${t.length} city tenders a free ship could have served in time: nothing delivered.`);
  }
  {
    const K = CHECKS.salon, skip = data.salons.filter((s) => (s.entries?.[cid] ?? 0) === 0);
    if (months.some((m) => m.plan === 'reputation') && skip.length >= K.count) add('salon', 'opportunities', false, 'Boat show skipped', `No ship entered in ${skip.length} of ${data.salons.length} boat shows (${skip.map((s) => s.year).join(', ')}).`);
  }
  return flags;
}

// Les trois notes d'une compagnie : en échec (un signal grave, ou trois), faible (au moins un), bon.
export function gradesOf(flags) {
  return Object.fromEntries(AREAS.map((a) => {
    const f = flags.filter((x) => x.area === a);
    return [a, f.some((x) => x.high) || f.length >= 3 ? 'failing' : f.length ? 'weak' : 'good'];
  }));
}

// Une partie entière : ses compagnies menées par un cerveau, leurs signaux et leurs notes.
export function analyseGame(data) {
  const out = {};
  for (const c of data.meta.companies) {
    if (!c.brain) continue;
    const flags = checkCompany(data, c.id);
    out[c.id] = { flags, grades: gradesOf(flags) };
  }
  return out;
}

// Les motifs d'une série de parties : pour chaque signal, combien de parties et de dirigeants, et par plan de départ.
export function patterns(games) {
  const rows = {};
  for (const g of games) for (const [cid, a] of Object.entries(g.analysis)) {
    const c = g.data.meta.companies.find((x) => x.id === Number(cid));
    for (const f of a.flags) {
      const r = (rows[f.code] ??= { code: f.code, area: f.area, title: f.title, games: new Set(), leaders: 0, high: 0, byPlan: {}, cases: [] });
      r.games.add(g.data.meta.seed);
      r.leaders++;
      if (f.high) r.high++;
      const plan = c.plan0 || c.plan || '—';
      r.byPlan[plan] = (r.byPlan[plan] || 0) + 1;
      r.cases.push({ seed: g.data.meta.seed, cid: c.id, who: c.who, facts: f.facts });
    }
  }
  return Object.values(rows).map((r) => ({ ...r, games: r.games.size })).sort((a, b) => b.leaders - a.leaders || b.high - a.high);
}
