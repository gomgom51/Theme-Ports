// Où sont passés les onglets fusionnés (tri des écrans, choix du propriétaire du 2026-12-22 : « Do all 17 lines »). Un lien
// peut nommer une partie de page comme il nommait un onglet : place() rend le panneau, l'onglet, la partie à montrer
// (`focus` : la classe où défiler) et le repli à ouvrir (`fold`, ui/dom.js). app.open (main.js) y passe chaque ouverture :
// un nom inconnu n'y change rien. Une page qui absorbe un onglet ajoute sa ligne ici.
import { setFold } from './dom.js';

const PLACES = {
  victory: {
    course: { tab: null, focus: 'victories' },
    classement: { tab: null, focus: 'sale-box rank-list' }, // la compagnie en difficulté à vendre (ui/rivals.js), au-dessus de la course quand il y en a une
    'hauts-faits': { tab: null, focus: 'deeds-head' },
    records: { tab: null, focus: 'records-head' },
    mefaits: { tab: null, focus: 'misdeeds-head' },
  },
  office: {
    resultats: { tab: 'finances', focus: 'accounts-head' },
    chargeurs: { tab: 'compagnie', focus: 'shippers-head' },
    reputation: { tab: 'compagnie', focus: 'rep-guide', fold: 'comprendre-notes' },
    assurance: { tab: 'finances', focus: 'insurance', fold: 'assurance' },
    rapport: { tab: 'compagnie', focus: 'trust-report', fold: 'rapport-trimestre' },
  },
  broker: { vendre: { type: 'fleet', tab: 'gains' } },
  markets: { indices: { tab: null, focus: 'market-charts', fold: 'courbes-marche' } },
  news: { archives: { tab: null, focus: 'news-archives', fold: 'archives' } },
  ship: { escale: { tab: 'journal' } },
};

export function place(type, tab, focus = null) {
  const P = PLACES[type]?.[tab];
  if (!P) return { type, tab, focus };
  if (P.fold) setFold(P.fold, true);
  return { type: P.type ?? type, tab: P.tab, focus: focus ?? P.focus ?? null };
}
