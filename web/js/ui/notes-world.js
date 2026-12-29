// Notifications du monde, les mêmes pour tous (table de ui/notes.js) : événements, grands travaux, salons, nouveautés,
// Trident des Sept Mers, glaces, ordre des mers, marine.
import { shipsOf } from '../sim/core.js';
import { PORTS } from '../data/ports.js';
import { challengeDialog, crateDialog, juneShow, tridentEvening } from './challenge.js';
import { h, toast } from './dom.js';
import { companyColor, front, onSee, say, seeKey, textOf } from './notekit.js';
import { openTool } from './owntools.js';
import { playScene, popup } from './popups.js';
import { openReef } from './reefs.js';
import { salonCeremony } from './salon.js';
import { SCENES, worldScenesOn } from './scenes.js';
import { BIG_EVENTS, EVENT_SCENES } from './scenes-world.js';
import { specialEdition } from './specialedition.js';
import { rescueDialog } from './summersea.js';
import { techShowDialog } from './tech.js';

// Une nouveauté du monde : son film, avec un bouton qui montre la chose. Sans les scènes, ou les événements du monde en
// « nouvelle » (menu ☰ → Scènes), le message sans pause.
function worldNews(app, n, q, scene, variant, label, see) {
  if (q.scenes && worldScenesOn() && SCENES[scene]) playScene(app, scene, { variant, text: n.text, buttons: seeKey(label) }, onSee(see));
  else toast(n.text, { kind: 'info', timeout: 12000, action: label, onAction: see });
}
// À plusieurs joueurs, une note par compagnie pour la même nouveauté : seule la première joue.
const firstOf = (q, n, key) => q.notes.find((m) => m.kind === n.kind && m[key] === n[key]) === n;

// Le Trident : ce qui réjouit (en vert), ce qui inquiète (en orange), ce qui sonne la cloche et reste plus longtemps.
const TRIDENT = {
  good: new Set(['country', 'flag', 'grain', 'granaryFull', 'favour']),
  warn: new Set(['flagLost', 'flagLight']),
  loud: new Set(['clue', 'raceAsk', 'call']),
};

export const WORLD_NOTES = {
  // Pas de bulle : la plaque « En ce moment » paraît dans la barre du haut (ui/worldnow.js), la nouvelle fait la une du journal.
  // Sous l'image : l'événement, puis ce qu'il change pour vous (« Pour vous : … »).
  event(app, n, q) {
    if (!worldScenesOn()) return; // « nouvelle » (menu ☰ → Scènes) : la plaque et le journal suffisent, pas de pause
    const film = EVENT_SCENES[n.reef ? `${n.id}_${n.variant}` : n.id];
    if (q.scenes && film) {
      const content = n.you ? [h('p', n.body), h('p.scene-you', `Pour vous : ${n.you}`)] : null;
      playScene(app, film, { big: BIG_EVENTS.has(n.id), title: n.title, text: n.body, content, variant: n.variant, color: companyColor(app) });
      return;
    }
    if (n.reef) toast(`${n.title}. ${n.body}`, { timeout: 12000, action: 'Voir', onAction: () => openReef(app, n.reef) });
    q.autoPause();
  },
  // Grands travaux (sim/works.js) : un port s'agrandit pour tout le monde. Le film de l'ouverture (ui/bigworks.js, selon
  // n.works : le projet, son port, sa sorte, la marchandise ou la cale qu'il ouvre), « Le port » à portée de main.
  works(app, n, q) { worldNews(app, n, q, 'portWorks', n.works, 'Le port', () => app.open('port', n.port)); },
  // Un équipement d'avenir arrive (sim/game.js gearArrives) : « Chantier » ouvre l'onglet Chantier d'un de vos navires à quai
  // (dans un port à chantier s'il y en a un).
  newgear(app, n, q) {
    if (!firstOf(q, n, 'gear')) return;
    worldNews(app, n, q, 'newGear', n.gear, 'Chantier', () => {
      const mine = shipsOf(app.state, app.ui.activeCompany), docked = mine.filter((s) => s.status === 'port');
      const ship = docked.find((s) => PORTS[s.port]?.repair) || docked[0] || mine[0];
      if (ship) app.open('ship', ship.id, 'chantier');
    });
  },
  // Une marchandise d'avenir arrive (sim/game.js goodsArrive) : son film (ui/bigwares.js) ; « Marchés » ouvre la marchandise.
  newgood(app, n, q) {
    if (!firstOf(q, n, 'good')) return;
    worldNews(app, n, q, 'newGood', n.good, 'Marchés', () => { app.form.good = n.good; app.open('markets', null, 'produits'); });
  },
  // Salon naval de janvier (course technologique) : la fenêtre de l'année, « Voir » ouvre l'onglet Neuf. L'année d'un
  // défilé (sim/boatshow.js, jugé le même jour), la cérémonie à la place : les progrès, puis les notes et la parade,
  // sans détour vers l'onglet Neuf (ui/salon.js).
  techshow(app, n) {
    const L = app.state.boatShowLast, parade = L?.year === n.year && (Object.keys(L.results).length > 0 || !!L.fireship); // un brûlot : la cérémonie le montre
    popup(app, async () => { if (parade) await salonCeremony(app, n.year); else if (await techShowDialog(app, n.year)) app.open('broker', null, 'neuf'); });
  },
  // Le Trident des Sept Mers (sim/trident.js) : l'annonce du 1er juin et la nuit du 15 septembre, plein écran, une fois pour tous
  // les joueurs (le vainqueur aux commandes, s'il doit choisir son prix) ; la caisse trouvée ; le reste, un mot.
  trident(app, n, q) {
    const here = () => front(app, n.company), { step } = n;
    if (step === 'open' || step === 'gala' || step === 'closed') {
      const all = q.notes.filter((m) => m.kind === 'trident' && m.step === step);
      if (n !== (all.find((m) => m.company === n.winner) || all.find((m) => m.company === app.ui.activeCompany) || all[0])) return;
      popup(app, async () => {
        if (n.company === n.winner) here();
        if (step === 'open') await juneShow(app, n);
        else if (step === 'gala') await tridentEvening(app);
        else { await specialEdition(app); await crateDialog(app); }
      });
      return;
    }
    if (n.quiet) return; // la carte et la fenêtre du défi suffisent
    if (step === 'rescue') { popup(app, async () => { here(); await rescueDialog(app); }); return; } // premier à un appel : l'équipage ou la cargaison
    const loud = TRIDENT.loud.has(step), kind = n.good || TRIDENT.good.has(step) ? 'money' : n.warn || TRIDENT.warn.has(step) ? 'warn' : 'info';
    if (loud) app.audio.play('bell');
    say(app, n, { kind, timeout: loud ? 15000 : 9000, action: step === 'favour' ? null : 'Voir', onAction: () => { here(); if (!challengeDialog(app)) app.open('news'); } });
  },
  // La marine demande de l'aide (sim/navy.js) : la feuille d'ordre du QG stratégique répond. Grace le dit le jour même sur sa carte : avec
  // elle pour conseillère, pas de message en plus (choix du propriétaire, 2026-12-29) ; sinon, le message est seul à prévenir.
  navy(app, n, q) {
    if (app.state.companies[n.company]?.advisor?.id !== 'grace') {
      app.audio.play('opportunity');
      say(app, n, { timeout: 15000, action: 'Répondre', onAction: () => { front(app, n.company); openTool(app, 'libere'); } });
    }
    q.autoPause();
  },
  order(app, n) { say(app, n, { kind: n.up ? 'info' : 'warn', timeout: 12000 }); }, // ordre des mers : palier franchi (sim/order.js)
  // Gel et dégel du jour : une scène par sorte, à la fin (iceScenes).
  ice(app, n, q) { if (q.scenes && worldScenesOn()) q.iceChanges.push(n); else toast(`❄ ${n.text}`, { timeout: 9000 }); },
  iceSoon(app, n) { toast(`❄ ${textOf(app, n)}`, { kind: 'warn', timeout: 10000 }); },
};

// Le grand gel ou le grand dégel (une annonce générale, plus une par port).
export function iceScenes(app, iceChanges) {
  for (const change of ['freeze', 'thaw']) {
    const n = iceChanges.find((x) => x.change === change);
    if (n) playScene(app, change, { title: change === 'freeze' ? 'Les glaces reviennent' : 'Le dégel', text: n.text, color: companyColor(app) });
  }
}
