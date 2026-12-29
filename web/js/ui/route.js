// Destination et dates d'un trajet, bien en vue (et non perdues au milieu d'une phrase) :
// « → [drapeau] Lagos · arrivée le 13 févr. · livraison avant le 20 févr. ».
import { PORTS, FLAGS } from '../data/ports.js';
import { portName } from '../sim/core.js';
import { h, date } from './dom.js';
import { flagEl } from './flags.js';

// eta : arrivée (prévue ou estimée) ; deadline : date limite du contrat ; late : en retard probable.
// dueTitle : ce que dit la date limite au survol (l'avance).
// estimate : l'arrivée est une estimation (« arrivée ≈ ») ; from : port de départ, écrit avant la flèche.
export function routeChip(to, { from = null, eta = null, deadline = null, late = false, estimate = false, compact = false, dueTitle = null } = {}) {
  const P = PORTS[to], F = from != null ? PORTS[from] : null;
  if (!P) return null;
  const start = F ? [flagEl(F.flag, FLAGS[F.flag]?.name || ''), ' ', h('b', portName(from)), ' → '] : ['→ '];
  return h('div.route-chip', { class: compact ? 'compact' : '' }, [
    h('span.route-dest', [...start, flagEl(P.flag, FLAGS[P.flag]?.name || ''), ' ', h('b', portName(to))]),
    eta != null ? h('span.route-eta', [h('span', estimate ? 'arrivée ≈' : 'arrivée le'), ' ', h('b', date(eta, true))]) : null,
    deadline != null ? h('span.route-due', { class: late ? 'late' : '', title: dueTitle }, [h('span', 'livraison avant le'), ' ', h('b', date(deadline, true))]) : null,
  ]);
}
