// Ouragan droit devant (sim/hurricanes.js, choix du propriétaire 2026-12-14) : la fenêtre du choix, contourner ou
// traverser, au milieu de l'écran (choix du propriétaire, 2026-12-31 ; à gauche avant). La carte montre à côté d'elle le navire,
// l'ouragan et le détour (en pointillés, comme une route en préparation ; ui/beside.js). Les deux boutons sont neutres : aucun choix
// par défaut. La case garde le choix pour ce navire (fiche → Équipage).
import { shipById, portName } from '../sim/core.js';
import { stormAhead, hurricaneOptions, decideHurricane, setHurricaneChoice, HURRICANE, stormThe, portStormOf } from '../sim/hurricanes.js';
import { haversineNm, pointAlong } from '../sim/routing.js';
import { realKnots } from '../sim/tech.js';
import { STORM_SINK_BELOW } from '../sim/incidents.js';
import { frameBeside } from './beside.js';
import { h, money, num, pctOf, chance, date, duration, dialog } from './dom.js';
import { GOODS } from '../data/goods.js';

const daysText = (hours) => { const d = String(Math.round((hours / 24) * 10) / 10).replace('.', ','); return hours < 20 ? `${Math.max(1, Math.round(hours))} h` : hours < 36 ? `${d} jour` : `${d} jours`; };
const range = (a, b, f = (x) => num(x)) => (Math.round(a) === Math.round(b) ? f(a) : `${f(a)} à ${f(b)}`);
const pctRange = (r) => (Math.round(r[0] * 100) === Math.round(r[1] * 100) ? pctOf(r[0]) : `${num(r[0] * 100)} à ${pctOf(r[1])}`);
// Pastille de l'ouragan : celle de la carte (papier, bord et texte à la couleur de la force).
export const stormPill = (s, force = Math.round(s.force)) => h('span.storm-pill', { class: force >= 11 ? 'f-hi' : 'f-mid' }, `${s.name} · force ${force}`);

function line(icon, text, { sub = null, tone = '', title = null } = {}) {
  return h('li', { class: tone, title: title || undefined }, [h('span.hur-ic', icon), h('span', [h('b', text), sub ? h('span.sub', sub) : null])]);
}
// Le contrat (ou l'affaire de l'ombre) à l'arrivée, avec ce retard.
function lateLine(late, ship) {
  if (late.dark) return line('⚠', 'Affaire de l\'ombre en retard', { tone: 'bad', sub: 'le gang ne l\'oubliera pas' });
  if (!ship.cargo?.contractId && !ship.dark) return null;
  if (!late.hours) return line('📋', 'Livraison à l\'heure', { tone: 'good' });
  return line('📋', `Contrat en retard de ${duration(late.hours)}`, { tone: 'warn', title: `Pénalité ≈ ${money(late.penalty)}, et la confiance des chargeurs baisse.` });
}

function body(app, ship, o, keep) {
  const { state } = app, a = o.a, c = o.cross, v = o.avoid;
  const eta = (extra) => date(state.t + Math.max(0, (app.ctx.shipRoute(ship).nm - ship.voyage.progress) / realKnots(ship, ship.voyage.speed)) + extra, true);
  const avoidCard = h('div.hur-opt.avoid', [
    h('h3', '↪ Contourner'),
    v ? h('ul', [
      line('⏳', `+${daysText(v.hours)}`, { sub: v.how === 'wait' ? `il attend que ${stormThe(a.s)} passe` : `${num(v.nm)} milles de détour`, title: `Arrivée à ${portName(ship.voyage.to)} vers le ${eta(v.hours)}.` }),
      line('⛽', `+${num(v.fuelT)} t de carburant`, { title: `≈ ${money(v.fuel)}` }),
      v.fuelShort ? line('⚠', 'Pas assez de carburant pour le détour', { tone: 'warn', sub: 'soutage d\'urgence en mer' }) : null,
      lateLine(v.late, ship),
      line('✓', 'Aucun dégât', { tone: 'good' }),
    ]) : h('p.muted', 'Pas de passage par la mer autour de cet ouragan : il faut le traverser.'),
  ]);
  const cargoName = ship.cargo ? (GOODS[ship.cargo.good]?.name || '').toLowerCase() : '';
  const boxes = ['conteneurs', 'vehicules'].includes(ship.cargo?.hold);
  const crossCard = h('div.hur-opt.cross', [
    h('h3', 'Traverser'),
    h('ul', [
      line('⏳', `+${daysText(c.extra)}`, { sub: `${num(HURRICANE.speed * 100)} % de sa vitesse dans ${stormThe(a.s)}`, title: `Arrivée à ${portName(ship.voyage.to)} vers le ${eta(c.extra)}.` }),
      lateLine(c.late, ship),
      line('🔧', `Coque ${pctOf(ship.condition / 100)} → ${range(c.condAfter[0], c.condAfter[1])} %`, { tone: 'warn', title: ship.condition < HURRICANE.worn ? `Réparations ≈ ${range(c.repair[0], c.repair[1], money)} au chantier. Coque déjà fatiguée : dégâts × 1,5.` : `Réparations ≈ ${range(c.repair[0], c.repair[1], money)} au chantier.` }),
      c.cargo ? line('📦', boxes ? `Cargaison à la mer : ${pctRange(c.cargo)}` : `Cargaison avariée : ${pctRange(c.cargo)}`, { tone: c.cargo[1] >= 0.1 ? 'warn' : '', sub: cargoName, title: c.loss[1] ? `Perte ≈ ${range(c.loss[0], c.loss[1], money)}.` : null }) : null,
      line('⚠', `Accident grave : ${chance(c.odds.serious)}`, { tone: 'bad', title: `Naufrage : ${chance(c.odds.sink)}.` }),
      c.sinkable ? line('⚠', `La coque peut passer sous ${STORM_SINK_BELOW} % : naufrage possible`, { tone: 'bad' }) : null,
    ]),
  ]);
  return h('div.hur-body', [
    h('p.hur-sub', [stormPill(a.s, a.force), ` sur la route dans ${duration(a.enter)} · ${duration(c.hours)} de vent de force ${HURRICANE.force} ou plus`]),
    h('div.hur-cols', [avoidCard, crossCard]),
    h('label.hur-keep', [keep, h('span', [h('b', 'Garder ce choix pour ce navire'), h('span.sub', `L'équipage décidera seul (fiche du navire → Équipage). Il vous redemande si traverser peut couler le navire ou si le détour met en retard un contrat que traverser livrerait à l'heure.`)])]),
  ]);
}

// Ce que la carte doit montrer : le navire, l'ouragan et le bout du détour qui en fait le tour (le reste de la route n'aide pas à choisir).
function around(app, ship, s, path) {
  const at = pointAlong(app.ctx.shipRoute(ship), ship.voyage.progress), r = s.radius / 60, rx = r / Math.max(0.3, Math.cos((s.lat * Math.PI) / 180));
  return [[at.lon, at.lat], [s.lon - rx, s.lat], [s.lon + rx, s.lat], [s.lon, s.lat - r], [s.lon, s.lat + r], ...path.filter(([lon, lat]) => haversineNm(lon, lat, s.lon, s.lat) < s.radius * 2)];
}
// La fenêtre, pour le navire qui attend (voyage.askHurr). Rend true une fois le choix fait.
export async function hurricaneWindow(app, shipId) {
  const ship = shipById(app.state, shipId), v = ship?.voyage;
  if (!v?.askHurr) return false;
  const a = stormAhead(app.state, app.ctx, ship, v.askHurr.id);
  if (!a) return false;
  const o = hurricaneOptions(app.state, app.ctx, ship, a);
  const keep = h('input', { type: 'checkbox' });
  const before = app.basePreview;
  if (o.avoid?.path) app.setPreview({ points: o.avoid.path });
  const asked = dialog({
    title: `Un ouragan barre la route du ${ship.name}`, cls: 'hur', shake: false,
    body: body(app, ship, o, keep),
    buttons: [{ label: '↪ Contourner', value: 'avoid', attrs: o.avoid ? {} : { disabled: true } }, { label: 'Traverser', value: 'cross' }],
  });
  frameBeside(app.map, '.dialog.hur', around(app, ship, a.s, o.avoid?.path || []));
  const pick = await asked;
  app.setPreview(before || null);
  if (!pick) { app.toast(`Le ${ship.name} attend votre décision devant ${stormThe(a.s)} (fiche du navire → Voyage).`, { kind: 'warn', timeout: 9000 }); return false; }
  const r = app.act(() => decideHurricane(app.state, app.ctx, ship.id, pick, keep.checked));
  return !!r?.ok;
}

// Fiche → Équipage : le choix gardé devant un ouragan (l'équipage décide).
export function hurricaneSetting(app, ship) {
  const cur = ship.hurricane || null;
  const opts = [[null, 'Me demander'], ['avoid', 'Toujours contourner'], ['cross', 'Toujours traverser']];
  // Ce que coûte chaque choix : au survol (choix du propriétaire, 2026-12-29).
  const tip = ship.orders?.kind === 'captain' ? 'Capitaine à la barre : il choisit seul le moins cher, sans jamais risquer le navire.'
    : `Contourner : du temps et du carburant, aucun dégât. Traverser : 80 % de la vitesse, mais la coque et la cargaison souffrent. L'équipage vous redemande si traverser peut faire passer la coque sous ${STORM_SINK_BELOW} %, ou si le détour met en retard un contrat que traverser livrerait à l'heure.`;
  return h('div.crew-decide', { title: tip }, [h('div.crew-decide-row', [
    h('span.crew-decide-label', 'Ouragan sur la route'),
    h('div.seg', { role: 'radiogroup', 'aria-label': 'Ouragan sur la route' }, opts.map(([id, label]) => h('button', {
      type: 'button', class: cur === id ? 'active' : '', 'aria-pressed': cur === id ? 'true' : 'false',
      onclick: () => app.act(() => setHurricaneChoice(app.state, ship.id, id)),
    }, label))),
  ])]);
}

// Port fermé par un ouragan, annoncé ou engorgé : une phrase (page du port, onglet Chantier, risques du départ), ou null.
export function portStormText(state, port) {
  const r = portStormOf(state, port);
  if (!r) return null;
  if (r.phase === 'annonce') return `${r.name} (force ${r.force}) : ${portName(port)} fermera du ${date(r.from, true)} au ${date(r.until, true)}. Les navires peuvent encore partir ; ceux qui arrivent attendront au mouillage. Délais des contrats repoussés d'autant.`;
  if (r.phase === 'fermé') return `${portName(port)} est fermé par ${stormThe(r)} jusqu'au ${date(r.until, true)} : personne n'entre, ne sort ni ne charge. Délais des contrats repoussés d'autant.`;
  return `Quais engorgés après ${stormThe(r)} : chargement et déchargement ralentis (× ${String(HURRICANE.backlog).replace('.', ',')}) jusqu'au ${date(r.backlog, true)}.`;
}
// Étiquette de la liste « Appareiller » : port fermé (ou bientôt), quais engorgés.
export function portStormTag(state, port) {
  const r = portStormOf(state, port), text = portStormText(state, port);
  if (!r) return null;
  return r.phase === 'engorgé' ? h('span.tag', { title: text }, '⏳ quais engorgés') : h('span.tag.warn', { title: text }, r.phase === 'fermé' ? '⚠ port fermé' : '⚠ ouragan annoncé');
}
