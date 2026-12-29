// La grosse affaire de l'année du chef de l'ombre (sim/bigjob.js) : la proposition (une affaire sur trois), la douane
// qu'un concurrent paie pour guetter, la cargaison qu'on jette, et les lignes des notifications importantes.
// Règle n° 1 : avant de prendre l'affaire, tout est dit (paie, date, événement, rumeur publique, douane qui peut
// guetter et ce qu'elle change, saisie, retard, infamie, ordre des mers) ; la cible d'une grève et chaque concurrent
// lisent la rumeur avec la région et la date, et le transporteur est prévenu dès que la douane guette.
import { portName, shipById, repCap, infamyTotal, companyName } from '../sim/core.js';
import { DARK, darkDetect, lateGrudge, bailOf, darkFine } from '../sim/dark.js';
import { BIG, BIG_KINDS, BIG_IDS, acceptBig, bigJob, bigDetect, watchedOdds, watchPrice, watchBig, dumpBig, rumourText } from '../sim/bigjob.js';
import { cargoSteps, cargoCustomsK } from '../sim/shady.js';
import { gangName } from '../data/sanctions.js';
import { h, money, num, date, dialog, confirmBox, toast, pctOf } from './dom.js';
import { riskWords } from './shady.js';
import { crewHint, justWarn, parcelAboardLine } from './risk.js';
import { crewPic } from './intel.js';
import { showScene, scenesOn, nextDeal } from './scenes.js';
import { sceneShipOf } from './sceneship.js';
import { SKILLS } from '../sim/crew.js';
import { concealEl } from './shiproles.js';
import { darkSong } from './dark.js';
import { coverLine } from './cover.js';
import { restText } from './seaorder.js';


// Ce qui arrive le jour dit, en une phrase entière par affaire (la traduction lit des phrases entières).
function eventText(kind, j) {
  const K = BIG_KINDS[kind];
  if (kind === 'milice') return `Le jour dit, des miliciens armés ferment le canal de Suez pendant ${K.days} jours.`;
  if (kind === 'brut') return `Le jour dit, le brut volé inonde le marché : le fret pétrolier perd ${pctOf(1 - K.k)} pendant ${K.days} jours.`;
  return `Le jour dit, les dockers de ${portName(j.port)} cessent le travail ${K.days} jours : rien ne s'y charge ni ne s'y décharge.`;
}
// Pourquoi une affaire ne va pas à ce navire.
function whyNot(kind, j) {
  if (!j.fits) return BIG_KINDS[kind].tanker ? 'Il faut un pétrolier de brut, sans transpondeur scellé.' : 'Il faut un cargo ou un porte-conteneurs, sans transpondeur scellé.';
  return kind === 'greve' ? 'Aucun port d\'attache concurrent à portée d\'une traite, ni de port voisin ouvert à votre compagnie.' : 'Aucun port de livraison à portée d\'une traite.';
}

// ---------- La proposition ----------
// La scène de la voiture noire, puis les trois affaires côte à côte. Fermer la fenêtre : pas maintenant (rien à
// craindre, elle revient à la prochaine escale dans un port noir).
export async function bigOfferDialog(app, note) {
  const { state } = app;
  const ship = shipById(state, note.shipId), o = note.offer;
  if (!ship || !o || ship.port !== o.from || ship.dark || ship.cargo) return;
  const company = state.companies[ship.owner];
  if (scenesOn()) await showScene(app, nextDeal(), { color: company.color, ship: sceneShipOf(state, ship), text: note.text, next: true });
  const steps = cargoSteps(state, ship), k = cargoCustomsK(state), crew = ship.crew || 0;
  const odds = (to) => darkDetect(ship, to, company, steps, k);
  const cap = repCap({ ...company, infamy: infamyTotal(company) + BIG.infamy });
  const capOut = repCap({ ...company, infamy: infamyTotal(company) + BIG.infamy + DARK.caughtInfamy });
  const risk = lateGrudge(company, o.from);
  const customs = (to) => {
    const p = odds(to);
    return h('div', [`Douane à ${portName(to)} : risque ${riskWords(p, crew)}, guettée ${riskWords(watchedOdds(p), crew)}.`]);
  };
  const card = (kind, close) => {
    const K = BIG_KINDS[kind], j = o.jobs.find((x) => x.kind === kind);
    const ok = kind === 'greve' ? j.targets?.length > 0 : !!j.trip;
    const head = h('b', `${K.icon} ${K.name}`);
    if (!ok) return h('div.big-job.off', [head, h('div.muted', whyNot(kind, j))]);
    if (kind !== 'greve') {
      return h('div.big-job', [head,
        h('div', `Livrer à ${portName(j.trip.to)} (${num(j.trip.nm)} milles) avant le ${date(j.trip.date, true)}.`),
        h('div', eventText(kind, j)),
        customs(j.trip.to),
        h('button.btn.danger', { onclick: () => close({ kind }) }, 'Prendre cette affaire'),
      ]);
    }
    return h('div.big-job', [head,
      h('div', `Une semaine sans chargement ni déchargement dans le port d'attache du concurrent que vous visez, le jour dit (${BIG_KINDS.greve.days} jours).`),
      ...j.targets.map((x) => h('div.big-target', [
        h('div', x.trip.to === x.port
          ? `${companyName(state, x.cid)} · ${portName(x.port)} : argent livré sur place (${num(x.trip.nm)} milles) avant le ${date(x.trip.date, true)}.`
          : `${companyName(state, x.cid)} · ${portName(x.port)} : argent livré à ${portName(x.trip.to)}, le port voisin qui vous reste ouvert (${num(x.trip.nm)} milles), avant le ${date(x.trip.date, true)}.`),
        customs(x.trip.to),
        h('button.btn.small.danger', { onclick: () => close({ kind, target: x.cid }) }, `Viser ${companyName(state, x.cid)}`),
      ])),
    ]);
  };
  const body = (close) => h('div.offer-body', [crewPic(SKILLS.contrebande.icon), h('div', [
    h('p', [`À ${portName(o.from)}, ${gangName(o.from)} vous propose la grosse affaire de l'année, au choix. Payé `, h('b.pos', money(o.pay)), ' en liquide à la livraison ; elle compte comme une affaire noire dans ce pays. La marchandise occupe toute la cale.']),
    h('div.big-jobs', BIG_IDS.map((kind) => card(kind, close))),
    h('p.warn-text', `📣 Tout le monde le saura : dès que vous acceptez, la rumeur dit la région et la date (et le port visé, pour une grève). Chaque concurrent peut payer ${money(watchPrice(o))} la douane de cette région pour guetter : vos risques de fouille y doublent, jamais moins de ${pctOf(BIG.watchMin)}. Vous en seriez prévenu aussitôt, et pourriez jeter la cargaison par-dessus bord.`),
    h('p', [`Si la douane trouve : navire confisqué (caution de ${money(bailOf(state, ship))}), amende de ${money(darkFine(o.pay))}, scandale (infamie +${DARK.caughtInfamy}, vertu −25, confiance et vertu plafonnées à ${capOut}/100), et rien n'arrive.`, crewHint(crew)]),
    coverLine(company, { dark: true }),
    concealEl(ship, steps),
    parcelAboardLine(company, ship, o.from),
    justWarn(company),
    h('p.warn-text', [h('span', `☠ Infamie +${BIG.infamy} : confiance et vertu plafonnées à ${cap}/100. Le jour de l'événement, le cap moral perd ${Math.abs(BIG.order)} points.`), ' ', h('span', restText(state, -1))]),
    !risk ? h('p', 'En retard : plus de paie ni d\'événement, mais chez vous, on passe l\'éponge.') : h('p', `En retard : plus de paie ni d'événement, et ${gangName(o.from)} vous en voudra ${risk.grudgeDays} jours.`),
    h('p.hint', 'Une seule par an : la suivante viendra un an après celle-ci. Pas maintenant : rien à craindre, elle reviendra à votre prochaine escale dans un port noir qui vous fait confiance.'),
  ])]);
  const v = await dialog({ title: 'La grosse affaire de l\'année', body, wide: true, cls: 'big-offer', buttons: [{ label: 'Pas maintenant', value: null, kind: 'ghost' }] });
  if (!v) { toast('Pas maintenant. Ils reviendront vers vous à la prochaine escale.', { timeout: 5000 }); return; }
  const r = app.act(() => acceptBig(state, ship.id, o, v.kind, v.target ?? null), { sound: 'crates' });
  if (r?.ok) {
    darkSong(app, company, o.from);
    toast(`Cargaison embarquée. Cap sur ${portName(r.job.to)} avant le ${date(r.job.date, true)} : la rumeur court déjà.`, { kind: 'warn', timeout: 7000 });
    app.sailTo(ship, r.job.to);
  }
}

// ---------- La douane qui guette (côté concurrent) ----------
export async function watchDialog(app, jobId) {
  const { state } = app;
  const j = bigJob(state, jobId), cid = app.ui.activeCompany;
  if (!j || j.status !== 'open' || j.watch || j.by === cid) return;
  const price = watchPrice(j);
  const v = await dialog({
    title: 'Payer la douane pour guetter ?',
    body: h('div', [
      h('p', rumourText(state, j)),
      h('p', `Pour ${money(price)}, la douane de la région « ${j.region} » guette la cargaison de ${companyName(state, j.by)} : dans chacun de ses ports, les risques de fouille doublent, jamais moins de ${pctOf(BIG.watchMin)}.`),
      h('p', 'Si elle trouve : rien n\'arrive, et vous en serez prévenu. Sinon, l\'argent est perdu. Le transporteur saura que la douane guette (pas qui l\'a payée), et peut jeter sa cargaison.'),
    ]),
    buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }, { label: `Payer la douane · ${money(price)}`, value: 'pay', kind: 'pay', attrs: state.companies[cid].cash < price ? { disabled: true } : {} }],
  });
  if (!v) return;
  const r = app.act(() => watchBig(state, cid, jobId), { sound: 'pay' });
  if (r?.ok) toast(`La douane de la région « ${j.region} » guette. Vous saurez si elle trouve.`, { timeout: 6000 });
}

// ---------- Jeter la cargaison (côté transporteur, quand la douane guette) ----------
export async function dumpDialog(app, shipId) {
  const { state } = app;
  const ship = shipById(state, shipId);
  const j = ship?.dark?.big ? bigJob(state, ship.dark.id) : null;
  if (!j) return;
  const company = state.companies[ship.owner];
  if (await confirmBox(`Jeter la cargaison du ${ship.name} ?`, `Vos contacts ne paieront pas (${money(j.pay)} perdus) et rien n'arrivera le ${date(j.date, true)}. La douane ne trouvera plus rien. L'infamie déjà prise reste, et la prochaine grosse affaire viendra le ${date(company.bigNext, true)}.`, 'Jeter la cargaison', { dark: true })) {
    app.act(() => dumpBig(state, shipId));
  }
}

// ---------- Notifications importantes ----------
// Votre grosse affaire (date, douane, et si elle guette : jeter ?) ; celles des autres (rumeur, cible, guetter ?).
export function bigAlerts(state, cid, add) {
  for (const j of state.bigJobs || []) {
    if (j.status !== 'open' && j.status !== 'delivered') continue;
    const K = BIG_KINDS[j.kind], when = date(j.date, true);
    if (j.by === cid) {
      const ship = shipById(state, j.shipId);
      if (j.status === 'delivered') { add('info', K.icon, deliveredLine(j, when), null, ['Grosse affaire livrée', `événement le ${when}`]); continue; }
      if (!ship?.dark) continue;
      const next = ship.status === 'sea' && ship.voyage ? ship.voyage.to : j.to, p = bigDetect(state, ship, next);
      if (j.watch) add('urgent', '👁', `La douane de la région « ${j.region} » guette la cargaison du ${ship.name} (fouille à ${portName(next)} : ${pctOf(p)}). Continuer, ou jeter la cargaison par-dessus bord (ni paie, ni événement) ?`, { bigDump: ship.id }, [ship.name, `douane qui guette · fouille ${pctOf(p)} à ${portName(next)}`]);
      else add(p >= 0.2 ? 'urgent' : 'watch', K.icon, `Grosse affaire à bord du ${ship.name}, à livrer à ${portName(j.to)} avant le ${when} (fouille à ${portName(next)} : ${pctOf(p)}). La rumeur court : un concurrent peut payer la douane de la région pour guetter.`, { ship: ship.id }, [ship.name, `grosse affaire · ${portName(j.to)} avant le ${when}`]);
      continue;
    }
    const target = j.target === cid, paid = j.watch?.by === cid, watch = j.status === 'open' && !j.watch;
    if (paid && !target) { add('info', '👁', `Vous avez payé la douane de la région « ${j.region} » pour guetter la cargaison de ${companyName(state, j.by)}. Vous saurez si elle trouve.`, null, ['Douane payée', `région « ${j.region} » · le ${when}`]); continue; }
    const text = watch ? `${rumourText(state, j)} ${watchPriceLine(j)}` : paid ? `${rumourText(state, j)} Vous avez payé la douane de la région pour guetter : vous saurez si elle trouve.` : rumourText(state, j);
    add(target ? 'urgent' : 'watch', K.icon, text, watch ? { bigWatch: j.id } : null,
      [target ? 'Grève contre vous' : 'Rumeur', target ? `grève à ${portName(j.port)} le ${when}` : `${companyName(state, j.by)} · région « ${j.region} » · le ${when}`]);
  }
}
function deliveredLine(j, when) {
  const K = BIG_KINDS[j.kind];
  if (j.kind === 'milice') return `Votre grosse affaire est livrée : le canal de Suez fermera le ${when}, pour ${K.days} jours.`;
  if (j.kind === 'brut') return `Votre grosse affaire est livrée : le fret pétrolier perdra ${pctOf(1 - K.k)} le ${when}, pour ${K.days} jours.`;
  return `Votre grosse affaire est livrée : les dockers de ${portName(j.port)} cesseront le travail le ${when}, pour ${K.days} jours.`;
}
const watchPriceLine = (j) => `Payer la douane pour guetter : ${money(watchPrice(j))}.`;
