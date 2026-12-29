// Œufs de Pâques des noms (data/eggs.js) : ce qu'ils font à l'écran, hors du son (ui/audio.js) et de la carte
// (ui/mapeggs.js). Rien qui compte (choix du propriétaire, 2026-12-05) : un mot au baptême, une brève dans le journal,
// une ligne du journal de bord, un clin d'œil à l'encaissement ou après une fouille. Joueurs seulement. Tout nom reconnu
// joue d'abord le son du secret trouvé (sons/nom-reconnu.mp3, choix du propriétaire, 2026-12-05).
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { eggFor, voiceEggFor, comboFor, refusedFor } from '../data/eggs.js';
import { news, shipLog } from '../sim/core.js';
import { homeOf, familyBlocked } from '../sim/home.js';
import { planVoyage } from '../sim/actions.js';
import { isEmbargoed } from '../sim/shady.js';
import { portStormOf } from '../sim/hurricanes.js';
import { onOrders } from '../sim/orders.js';
import { HOURS_PER_DAY, START_YEAR } from '../sim/util.js';
import { h, dialog, toast } from './dom.js';
import { unlockTracks } from './profile.js';

const SECRET_LEN = 1.6; // secondes entre le son d'un nom reconnu et le son propre de l'œuf
const humanOwned = (state, ship) => !!state.companies[ship.owner]?.human;
// co : la compagnie du navire, pour les noms qui n'ont d'effet que chez l'une d'elles (data/eggs.js, `only`).
export const shipEgg = (ship, co = null) => eggFor(ship.name, 'ship', co?.name);
export const captainEgg = (ship, co = null) => eggFor(ship.captainName, 'captain', co?.name);
export const companyEgg = (co) => (co?.human ? eggFor(co.name, 'company') : null);
// Pour la voix seulement : l'œuf du nom du navire, ou celui d'un capitaine de ce nom (« Goku » ; data/eggs.js, voiceEggFor).
const shipVoice = (ship, co = null) => voiceEggFor(ship.name, 'ship', co?.name);

// Son de départ un départ sur `every` : le premier après le baptême, puis tous les `every` (compteur de voyages du
// navire, `st.n`). Le baptême est retenu pour la séance ; après un rechargement, le compte part du premier voyage.
// Celui du navire et celui de son capitaine se comptent à part.
const namedAt = new Map();
const cashCount = new Map(); // encaissements depuis le baptême, par navire (cashQuip)
const namedKey = (ship, egg) => (egg.kind === 'captain' ? `c${ship.id}` : ship.id);
// La voix d'arrivée (`arriveEvery`) se compte de même : l'arrivée du voyage n, compté à son départ.
export function eggDue(ship, egg, every = egg.every) {
  if (!every) return true;
  const n = ship.st?.n ?? 1, base = namedAt.get(namedKey(ship, egg)) ?? 0;
  return n > base && (n - base - 1) % every === 0;
}

// Le son du baptême : la voix du couple navire-capitaine s'il en a une (COMBOS), sinon la voix à part (`nameFile`,
// une au hasard s'il y en a plusieurs), sinon le son de l'œuf.
function christen(app, egg, combo = null) {
  if (combo?.file) { app.audio.playEgg(egg, SECRET_LEN, { file: combo.file, voice: combo.voice }); return; }
  const file = Array.isArray(egg.nameFile) ? egg.nameFile[Math.floor(Math.random() * egg.nameFile.length)] : egg.nameFile;
  if (file) app.audio.playEgg(egg, SECRET_LEN, { file, voice: egg.nameVoice });
  else if (egg.on?.includes('rename')) app.audio.playEgg(egg, SECRET_LEN);
}

// Nom de navire ou de capitaine que sa compagnie ne peut pas porter (data/eggs.js, refusedFor : « Half-Life 3 » chez
// Valve) : le mot du refus et le bruit de la panne sèche, comme un nom de compagnie refusé ; le nom ne passe pas.
export function nameRefused(app, ship, name) {
  const co = app.state.companies[ship.owner];
  const why = co?.human ? refusedFor(name, co.name) : null;
  if (!why) return false;
  toast(why, { kind: 'warn', timeout: 6000 });
  app.audio.play('nofuel');
  return true;
}

// Navire baptisé ou rebaptisé (✎ sur sa fiche).
export function shipNamed(app, ship) {
  const co = app.state.companies[ship.owner], egg = shipVoice(ship, co);
  if (!egg || !co?.human) return;
  app.audio.play('secret'); // tout nom reconnu : le son du secret trouvé, puis le son de l'œuf s'il en a un
  const combo = egg.mirror ? null : comboFor(egg, captainEgg(ship, co));
  christen(app, egg, combo);
  if (egg.every || egg.arriveEvery) namedAt.set(namedKey(ship, egg), ship.st?.n ?? 0);
  if (egg.cash) cashCount.delete(ship.id); // un navire « Flint » : le perroquet parle au premier encaissement qui suit
  if (egg.mirror) return; // un nom de capitaine : sa voix seulement
  nameSong(app, egg);
  const to = egg.pickRoute ? pickRoute(app, ship) : null;
  const line = combo?.toast || (egg.pickRoute && !to ? egg.toastBusy : egg.toast);
  if (line) app.toast(`✨ ${line}`, { timeout: 5000 });
  if (egg.news) news(app.state, egg.news(ship, co), { company: ship.owner, kind: 'fleet' });
  if (to) app.sailTo(ship, to);
}

// La chanson d'un nom (`song`, « Grand Taurus ») : une fois, à la place de la musique de la partie (rien si la musique est
// coupée), puis la partie reprend la sienne ; débloquée au juke-box même sans le son.
function nameSong(app, egg) {
  if (!egg.song) return;
  unlockTracks([egg.song]);
  app.audio.playSong(egg.song);
}

// « Skynet » (choix du propriétaire, 2026-12-15) : le navire choisit lui-même sa première route. Une destination
// seulement, réglée dans Appareiller : il ne part jamais seul, le joueur garde la main (et peut en choisir une autre).
// Un port au hasard parmi les douze plus proches où l'on peut aller sans histoire : à quai, sans contrat ni travail
// au noir en cours, ni départ déjà prévu ou ordres permanents ; port accessible (tirant d'eau, autonomie, liste noire,
// pollution : planVoyage), ni glaces, ni embargo, ni ouragan, ni port familial fermé. Rien ne compte : aucun tirage de
// la partie (Math.random), le même choix que le joueur aurait pu faire.
function pickRoute(app, ship) {
  const { state, ctx } = app;
  if (ship.status !== 'port' || ship.plan || ship.cargo?.contractId || ship.dark || onOrders(ship)) return null;
  const company = state.companies[ship.owner], speed = SHIP_TYPES[ship.type].speed;
  const ok = PORT_IDS.filter((p) => p !== ship.port && !isEmbargoed(p) && !portStormOf(state, p) && !familyBlocked(state, company, p))
    .map((p) => ({ p, v: planVoyage(state, ctx, ship, p, speed) }))
    .filter(({ v }) => !v.error && !v.iceRisk)
    .sort((a, b) => a.v.nm - b.v.nm)
    .slice(0, 12);
  return ok.length ? ok[Math.floor(Math.random() * ok.length)].p : null;
}

// Capitaine baptisé ou rebaptisé (fiche du navire → Équipage).
export function captainNamed(app, ship) {
  const co = app.state.companies[ship.owner], egg = captainEgg(ship, co);
  if (!egg || !co?.human) return;
  app.audio.play('secret');
  const combo = comboFor(shipEgg(ship, co), egg);
  christen(app, egg, combo);
  if (egg.every || egg.arriveEvery) namedAt.set(namedKey(ship, egg), ship.st?.n ?? 0); // sa voix au premier départ (ou à la première arrivée) qui suit
  const line = combo?.toast || egg.toast;
  if (line) app.toast(`✨ ${line}`, { timeout: 5000 });
  nameSong(app, egg);
  if (egg.wager) ship.fogg = null; // le pari repart du jour du baptême
  cashCount.delete(ship.id); // le perroquet parle au premier encaissement après le baptême
  if (egg.homeFile) ship.eggHome = 0; // sa voix au premier retour au port d'attache qui suit
}

// Navire arrivé au port d'attache de sa compagnie (choix du propriétaire, 2026-12-12) : le capitaine qui a un retour
// (`homeFile`, Ulysse) parle au premier retour après son baptême, puis un retour sur `homeEvery`. Le compte est gardé
// sur le navire (`ship.eggHome`, sauvegardé : les navires rentrent rarement). Le son d'arrivée du navire passe avant.
const HOME_LEN = 1.2; // les mouettes et le clapot d'abord
export function shipHome(app, ship) {
  const egg = ship && captainEgg(ship);
  if (!egg?.homeFile || !humanOwned(app.state, ship) || ship.port !== homeOf(app.state, ship)) return;
  const n = (ship.eggHome ?? 0) + 1;
  ship.eggHome = n;
  if ((n - 1) % (egg.homeEvery || 1)) return;
  const own = shipVoice(ship); // le son d'arrivée du navire, ou sa voix d'arrivée du jour, passe avant
  if (!own?.on?.includes('arrive') && !(own?.arriveFile && eggDue(ship, own, own.arriveEvery))) {
    app.audio.playEgg(egg, HOME_LEN, { file: egg.homeFile, voice: egg.homeVoice });
  }
  if (egg.homeToast) app.toast(`✨ ${egg.homeToast}`, { timeout: 6000 });
}

// Une réplique d'un capitaine (`<f>File` / `<f>Voice` : 'fight', 'repel', 'lose'), celle du capitaine du navire ou d'un
// navire à son nom (voiceEggFor), navires du joueur seulement : { egg, file, voice } pour audio.playEgg, ou null.
function lineOf(state, ship, f) {
  const egg = ship && humanOwned(state, ship) ? [captainEgg(ship), shipVoice(ship)].find((e) => e?.[`${f}File`]) : null;
  return egg ? { egg, file: egg[`${f}File`], voice: egg[`${f}Voice`] } : null;
}
// Deux répliques à la suite : la première à `at` secondes, la seconde après elle, au plus tôt à `end`.
async function twoLines(app, first, then, at, end = 0) {
  let next = at;
  if (first) next += (await app.audio.playEgg(first.egg, at, first)) + 0.3;
  if (then) app.audio.playEgg(then.egg, Math.max(next, end), then);
}

// Attaque de pirates, une fois la scène lancée : la réplique du capitaine qui en a une (`fightFile` : Goku, Vegeta, Ackbar), puis,
// repoussée, la voix du capitaine qui en a une (`repelFile` : Ichigo), pillée ou détournée, celle du perdant (`loseFile` :
// la revanche de Vegeta). À chaque fois (c'est rare).
const REPEL_LEN = 1.5;
export function piratesAttacked(app, ship, repelled) {
  twoLines(app, lineOf(app.state, ship, 'fight'), lineOf(app.state, ship, repelled ? 'repel' : 'lose'), REPEL_LEN);
}

// Bagarre sur les quais (sim/brawl.js, note 'brawl') : la réplique du capitaine (`fightFile`) pendant que les équipages
// s'avancent, puis, à la fin du film (ui/bigpower.js, BR.clear), la voix du vainqueur (`repelFile` : Ichigo) ou du perdant
// (`loseFile` : Vegeta). Deux navires de la même flotte (Goku contre Vegeta) : la note est celle du vainqueur, le perdant
// y parle aussi. Un rival d'une autre compagnie parle dans sa propre note.
const FIGHT_AT = 0.6, FIGHT_END = 6.4; // secondes : les équipages face à face ; la fin de la bagarre
export function brawlVoices(app, ship, rival, won, film) {
  const mate = ship && rival && rival.owner === ship.owner ? rival : null;
  const first = lineOf(app.state, ship, 'fight') || lineOf(app.state, mate, 'fight');
  const then = won ? lineOf(app.state, ship, 'repel') || lineOf(app.state, mate, 'lose') : lineOf(app.state, ship, 'lose');
  twoLines(app, first, then, FIGHT_AT, film ? FIGHT_END : 0);
}

// Début de partie : les compagnies des joueurs dont le nom cache quelque chose.
export function companiesNamed(app) {
  for (const co of app.state.companies) {
    const egg = companyEgg(co);
    if (!egg) continue;
    app.audio.play('secret');
    christen(app, egg);
    if (egg.toast) app.toast(`✨ ${egg.toast}`, { timeout: 8000 });
    if (egg.news) news(app.state, egg.news(co), { company: co.id, kind: 'fleet' });
  }
}

// Compagnie « Expedition 33 » (`farewell`, choix du propriétaire, 2026-12-29) : sa phrase, dite et écrite, quand un de ses
// navires vient de se perdre en mer (shipId, celui de la note 'sunk', delay : après le bruit du naufrage), ou, sans shipId, quand
// une action du joueur vient de vendre un navire de plus de `farewell` voyages. Une fois par navire.
const LOST = new Set(['naufrage', 'iceberg']);
const honoured = new WeakSet();
export function farewell(app, { shipId = null, delay = 0.8 } = {}) {
  const { companies, t } = app.state;
  for (const co of companies) {
    const p = co.human && (shipId === null ? co.pastShips?.[0] : co.pastShips?.find((s) => s.id === shipId));
    if (!p || honoured.has(p) || (shipId === null && (p.end !== t || p.why !== 'vendu'))) continue;
    const egg = companyEgg(co);
    if (!egg?.farewell || !(LOST.has(p.why) || p.n > egg.farewell)) continue;
    honoured.add(p);
    app.audio.playEgg(egg, delay);
    app.toast(`✨ ${egg.toast}`, { timeout: 8000 });
  }
}

// Compagnie « Microsoft » : chaque départ donné à la main demande confirmation (les ordres permanents partent sans
// demander). « Oui, ne plus demander » arrête la question pour la séance (pas de corvée imposée, règle 2).
const sailQuiet = new Set();
export async function sailAsk(app, ship) {
  const co = app.state.companies[ship.owner], egg = companyEgg(co);
  if (!egg?.askSail || sailQuiet.has(co.id)) return true;
  const v = await dialog({
    title: 'Contrôle des départs', shake: false,
    body: h('div', [h('p', `Voulez-vous autoriser le ${ship.name} à appareiller ?`), h('p.muted', `Éditeur vérifié : ${co.name}`)]),
    buttons: [{ label: 'Non', value: 'no', kind: 'ghost' }, { label: 'Oui, ne plus demander', value: 'quiet', kind: 'ghost' }, { label: 'Oui', value: 'yes', kind: 'primary' }],
  });
  if (v === 'quiet') sailQuiet.add(co.id);
  return v === 'yes' || v === 'quiet';
}

// Fouille sans résultat : le mot de la compagnie, ou null.
export const searchQuip = (state, companyId) => companyEgg(state.companies[companyId])?.search || null;

// Encaissement d'un contrat ou vente de négoce : le perroquet du capitaine.
// Encaissement d'un navire dont le capitaine a un perroquet (Flint) : le mot à chaque fois, la voix (une prise par
// langue) au premier encaissement après le baptême puis un sur `cashEvery`, après la caisse (compte de la séance).
const CASH_LEN = 1.0; // la caisse a sonné l'essentiel
export function cashQuip(app, ship) {
  const egg = ship && [captainEgg(ship), shipVoice(ship)].find((e) => e?.cash); // le capitaine Flint, ou un navire « Flint »
  if (!egg?.cash || !humanOwned(app.state, ship)) return;
  app.toast(`🐦 ${egg.cash}`, { timeout: 4000 });
  const n = (cashCount.get(ship.id) ?? 0) + 1;
  cashCount.set(ship.id, n);
  if (egg.file && (n - 1) % (egg.cashEvery || 1) === 0) app.audio.playEgg(egg, CASH_LEN);
}

// Le jour dit d'une compagnie (`day`, Cyberdyne) : le mot et la brève, une fois, quand la partie passe ce jour-là (le jour
// d'avant est retenu pour la séance : un chargement après la date ne rejoue rien).
const dayOf = (iso) => { const [y, m, d] = iso.split('-').map(Number); return (Date.UTC(y, m - 1, d) - Date.UTC(START_YEAR, 0, 1)) / 864e5; };
let seen = { state: null, day: 0 };
function companyDays(app, day) {
  const prev = seen.state === app.state ? seen.day : day;
  seen = { state: app.state, day };
  for (const co of app.state.companies) {
    const egg = companyEgg(co);
    if (!egg?.day || !(prev < dayOf(egg.day) && dayOf(egg.day) <= day)) continue;
    app.audio.play('secret');
    if (egg.dayToast) app.toast(`✨ ${egg.dayToast(co)}`, { timeout: 10000 });
    if (egg.dayNews) news(app.state, egg.dayNews(co), { company: co.id, kind: 'fleet' });
  }
}

// Une fois par jour de jeu : le jour dit des compagnies (plus haut), puis le pari du tour du monde. On cumule la longitude
// parcourue (signée) et on garde un repère par jour ; un écart de 360° avec un repère de moins de `wager` jours, et le pari
// est tenu (une fois par navire).
export function eggsDaily(app) {
  const { state, ctx } = app;
  const day = Math.floor(state.t / HOURS_PER_DAY);
  companyDays(app, day);
  for (const ship of state.ships) {
    const egg = ship.captainName ? captainEgg(ship) : null;
    if (!egg?.wager || !humanOwned(state, ship)) continue;
    const pos = ship.status === 'sea' ? ctx.shipPosition(ship) : PORTS[ship.port];
    if (!pos) continue;
    const f = ship.fogg || (ship.fogg = { lon: pos.lon, acc: 0, marks: [], done: false });
    if (f.done) continue;
    f.acc += ((pos.lon - f.lon + 540) % 360) - 180;
    f.lon = pos.lon;
    f.marks.push([day, Math.round(f.acc * 10) / 10]);
    while (f.marks.length && day - f.marks[0][0] > egg.wager) f.marks.shift();
    let from = null;
    for (let i = f.marks.length - 1; i >= 0; i--) if (Math.abs(f.acc - f.marks[i][1]) >= 360) { from = f.marks[i][0]; break; }
    if (from == null) continue;
    f.done = true;
    const days = Math.max(1, day - from);
    app.toast(`🌐 Pari tenu : le ${ship.name} a fait le tour du monde en ${days} jours !`, { kind: 'money', timeout: 9000 });
    shipLog(state, ship, `Tour du monde en ${days} jours : pari tenu`);
    news(state, `Le ${ship.name} boucle le tour du monde en ${days} jours : pari tenu pour son capitaine, ${ship.captainName}.`, { company: ship.owner, kind: 'fleet' });
  }
}
