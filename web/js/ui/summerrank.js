// Le classement du défi de l'été (ui/challenge.js, doc 19) : le compte de chaque compagnie selon le jeu, sa place, et la liste que montrent
// la carte du soir et l'édition spéciale (ui/specialedition.js). Dans la fenêtre de l'été, le classement est une course : ui/summerstage.js.
import { TRIDENT_GAMES } from '../data/trident.js';
import { namesOf, tridentRows } from '../sim/trident.js';
import { h, money, num, tonnes } from './dom.js';
import { badge, signed } from './summerkit.js';
import { SUMMER } from './summergames.js';

// Le compte d'une compagnie, selon le jeu. mine : le joueur (une promesse scellée ne se dit qu'à lui avant le 31 août).
export function score(now, r, mine) {
  if (SUMMER[now.game]) return SUMMER[now.game].score(r, now);
  if (now.game === 'ninety') return `${r.v} pays`;
  if (now.game === 'ten') return r.v > 1 ? `${r.v} drapeaux debout` : r.v ? '1 drapeau debout' : 'Aucun drapeau debout';
  if (now.game === 'granary') return tonnes(r.qty); // qty : une soirée d'une ancienne partie compte encore des voyages dans v
  if (now.game === 'crate') return r.ok ? 'Caisse trouvée' : r.v > 1 ? `${r.v} ports fouillés` : r.v ? '1 port fouillé' : 'Aucun port fouillé';
  if (now.game === 'promise') return now.closed || mine ? `+${r.v} %` : 'Enveloppe scellée';
  return r.gone ? 'Navire vendu ou perdu' : signed(r.v);
}
export const detail = (now, r) => (SUMMER[now.game] ? SUMMER[now.game].detail(now, r) : !now.closed && (now.game === 'ten' || now.game === 'crate' && !now.data.found) ? `${r.left} en réserve` : now.game === 'promise' && now.closed ? (r.ok ? `tenue : ${money(r.got)}` : `rompue : ${money(r.got)} sur ${money(r.need)}`)
  : now.game === 'makeover' && !r.gone ? `état ${num(r.condition)} %` : null);
// Une place se mérite : rien fait encore, des ports fouillés sans la caisse ou une promesse rompue ne classent personne.
export const ranked = (now, r) => SUMMER[now.game]?.ranked ? SUMMER[now.game].ranked(r) : r.ok || (now.game === 'makeover' ? !r.gone : now.game === 'pairs' || (now.game !== 'crate' && now.game !== 'promise' && r.v > 0));
// Une ligne, une compagnie ; ou une équipe (pairs.js) : r.all.
export const has = (r, cid) => r.cid === cid || !!r.all?.includes(cid);
// Ce qui se dit d'une compagnie qui n'est pas au classement.
export const absent = (now) => SUMMER[now.game]?.absent || (now.game === 'promise' ? 'Rien de scellé' : now.game === 'ninety' ? 'Pas de navire choisi' : now.game === 'makeover' ? 'Pas de navire' : 'Rien encore');
export function rankingEl(state, now, cid) {
  const rows = tridentRows(state, now), out = state.companies.filter((c) => !c.bankrupt && !rows.some((r) => has(r, c.id)));
  const line = (ids, place, text, more, cls = '') => h('div.tri-rank', { class: `${ids.includes(cid) ? 'me' : ''} ${cls}` }, [h('span.tri-place', place), h('span.tri-badges', ids.map((id) => badge(state.companies[id]))), h('span.tri-co', { 'data-no-tr': '', title: namesOf(state, ids) }, namesOf(state, ids)), h('span.tri-val', [h('b', text), more ? h('small', more) : null])]);
  const hidden = now.game === 'promise' && !now.closed; // les enveloppes : pas d'ordre avant qu'elles s'ouvrent
  return h('div.tri-ranks', { title: TRIDENT_GAMES[now.game].tie || null }, [
    ...rows.map((r, i) => line(r.all || [r.cid], hidden ? '✉' : ranked(now, r) ? String(i + 1) : '–', score(now, r, r.cid === cid), detail(now, r), now.closed && now.won?.cid === r.cid ? 'win' : '')),
    ...out.map((c) => line([c.id], '–', absent(now), null, 'off')),
  ]);
}
// La place d'une compagnie : 1 et plus, ou null si elle n'est pas au classement ou si rien ne se dit encore.
export const placeOf = (state, now, cid) => { if (now.game === 'promise' && !now.closed) return null; const i = tridentRows(state, now).findIndex((r) => has(r, cid) && ranked(now, r)); return i < 0 ? null : i + 1; };
