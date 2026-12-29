// Le conseil maritime (sim/council.js) : la fenêtre du joueur qui y siège, et ses lignes dans les notifications importantes
// (la mesure annoncée ou en cours, pour tout le monde : règle n° 1).
import { MEASURES, MEASURE_IDS, councilMeasure, councilWaits, councilSession, pickMeasure, skipMeasure, canBack } from '../sim/council.js';
import { COUNCIL, ORDER } from '../sim/order.js';
import { VICTORY_INFO } from '../sim/victory.js';
import { h, date, dialog, toast } from './dom.js';
import { restText } from './seaorder.js';
import { showScene, scenesOn, councilScenesOn } from './scenes.js';

// Fenêtre : les trois mesures, ou passer son tour. Fermée sans choisir, elle revient dans un mois. Scènes allumées
// (☰ → Scènes « Conseil maritime ») : l'hémicycle de l'assemblée au-dessus du même texte et des mêmes boutons, puis les
// délégués qui lèvent leur carton quand une mesure est choisie (choix du propriétaire, 2026-12-08 : « une assemblée de gens
// respectables du commerce maritime mondial », pas une fenêtre de texte).
export async function councilDialog(app) {
  const { state } = app, cid = app.ui.activeCompany;
  if (!councilWaits(state, cid)) return;
  const urgent = councilSession(state).urgent; // séance d'urgence : l'ordre est tombé sous 40
  // Votre réputation parfaite tient (tour de l'année) : le soutien du conseil s'ajoute aux trois mesures.
  const ids = canBack(state, cid) ? [...MEASURE_IDS, 'soutien'] : MEASURE_IDS;
  const lasting = restText(state, 1); // une mesure déplace aussi le point neutre du cap moral
  const body = h('div', [
    h('p', urgent
      ? `Le cap moral est tombé sous ${ORDER.low[0]} : le conseil maritime se réunit d'urgence, et votre réputation vous donne sa voix. Choisissez une mesure : annoncée à tous ${COUNCIL.notice} jours avant, elle dure six mois et remonte le cap moral de ${COUNCIL.order} points. Votre séance de l'année ne change pas.`
      : `Votre réputation vous donne la voix du conseil maritime. Choisissez la mesure de l'année : annoncée à tous ${COUNCIL.notice} jours avant, elle dure six mois et remonte le cap moral de ${COUNCIL.order} points.`),
    lasting ? h('p', lasting) : null,
    ...ids.map((id) => h('p', [h('b', MEASURES[id].name), ' : ', h('span', MEASURES[id].text)])),
  ]);
  const buttons = [
    { label: 'Plus tard', value: null, kind: 'ghost' },
    { label: 'Passer mon tour', value: 'skip', kind: 'ghost' },
    ...ids.map((id) => ({ label: MEASURES[id].name, value: id, kind: 'primary' })),
  ];
  const scene = scenesOn() && councilScenesOn();
  const { color, logo } = state.companies[cid] || {};
  // En scène : une ligne d'introduction, les trois mesures en cartes à cliquer (nom, effet en une ligne) ; sous l'image,
  // seulement « Plus tard » et « Passer mon tour ».
  const cards = (close) => h('div', [
    h('p', `Une mesure pour six mois, annoncée à tous ${COUNCIL.notice} jours avant. Le cap moral monte de ${COUNCIL.order} points.`),
    lasting ? h('p', lasting) : null,
    h('div.council-cards', { class: ids.length > 3 ? 'four' : '' }, ids.map((id) => h('button.council-card', { type: 'button', onclick: () => close(id) }, [h('b', MEASURES[id].name), h('span', MEASURES[id].text)]))),
  ]);
  const v = scene
    ? await showScene(app, 'council', { title: urgent ? 'Conseil maritime d\'urgence' : 'Conseil maritime', content: cards, buttons: buttons.slice(0, 2), clickClose: false, color, variant: { view: 'hemicycle', logo } })
    : await dialog({ title: urgent ? 'Conseil maritime d\'urgence' : 'Conseil maritime', body, buttons });
  if (!v) return;
  const notes = []; // les autres joueurs de la partie l'apprennent aussi
  const r = app.act(() => (v === 'skip' ? skipMeasure(state, cid) : pickMeasure(state, cid, v, notes)));
  app.handleNotes(notes.filter((n) => n.company !== cid));
  if (!r?.ok) return;
  if (v === 'skip') { toast(urgent ? 'Pas de mesure d\'urgence du conseil.' : 'Pas de mesure du conseil cette année.', { timeout: 5000 }); return; }
  const m = councilMeasure(state);
  const said = MEASURES[v].self ? `« ${MEASURES[v].name} » jusqu'au ${date(m?.end, true)} : annoncé à tous.` : null;
  if (scene && m) {
    showScene(app, 'council', { title: 'Le conseil vote', color, variant: { view: 'hemicycle', vote: '#3fa66a', logo },
      text: said || `« ${MEASURES[v].name} » : annoncée à tous, en vigueur du ${date(m.start, true)} au ${date(m.end, true)}.` });
  } else toast(said || `Mesure annoncée : « ${MEASURES[v].name} ».`, { timeout: 5000 });
}

// Lignes des notifications importantes : le siège qui attend votre mesure, la mesure annoncée ou en cours.
export function councilAlerts(state, cid, add) {
  if (councilWaits(state, cid)) {
    if (councilSession(state).urgent) add('info', '★', `Le cap moral est tombé sous ${ORDER.low[0]} : le conseil maritime se réunit d'urgence et vous donne sa voix. Choisissez une mesure, ou passez votre tour.`, { council: true }, ['Conseil d\'urgence', 'à vous de choisir']);
    else add('info', '★', 'Vous siégez au conseil maritime : choisissez sa mesure de l\'année, ou passez votre tour.', { council: true }, ['Conseil maritime', 'à vous de choisir']);
  }
  const m = councilMeasure(state);
  if (!m) return;
  const M = MEASURES[m.id];
  if (M.self) { // le soutien du conseil : le vôtre, ou celui d'un concurrent qui tient sa réputation parfaite (règle n° 1)
    const name = state.companies[m.by].name, until = date(m.end, true);
    if (m.by === cid) add('info', '★', `Le conseil vous soutient jusqu'au ${until} : votre réputation compte ${COUNCIL.backBoost} points de plus pour tenir « ${VICTORY_INFO.reputation.name} » (jamais plus de 100).`, null, ['Le conseil vous soutient', `jusqu'au ${until}`]);
    else add('watch', '★', `Le conseil maritime soutient ${name} jusqu'au ${until} : sa réputation compte ${COUNCIL.backBoost} points de plus pour tenir « ${VICTORY_INFO.reputation.name} ».`, null, ['Conseil maritime', `soutient ${name} · jusqu'au ${until}`]);
    return;
  }
  if (state.t < m.start) add('watch', '★', `Conseil maritime : « ${M.name} » du ${date(m.start, true)} au ${date(m.end, true)}. ${M.text}`, null, ['Conseil maritime', `${M.name} · dès le ${date(m.start, true)}`]);
  else add('watch', '★', `Conseil maritime : « ${M.name} » jusqu'au ${date(m.end, true)}. ${M.text}`, null, ['Conseil maritime', `${M.name} · jusqu'au ${date(m.end, true)}`]);
}
