// Interface des affaires noires (proposition, saisies) et lignes de risque associées.
// Tous les risques sont dits avant la décision : douane, confiscation, infamie, refus.
import { portName, shipById, repCap, infamyTotal, shadowRateAt, SHADOW_LENDER } from '../sim/core.js';
import * as eco from '../sim/economy.js';
import { DARK, VIP, bailOf, darkFine, acceptDark, lateGrudge, resolveSeized, grudgeAt, jobFor, jobRoute, jobOdds, darkOddsAt, jobKind, boardOf, boardNext, boardPay, gangRivals, jobLv, darkPort, slotsAt, sanctionPay, jobsToList, vendettaOf, payBlood } from '../sim/dark.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { GOODS } from '../data/goods.js';
import { gangName } from '../data/sanctions.js';
import { h, money, num, date, dialog, confirmBox, toast, pctOf } from './dom.js';
import { riskWords, levelClass } from './shady.js';
import { flagEl } from './flags.js';
import { cargoSteps } from '../sim/shady.js';
import { crewHint, justWarn, parcelAboardLine } from './risk.js';
import { crossesLine, BLACKLIST, shadowCreditFull, shadowLoan } from '../sim/shadow.js';
import { crewPic } from './intel.js';
import { showScene, scenesOn, nextDeal } from './scenes.js';
import { sceneShipOf } from './sceneship.js';
import { SKILLS } from '../sim/crew.js';
import { concealEl } from './shiproles.js';
import { BIG_KINDS, bigDetect, bigJob, bigReady } from '../sim/bigjob.js';
import { MAFIA, starAt } from '../sim/mafia.js';
import { gangCard, partnerLine } from './mafia.js';
import { starEl } from './mafiastar.js';
import { supplyRisk } from '../sim/supplies.js';
import { coverReady } from '../sim/cover.js';
import { zoneById } from '../sim/piracy.js';
import { coverLine, COVER_TIP } from './cover.js';



// La chanson des affaires noires, « The Ring and the Star » (choix du propriétaire, 2026-12-24 : « we could play it for any dark job ») :
// elle prend la place de la musique dès l'affaire prise et passe en entier, une fois par an au plus avec le même gang. Le souvenir
// ne vit que le temps de la partie ouverte (jamais sauvegardé).
const SONG_EVERY = 365 * 24, heard = new WeakMap();
export function darkSong(app, company, port) {
  if (!app.audio.settings.music) return;
  if (!heard.has(app.state)) heard.set(app.state, {});
  const last = heard.get(app.state), key = `${company.id}:${port}`;
  if (app.state.t - (last[key] ?? -Infinity) < SONG_EVERY) return;
  last[key] = app.state.t;
  app.audio.playSong('darkJob');
}

// Cargaison noire ordinaire ou grosse affaire de l'année (sim/bigjob.js) : sa sorte, et la fouille à une escale (la
// douane qui guette une grosse affaire compte, même calcul que le tirage).
const kindOf = (dk) => (dk.big ? BIG_KINDS[dk.kind] : jobKind(dk));
const oddsAt = (state, ship, to) => (ship.dark.big ? bigDetect(state, ship, to) : darkOddsAt(state, ship, to)); // largage au large compris (sim/dark.js DROP)
const watchedLine = (state, ship) => {
  const j = ship.dark.big ? bigJob(state, ship.dark.id) : null;
  return j?.watch ? ` La douane de la région « ${j.region} » guette : fouille doublée dans ses ports.` : null;
};

// Passager de marque (sim/dark.js VIP) : ce qui arrive si la douane le trouve. from : le port du gang qui l'a confié.
export const vipCaughtText = (from, price) => `Si la douane le trouve : les autorités l'emmènent et retiennent le navire ${VIP.heldDays} jours, sans amende ni scandale. Mais ${gangName(from)} ne pardonne pas : pendant un an, le premier de vos navires à quai cales vides dans un port de ${FLAGS[PORTS[from].flag].name} explosera ou disparaîtra (perte totale, l'assurance ne couvre pas un sabotage), sauf si vous payez le prix du sang (${money(price)}).`;
// Destination dans le pays d'une vendetta : la ligne de risque, et le texte complet (fenêtre, confirmation du départ).
const vendettaText = (state, v, to) => `À ${portName(to)}, ${gangName(v.from)} attend vos navires jusqu'au ${date(v.until, true)} : à quai cales vides, un navire y explose ou disparaît. Tant qu'il a une cargaison à bord, il ne risque rien ; une fois déchargé, faites-le repartir ou recharger aussitôt. Prix du sang pour arrêter la vendetta : ${money(v.price)}.`;
function vendettaLine(state, company, to, short) {
  const v = to ? vendettaOf(state, company, to) : null;
  if (!v) return null;
  return short ? h('div.risk-line.neg', { title: vendettaText(state, v, to) }, `🧨 Vendetta à ${portName(to)} : cales vides à quai, le navire saute`) : h('div.risk-line.neg', `🧨 ${vendettaText(state, v, to)}`);
}

// Armes et carburant pour les pirates (sim/supplies.js) : c'est la marine qui les cherche, au rendez-vous, pas la douane d'une escale.
function supplyLine(state, ship, short = false) {
  const dk = ship.dark, zone = zoneById(dk.zone).name, p = supplyRisk(state, ship), icon = kindOf(dk).icon;
  const caught = `Si la marine la trouve : ni paie, ni vague de pirates, navire confisqué (caution ${money(bailOf(state, ship))}), amende de ${money(darkFine(dk.pay))}, scandale (infamie +${DARK.caughtInfamy}, vertu −${DARK.caughtVirtue}).`;
  if (dk.found) return h('div.risk-line.neg', `${icon} Armes trouvées par la marine : escorté à ${portName(dk.to)}, où la justice l'attend.`);
  const cls = `div.risk-line.${p >= 0.2 ? 'neg' : 'warn-text'}`;
  return short ? h(cls, { title: caught }, [h('span', `${icon} Rendez-vous des pirates (${zone}) · la marine :`), ' ', h('b', riskWords(p, ship.crew || 0))])
    : h(cls, [h('span', `${icon} Armes et carburant pour les pirates (${zone}) : ${money(dk.pay)} au rendez-vous. Risque que la marine le trouve : ${riskWords(p, ship.crew || 0)}.`), crewHint(ship.crew), ' ', h('span', caught)]);
}

// Un gang de ce port en veut à la compagnie : à dire avant toute escale, chargé ou non.
export function grudgeLine(state, company, to) {
  const g = to ? grudgeAt(state, company, to) : 0;
  return g ? h('div.risk-line.neg', `⚠ À ${portName(to)}, ${gangName(to)} en veut à votre compagnie jusqu'au ${date(g, true)} : à chaque escale, ${pctOf(DARK.grudgeSeize)} de risque de voir le navire ou l'équipage saisi (rançon à payer).`) : null;
}

// Lignes de risque pour un navire (cargaison noire à bord) et une escale `to`.
export function darkLines(state, ship, to, { short = false } = {}) {
  const out = [];
  const company = state.companies[ship.owner];
  // En-tête de la fiche : une ligne courte chacune, les conséquences au survol.
  if (short) {
    if (ship.dark) {
      const K = kindOf(ship.dark);
      const p = to && ship.dark.kind !== 'supply' ? oddsAt(state, ship, to) : 0;
      if (ship.dark.kind === 'supply') out.push(supplyLine(state, ship, true));
      else if (ship.dark.kind === 'vip') out.push(h(`div.risk-line.${p >= 0.2 ? 'neg' : 'warn-text'}`, { title: vipCaughtText(ship.dark.from, ship.dark.pay * VIP.blood) },
        to ? [h('span', `${K.icon} Passager de marque · fouille à ${portName(to)} :`), ' ', h('b', riskWords(p, ship.crew || 0))] : `${K.icon} Passager de marque pour ${portName(ship.dark.to)} · ${money(ship.dark.pay)} · avant le ${date(ship.dark.deadline, true)}`));
      else out.push(h(`div.risk-line.${p >= 0.2 ? 'neg' : 'warn-text'}`, { title: coverReady(company) ? COVER_TIP : company.secretInfamy
        ? `Si la douane la trouve : navire confisqué (caution ${money(bailOf(state, ship))}), amende de ${money(darkFine(ship.dark.pay))}, scandale (infamie +${DARK.caughtInfamy}, vertu −25), et votre dossier secret sort avec (infamie +${num(company.secretInfamy)}).`
        : `Si la douane la trouve : navire confisqué (caution ${money(bailOf(state, ship))}), amende de ${money(darkFine(ship.dark.pay))}, scandale (infamie +${DARK.caughtInfamy}, vertu −25).` },
        to ? [h('span', ship.dark.drop && to === ship.dark.to ? `${K.icon} Cargaison noire · garde-côtes au large de ${portName(to)} :` : `${K.icon} Cargaison noire · fouille à ${portName(to)} :`), ' ', h('b', riskWords(p, ship.crew || 0))]
          : ship.dark.drop ? `${K.icon} Cargaison noire à larguer au large de ${portName(ship.dark.to)} · ${money(ship.dark.pay)} · avant le ${date(ship.dark.deadline, true)}` : `${K.icon} Cargaison noire pour ${portName(ship.dark.to)} · ${money(ship.dark.pay)} · avant le ${date(ship.dark.deadline, true)}`));
    }
    // L'enveloppe d'un gang (sim/mafia.js) : jamais fouillée ; la date, ou le retour au gang.
    const E = ship.envelope;
    if (E) out.push(E.back
      ? h('div.risk-line.warn-text', { title: `En retard : rapportée à ${portName(E.from)} avant le ${date(E.back, true)}, rien n'est perdu ; sinon ${gangName(E.from)} vous retire une étoile.` }, `✉ Enveloppe à rapporter à ${portName(E.from)} avant le ${date(E.back, true)}`)
      : h('div.risk-line', { title: `Jamais fouillée. Remise à ${portName(E.to)} avant le ${date(E.deadline, true)} : ${money(E.pay)}, et un service pour ${gangName(E.from)}.` }, `✉ Enveloppe pour ${portName(E.to)} · avant le ${date(E.deadline, true)}`));
    const g = to ? grudgeAt(state, company, to) : 0;
    if (g) out.push(h('div.risk-line.neg', { title: `Un gang de ${portName(to)} en veut à votre compagnie jusqu'au ${date(g, true)} : à chaque escale, ${pctOf(DARK.grudgeSeize)} de risque qu'il s'empare du navire ou de l'équipage (rançon à payer).` }, `⚠ Gang de ${portName(to)} : ${pctOf(DARK.grudgeSeize)} de saisie à l'escale`));
    const vs = vendettaLine(state, company, to, true);
    if (vs) out.push(vs);
    return out;
  }
  if (ship.dark?.kind === 'supply') {
    out.push(supplyLine(state, ship), ship.dark.found ? null : coverLine(company, { dark: true }));
  } else if (ship.dark?.kind === 'vip') {
    const K = kindOf(ship.dark), here = to === ship.dark.to;
    const p = to ? oddsAt(state, ship, to) : null;
    out.push(h(`div.risk-line.${p >= 0.2 ? 'neg' : 'warn-text'}`, [
      `${K.icon} Passager de marque pour ${portName(ship.dark.to)}, ${money(ship.dark.pay)} à l'arrivée avant le ${date(ship.dark.deadline, true)}.`,
      to ? (here ? ` Fouille à ${portName(to)}, port d'arrivée : risque ${riskWords(p, ship.crew || 0)}.` : ` Fouille à ${portName(to)} : risque ${riskWords(p, ship.crew || 0)}.`) : null,
      to ? crewHint(ship.crew) : null,
      ` ${vipCaughtText(ship.dark.from, ship.dark.pay * VIP.blood)}`,
    ]));
  } else if (ship.dark) {
    const K = kindOf(ship.dark), here = to === ship.dark.to;
    const p = to ? oddsAt(state, ship, to) : null;
    out.push(h(`div.risk-line.${p >= 0.2 ? 'neg' : 'warn-text'}`, [
      ship.dark.drop
        ? `${K.icon} Cargaison noire : ${K.low ?? K.name.toLowerCase()} à larguer au large de ${portName(ship.dark.to)}, ${money(ship.dark.pay)} à la livraison avant le ${date(ship.dark.deadline, true)}. Le navire n'entre pas au port : il repart seul vers ${portName(ship.dark.land)}.`
        : `${K.icon} Cargaison noire : ${K.low ?? K.name.toLowerCase()} pour ${portName(ship.dark.to)}, ${money(ship.dark.pay)} à la livraison avant le ${date(ship.dark.deadline, true)}.`,
      to ? (here && ship.dark.drop ? ` Garde-côtes au large de ${portName(to)} : risque ${riskWords(p, ship.crew || 0)}.` : here ? ` Fouille à ${portName(to)}, port de livraison : risque ${riskWords(p, ship.crew || 0)}.` : ` Fouille à ${portName(to)} : risque ${riskWords(p, ship.crew || 0)}.`) : null,
      to ? crewHint(ship.crew) : null,
      watchedLine(state, ship),
      ` Si la douane la trouve : navire confisqué (caution ${money(bailOf(state, ship))}), amende de ${money(darkFine(ship.dark.pay))}, scandale (infamie +${DARK.caughtInfamy}, vertu −25).`,
      company.secretInfamy ? ` Votre dossier secret sortirait avec : confiance et vertu plafonnées à ${num(repCap({ ...company, infamy: infamyTotal(company) + DARK.caughtInfamy }))}/100.` : null,
    ]));
    out.push(coverLine(company, { dark: true }));
  }
  const g = grudgeLine(state, company, to);
  if (g) out.push(g);
  const vl = vendettaLine(state, company, to, false);
  if (vl) out.push(vl);
  return out;
}

// Prendre une affaire du tableau : les conditions, avec le contrebandier de l'équipage en grand à gauche (la scène du gang
// passe avant, à l'arrivée : darkOfferDialog). La laisser ne coûte rien (choix du propriétaire, 2026-12-09) : elle reste
// au tableau jusqu'à son remplacement.
// Liste noire : la destination prévue est fermée, le gang fait livrer ailleurs (sim/dark.js BACK_DOORS).
const backDoorText = (j, to) => `Porte de derrière : ${portName(j.to)} vous est fermé (liste noire), alors ${gangName(j.from)} fait livrer à ${portName(to)}, payé pour cette distance.`;
// Liste noire, drogue : largage au large du port fermé, puis le port ouvert où le navire repart seul (sim/dark.js DROP).
const dropText = (to, land) => `Largage au large : ${portName(to)} vous est fermé (liste noire). Le navire s'arrête au large, la marchandise passe à un bateau rapide, puis il repart seul vers ${portName(land)}. Son plein compte les deux étapes.`;
export async function takeDialog(app, ship, j) {
  const { state, ctx } = app;
  const q = jobFor(state, ctx, ship, j);
  if (!q.ok) return toast(q.why, { kind: 'warn' });
  const company = state.companies[ship.owner];
  const K = jobKind(j), to = q.to;
  const p = jobOdds(state, ctx, ship, j);
  // Largage au large (sim/dark.js DROP) : le patron montre d'abord qu'on reste loin du port (scène 'dropOff', si elle existe).
  if (q.drop && scenesOn()) await showScene(app, 'dropOff', { color: company.color, ship: sceneShipOf(state, ship), text: `Pas question d'entrer à ${portName(to)} : on largue au large.`, next: true });
  const vip = j.kind === 'vip';
  // Déjà connue (infamie publique) : l'infamie compte tout de suite ; sinon elle va au dossier secret (sim/shadow.js),
  // qui sort de lui-même si l'affaire fait franchir la ligne de la liste noire.
  const line = crossesLine(company, K.infamy), known = (company.infamy || 0) > 0 || line, file = (company.secretInfamy || 0) + K.infamy;
  const cap = repCap({ ...company, infamy: (line ? infamyTotal(company) : company.infamy || 0) + K.infamy });
  const capOut = repCap({ ...company, infamy: infamyTotal(company) + K.infamy + DARK.caughtInfamy }); // si la douane trouve
  const late = lateGrudge(company, j.from);
  const body = h('div.offer-body', [crewPic(SKILLS.contrebande.icon), h('div', [
    h('p', [h('b', `${K.icon} ${K.name}`), ` — de ${portName(j.from)} à ${portName(to)} (${num(q.nm)} milles), avant le ${date(q.deadline, true)}.`]),
    q.back ? h('p', backDoorText(j, to)) : null,
    q.drop ? h('p', dropText(to, q.land)) : null,
    vip ? h('p', ['Payé ', h('b.pos', money(q.pay)), ' en liquide à l\'arrivée. Il voyage seul, discrètement : pas d\'autre chargement pendant ce voyage.'])
      : h('p', ['Payé ', h('b.pos', money(q.pay)), ' en liquide à la livraison. La marchandise occupe toute la cale : pas d\'autre chargement pendant ce voyage.']),
    known
      ? h('p.warn-text', `☠ Point de non-retour : infamie +${K.infamy}. Votre confiance et votre vertu ne pourront plus jamais dépasser ${cap}/100 (confiance aujourd'hui : ${Math.floor(company.confidence ?? company.reputation)}). Moins de confiance : moins de bons contrats, des prêts plus chers.`)
      : h('p.warn-text', `☠ Point de non-retour : infamie +${K.infamy} dans votre dossier secret (${num(file)} en tout). Tant que personne ne sait, vos notes ne bougent pas. Si la douane trouve une cargaison noire, tout sort : confiance et vertu plafonnées à ${capOut}/100, pour toujours.`),
    vip ? h('p.warn-text', [`Douane à l'arrivée : risque ${riskWords(p, ship.crew || 0)} à ${portName(to)} (un homme se cache moins bien qu'un colis). Le navire y va d'une traite, sans escale. ${vipCaughtText(j.from, q.pay * VIP.blood)}`, crewHint(ship.crew)]) : h('p', [q.drop ? `Garde-côtes au largage : risque ${riskWords(p, ship.crew || 0)} au large de ${portName(to)}, plus fort qu'à la douane du port. Le navire y va d'une traite, sans escale. S'ils trouvent : navire confisqué (caution de ${money(bailOf(state, ship))} pour le récupérer, ou il est perdu), amende de ${money(darkFine(q.pay))}, équipage arrêté, scandale public (infamie +${DARK.caughtInfamy}, vertu −25).` : `Douane à l'arrivée : risque ${riskWords(p, ship.crew || 0)} à ${portName(to)}. Le navire y va d'une traite, sans escale. Si elle trouve : navire confisqué (caution de ${money(bailOf(state, ship))} pour le récupérer, ou il est perdu), amende de ${money(darkFine(q.pay))}, équipage arrêté, scandale public (infamie +${DARK.caughtInfamy}, vertu −25).`, crewHint(ship.crew)]),
    vip ? null : coverLine(company, { dark: true }),
    concealEl(ship, cargoSteps(state, ship)),
    parcelAboardLine(company, ship, j.from),
    h('p', starAt(company, j.from) === MAFIA.keep ? `Livrée, elle compte pour ✮4 auprès de ${gangName(j.from)}. Trouvée par la douane : vos missions vers ✮4 repartent de zéro auprès de ce gang.` : starAt(company, j.from) < 4 ? `Livrée, elle compte pour ✮4 auprès de ${gangName(j.from)}. Trouvée par la douane : une étoile perdue auprès de ce gang.` : `Trouvée par la douane : une étoile perdue auprès de ${gangName(j.from)}.`),
    !late ? h('p', `En retard : plus de paie et une mission effacée vers l'étoile suivante, mais ${gangName(j.from)} passe l'éponge (✮${MAFIA.board} et plus : pas de rancune).`) : h('p', `En retard : plus de paie, une mission effacée, et ${gangName(j.from)} vous en voudra ${late.grudgeDays} jours (${pctOf(late.grudgeSeize)} de risque de saisie à chaque escale de vos navires à ${portName(j.from)}).`),
    line
      ? h('p.warn-text', shadowCreditFull(state, company)
        ? `⛔ Liste noire : cette affaire porterait votre infamie à ${Math.round(infamyTotal(company) + K.infamy)}. À ${BLACKLIST.infamy}, votre compagnie entre sur la liste noire internationale, pour toujours : ports d'Europe, d'Amérique du Nord, du Japon, de Corée et d'Océanie fermés (navires saisis), banques régulières fermées (Ennemi public numéro un, la banque de l'ombre vous prêterait ${pctOf(shadowLoan(state, company))} de votre flotte, à ${Math.round(shadowRateAt(SHADOW_LENDER.from) * 100)} %, moins avec vos étoiles ✮), chargeurs honnêtes perdus. C'est aussi le chemin de la victoire « La flotte fantôme ».`
        : `⛔ Liste noire : cette affaire porterait votre infamie à ${Math.round(infamyTotal(company) + K.infamy)}. À ${BLACKLIST.infamy}, votre compagnie entre sur la liste noire internationale, pour toujours : ports d'Europe, d'Amérique du Nord, du Japon, de Corée et d'Océanie fermés (navires saisis), banques régulières fermées (la banque de l'ombre prête ${pctOf(shadowLoan(state, company))} de votre flotte, à ${Math.round(shadowRateAt(SHADOW_LENDER.from) * 100)} %, moins avec vos étoiles ✮), chargeurs honnêtes perdus. C'est aussi le chemin de la victoire « La flotte fantôme ».`)
      : !vip && crossesLine(company, K.infamy + DARK.caughtInfamy) ? h('p.warn-text', `⛔ Si la douane trouve la cargaison, l'infamie gagnerait encore ${DARK.caughtInfamy} points et ferait entrer votre compagnie sur la liste noire internationale (à ${BLACKLIST.infamy}).`) : null,
    line ? h('p.small.muted', 'Sur la liste noire, on sort aussi du jeu des rachats : personne ne peut plus vous racheter, et vous ne rachetez plus personne.') : null,
    justWarn(company),
    h('p.hint', 'La laisser ne coûte rien : elle reste au tableau jusqu\'à la suivante.'),
  ])]);
  const v = await dialog({ title: 'Une « vraie » affaire', body, wide: true, dark: true, buttons: [{ label: 'Pas maintenant', value: 'no', kind: 'ghost' }, { label: 'Prendre l\'affaire', value: 'yes', kind: 'danger' }] });
  if (v !== 'yes') return;
  if (!company.crossed && !(await confirmBox('Point de non-retour', 'Votre compagnie n\'aura plus jamais une réputation intacte. Prendre l\'affaire quand même ?', 'Prendre'))) return;
  if (crossesLine(company, K.infamy) && !(await confirmBox('Entrer sur la liste noire ?', 'Votre compagnie sera sur la liste noire internationale, pour toujours. Prendre l\'affaire quand même ?', 'Prendre'))) return;
  const r = app.act(() => acceptDark(state, ctx, ship.id, j), { sound: vip ? null : 'crates' });
  if (!r?.ok) return;
  darkSong(app, company, j.from);
  toast(vip ? `Le passager est à bord. Cap sur ${portName(to)} : personne ne doit savoir.` : q.drop ? `Cargaison embarquée. Cap au large de ${portName(to)} : personne ne doit savoir.` : `Cargaison embarquée. Cap sur ${portName(to)} : personne ne doit savoir.`, { timeout: 6000 });
  app.sailTo(ship, to);
}

// À quai dans un port noir, cales vides, une affaire jamais vue (note 'darkoffer', sim/dark.js) : la scène où le gang vous
// présente l'affaire, AVANT le choix (choix du propriétaire 2026-12-09 : elle montre qu'une affaire noire est possible et
// d'une autre échelle qu'un colis : la voiture noire et le camion 'deal' ou le plan de cale 'dealPlan', nextDeal), puis le tableau du
// gang, toutes ses affaires côte à côte (celles que ce navire ne peut pas prendre, grisées avec leur raison). Pas
// maintenant : elles attendent dans l'onglet Contrats du navire.
export async function darkOfferDialog(app, note) {
  const { state } = app;
  const ship = shipById(state, note.shipId);
  if (!ship || ship.status !== 'port' || ship.port !== note.port || ship.dark || ship.cargo || ship.seized) return;
  const company = state.companies[ship.owner];
  if (scenesOn()) await showScene(app, nextDeal(), { color: company.color, ship: sceneShipOf(state, ship), text: note.text, next: true }); // se ferme seule, le choix suit
  let pick = null;
  const body = (close) => boardCard(app, ship, { onTake: (j) => { pick = j; close('take'); } });
  const v = await dialog({ title: `Le tableau de ${gangName(ship.port)}`, body, wide: true, dark: true, buttons: [{ label: 'Pas maintenant', value: null, kind: 'ghost' }] });
  if (v === 'take' && pick) return takeDialog(app, ship, pick);
  toast('Pas maintenant. Les affaires restent au tableau, dans l\'onglet Contrats du navire.', { timeout: 5000 });
}

const nextLine = (state, company, port, slot) => (slot === 'sanction' ? `Prochaine cargaison sous sanctions le ${date(boardNext(state, company, port, slot), true)}.` : `Prochaine affaire noire le ${date(boardNext(state, company, port, slot), true)}.`);
// Les places vides du tableau et leur prochaine affaire (les mêmes places que la simulation : plus de cargaison sous
// sanctions une fois l'embargo levé ; rien tant que la date n'est pas fixée, le tableau se remplit à la prochaine escale).
const nextLines = (state, company, port, jobs, cls) => slotsAt(port).filter((slot) => !jobs.some((j) => j.slot === slot) && boardNext(state, company, port, slot) > state.t).map((slot) => h(cls, nextLine(state, company, port, slot)));
// Un tableau partagé (choix du propriétaire 2026-12-09) : une autre compagnie a la confiance du gang, qui paie moins.
const rivalLine = (state, company, port) => (gangRivals(state, company, port) ? h('p.small.warn-text', `Une autre compagnie travaille aussi pour ce gang : il vous paie ${pctOf(DARK.rivalry)} de moins, et la première qui prend une affaire l'emporte.`) : null);
// Ce qu'il reste avant la liste noire, en affaires plutôt qu'en points d'infamie.
export const listLine = (company) => {
  const n = jobsToList(company);
  return !n ? 'Sur la liste noire : chaque affaire use le cap moral.' : n > 1 ? `Encore ${n} affaires noires au plus avant la liste noire.` : 'Encore une affaire noire au plus avant la liste noire.';
};
// Le gang, vu de loin (page du port, page de la flotte fantôme) : son étoile et ses avantages, et la rivalité ; jamais les
// affaires ni les missions (choix du propriétaire 2026-12-10 : elles ne se voient qu'à quai, en activant vos contacts).
export function boardLines(state, company, port, { compact = false } = {}) {
  const lv = starAt(company, port);
  return [gangCard(state, company, port, [
    lv >= MAFIA.board && !compact ? h('p.small.mafia-dim', 'Leur tableau ne se lit qu\'à quai : amenez un navire aux cales vides.') : null,
    rivalLine(state, company, port),
    compact ? null : partnerLine(state, company, port), // le partenariat : les ventes vues, ou les cargaisons dues (sim/mafia.js PARTNER)
  ], { compact })];
}

// Le navire qu'il faut pour une cargaison sous sanctions, selon la cale du produit.
const NEEDS = { liquide: 'Pour un pétrolier', gnl: 'Pour un méthanier', gpl: 'Pour un gazier', vrac: 'Pour un vraquier' };
const SANCTION_TIP = 'Payée deux fois le fret qu\'un chargeur ordinaire paierait au navire qui la prend, pour ce voyage.';
// Le prix d'une affaire du tableau sur la carte du navire. Une cargaison sous sanctions se paie selon le navire : son
// prix même quand autre chose le bloque (cales pleines, trop loin), ou le navire qu'il faut s'il n'a pas la cale.
function priceEl(app, ship, company, j, q, route) {
  const { state, ctx } = app;
  if (q.ok) return h('div.price', { title: j.kind === 'sanction' ? SANCTION_TIP : null }, money(q.pay));
  if (j.kind !== 'sanction') return h('div.price', money(boardPay(state, company, j, route.base)));
  if (!eco.holdFor(ship.type, j.good)) return h('div.price.need', { title: SANCTION_TIP }, NEEDS[GOODS[j.good].holds[0]]);
  const pay = sanctionPay(state, ctx, ship, j);
  return h('div.price', { title: SANCTION_TIP }, pay != null ? money(pay) : '—');
}

// Le tableau du gang dans l'onglet Contrats d'un navire à quai dans un port noir : prendre une affaire, ou la laisser.
// onTake : dans la fenêtre de l'arrivée (darkOfferDialog), prendre ferme la fenêtre et passe la main ; le titre est alors
// celui de la fenêtre.
export function boardCard(app, ship, { onTake = null } = {}) {
  const { state, ctx } = app;
  const port = ship.port, company = state.companies[ship.owner];
  if (!port || ship.status !== 'port' || !darkPort(port)) return null;
  const lv = starAt(company, port);
  if (lv < MAFIA.board) return null; // avant ✮3 : la carte des contacts suffit (ui/mafia.js)
  const box = h('div.mafia-board', onTake ? [] : [h('h3.pic-title', [crewPic(SKILLS.contrebande.icon), `Le tableau de ${gangName(port)}`])]);
  const jobs = boardOf(state, company, port).filter((j) => j.until > state.t);
  const r = rivalLine(state, company, port);
  if (r) box.append(r);
  for (const j of jobs) {
    const K = jobKind(j), q = jobFor(state, ctx, ship, j), route = jobRoute(ctx, company, j, ship), to = route.to;
    const p = jobOdds(state, ctx, ship, j);
    box.append(h('div.card', [
      h('div.card-main', [
        h('div.card-title', [starEl(jobLv(j), { size: 24, title: `Affaire de ✮${jobLv(j)}` }), ` ${K.icon} `, h('span', K.name), ' → ', flagEl(PORTS[to].flag), ` ${portName(to)}`, j.mine ? h('span.tag.mafia-tag', { title: 'Trouvée par vos contacts : aucune autre compagnie ne la voit.' }, 'Rien que pour vous') : null]), // nœuds séparés : chacun se traduit
        route.back ? h('div.card-sub', `Porte de derrière : ${portName(j.to)} vous est fermé (liste noire), le gang fait livrer ici.`) : null,
        route.drop ? h('div.card-sub', `Largage au large : le port vous est fermé (liste noire), le navire n'y entre pas et repart seul vers ${portName(route.land)}.`) : null,
        h('div.card-sub', q.ok ? `À livrer avant le ${date(q.deadline, true)}, d'une traite. Au tableau jusqu'au ${date(j.until, true)}.` : q.why),
        h('div.card-sub', [route.drop ? `Garde-côtes au largage pour le ${ship.name} : ` : `Douane à l'arrivée pour le ${ship.name} : `, h('b', { class: levelClass(p) }, riskWords(p, ship.crew || 0)), `. Infamie +${K.infamy}.`]),
        j.kind === 'vip' ? h('div.card-sub.warn-text', { title: vipCaughtText(j.from, boardPay(state, company, j) * VIP.blood) }, 'N\'importe quel navire. Trouvé par la douane : vendetta de la Mafia.') : null,
      ]),
      h('div.card-side', [priceEl(app, ship, company, j, q, route), h('button.btn.small', { disabled: !q.ok, title: q.ok ? null : q.why, onclick: () => (onTake ? onTake(j) : takeDialog(app, ship, j)) }, 'Prendre…')]),
    ]));
  }
  box.append(...nextLines(state, company, port, jobs, 'p.muted'));
  box.append(h('p.small.muted', listLine(company)));
  if (bigReady(state, company)) box.append(h('p.hint', 'La grosse affaire de l\'année est prête : elle vient quand un navire libre et vide arrive ici ou y finit de décharger.'));
  return box;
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
  const v = await dialog({ title: justice ? 'Navire confisqué' : crew ? 'Équipage enlevé' : 'Navire aux mains d\'un gang', body: h('p', text), dark: !justice, buttons: [
    { label: crew ? 'Abandonner l\'équipage' : 'Abandonner le navire', value: 'abandonner', kind: 'ghost' },
    { label: `${justice ? 'Payer la caution' : 'Payer la rançon'} · ${money(s.ransom)}`, value: 'payer', kind: justice ? 'pay' : 'primary' },
  ] });
  if (!v) return;
  if (v === 'abandonner' && !crew && !(await confirmBox('Abandonner le navire ?', `Le ${ship.name} sera perdu pour de bon.`, 'Abandonner'))) return;
  app.act(() => app.withRng((rng) => resolveSeized(state, ctx, rng, shipId, v)), { sound: v === 'payer' ? 'pay' : null });
}

// Vendetta de la Mafia (passager de marque arrêté) : les ports visés, la date, payer le prix du sang ou attendre.
export async function vendettaDialog(app, flag) {
  const { state } = app;
  const company = app.company(), v = company.vendetta?.[flag];
  if (!v || v.until <= state.t) return;
  const ports = Object.keys(PORTS).filter((p) => PORTS[p].flag === flag).map((p) => portName(p)).join(', ');
  const body = h('div', [
    h('p', `À cause de vous, ${gangName(v.from)} a perdu quelqu'un d'important. Jusqu'au ${date(v.until, true)}, le premier de vos navires à quai cales vides dans un port de ${FLAGS[flag].name} explosera ou disparaîtra : perte totale, l'assurance ne couvre pas un sabotage.`),
    h('p', `Ports visés : ${ports}. Chargés, vos navires ne risquent rien ; une fois déchargés là-bas, faites-les repartir ou recharger aussitôt. Les gangs du pays ne vous proposent plus rien.`),
    h('p', ['Le prix du sang arrête la vendetta tout de suite : ', h('b', money(v.price)), '.']),
  ]);
  const ok = await dialog({ title: `Vendetta · ${FLAGS[flag].name}`, body, dark: true, buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }, { label: `Payer le prix du sang · ${money(v.price)}`, value: 'pay', kind: 'primary', attrs: { disabled: company.cash < v.price } }] });
  if (ok === 'pay') app.act(() => payBlood(state, company, flag), { sound: 'pay' });
}
// Avant d'envoyer un navire dans le pays d'une vendetta (règle n° 1) : true pour partir.
export function vendettaAsk(app, ship, to) {
  const company = app.state.companies[ship.owner], v = vendettaOf(app.state, company, to);
  return !v || confirmBox(`Envoyer le ${ship.name} à ${portName(to)} ?`, h('p.warn-text', `🧨 ${vendettaText(app.state, v, to)}`), 'Y aller quand même');
}
