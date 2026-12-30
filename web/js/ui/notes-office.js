// Notifications de votre compagnie (table de ui/notes.js) : niveau, hauts faits, records et méfaits, course aux victoires,
// argent, actionnaires, conseil maritime, conseiller et lettre du mois.
import { EVIL, RECORDS } from '../sim/honours.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { advisorSay } from './advisors.js';
import { councilDialog } from './council.js';
import { toast } from './dom.js';
import { monthNote } from './letter.js';
import { logoBadge } from './logos.js';
import { companyColor, front, goOffice, goVictory, heldBy, officeOf, onSee, say, seeKey, several, svgImage, textOf, tierOf } from './notekit.js';
import { honourSpot } from './officescene.js';
import { pactFilm, pactIntroText, pactMeeting, pickFilms, verdictFilm } from './pact.js';
import { playScene, popup } from './popups.js';
import { councilScenesOn, scenesOn } from './scenes.js';
import { honourSVG } from './trophyart.js';

// Nouveau niveau : la scène de l'ascenseur (scenes-office.js), qui passe par les pièces des niveaux franchis. Le son
// de la scène, s'il est fourni (sons/scene-office.mp3), remplace la caisse.
export function levelUp(app, co, from, to) {
  const T = OFFICE_TIERS[to], n = OFFICE_TIERS.length;
  const many = several(app); // partie à plusieurs : à qui est le bureau
  if (!scenesOn()) { app.audio.play('cash'); toast(many ? `🏢 ${co.name} atteint le niveau ${to + 1}/${n} : ${T.name}.` : `🏢 Niveau ${to + 1}/${n} atteint : ${T.name}.`, { kind: 'money', timeout: 9000 }); return; }
  if (!app.audio.hasSceneSound('office')) app.audio.play('cash');
  const rooms = [];
  for (let t = from; t <= to; t++) rooms.push(officeOf(app, co, t));
  playScene(app, 'office', { title: many ? `Un nouveau bureau pour ${co.name} !` : 'Un nouveau bureau !', text: `Niveau ${to + 1}/${n} atteint : ${T.name}. ${T.text}`, color: co.color, variant: { rooms, from, to, levels: n } });
}
// Haut fait, record ou méfait : un mot, et (records, méfaits) la scène de la remise puis l'étagère.
// Haut fait → « La plus respectée », record → « Compagnie légendaire », méfait → « La flotte fantôme ».
function honourNote(app, n, q) {
  const [vk, vt, label] = n.kind === 'deed' ? ['reputation', 'hauts-faits', 'Hauts faits'] : n.kind === 'evil' ? ['shadow', 'mefaits', 'Méfaits'] : ['legend', 'records', 'Records'];
  const evil = n.kind === 'evil', open = goVictory(app, n, vk, vt), co = app.state.companies[n.company];
  if (!evil) app.audio.play('cash');
  else if (!q.scenes || !co) app.audio.play('bell'); // la scène du méfait s'ouvre sur le projecteur, sans cloche
  if (!q.scenes || n.kind === 'deed' || !co) { say(app, n, { kind: evil ? 'warn' : 'money', timeout: 12000, action: label, onAction: open }); return; }
  const kind = evil ? 'evil' : 'record', tier = tierOf(app, co), shadow = !!co.blacklisted, held = heldBy(app, co);
  held[kind] = held[kind].filter((id) => id !== n.record); // l'objet n'est pas encore à sa place : il y vole
  held.table = evil; // le premier méfait : sa table l'attend déjà (elle n'est dressée que pour un méfait exposé)
  const office = officeOf(app, co, tier, shadow, held);
  const item = svgImage(honourSVG(kind, n.record, { size: 192 }));
  const logo = svgImage(logoBadge(co.logo, co.color, 96).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  const name = (evil ? EVIL : RECORDS)[n.record]?.name || '';
  playScene(app, evil ? 'grim' : 'trophy', {
    title: evil ? `Méfait : « ${name} »` : `Record : « ${name} »`, text: textOf(app, n), color: co.color,
    variant: { office, item, logo, slot: honourSpot(tier, shadow, kind, n.record, held[kind]), id: n.record }, buttons: seeKey(label, 'ghost'),
  }, onSee(open));
}
// Trésorerie sous BANK.lowCash, le crédit libre qui paie une caisse vide, l'impôt annoncé une semaine
// avant (plus que la trésorerie : le temps s'arrête si l'arrêt automatique est choisi) : un mot, et le Bureau à portée de main.
function moneyAlert(app, n, q) {
  if (n.kind === 'taxWarn') q.autoPause();
  say(app, n, { kind: 'warn', timeout: 15000, action: 'Bureau', onAction: goOffice(app, n, 'finances') });
}
// La lettre du conseil (promesse en retard), la réunion close sans réponse, le navire vendu par le conseil qui vient de partir
// (sim/pact.js boardSales) : un mot, et l'onglet Bureau → Actionnaires à portée de main.
function pactNews(app, n, q) {
  const letter = n.kind === 'pactLetter', open = goOffice(app, n, 'actionnaires');
  if (letter && q.scenes) {
    const film = pactFilm(app.state.companies[n.company], 'letter', { text: textOf(app, n) });
    playScene(app, 'pact', { ...film, buttons: [{ label: 'Actionnaires', value: 'office', kind: 'ghost' }] }, async (v) => { if (v === 'office') open(); return false; });
    return;
  }
  if (letter) q.autoPause();
  say(app, n, { kind: 'warn', timeout: 16000, action: 'Actionnaires', onAction: open });
}

export const OFFICE_NOTES = {
  // Conseiller : un cap franchi, le conseil du mois, un concurrent à freiner. La boîte qui parle, sans arrêter le temps.
  // Le conseil du mois est dans la lettre du même jour, si elle vient.
  advisor(app, n, q) {
    if (n.tip && !app.state.settings.noLetter && q.notes.some((x) => x.kind === 'month' && x.company === n.company)) return;
    advisorSay(app, n);
  },
  leader(app, n) { advisorSay(app, n); }, // un dirigeant de l'ordinateur parle dans la même boîte (sim/leadersay.js)
  // La lettre du mois (ui/letter.js) : le résultat, ce qui a compté, et le conseil du mois (note « advisor » du même jour).
  month(app, n, q) { monthNote(app, n, q.notes.find((x) => x.kind === 'advisor' && x.tip && x.company === n.company)); },
  over(app, n, q) { app.gameOver(); q.over = true; },

  // Maturité de la compagnie, hauts faits, records, méfaits, approche d'une victoire.
  level(app, n) { const co = app.state.companies[n.company]; if (co && !co.bankrupt) levelUp(app, co, n.from, n.to); },
  deed: honourNote, record: honourNote, evil: honourNote,
  recordLost(app, n) {
    say(app, n, { kind: 'warn', timeout: 10000, action: n.evil ? 'Méfaits' : 'Records', onAction: n.evil ? goVictory(app, n, 'shadow', 'mefaits') : goVictory(app, n, 'legend', 'records') });
  },
  victoryAlert(app, n, q) {
    const good = n.about === n.company && !n.lost && !n.warn; // votre propre course qui avance (pas un recul ni un délai)
    if (!n.voiced) app.audio.play(good ? 'cash' : 'bell'); // un dirigeant de l'ordinateur la dit de sa voix : sa boîte sonne
    say(app, n, { kind: good ? 'money' : 'warn', timeout: 15000, action: 'Voir la course', onAction: goVictory(app, n, n.victory, 'course') });
    if (!good) q.autoPause();
  },

  lowCash: moneyAlert, bankDraw: moneyAlert, taxWarn: moneyAlert,
  loanPaid(app, n) { say(app, n, { kind: 'money', timeout: 9000, action: 'Bureau', onAction: goOffice(app, n, 'finances') }); }, // le prêt qui se rembourse tout seul (sim/loan.js)
  // Pacte des actionnaires (sim/pact.js), réunion de fin juin : le film du verdict (tenue, à la limite, rompue), ou à la première
  // (an 1) celui où le conseil se présente ; la fenêtre du choix, puis le chèque s'il y en a un et le tampon sur la promesse
  // choisie ; le temps s'arrête. « Plus tard » : la promesse reste à choisir, au Bureau, jusqu'à la date dite.
  pactMeeting(app, n, q) {
    const co = app.state.companies[n.company], V = verdictFilm(co);
    q.paused = true;
    if (q.scenes && n.first) {
      playScene(app, 'pact', { ...pactFilm(co, 'welcome', { text: textOf(app, n) }), content: pactIntroText(app.state, co), buttons: [{ label: 'Compris', value: true, kind: 'primary' }] });
    } else if (q.scenes && V) playScene(app, 'pact', V.opts);
    popup(app, () => { front(app, n.company); return pactMeeting(app); },
      async (r) => { if (r && q.scenes) for (const f of pickFilms(co, r, V?.sheet)) playScene(app, 'pact', f); return false; });
  },
  pactLetter: pactNews, pactAuto: pactNews, pactSale: pactNews,

  // Conseil maritime : mesure annoncée à tous (sim/council.js) ; le film du papier qui glisse jusqu'à vous (ui/councilscene.js, table).
  council(app, n, q) {
    if (!q.scenes || !councilScenesOn()) { say(app, n, { kind: 'warn', timeout: 15000 }); return; }
    playScene(app, 'council', { title: 'Conseil maritime', variant: { view: 'table', logo: app.state.companies[n.company]?.logo }, text: textOf(app, n), color: companyColor(app, n.company) });
  },
  // Conseil maritime : votre mesure de l'année (ui/council.js).
  councilSeat(app, n) {
    app.audio.play('bell');
    say(app, n, { timeout: 15000, action: 'Choisir', onAction: () => { front(app, n.company); councilDialog(app); } });
  },
};
