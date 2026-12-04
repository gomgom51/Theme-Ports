// Trace des victoires : la même partie que tests/victories.test.mjs (quatre IA, une par tempérament, arrêtée à la
// première victoire), avec un relevé aux années 6, 8, 10 et 12 et à la fin : progrès de chaque chemin pour chaque
// compagnie (et ce qui manque), hauts faits, records détenus et meilleure valeur de chacune pour chaque record.
// Sert à savoir ce qui retient chaque chemin (passe d'équilibrage finale ou diagnostic), pas lancé en CI.
// usage : node tools/balance/victory-trace.mjs --root <dossier du jeu> --seed 7 --years 14 [--out f.json]
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const root = resolve(arg('root', '.'));
const seed = Number(arg('seed', 1));
const years = Number(arg('years', 14));
const out = arg('out', null);
const mod = (p) => import(pathToFileURL(resolve(root, 'web/js', p)).href);

const { makeContext } = await mod('sim/context.js');
const { newGame, tick } = await mod('sim/game.js');
const { netWorth, repCap, levelOf, infamyTotal } = await mod('sim/core.js');
const { VICTORY_KINDS, victoryProgress } = await mod('sim/victory.js');
const H = await mod('sim/honours.js');

// Mêmes ports et réglages que tests/victories.test.mjs
const homes = (process.env.HOMES || 'rotterdam,singapour,houston,piree').split(',');
const ctx = makeContext();
const st = newGame({ seed, duration: 0, difficulty: 'normal', companies: homes.map((h) => ({ name: h, human: false, homePort: h })) }, ctx);

const flat = (t) => (Array.isArray(t) ? t.filter((x) => x != null).join('') : String(t ?? ''));
const r1 = (v) => Math.round(v * 10) / 10;
const tenders = new Set();
function snapshot() {
  const recordBest = (book, ids) => Object.fromEntries(ids.map((id) => {
    const R = book[id], holder = H.recordHolder(st, id, book === H.EVIL ? 'evil' : 'record');
    return [id, { min: R.min(), binary: !!R.binary, holder: holder ? st.companies[holder.holder]?.ai?.leaning : null,
      values: Object.fromEntries(st.companies.map((c) => [c.ai?.leaning, c.bankrupt ? null : R.value(st, c)])) }];
  }));
  return {
    year: r1(st.t / (365 * 24)),
    tenders: tenders.size,
    companies: st.companies.map((c) => ({
      leaning: c.ai?.leaning, style: c.ai?.style, bankrupt: !!c.bankrupt, absorbed: !!c.absorbed, blacklisted: !!c.blacklisted,
      level: levelOf(c), worth: Math.round(netWorth(st, c.id)), ships: st.ships.filter((s) => s.owner === c.id).length,
      reputation: r1(c.reputation), confidence: r1(c.confidence ?? c.reputation), virtue: r1(c.virtue ?? c.reputation),
      cap: r1(repCap(c)), infamy: r1(infamyTotal(c)), deeds: Object.keys(c.hon?.deeds || {}),
      records: H.recordsHeld(st, c.id), evil: H.recordsHeld(st, c.id, 'evil'),
      paths: Object.fromEntries(VICTORY_KINDS.map((k) => { const p = victoryProgress(st, c, k); return [k, { frac: r1(p.frac * 100), parts: p.parts.map((q) => `${q.label} ${Math.round(q.frac * 100)} % (${flat(q.text)})`) }]; })),
    })),
    records: recordBest(H.RECORDS, H.RECORD_IDS),
    evil: recordBest(H.EVIL, H.EVIL_IDS),
  };
}

const snaps = [];
const at = new Set([71, 95, 119, 143]);
for (let m = 0; m < years * 12 && !st.over; m++) {
  tick(st, ctx, 730);
  for (const t of st.tenders || []) tenders.add(t.id ?? `${t.port}/${t.good}/${t.until}`);
  if (at.has(m)) snaps.push(snapshot());
}
snaps.push({ ...snapshot(), end: true });
const win = st.over?.kind ? { kind: st.over.kind, years: r1(st.over.t / (365 * 24)), leaning: st.companies[st.over.winner].ai?.leaning } : null;
const res = { seed, years, homes, win, snaps };
if (out) writeFileSync(out, JSON.stringify(res));
else console.log(JSON.stringify(res));
