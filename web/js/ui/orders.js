// Ordres permanents sur la fiche du navire (sim/orders.js) : la rangée « Ordres » sous la ligne d'état,
// la case « ligne régulière » de la carte d'appareillage, la fenêtre du capitaine à la barre, et la reprise
// en main (son prix est dit avant de confirmer : règle 1).
import { SHIP_TYPES, CREW_LEVELS } from '../data/ships.js';
import { GOODS, isSealed } from '../data/goods.js';
import { portName } from '../sim/core.js';
import * as O from '../sim/orders.js';
import { jobKind } from '../sim/dark.js';
import { BIG_KINDS } from '../sim/bigjob.js';
import * as crew from '../sim/crew.js';
import { seaLearnK } from '../sim/home.js';
import { loadText } from '../sim/trident/mandate.js';
import { shipDwt } from '../sim/tech.js';
import { h, money, tonnes, pctOf, dialog } from './dom.js';
import { scenesOn, helmScenesOn, setHelmScenesOn } from './scenes.js';
import { sceneShipOf } from './sceneship.js';

const linePorts = (o) => `${portName(o.a)} ⇄ ${portName(o.b)}`;
const refusals = (L) => [!L.pirates && 'pirates', !L.embargo && 'embargo', !L.polluting && 'cargaisons polluantes', !L.oil && 'pétrole'].filter(Boolean);

// Ce que fait le navire sous ordres, en une ligne (fiche, flotte).
export function ordersText(state, ship) {
  const o = ship.orders;
  if (!o) return null;
  if (o.kind === 'line') return o.trade ? `↻ Ligne ${linePorts(o)} · ${GOODS[o.trade.good].name.toLowerCase()} au départ de ${portName(o.trade.at)}` : `↻ Ligne ${linePorts(o)} · contrats`;
  const no = refusals(o.limits), fee = money(O.captainFeeDay(state, ship));
  const fav = o.limits.favour && GOODS[o.limits.favour] ? GOODS[o.limits.favour].name.toLowerCase() : null; // sa marchandise préférée
  if (fav) return no.length ? `🧭 Capitaine à la barre · ${fee}/jour · préfère : ${fav} · jamais : ${no.join(', ')}` : `🧭 Capitaine à la barre · ${fee}/jour · préfère : ${fav}`;
  return no.length ? `🧭 Capitaine à la barre · ${fee}/jour · jamais : ${no.join(', ')}` : `🧭 Capitaine à la barre · ${fee}/jour`;
}

// Ce qu'il y a dans les cales, au bout de la rangée Ordres : « À bord : » puis l'icône de la marchandise et le
// tonnage, ou « vide » (choix du propriétaire, 2026-11-30 : l'icône suffit, le nom et le remplissage au survol).
function holdTag(ship) {
  const cap = shipDwt(ship), c = ship.cargo;
  const label = h('span.orders-hold-label', 'À bord :');
  if (ship.dark) { // une affaire noire prend les cales comme une autre cargaison (choix du propriétaire, 2026-12-22)
    const K = ship.dark.big ? BIG_KINDS[ship.dark.kind] : jobKind(ship.dark);
    return h('span.tag.orders-hold', { title: ship.dark.kind === 'supply' ? `${K.name} : cales prises jusqu'au rendez-vous.` : `${K.name} pour ${portName(ship.dark.to)} : cales prises jusqu'à la livraison.` },
      [label, h('span', K.icon), h('b', ship.dark.kind === 'vip' ? 'passager' : 'cargaison noire')]);
  }
  if (!c) return h('span.tag.orders-hold.vide', { title: `Cales vides : ${tonnes(cap)} de capacité.` }, [label, h('span', 'vide')]);
  const G = GOODS[c.good];
  if (isSealed(c.good)) return h('span.tag.orders-hold', { title: G.name }, [label, h('span', G.icon), h('b', loadText(c))]);
  return h('span.tag.orders-hold', { title: `${G.name} · cales remplies à ${pctOf(c.qty / cap)} : ${tonnes(c.qty)} sur ${tonnes(cap)}.` },
    [label, h('span', G.icon), h('b', tonnes(c.qty))]);
}

// La rangée de la cargaison (lead : la pastille d'état, panel-ship-head.js, quand il y en a une ; tail : ce qui suit), puis la
// rangée « Ordres » quand une puce est gagnée : joueur à la barre, ligne régulière, capitaine à la barre (conditions au survol).
export function ordersRow(app, ship, lead = null, tail = []) {
  const { state } = app;
  if (ship.status === 'laidup') return null;
  const o = ship.orders;
  const kind = o?.kind || 'main';
  const lineNo = O.lineWhy(ship), capNo = O.captainWhy(ship);
  const chip = (id, label, title, onclick) => h('button.chip', { class: kind === id ? 'active' : '', title, onclick }, label);
  // Seules les puces gagnées se montrent (revue débutants, 2026-11-30) : tant que rien n'est débloqué, pas de rangée
  // « Ordres » ; l'onglet Équipage dit comment gagner la ligne régulière et le capitaine.
  const lineOpen = kind === 'line' || !lineNo, capOpen = kind === 'captain' || !capNo;
  const box = h('div.orders', [
    h('div.chips.orders-row', [lead, holdTag(ship), ...tail]),
    lineOpen || capOpen ? h('div.chips.orders-row', [
      h('span.orders-label', 'Ordres :'),
      chip('main', 'Joueur à la barre', 'Vous donnez vous-même chaque ordre.', () => { if (o) takeBackFlow(app, ship); }),
      lineOpen ? chip('line', '↻ Ligne régulière', 'Le navire fait la navette entre deux ports, sans vous : cochez « ligne régulière » au moment d\'appareiller.', () => lineFlow(app, ship)) : null,
      capOpen ? chip('captain', '🧭 Capitaine à la barre', 'Le capitaine choisit lui-même contrats et cargaisons, dans vos limites, contre des honoraires.', () => captainDialog(app, ship)) : null,
    ]) : null,
  ]);
  if (o) {
    // Une ligne chacune ; quand il vous appelle et ce que coûte de reprendre la barre, au survol.
    box.append(h('div.risk-box.compact.orders-box', [
      h('div.risk-line', { title: o.kind === 'line'
        ? 'Il s\'arrête et vous appelle si la marge passe sous zéro, si un nouveau risque apparaît sur la route, si l\'argent manque ou si une décision vous revient.'
        : `Il vous appelle si rien ne convient depuis ${O.ORDERS.callDays} jours, si un risque a changé depuis votre accord ou si une décision vous revient. Reprendre la barre sans qu'il vous ait appelé : le vieux briscard quitte le navire.` }, [h('b', ordersText(state, ship))]),
      o.calling ? h('div.risk-line.warn-text', { title: 'Réglez le problème puis relancez, ou reprenez la barre : sans frais, puisqu\'il vous a appelé.' }, `📣 Il vous appelle : ${o.calling}.`) : null,
      o.calling ? h('div.chips', [
        h('button.chip', { onclick: () => app.act(() => O.resumeOrders(state, ship.id)) }, o.asks ? '▶ Accepter ce risque' : '▶ Relancer'),
        o.kind === 'captain' ? h('button.chip', { onclick: () => captainDialog(app, ship) }, 'Modifier les limites') : null,
        h('button.chip', { onclick: () => takeBackFlow(app, ship) }, 'Reprendre la barre'),
      ]) : o.kind === 'captain' ? h('div.chips', [h('button.chip', { onclick: () => captainDialog(app, ship) }, 'Modifier les limites')]) : null,
    ]));
  }
  return box;
}

// Onglet des escales d'un navire sous ordres : ce qu'il fait, à la place des contrats et du départ.
export function ordersTab(app, ship) {
  return h('div', [
    h('p.hint', ship.orders?.kind === 'line'
      ? 'Ce navire est sur sa ligne régulière : il choisit ses chargements et repart seul. Les encaissements restent pour vous.'
      : 'Le capitaine choisit lui-même ses chargements et repart seul. Les encaissements restent pour vous.'),
    h('p.muted.small', 'Pour donner vos ordres vous-même : « Joueur à la barre » dans la rangée Ordres.'),
  ]);
}

// ---------- Ligne régulière ----------
// La case de la carte d'appareillage (seulement si l'équipage le permet), et son résumé une fois cochée.
export function lineTick(app, ship, dest) {
  if (!O.canLine(ship) || O.onOrders(ship)) return null;
  app.form.line ??= {};
  const on = !!app.form.line[ship.id];
  const box = h('div', [h('label.check.line-check', [
    h('input', { type: 'checkbox', checked: on, onchange: (e) => { app.form.line[ship.id] = e.target.checked; app.refresh(); } }),
    ' ↻ En faire une ligne régulière : le navire refait ce trajet en boucle',
  ])]);
  if (on && dest) {
    const trade = lineTrade(ship);
    box.append(h('div.risk-box.compact.orders-box', [
      h('div.risk-line', [h('b', `↻ Ligne ${portName(ship.port)} ⇄ ${portName(dest)}`)]),
      h('div.risk-line', trade
        ? `Aller : ${GOODS[trade.good].icon} ${GOODS[trade.good].name.toLowerCase()} acheté ici (${tonnes(trade.qty)}, comptant), vendu à l'arrivée. Retour : le meilleur contrat pour ${portName(ship.port)}, sinon à vide.`
        : `Chaque sens : le meilleur contrat pour l'autre bout de la ligne ; à vide si un chargement attend en face.`),
      h('div.risk-line', `Entretien : au chantier de l'un des deux ports sous ${O.ORDERS.repairBelow} %. Les risques de la route sont ceux affichés ci-dessus, dans les deux sens.`),
      h('div.risk-line.muted', 'Il s\'arrête et vous appelle si la marge passe sous zéro, si un nouveau risque apparaît sur la route, si l\'argent manque ou si une décision vous revient. Arrêter la ligne est gratuit.'),
    ]));
  }
  return box;
}
// La marchandise de la ligne : la cargaison de négoce achetée ici (sinon une ligne de contrats).
const lineTrade = (ship) => (ship.cargo && !ship.cargo.contractId && ship.cargo.boughtAt === ship.port ? { good: ship.cargo.good, qty: ship.cargo.qty } : null);
export const lineWanted = (app, ship) => !!app.form.line?.[ship.id] && O.canLine(ship) && !O.onOrders(ship);
// Appareiller en ligne : l'ordre est donné avant le départ (le port de départ est un bout de la ligne).
export function startLine(app, ship, dest, speed) {
  const r = app.act(() => O.setLine(app.state, app.ctx, ship.id, { from: ship.port, to: dest, speed, trade: lineTrade(ship) }), { refresh: false });
  if (r?.ok) delete app.form.line[ship.id];
  return !!r?.ok;
}

// La puce « Ligne régulière » : au port, la case du départ ; en route, faire de ce trajet une ligne.
async function lineFlow(app, ship) {
  const { state, ctx } = app;
  if (ship.orders?.kind === 'line') return;
  if (ship.orders?.kind === 'captain' && !(await takeBackFlow(app, ship))) return;
  const v = ship.voyage, from = ship.status === 'sea' ? v?.from : ship.port, to = ship.status === 'sea' ? v?.to : ship.plan?.to;
  if (!to) { app.form.line ??= {}; app.form.line[ship.id] = true; app.open('ship', ship.id, 'depart'); return; }
  const trade = ship.cargo && !ship.cargo.contractId && ship.cargo.boughtAt === from ? { good: ship.cargo.good, qty: ship.cargo.qty } : null;
  const ok = await dialog({
    title: '↻ Ligne régulière',
    body: h('div', [
      h('p', `Faire du trajet en cours une ligne régulière : ${portName(from)} ⇄ ${portName(to)}.`),
      h('p', trade ? `Aller : ${GOODS[trade.good].name.toLowerCase()} acheté à ${portName(from)} (${tonnes(trade.qty)}, comptant). Retour : le meilleur contrat, sinon à vide.` : 'Chaque sens : le meilleur contrat pour l\'autre bout ; à vide si un chargement attend en face.'),
      h('p.muted', 'Il s\'arrête et vous appelle si la marge passe sous zéro, si un nouveau risque apparaît sur la route, si l\'argent manque ou si une décision vous revient.'),
    ]),
    buttons: [{ label: 'Annuler', value: false, kind: 'ghost' }, { label: 'Lancer la ligne', value: true, kind: 'primary' }],
  });
  if (ok) app.act(() => O.setLine(state, ctx, ship.id, { from, to, speed: v?.speed || ship.plan?.speed || SHIP_TYPES[ship.type].speed, trade }));
}

// ---------- Capitaine à la barre ----------
// Un navire vient de gagner son capitaine : le film au milieu, le temps arrêté, et le bouton qui ouvre ses limites (choix du
// propriétaire, 2026-12-29 : « make the captain availability a small peak moment »). La casquette pour le premier de la partie, la
// barre pour le suivant, à tour de rôle. told : ce qu'il reste à dire une fois le film fermé. Rend false si les scènes sont
// coupées : à l'appelant de prévenir par une notification.
export function captainArrives(app, ship, told) {
  if (!scenesOn() || !helmScenesOn()) return false;
  const company = app.state.companies[ship.owner];
  const mute = h('label.check', { title: 'À réactiver dans le menu ☰ (Capitaine à la barre).' }, [
    h('input', { type: 'checkbox', onchange: (e) => setHelmScenesOn(!e.target.checked) }), ' Ne plus montrer ces scènes (juste une notification)']);
  app.bigFilm('helm', {
    title: `Le ${ship.name} a son capitaine`, variant: company.helms % 2 ? 'cap' : 'wheel', color: company.color, logo: company.logo, ship: sceneShipOf(app.state, ship),
    content: [h('p', 'Son vieux briscard peut désormais choisir seul contrats et cargaisons, dans vos limites. Rien ne presse : il vous attend dans la rangée Ordres, en haut de la fiche.'), mute],
    buttons: [{ label: 'Confier le navire', value: 'go', kind: 'primary' }],
  }, async (v) => {
    told();
    if (v !== 'go') return false;
    await captainDialog(app, ship);
    return true; // le temps reste arrêté après le choix
  });
  return true;
}
export async function captainDialog(app, ship) {
  const { state } = app;
  if (!O.canCaptain(ship)) return;
  const L = { ...O.ORDERS.limits, ...(ship.orders?.kind === 'captain' ? ship.orders.limits : ship.captainLimits || {}) };
  // Des limites qui ne lui laissent rien à transporter (un pétrolier sans le pétrole) : dit tout de suite, sous les cases.
  const none = h('p.warn-text', { hidden: !O.nothingAllowed(state, ship, L) }, 'Avec ces limites, ce navire n\'a plus rien à transporter : le capitaine vous appellerait dès le premier port.');
  const check = (key, label) => h('label.check', [h('input', { type: 'checkbox', checked: !L[key], onchange: (e) => { L[key] = !e.target.checked; none.hidden = !O.nothingAllowed(state, ship, L); } }), ` ${label}`]);
  const select = (key, choices, fmt) => h('select.input.orders-select', { onchange: (e) => { L[key] = +e.target.value; } },
    choices.map((c) => h('option', { value: c, selected: c === L[key] || null }, fmt(c))));
  const body = h('div.orders-dialog', [
    h('p', 'Le capitaine choisit lui-même contrats et cargaisons, comme les concurrents, mais sans erreur d\'estimation. Les encaissements restent pour vous.'),
    h('p', [h('b', 'Jamais :')]),
    h('div.orders-checks', [check('pirates', '☠ zones de pirates'), check('embargo', '⚖ pays sous embargo'), check('polluting', 'cargaisons polluantes'), check('oil', '💚 pétrole (vertu −)')]),
    none,
    h('div.orders-fields', [
      h('label', ['Voyage le plus long : ', select('maxDays', O.MAX_DAYS_CHOICES, (d) => `${d} jours`)]),
      h('label', ['Négoce, comptant et sans prêt : ', select('trade', O.TRADE_CHOICES, (v) => (v ? `jusqu'à ${money(v)}` : 'jamais'))]),
      h('label', ['Passage au chantier sous : ', select('repairBelow', [55, 60, 65, 70, 75], (v) => `${v} % d'état`)]),
      h('label', ['Chercher du travail autour : ', select('search', O.SEARCH_CHOICES, (d) => (d ? `jusqu'à ${d} jours de mer à vide` : 'non, il attend ici'))]),
      h('label', ['Marchandise préférée : ', h('select.input.orders-select', { onchange: (e) => { L.favour = e.target.value || null; } }, [
        h('option', { value: '', selected: !L.favour || null }, 'aucune'),
        ...O.favourChoices(state, ship).sort((a, b) => GOODS[a].name.localeCompare(GOODS[b].name, 'fr'))
          .map((g) => h('option', { value: g, selected: g === L.favour || null }, `${GOODS[g].icon} ${GOODS[g].name}`)),
      ])]),
    ]),
    h('p.muted', 'Quand rien ne paie ici, il part à vide vers le meilleur contrat à portée, le trajet à vide compté. Sa marchandise préférée passe avant tout le reste dès qu\'elle rapporte, ici ou à portée (un contrat, ou un achat comptant dans un port qui en vend), dans les limites ci-dessus.'),
    h('p', [h('b', 'Honoraires : '), `${money(O.captainFeeDay(state, ship))} par jour tant qu'il commande, trois fois le salaire d'un marin d'élite (il fait le travail du patron).`]),
    h('p.muted', { title: 'Litige, douane, rançon, glaces : ces décisions vous reviennent. Le niveau perdu se regagne en mer.' }, `Il vous appelle si rien ne convient depuis ${O.ORDERS.callDays} jours ou si une décision vous revient. Reprendre la barre sans son appel : un niveau de Vieux briscards perdu.`),
  ]);
  const ok = await dialog({ title: '🧭 Capitaine à la barre', body, wide: true, buttons: [{ label: 'Annuler', value: false, kind: 'ghost' }, { label: ship.orders?.kind === 'captain' ? 'Enregistrer' : 'Confier le navire', value: true, kind: 'primary' }] });
  if (!ok) return;
  app.act(() => O.setCaptain(state, ship.id, L));
}

// ---------- Reprendre la barre ----------
// Une ligne s'arrête sans frais ; le capitaine aussi s'il vous a appelé. Sinon le prix est dit avant.
export async function takeBackFlow(app, ship) {
  const { state } = app;
  if (!ship.orders) return true;
  if (O.takeBackCost(ship) === 'briscard') {
    const was = CREW_LEVELS[ship.crewWas || 0]?.short || CREW_LEVELS[0].short;
    // Jours de mer pour regagner le palier perdu, au rythme de l'équipage d'avant.
    const k = crew.pointsEarned(ship);
    const st = crew.xpSteps(ship);
    const days = Math.round((st[k - 1] - (k >= 2 ? st[k - 2] : 0)) / crew.learnRate({ crew: ship.crewWas || 0, equipment: ship.equipment }, seaLearnK(state.companies[ship.owner])));
    const ok = await dialog({
      title: 'Reprendre la barre ?',
      body: h('div', [
        h('p', 'Le capitaine ne vous a pas appelé : si vous reprenez la barre, le vieux briscard quitte le navire.'),
        h('p', `La spécialité Vieux briscards perd un niveau, l'équipage redevient ${was} et ce point est à regagner en mer (environ ${days} jours de mer). Le capitaine à la barre ne revient qu'avec lui.`),
      ]),
      buttons: [{ label: 'Garder le capitaine', value: false, kind: 'ghost' }, { label: 'Reprendre la barre', value: true, kind: 'danger' }],
    });
    if (!ok) return false;
  }
  const r = app.act(() => O.takeBack(state, ship.id));
  if (r?.lost) app.toast(`Le vieux briscard quitte le ${ship.name}.`, { kind: 'warn', timeout: 6000 });
  return !!r?.ok;
}
