// Les commandes de peinture de la carte (ui/mapheading.js), telles que le travailleur de fond les reçoit
// (ui/mapship-worker.js) : un navire et sa lumière, un sillage (ui/shiprender.js), ou l'effet d'un nom (ui/eggpaint.js).
import { renderShip, renderWake } from './shiprender.js';
import { paintCoat, paintTrail } from './eggpaint.js';

const strip = ({ a0, wd, fps, ...part }) => ({ parts: [part], a0, wd, fps });
/** { kind: 'ship' | 'wake' | 'coat' | 'trail', … } → { parts : images { w, h, data }, …repères }. */
export function paintJob(job) {
  if (job.kind === 'wake') return strip(renderWake(job));
  if (job.kind === 'trail') return strip(paintTrail(job));
  if (job.kind === 'coat') return paintCoat(job);
  const { ship, neon, ...marks } = renderShip(job);
  return { parts: [ship, neon], ...marks };
}
