// Course technologique à l'écran : le salon naval de janvier (une fenêtre par an, rouverte depuis le courtier),
// le bandeau de génération de l'onglet Neuf, les options de construction de la fenêtre de commande.
import { TECH_START, TECH_STEPS, TECH_YEARLY, BUILD_OPTIONS, TECH_TRUST } from '../data/tech.js';
import { stepsOf, genNow, sealedTransponder, genPriceK, electricRange, optionVisible } from '../sim/tech.js';
import { electricLead } from '../sim/home.js';
import { h, pct, money, dialog } from './dom.js';
import { animationsOn } from './motion.js';
import { COLORS } from './logos.js';
import { boatShowResults } from './boatshow.js';
import { advisorPortrait } from './advisors.js';

// Ce que chaque étape apporte et ce qu'elle coûte, en mots (pas de mur de chiffres : le détail au survol). none : dit à la
// place des inconvénients quand il n'y en a pas ; short : [gains, inconvénients] en plus court, pour la cérémonie ; leo : ce qu'en dit
// Leo Kwan, qui présente le progrès de l'année quel que soit votre conseiller (sim/specialty.js), avec des mots de machines d'aujourd'hui
// (choix du propriétaire, 2027-01-01) ; plusieurs : un par an, à tour de rôle.
const STEP_TEXT = {
  coques: { desc: 'Coques lissées, étraves redessinées : les navires neufs consomment moins.', gains: ['Consomme moins'], catches: [], none: 'Aucun : un avant-goût', leo: ['Ils l\'ont affiné, comme chaque nouveau téléphone, sauf que lui, il consomme vraiment moins.'] },
  moteurs: { desc: 'Des moteurs plus nerveux : un nœud de plus pour le même carburant.', gains: ['Plus rapide, même consommation'], catches: ['Un peu plus cher'], leo: ['Il va un nœud plus vite avec le même carburant. Vos rivaux vont croire que leur radar a un problème de FPS.'] },
  avitaillement: { desc: 'Reliés en permanence aux terminaux, les navires neufs font le plein seuls à chaque escale.', gains: ['Plus jamais d\'arrêt carburant'], catches: ['Transpondeur scellé : ni colis discrets ni affaires noires'], short: [['Plus jamais d\'arrêt carburant'], ['Ni colis discrets ni affaires noires']], leo: ['Il commande son plein tout seul, et il ne vous demande même pas d\'accepter les cookies.'] },
  voiles: { desc: 'Des voiles rigides sur le pont : le vent fait une partie du travail.', gains: ['Consomme nettement moins'], catches: ['Un peu plus cher'], leo: ['Le vent, c\'est la dernière chose à bord qui marche encore sans abonnement.'] },
  electrique: { desc: 'Batteries et panneaux solaires : les petits et moyens navires neufs se passent de fioul.', gains: ['Plus de fioul : l\'électricité suit son prix, en bien plus calme', 'De la vertu chaque mois en mer'], catches: ['Autonomie limitée, qui grandit chaque année', 'Recharge chère dans les petits ports', 'Bien plus cher'], short: [['Plus de fioul', 'De la vertu chaque mois en mer'], ['Autonomie limitée', 'Recharge chère dans les petits ports', 'Bien plus cher']], leo: ['Il ne fait plus aucun bruit. À bord, on se dispute seulement pour le chargeur.'] },
  nanomachines: { desc: 'Des nanomachines entretiennent la coque : les navires neufs se réparent seuls.', gains: ['Se répare seul, sans chantier'], catches: ['Plus cher'], leo: ['Il se répare tout seul pendant la nuit. Comme mon ego. Je plaisante, mon ego ne s\'use jamais.'] },
  annuel: { desc: 'Chaque année, un peu de progrès : les navires neufs consomment encore un peu moins.', gains: ['Consomme un peu moins'], catches: [], leo: ['Chaque année, ils sortent une nouvelle version, et pour une fois, elle est vraiment meilleure.', 'Personne ne remarquera cette mise à jour, sauf vous, sur la facture de carburant.', 'Il consomme encore un peu moins. C\'est rare, une suite meilleure que l\'original.'] },
};
// Les mots courts d'une étape, pour l'ouverture de la cérémonie (ui/salonopening.js).
export const stepWords = (id) => { const { gains, catches, short: [g, c] = [gains, catches] } = STEP_TEXT[id]; return { gains: g, catches: c }; };
export const leoWord = (year) => { const s = stepsOf(year)[0], says = s && STEP_TEXT[s.id].leo; return says ? says[year % says.length] : null; };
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

// Le salon naval de l'année `year` (un progrès par an jusqu'en 2033, data/tech.js ; le code sait en montrer plusieurs) et
// ceux de l'an prochain. En tête, le résultat du défilé jugé ce 1er janvier (ui/boatshow.js), s'il y en a eu un.
// Renvoie true pour « Voir les navires neufs ».
export function techShowDialog(app, year = genNow(app.state)) {
  const body = techShowBody(year);
  body.prepend(...[boatShowResults(app.state, app.ui.activeCompany, year)].filter(Boolean));
  return dialog({ title: `Salon naval · ${year}`, body, wide: true, shake: false, buttons: [{ label: 'Plus tard', value: false, kind: 'ghost' }, { label: 'Voir les navires neufs', value: true, kind: 'primary' }] });
}
// Le contenu du salon d'une année : frise, progrès de l'année, l'an prochain.
function techShowBody(year) {
  const steps = stepsOf(year), next = stepsOf(year + 1), word = leoWord(year);
  return h('div.tech-show', [
    timeline(year),
    word ? h('div.max-call', [advisorPortrait('leo', 66), h('p.max-say', word)]) : null,
    ...(steps.length ? steps.flatMap((step) => [
      h('div.tech-head', [h('span.tech-big', step.icon), h('div', [h('h3', step.name), h('p.muted', STEP_TEXT[step.id].desc)])]),
      h('div.tech-cols', { title: stepFigures(step) }, [
        h('ul.tech-pros', STEP_TEXT[step.id].gains.map((g) => h('li', g))),
        h('ul.tech-cons', [...STEP_TEXT[step.id].catches, ...[STEP_TEXT[step.id].none].filter(Boolean)].map((c) => h('li', c))),
      ]),
    ]) : [h('div.tech-head', [h('span.tech-big', '⚓'), h('div', [h('h3', 'Les navires d\'aujourd\'hui'), h('p.muted', `Le premier salon naval ouvre en janvier ${TECH_START + 1}.`)])])]),
    next.length ? h('div.tech-next', [h('span', 'L\'an prochain :'), ...next.flatMap((n, i) => [i ? ' + ' : ' ', h('b', `${n.icon} ${n.name}`), h('span.muted', ` · ${STEP_TEXT[n.id].gains[0].toLowerCase()}`)])]) : null,
    h('p.small.muted', `Un navire garde pour toujours la génération de sa commande. Dernier cri : chaque navire de l'année en service rassure les chargeurs (confiance +${TECH_TRUST.latest}, jusqu'à +${TECH_TRUST.latestMax}), jusqu'au salon suivant.`),
  ]);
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

// Options de construction : choisies dans la fenêtre de commande d'un modèle (colonne de droite), une ligne
// cochable chacune avec ce qu'elle coûte et retarde pour ce navire. Le dernier choix reste dans app.form.buildOpts.
const OPTION_TEXT = {
  eco: { name: 'Moteur économique', what: 'consommation −15 %' },
  moteur: { name: 'Moteur renforcé', what: '+1 nœud' },
  cales: { name: 'Cales agrandies', what: 'capacité +8 %' },
  tirant: { name: 'Faible tirant d\'eau', what: 'tirant d\'eau −0,8 m' },
  glace: { name: 'Classe glace', what: 'coque renforcée pour les glaces, à moitié prix' },
  electrique: { name: 'Électrique', what: 'plus de fioul ; recharge chère dans les petits ports' },
};
export const optionName = (id) => OPTION_TEXT[id].name;
export const optionWhat = (id) => OPTION_TEXT[id].what;
// L'image d'une option du navire (choix du propriétaire 2026-12-23) : une petite scène peinte, animée (web/img/options/, faites
// par tools/yard-pictures/), fixe quand les animations sont coupées. Les voiles rotors portent la couleur de la compagnie.
export function yardPic(id, color) {
  const own = (COLORS.find((c) => c.id === color) || COLORS[0]).id.slice(1);
  return h('img.yard-pic', { src: `img/options/${id === 'rotors' ? `rotors-${own}` : id}${animationsOn() ? '' : '-fixe'}.webp`, alt: '', width: 165, height: 108, draggable: 'false' });
}
// on : options cochées ; cost(id) → { price, days } : ce que l'option ajoute à ce navire ; closed(id) → raison si le
// modèle ne la prend pas encore (l'électrique des gros navires) ; toggle(id) : coche ou décoche ; free : { id, text },
// l'option offerte par le chantier (actions.YARDS), cochée d'office, sans prix ni délai.
export function optionRows(app, { on, cost, closed, toggle, free = null }) {
  const gen = genNow(app.state), lead = electricLead(app.company()); // ville verte : l'électrique en avance
  // L'électrique : sa batterie de l'année, en jours de mer.
  const what = (id) => (id === 'electrique' ? `batterie de ${electricRange(gen + lead)} jours de mer ; ${OPTION_TEXT[id].what}` : OPTION_TEXT[id].what);
  return h('div.opt-cards', Object.keys(BUILD_OPTIONS).filter((id) => optionVisible(id, gen, lead)).map((id) => {
    const gift = free?.id === id;
    const no = gift ? null : closed(id), sel = !no && on.includes(id), c = no || gift ? null : cost(id);
    return h('button.opt-card', { class: [sel ? 'on' : '', no ? 'closed' : '', gift ? 'gift' : ''].filter(Boolean).join(' ') || null, disabled: !!no || gift, 'aria-pressed': sel ? 'true' : 'false', onclick: () => toggle(id) }, [
      yardPic(id),
      h('span.opt-txt', [h('b', OPTION_TEXT[id].name), h('span', no || (gift ? `${what(id)} ; ${free.text}` : what(id)))]),
      gift ? h('span.opt-cost', [h('b', 'Offert')]) : c ? h('span.opt-cost', [h('b', `+${money(c.price)}`), h('span', `+${c.days} j`)]) : null,
      sel ? h('span.opt-check', '✔') : null,
    ]);
  }));
}
