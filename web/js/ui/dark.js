// Interface des affaires noires (proposition, saisies) et lignes de risque associées.
// Tous les risques sont dits avant la décision : douane, confiscation, infamie, refus.
import { homeOf } from '../sim/home.js';
import { portName, shipById, repCap, infamyTotal } from '../sim/core.js';
import * as eco from '../sim/economy.js';
import { DARK, DARK_KINDS, acceptDark, refuseDark, refusalRisk, resolveSeized, darkDetect, grudgeAt } from '../sim/dark.js';
import { gangName } from '../data/sanctions.js';
import { h, money, num, date, dialog, confirmBox, toast, pctOf } from './dom.js';
import { riskWords } from './shady.js';
import { cargoSteps, cargoCustomsK } from '../sim/shady.js';
import { crewHint } from './risk.js';
import { crossesLine, BLACKLIST, shadowCreditFull } from '../sim/shadow.js';
import { crownedByBlacklist } from '../sim/victory.js';
import { crewPic } from './intel.js';
import { showScene, scenesOn } from './scenes.js';
import { sceneShipOf } from './sceneship.js';
import { SKILLS } from '../sim/crew.js';
import { concealEl } from './shiproles.js';
import { BIG_KINDS, bigDetect, bigJob } from '../sim/bigjob.js';


// Ce qu'il en coûterait si la douane trouvait la cargaison (même calcul que la simulation).
export const bailOf = (state, ship) => Math.round(Math.max(1e6, eco.shipValue(state, ship) * 0.6) / 10000) * 10000;
const ransomOf = (state, ship) => [Math.round(Math.max(500000, eco.shipValue(state, ship) * 0.35) / 10000) * 10000, Math.round((150000 + 120000 * (ship.crew || 0)) / 10000) * 10000];

// Cargaison noire ordinaire ou grosse affaire de l'année (sim/bigjob.js) : sa sorte, et la fouille à une escale (la
// douane qui guette une grosse affaire compte, même calcul que le tirage).
const kindOf = (dk) => (dk.big ? BIG_KINDS : DARK_KINDS)[dk.kind];
const oddsAt = (state, ship, to) => (ship.dark.big ? bigDetect(state, ship, to) : darkDetect(ship, to, homeOf(state, ship), ship.dark.steps || 0, ship.dark.customsK ?? 1));
const watchedLine = (state, ship) => {
  const j = ship.dark.big ? bigJob(state, ship.dark.id) : null;
  return j?.watch ? ` La douane de la région « ${j.region} » guette : fouille doublée dans ses ports.` : null;
};

// Lignes de risque pour un navire (cargaison noire à bord) et une escale `to`.
export function darkLines(state, ship, to, { short = false } = {}) {
  const out = [];
  const company = state.companies[ship.owner];
  // En-tête de la fiche : une ligne courte chacune, les conséquences au survol.
  if (short) {
    if (ship.dark) {
      const K = kindOf(ship.dark);
      const p = to ? oddsAt(state, ship, to) : 0;
      out.push(h(`div.risk-line.${p >= 0.2 ? 'neg' : 'warn-text'}`, { title: company.secretInfamy
        ? `Si la douane la trouve : navire confisqué (caution ${money(bailOf(state, ship))}), amende de ${money(ship.dark.pay * 0.5)}, scandale (infamie +${DARK.caughtInfamy}, vertu −25), et votre dossier secret sort avec (infamie +${num(company.secretInfamy)}).`
        : `Si la douane la trouve : navire confisqué (caution ${money(bailOf(state, ship))}), amende de ${money(ship.dark.pay * 0.5)}, scandale (infamie +${DARK.caughtInfamy}, vertu −25).` },
        to ? [h('span', `${K.icon} Cargaison noire · fouille à ${portName(to)} :`), ' ', h('b', riskWords(p, ship.crew || 0))] : `${K.icon} Cargaison noire pour ${portName(ship.dark.to)} · ${money(ship.dark.pay)} · avant le ${date(ship.dark.deadline, true)}`));
    }
    const g = to ? grudgeAt(state, company, to) : 0;
    if (g) out.push(h('div.risk-line.neg', { title: `Un gang de ${portName(to)} en veut à votre compagnie jusqu'au ${date(g, true)} : à chaque escale, ${pctOf(DARK.grudgeSeize)} de risque qu'il s'empare du navire ou de l'équipage (rançon à payer).` }, `⚠ Gang de ${portName(to)} : ${pctOf(DARK.grudgeSeize)} de saisie à l'escale`));
    return out;
  }
  if (ship.dark) {
    const K = kindOf(ship.dark), here = to === ship.dark.to;
    const p = to ? oddsAt(state, ship, to) : null;
    out.push(h(`div.risk-line.${p >= 0.2 ? 'neg' : 'warn-text'}`, [
      `${K.icon} Cargaison noire : ${K.name.toLowerCase()} pour ${portName(ship.dark.to)}, ${money(ship.dark.pay)} à la livraison avant le ${date(ship.dark.deadline, true)}.`,
      to ? (here ? ` Fouille à ${portName(to)}, port de livraison : risque ${riskWords(p, ship.crew || 0)}.` : ` Fouille à ${portName(to)} : risque ${riskWords(p, ship.crew || 0)}.`) : null,
      to ? crewHint(ship.crew) : null,
      watchedLine(state, ship),
      ` Si la douane la trouve : navire confisqué (caution ${money(bailOf(state, ship))}), amende de ${money(ship.dark.pay * 0.5)}, scandale (infamie +${DARK.caughtInfamy}, vertu −25).`,
      company.secretInfamy ? ` Votre dossier secret sortirait avec : confiance et vertu plafonnées à ${num(repCap({ ...company, infamy: infamyTotal(company) + DARK.caughtInfamy }))}/100.` : null,
    ]));
  }
  const g = to ? grudgeAt(state, company, to) : 0;
  if (g) out.push(h('div.risk-line.neg', `⚠ À ${portName(to)}, ${gangName(to)} en veut à votre compagnie jusqu'au ${date(g, true)} : à chaque escale, ${pctOf(DARK.grudgeSeize)} de risque de voir le navire ou l'équipage saisi (rançon à payer).`));
  return out;
}

// La proposition : la scène de la voiture noire (un grand moment, choix du propriétaire 2026-11-30), puis le choix, avec
// le contrebandier de l'équipage en grand à gauche. Fermer la fenêtre vaut refus.
export async function darkOfferDialog(app, note) {
  const { state } = app;
  const ship = shipById(state, note.shipId), o = note.offer;
  if (!ship || !o || ship.port !== o.from || ship.dark || ship.cargo) return;
  const company = state.companies[ship.owner];
  const K = DARK_KINDS[o.kind];
  if (scenesOn()) await showScene(app, 'deal', { color: company.color, ship: sceneShipOf(state, ship), text: note.text, next: true }); // se ferme seule, le choix suit
  const p = darkDetect(ship, o.to, company.homePort, cargoSteps(state, ship), cargoCustomsK(state));
  // Déjà connue (infamie publique) : l'infamie compte tout de suite ; sinon elle va au dossier secret (sim/shadow.js),
  // qui sort de lui-même si l'affaire fait franchir la ligne de la liste noire.
  const crowned = crownedByBlacklist(state, company); // un concurrent qui gagnerait si l'on passait sur la liste noire
  const line = crossesLine(company, K.infamy), known = (company.infamy || 0) > 0 || line, file = (company.secretInfamy || 0) + K.infamy;
  const cap = repCap({ ...company, infamy: (line ? infamyTotal(company) : company.infamy || 0) + K.infamy });
  const capOut = repCap({ ...company, infamy: infamyTotal(company) + K.infamy + DARK.caughtInfamy }); // si la douane trouve
  const [rShip, rCrew] = ransomOf(state, ship);
  // Ce que coûterait un refus, lu dans la simulation (rien au port de l'ombre de la compagnie).
  const risk = refusalRisk(company, o.from);
  const body = h('div.offer-body', [crewPic(SKILLS.contrebande.icon), h('div', [
    h('p', [h('b', `${K.icon} ${K.name}`), ` — de ${portName(o.from)} à ${portName(o.to)} (${num(o.nm)} milles), avant le ${date(o.deadline, true)}.`]),
    h('p', ['Payé ', h('b.pos', money(o.pay)), ' en liquide à la livraison. La marchandise occupe toute la cale : pas d\'autre chargement pendant ce voyage.']),
    known
      ? h('p.warn-text', `☠ Point de non-retour : infamie +${K.infamy}. Votre confiance et votre vertu ne pourront plus jamais dépasser ${cap}/100 (confiance aujourd'hui : ${Math.round(company.confidence ?? company.reputation)}). Moins de confiance : moins de bons contrats, des prêts plus chers.`)
      : h('p.warn-text', `☠ Point de non-retour : infamie +${K.infamy} dans votre dossier secret (${num(file)} en tout). Tant que personne ne sait, vos notes ne bougent pas. Si la douane trouve une cargaison noire, tout sort : confiance et vertu plafonnées à ${capOut}/100, pour toujours.`),
    h('p', [`Douane à l'arrivée : risque ${riskWords(p, ship.crew || 0)} à ${portName(o.to)}, et à chaque escale en route. Si elle trouve : navire confisqué (caution de ${money(bailOf(state, ship))} pour le récupérer, ou il est perdu), amende de ${money(o.pay * 0.5)}, équipage arrêté, scandale public (infamie +${DARK.caughtInfamy}, vertu −25).`, crewHint(ship.crew)]),
    concealEl(ship, cargoSteps(state, ship)),
    !risk ? h('p', 'En refusant : rien à craindre, vous êtes chez vous. Ni rancune ni saisie.') : h('p', `En refusant : ${pctOf(risk.seize)} de risque qu'ils s'emparent du navire (rançon ${money(rShip)}) ou de l'équipage (rançon ${money(rCrew)}), puis ${gangName(o.from)} vous en voudra ${risk.grudgeDays} jours (${pctOf(risk.grudgeSeize)} de risque de saisie à chaque escale de vos navires à ${portName(o.from)}).`),
    !risk ? h('p', 'En retard : plus de paie, mais chez vous, on passe l\'éponge.') : h('p', `En retard : plus de paie, et ${gangName(o.from)} vous en voudra ${risk.grudgeDays} jours.`),
    line
      ? h('p.warn-text', shadowCreditFull(state, company)
        ? `⛔ Liste noire : cette affaire porterait votre infamie à ${Math.round(infamyTotal(company) + K.infamy)}. À ${BLACKLIST.infamy}, votre compagnie entre sur la liste noire internationale, pour toujours : ports d'Europe, d'Amérique du Nord, du Japon, de Corée et d'Océanie fermés (navires saisis), banques régulières fermées (première sur la liste, la banque de l'ombre vous prêterait tout son crédit, 15 points plus cher), chargeurs honnêtes perdus. C'est aussi le chemin de la victoire « La flotte fantôme ».`
        : `⛔ Liste noire : cette affaire porterait votre infamie à ${Math.round(infamyTotal(company) + K.infamy)}. À ${BLACKLIST.infamy}, votre compagnie entre sur la liste noire internationale, pour toujours : ports d'Europe, d'Amérique du Nord, du Japon, de Corée et d'Océanie fermés (navires saisis), banques régulières fermées (la banque de l'ombre prête deux fois moins, 15 points plus cher), chargeurs honnêtes perdus. C'est aussi le chemin de la victoire « La flotte fantôme ».`)
      : crossesLine(company, K.infamy + DARK.caughtInfamy) ? h('p.warn-text', `⛔ Si la douane trouve la cargaison, l'infamie gagnerait encore ${DARK.caughtInfamy} points et ferait entrer votre compagnie sur la liste noire internationale (à ${BLACKLIST.infamy}).`) : null,
    line ? h('p.small.muted', 'Sur la liste noire, on sort aussi du jeu des rachats : personne ne peut plus vous racheter, et vous ne rachetez plus personne.') : null,
    line && crowned ? h('p.warn-text', `⚠ ${crowned.name} a éliminé tous vos autres concurrents en règle : si vous entrez sur la liste noire, la victoire « Seul maître à bord » est à lui.`) : null,
    h('p.hint', 'Fermer cette fenêtre revient à refuser.'),
  ])]);
  const v = await dialog({ title: 'Une « vraie » affaire', body, wide: true, buttons: [{ label: 'Refuser', value: 'no', kind: 'ghost' }, { label: 'Accepter', value: 'yes', kind: 'danger' }] });
  if (v === 'yes') {
    if (!company.crossed && !(await confirmBox('Point de non-retour', 'Votre compagnie n\'aura plus jamais une réputation intacte. Accepter quand même ?', 'Accepter'))) return refuse(app, ship, o);
    if (crossesLine(company, K.infamy) && !(await confirmBox('Entrer sur la liste noire ?', 'Votre compagnie sera sur la liste noire internationale, pour toujours. Accepter quand même ?', 'Accepter'))) return refuse(app, ship, o);
    const r = app.act(() => acceptDark(state, ship.id, o), { sound: 'crates' });
    if (r?.ok) { toast(`Cargaison embarquée. Cap sur ${portName(o.to)} : personne ne doit savoir.`, { timeout: 6000 }); app.open('ship', ship.id, 'depart'); app.form.dest[ship.id] = o.to; app.refresh(); }
    return;
  }
  return refuse(app, ship, o);
}
function refuse(app, ship, o) {
  const r = app.act(() => app.withRng((rng) => refuseDark(app.state, rng, ship.id, o)));
  if (r?.ok && !r.seized) {
    if (!refusalRisk(app.state.companies[ship.owner], o.from)) toast('Vous refusez. Ici, on vous connaît : personne ne vous en voudra.', { timeout: 6000 });
    else toast(`Vous refusez. On vous regarde partir sans un mot : ${portName(o.from)} ne vous oubliera pas.`, { kind: 'warn', timeout: 7000 });
  }
  if (r?.seized) app.handleNotes([{ kind: 'seized', shipId: ship.id, company: ship.owner, seized: r.seized, text: r.seized.kind === 'ship' ? `Le refus ne passe pas : des hommes armés s'emparent du ${ship.name} et de son équipage. Ils réclament ${money(r.seized.ransom)}.` : `Le refus ne passe pas : des hommes armés enlèvent l'équipage du ${ship.name}. Ils réclament ${money(r.seized.ransom)}.` }]);
}

// Après une saisie : payer (rançon ou caution) ou abandonner.
export async function seizedDialog(app, shipId) {
  const { state, ctx } = app;
  const ship = shipById(state, shipId);
  const s = ship?.seized;
  if (!s) return;
  const justice = s.by === 'justice', crew = s.kind === 'crew';
  const text = justice
    ? `La justice de ${portName(s.port)} a confisqué le ${ship.name}. Payer la caution de ${money(s.ransom)} pour le récupérer (10 à 20 jours de procédure), ou l'abandonner : il est perdu.`
    : crew
      ? `L'équipage du ${ship.name} est aux mains de ${gangName(s.port)} à ${portName(s.port)}. Payer ${money(s.ransom)} pour le libérer, ou l'abandonner : un nouvel équipage sera recruté (60 k$, une semaine), sans l'expérience ni les spécialités de l'ancien, et votre vertu en souffrira (−8).`
      : `Le ${ship.name} et son équipage sont aux mains de ${gangName(s.port)} à ${portName(s.port)}. Payer ${money(s.ransom)} pour les libérer, ou les abandonner : le navire est perdu, et votre vertu en souffrira (−8).`;
  const v = await dialog({ title: justice ? 'Navire confisqué' : crew ? 'Équipage enlevé' : 'Navire aux mains d\'un gang', body: h('p', text), buttons: [
    { label: crew ? 'Abandonner l\'équipage' : 'Abandonner le navire', value: 'abandonner', kind: 'ghost' },
    { label: `${justice ? 'Payer la caution' : 'Payer la rançon'} · ${money(s.ransom)}`, value: 'payer', kind: 'primary' },
  ] });
  if (!v) return;
  if (v === 'abandonner' && !crew && !(await confirmBox('Abandonner le navire ?', `Le ${ship.name} sera perdu pour de bon.`, 'Abandonner'))) return;
  app.act(() => app.withRng((rng) => resolveSeized(state, ctx, rng, shipId, v)), { sound: v === 'payer' ? 'pay' : null });
}
