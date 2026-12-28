// Les sept mers du monde : de grands groupes de ports (les chantiers de réparation les plus proches, sim/defects.js).
// Elles ont été le terrain de « Seul maître à bord » de 0.049 à 0.054 (« Maître des mers »), abandonné le 2026-12-19 par
// le propriétaire (« too complicated to understand, to make AI play around ») : il n'en reste que la géographie.
// Chaque mer a sa propre liste de ports, faite des groupes du choix du port d'attache (data/ports.js PORT_REGIONS, qui
// restent tels quels) : Djibouti y passe de l'Afrique au Moyen-Orient (choix du propriétaire 2026-12-17).
import { PORT_REGIONS } from '../data/ports.js';

// Les groupes du choix du port d'attache qui font chaque mer ; MOVE : un port déplacé d'une mer à une autre.
const GROUPS = {
  eur: ['Europe du Nord et Baltique', 'Méditerranée européenne', 'Mer Noire'],
  afr: ['Afrique du Nord', 'Afrique de l\'Ouest et centrale', 'Afrique de l\'Est et australe'],
  moy: ['Moyen-Orient'],
  ias: ['Asie du Sud', 'Asie du Sud-Est'],
  aeo: ['Asie de l\'Est', 'Océanie'],
  ame: ['Amérique du Nord', 'Amérique centrale et Caraïbes', 'Amérique du Sud'],
  gno: ['Arctique russe', 'Alaska et Canada'],
};
const MOVE = { djibouti: 'moy' };
const NAMES = {
  eur: 'Europe', afr: 'Afrique', moy: 'Moyen-Orient', ias: 'Inde et Asie du Sud-Est', aeo: 'Asie de l\'Est et Océanie',
  ame: 'Amériques', gno: 'Grand Nord',
};
const SEA_IDS = ['eur', 'afr', 'moy', 'ias', 'aeo', 'ame', 'gno'];
const groupPorts = Object.fromEntries(PORT_REGIONS.flatMap(([, subs]) => subs));
// Les mers : { id, ix, name, ports }.
const SEAS = SEA_IDS.map((id, ix) => ({
  id, ix, name: NAMES[id],
  ports: [
    ...GROUPS[id].flatMap((g) => groupPorts[g]).filter((p) => !MOVE[p] || MOVE[p] === id),
    ...Object.keys(MOVE).filter((p) => MOVE[p] === id && !GROUPS[id].some((g) => groupPorts[g].includes(p))),
  ],
}));
const PORT_SEA = Object.fromEntries(SEAS.flatMap((r) => r.ports.map((p) => [p, r.ix])));
export const seaOf = (port) => PORT_SEA[port] ?? -1;
// Les six mers où l'on commerce toute l'année (sans le Grand Nord) : l'exploit « Le soleil ne se couche jamais » (sim/stunts.js).
export const SIX_SEAS = SEAS.filter((r) => r.id !== 'gno').map(({ ix, name }) => ({ ix, name }));
