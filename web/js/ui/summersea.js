// Les écrans des défis qui se jouent en pleine mer, et du tableau (doc 19) : la grande course, l'appel, la route des baleines, la
// mallette, qui a le tableau, la bouteille à la mer. Les mêmes entrées que ui/summergames.js, qui les ajoute aux siennes. Viser un
// point, le prix d'un détour : ui/aim.js ; les marques sur la carte : ui/mapsummer.js.
import { SHIP_TYPES } from '../data/ships.js';
import { TRIDENT } from '../data/trident.js';
import { portName, shipById, shipsOf } from '../sim/core.js';
import { alive, live } from '../sim/trident/kit.js';
import { enteredShips, isEntered } from '../sim/trident/enter.js';
import { bestOdds, choiceLeg, chooseRoad, LEGS, roadHours, secretOf, thinkHours } from '../sim/trident/race.js';
import { callOf, openCall, openCalls, rescueAsked, rescueChoice } from '../sim/trident/call.js';
import { podName, podWay, spotted } from '../sim/trident/whales.js';
import { briefEta, briefLeft, waitingAt } from '../sim/trident/brief.js';
import { guessesLeft, guessWhy, nextClue, paintEntry, sealGuess } from '../sim/trident/paint.js';
import { bottlesLeft, bottlesOf, throwWhy } from '../sim/trident/ducks.js';
import { nextSpot, seaAt, spotHours, throwBottle } from '../sim/trident/detour.js';
import { currentAt, wayWord } from '../sim/trident/drift.js';
import { callButton, pickSpot, spotText } from './aim.js';
import { ROADS } from './mapsummer.js';
import { currentLook, setCurrentLook } from './mapcurrents.js';
import { but, pro, reasonsEl } from './tile.js';
import { h, confirmBox, date, days, dialog, money, num, num1, pctOf } from './dom.js';
import { stopRows } from './stoprow.js';
import { badge, closeWindow, headed, leaveTo, portButton, reach, row, signUp, sumLine, whereIs, line } from './summerkit.js';

const D = 24;
const kind = (s) => `${SHIP_TYPES[s.type].name} · ${num1(SHIP_TYPES[s.type].speed)} nœuds · ${reach(SHIP_TYPES[s.type])}`;
const shipButton = (app, s, text = 'Le navire') => h('button.btn.small', { onclick: () => leaveTo(app, 'ship', s.id) }, text);
const until = (state, t) => days(Math.max(0, (t - state.t) / D));
// La carte, cadrée sur ces points ({ lon, lat }) : la fenêtre du défi la laisse voir.
function showOnMap(app, points) { closeWindow(); app.close(); app.map.fitRoute(points.map((p) => [p.lon, p.lat]), { zoomIn: true }); }

// Les courants éteints sur la carte (« L'apparence du jeu ») : un bouton pour les rallumer, le temps de ces jeux ou pour de bon.
const showCurrents = (app, redraw) => (currentLook() === 'none' ? h('button.btn.small', { onclick: () => { setCurrentLook('threads'); app.map.dirty = true; redraw(); } }, 'Montrer les courants sur la carte') : null);

// ---------- La grande course ----------
const flow = (kn) => (Math.abs(kn) < 0.05 ? 'aucun courant' : kn > 0 ? `courant de ${num1(kn)} nœud pour vous` : `courant de ${num1(-kn)} nœud contre vous`);
function roadCard(app, now, cid, leg, i, open, redraw) {
  const { state } = app, r = now.data.legs[leg][i], b = now.data.boats[cid], mine = b.pick === i, S = secretOf(state, now, cid, leg);
  return h('div.tri-road', { class: mine ? 'on' : '', style: { '--road': ROADS[i] } }, [
    h('div.tri-road-head', [h('b.tri-num', String(i + 1)), h('b', `${num(r.nm)} milles`)]),
    h('div.tri-big', `${pctOf(r.odds)} de bon vent`),
    h('div.small', `${days(roadHours(r, true, false) / D)} par bon vent, ${days(roadHours(r, false, false) / D)} par mauvais vent`),
    h('div.small.muted', flow(r.cur)),
    h('div.small.muted', `tempête : ${pctOf(r.storm)} de risque, ${TRIDENT.race.delay} jours perdus`),
    S.i === i ? h('div.tri-secret', { class: S.good ? 'pos' : 'neg' }, S.good ? 'Personne d\'autre ne le sait : le vent y est bon.' : 'Personne d\'autre ne le sait : le vent y est mauvais.') : null,
    open ? h('button.btn.small', { class: mine ? 'on' : 'primary', disabled: mine, onclick: () => { app.act(() => chooseRoad(state, cid, i)); redraw(); } }, mine ? '✔ Votre choix' : 'Prendre ce chemin') : null,
  ]);
}
const race = {
  score: (r) => (r.t != null ? `Rentré le ${date(r.t, true)}` : `${num(r.v)} milles`),
  detail: (now, r) => (r.t != null ? null : r.leg < 0 ? 'au port' : `étape ${r.leg + 1} sur ${LEGS}`),
  act(app, now, cid, redraw) {
    const { state } = app, X = now.data, b = X.boats[cid], w = X.home != null ? alive(state).find((c) => X.boats[c.id]?.done === X.home) : null;
    const out = [h('h3', `De ${portName(X.from)} à ${portName(X.to)}, et retour`)];
    if (w) out.push(h('p.tri-big', w.id === cid ? 'Votre voilier est rentré le premier !' : `${w.name} est rentré le premier.`));
    if (!b) return out;
    const leg = choiceLeg(state, now, cid), next = b.leg + 1, r = b.leg >= 0 && b.done == null ? X.legs[b.leg][b.road] : null;
    out.push(h('p', b.done != null ? `Votre voilier est rentré le ${date(b.done, true)}.` : r ? r.good ? `Votre voilier est à l'étape ${b.leg + 1} sur ${LEGS}, chemin ${b.road + 1}, par bon vent. Il la finit le ${date(b.eta, true)}.` : `Votre voilier est à l'étape ${b.leg + 1} sur ${LEGS}, chemin ${b.road + 1}, par mauvais vent. Il la finit le ${date(b.eta, true)}.` : `Votre voilier attend au port. Tout le monde part le ${date(X.start, true)}.`));
    if (b.done == null && next < LEGS) {
      const roads = X.legs[next], best = bestOdds(roads);
      out.push(h('h3', leg != null ? `Quel chemin pour l'étape ${next + 1} ?` : `L'étape ${next + 1}`),
        h('p.small', leg != null ? `Encore ${until(state, b.eta)} pour choisir ou changer d'avis. Sans réponse, il prendra le chemin ${best + 1}, aux meilleures chances.` : `Vous choisirez à partir du ${date(b.eta - thinkHours(next), true)}. Le vent est le même pour tous sur un chemin, et ne se découvre qu'en partant.`),
        h('div.tri-roads', roads.map((_, i) => roadCard(app, now, cid, next, i, leg != null, redraw))),
        h('button.btn.small', { onclick: () => { app.ui.roadsShown = true; showOnMap(app, roads.flatMap((x) => x.points.filter((_, k) => k % 3 === 0 || k === x.points.length - 1)).map(([lon, lat]) => ({ lon, lat }))); } }, 'Voir les chemins sur la carte'));
    }
    if (b.took.length) out.push(h('h3', 'Vos étapes'), h('ul.tri-clues', b.took.map((i, k) => { const x = X.legs[k][i]; return h('li', [h('span', x.good ? `Étape ${k + 1}, chemin ${i + 1}, par bon vent` : `Étape ${k + 1}, chemin ${i + 1}, par mauvais vent`), x.hit ? h('span', ' et une tempête') : null, h('b', ` ${days(roadHours(x, x.good, x.hit) / D)}`)]); })));
    return out;
  },
  alerts(state, now, cid, add) {
    const leg = choiceLeg(state, now, cid), b = now.data.boats[cid];
    if (leg != null && b.pick == null && now.data.home == null) add(leg ? 'watch' : 'info', '🔱', `La grande course : choisissez le chemin de l'étape ${leg + 1} avant le ${date(b.eta, true)}.`, { trident: true }, ['La grande course', `chemin à choisir avant le ${date(b.eta, true)}`]);
  },
};

// ---------- L'appel ----------
const NEAR = { Ouragan: 'près d\'un ouragan', Typhon: 'près d\'un typhon', Cyclone: 'près d\'un cyclone' };
const people = (n) => (n > 1 ? `${n} personnes` : `${n} personne`);
// Qui va vers cet appel, et quand il y sera.
const racing = (state, now, c) => alive(state).flatMap((o) => enteredShips(state, now, o.id)).filter((s) => s.status === 'sea').map((s) => ({ s, spot: nextSpot(s) })).filter((x) => x.spot?.id === c.id).map((x) => ({ ...x, t: state.t + spotHours(x.s, x.spot) })).sort((a, b) => a.t - b.t);
const call = {
  score: (r, now) => (r.v ? `${people(r.v)} à terre` : now.closed ? 'Personne' : 'Personne encore'),
  detail: (now, r) => (r.cash ? `${money(r.cash)} de cargaison` : null),
  absent: 'Pas de navire de secours',
  ship(app, now, ship) {
    if (!isEntered(now, ship)) return null;
    const { state } = app, going = spotText(state, ship), list = openCalls(now);
    if (going) return line('🔱 ', h('b', going));
    if (!list.length) return line('🔱 ', h('b', 'Votre navire de secours'), h('span.muted', '· aucun appel en ce moment'));
    return line('🔱 ', h('b', 'Votre navire de secours'), ...list.map((c) => h('div.tri-callrow', [h('span', `Appel numéro ${c.n}, ${people(c.people)}, encore ${until(state, c.until)}`), callButton(app, ship, c)])));
  },
  act(app, now, cid, redraw) {
    const { state } = app, X = now.data, ship = enteredShips(state, now, cid)[0], open = openCalls(now), past = X.calls.filter((c) => !openCall(c)).reverse(), left = TRIDENT.call.calls - X.calls.length;
    const one = (c) => {
      const on = racing(state, now, c);
      return h('div.tri-call', [h('div.tri-call-head', [h('b', `Appel numéro ${c.n}`), h('b', people(c.people)), h('span.muted', c.storm ? NEAR[c.storm] || 'près d\'une tempête' : null), h('span.tri-when', `encore ${until(state, c.until)}`), h('button.btn.small.ghost', { onclick: () => showOnMap(app, [c, { lon: c.lon - 14, lat: c.lat + 9 }, { lon: c.lon + 14, lat: c.lat - 9 }]) }, 'Sur la carte')]),
        on.length ? h('div.small', [h('span.muted', 'Ils y vont :'), ...on.map((x) => h('span', { class: x.s.owner === cid ? 'pos' : '' }, [' ', h('b', { 'data-no-tr': '' }, state.companies[x.s.owner].name), ' ', h('span', `le ${date(x.t, true)}`)]))]) : h('div.small.muted', 'Personne n\'y va encore.'),
        ship ? callButton(app, ship, c, redraw) : null]);
    };
    const said = (c) => (c.over || !c.how ? `Appel numéro ${c.n} : les garde-côtes les ont ramenés.` : c.how === 'crew' ? `Appel numéro ${c.n} : ${state.companies[c.cid].name} a ramené ${people(c.people)}.` : `Appel numéro ${c.n} : ${state.companies[c.cid].name} a pris la cargaison.`);
    const asked = rescueAsked(now, cid);
    return [asked ? h('button.btn.primary', { onclick: async () => { await rescueDialog(app); redraw(); } }, `Appel numéro ${asked.n} : l'équipage ou la cargaison ?`) : null,
      h('h3', open.length > 1 ? 'Les appels en ce moment' : 'L\'appel en ce moment'), ...(open.length ? open.map(one) : [h('p.muted.small', left ? 'Aucun appel pour l\'instant : le prochain viendra d\'une tempête.' : 'Il n\'y aura plus d\'appel cet été.')]),
      left ? h('p.muted.small', left > 1 ? `Encore ${left} appels à venir cet été, un tous les ${TRIDENT.call.every} jours environ.` : 'Encore un appel à venir cet été.') : null,
      ...signUp(app, now, cid, redraw, { mine: (s) => [row(state, s, `${SHIP_TYPES[s.type].name} · ${whereIs(state, s)}`, shipButton(app, s), 'on')], sub: kind }),
      past.length ? h('h3', 'Les appels passés') : null, past.length ? h('ul.tri-clues', past.map((c) => h('li', said(c)))) : null];
  },
  alerts(state, now, cid, add) {
    const asked = rescueAsked(now, cid), ship = enteredShips(state, now, cid)[0];
    if (asked) add('watch', '🔱', `Votre navire est arrivé le premier à l'appel numéro ${asked.n} : l'équipage, ou la cargaison ? Sans réponse le ${date(asked.by + TRIDENT.call.think * D, true)}, il prend l'équipage.`, { tridentCall: true }, ['L\'appel', 'l\'équipage ou la cargaison ?']);
    if (ship && !nextSpot(ship)) for (const c of openCalls(now)) add('info', '🔱', `Appel numéro ${c.n} : ${people(c.people)}, encore ${until(state, c.until)}. Votre navire de secours n'y va pas.`, { trident: true }, ['L\'appel', `${people(c.people)}, encore ${until(state, c.until)}`]);
  },
};
// Premier sur place : une seule chose tient à bord (ui/notes-world.js, à l'arrivée ; la fenêtre du défi ; les notifications).
export async function rescueDialog(app) {
  const { state } = app, cid = app.ui.activeCompany, now = live(state, 'call'), c = rescueAsked(now, cid);
  if (!c) return;
  const v = await dialog({
    title: 'Il n\'y a de place que pour l\'un des deux', cls: 'tri-crate', shake: false,
    body: h('div', [h('p', `Le ${callOf(state, c)?.name || ''} est le premier à l'appel numéro ${c.n}. Le cargo coule doucement.`), h('div.tri-two', [
      h('div.card', [h('div.card-main', [h('div.card-title', 'L\'équipage'), reasonsEl([pro(`${people(c.people)} de plus à votre compte`), but('La cargaison est perdue')])])]),
      h('div.card', [h('div.card-main', [h('div.card-title', 'La cargaison'), reasonsEl([pro(`${money(c.cash)} tout de suite`), but('Rien pour le défi : les garde-côtes ramènent l\'équipage')])])]),
    ])]),
    buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }, { label: 'Prendre la cargaison', value: 'cargo' }, { label: 'Prendre l\'équipage', value: 'crew', kind: 'primary' }],
  });
  if (v) app.act(() => rescueChoice(state, cid, c.id, v), v === 'cargo' ? { sound: 'cash' } : {});
}

// ---------- La route des baleines ----------
const seen = (n) => (n > 1 ? `${n} observations` : `${n} observation`);
const spotButton = (app, s, redraw) => {
  const text = spotText(app.state, s);
  return h('div.tri-go', [s.status === 'sea' ? h('button.btn.small', { class: text ? 'ghost' : 'primary', onclick: () => pickSpot(app, s) }, text ? 'Un autre point' : 'Choisir un point') : shipButton(app, s), h('span.small.muted', text || (s.status === 'sea' ? '' : 'à quai : le point se choisit avec la destination'))]);
};
const whales = {
  score: (r) => seen(r.v),
  detail: () => null,
  absent: 'Pas de navire choisi',
  ship(app, now, ship) {
    if (!isEntered(now, ship)) return null;
    const n = now.data.seen[ship.owner]?.n || 0, text = spotText(app.state, ship);
    return line('🔱 ', h('b', `La route des baleines : ${seen(n)}`), text ? h('span.muted', `· ${text}`) : null, ship.status === 'sea' ? h('button.btn.small', { onclick: () => pickSpot(app, ship) }, text ? 'Un autre point' : 'Choisir un point') : text ? null : h('span.muted', '· le point se choisit avec la destination'));
  },
  act(app, now, cid, redraw) {
    const { state } = app, X = now.data, mine = enteredShips(state, now, cid);
    return [...signUp(app, now, cid, redraw, { mine: (s, drop) => [row(state, s, `${SHIP_TYPES[s.type].name} · ${whereIs(state, s)}`, h('div.tri-go', [spotButton(app, s, redraw), drop]), 'on')], sub: kind }),
      h('h3', 'Les groupes, vus lundi'),
      h('div.tri-pods', X.pods.map((p) => { const w = podWay(p), done = mine.length && mine.every((s) => spotted(state, now, s, p.id)); return h('div.tri-pod', [h('b', podName(p.id)), h('span.small', WAY[wayWord(w.ux, w.uy)]), h('span.small.muted', done ? 'déjà vues cette semaine' : `aperçues le ${date(p.seen.t, true)}`)]); })),
      h('button.btn.small', { onclick: () => showOnMap(app, X.pods.map((p) => p.seen)) }, 'Voir les groupes sur la carte'),
      h('p.muted.small', `Elles suivent un courant, de ${TRIDENT.whales.slow} à ${TRIDENT.whales.fast} milles par jour, et font demi-tour au bout. Un navire qui passe à moins de ${TRIDENT.whales.near} milles les voit : une fois par semaine et par groupe.`), showCurrents(app, redraw)];
  },
  alerts(state, now, cid, add) {
    const idle = enteredShips(state, now, cid).filter((s) => s.status === 'sea' && !nextSpot(s) && s.voyage.eta - state.t > 5 * D);
    if (idle.length && now.end - state.t > 10 * D) add('info', '🔱', idle.length > 1 ? `${idle.map((s) => s.name).join(' et ')} sont en mer sans point choisi pour les baleines.` : `Le ${idle[0].name} est en mer sans point choisi pour les baleines.`, { trident: true }, ['Les baleines', idle.length > 1 ? 'deux navires sans point choisi' : `${idle[0].name}, sans point choisi`]);
  },
};
const WAY = { est: 'vers l\'est', 'nord-est': 'vers le nord-est', nord: 'vers le nord', 'nord-ouest': 'vers le nord-ouest', ouest: 'vers l\'ouest', 'sud-ouest': 'vers le sud-ouest', sud: 'vers le sud', 'sud-est': 'vers le sud-est' };

// ---------- La mallette ----------
const briefDays = (n) => (n > 1 ? `${n} jours en mer` : `${n} jour en mer`);
// Ce qui attend un navire avec la mallette à ce port : un concurrent à quai la lui prendrait.
const robbers = (state, now, ship, port) => waitingAt(state, now, port).filter((s) => s.owner !== ship.owner);
export function briefWarning(state, ship, port, sea) {
  const now = live(state, 'brief');
  if (!now || !port || now.data.holder !== ship.id) return null;
  const R = robbers(state, now, ship, port)[0], late = sea > briefLeft(state, now);
  return R || late ? h('div.tri-tick.warn-text', [R ? h('div', `⚠ Le ${R.name} (${state.companies[R.owner].name}) est à quai à ${portName(port)} : il prendrait la mallette.`) : null, late ? h('div', `⚠ Plus de ${TRIDENT.brief.days} jours sans arriver : Viktor reprendrait sa mallette.`) : null]) : null;
}
const brief = {
  score: (r) => briefDays(r.v),
  detail: () => null,
  absent: 'Pas de navire choisi',
  ship(app, now, ship, to) {
    const { state } = app;
    if (!isEntered(now, ship)) return null;
    if (now.data.holder === ship.id) return line('🔱 ', h('b', 'La mallette de Viktor est à bord.'), h('span.muted', `· encore ${days(briefLeft(state, now))} pour arriver quelque part`), briefWarning(state, ship, to, ship.status === 'sea' ? briefEta(state, now) : 0));
    const at = now.data.port, goal = at || (shipById(state, now.data.holder)?.status === 'sea' ? headed(state, shipById(state, now.data.holder)) : null);
    return line('🔱 ', h('b', 'Inscrit pour la mallette'), h('span.muted', at ? `· elle attend à ${portName(at)}` : goal ? headed(state, ship) === goal || (ship.status !== 'sea' && ship.port === goal) ? `· elle arrive ici : ${portName(goal)}` : `· elle va à ${portName(goal)}` : '· elle est à quai'));
  },
  act(app, now, cid, redraw) {
    const { state } = app, X = now.data, s = X.holder != null ? shipById(state, X.holder) : null, to = s && headed(state, s), eta = briefEta(state, now), wait = to && s.status === 'sea' ? robbers(state, now, s, to) : [];
    const where = !s ? h('p.tri-big', `Elle attend à ${portName(X.port)}.`) : h('p.tri-big', s.owner === cid ? 'Elle est à vous.' : `Elle est à ${state.companies[s.owner].name}.`);
    return [h('h3', 'La mallette'), where, s ? row(state, s, whereIs(state, s), shipButton(app, s), s.owner === cid ? 'on' : '') : portButton(app, X.port, 'Voir le port'),
      s && s.status === 'sea' && to ? sumLine(`Elle arrive à ${portName(to)}`, `dans ${days(eta)}`) : null, s ? sumLine('Viktor la reprend, si elle n\'arrive nulle part', `dans ${days(briefLeft(state, now))}`) : null,
      wait.length ? h('p.small', { class: s.owner === cid ? 'warn-text' : '' }, `${wait.map((x) => `${x.name} (${state.companies[x.owner].name})`).join(', ')} : déjà à quai à ${portName(to)}. Le premier arrivé la prendra.`) : null,
      s && s.owner !== cid ? h('p.small', to && s.status === 'sea' ? `Pour la prendre : soyez à quai à ${portName(to)}, avec un navire inscrit, avant qu'elle n'arrive.` : 'Pour la prendre : soyez à quai, avec un navire inscrit, là où elle arrivera.') : null,
      ...signUp(app, now, cid, redraw, { mine: (x, drop) => { const r = stopRows(app, [x], X.port ? [X.port] : [], redraw, { side: () => drop }); return r.length ? r : [row(state, x, `${SHIP_TYPES[x.type].name} · ${whereIs(state, x)}`, h('div.tri-go', [shipButton(app, x), drop]), 'on')]; }, sub: kind }),
      h('p.muted.small', 'Seuls les jours en mer comptent, pas les jours à quai.')];
  },
  alerts(state, now, cid, add) {
    const s = now.data.holder != null ? shipById(state, now.data.holder) : null, to = s && headed(state, s);
    if (s?.owner !== cid) return;
    const R = to && s.status === 'sea' ? robbers(state, now, s, to)[0] : null, left = briefLeft(state, now), eta = briefEta(state, now);
    if (R) add('watch', '🔱', `Le ${R.name} (${state.companies[R.owner].name}) attend à ${portName(to)} : il prendra la mallette du ${s.name}.`, { ship: s.id }, [s.name, `attendu à ${portName(to)}`]);
    if (eta != null ? eta > left : left < 6) add('watch', '🔱', `Viktor reprend la mallette dans ${days(left)} si le ${s.name} n'arrive dans aucun port d'ici là.`, { ship: s.id }, [s.name, `mallette reprise dans ${days(left)}`]);
  },
};

// ---------- Qui a le tableau ? ----------
const nameLeft = (n) => (n > 1 ? `Il vous reste ${n} noms.` : n ? 'Il vous reste un nom.' : 'C\'était votre dernier nom.');
const nameAfter = (n) => (n > 1 ? `Il vous restera ${n} noms.` : n ? 'Il vous restera un nom.' : 'C\'est votre dernier nom.');
function sealButton(app, now, cid, id, redraw) {
  const { state } = app, X = paintEntry(now, id), n = guessesLeft(now, cid);
  return h('button.btn.small', { onclick: async () => { if (await confirmBox('Sceller ce nom ?', `« ${X.name} » reste scellé jusqu'au ${date(nextClue(now), true)}, puis tous les noms s'ouvrent ensemble. ${nameAfter(n - 1)}`, 'Le sceller')) { app.act(() => sealGuess(state, cid, id)); redraw?.(); } } }, 'Sceller ce nom');
}
const paint = {
  score: (r) => (r.how === 'guess' ? 'A trouvé le tableau' : r.how === 'owner' ? 'Le tableau était à bord' : r.sealed ? 'Un nom scellé' : r.v > 1 ? `${r.v} noms donnés` : r.v ? '1 nom donné' : 'Aucun nom donné'),
  ranked: (r) => r.ok,
  detail: (now, r) => (now.closed || r.how ? null : `${r.left} en réserve`),
  // Sur la page de n'importe quel navire de la liste, à vous ou non.
  ship(app, now, ship) {
    const X = now.data, cid = app.ui.activeCompany;
    if (!X.list.some((x) => x.id === ship.id) || X.found) return null;
    if (!X.left.includes(ship.id)) return line('🔱 ', h('span.muted', 'Il n\'a pas le tableau : les indices l\'ont écarté.'));
    return line('🔱 ', h('b', 'Il a peut-être le tableau.'), X.sealed[cid]?.ship === ship.id ? h('span.pos', '· le nom que vous avez scellé') : guessWhy(app.state, cid, ship.id) ? h('span.muted', `· ${guessWhy(app.state, cid, ship.id)}`) : sealButton(app, now, cid, ship.id));
  },
  act(app, now, cid, redraw) {
    const { state } = app, X = now.data, mine = X.sealed[cid], why = guessWhy(state, cid), out = X.list.filter((x) => !X.left.includes(x.id)), open = X.opened.slice().reverse();
    if (X.found) return [h('p.tri-big', `Le tableau était à bord du ${paintEntry(now, X.found.ship).name}.`), h('p', X.found.how === 'guess' ? (X.found.cid === cid ? 'Vous l\'avez trouvé.' : `${state.companies[X.found.cid].name} l'a trouvé.`) : 'Personne ne l\'a trouvé.')];
    const one = (x) => h('div.tri-suspect', { class: mine?.ship === x.id ? 'on' : '' }, [badge(state.companies[shipById(state, x.id)?.owner ?? x.cid], 20), h('button.tri-port', { disabled: !shipById(state, x.id), 'data-no-tr': '', onclick: () => leaveTo(app, 'ship', x.id) }, x.name), h('span.small.muted', SHIP_TYPES[x.type].name),
      mine?.ship === x.id ? h('b.small.pos', 'scellé') : why ? null : sealButton(app, now, cid, x.id, redraw)]);
    return [h('h3', 'Les indices'), X.clues.length ? h('ol.tri-clues', X.clues.map((c) => h('li', c.text))) : h('p.muted.small', 'Aucun indice encore.'), h('p.muted.small', X.clues.length < TRIDENT.paint.clues.length ? `Prochain indice le ${date(nextClue(now), true)}.` : 'C\'était le dernier indice. Les noms scellés s\'ouvrent le 31 août.'),
      h('h3', `Encore ${X.left.length} navires possibles`), h('p.small', mine ? `Vous avez scellé un nom, jusqu'au ${date(nextClue(now), true)}. ${nameLeft(guessesLeft(now, cid))}` : why || `Vous pouvez sceller un nom avant chaque indice. ${nameLeft(guessesLeft(now, cid))} La page d'un navire dit son âge, sa taille et ses derniers voyages.`),
      h('div.tri-suspects', X.list.filter((x) => X.left.includes(x.id)).map(one)),
      out.length ? h('p.small.muted', [h('span', 'Écartés :'), ' ', h('span.tri-out', { 'data-no-tr': '' }, out.map((x) => x.name).join(', '))]) : null,
      open.length ? h('h3', 'Les noms ouverts') : null, open.length ? h('ul.tri-clues', open.map((g) => h('li', `${state.companies[g.cid].name} avait nommé « ${paintEntry(now, g.ship).name} ».`))) : null];
  },
  alerts(state, now, cid, add) {
    const X = now.data;
    if (!X.found && X.clues.length > 1 && !guessWhy(state, cid)) add('info', '🔱', `Qui a le tableau ? Encore ${X.left.length} navires possibles, et vous pouvez sceller un nom avant le ${date(nextClue(now), true)}.`, { trident: true }, ['Qui a le tableau ?', `un nom à sceller avant le ${date(nextClue(now), true)}`]);
  },
};

// ---------- La bouteille à la mer ----------
const water = (state, at) => { const c = at && currentAt(at.lon, at.lat); return c ? `courant de ${num1(c.kn)} nœud ${WAY[wayWord(c.ux, c.uy)]}` : 'aucun courant ici'; };
const throwButton = (app, s, redraw = null) => {
  const { state, ctx } = app, why = throwWhy(state, s.owner, seaAt(ctx, s));
  return why ? h('span.small.muted', why) : h('button.btn.small', { onclick: () => { app.act(() => throwBottle(state, ctx, s.id)); redraw?.(); } }, 'Jeter une bouteille ici');
};
const ducks = {
  score: (r) => `${num(r.v)} milles`,
  detail: (now, r) => (now.closed ? null : r.left > 1 ? `${r.left} bouteilles en réserve` : r.left ? '1 bouteille en réserve' : null),
  absent: 'Aucune bouteille',
  ship(app, now, ship) {
    if (ship.status !== 'sea' || !bottlesLeft(now, ship.owner)) return null;
    const at = seaAt(app.ctx, ship);
    return line('🔱 ', h('b', 'La bouteille à la mer'), h('span.muted', `· ${water(app.state, at)}`), throwButton(app, ship));
  },
  act(app, now, cid, redraw) {
    const { state, ctx } = app, mine = bottlesOf(now, cid), left = bottlesLeft(now, cid), far = mine.reduce((a, b) => (!a || b.nm > a.nm ? b : a), null);
    const at = left ? shipsOf(state, cid).map((s) => ({ s, at: seaAt(ctx, s) })).filter((x) => x.at).map((x) => ({ ...x, kn: currentAt(x.at.lon, x.at.lat)?.kn || 0 })).sort((a, b) => b.kn - a.kn) : [];
    return [h('h3', 'Vos bouteilles'), h('p.small', left > 1 ? `Encore ${left} à jeter. Plus elles partent tôt, plus elles vont loin.` : left ? 'Encore une à jeter.' : 'Vos trois bouteilles sont à la mer.'),
      ...mine.map((b) => h('div.tri-row.tri-mate', { class: b === far ? 'on' : '' }, [h('b.tri-num', { style: { '--road': state.companies[cid].color } }, String(b.n)), h('div.tri-row-main', [h('div', b.land ? 'Échouée' : b.run ? `Elle a fait ${num(b.run)} milles hier` : 'Elle vient de partir'), h('div.small.muted', `jetée du ${b.ship} le ${date(b.t, true)}${b.land ? '' : ` · ${water(state, b)}`}`)]), h('b', `${num(b.nm)} milles`)])),
      mine.length ? h('button.btn.small', { onclick: () => showOnMap(app, mine.flatMap((b) => [{ lon: b.lon0, lat: b.lat0 }, b])) }, 'Voir vos bouteilles sur la carte') : null,
      left ? h('h3', 'Vos navires en mer') : null, ...(left ? (at.length ? at.map(({ s, at: p }) => row(state, s, `${whereIs(state, s)} · ${water(state, p)}`, throwButton(app, s, redraw))) : [h('p.muted.small', 'Aucun de vos navires n\'est en mer.')]) : []),
      h('p.muted.small', 'La force affichée est celle d\'un été ordinaire. Cet été, chaque courant va plus vite ou moins vite : on le voit en regardant une bouteille dériver.'), showCurrents(app, redraw)];
  },
  alerts(state, now, cid, add) {
    const n = bottlesLeft(now, cid);
    if (n && now.end - state.t > 20 * D && state.t - now.t0 > 10 * D && shipsOf(state, cid).some((s) => s.status === 'sea')) add('info', '🔱', n > 1 ? `Il vous reste ${n} bouteilles à jeter : plus elles partent tôt, plus elles vont loin.` : 'Il vous reste une bouteille à jeter : plus elle part tôt, plus elle va loin.', { trident: true }, ['La bouteille à la mer', n > 1 ? `${n} bouteilles à jeter` : 'une bouteille à jeter']);
  },
};

export const SEA = { race, call, whales, brief, paint, ducks };
