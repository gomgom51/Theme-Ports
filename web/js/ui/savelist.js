// Les sauvegardes à l'écran (choix du propriétaire, 2026-12-07 : le joueur nomme ses sauvegardes, dix emplacements) :
// la boîte Sauvegarder du menu ☰ et les listes Charger (menu ☰ et écran d'accueil). Chaque ligne montre le nom, la
// date de jeu et les compagnies, pour ne pas écraser une partie par mégarde. Le nom et les compagnies sont le texte
// du joueur, jamais traduits (data-no-tr) ; le nom d'emplacement des sauvegardes d'avant les noms, si.
import { h, dialog, confirmBox } from './dom.js';
import { listSaves, deleteSave, MANUAL, NAME_MAX, slotLabel, suggestName, suggestSlot } from './save.js';
import { registerNames } from '../i18n.js';

// Les noms des sauvegardes restent tels quels même au milieu d'une phrase (jetons du traducteur, comme les navires) ;
// une sauvegarde d'avant les noms est désignée par son emplacement.
const remember = (names) => registerNames(names.filter(Boolean));
const replaceTitle = (slot, m) => (m.name ? `Remplacer « ${m.name} »` : `Remplacer l'emplacement ${slot}`);
const replaceAsk = (slot, m) => (m.name ? `Remplacer « ${m.name} » ?` : `Remplacer l'emplacement ${slot} ?`);
const deleteAsk = (slot, m) => (m.name ? `Supprimer « ${m.name} » ?` : `Supprimer l'emplacement ${slot} ?`);
const nameEl = (slot, m) => h('b.save-name', { 'data-no-tr': m?.name ? true : null }, slotLabel(slot, m));
const whoEl = (m) => h('span.small.muted.save-who', { 'data-no-tr': true }, m.companies);

// Boîte Sauvegarder : le nom (proposé : celui de la dernière sauvegarde de cette partie, sinon la compagnie), puis un
// clic sur l'emplacement ; Entrée enregistre dans l'emplacement marqué (suggestSlot). Écraser une autre partie
// demande confirmation. Rend { slot, name }, ou null.
export function savePicker(state) {
  const saves = listSaves();
  remember(saves.map((s) => s.meta.name));
  const metaOf = (slot) => saves.find((s) => s.slot === slot)?.meta;
  const mark = suggestSlot(state, saves);
  return dialog({
    title: 'Sauvegarder',
    cls: 'save-dialog',
    buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }],
    body: (close) => {
      const input = h('input.input', { value: suggestName(state, saves), maxlength: NAME_MAX, 'aria-label': 'Nom de la sauvegarde', 'data-no-tr': true });
      const pick = async (slot) => {
        const m = metaOf(slot);
        if (m && m.seed !== state.seed && !(await confirmBox(replaceAsk(slot, m), 'Cet emplacement garde une autre partie : elle sera perdue.', 'Remplacer'))) return;
        const name = input.value.trim() || suggestName(state, saves) || null;
        remember([name]);
        close({ slot, name });
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); pick(mark); } });
      setTimeout(() => { input.focus(); input.select(); }, 30);
      return h('div.save-pick', [
        h('label.field-label', 'Nom de la sauvegarde'),
        input,
        h('div.small.muted.save-hint', 'Cliquez sur un emplacement (Entrée : celui qui est marqué).'),
        h('div.save-list', MANUAL.map((slot) => {
          const m = metaOf(slot);
          return h('button.save-row', { type: 'button', class: slot === mark ? 'marked' : null, title: m ? replaceTitle(slot, m) : 'Enregistrer ici', onclick: () => pick(slot) }, [
            h('span.save-no', slot),
            m ? h('span.save-main', [nameEl(slot, m), whoEl(m)]) : h('span.save-main.muted', 'Emplacement libre'),
            m ? h('span.small.save-date', m.date) : null,
          ]);
        })),
      ]);
    },
  });
}

// Liste Charger : toutes les sauvegardes (automatique, issues définitives, puis les dix du joueur) ; celles du joueur
// ont une ✕ pour libérer leur emplacement, après confirmation. onEmpty : la dernière vient d'être supprimée.
export function loadList(onPick, { onEmpty = null } = {}) {
  const box = h('div.save-list');
  const draw = () => {
    const saves = listSaves();
    remember(saves.map((s) => s.meta.name));
    if (!saves.length && onEmpty) { onEmpty(); return; }
    box.replaceChildren(...(saves.length ? saves.map(({ slot, meta: m }) => h('div.save-line', [
      h('button.save-row', { type: 'button', onclick: () => onPick(slot) }, [h('span.save-main', [nameEl(slot, m), whoEl(m)]), h('span.small.save-date', m.date)]),
      MANUAL.includes(slot) ? h('button.save-del', {
        type: 'button', title: 'Supprimer cette sauvegarde', 'aria-label': 'Supprimer cette sauvegarde',
        onclick: async () => { if (await confirmBox(deleteAsk(slot, m), 'Elle ne pourra pas être récupérée.', 'Supprimer')) { deleteSave(slot); draw(); } },
      }, '✕') : h('span.save-del-gap'), // la date reste alignée sur les lignes qui ont une croix
    ])) : [h('p.muted', 'Aucune sauvegarde.')]));
  };
  draw();
  return box;
}
