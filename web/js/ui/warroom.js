// QG stratégique (« War room » en anglais ; sim/warroom.js) : l'onglet où l'on dérange le plan des autres. Sur la carte de
// chaque concurrent, les cinq coups (quatre visent chacun un chemin de victoire, le cinquième son argent), la voie
// (officiel ou sous la table), les ressources payées (une, deux ou trois sortes : ×1, ×1,5, ×2), une associée, et ce que
// le coup fera, annoncé avant de payer (règle n° 1). En tête de l'onglet : ce qui vous vise et vos défenses d'un an.
// Dans les notifications importantes : ce qui vous vise (avec la preuve à refaire), vos coups en cours.
import * as W from '../sim/warroom.js';
import { rivalsOf, companyName } from '../sim/core.js';
import { HOURS_PER_DAY } from '../sim/util.js';
import { VICTORY_INFO } from '../sim/victory.js';
import { RECORDS } from '../sim/honours.js';
import { EMBARGOED } from '../data/sanctions.js';
import { h, money, date, pctOf, dec, confirmBox, toast } from './dom.js';
import { justWarn } from './risk.js';

const RIVALS = { panel: 'victory', id: 'domination', tab: 'concurrents' }; // l'onglet du QG stratégique
const mult = (level) => `×${dec(W.WAR.mult[level] || 0, level === 2 ? 1 : 0)}`;
const routeName = (route) => (route === 'official' ? 'officiel' : 'sous la table');
// Qui joue ce coup, quand on le sait : un nom, ou deux (une associée).
function whoOf(state, m) {
  const [a, b] = W.payersOf(m).map((id) => companyName(state, id));
  return b ? `${a} et ${b}` : a;
}
const flagName = (f) => EMBARGOED[f]?.name || f;

// ---------- Où en est un coup (pour l'attaquant comme pour la cible) ----------
function moveState(state, m) {
  const tg = state.companies[m.target], M = W.MOVES[m.move];
  if (!m.level) return 'Arrêté net par sa défense.';
  if (m.move === 'contester') {
    const p = W.proofProgress(state, tg, m.record);
    return p ? `Enquête sur « ${RECORDS[m.record]?.name || m.record} » · preuve : ${p.text}.` : `Enquête sur « ${RECORDS[m.record]?.name || m.record} » levée.`;
  }
  if (m.move === 'doute') return tg.doubt?.t === m.t ? `${m.route === 'official' ? 'Confiance' : 'Vertu'} −${m.points} ; sa tenue à 100 attend son retour.` : `${m.route === 'official' ? 'Confiance' : 'Vertu'} −${m.points}.`;
  if (m.move === 'barrer') return `−${tg.voteMalus?.pts ?? 0} points au vote de sa prochaine offre, jusqu'au ${date(m.until, true)}.`;
  if (m.move === 'contact') {
    const left = (tg.contactDebt || []).filter((d) => d.id === m.id);
    return left.length ? `Étoile à regagner : ${left.map((d) => `✮${d.back} ${flagName(d.flag)}`).join(', ')}.` : 'Étoiles regagnées.';
  }
  return `${money(m.dealt || 0)} perdus sur ≈ ${money(m.loss || 0)} · ${M.name.toLowerCase()} jusqu'au ${date(m.until, true)}.`;
}

// ---------- En tête de l'onglet : ce qui vous vise, vos défenses ----------
export function warHead(app) {
  const { state } = app, me = state.companies[app.ui.activeCompany];
  const out = [];
  const against = W.movesAgainst(state, me.id);
  if (against.length) {
    out.push(h('div.camp.war-against', [
      h('div.camp-head', [h('b', 'Contre vous'), h('span.muted', 'Ce qui vous vise, et ce qu\'il faut faire.')]),
      ...against.map((m) => h('div.camp-run.war-hit', [
        h('div.camp-run-top', [h('span', W.MOVES[m.move].icon), h('b', W.MOVES[m.move].name), h('span.muted', `${routeName(m.route)} · ${mult(m.level)}`), h('span.grow'),
          m.known.includes(me.id) ? h('span', ['par ', h('span', { 'data-no-tr': '' }, whoOf(state, m))]) : h('span.muted', 'qui ? un informateur le dit')]),
        h('div.camp-hit', moveState(state, m)),
      ])),
    ]));
  }
  const price = W.defencePrice(state, me.id);
  out.push(h('div.camp.war-defences', [
    h('div.camp-head', [h('b', 'Vos défenses'), h('span.muted', `Un an chacune, ${money(price)} (${pctOf(W.WAR.defence)} de votre valeur nette). Un coup qu'elle couvre descend d'un cran ; elles ne s'additionnent pas.`)]),
    h('div.camp-fronts', W.DEFENCE_IDS.map((id) => {
      const D = W.DEFENCES[id], on = W.defenceOn(state, me, id), why = W.defenceCheck(state, me.id, id);
      return h('div.camp-front.war-def', { class: on ? 'on' : null }, [
        h('b', [h('span.camp-ic', D.icon), ' ', D.name]), h('div', D.line),
        on ? h('div.small', `En place jusqu'au ${date(me.defences[id], true)}.`)
          : h('button.btn.small', { disabled: !!why, title: why || null, onclick: async () => {
            if (!(await confirmBox(`${D.name} pour un an ?`, `${D.line} Jusqu'au ${date(state.t + W.WAR.defenceDays * HOURS_PER_DAY, true)}.`, `Payer · ${money(price)}`))) return;
            const r = app.act(() => W.buyDefence(state, me.id, id), { sound: 'pay' });
            if (r?.ok) toast(`${D.name} : en place jusqu'au ${date(r.until, true)}.`, { timeout: 4000 });
          } }, `Prendre · ${money(price)}`),
      ]);
    })),
  ]));
  return out;
}

// ---------- Sur la carte d'un concurrent : les cinq coups ----------
const picks = new Map(); // choix en cours par concurrent (coup, voie, ressources, associée, record) : gardés au redessin
function pickOf(state, me, c) {
  let k = picks.get(c.id);
  if (!k) picks.set(c.id, k = { move: W.MOVE_OF[W.bestPath(state, c).kind] || 'frapper', route: 'official', kinds: [], picks: {}, partner: null, record: null });
  const list = W.MOVES[k.move][k.route];
  k.kinds = k.kinds.filter((id) => list.includes(id) && !(k.partner != null && id === 'argent'));
  if (k.partner != null && !list.includes('argent')) k.partner = null;
  if (k.move === 'contester') { const ids = W.contestable(state, c); if (!ids.includes(k.record)) k.record = ids[0] || null; }
  return k;
}
export function warBox(app, c) {
  const { state } = app, me = state.companies[app.ui.activeCompany];
  const k = pickOf(state, me, c);
  const redraw = () => app.refresh();
  const mine = W.movesBy(state, me.id).filter((m) => m.target === c.id);
  const best = W.bestPath(state, c);
  // Les cinq coups : le chemin visé, où il en est, et pourquoi pas aujourd'hui.
  const tiles = Object.keys(W.MOVES).map((id) => {
    const M = W.MOVES[id], on = k.move === id, why = W.moveWhy(state, me.id, c.id, id);
    const aim = M.path ? `${VICTORY_INFO[M.path].icon} ${VICTORY_INFO[M.path].name} · ${pctOf(W.pathFrac(state, c, M.path))}` : 'Tous les chemins : son argent';
    return h('button.camp-front.war-move', { type: 'button', class: [on ? 'on' : '', M.path && M.path === best.kind ? 'aim' : ''].join(' ').trim() || null,
      'aria-pressed': on ? 'true' : 'false', title: why || M.line, onclick: () => { k.move = id; redraw(); } },
    [h('b', [h('span.camp-ic', M.icon), ' ', M.name]), h('div', aim), why ? h('div.war-why', why) : null, on ? h('span.camp-check', '✓') : null]);
  });
  const M = W.MOVES[k.move], list = M[k.route];
  const routes = Object.keys(W.ROUTES).map((r) => h('button.camp-step', { type: 'button', class: k.route === r ? 'on' : null, 'aria-pressed': k.route === r ? 'true' : 'false',
    title: r === 'official' ? 'Public : votre nom dessus, payé en standing. Pas de fuite, pas un coup bas.'
      : `Une rumeur, sans votre nom ; ${pctOf(W.WAR.leak)} de fuite (vertu −${W.WAR.leakVirtue}, amende de la moitié de l'argent payé), sauf contre la liste noire.`,
    onclick: () => { k.route = r; redraw(); } }, [k.route === r ? h('span.camp-check', '✓') : null, h('span', W.ROUTES[r])]));
  const price = W.warPrice(state, c.id);
  // Les ressources de ce coup par cette voie : cochées, avec leur choix (navire, honneur, ville) et leur coût.
  const res = list.map((id) => {
    const R = W.RES[id], on = k.kinds.includes(id), byPartner = k.partner != null && id === 'argent';
    const why = byPartner ? null : W.resWhy(state, me, id, price);
    const ch = W.resChoices(state, me, id);
    const pick = ch?.length ? (ch.some((o) => o.v === k.picks[id]) ? k.picks[id] : ch[0].v) : null;
    const sel = ch?.length > 1 && on ? h('select.war-pick', { onchange: (e) => { const o = ch[e.target.selectedIndex]; k.picks[id] = o.v; redraw(); } },
      ch.map((o) => h('option', { selected: o.v === pick ? true : null }, o.label))) : null;
    return h('div.war-res', { class: byPartner ? 'partner' : null }, [
      h('button.camp-step', { type: 'button', class: on || byPartner ? 'on' : null, disabled: !!why || byPartner, 'aria-pressed': on ? 'true' : 'false', title: why || null,
        onclick: () => { if (on) k.kinds = k.kinds.filter((x) => x !== id); else if (k.kinds.length + (k.partner != null ? 1 : 0) < 3) k.kinds.push(id); redraw(); } },
      [on || byPartner ? h('span.camp-check', '✓') : null, h('span', R.icon), h('span', R.name)]),
      h('span.small', { class: why ? 'muted' : null }, byPartner ? `payé par ${companyName(state, k.partner)}` : why || W.resCost(state, me, id, price, pick)),
      sel,
    ]);
  });
  // Une associée (une compagnie de l'ordinateur) paie l'argent : une sorte de plus.
  const others = rivalsOf(state, me.id).filter((o) => o.id !== c.id && !o.human);
  const partner = list.includes('argent') && others.length ? h('div.war-partner', [
    h('span.camp-lbl', 'Avec une associée (elle paie l\'argent)'),
    h('select', { onchange: (e) => { k.partner = e.target.value === '' ? null : Number(e.target.value); if (k.partner != null) k.kinds = k.kinds.filter((x) => x !== 'argent').slice(0, 2); redraw(); } }, [
      h('option', { value: '', selected: k.partner == null ? true : null }, 'Personne'),
      ...others.map((o) => h('option', { value: String(o.id), selected: k.partner === o.id ? true : null }, o.name)),
    ]),
    k.partner != null ? h('span.small', { class: W.partnerAnswer(state, k.partner, c.id, me.id, k.move).ok ? 'good' : 'warn-text' }, W.partnerAnswer(state, k.partner, c.id, me.id, k.move).why) : null,
  ]) : null;
  const plan = { target: c.id, move: k.move, route: k.route, kinds: [...k.kinds], picks: { ...k.picks }, partner: k.partner, record: k.record };
  for (const id of plan.kinds) { const ch = W.resChoices(state, me, id); if (ch?.length && !ch.some((o) => o.v === plan.picks[id])) plan.picks[id] = ch[0].v; }
  const f = W.warForecast(state, me.id, plan);
  const why = W.warCheck(state, me.id, plan);
  const ladder = [1, 2, 3].map((n) => h('span.camp-step.war-lvl', { class: f.level === n ? 'on' : null }, [h('span', ['1 sorte', '2 sortes', '3 sortes'][n - 1]), h('small', mult(n))]));
  const records = k.move === 'contester' && W.contestable(state, c).length > 1 ? h('select', { onchange: (e) => { k.record = W.contestable(state, c)[e.target.selectedIndex]; redraw(); } },
    W.contestable(state, c).map((id) => h('option', { selected: id === k.record ? true : null }, RECORDS[id].name))) : null;
  const risk = k.route === 'official' ? `Public : ${c.name} saura que c'est vous.`
    : f.clean ? 'Liste noire : pas de fuite, pas un coup bas.'
    : `${pctOf(f.leak)} de fuite : vertu −${W.WAR.leakVirtue}${f.fine ? `, amende de ${money(f.fine)}` : ''}, et ${c.name} saura.`;
  return h('div.camp.war', [
    h('div.camp-head', [h('b', `QG stratégique · contre ${c.name}`), h('span.muted', 'Un coup par levier, un même coup tous les six mois. Une, deux ou trois sortes de ressources : ×1, ×1,5, ×2.')]),
    ...mine.map((m) => h('div.camp-run', [
      h('div.camp-run-top', [h('span', W.MOVES[m.move].icon), h('b', `${W.MOVES[m.move].name} · en cours`), h('span.muted', `${routeName(m.route)} · ${mult(m.level)}`)]),
      h('div.camp-hit', moveState(state, m)),
      ...(m.hits || []).filter((x) => x.v).map((x) => h('div.camp-hit', [h('span.muted', date(x.t, true)), ' · ', h('span', x.text)])),
    ])),
    h('div.camp-fronts.war-moves', tiles),
    h('div.small.muted', M.line),
    h('div.camp-lbl', 'Par quelle voie'),
    h('div.camp-steps', routes),
    h('div.camp-lbl', 'Ce que vous payez'),
    h('div.war-res-list', res),
    partner,
    h('div.camp-steps', ladder),
    f.shield ? h('div.small.warn-text', `Sa défense « ${W.DEFENCES[f.shield].name} » : un cran de moins.`) : null,
    records,
    h('div.camp-go', [
      h('div.grow', [
        h('div', [h('span', 'Effet : '), h('b.camp-amt', W.effectText(state, f, k.move, c))]),
        h('div.small.muted', risk),
        why ? h('div.small.warn-text', why) : null,
      ]),
      h('button.btn.small.primary', { disabled: !!why || !f.level, onclick: () => launch(app, c, plan, f) }, f.cash ? `Lancer · ${money(f.cash)}` : 'Lancer'),
    ]),
  ]);
}
async function launch(app, c, plan, f) {
  const { state } = app, me = state.companies[app.ui.activeCompany], M = W.MOVES[plan.move];
  const costs = plan.kinds.map((id) => W.resCost(state, me, id, f.price, plan.picks[id]));
  if (plan.partner != null) costs.push(`${companyName(state, plan.partner)} paie ${money(f.price)}`);
  const ok = await confirmBox(`« ${M.name} » contre ${c.name} ?`, h('div', [
    h('p', W.effectText(state, f, plan.move, c)),
    h('p', `Vous payez : ${costs.join(' ; ')}.`),
    h('p.small.muted', plan.route === 'official' ? `Public : ${c.name} saura que c'est vous, et la presse en parlera.` : `${c.name} entendra une rumeur, sans votre nom, avec ce qui la frappe.`),
    f.clean ? null : justWarn(me), // un coup sous la table hors liste noire est un coup bas
  ]), f.cash ? `Lancer · ${money(f.cash)}` : 'Lancer', { dark: plan.route === 'under' });
  if (!ok) return;
  const r = app.act(() => app.withRng((rng) => W.launchWar(state, rng, me.id, plan)), { sound: 'pay' });
  if (r?.ok) { picks.delete(c.id); toast(`« ${M.name} » est lancé contre ${c.name}.`, { timeout: 4000 }); }
}

// ---------- Notifications importantes ----------
export function warAlerts(state, cid, add) {
  for (const m of W.movesAgainst(state, cid)) {
    const M = W.MOVES[m.move], who = m.known.includes(cid) ? whoOf(state, m) : null;
    const freeze = ['contester', 'contact'].includes(m.move) || (m.move === 'doute' && state.companies[cid].doubt?.t === m.t);
    add(freeze ? 'urgent' : 'watch', M.icon, `${who ? `${who} : « ${M.name} » contre vous.` : `Rumeur : « ${M.name} » contre vous (un informateur peut dire qui).`} ${moveState(state, m)}`, RIVALS,
      [who || 'Rumeur', `${M.name.toLowerCase()} · ${moveState(state, m)}`]);
  }
  for (const m of W.movesBy(state, cid)) {
    const M = W.MOVES[m.move], tg = companyName(state, m.target);
    add('info', M.icon, `Votre coup « ${M.name} » contre ${tg} : ${moveState(state, m)}`, RIVALS, [`${M.name} · ${tg}`, moveState(state, m)]);
  }
}
// Ce que l'informateur dit des coups contre vous (ui/plots.js showIntel).
export const intelRow = (state, m) => h('div.row', [h('span.grow', [W.MOVES[m.move].icon, ' ', h('span', `« ${W.MOVES[m.move].name} » contre vous, ${routeName(m.route)}. Derrière : ${whoOf(state, m)}.`)])]);
// Sur la carte d'un honneur (ui/victory.js) : mis en gage (son avantage coupé jusqu'à une date), ou un record de la
// compagnie sous enquête (la preuve, où elle en est).
export function honourWarLine(state, c, kind, id) {
  const until = W.pawnedUntil(c, kind, id);
  const pawn = until != null && until > state.t ? h('div.small.warn-text', `En gage (QG stratégique) jusqu'au ${date(until, true)} : avantage coupé, il compte toujours.`) : null;
  const k = kind === 'record' ? c.contests?.[id] : null;
  const p = k && !k.done ? W.proofProgress(state, c, id, k) : null;
  const inquiry = p ? h('div.small.warn-text', `Enquête de ${companyName(state, k.by)} : votre compte à rebours attend la preuve · ${p.text}.`)
    : k?.done ? h('div.small.good', 'Preuve faite : ce record ne peut plus être contesté tant que vous le tenez.') : null;
  return [pawn, inquiry];
}
