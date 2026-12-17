// Survol du classement (en bas à gauche) : les régions de « Seul maître à bord » (sim/seas.js ; choix du propriétaire,
// 2026-12-17). Partout dans le classement, la carte montre toutes les régions, chacune à la couleur de son maître ; sur
// le nom ou l'emblème d'une compagnie, seulement les siennes (ui/seamap.js, MapView.setSeaFocus), et une petite carte
// au-dessus du classement les compte et les nomme, même cachées sous le classement ou hors de l'écran. HELD.delay : le
// temps de survol avant d'allumer, pour que la carte ne clignote pas quand la souris ne fait que passer.
import { h } from './dom.js';
import { logoBadge } from './logos.js';
import { localRect } from './scale.js';
import { REGIONS, regionAt, regionsOn } from '../sim/regions.js';
import { VICTORY } from '../sim/victory.js';

const HELD = { delay: 250, gap: 8 };

export function initSeaHeld(app) {
  const rank = document.getElementById('standings');
  const card = h('div.sea-held', { 'data-vic': 'domination', hidden: true });
  document.body.append(card);
  let timer = null, shown = null;
  // co : indice d'une compagnie, 'all' (toutes les régions, sans petite carte) ou null (rien).
  const show = (co) => {
    shown = co;
    app.map.setSeaFocus(co);
    const s = app.state, c = typeof co === 'number' ? s?.companies[co] : null;
    if (!c) { card.hidden = true; return; }
    const held = (s.seaRulers || []).map((r, i) => (r === co ? regionAt(i) : null)).filter(Boolean), n = held.length;
    card.replaceChildren(
      h('div.sea-held-head', [h('span', { html: logoBadge(c.logo, c.color, 20) }), h('b', c.name)]),
      h('div.sea-held-count', !n ? '🚩 Aucune région tenue'
        : n > 1 ? `🚩 ${n} régions sur ${REGIONS.length} · il en faut ${VICTORY.domRegions}`
          : `🚩 ${n} région sur ${REGIONS.length} · il en faut ${VICTORY.domRegions}`),
      n ? h('div.sea-held-list', held.map((r) => h('span', r.name))) : null,
    );
    card.hidden = false;
    const r = localRect(rank);
    card.style.left = `${r.left}px`;
    card.style.top = `${r.top - localRect(card).height - HELD.gap}px`;
  };
  const want = (co) => {
    clearTimeout(timer);
    if (co !== shown) timer = setTimeout(() => show(co), HELD.delay);
  };
  rank.addEventListener('mouseover', (e) => {
    if (!app.state || !regionsOn(app.state)) return;
    const who = e.target.closest('.standings-name, .standings-logo')?.closest('.standings-row');
    want(who ? +who.dataset.co : 'all');
  });
  const off = () => { clearTimeout(timer); if (shown != null) show(null); };
  rank.addEventListener('mouseleave', off);
  rank.addEventListener('click', off); // le classement s'ouvre : il dit tout
}
