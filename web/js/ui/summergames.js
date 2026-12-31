// Les écrans des défis de la deuxième vague (doc 19) : le sans-faute, la vieille dame, la bouteille, les deux villes, le grand
// ouvrage, la cargaison de Max, les associés. Par jeu : score et detail (une ligne du classement), absent (qui n'y est pas), act
// (la fenêtre : ce que l'on fait), ship (la ligne sur la page d'un navire), alerts (les notifications importantes). Le reste, commun
// à tous les jeux, est dans ui/challenge.js.
import { PORTS, FLAGS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { GOODS } from '../data/goods.js';
import { TRIDENT } from '../data/trident.js';
import { ageYears } from '../sim/economy.js';
import { boxLeft, contractById, isIdle, portName, shipById, shipsOf } from '../sim/core.js';
import { freeShips, loadPiece, passContract, passWhy, sellOddHere } from '../sim/trident/acts.js';
import { live, matesOf, summerProfit } from '../sim/trident/kit.js';
import { isEntered } from '../sim/trident/enter.js';
import { bottleResult, bottleShip, refuseBottle } from '../sim/trident/bottle.js';
import { leadingCity, votesFor } from '../sim/trident/cities.js';
import { atSea, lightWorks, pieceOf, pieceWhy } from '../sim/trident/light.js';
import { loadOdd, loadOddWhy, oddLoad, oddPrice, sellOddWhy } from '../sim/trident/cargo.js';
import { shipDwt } from '../sim/tech.js';
import { wonBonusBox } from './homebonus.js';
import { flagSVG } from './flags.js';
import { lockEl } from './tile.js';
import { GUEST } from './guestgames.js';
import { h, bar, confirmBox, date, days, money, num, num1, tonnes } from './dom.js';
import { stopRows } from './stoprow.js';
import { badge, errandTick, goingTo, headed, leaveTo, portButton, reach, row, signed, signUp, sumLine, whereIs, line } from './summerkit.js';
import { SEA } from './summersea.js';

const D = 24;
const flag = (port) => h('span.tri-flag.small', { title: FLAGS[PORTS[port].flag].name, html: flagSVG(PORTS[port].flag) });
const goodName = (g) => { const n = GOODS[g].name; return n[1] === n[1].toLowerCase() ? n[0].toLowerCase() + n.slice(1) : n; }; // « céréales », mais « GPL »
const points = (n) => (n > 1 ? `${n} points` : `${n} point`);
const percent = (v) => (v < 0 ? `−${num(-v)} %` : `${num(v)} %`);
const cityVotes = (n) => `${n} voix`;

// Ce qu'un ouvrage fait du port (sim/trident/light.js lightWorks), en une ligne.
const DOCK_WORDS = { vehicules: 'un terminal à voitures', frigo: 'un terminal frigorifique', conteneurs: 'un terminal à conteneurs', chimique: 'un terminal chimique', gpl: 'un terminal à gaz (GPL)', gnl: 'un terminal à gaz (GNL)', lourd: 'un quai pour colis lourds' };
export function workWords(w) {
  if (w.k === 'deep') return ['Un port plus profond', `${w.draft} mètres d'eau de plus : de plus grands navires y entrent.`];
  if (w.k === 'yard') return ['Un grand chantier naval', 'Toutes les réparations, et des navires neufs livrés sur place.'];
  const [good] = Object.keys(w.imp);
  return ['Un nouveau terminal', `Le port reçoit ${DOCK_WORDS[w.terminals[0]]}, et se met à acheter : ${goodName(good)}.`];
}

const share = (ship) => Math.ceil((shipDwt(ship) * TRIDENT.streak.load) / 100) * 100; // les trois quarts de sa cale, à la centaine
export const SUMMER = {
  ...GUEST, // ui/guestgames.js
  ...SEA, // les jeux en pleine mer et le tableau (ui/summersea.js)
  streak: {
    score: (r) => `${num(r.v)} milles`,
    detail: (now, r) => (!now.closed && r.run > 0 ? `série en cours : ${num(r.run)}` : null),
    absent: 'Pas de navire choisi',
    ship(app, now, ship, to) {
      if (!isEntered(now, ship)) return null;
      const S = now.data.seen[ship.owner], q = ship.cargo?.qty || 0;
      return line('🔱 ', h('b', `Le sans-faute : ${num(S?.run || 0)} milles de suite`), S?.best > (S?.run || 0) ? h('span.muted', `· votre meilleure série : ${num(S.best)}`) : null,
        to && q < share(ship) ? h('span.neg', q ? `⚠ Moins de ${tonnes(share(ship))} à bord : cette livraison arrêterait la série.` : '⚠ Un voyage à vide arrête la série.') : null);
    },
    act: (app, now, cid, redraw) => signUp(app, now, cid, redraw, {
      mine(s) {
        const S = now.data.seen[cid];
        return [row(app.state, s, `${SHIP_TYPES[s.type].name} · ${whereIs(app.state, s)}`, h('b.tri-big', `${num(S?.run || 0)} milles de suite`), 'on'),
          h('p.small', S?.best ? `Votre meilleure série : ${num(S.best)} milles. C'est elle qui compte.` : `Il lui faut ${tonnes(share(s))} au moins à chaque livraison, les trois quarts de sa cale.`)];
      },
      sub: (s) => `${SHIP_TYPES[s.type].name} · ${num1(SHIP_TYPES[s.type].speed)} nœuds · ${reach(SHIP_TYPES[s.type])} · ${tonnes(share(s))} au moins à chaque voyage`,
    }),
  },
  dance: {
    score: (r) => points(r.v),
    detail: (now, r) => (r.n ? (r.n > 1 ? `${r.n} contrats` : '1 contrat') : null),
    absent: 'Pas de navire choisi',
    ship(app, now, ship) {
      if (!isEntered(now, ship)) return null;
      const age = Math.floor(ageYears(app.state, ship)), S = now.data.seen[ship.owner];
      return line('🔱 ', h('b', `La vieille dame danse encore : ${points(S?.pts || 0)}`), h('span.muted', `· chaque contrat livré à l'heure en rapporte ${age}`));
    },
    act: (app, now, cid, redraw) => signUp(app, now, cid, redraw, {
      none: `Aucun de vos navires n'a plus de ${TRIDENT.dance.age} ans. Le courtier en vend souvent.`,
      sort: (a, b) => ageYears(app.state, b) - ageYears(app.state, a),
      mine(s) {
        const S = now.data.seen[cid], age = Math.floor(ageYears(app.state, s));
        return [row(app.state, s, `${SHIP_TYPES[s.type].name}, ${age} ans · ${whereIs(app.state, s)}`, h('b.tri-big', points(S?.pts || 0)), 'on'), h('p.small', `Chaque contrat livré à l'heure lui rapporte ${age} points.`)];
      },
      sub: (s) => `${SHIP_TYPES[s.type].name} · ${Math.floor(ageYears(app.state, s))} points par contrat · ${num1(SHIP_TYPES[s.type].speed)} nœuds · ${reach(SHIP_TYPES[s.type])}`,
    }),
  },
  bottle: {
    score: (r) => (r.gone ? 'Navire rendu ou perdu' : money(r.v, true)),
    ranked: (r) => !r.gone && r.ok,
    detail: () => null,
    absent: 'Navire rendu',
    ship(app, now, ship) {
      if (!ship.lent || now.data.ship[ship.owner] !== ship.id) return null;
      const v = bottleResult(app.state, ship);
      return line('🔱 ', h('b', `Prêté par Augustin : ${money(v, true)} depuis le 1er juin`), h('span.muted', `· ${money(Math.max(0, boxLeft(ship)))} dans sa caisse pour des marchandises`),
        ship.status === 'sea' && ship.voyage.eta > now.end ? h('span.neg', '⚠ Il arrivera après le 31 août : ce voyage ne comptera pas.') : null);
    },
    act(app, now, cid, redraw) {
      const { state, ctx } = app, s = bottleShip(state, cid);
      if (now.data.no[cid]) return [h('p', 'Vous avez rendu le caboteur. Rien d\'autre à faire cet été.')];
      if (!s) return [h('p.muted', 'Votre caboteur est perdu : rien à montrer fin août.')];
      const v = bottleResult(state, s), idle = isIdle(s) && !s.cargo && !s.dark;
      return [h('h3', 'Le caboteur d\'Augustin'), row(state, s, `${SHIP_TYPES[s.type].name}, ${TRIDENT.bottle.age} ans · ${whereIs(state, s)}`, h('button.btn.small.primary', { onclick: () => leaveTo(app, 'ship', s.id) }, 'Le navire'), 'on'),
        sumLine('Ce qu\'il a gagné depuis le 1er juin', money(v, true), 'total'), sumLine('Dans sa caisse, pour acheter des marchandises', money(Math.max(0, boxLeft(s)))),
        s.status === 'sea' && s.voyage.eta > now.end ? h('p.small.warn-text', `⚠ Il arrivera le ${date(s.voyage.eta, true)}, après le 31 août : ce voyage ne comptera pas.`) : null,
        h('p.muted.small', `Carburant, droits de port, équipage et réparations sont déduits. Il n'entre pas dans votre flotte : ni vente, ni équipement. Il est parti de ${portName(now.data.port)}, le même quai pour tout le monde.`),
        idle ? h('button.btn.small.ghost', { onclick: async () => { if (!(await confirmBox('Rendre le caboteur ?', 'Il repart tout de suite avec sa caisse. Ce qu\'il a gagné reste à vous, mais vous ne jouez plus cet été.', 'Le rendre'))) return; app.act(() => refuseBottle(state, ctx, cid)); redraw(); } }, 'Non merci, je le rends') : null];
    },
    alerts(state, now, cid, add) {
      const s = bottleShip(state, cid);
      if (s && s.status === 'port' && isIdle(s) && !s.cargo && !s.plan && now.end - state.t < 21 * D && now.end - state.t > 4 * D) add('info', '🔱', `Le ${s.name}, prêté par Augustin, attend à ${portName(s.port)} : encore ${days((now.end - state.t) / D)} pour gagner avec lui.`, { ship: s.id }, [s.name, 'le défi finit bientôt']);
    },
  },
  cities: {
    score: (r) => cityVotes(r.v),
    detail: (now, r) => [r.other ? `${r.other} pour l'autre ville` : null, now.closed ? null : `${r.left} en réserve`].filter(Boolean).join(' · ') || null,
    act(app, now, cid) {
      const { state } = app, [a, b] = now.data.ports, all = votesFor(now, a) + votesFor(now, b), lead = all ? leadingCity(now) : null, C = TRIDENT.cities;
      const city = (p) => {
        const n = votesFor(now, p), mine = now.data.votes[p][cid]?.n || 0, P = PORTS[p];
        return h('div.tri-city', { class: p === lead ? 'lead' : '' }, [h('div.tri-city-head', [flag(p), h('b', portName(p)), portButton(app, p, 'Le port')]),
          h('div.tri-big', cityVotes(n)), h('div.tri-fill', [bar(all ? n / all : 0, { good: 0, warn: 0 })]), h('div.small', mine ? `dont ${mine} de vous` : 'aucune de vous'),
          h('div.small.muted', [h('span', 'Elle achète :'), ' ', ...Object.keys(P.imp).filter((g) => GOODS[g]).flatMap((g, i) => [i ? ', ' : null, h('span', goodName(g))])])]);
      };
      const going = goingTo(app, shipsOf(state, cid), (to) => now.data.ports.includes(to));
      return [h('h3', 'Quelle ville aura son port ?'), h('div.tri-two', [city(a), city(b)]),
        h('p.small', `La ville élue y gagne pour de bon : un port plus grand d'une taille, et ${C.draft} mètres d'eau en plus.`),
        h('h3', 'Vos navires en route'), ...(going.length ? going : [h('p.muted.small', 'Aucun de vos navires n\'y va. Chaque livraison donne une voix, au déchargement.')])];
    },
  },
  light: {
    score: (r) => points(r.v),
    detail: (now, r) => (!now.closed && r.sea ? (r.sea > 1 ? `${r.sea} pièces en mer` : '1 pièce en mer') : r.n ? (r.n > 1 ? `${r.n} pièces` : '1 pièce') : null),
    ship(app, now, ship, to) {
      const { state } = app, p = pieceOf(now, ship), site = now.data.port;
      if (p) return line('🔱 ', h('b', `Une pièce du grand ouvrage à bord : ${points(p.pts)} au chantier de ${portName(site)}`), to && to !== site ? h('span.muted', `· il va d'abord à ${portName(to)}`) : null);
      if (isIdle(ship) && now.data.pieces.some((x) => x.port === ship.port && x.home == null)) {
        const why = pieceWhy(state, ship.owner, ship.port, ship), x = now.data.pieces.find((y) => y.port === ship.port);
        return why ? line('🔱 ', h('span.muted', why)) : line('🔱 ', h('span', `Une pièce du grand ouvrage attend ici (${points(x.pts)}).`), ' ', h('button.btn.small', { onclick: () => app.act(() => loadPiece(state, ship.id), { sound: 'crates' }) }, 'La charger (une demi-journée)'));
      }
      return null;
    },
    act(app, now, cid, redraw) {
      const { state } = app, X = now.data, home = X.pieces.filter((p) => p.home != null).length, ships = shipsOf(state, cid), sea = atSea(now, cid);
      const state1 = (p) => (p.home != null ? h('span.pos', `au chantier, ${state.companies[p.by].name}`) : p.ship != null ? h('span.muted', p.by === cid ? `à bord du ${shipById(state, p.ship).name}` : `en mer, ${state.companies[p.by].name}`) : h('span', 'à prendre'));
      const here = ships.filter((s) => isIdle(s) && !pieceWhy(state, cid, s.port, s)), carry = ships.filter((s) => pieceOf(now, s)), pts = (s) => h('b', points(pieceOf(now, s).pts));
      const free = ships.filter((s) => !pieceOf(now, s)), take = X.pieces.filter((p) => p.home == null && p.ship == null && !free.some((s) => s.errand?.k === 'piece' && s.errand.port === p.port)).map((p) => p.port), bound = free.filter((s) => s.errand?.k === 'piece').length;
      const going = sea < TRIDENT.light.sea ? goingTo(app, free.filter((s) => !s.stop), (to) => X.pieces.some((p) => p.port === to && p.home == null)) : [];
      const stops = stopRows(app, free.filter((s) => s.stop || !take.includes(headed(state, s))), take, redraw, { offer: sea + bound < TRIDENT.light.sea, what: (port) => `Pièce à prendre : ${points(X.pieces.find((p) => p.port === port).pts)}` });
      return [h('h3', `Le chantier de ${portName(X.port)}`), h('div.tri-fill', [bar(home / X.pieces.length, { good: 0, warn: 0 }), h('b', home > 1 ? `${home} pièces sur ${X.pieces.length}` : `${home} pièce sur ${X.pieces.length}`)]),
        h('p.small', 'Si les neuf arrivent, le vainqueur choisit ce que ce port devient. Sinon rien n\'est bâti, mais celui qui a le plus aidé gagne quand même le port.'),
        h('div.tri-works', lightWorks(X.port).map((w) => { const [title, sub] = workWords(w); return h('div.tri-work', [h('b', title), h('span.small', sub)]); })), portButton(app, X.port, 'Voir le port'),
        h('h3', 'Les neuf pièces'), h('div.tri-pieces', X.pieces.map((p) => h('div.tri-piece', { class: p.home != null ? 'home' : p.ship != null ? 'sea' : '' }, [h('b.tri-pts', `+${p.pts}`), portButton(app, p.port), h('span.small.muted', `${num(p.nm)} milles`), h('span.small', state1(p))]))),
        carry.length ? h('h3', 'À bord de vos navires') : null, ...carry.flatMap((s) => { const r = stopRows(app, [s], [X.port], redraw, { side: pts }); return r.length ? r : [row(state, s, whereIs(state, s), pts(s), 'on')]; }),
        here.length ? h('h3', 'À charger tout de suite') : null, ...here.map((s) => row(state, s, `à quai à ${portName(s.port)}`, h('button.btn.small.primary', { onclick: () => { app.act(() => loadPiece(state, s.id), { sound: 'crates' }); redraw(); } }, 'La charger (une demi-journée)'))),
        ...going, ...stops,
        here.length || carry.length || stops.length ? null : h('p.muted.small', 'Un navire qui passe par l\'un de ces ports peut prendre sa pièce, même avec une cargaison à bord.')];
    },
    alerts(state, now, cid, add) {
      for (const s of shipsOf(state, cid)) if (pieceOf(now, s) && now.end - state.t < 21 * D && headed(state, s) !== now.data.port) add('watch', '🔱', `Le ${s.name} porte une pièce du grand ouvrage : elle ne compte que si elle arrive à ${portName(now.data.port)} avant le 31 août.`, { ship: s.id }, [s.name, `pièce attendue à ${portName(now.data.port)}`]);
    },
  },
  cargo: {
    score: (r) => (r.ok ? money(r.v) : 'Pas encore vendue'),
    detail: (now, r) => (r.ok ? `vendue à ${portName(r.port)}` : null),
    ship(app, now, ship, to) {
      const { state } = app, cid = ship.owner, l = oddLoad(now, cid);
      if (l?.ship !== ship.id || now.data.sold[cid]) return null;
      if (l.from == null) return line('🔱 ', h('span', `${now.data.good} : la cargaison de Max montera à bord à sa prochaine escale.`));
      const why = isIdle(ship) ? sellOddWhy(state, cid, ship.port) : 'en route', tick = to && why ? errandTick(app, ship, to) : null;
      return line('🔱 ', h('b', `${now.data.good} : la cargaison de Max est sur le pont.`), why ? tick || h('span.muted', to ? `${portName(to)} n'en achète pas.` : `${portName(ship.port)} n'en achète pas.`) : h('button.btn.small', { onclick: () => app.act(() => sellOddHere(state, ship.id), { sound: 'cash' }) }, `La vendre ici · ${money(oddPrice(state, now, ship.port))}`));
    },
    act(app, now, cid, redraw) {
      const { state, ctx } = app, X = now.data, S = X.sold[cid], l = oddLoad(now, cid), s = l && shipById(state, l.ship), out = [h('h3', X.good)];
      if (S) out.push(h('p.tri-big', `Vendue à ${portName(S.port)} : ${money(S.price)}`));
      else if (s) {
        const sell = l.from != null && isIdle(s) && !sellOddWhy(state, cid, s.port);
        // Déjà en voyage : les ports où il peut s'arrêter en chemin pour la vendre, celui qui laisse le plus d'abord (ui/stoprow.js).
        const stops = sell || s.errand && !s.stop ? [] : stopRows(app, [s], Object.keys(X.k).filter((p) => p !== l.from), redraw, { many: true, worth: (p) => oddPrice(state, now, p), what: (p) => `${money(oddPrice(state, now, p))} au cours d'aujourd'hui` });
        if (!s.stop || !stops.length) out.push(row(state, s, l.from == null ? `${whereIs(state, s)} · elle montera à bord à la prochaine escale` : `${whereIs(state, s)} · chargée à ${portName(l.from)}`, sell ? h('button.btn.small.primary', { onclick: () => { app.act(() => sellOddHere(state, s.id), { sound: 'cash' }); redraw(); } }, `La vendre ici · ${money(oddPrice(state, now, s.port))}`) : headed(state, s) ? errandTick(app, s, headed(state, s)) : h('button.btn.small', { onclick: () => leaveTo(app, 'ship', s.id) }, 'Le navire'), 'on'));
        out.push(...stops);
      } else {
        const ships = freeShips(state, cid).filter((x) => !loadOddWhy(state, cid, x)), late = ships.length ? null : loadOddWhy(state, cid, freeShips(state, cid)[0]);
        out.push(h('p.small', `Une drôle de cargaison, sur le pont, à côté de la vôtre. Son prix normal : ${money(X.base)}.`));
        out.push(...(ships.length ? [h('h3', 'Quel navire la porte ?'), ...ships.map((x) => row(state, x, `${SHIP_TYPES[x.type].name} · ${whereIs(state, x)} · ${num1(SHIP_TYPES[x.type].speed)} nœuds · ${reach(SHIP_TYPES[x.type])}`, h('button.btn.small.primary', { onclick: () => { app.act(() => loadOdd(state, cid, x.id), { sound: 'crates' }); redraw(); } }, 'La charger')))] : [lockEl(late || 'Aucun navire pour la porter.')]));
      }
      const from = s && !S ? (s.status === 'sea' ? s.voyage.to : s.port) : null, speed = s ? SHIP_TYPES[s.type].speed : 0;
      const list = Object.keys(X.k).map((p) => ({ p, v: oddPrice(state, now, p), up: X.was[p] == null ? 0 : X.k[p] - X.was[p], low: X.hit[p] > state.t, nm: from && from !== p ? ctx.distanceInfo(from, p)?.nm : null })).sort((a, b) => b.v - a.v);
      return [...out, h('h3', 'Les douze ports qui l\'achètent'), h('p.muted.small', from ? `Les cours bougent chaque lundi. Les jours de mer sont comptés depuis ${portName(from)}.` : 'Les cours bougent chaque lundi.'),
        h('div.tri-prices', list.map((x) => h('div.tri-price', { class: l?.from === x.p ? 'off' : '' }, [portButton(app, x.p), h('b', { class: x.v >= X.base * 1.1 ? 'pos' : x.v <= X.base * 0.9 ? 'neg' : '' }, money(x.v)), h('span.small', { class: x.up > 0.004 ? 'pos' : x.up < -0.004 ? 'neg' : 'muted' }, x.up > 0.004 ? '▲' : x.up < -0.004 ? '▼' : '–'),
          h('span.small.muted', l?.from === x.p ? 'chargée ici' : x.low ? `vente récente, encore ${days(Math.max(1, (X.hit[x.p] - state.t) / D))}` : x.nm ? `≈ ${days(x.nm / (24 * speed))}` : '')])))];
    },
    alerts(state, now, cid, add) {
      const l = oddLoad(now, cid);
      if (l && !now.data.sold[cid] && now.end - state.t < 21 * D) add('watch', '🔱', `La cargaison de Max est encore à bord du ${shipById(state, l.ship)?.name} : elle ne vaut plus rien après le 31 août.`, { trident: true }, ['La cargaison de Max', 'à vendre avant le 31 août']);
    },
  },
  pairs: {
    score: (r, now) => (now.closed ? signed(r.v - 100) : percent(r.v)), // l'été n'est pas fini : ce qui est gagné de la barre, pas une chute
    detail: (now) => (now.closed ? null : 'de la barre'),
    act(app, now, cid) {
      const { state } = app, team = now.data.teams.find((t) => t.includes(cid)) || [], mates = matesOf(state, cid), c = state.companies[cid], held = contractById(state, now.data.passed[cid]);
      const part = (id) => { const o = state.companies[id], got = summerProfit(state, o), base = now.data.bar[id]; return h('div.tri-row.tri-mate', { class: id === cid ? 'on' : '' }, [badge(o, 34), h('div.tri-row-main', [h('div.tri-name', { 'data-no-tr': '' }, o.name), h('div.small.muted', id === cid ? `${money(got)} gagnés cet été · la barre : ${money(base)}` : `siège à ${portName(o.homePort)}`)]), h('b', `${percent((got / Math.max(1, base)) * 100)} de la barre`)]); };
      return [h('h3', team.length > 2 ? 'Votre équipe de trois' : 'Votre équipe'), ...team.filter((id) => !state.companies[id].bankrupt).map(part),
        h('p.muted.small', 'La barre de chacun : ce que sa compagnie a gagné l\'été dernier, ou une part de ce qu\'elle vaut. À 100 %, elle a fait aussi bien. L\'équipe a la moyenne.'),
        ...(mates.length ? [h('h3', 'Ce que vous partagez'), ...mates.map((id) => wonBonusBox(state.companies[id].homePort, c, false) || h('p.small', `${portName(state.companies[id].homePort)} n'a pas d'avantage de port d'attache.`)),
          h('p.small', held && held.takenBy === null && held.reservedUntil > state.t ? `Le contrat que vous avez passé, de ${portName(held.from)} à ${portName(held.to)}, est gardé jusqu'au ${date(held.reservedUntil, true)}.` : `Un contrat que vos navires ne peuvent pas prendre ? Sur la page d'un navire à quai, « Passer à… » le garde ${TRIDENT.pairs.pass} jours pour votre associée. Un seul à la fois.`)] : [h('p.muted', 'Votre associée a disparu : vous jouez sans elle.')])];
    },
  },
};

// « Passer à… » sur un contrat du port (ui/panel-ship-contracts.js), l'été des associés : un bouton par associée, ou rien.
export function passButtons(app, cid, c) {
  const { state } = app;
  if (!live(state, 'pairs') || passWhy(state, cid, c)) return [];
  return matesOf(state, cid).map((id) => h('button.btn.small.ghost', { title: `Il lui est gardé ${TRIDENT.pairs.pass} jours, sans regarder sa confiance. Un seul contrat à la fois.`, onclick: () => app.act(() => passContract(state, cid, c.id, id)) }, `Passer à ${state.companies[id].name}`));
}
