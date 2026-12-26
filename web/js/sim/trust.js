// Confiance face aux concurrents (règle dans core.js, TRUST) : la cible, la fiabilité face au marché et le rapport
// de confiance du trimestre. Module à part : core.js ne doit pas importer d'autres modules de sim/ (docs/code-health.md),
// et les bonus de cible (flotte récente, contrats d'avenir : sim/tech.js, refonte des navires neufs) se branchent ici.
import { TRUST, ON_TIME, BACK_TO_TARGET, changeTrust, answerDoubt, standing, trustCap, deedBonus } from './core.js';
import { techTrustBonuses } from './tech.js';
import { showTrustBonus } from './boatshow.js';

const reliability = (company) => (company.rel?.d >= 1 ? Math.max(0, 1 - company.rel.s / company.rel.d) : null);
// Fiabilité du marché : moyenne de toutes les compagnies en activité, pesée par leurs livraisons.
function marketReliability(state) {
  let d = 0, w = 0;
  for (const c of state.companies) {
    const r = c.bankrupt ? null : reliability(c);
    if (r != null) { d += c.rel.d; w += c.rel.d * r; }
  }
  return d ? w / d : null;
}
// Votre fiabilité face au marché, en points de cible (null : pas encore de livraison à comparer).
function rivalsGap(state, company, m = marketReliability(state)) {
  const r = reliability(company);
  return r != null && m != null ? TRUST.rivals * (r - m) * company.rel.d / (company.rel.d + TRUST.prior) : null;
}
// Bonus de cible : chaque ligne { src, value } relève la cible et s'affiche telle quelle dans le Guide et le rapport
// trimestriel. Navires neufs (sim/tech.js : flotte récente, contrats d'avenir), puis les hauts faits : chacun des cinq
// premiers relève le plafond d'un point (core.js) et la cible de TRUST.deed, sinon la confiance n'atteint jamais ces
// points-là (parties ciblées du 2026-12-07 : vertu 100, confiance arrêtée vers 84 à 90, aucune victoire de réputation).
function trustTargetBonuses(state, company) {
  const out = techTrustBonuses(state, company), deeds = deedBonus(company);
  if (deeds) out.push({ src: 'hauts faits', value: TRUST.deed * deeds });
  const show = showTrustBonus(state, company); // Pavillon d'honneur du salon naval de l'année (sim/boatshow.js)
  if (show) out.push({ src: 'Pavillon d\'honneur', value: show });
  return out;
}
// La cible et ses parts, pour la simulation et pour l'écran (mêmes chiffres).
export function trustTarget(state, company) {
  const gap = rivalsGap(state, company), rivals = gap ?? 0;
  const bonuses = trustTargetBonuses(state, company);
  const raw = TRUST.base + rivals + bonuses.reduce((s, b) => s + b.value, 0);
  return { base: TRUST.base, rivals, known: gap != null, bonuses, value: Math.max(TRUST.floor, Math.min(trustCap(company) + TRUST.overshoot, raw)) };
}
// Rapport du trimestre (idée du propriétaire) : pour chaque compagnie, la confiance et sa variation, la fiabilité face
// au marché, le chargeur qui lui a confié le plus de livraisons à l'heure, puis la vertu, sa variation et la cause qui
// a le plus pesé (l'image dans la presse : publique, comme la confiance).
export function closeTrustQuarter(state) {
  const m = marketReliability(state);
  const rows = state.companies.filter((c) => !c.bankrupt).map((c) => {
    const q = c.trustQ, T = trustTarget(state, c);
    const best = Object.entries(q.byClient).sort((a, b) => b[1] - a[1])[0] || null;
    const causes = Object.entries(q.vBy || {}).filter(([, v]) => Math.abs(v) >= 0.05).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), cause = causes[0] || null, vDelta = c.virtue - (q.vStart ?? c.virtue);
    return { id: c.id, trust: c.confidence, delta: c.confidence - q.start, vsMarket: rivalsGap(state, c, m),
      target: { base: T.base, rivals: T.rivals, bonuses: T.bonuses, value: T.value }, // la cible et ses parts, figées à la clôture
      onTime: q.onTime, late: q.late, best: best ? best[0] : null, bestN: best ? best[1] : 0,
      virtue: c.virtue, vDelta, vPay: Math.round(q.vPay || 0), vCause: cause ? { src: cause[0], v: cause[1] } : null,
      vWhy: causes.find(([, v]) => Math.sign(v) === Math.sign(vDelta))?.[0] || null }; // la cause qui va dans le sens du trimestre (lettre, sim/letter.js)
  });
  for (const c of state.companies) c.trustQ = { start: c.confidence, vStart: c.virtue, onTime: 0, late: 0, byClient: {}, vBy: {}, vPay: 0 };
  state.trustReport = { t: state.t, rows };
  return state.trustReport;
}
// Livraison à l'heure : un pas vers la cible (vers le bas aussi, si les concurrents font mieux que vous).
export function onTimeTrust(state, company) {
  const d = TRUST.step * (trustTarget(state, company).value - standing(company).confidence);
  changeTrust(company, d, d >= 0 ? ON_TIME : BACK_TO_TARGET); // au-dessus de la cible (appel d'offres, concurrents meilleurs), elle redescend
  answerDoubt(company);
}
