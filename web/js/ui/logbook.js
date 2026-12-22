// Carnet d'avaries à l'écran (choix du propriétaire, 2026-12-19 : « Build as proposed », doc « Carnet d'avaries »).
// Trois colonnes, une par partie du navire (l'image de la partie, le nombre d'avaries), une ligne par avarie : la case à
// cocher, la gravité, l'effet en ×N (la phrase au survol), « 🏛 immobilisé si inspecté », le prix au chantier d'ici.
// Les protections du navire (équipement, équipage) ferment chaque colonne en vert. Un seul bouton « Réparer N avaries ».
// Dans les onglets Escale et Chantier, et en fenêtre depuis la case « État » de l'en-tête (tous les onglets).
// Règles : sim/defects.js ; liste des avaries : data/defects.js.
import { DEFECTS, DEFECT, PARTS, PART_IDS } from '../data/defects.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { EQUIPMENT } from '../data/equipment.js';
import * as act from '../sim/actions.js';
import { defectName, fxOf, partOf, byUrgency, yardLevel, yardSpecialty, fixHow, yardNeeded, defectJob, daysToWorse, listingDefects, pointCost, REPAIR_FACTOR } from '../sim/defects.js';
import { holdSerious, inspectionThreshold } from '../sim/incidents.js';
import { underWarranty, selfRepairMax, realKnots } from '../sim/tech.js';
import { rank, SKILLS, skillWear, skillSpeed, skillHandling, MAX_RANK, FAST_REPAIR_HOURS } from '../sim/crew.js';
import { ageYears, repairIndex } from '../sim/economy.js';
import { portName } from '../sim/core.js';
import { h, money, duration, dialog, pctOf, numMax1, numMax2 } from './dom.js';

// ---------- Les effets, en ×N et en phrase ----------
const x = (k) => `×${numMax1(k)}`;
// Chaque clé de fx.odds : [court, phrase au survol] ; k = 1 pour un incident qui n'existe que par l'avarie (gîte, black-out).
const ODDS = {
  voie_eau: (k) => [`Voies d'eau ${x(k)}`, `Voies d'eau ${numMax1(k)} fois plus fréquentes en mer.`],
  machine: (k) => [`Pannes ${x(k)}`, `Pannes de machine ${numMax1(k)} fois plus fréquentes.`],
  incendie: (k) => [`Incendies ${x(k)}`, `Incendies ${numMax1(k)} fois plus fréquents à bord.`],
  abordage: (k) => [`Abordages ${x(k)}`, `Abordages ${numMax1(k)} fois plus fréquents près des côtes.`],
  echouement: (k) => [`Échouements ${x(k)}`, `Échouements ${numMax1(k)} fois plus fréquents près des côtes.`],
  gros_temps: (k) => [`Gros temps ${x(k)}`, `Le gros temps fait des dégâts ${numMax1(k)} fois plus souvent.`],
  froid: (k) => [`Froid rompu ${x(k)}`, `Cargaison réfrigérée perdue ${numMax1(k)} fois plus souvent (chaîne du froid rompue).`],
  gite: (k) => (k === 1 ? ['Gîte possible', 'Le navire peut prendre de la gîte en mer : il ralentit le temps de pomper.']
    : [`Gîte ${x(k)}`, `Gîte ${numMax1(k)} fois plus fréquente : le navire ralentit le temps de pomper.`]),
  blackout: (k) => (k === 1 ? ['Black-out possible', 'Le navire peut perdre tout courant en mer et dériver quelques heures.']
    : [`Black-out ${x(k)}`, `Black-out ${numMax1(k)} fois plus fréquent : le navire dérive quelques heures.`]),
  wet: (k) => [`Cargaison mouillée ${x(k)}`, `Par gros temps, la cargaison sèche prend l'eau ${numMax1(k)} fois plus souvent.`],
  boxes: (k) => [`Conteneurs perdus ${x(k)}`, `Par gros temps, des conteneurs passent par-dessus bord ${numMax1(k)} fois plus souvent.`],
  iceLeak: (k) => [`Voies d'eau dans les glaces ${x(k)}`, `Dans les glaces, les voies d'eau sont ${numMax1(k)} fois plus fréquentes.`],
};
// Les effets d'une avarie : [{ short, long }] ; `cost` : ce qui se paie à chaque voyage (vitesse, carburant).
const effectsOf = (e) => effectsFor(fxOf(e));
function effectsFor(f) {
  const out = [];
  const add = ([short, long]) => out.push({ short, long });
  const o = { ...(f.odds || {}) };
  // Abordages et échouements vont ensemble (barre, radar) : un seul effet quand ils ont le même ×N.
  if (o.abordage && o.abordage === o.echouement) {
    add([`Abordages et échouements ${x(o.abordage)}`, `Abordages et échouements ${numMax1(o.abordage)} fois plus fréquents près des côtes.`]);
    delete o.abordage; delete o.echouement;
  }
  for (const [k, v] of Object.entries(o)) if (ODDS[k]) add(ODDS[k](v));
  if (f.fuel) out.push({ short: `Carburant +${pctOf(f.fuel)}`, long: `Consomme ${pctOf(f.fuel)} de carburant en plus.`, cost: 'fuel' });
  if (f.knots) {
    const n = numMax1(f.knots), many = f.knots >= 2;
    out.push({ short: many ? `−${n} nœuds` : `−${n} nœud`, long: many ? `Perd ${n} nœuds de vitesse : les voyages sont plus longs.` : `Perd ${n} nœud de vitesse : les voyages sont plus longs.`, cost: 'knots' });
  }
  if (f.load) add([`Chargement +${pctOf(f.load)}`, `Le chargement prend ${pctOf(f.load)} de temps en plus.`]);
  if (f.unload) add([`Déchargement +${pctOf(f.unload)}`, `Le déchargement prend ${pctOf(f.unload)} de temps en plus.`]);
  if (f.virtue) add([`💚 −${numMax1(-f.virtue)} par escale`, `Vertu −${numMax1(-f.virtue)} à chaque escale dans un port soucieux de son image.`]);
  if (f.depart) add([`Démarrage raté ${pctOf(f.depart)}`, `À chaque départ, ${pctOf(f.depart)} de risque que le moteur ne parte pas : ${DEFECT.departDelay[0]} à ${DEFECT.departDelay[1]} h perdues.`]);
  if (f.moor) add([`Amarre cassée ${pctOf(f.moor)}`, `À chaque arrivée, ${pctOf(f.moor)} de risque qu'une amarre casse : ${DEFECT.moorDelay} h perdues et ${money(DEFECT.moorBill)} de facture.`]);
  if (!out.length) add(['Rien en mer', 'Aucun effet en mer.']);
  return out;
}

// Tout ce que les avaries coûtent au navire, additionné (demande du propriétaire 2026-12-22 : « show the penalties due to the
// ship's issues ») : [{ short, long, cost, by }], la vitesse et le carburant d'abord ; by : les avaries en cause.
const SUMMED = ['fuel', 'knots', 'load', 'unload', 'virtue'], CHANCES = ['depart', 'moor'];
function defectTotals(ship) {
  const list = ship.defects || [], all = { odds: {} }, by = {};
  const note = (key, e) => { (by[key] ??= []).push(defectName(e)); };
  for (const e of list) {
    const f = fxOf(e);
    for (const k of SUMMED) if (f[k]) { all[k] = (all[k] || 0) + f[k]; note(k, e); }
    for (const k of CHANCES) if (f[k]) { all[k] = 1 - (1 - (all[k] || 0)) * (1 - f[k]); note(k, e); }
    for (const [k, v] of Object.entries(f.odds || {})) { all.odds[k] = (all.odds[k] || 1) * v; note(k, e); }
  }
  if (!Object.keys(by).length) return [];
  return effectsFor(all).map((x) => ({ ...x, by: by[x.cost] || null })).sort((a, b) => !!b.cost - !!a.cost);
}
// Sous la barre de coque de l'en-tête : la vitesse et le carburant perdus, puis le nombre des autres effets ; le détail
// au survol, le carnet au clic (la case entière l'ouvre).
export function defectTotalsEl(ship) {
  const all = defectTotals(ship);
  if (!all.length) return null;
  const costs = all.filter((x) => x.cost), rest = all.filter((x) => !x.cost), n = rest.length;
  return h('div.g-loss', [
    ...costs.map((x) => h('span.g-cap.bad', { title: `${x.long}\nÀ réparer : ${x.by.join(', ')}.` }, x.short)),
    n ? h('span.g-cap', { title: rest.map((x) => x.long).join('\n') }, costs.length ? (n > 1 ? `+${n} autres effets` : '+1 autre effet') : n > 1 ? `${n} effets d'avaries` : '1 effet d\'avarie') : null,
  ]);
}

// ---------- Ce que protège le navire, partie par partie ----------
const has = (ship, id) => !!ship.equipment?.includes(id);
function benefits(ship) {
  const E = EQUIPMENT, r = (id) => rank(ship, id), out = { coque: [], machines: [], pont: [], all: [] };
  const add = (part, icon, text) => out[part].push({ icon, text });
  if (has(ship, 'double_coque')) add('coque', E.double_coque.icon, `Coque renforcée : marées noires ${x(E.double_coque.mods.spill)}`);
  if (has(ship, 'glace')) add('coque', E.glace.icon, 'Classe glace : la quille ne s\'abîme pas dans les glaces');
  if (has(ship, 'atelier')) {
    add('machines', E.atelier.icon, `Atelier de bord : pannes ÷ 2, une avarie mineure réparée tous les ${DEFECT.atelierDays} j en mer`);
    add('pont', E.atelier.icon, `Atelier de bord : incendies −${pctOf(1 - E.atelier.mods.fire)}, rarement fatals`);
  }
  if (has(ship, 'economiseur')) add('machines', E.economiseur.icon, `Hélice et peinture économes : carburant −${pctOf(1 - E.economiseur.mods.burn)}`);
  if (has(ship, 'rotors')) add('machines', E.rotors.icon, `Rotors à vent : carburant −${pctOf(1 - E.rotors.mods.burn)}`);
  if (r('mecanique')) add('machines', SKILLS.mecanique.icon, `Mécaniciens experts : usure −${pctOf(1 - skillWear(ship, 'machines'))}, vitesse +${numMax2((skillSpeed(ship) - 1) * 100)} %`);
  if (has(ship, 'citadelle')) add('pont', E.citadelle.icon, 'Protection anti-pirates : abordages repoussés');
  if (r('logistique')) add('pont', SKILLS.logistique.icon, `Logisticiens : chargement et déchargement −${pctOf(1 - skillHandling(ship))}`);
  if (r('entretien')) {
    const less = pctOf(1 - skillWear(ship, 'coque'));
    add('coque', SKILLS.entretien.icon, `Spécialistes de l'entretien : usure −${less}`);
    add('pont', SKILLS.entretien.icon, r('entretien') >= MAX_RANK ? `Spécialistes de l'entretien : usure −${less}, une avarie mineure réparée par l'équipage tous les ${DEFECT.crewDays} j`
      : `Spécialistes de l'entretien : usure −${less}`);
    if (r('entretien') >= MAX_RANK) add('all', SKILLS.entretien.icon, `Spécialistes de l'entretien : réparations au chantier en ${FAST_REPAIR_HOURS} h`);
  }
  if ((ship.wearK ?? 1) < 1) add('all', '🏗', `Construit pour durer : usure −${pctOf(1 - ship.wearK)}`);
  const nano = selfRepairMax(ship);
  if (nano != null) add('all', E.nanos.icon, `Nanomachines : une avarie mineure réparée tous les ${DEFECT.nanoDays} j, jusqu'à ${nano} %`);
  return out;
}
const benefitEl = (b) => h('div.lb-plus', [h('span.lb-plus-ic', b.icon), h('span', b.text)]);

// ---------- Les chantiers ----------
const YARD_SIZE = { 1: 'petit chantier', 2: 'chantier moyen', 3: 'grand chantier' };
const YARD_REACH = {
  0: 'Pas de chantier ici.',
  1: 'Petit chantier : pont et sécurité, petites pannes des machines.',
  2: 'Chantier moyen : pont, machines, petites avaries de la coque (les graves rapiécées).',
  3: 'Grand chantier : tout, cale sèche comprise.',
};
const PART_WORD = { coque: 'coque', machines: 'machines', pont: 'pont et sécurité' };
// Le chantier le plus proche de taille `level` ou plus (par la route) et ses jours de mer à la vitesse de service.
function nearestYard(app, ship, level) {
  const from = ship.port, T = SHIP_TYPES[ship.type];
  let best = null;
  for (const id of PORT_IDS) {
    if (id === from || (PORTS[id].repair || 0) < level) continue;
    const d = app.ctx.distanceInfo(from, id);
    if (d && (!best || d.nm < best.nm)) best = { id, nm: d.nm };
  }
  return best && { id: best.id, days: Math.max(1, Math.round(best.nm / (24 * realKnots(ship, T.speed)))) };
}

// ---------- Les cases cochées ----------
// Gardées d'un rafraîchissement à l'autre, tant que le carnet et le port ne changent pas.
const picks = new Map();
const sigOf = (ship) => `${ship.port}|${(ship.defects || []).map((e) => `${e.id}${e.s}`).join(',')}|${(ship.repairJobs || []).length}`;
// Les spécialistes de l'entretien cochent d'avance ce qui presse : 🏛, les graves, celles qui s'aggravent bientôt, et ce
// qu'il faut pour arriver au-dessus du seuil (leur conseil). Sans eux, rien n'est coché.
function firstPicks(state, ship, tip, can) {
  const out = new Set();
  if (!rank(ship, 'entretien')) return out;
  for (const e of ship.defects) {
    const soon = daysToWorse(e, state.t);
    if (can(e) && (DEFECTS[e.id].legal || e.s === 1 || (soon != null && soon <= DEFECT.warnDays))) out.add(e.id);
  }
  for (const id of tip?.urgent?.ids || []) if (can(ship.defects.find((e) => e.id === id))) out.add(id);
  return out;
}

// ---------- Le carnet ----------
// opts.tip : le conseil des spécialistes (sim/advice.js) ; opts.close : ferme la fenêtre après la réparation ;
// opts.yardLine : la ligne de ce que répare le chantier d'ici (l'onglet Chantier la dit déjà sur sa plaque).
export function logbookEl(app, ship, { tip = null, close = null, yardLine = true } = {}) {
  const { state } = app;
  const list = ship.defects || [];
  const inPort = ship.status === 'port';
  const held = act.heldForRepair(ship);
  const free = inPort && (!ship.busyWhat || held);
  const level = inPort ? yardLevel(ship.port) : 0;
  const spec = inPort ? yardSpecialty(ship.port) : null;
  const busy = new Set((ship.repairJobs || []).map((j) => j.id));
  const warranty = underWarranty(state, ship);
  const strict = holdSerious(state);
  const can = (e) => !!e && free && level > 0 && !busy.has(e.id) && !!fixHow(level, e);

  let pick = picks.get(ship.id);
  if (!pick || pick.sig !== sigOf(ship)) { pick = { sig: sigOf(ship), ids: firstPicks(state, ship, tip, can) }; picks.set(ship.id, pick); }
  for (const id of [...pick.ids]) if (!can(list.find((e) => e.id === id))) pick.ids.delete(id);

  const boxes = new Map(); // id → case
  const go = h('button.btn.primary.lb-go');
  const sum = h('span.lb-sum');
  const refresh = () => {
    const ids = [...pick.ids];
    for (const [id, b] of boxes) b.checked = pick.ids.has(id);
    if (!ids.length) { go.disabled = true; go.textContent = 'Cochez des avaries'; sum.textContent = ''; return; }
    const q = act.repairQuote(state, ship, 100, ids);
    const n = q.jobs.length, cost = q.warranty ? 'garantie' : money(q.cost), time = duration(q.hours);
    go.disabled = !n;
    if (held) go.textContent = n > 1 ? `Réparer aussi ${n} avaries · ${cost} · ${time}` : `Réparer aussi 1 avarie · ${cost} · ${time}`;
    else go.textContent = n > 1 ? `Réparer ${n} avaries · ${cost} · ${time}` : `Réparer 1 avarie · ${cost} · ${time}`;
    sum.textContent = `État après : ${q.to} %`;
  };
  const toggle = (id, on) => { if (on) pick.ids.add(id); else pick.ids.delete(id); refresh(); };
  const setPicks = (ids) => { pick.ids = new Set(ids); refresh(); };

  const row = (e) => {
    const D = DEFECTS[e.id], how = level ? fixHow(level, e) : null, mine = can(e), working = busy.has(e.id);
    const effects = effectsOf(e);
    const hold = D.legal || (strict && e.s === 1);
    const soon = daysToWorse(e, state.t);
    const tags = [];
    if (hold) tags.push(h('span.lb-tag.hold', { title: D.legal ? 'Les inspecteurs immobilisent le navire pour cette avarie : amende et réparation au prix fort.' : 'Mesure du conseil « Inspections dans tous les ports » : les inspecteurs immobilisent aussi le navire pour une avarie grave.' }, '🏛 immobilisé si inspecté'));
    if (soon != null && soon <= DEFECT.warnDays) tags.push(h('span.lb-tag.soon', { title: `Une avarie mineure laissée ${DEFECT.worsenDays} jours devient grave.` }, soon < 1 ? 'grave demain' : `grave dans ${Math.ceil(soon)} j`));
    // À droite : le prix ici, « en cours », ou le chantier qu'il faut.
    let side = null;
    if (working) side = h('span.lb-price.muted', 'en cours');
    else if (inPort && how) {
      const job = defectJob(state, ship, ship.port, e);
      const price = warranty ? 'garantie' : money(job.cost);
      if (how === 'patch') {
        const big = nearestYard(app, ship, 3);
        side = h('span.lb-price', { title: big ? `Un chantier moyen la rapièce : elle redevient mineure (+${DEFECT.pts[1] - DEFECT.pts[0]} %). Pour la réparer entièrement : grand chantier, ${portName(big.id)} à ≈ ${big.days} j de mer.`
          : `Un chantier moyen la rapièce : elle redevient mineure (+${DEFECT.pts[1] - DEFECT.pts[0]} %).` }, `rapiéçage · ${price}`);
      } else side = h('span.lb-price', price);
    } else if (inPort) {
      const need = yardNeeded(e), near = need && nearestYard(app, ship, need);
      side = h('span.lb-price.muted.lb-away', { title: near ? `Le chantier le plus proche qui la répare : ${portName(near.id)}, ≈ ${near.days} j de mer.` : null },
        near ? `${portName(near.id)} · ${near.days} j` : YARD_SIZE[need]);
    }
    const box = mine ? h('input', { type: 'checkbox', checked: pick.ids.has(e.id), onchange: (ev) => toggle(e.id, ev.target.checked) }) : h('span.lb-nobox');
    if (mine) boxes.set(e.id, box);
    return h(mine ? 'label.lb-row' : 'div.lb-row', { class: [e.s ? 'serious' : null, mine || !inPort || working ? null : 'away'].filter(Boolean).join(' ') || null }, [
      box,
      h('span.lb-dot', { class: e.s ? 'serious' : 'minor', title: e.s ? `Grave : −${DEFECT.pts[1]} % d'état.` : `Mineure : −${DEFECT.pts[0]} % d'état.` }),
      h('span.lb-txt', [
        h('span.lb-name', defectName(e)),
        h('span.lb-eff', [...effects.flatMap((f, i) => [i ? ' · ' : null, h('span', { title: f.long }, f.short)]), ...tags.flatMap((t) => [' ', t])]),
      ]),
      side,
    ]);
  };

  const B = benefits(ship);
  const col = (part) => {
    const rows = byUrgency(list.filter((e) => partOf(e) === part));
    return h('div.lb-col', [
      h('div.lb-head', [
        h('img.lb-pic', { src: PARTS[part].img, alt: '', width: 72, height: 42, draggable: 'false' }),
        h('span.lb-part', PARTS[part].name),
        h('span.lb-count', { title: rows.length > 1 ? `${rows.length} avaries` : rows.length ? '1 avarie' : 'Aucune avarie' }, `${rows.length}`),
      ]),
      spec === part ? h('div.lb-spec', h('span.lb-tag.spec', { title: `Ce chantier est spécialisé : ${PART_WORD[part]} ${pctOf(1 - DEFECT.specialty)} moins cher.` }, `spécialité d'ici · −${pctOf(1 - DEFECT.specialty)}`)) : null,
      rows.length ? h('div.lb-rows', rows.map(row)) : h('p.lb-none', 'Rien à signaler.'),
      B[part].length ? h('div.lb-pluses', B[part].map(benefitEl)) : null,
    ]);
  };

  // En haut : le compte, l'état, la légende ; la ligne du chantier d'ici.
  const serious = list.filter((e) => e.s === 1).length;
  const top = h('div.lb-top', [
    h('span', { title: `L'état du navire : 100 %, moins ${DEFECT.pts[0]} par avarie mineure et ${DEFECT.pts[1]} par avarie grave. Une mineure laissée ${DEFECT.worsenDays} jours devient grave.` }, [
      h('b', list.length > 1 ? `${list.length} avaries` : list.length ? '1 avarie' : 'Aucune avarie'),
      serious ? h('span.muted', serious > 1 ? ` dont ${serious} graves` : ' dont 1 grave') : null,
      h('span.muted', ` · état ${ship.condition} %`),
    ]),
    h('span.lb-legend', [h('span.lb-dot.minor'), ` mineure −${DEFECT.pts[0]} %`, h('span.lb-dot.serious'), ` grave −${DEFECT.pts[1]} %`,
      h('span', { title: strict ? `Inspections sous ${inspectionThreshold(ageYears(state, ship))} % d'état, dans tous les ports sous la mesure du conseil.` : `Inspections sous ${inspectionThreshold(ageYears(state, ship))} % d'état, surtout dans les ports exigeants.` }, '🏛 immobilisé si inspecté')]),
  ]);
  const reach = inPort && yardLine ? h('p.lb-yard', [YARD_REACH[level], ' ', spec ? h('span.muted', `Spécialité : ${PART_WORD[spec]}.`) : null]) : null;

  // En bas : les choix rapides et le bouton, ou ce qui empêche de réparer.
  const fixable = list.filter(can);
  let foot;
  if (!inPort) {
    const to = ship.voyage?.to, lv = to ? PORTS[to].repair || 0 : 0;
    const next = !to ? 'En mer : à réparer à l\'escale.' : lv === 3 ? `En mer : grand chantier à ${portName(to)}, l'escale suivante.`
      : lv === 2 ? `En mer : chantier moyen à ${portName(to)}, l'escale suivante.` : lv === 1 ? `En mer : petit chantier à ${portName(to)}, l'escale suivante.`
        : `En mer : pas de chantier à ${portName(to)}, l'escale suivante.`;
    foot = h('div.lb-foot', h('span.muted', next));
  } else if (!free) foot = h('div.lb-foot', h('span.muted', 'Impossible pendant une opération en cours.'));
  else if (!level) foot = h('div.lb-foot', h('span.muted', held ? 'Pas de chantier ici : seule l\'équipe envoyée sur place répare ce qu\'exigent les inspecteurs.' : `Pas de chantier à ${PORTS[ship.port].name}.`));
  else if (!fixable.length) foot = h('div.lb-foot', h('span.muted', list.length ? 'Rien que ce chantier sache réparer.' : 'Le navire est en parfait état.'));
  else {
    const legal = fixable.filter((e) => DEFECTS[e.id].legal || (strict && e.s === 1)).map((e) => e.id);
    const grave = fixable.filter((e) => e.s === 1 || DEFECTS[e.id].legal).map((e) => e.id);
    const all = fixable.map((e) => e.id);
    const quick = (label, ids, title) => (ids.length ? h('button.chip.small', { title, onclick: (ev) => { ev.preventDefault(); setPicks(ids); } }, label) : null);
    go.addEventListener('click', () => {
      const r = app.act(() => act.repair(state, ship.id, 100, [...pick.ids]), { sound: 'pay' });
      if (r?.ok) { picks.delete(ship.id); close?.(); }
    });
    foot = h('div.lb-foot', [
      quick('🏛 Inspecteurs', legal, 'Cocher les avaries 🏛 : celles qui feraient immobiliser le navire s\'il est inspecté'),
      quick('Graves', grave, 'Cocher les avaries graves et 🏛'),
      quick('Tout cocher', all, 'Cocher tout ce que ce chantier sait réparer'),
      pick.ids.size ? h('button.chip.small.ghost', { onclick: (ev) => { ev.preventDefault(); setPicks([]); } }, 'Décocher') : null,
      h('span.grow'), sum, go,
    ]);
  }
  const box = h('div.lb-box', [
    top, reach,
    h('div.lb-grid', PART_IDS.map(col)),
    B.all.length ? h('div.lb-all', B.all.map(benefitEl)) : null,
    foot,
  ]);
  refresh();
  return box;
}

// Le carnet en fenêtre, depuis la case « État » de l'en-tête.
export function openLogbook(app, ship, tip = null) {
  dialog({
    title: `Carnet d'avaries · ${ship.name}`, wide: true, cls: 'lb-dialog', shake: false,
    body: (close) => logbookEl(app, ship, { tip, close: () => close(null) }),
    buttons: [{ label: 'Fermer', value: null, kind: 'ghost' }],
  });
}

// ---------- Courtier et enchères : le carnet passe avec le navire ----------
// Tout réparer dans un grand chantier, aux cours d'aujourd'hui.
export const listingRepairs = (state, l) => listingDefects(l, state.t).reduce((a, e) => a + DEFECT.pts[e.s] * pointCost(SHIP_TYPES[l.type], DEFECT.depth[e.s]), 0) * REPAIR_FACTOR[3] * repairIndex(state);
// La ligne de la carte : le nombre d'avaries et ce que coûterait de tout réparer.
export function listingLine(state, l) {
  const list = listingDefects(l, state.t);
  if (!list.length) return null;
  const cost = listingRepairs(state, l);
  const serious = list.filter((e) => e.s === 1).length, n = list.length;
  const title = 'Le carnet d\'avaries passe avec le navire : la liste dans la fenêtre d\'inspection. Prix : tout réparer dans un grand chantier, aux cours d\'aujourd\'hui.';
  if (serious) return h('span.muted', { title }, n > 1 ? ` · ${n} avaries dont ${serious} graves · réparations ≈ ${money(cost)}` : ` · 1 avarie grave · réparations ≈ ${money(cost)}`);
  return h('span.muted', { title }, n > 1 ? ` · ${n} avaries mineures · réparations ≈ ${money(cost)}` : ` · 1 avarie mineure · réparations ≈ ${money(cost)}`);
}
// La liste, en lecture seule, pour la fenêtre d'inspection : partie par partie, la gravité, le nom, les effets.
export function listingLogbook(state, l) {
  const list = listingDefects(l, state.t);
  if (!list.length) return h('p.hint', 'Carnet d\'avaries vide : le navire est en parfait état.');
  return h('div.lb-mini', [
    h('div.lb-mini-title', 'Carnet d\'avaries'),
    ...PART_IDS.map((part) => {
      const rows = byUrgency(list.filter((e) => partOf(e) === part));
      if (!rows.length) return null;
      return h('div.lb-mini-part', [
        h('img.lb-pic.small', { src: PARTS[part].img, alt: '', width: 48, height: 28, draggable: 'false', title: PARTS[part].name }),
        h('div.lb-mini-rows', rows.map((e) => h('div.lb-mini-row', [
          h('span.lb-dot', { class: e.s ? 'serious' : 'minor' }),
          h('span.lb-name', defectName(e)),
          h('span.lb-eff', [...effectsOf(e).flatMap((f, i) => [i ? ' · ' : null, h('span', { title: f.long }, f.short)]), DEFECTS[e.id].legal ? ' ' : null, DEFECTS[e.id].legal ? h('span.lb-tag.hold', '🏛') : null]),
        ]))),
      ]);
    }),
  ]);
}
