// Victory run for one repo version: AI-only games stopped at the first victory, plus region stats when sim/seas.js exists.
// usage: node run.mjs <repo> <years> <seeds> <out.json>
import { existsSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
const [repo, Y, S, outFile] = process.argv.slice(2);
const years = Number(Y), seeds = S.split(',').map(Number);
const { makeContext } = await import(`${repo}/web/js/sim/context.js`);
const { newGame, tick } = await import(`${repo}/web/js/sim/game.js`);
const { VICTORY_KINDS, victoryProgress } = await import(`${repo}/web/js/sim/victory.js`);
const seas = existsSync(`${repo}/web/js/sim/seas.js`) ? await import(`${repo}/web/js/sim/seas.js`) : null;
const homes = 'rotterdam,singapour,houston,piree'.split(',');
const ctx = makeContext();
const out = [];
for (const seed of seeds) {
  const t0 = Date.now();
  const st = newGame({ seed, duration: 0, difficulty: 'normal', companies: homes.map((h) => ({ name: h, human: false, homePort: h })) }, ctx);
  const lean = st.companies.map((c) => c.ai?.leaning);
  const R = st.companies.map(() => ({ maxHeld: 0, maxAt: null, starts: 0, best: 0, since: null, held: [] }));
  let flips = 0, prevRulers = null, buyouts = [];
  for (let m = 0; m < years * 12 && !st.over; m++) {
    tick(st, ctx, 730);
    const y = st.t / (365 * 24);
    for (const c of st.companies) {
      const L = R[c.id];
      if (seas) {
        const n = c.bankrupt ? 0 : seas.seaHeld(st, c.id);
        L.held.push(n);
        if (n > L.maxHeld) { L.maxHeld = n; L.maxAt = +y.toFixed(1); }
      }
      const since = c.bankrupt ? null : c.domHold?.since ?? null;
      if (since != null && since !== L.since) L.starts++;
      L.since = since;
      if (since != null) L.best = Math.max(L.best, (st.t - since) / 24);
      if (c.absorbed && !buyouts.some((b) => b.id === c.id)) buyouts.push({ id: c.id, who: lean[c.id], y: +y.toFixed(1) });
    }
    if (seas) {
      const cur = (st.seaRulers || []).slice();
      if (prevRulers) flips += cur.filter((r, i) => r !== prevRulers[i]).length;
      prevRulers = cur;
    }
  }
  const win = st.over?.kind ? { kind: st.over.kind, y: +(st.over.t / (365 * 24)).toFixed(2), leaning: lean[st.over.winner] } : null;
  const prog = {};
  for (const k of VICTORY_KINDS) for (const c of st.companies) {
    if (c.bankrupt) continue;
    const f = victoryProgress(st, c, k).frac;
    if (!prog[k] || f > prog[k].f) prog[k] = { f: +f.toFixed(2), who: lean[c.id] };
  }
  const regionNews = seas ? st.news.filter((n) => / en devient le maître | n'en est plus le maître\./.test(n.text)).length : null;
  const shares = seas ? st.companies.map((c) => seas.seaHeld(st, c.id)) : null;
  const rec = { seed, win, lean, prog, buyouts, flipsMonthly: flips, regionNewsKept: regionNews, endHeld: shares,
    regions: R.map((L, i) => ({ who: lean[i], maxHeld: L.maxHeld, maxAt: L.maxAt, clockStarts: L.starts, longestHoldMonths: Math.round(L.best / 30), heldByYear: L.held.filter((_, k) => k % 12 === 11) })),
    secs: Math.round((Date.now() - t0) / 1000) };
  out.push(rec);
  console.log(JSON.stringify({ seed, win, secs: rec.secs, regions: rec.regions.map((r) => `${r.who}:${r.maxHeld}@${r.maxAt}/${r.clockStarts}c/${r.longestHoldMonths}m`).join(' '), buyouts }));
  writeFileSync(outFile, JSON.stringify(out, null, 1));
}
