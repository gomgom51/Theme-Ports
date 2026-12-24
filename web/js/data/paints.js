// Les couleurs des chantiers (choix du propriétaire, 2026-12-24 : « A: Yard colours ») : chaque chantier peint un navire neuf à
// son dessin, dans l'une de ses trois couleurs, choisie à la commande et gratuite. Sans effet sur le jeu ; sans peinture, le navire
// garde la livrée de son modèle, comme tous ceux des concurrents. Le dessin lui-même : ui/paints.js paintAt.
// Une peinture s'écrit « busan2 » (la deuxième de Busan) dans l'ordre de commande et dans le navire (order.paint, ship.paint) :
// ne jamais changer l'ordre d'une liste, ajouter à la fin.
//  kind : le dessin du chantier ; hull : la coque ; mark, mark2 : le dessin ; low : le bas de la coque ; boot : œuvres vives ;
//  gear, hatch : grues et panneaux de cale ; patch : la tache de l'orque ;
//  map : les tons vus d'en haut (ui/shipmesh.js), à 16 et plus (CIEDE2000) des sept couleurs de compagnie.
export const YARD_PAINTS = {
  shanghai: { kind: 'clouds', sets: [
    { name: 'Laque noire', hull: '#1c1b20', mark: '#d8c7a0', boot: '#7e2c25', gear: '#d8c7a0', hatch: '#5b5350', map: { hull: '#2c2c33', hatch: '#6f6a66' } },
    { name: 'Jade', hull: '#557f72', mark: '#dfe9dc', boot: '#2f3b3c', gear: '#dfe3d6', hatch: '#6f8b80', map: { hull: '#5c7f75', hatch: '#7d928a' } },
    { name: 'Brume du fleuve', hull: '#93a698', mark: '#f1f3ea', boot: '#7e3a30', gear: '#4f6459', hatch: '#7d8d80', map: { hull: '#93a496', hatch: '#7f8d82' } }] },
  busan: { kind: 'whale', sets: [
    { name: 'Baleine bleue', hull: '#2f4d68', low: '#a9bec8', mark: '#5f7d90', boot: '#7e3a30', gear: '#dfe5e4', hatch: '#5d7486', map: { hull: '#3a566e', low: '#a9b9c0', hatch: '#83919a' } },
    { name: 'Orque noire', hull: '#17191d', low: '#eceae2', mark: '#eceae2', boot: '#8c2f28', gear: '#eceae2', hatch: '#4a4f54', patch: true, map: { hull: '#24272c', low: '#e2e0d8', hatch: '#666b70' } },
    { name: 'Baleine grise', hull: '#5e564f', low: '#c9c0b0', mark: '#9b9185', boot: '#3a2f33', gear: '#d3cab4', hatch: '#857c72', map: { hull: '#625a53', low: '#c0b8a9', hatch: '#8f877d' } }] },
  yokohama: { kind: 'feathers', sets: [
    { name: 'Indigo', hull: '#2b3a66', mark: '#e9e6da', boot: '#7e3a30', gear: '#e9e6da', hatch: '#59658a', map: { hull: '#3b4870', hatch: '#747d98' } },
    { name: 'Grue blanche', hull: '#efede4', mark: '#1e2226', boot: '#5a2a2c', gear: '#33383d', hatch: '#a9a69b', map: { hull: '#e6e4db', hatch: '#aaa79d' } },
    { name: 'Prune', hull: '#5b3348', mark: '#e6c3c6', boot: '#2f2a33', gear: '#e2d3cf', hatch: '#7d6170', map: { hull: '#65434f', hatch: '#88727b' } }] },
  singapour: { kind: 'chevrons', sets: [
    { name: 'Bleu des détroits', hull: '#245a70', mark: '#e8e6dc', boot: '#7e3a30', gear: '#e8e6dc', hatch: '#557988', map: { hull: '#38606f', hatch: '#7f9094' } },
    { name: 'Lion', hull: '#a8803e', mark: '#3a2a1c', boot: '#3a2f2c', gear: '#4a3a2a', hatch: '#8a7657', map: { hull: '#a08558', hatch: '#8d7f68' } },
    { name: 'Maison-boutique', hull: '#c9998c', mark: '#f3e9d8', boot: '#3f5a55', gear: '#f3e9d8', hatch: '#9a8a80', map: { hull: '#c0a096', hatch: '#9c8f87' } }] },
  dubai: { kind: 'lozenges', sets: [
    { name: 'Teck', hull: '#6b452c', mark: '#ead9b4', boot: '#26323a', gear: '#ead9b4', hatch: '#8a705a', map: { hull: '#6e5341', hatch: '#8d7a69' } },
    { name: 'Perle', hull: '#e3d8c0', mark: '#7a5a3c', boot: '#2f5560', gear: '#7a5a3c', hatch: '#a89a80', map: { hull: '#dbd1bc', hatch: '#a89c86' } },
    { name: 'Nuit du désert', hull: '#1d2c40', mark: '#d9c49c', boot: '#6e3a34', gear: '#d9c49c', hatch: '#566273', map: { hull: '#2c3b4f', hatch: '#727b87' } }] },
  rotterdam: { kind: 'barge', sets: [
    { name: 'Vert des canaux', hull: '#1f3f36', mark: '#efe9d8', mark2: '#8c3a2e', boot: '#6e2f28', gear: '#efe9d8', hatch: '#4f6a60', map: { hull: '#35524a', hatch: '#6d8078' } },
    { name: 'Delft', hull: '#34507f', mark: '#f0eee6', mark2: '#9db4cc', boot: '#6e2f28', gear: '#f0eee6', hatch: '#7588a2', map: { hull: '#4a5f82', hatch: '#929ca8' } },
    { name: 'Vieille brique', hull: '#743d32', mark: '#ece3d0', mark2: '#26333b', boot: '#26333b', gear: '#ece3d0', hatch: '#8a6a5e', map: { hull: '#70493f', hatch: '#8c746a' } }] },
  // Chantiers nationaux (sim/home.js) : ouverts seulement à la compagnie du port.
  ras_laffan: { kind: 'spheres', sets: [
    { name: 'Grenat', hull: '#6d1f2b', mark: '#e3c6a8', boot: '#2b3036', gear: '#e8d6c2', hatch: '#86565a', map: { hull: '#74343c', hatch: '#8c6c6e' } },
    { name: 'Dune', hull: '#bf9f72', mark: '#5a3d28', boot: '#3b3230', gear: '#5a3d28', hatch: '#97825f', map: { hull: '#b39a76', hatch: '#96876d' } },
    { name: 'Mangrove', hull: '#3d4a38', mark: '#d5d3b0', boot: '#6e3a34', gear: '#d5d3b0', hatch: '#6a7560', map: { hull: '#4d5847', hatch: '#7d8574' } }] },
  haifa: { kind: 'mount', sets: [
    { name: 'Olivier', hull: '#a3a884', mark: '#4b5636', boot: '#4a332c', gear: '#4b5636', hatch: '#868a70', map: { hull: '#a6aa88', hatch: '#8b8e78' } },
    { name: 'Pierre blanche', hull: '#ddd6c4', mark: '#5f6b45', boot: '#54302c', gear: '#5f6b45', hatch: '#a7a28f', map: { hull: '#d6d0bf', hatch: '#a5a190' } },
    { name: 'Figue', hull: '#513b3b', mark: '#aebd8c', boot: '#28343a', gear: '#ccd3ae', hatch: '#77645f', map: { hull: '#5c4a49', hatch: '#837672' } }] },
  gdansk: { kind: 'gables', sets: [
    { name: 'Ambre', hull: '#33241b', mark: '#c98f3c', boot: '#7a3129', gear: '#d9b877', hatch: '#6d5a48', map: { hull: '#453528', hatch: '#7d6d5d' } },
    { name: 'Baltique', hull: '#466066', mark: '#e9e3d1', boot: '#6e2f28', gear: '#e9e3d1', hatch: '#6f8488', map: { hull: '#526a6f', hatch: '#82908f' } },
    { name: 'Vert-de-gris', hull: '#74b498', mark: '#22342f', boot: '#5a2c28', gear: '#22342f', hatch: '#6a8a7b', map: { hull: '#7ab79b', hatch: '#748d81' } }] },
};
/** La peinture d'une clé (« busan2 ») : { yard, kind, name, hull… }, ou null. */
export function paintInfo(id) {
  const m = /^([a-z_]+)(\d+)$/.exec(id || ''), Y = m && YARD_PAINTS[m[1]], s = Y?.sets[m[2] - 1];
  return s ? { yard: m[1], kind: Y.kind, ...s } : null;
}
/** Les peintures d'un chantier, dans l'ordre : [{ id, name, … }]. */
export const yardPaints = (yard) => (YARD_PAINTS[yard]?.sets || []).map((s, i) => ({ id: `${yard}${i + 1}`, ...s }));
/** La peinture demandée si ce chantier la fait, sinon null (la livrée du modèle). */
export const paintOf = (yard, id) => (paintInfo(id)?.yard === yard ? id : null);
