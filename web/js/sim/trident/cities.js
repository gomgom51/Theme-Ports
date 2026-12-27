// Deux villes, un port (Petruța) : deux petites villes du même continent veulent le même port. Livrer dans l'une peut être une
// voix pour elle (case cochée en choisissant la destination, ship.errand), dix voix par compagnie. Les deux commandent deux fois
// plus que d'habitude cet été (now.orders, lu par economy.makeContract). Le 31 août, la ville élue grandit pour de bon
// (state.trident.built, works.js syncWorks) et la compagnie qui l'a le plus aidée gagne ce port.
import { PORTS, PORT_IDS, PORT_REGIONS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import { embargoOn } from '../../data/sanctions.js';
import { news, portName } from '../core.js';
import { isSeasonal } from '../ice.js';
import { alive, byCount, draw, harbourOwner, live, oneOf, NOT_HERE } from './kit.js';

const C = TRIDENT.cities;
const landOf = (p) => PORT_REGIONS.find(([, seas]) => seas.some(([, ports]) => ports.includes(p)))?.[0];
// Une petite ville où il y a de quoi livrer, qui n'est à personne : [ses deux ports], tirés au sort.
function twoCities(state, year, ctx) {
  const ok = PORT_IDS.filter((p) => PORTS[p].size <= C.big && Object.keys(PORTS[p].imp).length >= C.goods && !isSeasonal(p) && !embargoOn(PORTS[p].flag) && !harbourOwner(state, p));
  const pairs = ok.flatMap((a, i) => ok.slice(i + 1).filter((b) => landOf(a) === landOf(b) && (ctx.distanceInfo(a, b)?.nm ?? Infinity) <= C.near).map((b) => [a, b]));
  return pairs.length ? oneOf(pairs, draw(state, year, 'villes')) : null;
}
export const CITIES = {
  id: 'cities',
  fits: (state, year, ctx) => !!twoCities(state, year, ctx),
  open(state, year, now, ctx) {
    const ports = twoCities(state, year, ctx);
    now.orders = Object.fromEntries(ports.map((p) => [p, C.orders]));
    return { ports, votes: { [ports[0]]: {}, [ports[1]]: {} }, city: null }; // votes : { ville: { compagnie: { n, t } } } ; city : l'élue, fin août
  },
  unload(state, now, { company, ship, port, share }) {
    if (ship.errand?.k !== 'vote' || ship.errand.port !== port) return null;
    ship.errand = null;
    if (share < TRIDENT.load) return { k: 'voteLight', text: `Pas de voix pour ${portName(port)} : la cargaison du ${ship.name} remplissait moins d'un quart de sa cale.`, warn: true };
    if (voteWhy(state, company.id, port)) return null;
    const V = (now.data.votes[port][company.id] ??= { n: 0, t: null });
    V.n += 1; V.t = state.t;
    return { k: 'vote', text: `Une voix de plus pour ${portName(port)} : ${V.n} de vous, ${votesFor(now, port)} en tout.`, good: true };
  },
  // Le classement : les voix données à la ville qui mène ; other : celles données à l'autre.
  rows(state, now) {
    const city = leadingCity(now), other = now.data.ports.find((p) => p !== city);
    return byCount(alive(state).map((c) => ({ cid: c.id, v: now.data.votes[city][c.id]?.n || 0, other: now.data.votes[other][c.id]?.n || 0, left: votesLeft(now, c.id), t: now.data.votes[city][c.id]?.t ?? null, ok: !!now.data.votes[city][c.id] })));
  },
  close(state, now) {
    const city = leadingCity(now);
    if (!votesFor(now, city)) return;
    now.data.city = city;
    state.trident.built.push({ port: city, by: now.rows[0].cid, year: now.year, size: C.size, draft: C.draft });
    news(state, `Deux villes, un port : ${portName(city)} l'emporte, ${votesFor(now, city)} voix contre ${votesFor(now, now.data.ports.find((p) => p !== city))}. Le port s'agrandit et gagne ${C.draft} mètres d'eau, pour de bon.`, { kind: 'event', port: city });
  },
  ports: (now) => (now.data.city ? [now.data.city] : null), // le port que gagne le vainqueur
};
export const votesFor = (now, port) => Object.values(now.data.votes[port] || {}).reduce((a, v) => a + v.n, 0);
export const votesLeft = (now, cid) => C.votes - now.data.ports.reduce((a, p) => a + (now.data.votes[p][cid]?.n || 0), 0);
// La ville qui mène ; à égalité, la première arrivée à ce nombre (sa dernière voix est la plus ancienne).
export function leadingCity(now) {
  const last = (p) => Math.max(-Infinity, ...Object.values(now.data.votes[p]).map((v) => v.t)), [a, b] = now.data.ports, d = votesFor(now, b) - votesFor(now, a);
  return d > 0 || (d === 0 && last(b) < last(a)) ? b : a;
}
// Peut-on voter ici ? (null : oui)
export function voteWhy(state, cid, port) {
  const now = live(state, 'cities');
  if (!now || !now.data.ports.includes(port)) return NOT_HERE;
  return votesLeft(now, cid) <= 0 ? `Vos ${C.votes} voix de l'été sont données.` : null;
}
