// Notifications des affaires noires (table de ui/notes.js) : gangs, services, saisies, liste noire, colis payés.
import { bigJob, watchPrice, watchPrice as supplyWatchPrice } from '../sim/bigjob.js';
import { shipById } from '../sim/core.js';
import { supplyJob } from '../sim/supplies.js';
import { PORTS } from '../data/ports.js';
import { bigOfferDialog, dumpDialog, watchDialog } from './bigjob.js';
import { darkOfferDialog, seizedDialog, takeDialog, vendettaDialog } from './dark.js';
import { dialog, h, money, toast } from './dom.js';
import { graceLetter } from './elsewhere.js';
import { favourDialog, partnerDialog } from './mafia.js';
import { OK, front, goPort, goShip, officeOf, parcelOf, say, sceneOpts, textOf, tierOf } from './notekit.js';
import { parcelLook } from './parcelart.js';
import { parcelPay, parcelPayOn } from './parcelpay.js';
import { playScene, popup } from './popups.js';
import { SCENES, darkNewsOn, nextPaid, playsSmall, showScene } from './scenes.js';
import { dumpSupplyDialog, watchSupplyDialog } from './supplies.js';

// Cargaison noire livrée : le film de ce qui a vraiment été livré (choix du propriétaire : « ce n'est pas qu'un colis »).
const DARK_TITLES = { armes: 'Armes livrées', drogue: 'Drogue livrée', migrants: 'Passagers débarqués', contrefacons: 'Contrefaçons livrées', cigarettes: 'Cigarettes livrées', dechets: 'Déchets déversés' };
// Le film d'une livraison payée, et ses options : playScene(app, ...paidScene(app, n)).
const paidScene = (app, n, extra = {}) => (n.darkKind
  ? ['darkpaid', sceneOpts(app, n, { variant: n.darkKind, title: DARK_TITLES[n.darkKind], ...extra })]
  : ['paid', sceneOpts(app, n, { variant: nextPaid(), parcel: parcelOf(n), ...extra })]);

export const SHADOW_NOTES = {
  // Le tableau d'un gang, à quai, cales vides (sim/dark.js) : la scène du marché, puis les affaires au choix.
  darkoffer(app, n) {
    const busy = () => { const s = shipById(app.state, n.shipId); return !s || s.status !== 'port' || s.port !== n.port || !!s.dark || !!s.cargo || !!s.seized; };
    popup(app, async () => { front(app, n.company); await darkOfferDialog(app, n); }, busy);
  },
  // Vos contacts reviennent (sim/mafia.js) : la scène du gang qui a trouvé (SCENES.contacts, du fil des scènes ; sinon un
  // mot), puis l'affaire ou le service ; bredouilles, un mot. Le navire attend ensuite vos ordres, comme après un démarchage.
  contacts(app, n, q) {
    const cid = n.company, wait = app.state.settings.autoPause, go = goShip(app, n, 'contrats');
    if (wait) q.pauseFor(cid);
    if (!n.found) { say(app, n, { timeout: 10000, action: 'Voir', onAction: go }); return; }
    app.audio.play('opportunity');
    const open = async () => {
      front(app, cid);
      const ship = shipById(app.state, n.shipId), j = app.state.companies[cid]?.darkBoard?.[n.port]?.find((x) => x.id === n.jobId);
      if (n.what === 'job' && ship && j) await takeDialog(app, ship, j);
      else if (n.favourId != null) await favourDialog(app, n.favourId);
      return wait;
    };
    if (q.scenes && SCENES.contacts) playScene(app, 'contacts', sceneOpts(app, n, { variant: { flag: PORTS[n.port]?.flag }, next: true }), open);
    else { say(app, n, { kind: 'money', timeout: 10000, action: 'Voir', onAction: go }); popup(app, open, () => wait); }
  },
  // Une étoile gagnée ou perdue auprès d'un gang (sim/mafia.js) : la scène du pays (SCENES.gangLevel), sinon un mot.
  gangLevel(app, n, q) {
    const up = n.to > n.from, variant = `${n.flag}-${up ? n.to : `down-${n.from}`}`;
    if (!(q.scenes && app.audio.sceneSong('gangLevel', variant))) app.audio.play(up ? 'cash' : 'bell'); // la quatrième étoile a sa chanson : pas de caisse par-dessus
    if (q.scenes && SCENES.gangLevel) playScene(app, 'gangLevel', sceneOpts(app, n, { variant }));
    else say(app, n, { kind: up ? 'money' : 'warn', timeout: 12000, action: 'Voir', onAction: goPort(app, n) });
  },
  // Le partenariat d'un gang (sim/mafia.js PARTNER) : la fenêtre des trois sorties quand il commence, un mot sinon
  // (l'avertissement à la deuxième vente, une cargaison livrée, la fin, le retard).
  partner(app, n, q) {
    if (n.step !== 'start') {
      say(app, n, { kind: n.step === 'done' ? 'money' : 'warn', timeout: n.step === 'warn' ? 15000 : 10000, action: 'Voir', onAction: goPort(app, n) });
      return;
    }
    const decide = async () => { front(app, n.company); await partnerDialog(app, n.port); return true; };
    app.audio.play('bell');
    say(app, n, { kind: 'bad', timeout: 15000, action: 'Décider', onAction: decide });
    // le film d'abord (le bar du quai, un billet rendu, le sourire), la fenêtre des trois sorties ensuite
    if (q.scenes && SCENES.partner) playScene(app, 'partner', sceneOpts(app, n, { variant: PORTS[n.port]?.flag, title: 'Le partenariat', next: true }), decide);
    else popup(app, decide);
  },
  // La première prise étouffée par la Mafia (sim/cover.js) : le film (SCENES.hushed) quand elle étouffe l'affaire, sinon un mot ;
  // un mot aussi quand la compagnie devient couverte, quand la mission due est faite, ou quand l'addition arrive.
  hushed(app, n, q) {
    const found = n.step === 'found', late = n.step === 'late';
    if (late) { app.speed = 0; app.audio.play('sunk'); } else app.audio.play('bell');
    if (found && q.scenes && SCENES.hushed) { playScene(app, 'hushed', sceneOpts(app, n, { variant: n.flag, parcel: n.offer && parcelLook(n.offer), cargo: n.darkKind })); return; }
    const see = () => { front(app, n.company); app.open('alerts'); };
    say(app, n, { kind: late ? 'bad' : found ? 'warn' : 'info', timeout: found ? 20000 : 14000, action: found ? 'Voir' : null, onAction: see });
  },
  // Un service rendu, payé, en retard, ou la police à la planque (sim/mafia.js) : un mot.
  favour(app, n) {
    if (n.amount) app.audio.play('cash');
    const seen = n.shipId != null && shipById(app.state, n.shipId);
    say(app, n, { kind: n.raid || n.warn ? 'warn' : n.amount ? 'money' : 'info', timeout: 10000, action: seen ? 'Voir' : null, onAction: goShip(app, n) });
  },
  // La grosse affaire de l'année (sim/bigjob.js) : même voiture noire, trois affaires au choix.
  bigoffer(app, n) {
    const taken = () => { const s = shipById(app.state, n.shipId); return !!s?.dark || !!s?.seized; };
    popup(app, async () => { front(app, n.company); await bigOfferDialog(app, n); }, taken);
  },
  // Passager de marque arrêté (la vendetta commence : la fenêtre du prix du sang suit) ou la Mafia qui frappe (sim/dark.js).
  vendetta(app, n) {
    app.speed = 0;
    app.audio.play('sunk');
    say(app, n, { kind: 'bad', timeout: 20000 });
    popup(app, async () => {
      front(app, n.company);
      if (n.caught) await vendettaDialog(app, n.flag);
      else await dialog({ title: n.struck === 'blast' ? 'Explosion à quai' : 'Navire disparu', body: h('p', n.text), buttons: OK });
    }, () => true); // une perte : le jeu reste en pause
  },
  // Un navire saisi, par la justice ou par un gang (sim/dark.js) : le film, puis les sorties possibles.
  seized(app, n, q) {
    const justice = n.seized?.by === 'justice';
    app.speed = 0;
    app.audio.play('sunk');
    const decide = async () => { front(app, n.company); await seizedDialog(app, n.shipId); return true; };
    say(app, n, { kind: 'bad', timeout: 20000, action: 'Décider', onAction: decide });
    const title = justice ? 'Navire confisqué' : n.seized?.kind === 'crew' ? 'Équipage enlevé' : 'Navire aux mains d\'un gang';
    if (q.scenes) playScene(app, justice ? 'customs' : 'gang', sceneOpts(app, n, { title, next: true }), decide);
    else popup(app, decide);
  },
  // Les suites d'une affaire, lues dans les nouvelles : le journal du soir, dans votre bureau, pour une affaire noire.
  aftermath(app, n, q) {
    toast(`📰 ${textOf(app, n)}`, { kind: n.calm ? 'info' : 'bad', timeout: 16000 });
    const co = app.state.companies[n.company];
    if (q.scenes && n.dark && n.key !== 'vip' && darkNewsOn() && co) playScene(app, 'darknews', { variant: { key: n.key, office: officeOf(app, co, tierOf(app, co)) }, text: n.text, color: co.color });
  },
  // La lettre de Grace, quelques jours après la cargaison du Conseil portée ailleurs (sim/trident/elsewhere.js).
  graceLetter(app, n) { popup(app, () => { front(app, n.company); app.audio.play('bell'); return graceLetter(n); }); },
  // Colis caché ou cargaison noire livrés : la scène, puis le papier sans reçu ou l'enveloppe (ui/parcelpay.js),
  // dont le bouton joue la caisse ; ☰ → Scènes « Paie discrète : message » garde le message d'avant.
  paid(app, n, q) {
    if (n.parcel && parcelPayOn()) {
      const film = q.scenes && !n.noFilm, small = film && !n.darkKind && playsSmall('paid'); // pas de film pour le brut volé ni la grève (sim/bigjob.js)
      popup(app, async () => {
        front(app, n.company);
        if (film && !small) await showScene(app, ...paidScene(app, n, { next: true })); // la scène se ferme seule, la paie suit
        await parcelPay(app, n);
      });
      if (small) playScene(app, ...paidScene(app, n)); // un simple colis : la paie tout de suite, le petit film ensuite
      return;
    }
    app.audio.play('cash');
    const small = q.scenes && n.parcel && !n.noFilm && playScene(app, ...paidScene(app, n, n.gang ? { content: [h('p', textOf(app, n)), h('p.scene-you', n.gang)] } : {}));
    if (!small) toast(n.gang ? h('span', [h('span', n.text), ' ', h('span', n.gang)]) : n.text, { kind: 'money', timeout: n.gang ? 12000 : 7000 });
  },
  // Liste noire : l'avertissement à 60 d'infamie, puis l'entrée sur la liste (pour toujours).
  blacklistWarn(app, n, q) {
    app.audio.play('bell');
    say(app, n, { kind: 'warn', timeout: 16000 });
    q.autoPause();
  },
  // La scène du tableau des départs : le bureau se retourne vers sa version de la liste noire (choix du
  // propriétaire, 2026-11-30). Son fourni (sons/scene-blacklist.mp3) : il remplace le coup sourd.
  blacklisted(app, n, q) {
    const co = app.state.companies[n.company], body = () => h('p', textOf(app, n));
    app.speed = 0;
    if (!q.scenes || !co || !app.audio.hasSceneSound('blacklist')) app.audio.play('sunk');
    if (!q.scenes || !co) { popup(app, () => dialog({ title: '⛔ Liste noire internationale', body: body(), buttons: OK })); return; }
    const tier = tierOf(app, co);
    playScene(app, 'blacklist', { content: [body()], color: co.color, variant: { from: officeOf(app, co, tier, false), to: officeOf(app, co, tier, true) }, buttons: OK });
  },
};

// Grosse affaire : la rumeur (payer la douane pour guetter) ou, pour le transporteur, la douane qui guette (jeter ?).
export function bigJobThreat(app, n, q) {
  const j = bigJob(app.state, n.bigJob), mine = j?.by === n.company;
  const action = !j || j.status !== 'open' ? null : mine ? (n.shipId != null ? 'Jeter la cargaison' : null) : !j.watch ? `Guetter · ${money(watchPrice(j))}` : null;
  say(app, n, { kind: 'warn', timeout: 15000, action, onAction: () => { front(app, n.company); if (mine) dumpDialog(app, n.shipId); else watchDialog(app, n.bigJob); } });
  q.autoPause();
}
// Pirates ravitaillés (sim/supplies.js) : la rumeur (payer la marine ?) ou, pour le transporteur, la marine payée (jeter ?).
export function supplyThreat(app, n, q) {
  const j = supplyJob(app.state, n.supply), mine = j?.by === n.company;
  const action = j?.status !== 'open' ? null : mine ? 'Jeter la cargaison' : !j.watch ? `Payer la marine · ${money(supplyWatchPrice(j))}` : null;
  say(app, n, { kind: 'warn', timeout: 15000, action, onAction: () => { front(app, n.company); if (mine) dumpSupplyDialog(app, n.shipId); else watchSupplyDialog(app, n.supply); } });
  q.autoPause();
}
