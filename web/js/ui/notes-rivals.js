// Notifications des concurrents (table de ui/notes.js) : leurs navires, les rachats et leurs votes, les ventes forcées, les
// coups du QG stratégique, une compagnie à vendre.
import { shipsOf } from '../sim/core.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { nextVoteStyle, voteBallots } from './bigboard.js';
import { dialog, h } from './dom.js';
import { saleDialog } from './forcedsale.js';
import { leaderPortrait } from './leaders.js';
import { shareCertificate } from './logos.js';
import { OK, PLAIN, front, goOffice, goVictory, muteBox, noteShip, officeOf, ownOf, say, svgImage, textOf, tierOf } from './notekit.js';
import { playScene, popup } from './popups.js';
import { bidDialog, distressDialog } from './rivals.js';
import { hostileScenesOn, rivalScenesOn, setRivalScenesOn, shipKind, voteScenesOn } from './scenes.js';

// Le vote des actionnaires sur une offre de rachat (sim/takeover.js, note.vote) : un film puis l'autre (ui/bigboard.js),
// aux couleurs et emblèmes des deux compagnies ; les bulletins suivent la chance annoncée, la majorité le verdict.
function voteSceneOpts(app, n, text) {
  const v = n.vote, b = app.state.companies[v.by], t = app.state.companies[v.target], style = nextVoteStyle();
  const title = n.company === v.target ? (v.yes ? 'Vos actionnaires vendent' : 'Vos actionnaires refusent')
    : v.yes ? `Les actionnaires de ${t.name} acceptent` : `Les actionnaires de ${t.name} refusent`;
  const votes = voteBallots(style === 'balls' ? 7 : 6, v.odds ?? 0.5, v.yes, v.id ?? 0);
  return { title, text, color: b.color, variant: { style, yes: v.yes, votes, buyer: { color: b.color, logo: b.logo }, target: { color: t.color, logo: t.logo } } };
}
// Le verdict des actionnaires : le film (☰ → Scènes « Vote des actionnaires »). Rend false s'il ne joue pas : la notification alors.
function voteFilm(app, n, q) {
  if (!n.vote || !q.scenes || !voteScenesOn() || !app.state.companies[n.vote.by] || !app.state.companies[n.vote.target]) return false;
  playScene(app, 'vote', voteSceneOpts(app, n, textOf(app, n)));
  return true;
}
// Un danger pour votre compagnie dans la course aux rachats : le classement à portée de main, le temps s'arrête (pause auto).
const rankingAlert = (timeout, bell = true) => (app, n, q) => {
  if (bell) app.audio.play('bell');
  say(app, n, { kind: 'warn', timeout, action: 'Classement', onAction: goVictory(app, n, 'domination', 'classement') });
  q.autoPause();
};

export const RIVAL_NOTES = {
  // Un concurrent agrandit ou renouvelle sa flotte (navire neuf, ou occasion au plus une fois par mois). La scène a une
  // case « ne plus montrer » (choix du propriétaire) : cochée, ces annonces deviennent une ligne de nouvelles.
  // Sans la scène : rien de plus, la nouvelle va dans le journal (ui/newspaper.js, losange sur son bouton).
  rivalship(app, n, q) {
    const rival = app.state.companies[n.rival];
    if (!q.scenes || !rival || !rivalScenesOn()) return;
    const mute = muteBox('À réactiver dans le menu ☰ (Navires des concurrents).', setRivalScenesOn, ' Ne plus montrer ces scènes (juste une ligne de nouvelles)');
    // Son dirigeant (sim/leaders.js) : sa photo épinglée sur le film, comme dans un dossier (choix du propriétaire, 2026-12-21).
    const id = rival.ai?.leader?.id, L = rival.ai?.leader ? LEADER_ROSTER[id] : null;
    const pin = L ? h('div.scene-pin', { 'aria-hidden': 'true' }, [h('span.scene-clip'), leaderPortrait(id, 132), h('b', L.name), h('small', `« ${L.nick} »`)]) : null;
    const line = L && n.say ? h('p.scene-say', { style: { borderColor: rival.color } }, n.say) : null; // sa phrase, dans le film même (choix du propriétaire, 2026-12-29)
    // Combien de navires il a maintenant, compté à l'écran (demande du propriétaire, 2026-12-21).
    const fleet = shipsOf(app.state, rival.id).length;
    const count = fleet ? h('p.scene-fleet', `🚢 Sa flotte compte maintenant ${fleet} navire${fleet > 1 ? 's' : ''}.`) : null;
    playScene(app, 'rivalship', {
      title: n.newbuild ? 'Un concurrent lance un navire neuf' : 'Un concurrent agrandit sa flotte', content: [pin, h('p', n.text), line, count, mute],
      color: rival.color || n.color, ship: noteShip(app, { ...n, company: n.rival }) || { type: n.shipType, logo: rival.logo }, logo: rival.logo, own: ownOf(app),
      variant: shipKind(n.shipType) + (n.newbuild ? '/new' : ''),
    });
  },
  // Rachats : une offre sur votre compagnie (réagir ; la première de la partie, la scène du bureau : le certificat aux
  // armes de la rivale s'abat sur le bureau, choix du propriétaire, 2026-12-01), un rachat conclu, votre compagnie rachetée.
  bid(app, n, q) {
    const co = app.state.companies[n.company], rival = app.state.companies[n.by];
    const react = async () => { front(app, n.company); await bidDialog(app, n.bidId); };
    app.speed = 0;
    say(app, n, { kind: 'bad', timeout: 20000, action: 'Réagir', onAction: react });
    if (!(n.first && q.scenes && hostileScenesOn() && co && rival)) { app.audio.play('pause'); popup(app, react); return; }
    const cert = svgImage(shareCertificate(rival.logo, rival.color));
    playScene(app, 'hostile', {
      title: `${rival.name} veut racheter ${co.name}`, text: textOf(app, n), color: co.color,
      variant: { office: officeOf(app, co, tierOf(app, co)), cert, rival: rival.color }, buttons: [{ label: 'Réagir', value: 'go', kind: 'primary' }],
    }, async (v) => { if (v === 'go') await react(); return true; });
  },
  takeover(app, n, q) {
    if (voteFilm(app, n, q)) return;
    app.audio.play('cash');
    say(app, n, { kind: 'money', timeout: 10000 });
  },
  info: (app, n, q) => (voteFilm(app, n, q) ? null : PLAIN), // un refus
  absorbed(app, n, q) {
    voteFilm(app, n, q);
    app.speed = 0;
    app.audio.play('sunk');
    const title = n.broken ? 'Vos créanciers vous ont cédé' : n.dismantled ? 'Votre compagnie est démantelée' : 'Votre compagnie est rachetée';
    popup(app, () => dialog({ title, body: h('p', n.text), buttons: OK }));
  },
  bidRisk: rankingAlert(15000), // votre offre ne tient plus d'ici le vote (sim/takeover.js)
  breakClaim: rankingAlert(20000), // une créance déposée sur votre compagnie : 30 jours pour repasser sous votre limite (sim/takeover.js)
  takeoverRisk: rankingAlert(15000, false),
  // Une compagnie en difficulté à vendre (sim/chest.js), pour qui a une tentative de rachat.
  distress(app, n, q) {
    app.audio.play('opportunity');
    say(app, n, { timeout: 15000, action: 'Voir', onAction: () => { front(app, n.company); distressDialog(app); } });
    q.autoPause();
  },
};

// Un concurrent force la vente d'un de vos navires (sim/forcedsale.js) : une semaine pour le garder ou le laisser partir.
// Le temps s'arrête, comme pour une offre de rachat : un navire est en jeu (règle n° 1).
export function saleThreat(app, n) {
  const react = async () => { front(app, n.company); await saleDialog(app, n.saleId); };
  app.speed = 0;
  say(app, n, { kind: 'bad', timeout: 20000, action: 'Répondre', onAction: react });
  app.audio.play('pause');
  popup(app, react);
}
// QG stratégique : un coup contre vous (sim/warroom.js) : ce qui frappe, et ce qu'il faut faire (le temps s'arrête).
export function warThreat(app, n, q) {
  say(app, n, { kind: 'warn', timeout: 15000, action: 'QG stratégique', onAction: goOffice(app, n, 'concurrents') });
  q.autoPause();
}
