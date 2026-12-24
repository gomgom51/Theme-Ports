// QG stratégique (« War room » en anglais ; sim/warroom.js) : l'onglet du Bureau où l'on dérange le plan des autres, dans
// sa propre pièce : une grande table-écran tactique vue en biais (ui/warroompx.js), où sont posés vos défenses d'un an, un télégramme
// par coup qui vous vise, le dossier de chaque concurrent, puis pour le dossier choisi les cinq coups (quatre visent
// chacun un chemin de victoire, le cinquième son argent), la voie (officiel ou sous la table), les ressources payées
// (une, deux ou trois sortes : ×1, ×1,5, ×2), une associée, et ce que le coup fera, annoncé avant de payer (règle n° 1).
// Les rachats et les créances sont au Classement de la médaille 🚩 (ui/rivals.js) ; les deux se renvoient l'un à l'autre.
// Dans les notifications importantes : ce qui vous vise (avec la preuve à refaire), vos coups en cours.
import * as W from '../sim/warroom.js';
import { rivalsOf, companyName } from '../sim/core.js';
import { HOURS_PER_DAY } from '../sim/util.js';
import { VICTORY_INFO, legendFrozen } from '../sim/victory.js';
import { RECORDS } from '../sim/honours.js';
import { EMBARGOED } from '../data/sanctions.js';
import { h, money, date, pctOf, dec, confirmBox, toast } from './dom.js';
import { justWarn } from './risk.js';
import { pixelRatio } from './scale.js';
import { paintWarRoom } from './warroompx.js';
import { leaderPortrait } from './leaders.js';
import { companyFigure } from './figures.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { reducedMotion, MOTION } from './motion.js';

const RIVALS = { panel: 'office', id: null, tab: 'concurrents' }; // l'onglet du QG stratégique (Bureau)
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

// ---------- La pièce : la grande table vue en biais, son plateau un écran tactique (ui/warroompx.js) ----------
// La pièce peinte au fond du corps du panneau (comme celle du Bureau : elle ne défile pas) ; les papiers de l'onglet se
// posent sur le plateau, du bord d'en face jusqu'en bas (variables --war-x, --war-top), légèrement couchés (CSS).
const roomCache = new Map();
export function warRoomBackdrop(o) {
  const mount = (body) => {
    const bw = body.clientWidth, bh = body.clientHeight;
    if (!bw || !bh) return;
    const pr = pixelRatio(), dev = Math.max(1, Math.round(2 * pr)), k = dev / pr;
    const W = Math.ceil(Math.ceil((bw * pr) / dev) / 16) * 16, H = Math.ceil(Math.ceil((bh * pr) / dev) / 16) * 16;
    const key = JSON.stringify([o.tier, o.shadow, o.pawns, W, H]);
    let a = roomCache.get(key);
    if (!a) {
      const r = paintWarRoom({ ...o, W, H });
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(r.img, 0, 0);
      a = { url: c.toDataURL('image/png'), quad: r.quad };
      roomCache.set(key, a);
      if (roomCache.size > 6) roomCache.delete(roomCache.keys().next().value);
    }
    const left = Math.round(((bw - W * k) / 2) * pr) / pr;
    Object.assign(body.style, { backgroundImage: `url(${a.url})`, backgroundSize: `${W * k}px ${H * k}px`, backgroundPosition: `${left}px 0px`, backgroundRepeat: 'no-repeat' });
    // Les papiers : depuis le bord d'en face, entre les bords du plateau pris à mi-hauteur de ce qu'on en voit.
    const { nl, fl } = a.quad, yb = (fl[1] + Math.min(H, nl[1])) / 2, xb = fl[0] + ((nl[0] - fl[0]) * (yb - fl[1])) / (nl[1] - fl[1]);
    body.style.setProperty('--war-x', `${Math.round(left + (Math.max(8, xb) + 14) * k)}px`);
    body.style.setProperty('--war-top', `${Math.round((fl[1] + 4) * k)}px`);
  };
  return { mount };
}

// ---------- L'onglet : les papiers sur la table ----------
const pathOf = (state, c) => W.bestPath(state, c);
function portraitOf(c, size) {
  return c.ai?.leader ? leaderPortrait(c.ai.leader.id, size) : companyFigure(c, size);
}
export function warRoomTab(app) {
  const { state } = app, me = state.companies[app.ui.activeCompany];
  const rivals = rivalsOf(state, me.id);
  // La cible : celle choisie, sinon le concurrent le plus près d'une victoire.
  let tg = rivals.find((c) => c.id === app.ui.warTarget);
  if (!tg) tg = [...rivals].sort((a, b) => pathOf(state, b).f - pathOf(state, a).f)[0];
  const top = h('div.war-top', [
    h('div.war-defs', [h('span.war-lbl', 'Vos défenses'), ...defenceChits(app, me)]),
    h('span.grow'),
    h('button.war-link', { type: 'button', title: 'Classement des compagnies, rachats et créances (médaille 🚩)', onclick: () => app.open('victory', 'domination', 'classement') }, [h('span', '🚩'), h('span', 'Classement · rachats')]),
  ]);
  const against = W.movesAgainst(state, me.id);
  const slips = against.length ? h('div.war-slips', against.map((m) => h('div.war-slip', [
    h('b', [W.MOVES[m.move].icon, ' ', W.MOVES[m.move].name, ' contre vous']),
    h('div', m.known.includes(me.id) ? ['par ', h('span', { 'data-no-tr': '' }, whoOf(state, m)), ` · ${routeName(m.route)} · ${mult(m.level)}`] : `${routeName(m.route)} · qui ? un informateur le dit`),
    h('div.small', moveState(state, m)),
  ]))) : null;
  const files = h('div.war-files', rivals.map((c) => {
    const p = pathOf(state, c), on = c === tg, busy = W.movesBy(state, me.id).some((m) => m.target === c.id);
    return h('button.war-file', { type: 'button', class: on ? 'on' : null, 'aria-pressed': on ? 'true' : 'false', onclick: () => { app.ui.warTarget = c.id; app.refresh(); } }, [
      h('span.war-clip', { 'aria-hidden': 'true' }),
      portraitOf(c, 64),
      h('span.war-file-txt', [
        h('b', { 'data-no-tr': '' }, c.name),
        c.ai?.leader ? h('small', LEADER_ROSTER[c.ai.leader.id].name) : h('small', c.human ? 'joueur' : 'ordinateur'),
        p.kind ? h('small', `${VICTORY_INFO[p.kind].icon} ${VICTORY_INFO[p.kind].name} · ${pctOf(p.f)}`) : null,
      ]),
      busy ? h('span.war-stamp', 'coup en cours') : null,
    ]);
  }));
  return h('div.war-table', [top, slips, rivals.length ? files : h('p.war-paper', 'Plus aucun concurrent en lice.'), tg ? warDesk(app, tg) : null]);
}
function defenceChits(app, me) {
  const { state } = app, price = W.defencePrice(state, me.id);
  return W.DEFENCE_IDS.map((id) => {
    const D = W.DEFENCES[id], on = W.defenceOn(state, me, id), why = W.defenceCheck(state, me.id, id);
    return h('button.war-def', { type: 'button', class: on ? 'on' : null, disabled: on || !!why, title: on ? `${D.line} En place jusqu'au ${date(me.defences[id], true)}.` : why || `${D.line} Un an : ${money(price)} (${pctOf(W.WAR.defence)} de votre valeur nette).`,
      onclick: async () => {
        if (!(await confirmBox(`${D.name} pour un an ?`, `${D.line} Jusqu'au ${date(state.t + W.WAR.defenceDays * HOURS_PER_DAY, true)}.`, `Payer · ${money(price)}`))) return;
        const r = app.act(() => W.buyDefence(state, me.id, id), { sound: 'pay' });
        if (r?.ok) toast(`${D.name} : en place jusqu'au ${date(r.until, true)}.`, { timeout: 4000 });
      } }, [h('span', D.icon), h('span', D.name), h('small', on ? `jusqu'au ${date(me.defences[id], true)}` : money(price))]);
  });
}

// ---------- Contre la cible choisie : les cinq cartes, puis la feuille d'ordre ----------
const picks = new Map(); // choix en cours par concurrent (coup, voie, ressources, associée, record) : gardés au redessin
function pickOf(state, me, c) {
  let k = picks.get(c.id);
  if (!k) picks.set(c.id, k = { move: W.MOVE_OF[W.bestPath(state, c).kind] || 'frapper', route: 'official', kinds: [], picks: {}, partner: null, record: null });
  const list = W.MOVES[k.move][k.route];
  k.kinds = k.kinds.filter((id) => list.includes(id) && !(k.partner != null && id === 'argent'));
  if (k.partner != null && !list.includes('argent')) k.partner = null;
  if (k.move === 'contester') { const ids = W.contestable(state, c); if (!ids.includes(k.record)) k.record = ids.find((id) => W.contestStops(state, c, id)) ?? ids[0] ?? null; } // d'abord un record dont l'enquête arrêterait le compte à rebours
  return k;
}
function warDesk(app, c) {
  const { state } = app, me = state.companies[app.ui.activeCompany];
  const k = pickOf(state, me, c);
  const redraw = () => app.refresh();
  const mine = W.movesBy(state, me.id).filter((m) => m.target === c.id);
  const best = W.bestPath(state, c);
  // Les cinq coups, en cartes : le chemin visé, où il en est, et pourquoi pas aujourd'hui.
  const cards = Object.keys(W.MOVES).map((id) => {
    const M = W.MOVES[id], on = k.move === id, why = W.moveWhy(state, me.id, c.id, id);
    const aim = M.path ? `${VICTORY_INFO[M.path].icon} ${VICTORY_INFO[M.path].name} · ${pctOf(W.pathFrac(state, c, M.path))}` : 'Tous les chemins : son argent';
    // Un bouton-poussoir ivoire ; enfoncé, il s'allume de l'intérieur à la couleur du chemin visé (data-vic ; l'argent :
    // le vert du « plus riche »), choix du propriétaire 2026-12-21, avec le déclic d'une touche de magnétophone (play('press')).
    return h('button.war-card', { type: 'button', class: [on ? 'on' : '', M.path && M.path === best.kind ? 'aim' : ''].join(' ').trim() || null,
      'data-vic': M.path || 'riche', 'aria-pressed': on ? 'true' : 'false', title: why || M.line, onclick: () => { app.audio?.play('press'); k.move = id; redraw(); } },
    [h('span.war-card-head', [h('span.war-card-ic', M.icon), h('b', M.name)]), h('small', aim), why ? h('small.war-why', why) : null]);
  });
  const M = W.MOVES[k.move], list = M[k.route];
  const routes = Object.keys(W.ROUTES).map((r) => h('button.war-chip', { type: 'button', class: k.route === r ? 'on' : null, 'aria-pressed': k.route === r ? 'true' : 'false',
    title: r === 'official' ? 'Public : votre nom dessus, payé en standing. Pas de fuite, pas un coup bas.'
      : `Une rumeur, sans votre nom ; ${pctOf(W.WAR.leak)} de fuite (vertu −${W.WAR.leakVirtue}, amende de la moitié de l'argent payé), sauf contre la liste noire.`,
    onclick: () => { k.route = r; redraw(); } }, W.ROUTES[r]));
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
      h('button.war-chip', { type: 'button', class: on || byPartner ? 'on' : null, disabled: !!why || byPartner, 'aria-pressed': on ? 'true' : 'false', title: why || null,
        onclick: () => { if (on) k.kinds = k.kinds.filter((x) => x !== id); else if (k.kinds.length + (k.partner != null ? 1 : 0) < 3) k.kinds.push(id); redraw(); } },
      [h('span', R.icon), h('span', R.name)]),
      h('span.small', { class: why ? 'muted' : null }, byPartner ? `payé par ${companyName(state, k.partner)}` : why || W.resCost(state, me, id, price, pick)),
      sel,
    ]);
  });
  // Une associée (une compagnie de l'ordinateur) paie l'argent : une sorte de plus.
  const others = rivalsOf(state, me.id).filter((o) => o.id !== c.id && !o.human);
  const partner = list.includes('argent') && others.length ? h('div.war-partner', [
    h('span.war-lbl', 'Avec une associée (elle paie l\'argent)'),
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
  const ladder = [1, 2, 3].map((n) => h('span.war-chip.war-lvl', { class: f.level === n ? 'on' : null }, [h('span', ['1 sorte', '2 sortes', '3 sortes'][n - 1]), h('small', mult(n))]));
  const records = k.move === 'contester' && W.contestable(state, c).length > 1 ? h('select', { onchange: (e) => { k.record = W.contestable(state, c)[e.target.selectedIndex]; redraw(); } },
    W.contestable(state, c).map((id) => h('option', { selected: id === k.record ? true : null }, RECORDS[id].name))) : null;
  const risk = k.route === 'official' ? `Public : ${c.name} saura que c'est vous.`
    : f.clean ? 'Liste noire : pas de fuite, pas un coup bas.'
    : `${pctOf(f.leak)} de fuite : vertu −${W.WAR.leakVirtue}${f.fine ? `, amende de ${money(f.fine)}` : ''}, et ${c.name} saura.`;
  return h('div.war-desk', [
    h('div.war-cards', cards),
    h('div.war-order', [
      h('div.war-order-head', [h('b', [M.icon, ' ', M.name, ' · contre ', h('span', { 'data-no-tr': '' }, c.name)]), h('span.small.muted', M.line)]),
      ...mine.map((m) => h('div.war-run', [
        h('b', `${W.MOVES[m.move].icon} ${W.MOVES[m.move].name} · en cours`), h('span.small.muted', ` ${routeName(m.route)} · ${mult(m.level)}`),
        h('div.small', moveState(state, m)),
        ...(m.hits || []).filter((x) => x.v).map((x) => h('div.small', [h('span.muted', date(x.t, true)), ' · ', h('span', x.text)])),
      ])),
      h('div.war-row', [h('span.war-lbl', 'Par quelle voie'), h('div.war-chips', routes)]),
      h('div.war-row', [h('span.war-lbl', 'Ce que vous payez'), h('div.war-res-list', res)]),
      partner,
      h('div.war-row', [h('span.war-lbl', 'Force du coup'), h('div.war-chips', ladder), f.shield ? h('span.small.warn-text', `Sa défense « ${W.DEFENCES[f.shield].name} » : un cran de moins.`) : null]),
      records,
      h('div.war-go', [
        h('div.grow', [
          h('div', [h('span', 'Effet : '), h('b', W.effectText(state, f, k.move, c))]),
          h('div.small.muted', risk),
          why && f.n ? h('div.small.warn-text', why) : null,
        ]),
        h('button.btn.war-launch', { disabled: !!why || !f.level, onclick: () => launch(app, c, plan, f) }, f.cash ? `Lancer · ${money(f.cash)}` : 'Lancer'),
      ]),
      h('div.small.muted.war-foot', 'Un coup par levier, un même coup tous les six mois. Une, deux ou trois sortes de ressources : ×1, ×1,5, ×2.'),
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
    const freeze = m.move === 'contact' || (m.move === 'contester' && legendFrozen(state, state.companies[cid])) || (m.move === 'doute' && state.companies[cid].doubt?.t === m.t);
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
  const inquiry = p ? h('div.small.warn-text', legendFrozen(state, c) ? `Enquête de ${companyName(state, k.by)} : votre compte à rebours attend la preuve · ${p.text}.` : `Enquête de ${companyName(state, k.by)}, sans effet sur votre compte à rebours · preuve : ${p.text}.`)
    : k?.done ? h('div.small.good', 'Preuve faite : ce record ne peut plus être contesté tant que vous le tenez.') : null;
  return [pawn, inquiry];
}

// Entrer au QG depuis un autre onglet du Bureau (choix du propriétaire, 2026-12-21 : pas quand on l'ouvre directement) :
// la porte du sas se déverrouille avec un souffle (sons/qg-sas.mp3), ses deux battants s'écartent sur la pièce du Bureau
// coupée en deux, la pièce du QG approche du fond de la pénombre, puis les papiers se posent sur l'écran. Rien quand les
// animations sont coupées. Renvoie false pour laisser main.js faire le balayage ordinaire.
export function warEnter(app, panel, oldBody, body, oldScroll = 0) {
  if (reducedMotion() || !oldBody || !body.isConnected) return false;
  const top = body.offsetTop, hgt = body.offsetHeight, w = panel.clientWidth;
  oldBody.getAnimations().forEach((a) => a.cancel());
  const at = { position: 'absolute', left: '0', right: '0', top: `${top}px`, height: `${hgt}px`, pointerEvents: 'none' };
  // Les deux battants : le Bureau d'hier, coupé au milieu (le battant droit est une copie, ses dessins recopiés).
  const right = oldBody.cloneNode(true);
  oldBody.querySelectorAll('canvas').forEach((cv, i) => { const to = right.querySelectorAll('canvas')[i]; try { to?.getContext('2d')?.drawImage(cv, 0, 0); } catch { /* rien */ } });
  for (const [el, clip] of [[oldBody, 'inset(0 50% 0 0)'], [right, 'inset(0 0 0 50%)']]) {
    Object.assign(el.style, at, { zIndex: '3', clipPath: clip });
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
  }
  const wall = h('div.war-wall', { 'aria-hidden': 'true' });
  Object.assign(wall.style, at, { zIndex: '0' });
  panel.append(wall, oldBody, right);
  oldBody.scrollTop = oldScroll; right.scrollTop = oldScroll;
  body.style.position = 'relative'; body.style.zIndex = '1';
  app.audio?.play('airlock');
  const T = MOTION.warRoom, slide = 'cubic-bezier(.6,0,.25,1)';
  // Le déverrouillage (un petit à-coup), puis les battants s'écartent.
  const door = (dir) => [
    { transform: 'translateX(0)', offset: 0 }, { transform: `translateX(${dir * 3}px)`, offset: 0.06 }, { transform: 'translateX(0)', offset: 0.12, easing: slide },
    { transform: `translateX(${dir * (w / 2 + 12)}px)`, offset: 0.55 }, { transform: `translateX(${dir * (w / 2 + 12)}px)`, offset: 1 },
  ];
  oldBody.animate(door(-1), { duration: T, fill: 'forwards' });
  right.animate(door(1), { duration: T, fill: 'forwards' });
  // La pièce approche : du fond de la pénombre à sa place.
  const run = body.animate([
    { transform: 'scale(0.9)', filter: 'brightness(0.45)', transformOrigin: '50% 40%', offset: 0 },
    { transform: 'scale(0.9)', filter: 'brightness(0.45)', transformOrigin: '50% 40%', offset: 0.12, easing: 'cubic-bezier(.4,0,.2,1)' },
    { transform: 'scale(1)', filter: 'brightness(1)', transformOrigin: '50% 40%', offset: 0.85 },
    { transform: 'scale(1)', filter: 'brightness(1)', transformOrigin: '50% 40%', offset: 1 },
  ], { duration: T });
  // Les papiers se posent sur la table, l'un après l'autre.
  [...(body.querySelector('.war-table')?.children || [])].forEach((el, i) => el.animate([
    { opacity: 0, transform: 'translateY(-16px) scale(1.03)' }, { opacity: 1, transform: 'none' },
  ], { duration: 240, delay: T * 0.72 + i * 70, easing: 'ease-out', fill: 'backwards' }));
  const end = () => { oldBody.remove(); right.remove(); wall.remove(); body.style.position = ''; body.style.zIndex = ''; };
  run.finished.catch(() => {}).then(end);
  return true;
}
