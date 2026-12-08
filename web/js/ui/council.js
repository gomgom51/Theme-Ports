// Le conseil maritime (sim/council.js) : la fenêtre du joueur qui y siège, et ses lignes dans les notifications importantes
// (la mesure annoncée ou en cours, pour tout le monde : règle n° 1).
import { MEASURES, MEASURE_IDS, councilMeasure, councilWaits, pickMeasure, skipMeasure } from '../sim/council.js';
import { COUNCIL } from '../sim/order.js';
import { h, date, dialog, toast } from './dom.js';

// Fenêtre : les trois mesures, ou passer son tour. Fermée sans choisir, elle revient dans un mois.
export async function councilDialog(app) {
  const { state } = app, cid = app.ui.activeCompany;
  if (!councilWaits(state, cid)) return;
  const v = await dialog({
    title: 'Conseil maritime',
    body: h('div', [
      h('p', `Votre réputation vous donne la voix du conseil maritime. Choisissez la mesure de l'année : annoncée à tous ${COUNCIL.notice} jours avant, elle dure six mois et remonte l'ordre des mers de ${COUNCIL.order} points.`),
      ...MEASURE_IDS.map((id) => h('p', [h('b', MEASURES[id].name), ' : ', h('span', MEASURES[id].text)])),
    ]),
    buttons: [
      { label: 'Plus tard', value: null, kind: 'ghost' },
      { label: 'Passer mon tour', value: 'skip', kind: 'ghost' },
      ...MEASURE_IDS.map((id) => ({ label: MEASURES[id].name, value: id, kind: 'primary' })),
    ],
  });
  if (!v) return;
  const notes = []; // les autres joueurs de la partie l'apprennent aussi
  const r = app.act(() => (v === 'skip' ? skipMeasure(state, cid) : pickMeasure(state, cid, v, notes)));
  app.handleNotes(notes.filter((n) => n.company !== cid));
  if (r?.ok) toast(v === 'skip' ? 'Pas de mesure du conseil cette année.' : `Mesure annoncée : « ${MEASURES[v].name} ».`, { timeout: 5000 });
}

// Lignes des notifications importantes : le siège qui attend votre mesure, la mesure annoncée ou en cours.
export function councilAlerts(state, cid, add) {
  if (councilWaits(state, cid)) add('info', '★', 'Vous siégez au conseil maritime : choisissez sa mesure de l\'année, ou passez votre tour.', { council: true }, ['Conseil maritime', 'à vous de choisir']);
  const m = councilMeasure(state);
  if (!m) return;
  const M = MEASURES[m.id];
  if (state.t < m.start) add('watch', '★', `Conseil maritime : « ${M.name} » du ${date(m.start, true)} au ${date(m.end, true)}. ${M.text}`, null, ['Conseil maritime', `${M.name} · dès le ${date(m.start, true)}`]);
  else add('watch', '★', `Conseil maritime : « ${M.name} » jusqu'au ${date(m.end, true)}. ${M.text}`, null, ['Conseil maritime', `${M.name} · jusqu'au ${date(m.end, true)}`]);
}
