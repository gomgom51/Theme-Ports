// Les récifs de corail (choix du propriétaire, 2026-12-23 : « both rules on reefs sound great »). Le contour (poly) est
// celui que la carte dessine (ui/mapreefs.js) et que la simulation lit (sim/reefs.js, sim/routing.js). lon, lat : où son
// signe se pose de préférence ; port : le port voisin qui appelle à l'aide quand le récif est abîmé ; open : un chenal
// profond le traverse, tous les navires y passent (la mer Rouge : il n'y a pas d'autre chemin).
export const REEFS = [
  { id: 'mer_rouge', name: 'Récifs de la mer Rouge', port: 'djeddah', open: true, lon: 38.4, lat: 20.0, poly: [[33.6, 27.9], [34.9, 28.1], [35.9, 27.2], [36.9, 25.8], [37.8, 24.2], [39.0, 22.2], [39.6, 20.6], [40.9, 19.2], [42.2, 17.0], [42.7, 15.8], [41.6, 14.9], [39.9, 15.6], [38.6, 17.6], [37.4, 19.4], [36.9, 21.6], [35.4, 24.0], [34.0, 26.0]] },
  { id: 'barriere', name: 'Grande Barrière de corail', port: 'sydney', lon: 149.2, lat: -16.4, poly: [[142.4, -9.6], [144.8, -9.6], [146.0, -12.0], [147.0, -14.4], [148.6, -16.2], [151.2, -18.0], [153.6, -20.4], [154.4, -22.6], [153.6, -25.0], [151.6, -24.4], [150.0, -22.4], [148.4, -20.8], [146.2, -19.4], [145.4, -17.2], [144.9, -15.0], [143.2, -13.6], [142.6, -11.6]] },
  { id: 'bahamas', name: 'Récifs des Bahamas', port: 'houston', lon: -73.6, lat: 25.6, poly: [[-79.1, 24.2], [-79.2, 26.2], [-78.7, 27.7], [-77.6, 27.8], [-75.2, 25.6], [-73.0, 23.2], [-72.6, 21.2], [-74.6, 20.8], [-77.2, 22.0], [-78.8, 22.9]] },
  { id: 'belize', name: 'Récif maya', port: 'veracruz', lon: -84.6, lat: 17.4, poly: [[-88.8, 15.7], [-88.5, 18.4], [-87.6, 21.4], [-86.4, 21.9], [-85.6, 20.2], [-85.8, 17.8], [-86.2, 15.9]] },
  { id: 'maldives', name: 'Récifs des Maldives', port: 'colombo', lon: 73.0, lat: 3.4, poly: [[71.9, 13.6], [73.1, 13.2], [73.9, 11.0], [73.7, 8.8], [74.3, 6.4], [74.5, 3.0], [74.1, -0.2], [73.4, -2.4], [72.5, -1.4], [72.1, 1.6], [71.7, 5.0], [72.1, 8.0], [71.3, 10.6]] },
  { id: 'triangle', name: 'Triangle de corail', port: 'jakarta', lon: 126.6, lat: -5.4, poly: [[119.4, -6.2], [121.0, -8.0], [124.6, -7.4], [128.4, -7.2], [131.6, -5.6], [132.0, -2.8], [130.0, -1.4], [127.4, -2.8], [124.2, -4.6], [121.4, -5.0]] },
];

//  draft : au-delà de ce tirant d'eau (m), un navire contourne les récifs
//  years : un récif abîmé reste gris pendant ce temps ; heal : replanté, il retrouve ses couleurs en autant de jours
//  pay, payVirtue : replanter en payant ($), et la vertu gagnée ; par la mer, celle d'une aide d'urgence (sim/dark.js CHARITY)
//  call : jours pendant lesquels sa carte d'opportunité se montre (ensuite : le signe du récif, sur la carte)
//  perDay : chance par jour que le monde en abîme un, passés les six mois de mémoire (sim/events.js) : environ tous les
//  trois ans ; heat : part des vagues de chaleur (sinon un pétrolier étranger)
//  ai : une compagnie de l'ordinateur qui tient à sa vertu paie si elle a `cash` fois le prix, avec cette chance par jour
export const REEF = {
  draft: 12, years: 2, heal: 180, pay: 4e6, payVirtue: 8, call: 35, perDay: 1 / 915, heat: 0.6,
  ai: { cash: 4, perDay: 1 / 45 },
};
