// Notifications des affaires à prendre (table de ui/notes.js) : courtier, appels d'offres, lots, missions, ventes, défilé,
// et les concurrents qui les prennent. Une affaire que vous ne pouvez pas prendre reste dans les nouvelles, sans message.
import { portName, shipById, shipsOf } from '../sim/core.js';
import { graceAid } from '../sim/specialty.js';
import { advisorSay } from './advisors.js';
import { boatShowDialog } from './boatshow.js';
import { h, toast } from './dom.js';
import { firstGame } from './firstgame.js';
import { front, muteBox, onSee, say, sceneOpts, seeKey, textOf } from './notekit.js';
import { breakingNews, jobServable, lotServable, shortOf, tenderServable } from './opps.js';
import { playScene } from './popups.js';
import { brokerScenesOn, setBrokerScenesOn } from './scenes.js';
import { LISTING_COLOR, sceneListing } from './sceneship.js';

// La compagnie à l'écran, si un joueur la tient et si un autre vient d'agir (n.by) ; sinon null.
function watcher(app, n) {
  const c = app.state.companies[app.ui.activeCompany];
  return n.by !== app.ui.activeCompany && c?.human ? c : null;
}
const sawCard = (c, key) => c.seenOpps?.[key] != null; // la carte a été vue dans la colonne des opportunités
// Un appel d'offres que la compagnie vise : un engagement, ou la marchandise déjà à bord d'un de ses navires.
function chasesTender(state, cid, tenderId) {
  const t = (state.tenders || []).find((x) => x.id === tenderId);
  if (!t) return false;
  return t.commits.some((c) => c.company === cid) || shipsOf(state, cid).some((sh) => sh.cargo && !sh.cargo.contractId && sh.cargo.good === t.good);
}
const lotOf = (app, n) => (app.state.lots || []).find((x) => x.id === n.lotId);
// Une carte arrive dans la colonne des opportunités, avec son flash et son message.
function newCard(app, n, key, timeout = 9000) {
  app.audio.play('opportunity');
  if (key) breakingNews(app, n.company, key);
  say(app, n, { timeout });
}
const inReach = (app, n, kind) => !!(kind === 'auction' ? app.state.auction : app.state.yardDeal) && shortOf(app.state, app.state.companies[n.company], kind) <= 0;
// Un concurrent s'engage sur un appel d'offres ou le livre : seulement pour un appel d'offres que vous suivez (carte vue)
// ou visez (engagement, marchandise à bord) : moins de messages.
function tenderNews(app, n) {
  const c = watcher(app, n);
  if (c && (sawCard(c, `tender:${n.tenderId}`) || chasesTender(app.state, c.id, n.tenderId))) toast(n.text, { kind: n.kind === 'tenderCommit' ? 'warn' : 'info', timeout: 8000 });
}
// Un concurrent s'engage sur un lot ou l'achète : seulement pour un lot dont vous avez vu la carte, ou que vous visez.
function lotNews(app, n) {
  const c = watcher(app, n);
  if (c && (sawCard(c, `lot:${n.lotId}`) || lotOf(app, n)?.commits.some((x) => x.company === c.id))) toast(n.text, { kind: n.kind === 'lotCommit' ? 'warn' : 'info', timeout: 8000 });
}
// La suite d'une opportunité (sim/sequels.js) : ce qui est arrivé à un port ; sa page dit comment en sortir.
const sequelNews = (app, n) => { say(app, n, { kind: n.tone === 'bad' ? 'warn' : 'info', timeout: 14000, action: 'Le port', onAction: () => app.open('port', n.port) }); };

export const OFFER_NOTES = {
  // Alerte du courtier : la scène du quai avec le navire de l'annonce (choix du propriétaire : l'avis passait
  // inaperçu) ; « Voir l'annonce » ouvre l'onglet Occasion dessus, le temps reste arrêté. Case « ne plus montrer » :
  // l'alerte revient en notification (une alerte est privée : elle ne va pas dans le journal, public).
  broker(app, n, q) {
    const listing = app.state.used.find((l) => l.id === n.listingId);
    const see = () => { front(app, n.company); app.open('broker', null, 'occasion', { focus: `listing-${n.listingId}` }); };
    if (!(q.scenes && listing && brokerScenesOn())) { toast(`🔔 ${textOf(app, n)}`, { timeout: 15000, action: 'Voir', onAction: see }); return; }
    const mute = muteBox('À réactiver dans le menu ☰ (Alertes du courtier).', setBrokerScenesOn, ' Ne plus montrer ces scènes (juste une notification)');
    playScene(app, 'brokerfound', { content: [h('p', textOf(app, n)), mute], color: LISTING_COLOR, ship: sceneListing(listing), buttons: seeKey('Voir l\'annonce') }, onSee(see));
  },
  sequel: sequelNews, piratePort: sequelNews,
  // Défilé du salon naval annoncé (sim/boatshow.js) : la nouvelle, « Inscrire » ouvre la fenêtre des inscriptions ; la
  // carte reste dans la colonne des opportunités jusqu'au 1er janvier. Le rappel, un mois avant (n.remind) : la carte
  // revient même fermée et arrive avec son flash ; « Voir » si vous avez déjà des inscrits.
  boatshow(app, n) {
    if (n.remind) delete app.state.companies[n.company]?.dismissedOpps?.[`show:${n.year}`];
    if (n.company !== app.ui.activeCompany) return;
    app.audio.play('opportunity');
    if (n.remind) breakingNews(app, n.company, `show:${n.year}`);
    toast(n.text, { kind: 'info', timeout: 15000, action: n.entered ? 'Voir' : 'Inscrire', onAction: () => boatShowDialog(app) });
  },
  // Fin du démarchage : un contrat (ici ou dans un port proche), ou rien. Le navire attend ses ordres.
  prospect(app, n, q) {
    if (n.contractId) { app.audio.play('opportunity'); breakingNews(app, n.company, `lead:${n.contractId}`); }
    say(app, n, { kind: n.contractId ? 'money' : 'info', timeout: 10000, action: 'Voir', onAction: () => {
      front(app, n.company);
      if (n.port && n.port !== shipById(app.state, n.shipId)?.port) app.open('port', n.port); else { app.open('ship', n.shipId, 'contrats'); app.focusShip(n.shipId); }
    } });
    if (app.state.settings.autoPause) q.pauseFor(n.company);
  },
  // Une affaire en or vue sur la fiche d'un navire, puis prise par un concurrent : la concurrence se voit.
  goldenTaken(app, n) {
    const c = watcher(app, n);
    if (c && sawCard(c, `golden:${n.contractId}`)) toast(n.text, { kind: 'warn', timeout: 8000 });
  },
  // Mission spéciale de l'ordre des mers (sim/seajobs.js) : seulement si l'un de vos navires peut la prendre ; puis, si un
  // concurrent la prend après que vous en avez vu la carte.
  seajob(app, n) {
    const c = app.state.contracts.find((x) => x.id === n.contractId);
    if (c && jobServable(app.state, n.company, c)) newCard(app, n, `${c.special.kind}:${c.id}`);
  },
  jobTaken(app, n) {
    const c = watcher(app, n);
    if (c && (sawCard(c, `convoy:${n.contractId}`) || sawCard(c, `state:${n.contractId}`))) toast(n.text, { kind: 'warn', timeout: 8000 });
  },
  // Un appel à l'aide que l'un de vos navires peut servir : Grace l'annonce, quel que soit votre conseiller (sim/specialty.js) ; sinon, et
  // pendant la première partie guidée, le message ordinaire.
  aid(app, n) {
    const call = () => graceAid(app.state, app.state.companies[n.company], n), text = firstGame(app) ? null : call();
    // now : au moment de le dire, le navire et ses jours sont relus ; l'aide partie, elle se tait
    if (text) advisorSay(app, { company: n.company, advisor: 'grace', role: 'Conseil maritime', go: `aid:${n.port}`, text, now: () => { const today = call(); return today && { text: today }; } }); else say(app, n, { timeout: 9000 });
  },
  // Appel d'offres : alerte seulement si l'un de vos navires peut le servir (il reste dans les nouvelles).
  tender(app, n) {
    const t = (app.state.tenders || []).find((x) => x.id === n.tenderId);
    if (t && tenderServable(app.state, n.company, t)) newCard(app, n, `tender:${t.id}`);
  },
  tenderCommit: tenderNews, tenderDelivered: tenderNews,
  // Lots soldés : l'annonce, seulement si l'un de vos navires peut le charger.
  lot(app, n) {
    const l = lotOf(app, n);
    if (l && lotServable(app.state, n.company, l)) newCard(app, n, `lot:${l.id}`);
  },
  lotCommit: lotNews, lotSold: lotNews,
  // Lot louche : seulement si l'un de vos navires peut le charger (rien dans les nouvelles, c'est discret).
  dubious(app, n) {
    const l = (app.state.dubiousLots || []).find((x) => x.id === n.lotId);
    if (l && lotServable(app.state, n.company, l)) say(app, n, { kind: 'warn', timeout: 9000 });
  },
  // Vente aux enchères d'un navire (très rare) : un coup de cloche, la carte attend dans la colonne. Trop chère : la carte seule, sans
  // son, ni flash, ni message (choix du propriétaire, 2026-12-29).
  auction(app, n) { if (inReach(app, n, 'auction')) newCard(app, n, `auction:${app.state.auction.id}`, 10000); },
  // Commande annulée dans un chantier (sim/yarddeal.js) : sa carte seule, sans message ; le son et le flash si vous pouvez la payer.
  yarddeal(app, n) { if (inReach(app, n, 'yarddeal')) { app.audio.play('opportunity'); breakingNews(app, n.company, `yarddeal:${app.state.yardDeal.id}`); } },
  // Une ville vous remercie d'avoir servi son appel d'offres ; si elle était dans le besoin, la scène du quai.
  thanks(app, n, q) {
    if (n.need && q.scenes) playScene(app, 'charity', sceneOpts(app, n, { title: `${portName(n.port)} vous remercie` }));
    else say(app, n, { kind: 'money', timeout: 8000 });
  },
};
