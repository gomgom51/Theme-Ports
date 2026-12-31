// La cargaison confidentielle du Conseil maritime, portée ailleurs (sim/trident/elsewhere.js) : la fenêtre de l'intermédiaire, sur le quai,
// une fois la cargaison signée (tout ce qu'on gagne et tout ce qu'on perd, avant de choisir) ; et la lettre de Grace, quelques jours après.
import { portName } from '../sim/core.js';
import { councilGain } from '../sim/trident/mandate.js';
import { elsewhereOffer, sailElsewhere } from '../sim/trident/elsewhere.js';
import { advisorPortrait } from './advisors.js';
import { dialog, h, money, num, numMax1 } from './dom.js';
import { gangHead } from './mafia.js';
import { pirateReason } from './panel-ship-kit.js';
import { routeChip } from './route.js';
import { but, pro, reasonsEl } from './tile.js';

// Rend true quand le navire change de cap.
export async function elsewhereDialog(app, ship) {
  const { state, ctx } = app, o = elsewhereOffer(state, ctx, ship);
  if (!o) return false;
  const company = state.companies[ship.owner], c = o.contract, town = portName(o.port), gain = councilGain(company, 0, true).trust;
  const card = (cls, title, road, list) => h('div.card', { class: cls }, [h('div.card-main', [h('div.card-title', title), road, reasonsEl(list, 9)])]);
  const v = await dialog({
    title: 'Quelqu\'un attend sur le quai', cls: 'tri-crate', dark: true, shake: false,
    body: h('div', [
      gangHead(company, o.port),
      h('p.quay-word', '« Le patron est au courant… J\'ai pensé que ça vous intéresserait… »'),
      h('p', 'On a vu le sceau du Conseil. Il ne demande pas ce qu\'il y a dedans.'),
      h('div.tri-two', [
        card('', 'Au Conseil', routeChip(c.to, { deadline: c.deadline }), [pro(money(c.pay)), pro(`🤝 +${numMax1(gain)}, à l'heure`)]),
        card('dark-deal', 'À son patron', routeChip(o.port, { deadline: o.deadline }), [pro(money(o.pay)), o.more ? pro('Une étoile de plus auprès de ce gang') : null,
          but(`🤝 −${num(o.trust)}`), but('Les contrats du Conseil s\'arrêtent'), but('Plus jamais de cargaison confidentielle'), pirateReason(app, { ...ship, cargo: null, plan: null }, o.plan)].filter(Boolean)),
      ]),
    ]),
    buttons: [{ label: `Mettre le cap sur ${town}`, value: true, kind: 'danger' }, { label: 'Livrer au Conseil', value: null, kind: 'primary' }],
  });
  if (!v) return false;
  const r = app.act(() => sailElsewhere(state, ctx, ship.id), { sound: 'crates' });
  if (r?.ok) app.toast(`Le ${ship.name} partira pour ${town}.`);
  return !!r?.ok;
}

// Rien d'autre que ses deux phrases : elle ne reproche rien.
export const graceLetter = (n) => dialog({
  title: 'Une lettre de Grace', cls: 'grace-letter', shake: false,
  body: h('div.grace-note', [advisorPortrait('grace', 132), h('div', [h('p', n.text), h('p.grace-sign', 'Grace')])]),
  buttons: [{ label: 'Fermer', value: null, kind: 'shut' }],
});
