// La première prise étouffée (choix du propriétaire, 2026-12-24 : « a shield for your first bad control for shadow players. only
// the first one, they need just this tiny shield » et « make the 1st star mafia protecting you provided you go further the
// dark side path »). Dès sa première étoile auprès d'un gang (COVER.star), une compagnie est couverte UNE fois dans la partie : la
// première fois qu'on trouve chez elle un colis discret ou une cargaison noire (au port, en mer, au large d'un largage), la Mafia
// étouffe l'affaire : ni amende, ni vertu perdue, ni infamie, ni navire retenu, ni étoile perdue ; seule la marchandise est
// perdue, avec sa paie. En échange, une mission pour n'importe quel gang (onMission, sim/mafia.js) sous COVER.days jours ;
// sinon l'addition arrive : l'amende étouffée (et la caution, pour une cargaison noire) et la vertu.
// N'est jamais couvert, et n'use pas la couverture : l'amende d'un navire marqué par l'embargo, un passager de marque.
// Toutes les compagnies, l'ordinateur aussi. company.cover : null, puis { t, until, port (le gang), bill, virtue, parcel, end, endT }.
import { PORTS } from '../data/ports.js';
import { gangName } from '../data/sanctions.js';
import { book, changeVirtue, costStat, portName, shipLog } from './core.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { money } from './format.js';
import { onStain } from './honours.js';
import { darkPorts, starAt } from './gangstars.js';
import { spare } from './trident/favour.js';

const D = HOURS_PER_DAY;
export const COVER = {
  star: 1,  // étoile auprès d'un gang, n'importe lequel, qui ouvre la couverture
  days: 90, // jours pour faire la mission due
};
// Les missions qui comptent, pour l'écran.
export const COVER_JOBS = 'un colis parti d\'une ville de gang et livré, un service ou une affaire noire';

// Le gang qui couvre : celui qui a confié la marchandise s'il vous connaît, sinon celui où vous avez le plus d'étoiles (null : aucun).
export function coverGang(company, from = null) {
  if (from && starAt(company, from) >= COVER.star) return from;
  const best = darkPorts().reduce((a, p) => (starAt(company, p) > starAt(company, a) ? p : a));
  return starAt(company, best) >= COVER.star ? best : null;
}
// La prochaine prise sera-t-elle étouffée ? L'écran le dit avant chaque départ (règle n° 1).
export const coverReady = (company) => !!company && !company.cover && coverGang(company) !== null;
// La mission encore due ({ until, bill, virtue, port }), ou null.
export const coverOwed = (company) => (company?.cover && !company.cover.end ? company.cover : null);

const say = (state, company, step, text, extra = {}) => { if (company.human) (state.queuedNotes ??= []).push({ kind: 'hushed', step, company: company.id, text, ...extra }); };

// Une marchandise cachée vient d'être trouvée : rend true si la Mafia étouffe l'affaire (l'appelant retire la marchandise et
// ne punit pas). what : { from, bill, virtue, port ou zone (patrouille en mer), drop (largage au large), offer (un colis) ou
// darkKind et good (une cargaison noire) }.
export function hushUp(state, company, ship, { from, bill, virtue, port = null, zone = null, drop = false, offer = null, darkKind = null, good = null }) {
  if (spare(state, company, ship, 'cargo', port)) return true; // un ami de Viktor passe avant la Mafia (sim/trident/favour.js)
  if (!coverReady(company)) return false;
  const gang = coverGang(company, from), until = state.t + COVER.days * D;
  company.cover = { t: state.t, until, port: gang, bill: Math.round(bill), virtue, parcel: !!offer, end: null, endT: null };
  ship.tip = null; // le tuyau d'un concurrent, s'il y en avait un, a servi pour rien
  shipLog(state, ship, port ? `Prise étouffée par la Mafia à ${portName(port)}` : 'Prise en mer étouffée par la Mafia');
  const found = zone ? `Les ${zone} ont trouvé le colis du ${ship.name}.`
    : drop ? `Au large de ${portName(port)}, les garde-côtes ont trouvé la cargaison noire du ${ship.name}.`
      : darkKind ? `La douane de ${portName(port)} a trouvé la cargaison noire du ${ship.name}.`
        : `La douane de ${portName(port)} a trouvé le colis du ${ship.name}.`;
  say(state, company, 'found', `${found} Mais ${gangName(gang)} y a des amis. Pas d'amende, pas de dossier, le navire repart : seule la marchandise est perdue. Vous devez une mission à la Mafia avant le ${formatDate(until, true)} : ${COVER_JOBS}. Sinon, l'addition arrive : ${money(bill)} et vertu −${virtue}.`,
    { shipId: ship.id, from: gang, flag: PORTS[gang].flag, sea: !!zone || drop, ...(port ? { port } : {}), ...(offer ? { offer } : {}), ...(darkKind ? { darkKind } : {}), ...(good ? { good } : {}) });
  return true;
}
// Une mission faite pour un gang (sim/mafia.js onMission) : la dette est payée.
export function coverPaid(state, company, port) {
  const C = coverOwed(company);
  if (!C) return;
  C.end = 'paid'; C.endT = state.t;
  say(state, company, 'paid', `Mission faite pour ${gangName(port)} : l'affaire étouffée est oubliée pour de bon. À la prochaine prise, personne ne vous couvre.`);
}
// La première étoile d'une compagnie : elle apprend qu'elle est couverte (sim/mafia.js).
export function coverOpens(state, company, port) {
  say(state, company, 'ready', `À ${portName(port)}, ${gangName(port)} connaît maintenant votre nom : ✮1. La première fois qu'on trouvera chez vous un colis ou une cargaison noire, la Mafia étouffera l'affaire. En échange, vous lui devrez une mission.`, { port });
}
// Chaque jour (sim/mafia.js mafiaDaily) : pas de mission faite à temps, l'addition.
export function coverDaily(state, company) {
  const C = coverOwed(company);
  if (!C || C.until > state.t) return;
  C.end = 'late'; C.endT = state.t;
  if (C.parcel) company.parcelCaught = state.t; // l'affaire ressort : c'est une prise de l'année (sim/shady.js firstCatch)
  book(state, company, -C.bill, 'sinistres');
  costStat(state, 'douane', C.bill);
  onStain(state, company);
  changeVirtue(company, -C.virtue, 'douanes et amendes');
  say(state, company, 'late', `La Mafia attend toujours sa mission : l'affaire étouffée ressort. La douane vous envoie l'addition : ${money(C.bill)} et vertu −${C.virtue}.`);
}
