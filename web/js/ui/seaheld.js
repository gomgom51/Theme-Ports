// Survol du classement (en bas à gauche) : les régions que tient la compagnie survolée (« Seul maître à bord »,
// sim/seas.js ; demande du propriétaire, 2026-12-17). La carte ne peint plus que ses régions, à sa couleur (ui/seamap.js,
// MapView.setSeaFocus), et une petite carte au-dessus du classement les compte et les nomme, même cachées sous le
// classement ou hors de l'écran. HELD.delay : le temps de survol avant d'allumer, pour que la carte ne clignote pas
// quand la souris ne fait que passer sur le classement.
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
  const show = (co) => {
    shown = co;
    app.map.setSeaFocus(co);
    const s = app.state, c = co == null ? null : s?.companies[co];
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
    const row = e.target.closest('.standings-row, .standings-level');
    if (row) want(row.dataset.co != null ? +row.dataset.co : null); // entre deux colonnes : rien ne change
  });
  const off = () => { clearTimeout(timer); if (shown != null) show(null); };
  rank.addEventListener('mouseleave', off);
  rank.addEventListener('click', off); // le classement s'ouvre : il dit tout
}
