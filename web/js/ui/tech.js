// Course technologique à l'écran : le salon naval de janvier (une fenêtre par an, rouverte depuis le courtier),
// le bandeau de génération et les options de construction de l'onglet Neuf, les atouts d'une génération.
import { TECH_START, TECH_STEPS, TECH_YEARLY, BUILD_OPTIONS } from '../data/tech.js';
import { stepsOf, genNow, sealedTransponder, genPriceK, electricRange, optionVisible } from '../sim/tech.js';
import { electricLead } from '../sim/home.js';
import { h, pct, dialog } from './dom.js';

// Ce que chaque étape apporte et ce qu'elle coûte, en mots (pas de mur de chiffres : le détail au survol).
const STEP_TEXT = {
  coques: { desc: 'Coques lissées, étraves redessinées : les navires neufs consomment moins.', gains: ['Consomme moins'], catches: ['Aucun : un avant-goût'] },
  moteurs: { desc: 'Des moteurs plus nerveux : un nœud de plus pour le même carburant.', gains: ['Plus rapide, même consommation'], catches: ['Un peu plus cher'] },
  avitaillement: { desc: 'Reliés en permanence aux terminaux, les navires neufs font le plein seuls à chaque escale.', gains: ['Plus jamais d\'arrêt carburant'], catches: ['Transpondeur scellé : ni colis discrets ni affaires noires'] },
  voiles: { desc: 'Des voiles rigides sur le pont : le vent fait une partie du travail.', gains: ['Consomme nettement moins'], catches: ['Un peu plus cher'] },
  electrique: { desc: 'Batteries et panneaux solaires : les petits et moyens navires neufs se passent de fioul.', gains: ['Plus de fioul : l\'électricité suit son prix, en bien plus calme', 'De la vertu chaque mois en mer'], catches: ['Autonomie limitée, qui grandit chaque année', 'Recharge chère dans les petits ports', 'Bien plus cher'] },
  nanomachines: { desc: 'Des nanomachines entretiennent la coque : les navires neufs se réparent seuls.', gains: ['Se répare seul, sans chantier'], catches: ['Plus cher'] },
  annuel: { desc: 'Chaque année, un peu de progrès : les navires neufs consomment encore un peu moins.', gains: ['Consomme un peu moins'], catches: [] },
};
// Le chiffre exact, au survol d'une ligne.
function stepFigures(s) {
  const out = [];
  if (s.burn) out.push(`consommation −${pct((1 - s.burn) * 100)}`);
  if (s.knots) out.push(`+${s.knots} nœud`);
  if (s.price) out.push(`prix +${pct(s.price * 100)}`);
  return out.join(' · ');
}

// Frise des étapes : faites, celle de l'année, la suivante.
function timeline(year) {
  const steps = [{ year: TECH_START, name: 'Navires d\'aujourd\'hui' }, ...TECH_STEPS, { ...TECH_YEARLY, year: TECH_YEARLY.from, plus: true }];
  return h('div.tech-line', steps.map((s) => {
    const k = s.year < year || (s.plus && year > s.year) ? 'done' : s.year === year || (s.plus && year >= s.year) ? 'now' : s.year === year + 1 ? 'next' : '';
    return h('span.tech-step', { class: k }, [h('span.tech-dot', k === 'done' ? '✔' : ''), h('b', s.plus ? `${s.year}+` : String(s.year)), h('span.small', s.name)]);
  }));
}

// Le salon naval de l'année `year` (deux progrès par an jusqu'en 2030, data/tech.js) et ceux de l'an prochain.
// Renvoie true pour « Voir les navires neufs ».
export function techShowDialog(app, year = genNow(app.state)) {
  const steps = stepsOf(year), next = stepsOf(year + 1);
  const body = h('div.tech-show', [
    timeline(year),
    ...(steps.length ? steps.flatMap((step) => [
      h('div.tech-head', [h('span.tech-big', step.icon), h('div', [h('h3', step.name), h('p.muted', STEP_TEXT[step.id].desc)])]),
      h('div.tech-cols', { title: stepFigures(step) }, [
        h('ul.tech-pros', STEP_TEXT[step.id].gains.map((g) => h('li', g))),
        h('ul.tech-cons', STEP_TEXT[step.id].catches.map((c) => h('li', c))),
      ]),
    ]) : [h('div.tech-head', [h('span.tech-big', '⚓'), h('div', [h('h3', 'Les navires d\'aujourd\'hui'), h('p.muted', `Le premier salon naval ouvre en janvier ${TECH_START + 1}.`)])])]),
    next.length ? h('div.tech-next', [h('span', 'L\'an prochain :'), ...next.flatMap((n, i) => [i ? ' + ' : ' ', h('b', `${n.icon} ${n.name}`), h('span.muted', ` · ${STEP_TEXT[n.id].gains[0].toLowerCase()}`)])]) : null,
    h('p.small.muted', 'Un navire garde pour toujours la génération de sa commande.'),
  ]);
  return dialog({ title: `Salon naval · ${year}`, body, wide: true, shake: false, buttons: [{ label: 'Plus tard', value: false, kind: 'ghost' }, { label: 'Voir les navires neufs', value: true, kind: 'primary' }] });
}

// Bandeau de l'onglet Neuf : génération de l'année, ses progrès, le salon à rouvrir, et le revers en rouge.
export function techStrip(app) {
  const gen = genNow(app.state);
  const steps = TECH_STEPS.filter((s) => s.year <= gen);
  return h('div.tech-strip', [
    h('div.tech-strip-row', [
      h('b', `Génération ${gen}`),
      h('span.tech-icons', { title: steps.map((s) => s.name).join(' · ') || 'Les navires d\'aujourd\'hui' }, steps.map((s) => s.icon).join(' ')),
      genPriceK(gen) > 1 ? h('span.muted.small', `prix +${pct((genPriceK(gen) - 1) * 100)}`) : null,
      h('button.btn.small.ghost', { onclick: async () => { if (await techShowDialog(app, gen)) app.open('broker', null, 'neuf'); } }, '🏗 Salon naval'),
    ]),
    sealedTransponder({ gen }) ? h('div.warn-text.small', '🔒 Transpondeur scellé : ni colis discrets ni affaires noires sur les navires neufs.') : null,
  ]);
}

// Options de construction (puces à cocher, gardées dans app.form.buildOpts) : prix et jours de chantier.
const OPTION_TEXT = {
  eco: { name: 'Moteur économique', what: 'consommation −15 %' },
  moteur: { name: 'Moteur renforcé', what: '+1 nœud' },
  cales: { name: 'Cales agrandies', what: 'capacité +8 %' },
  tirant: { name: 'Faible tirant d\'eau', what: 'tirant d\'eau −0,8 m' },
  glace: { name: 'Classe glace', what: 'coque renforcée pour les glaces, à moitié prix' },
  electrique: { name: 'Électrique', what: 'plus de fioul ; recharge chère dans les petits ports' },
};
export const optionName = (id) => OPTION_TEXT[id].name;
export function buildOptionsEl(app) {
  const on = app.form.buildOpts || [], gen = genNow(app.state), lead = electricLead(app.company()); // ville verte : l'électrique en avance
  const toggle = (id) => { app.form.buildOpts = on.includes(id) ? on.filter((x) => x !== id) : [...on, id]; app.refresh(); };
  // L'électrique : sa batterie de l'année, en jours de mer (les gros navires plus tard, dit sur leur carte).
  const what = (id) => (id === 'electrique' ? `batterie de ${electricRange(gen + lead)} jours de mer ; ${OPTION_TEXT[id].what}` : OPTION_TEXT[id].what);
  return h('div.build-opts', [
    h('span.muted.small', 'Options :'),
    ...Object.entries(BUILD_OPTIONS).filter(([id]) => optionVisible(id, gen, lead)).map(([id, O]) => h('button.chip', { class: on.includes(id) ? 'active' : '', title: what(id), onclick: () => toggle(id) },
      O.price ? `${O.icon} ${OPTION_TEXT[id].name} · +${pct(O.price * 100)} · +${O.days} j` : `${O.icon} ${OPTION_TEXT[id].name} · ½ prix · +${O.days} j`)),
  ]);
}
