// « Viktor connaît quelqu'un… » (prix de Viktor, sim/trident/prizes.js) : la prochaine amende, détention ou saisie est effacée,
// une fois. company.favour : null, ou { t }. Lu là où une punition tombe : fouille d'un colis ou d'une cargaison noire
// (sim/cover.js hushUp), amende d'embargo (sim/shady.js checkSanctions), détention et amendes d'arrivée (game.arrive).
import { portName, shipLog } from '../core.js';

export const favourReady = (company) => !!company?.favour;
// what : 'cargo' (la marchandise trouvée est perdue, rien d'autre), 'fine' ou 'detention'. Rend true si c'est effacé.
export function spare(state, company, ship, what, port = null) {
  if (!favourReady(company)) return false;
  company.favour = null;
  const where = port ? portName(port) : 'En mer';
  const text = what === 'cargo' ? `${where} : la douane avait trouvé la marchandise du ${ship.name}. Un ami de Viktor a passé un appel : ni amende, ni dossier. Seule la marchandise est perdue.`
    : what === 'detention' ? `${where} : les inspecteurs allaient retenir le ${ship.name}. Un ami de Viktor a passé un appel : il repart, sans amende.`
      : `${where} : une amende attendait le ${ship.name}. Un ami de Viktor a passé un appel : effacée.`;
  shipLog(state, ship, `Effacé par un ami de Viktor (${where})`);
  if (company.human) (state.queuedNotes ??= []).push({ kind: 'trident', step: 'favour', company: company.id, text });
  return true;
}
