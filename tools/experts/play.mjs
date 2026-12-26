// Joueurs experts : une partie, heure par heure, avec un ou quatre experts assis à la place d'un joueur.
// Outil d'équilibrage (pas en CI). Guide : docs/balance/experts.md.
//
//   node tools/experts/play.mjs --path domination|reputation|legend|shadow|all|leaders [--seed 1] [--years 14]
//        [--versus legend,shadow [--swap]] [--rotate] [--human-bids] [--home port] [--new] [--difficulty normal] [--log] [--play-on] [--dump 1.5,3] [--out f.json] [--record f.json]
//
// --path X       : l'expert X contre trois IA, une par autre penchant (les mêmes ports d'attache que les tournois) ;
// --path all     : les quatre experts entre eux, sans IA ;
// --path leaders : les quatre dirigeants de l'ordinateur entre eux (data/leaders.js), comme dans une partie : leur plan
//                  tiré au sort, leurs ratés (Normal), leurs changements de cap (sim/leaders.js).
// --versus A,B   : pour deux victoires, le premier expert et le nouveau à la même table (quatre sièges, aucun raté) ; --swap
//                  échange l'ancien et le nouveau (port d'attache et ordre à la table) : jouer les deux efface l'avantage du siège.
// --new      : les nouveaux experts (sim/brains/planner.js et ses routes, rivaux des niveaux Difficile et Très difficile)
//              à la place des anciens, sans raté.
// --difficulty : le niveau de la partie (sim/game.js DIFFICULTIES) ; avec --path leaders, il choisit les cerveaux et leurs ratés.
// --rotate   : avec --path all, l'ordre à la table (qui joue le premier chaque heure) tourne avec la graine, les ports d'attache
//              toutes les quatre graines.
// --human-bids : une offre de rachat visant un expert suit la règle d'une compagnie humaine (30 jours, et le délai de six mois
//              qu'il peut demander). Sans lui, avec --path all et --versus, ses actionnaires votent au bout d'une semaine sans délai,
//              comme ceux d'un concurrent de l'ordinateur : c'est ce que rencontre un joueur. Jusqu'au 2026-12-25, les parties
//              suivaient la règle humaine, et 21 offres sur 33 du seul maître à bord s'arrêtaient avant le vote.
// --log      : chaque décision importante de l'expert (achats, rachats, affaires noires, coups du QG stratégique…) au fil de la partie.
// --dump     : la flotte de chaque expert, navire par navire, aux années données (débogage).
// --play-on  : après une victoire, la partie continue sans ce chemin (comme les tournois) jusqu'à --years.
// --record   : le relevé de la partie pour le rapport d'analyse (tools/analysis/recorder.mjs, guide docs/testing/analysis.md) :
//              trajectoires mois par mois, décisions, promesses, occasions ; il ne change rien à la partie.
import { writeFileSync } from 'node:fs';
import { makeContext } from '../../web/js/sim/context.js';
import { newGame, tick } from '../../web/js/sim/game.js';
import { netWorth, shipsOf, levelOf } from '../../web/js/sim/core.js';
import { VICTORY_KINDS, victoryProgress } from '../../web/js/sim/victory.js';
import { orderOf } from '../../web/js/sim/order.js';
import { RECORDS, recordHolder, hon, DEED_IDS } from '../../web/js/sim/honours.js';
import { LEADER_ROSTER, LEADER_IDS } from '../../web/js/data/leaders.js';
// Les cerveaux vivent dans le jeu (web/js/sim/brains/) : les dirigeants de l'ordinateur jouent avec les mêmes.
import { Expert, D, YEAR } from '../../web/js/sim/brains/base.js';
import { domination } from '../../web/js/sim/brains/domination.js';
import { reputation } from '../../web/js/sim/brains/reputation.js';
import { legend } from '../../web/js/sim/brains/legend.js';
import { shadow } from '../../web/js/sim/brains/shadow.js';
import { Planner } from '../../web/js/sim/brains/planner.js';
import { ROADS } from '../../web/js/sim/brains/roads/index.js';
import { TAKEOVER } from '../../web/js/sim/takeover.js';
import { attachRecorder } from '../analysis/recorder.mjs';

const fresh = process.argv.includes('--new');
const FIRST = { domination, reputation, legend, shadow }, BRAINS = fresh ? ROADS : FIRST;
const LEANING = { domination: 'conquerant', reputation: 'vertueux', legend: 'batisseur', shadow: 'ombre' };
// Ports d'attache des IA en face (ceux des tournois du 2026-12-09) : place financière, ville verte, port de l'ombre ; le
// bâtisseur à Gdańsk (chantier national).
const AI_HOME = { domination: 'houston', reputation: 'vancouver', legend: 'gdansk', shadow: 'puerto_la_cruz' };

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const flag = (k) => process.argv.includes(k);
const path = arg('--path', 'all'), seed = +arg('--seed', 1), years = +arg('--years', 14), out = arg('--out', null), recordTo = arg('--record', null);
const log = flag('--log') ? (s) => console.log(s) : null, playOn = flag('--play-on');
const dumps = (arg('--dump', '') || '').split(',').filter(Boolean).map((y) => Math.round(+y * 365) * 24);
if (path !== 'all' && path !== 'leaders' && !BRAINS[path]) { console.error(`--path : ${Object.keys(BRAINS).join(', ')}, all ou leaders`); process.exit(1); }
const leaders = path === 'leaders';

const table = Object.keys(BRAINS), first = flag('--rotate') ? seed % table.length : 0;
const experts = leaders ? [] : path === 'all' ? [...table.slice(first), ...table.slice(0, first)] : [path];
const versus = arg('--versus', '').split(',').filter(Boolean);
if (versus.some((k) => !FIRST[k])) { console.error(`--versus : deux victoires parmi ${Object.keys(FIRST).join(', ')}`); process.exit(1); }
// Deux ports de la même liste par victoire ; la légende n'en a qu'un (Hambourg) : Gdańsk pour l'autre siège.
const pairOf = (k) => { const H = FIRST[k].homes.length > 1 ? FIRST[k].homes : [...FIRST[k].homes, 'gdansk'], n = H.length; return [H[seed % n], H[(seed + 1) % n]]; };
const homeOf = (k, i) => (path !== 'all' && arg('--home', null)) || BRAINS[k].homes[(flag('--rotate') ? Math.floor(seed / table.length) : seed + i) % BRAINS[k].homes.length]; // --rotate : port et ordre ne tournent pas ensemble
const seats = versus.length ? versus.flatMap((k) => pairOf(k).map((homePort, i) => { const first = (i === 1) !== flag('--swap'); return { name: `${first ? 'Ancien' : 'Nouveau'} ${k}`, human: true, homePort, expert: k, first }; }))
  : leaders ? LEADER_IDS.map((id) => ({ name: LEADER_ROSTER[id].company, human: false, homePort: LEADER_ROSTER[id].home, leader: id }))
  : path === 'all'
  ? experts.map((k, i) => ({ name: `Expert ${k}`, human: true, homePort: homeOf(k, i), expert: k }))
  : [{ name: `Expert ${path}`, human: true, homePort: homeOf(path, 0), expert: path },
    ...Object.keys(BRAINS).filter((k) => k !== path).map((k) => ({ name: `IA ${LEANING[k]}`, human: false, homePort: AI_HOME[k], leaning: LEANING[k] }))];
// Deux experts au même port : le second prend le port suivant de sa liste.
if (path === 'all' && !versus.length) seats.forEach((s, i) => { const H = BRAINS[s.expert].homes; for (let k = 0; k < H.length && seats.some((o, j) => j < i && o.homePort === s.homePort); k++) s.homePort = H[(H.indexOf(s.homePort) + 1) % H.length]; });
// Deux sièges au même port : l'IA prend le port d'attache suivant de la liste de l'expert concerné.
for (const s of seats) if (seats.some((o) => o !== s && o.homePort === s.homePort) && !s.human) s.homePort = 'busan';

const ctx = makeContext();
const st = newGame({ seed, duration: 0, difficulty: arg('--difficulty', 'normal'), victories: Object.fromEntries(VICTORY_KINDS.map((k) => [k, true])),
  companies: seats.map(({ name, human, homePort, leaning, leader }) => ({ name, human, homePort, leaning, leader })) }, ctx);
// Les dirigeants : leur plan de départ et chaque changement de cap.
const plans = st.companies.map((c) => c.ai?.leader?.plan ?? null), turns = [];
if (leaders) console.log(`plans : ${st.companies.map((c) => `${c.name} ${plans[c.id]}`).join(' · ')}`);
const xs = seats.map((s, i) => {
  if (!s.expert) return null;
  const old = versus.length ? s.first : !fresh;
  return new (old ? Expert : Planner)(st, ctx, i, (old ? FIRST : ROADS)[s.expert], { log, report: true });
}).filter(Boolean);
const rec = recordTo ? attachRecorder(st, ctx, { experts: xs, meta: { seed, path, years } }) : null;

// Les offres visant un expert, votées comme celles d'un concurrent de l'ordinateur (--human-bids : comme un joueur).
const rivalBids = (versus.length > 0 || path === 'all') && !flag('--human-bids');
function asRivals() {
  for (const b of st.bids || []) if (b.status === 'pending' && !b.asked) { b.asked = true; b.until = b.t + TAKEOVER.voteDays * D; }
}

const t0 = Date.now(), wins = [];
const yr = (t) => +(t / YEAR).toFixed(2);
let dayNotes = [];
while (st.t < years * YEAR) {
  const notes = tick(st, ctx, 1);
  dayNotes.push(...notes);
  for (const x of xs) x.hour(notes);
  if (st.t % D === 0) {
    for (const x of xs) x.day(dayNotes);
    if (rivalBids) asRivals();
    rec?.day();
    for (const c of st.companies) if (c.ai?.leader && c.ai.leader.plan !== plans[c.id]) {
      turns.push({ y: yr(st.t), who: c.name, from: plans[c.id], to: c.ai.leader.plan });
      console.log(`>>> ${c.name} change de cap à ${yr(st.t)} ans : ${plans[c.id]} → ${c.ai.leader.plan}`);
      plans[c.id] = c.ai.leader.plan;
    }
    dayNotes = [];
    if (st.t % (365 * D) === 0) console.log(status());
    if (dumps.includes(st.t)) for (const x of xs) console.log(`— flotte à ${yr(st.t)} ans\n${x.fleet()}`);
  }
  if (st.over) {
    if (!st.over.kind) break;
    const w = st.companies[st.over.winner];
    wins.push({ kind: st.over.kind, y: yr(st.over.t ?? st.t), winner: w.name });
    console.log(`*** VICTOIRE ${st.over.kind} : ${w.name} à ${yr(st.over.t ?? st.t)} ans`);
    const open = VICTORY_KINDS.filter((k) => st.settings.victories[k] && k !== st.over.kind);
    if (!playOn || !open.length || st.companies.filter((c) => !c.bankrupt).length < 2) break;
    st.settings.victories[st.over.kind] = false;
    st.over = null; st.victoryClaimed = null;
  }
}

function status() {
  const lines = [`— année ${yr(st.t)} · ordre des mers ${Math.round(orderOf(st))} · ${((Date.now() - t0) / 1000).toFixed(0)} s`];
  for (const c of st.companies) {
    if (c.bankrupt) { lines.push(`  ${c.name.padEnd(18)} ${c.absorbed ? 'rachetée' : 'en faillite'}`); continue; }
    const prog = VICTORY_KINDS.map((k) => `${k.slice(0, 3)} ${String(Math.round(victoryProgress(st, c, k).frac * 100)).padStart(3)}%`).join(' ');
    lines.push(`  ${(c.name + (c.ai?.leader ? ` [${c.ai.leader.plan.slice(0, 3)}]` : '')).padEnd(24)} ${(netWorth(st, c.id) / 1e6).toFixed(0).padStart(5)} M$ · ${String(shipsOf(st, c.id).length).padStart(2)} navires · niv ${levelOf(c) + 1} · conf ${Math.round(c.confidence)} vertu ${Math.round(c.virtue)}${c.blacklisted ? ' · LISTE NOIRE' : ''} · ${prog}`);
  }
  return lines.join('\n');
}
console.log(status());
// Records et hauts faits à la fin : qui tient quoi (valeur, part solide), ce que chacun a.
const recs = Object.keys(RECORDS).map((id) => { const r = recordHolder(st, id); return r ? `${id} ${st.companies[r.holder]?.name} ${Math.round(r.value)}` : `${id} —`; });
console.log(`records : ${recs.join(' · ')}`);
for (const c of st.companies) if (!c.bankrupt) console.log(`  ${c.name} : hauts faits ${Object.keys(hon(c).deeds || {}).join(', ') || '—'} · records ${Object.keys(RECORDS).map((id) => `${id} ${Math.round(RECORDS[id].value(st, c))}`).join(', ')}`);
console.log(wins.length ? wins.map((w) => `victoire ${w.kind} : ${w.winner} (${w.y} ans)`).join('\n') : 'aucune victoire');
for (const x of xs) console.log(`${x.brain.id} : étapes ${JSON.stringify(x.marks)} · ouragans contournés ${x.storms.avoid}, traversés ${x.storms.cross}`);
if (out) {
  writeFileSync(out, JSON.stringify({ seed, path, years, wins, turns, versus, seats: seats.map(({ name, homePort, expert, leaning, leader }) => ({ name, homePort, expert, leaning, leader })),
    experts: xs.map((x) => ({ id: x.brain.id, marks: x.marks, storms: x.storms, sheet: x.sheet, events: x.events, sales: x.sales })) }, null, 1));
  console.log(`écrit : ${out}`);
}
if (rec) {
  writeFileSync(recordTo, JSON.stringify(rec.finish({ wins, turns })));
  console.log(`relevé : ${recordTo}`);
}
