// Le prix du grain dans les trois ports du grenier vide (choix du propriétaire, 2026-12-30 : « grain sold here at a very low fixed
// price for the challenge limited amount of time, so it only covers the ship's costs »). Aider ne rapporte rien et ne coûte rien.
// Un seul prix à la tonne pour tous ne couvrirait les frais de personne : un voyage coûte de 3 à 90 $ la tonne selon la taille du
// navire et la distance. Le prix est donc convenu au départ, pour cette cargaison : le grain payé, la manutention, et le voyage à
// l'allure de service (actions.grainDeal). Il ne bouge plus jusqu'à la vente ; les écrans le montrent avant d'acheter.
import { live } from './kit.js';

// Vendre cette marchandise dans ce port remplit-il le grenier ? (l'écran met 🔱 à côté)
export const feedsGranary = (state, port, good) => good === 'cereales' && !!live(state, 'granary')?.data.ports.includes(port);
// Le prix convenu pour cette cargaison dans ce port, $/t, ou null (le cours). market : ce que paierait le cours. Arrivé après le
// 31 août, le prix convenu reste dû, sauf si le cours paie mieux. Parti avant le 1er juin : rien de convenu, le cours.
export function agreedPrice(state, cargo, port, market) {
  const F = cargo?.fixed;
  return F?.port === port && (feedsGranary(state, port, cargo.good) || F.unit > market) ? F.unit : null;
}
