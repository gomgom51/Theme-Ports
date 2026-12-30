// Interface de la piraterie : risque affiché avant le départ, rapport de combat
// (votre défense, les assaillants, les trois phases), décision sur la rançon.
import { piracyRisk, resolveHijack, guardQuote, setGuards, GUARDS, PIRACY, dealPrice } from '../sim/piracy.js';
import { patrolRisk } from '../sim/patrols.js';
import { hasDeed } from '../sim/perks.js';
import { defence, hasEquip, canEquip, equipPrice, installBlock, installEquipment } from '../sim/equipment.js';
import { EQUIPMENT } from '../data/equipment.js';
import { lookout } from '../sim/crew.js';
import { h, money, dialog, toast, pctOf, num1, date, payText } from './dom.js';
import { gradeEl } from './grade.js';
import { PORTS } from '../data/ports.js';


// Ligne de risque pour un voyage (zones traversées, risque d'attaque, chance de repousser).
// company : la compagnie du navire (haut fait « Corsaire », sim/perks.js : attaques deux fois moins fréquentes).
// ok : × les attaques selon l'ordre des mers (sim/order.js) ; p : contexte de piraterie du jour (sim/piracy.js piracyNow).
// app : sur l'onglet Appareiller d'un navire à quai, les deux parades sous la ligne (choix du propriétaire 2026-12-13) :
// des gardes armés pour ce voyage (case à cocher, la chance de repousser avant → après) et, dans un port à chantier, la
// protection anti-pirates posée ici (le départ attend la pose).
export function piracyLine(ship, route, speed, company = null, ok = 1, p = null, app = null) {
  const guards = !!ship.guardsNext;
  const r = piracyRisk(ship, route, speed, company, ok, p, guards);
  if (!r) return null;
  // Une zone par morceau de texte : la traduction anglaise les reconnaît une à une.
  const names = r.zones.flatMap((x, i) => [i ? ', ' : null, h('span', `${x.zone.name} (piraterie ${x.zone.level})`)]);
  const cls = r.attack * (1 - r.repel) > 0.05 ? 'neg' : r.attack > 0.03 ? 'warn-text' : '';
  const icons = [...(ship.equipment || []).filter((id) => EQUIPMENT[id].defence || EQUIPMENT[id].citadel).map((id) => EQUIPMENT[id].icon), lookout(ship) ? '🔭' : null, guards ? '🪖' : null].filter(Boolean).join(' ');
  const line = h(`div.risk-line${cls ? '.' + cls : ''}`, [h('span', '☠ Votre route traverse :'), ' ', ...names, '. ', h('span', `Risque d'attaque ≈ ${pctOf(r.attack)}. Défense ${num1(defence(ship) + (guards ? GUARDS.fight : 0))}${icons ? ` (${icons})` : ''} : chance de repousser une attaque ordinaire ${pctOf(r.repel)}, les plus dangereuses ${pctOf(r.repelWorst)}. Sans protection anti-pirates, un navire abordé est détourné contre rançon. Ralentir allonge le passage ; aller vite aide à semer les pirates.`), hasDeed(company, 'pirates') ? h('span.good', ' Haut fait « Corsaire » : deux fois moins d\'attaques, compris dans ce risque.') : null,
    company?.pirateHunt ? h('span.warn-text', ` Les pirates de ${company.pirateHunt.from} chassent vos navires jusqu'au ${date(company.pirateHunt.until, true)} : +${pctOf(company.pirateHunt.k)} d'attaques, compris dans ce risque.`) : null]);
  if (!app || ship.status !== 'port') return line;
  return h('div', [line, guardFixes(app, ship, route, speed, company, ok, p)]);
}
// Les parades d'un départ dans les eaux des pirates : gardes pour ce voyage, protection posée ici. Aussi sur le contrat d'un
// convoi de danger (ui/panel-ship-contracts.js), où le navire part tout seul une fois chargé : loaded, ce navire le convoi à bord.
export function guardFixes(app, ship, route, speed, company, ok, p, loaded = ship) {
  const { state } = app, guards = !!ship.guardsNext;
  const q = guardQuote(route, speed, p);
  if (!q) return null;
  const without = piracyRisk(loaded, route, speed, company, ok, p, false), withG = piracyRisk(loaded, route, speed, company, ok, p, true);
  const bars = (v) => gradeEl(Math.max(0.5, Math.min(5, v * 5)), { title: `Chance de repousser une attaque ordinaire : ${pctOf(v)}` });
  const days = Math.max(GUARDS.minDays, Math.ceil(q.days));
  const box = h('div.risk-fix', [
    h('label.check.guard-pick', { title: `Quatre anciens militaires embarqués pour ce voyage : +${GUARDS.fight} de défense au combat à bord. ${money(GUARDS.day)} par jour dans les eaux des pirates (${days} j, ${GUARDS.minDays} au moins), payés au départ ; débarqués à l'arrivée.` }, [
      h('input', { type: 'checkbox', checked: guards, onchange: (e) => app.act(() => setGuards(state, ship.id, e.target.checked)) }),
      h('span', `🪖 Gardes armés pour ce voyage · ${money(q.price)}`), h('span.muted', ' · repousser '), bars(without.repel), h('span.muted', ' → '), bars(withG.repel),
    ]),
  ]);
  // La protection anti-pirates, posée ici avant de partir (seulement dans un port à chantier).
  if (!hasEquip(ship, 'citadelle') && canEquip(ship, 'citadelle') && PORTS[ship.port]?.repair) {
    const why = installBlock(state, ship, 'citadelle'), E = EQUIPMENT.citadelle;
    box.append(h('div', h('button.btn.pay.small', { disabled: !!why, title: why || E.blurb, onclick: () => app.act(() => installEquipment(state, ship.id, 'citadelle'), { sound: 'pay' }) },
      payText(`🔧 Poser la protection anti-pirates ici · ${money(equipPrice(ship, 'citadelle'))} · départ +${Math.round(E.hours / 24)} j`))));
  }
  return box;
}

// Rapport de combat (auto battler) : défense, assaillants, phases, résultat.
export function battleReport(report) {
  const res = {
    repelled: ['✔ Attaque repoussée', 'pos'],
    looted: ['⚠ Navire pillé, équipage sain et sauf', 'warn-text'],
    hijacked: ['✖ Navire détourné', 'neg'],
  }[report.outcome];
  return h('div.battle', [
    h('div.battle-sides', [
      h('div.battle-side', [h('div.battle-title', 'Votre défense'), report.equipment.length ? h('div', report.equipment.map((e) => h('div', e))) : h('div.muted', 'Aucun équipement de défense')]),
      h('div.battle-vs', 'contre'),
      h('div.battle-side', [h('div.battle-title', 'Les assaillants'), h('div', `${report.attackers} (force ${String(report.strength).replace('.', ',')})`)]),
    ]),
    h('ol.battle-phases', report.phases.map((p) => h('li', { class: p.ok ? 'pos' : 'neg' }, [h('b', `${p.label} : `), `défense ${String(p.def).replace('.', ',')} contre ${String(p.att).replace('.', ',')} — ${p.text}`]))),
    // Un morceau de texte par partie : la traduction anglaise reconnaît chacune.
    h(`p.battle-result.${res[1]}`, [
      h('span', res[0]),
      report.loss ? ' ' : null,
      report.loss ? h('span', report.stolen ? `(${money(report.loss)} volés, ${Math.round(report.stolen * 100)} % de la cargaison)` : `(${money(report.loss)} volés)`) : null,
      report.ransom ? ' — ' : null,
      report.ransom ? h('span', `rançon demandée : ${money(report.ransom)}`) : null,
      report.reward ? ' — ' : null,
      report.reward ? h('span', `prime des assureurs : ${money(report.reward)}`) : null,
      report.noBounty ? ' — ' : null,
      report.noBounty ? h('span', 'pas de prime des assureurs : navire non assuré') : null,
    ]),
  ]);
}

export async function showBattle(app, note) {
  await dialog({ title: `Pirates — ${note.report.zone}`, body: battleReport(note.report), buttons: [{ label: 'Fermer', value: 'ok', kind: 'shut' }] });
}

// Navire détourné : payer la rançon tout de suite, ou négocier (moins cher, mais long).
export async function openRansom(app, shipId, report = null) {
  const ship = app.state.ships.find((s) => s.id === shipId);
  if (!ship?.hijacked) return;
  const r = ship.hijacked;
  const choice = await dialog({
    title: `Le ${ship.name} est aux mains de pirates`,
    body: h('div', [
      report ? battleReport(report) : null,
      h('p', `Les pirates réclament ${money(r.ransom)}. L'équipage est retenu à bord.`),
      h('p', `Payer : le navire est libéré en ${PIRACY.release[0]} à ${PIRACY.release[1]} jours. Négocier : vous paierez ${money(dealPrice(r.ransom))}, mais la captivité durera ${PIRACY.dealDays[0]} à ${PIRACY.dealDays[1]} jours (contrat en retard, confiance entamée).`),
    ]),
    buttons: [
      { label: `Négocier · ${money(dealPrice(r.ransom))}`, value: 'negocier', kind: 'pay' },
      { label: `Payer la rançon · ${money(r.ransom)}`, value: 'payer', kind: 'pay' },
    ],
  });
  if (!choice) return;
  const res = app.act(() => app.withRng((rng) => resolveHijack(app.state, rng, shipId, choice)), { sound: 'pay' });
  if (res?.ok) toast(`Rançon versée : ${money(res.pay)}. Le ${ship.name} sera libéré dans ${res.days} jours.`);
}

// Garde-côtes : risque affiché avant le départ quand un colis est caché à bord.
export function patrolLine(ship, route, speed) {
  const r = patrolRisk(ship, route, speed);
  if (!r) return null;
  const names = [...new Set(r.zones.map((x) => x.zone.name))].slice(0, 3).join(', ');
  return h(`div.risk-line${r.caught > 0.1 ? '.neg' : r.caught > 0.04 ? '.warn-text' : ''}`, `🚔 Eaux surveillées sur la route (${names}) : risque d'être contrôlé ≈ ${pctOf(r.intercept)}. Chance de filer ${pctOf(r.evade)}, que la fouille ne trouve rien ${pctOf(r.hidden)} : au total, colis saisi ≈ ${pctOf(r.caught)}. Les garde-côtes ne se laissent pas acheter.`);
}
export async function showPatrol(app, note) {
  const r = note.report;
  const res = { evaded: ['✔ Contrôle évité', 'pos'], searched: ['✔ Fouille sans résultat', 'pos'], seized: [`✖ Colis saisi : amende ${money(r.fine || 0)}, navire retenu ${r.days} jours`, 'neg'] }[r.outcome];
  await dialog({
    title: `Contrôle en mer — ${r.zone}`,
    body: h('div.battle', [
      h('ol.battle-phases', r.phases.map((p) => h('li', { class: p.ok ? 'pos' : 'neg' }, [h('b', `${p.label} : `), p.text]))),
      h(`p.battle-result.${res[1]}`, res[0]),
    ]),
    buttons: [{ label: 'Fermer', value: 'ok', kind: 'shut' }],
  });
}
