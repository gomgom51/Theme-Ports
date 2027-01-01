// L'appel à Max Mako (sim/maxcall.js) dans la fenêtre d'achat d'une cargaison et dans celle d'un prix instable : une touche qui
// fait payer, puis son visage et sa réponse à la place du « ±N % ». Max parle comme partout (docs/lore/advisors.md) : fort, court,
// « capitaine », le prix et ce qui peut mal tourner ; jamais ce qu'il faut acheter. Son nom en entier : « Max » seul, dans cette
// fenêtre, veut déjà dire « maximum » (« Max, voyage payé »).
import { MAX_CALL, callFee, maxCallFor, ringMax } from '../sim/maxcall.js';
import { priceSwing } from '../sim/trade.js';
import { portName } from '../sim/core.js';
import { h, money, numMax1, pctOf, payText } from './dom.js';
import { advisorPortrait } from './advisors.js';

// Une variation de cours, signée : « +5,4 % », « −0,6 % ».
const move = (x) => `${x < 0 ? '−' : '+'}${numMax1(Math.abs(x) * 100)} %`;
// Ce qu'il ne voit pas venir, à tour de rôle (jamais deux fois la même phrase de suite).
const SAYS = [
  (lo, hi, at) => `Le prix à ${at} : de ${lo} à ${hi}, capitaine ! Deux fois sur trois. Une guerre, je ne la vois pas venir !`,
  (lo, hi, at) => `Le prix à ${at} : de ${lo} à ${hi}, capitaine ! Deux fois sur trois. Mais le journal de demain ? Je ne peux pas encore le lire !`, // celle-ci et la suivante : mots du propriétaire (2027-01-01)
  (lo, hi, at) => `Le prix à ${at} : de ${lo} à ${hi}, capitaine ! Deux fois sur trois. Mais une crise peut toujours arriver, alors restez en garde.`,
];

// Sa fourchette en part du cours d'aujourd'hui (un écart type de chaque côté de son estimation).
export const maxRange = (call) => [Math.exp(call.est - call.band) - 1, Math.exp(call.est) - 1, Math.exp(call.est + call.band) - 1];

// L'appel du jour pour cette affaire, s'il a été payé.
export const maxCall = (app, ship, g, to) => maxCallFor(app.state, ship.owner, g, ship.port, to);

// La touche, ou sa réponse si l'appel est déjà payé. value : la part de la vente au cours (ce qui bouge) ; free : la même, pour la
// ligne en argent ; base : le résultat au cours d'aujourd'hui ; done : redessiner la fenêtre une fois l'appel payé ; sums : la ligne en argent.
export function maxBlock(app, ship, g, to, days, value, base, done, sums = true) {
  const { state } = app, call = maxCall(app, ship, g, to), company = state.companies[ship.owner];
  if (!call) {
    const fee = callFee(state, g, days, value), short = company.cash < fee, sd = priceSwing(state, g, days) * 100;
    return h('div.max-call.ask', [advisorPortrait('max', 44), h('div.grow.max-row', [h('span.small', `Max Mako voit venir les prix : ±${numMax1(sd * MAX_CALL.clear)} % au lieu de ±${numMax1(sd)} %.`),
      h('button.btn.pay.small', { type: 'button', disabled: short, title: short ? `Il faut ${money(fee)} en caisse.` : `Max Mako prend ${pctOf(MAX_CALL.fee)} de ce qui est en jeu (le ± de cette vente en argent), au moins ${money(MAX_CALL.min)}.`,
        onclick: () => { const r = app.act(() => app.withRng((rng) => ringMax(state, rng, ship.owner, g, ship.port, to, days, value)), { sound: 'pay', refresh: false }); if (r?.ok) done(); } },
      payText(`📞 Appeler Max Mako · ${money(fee)}`))])]);
  }
  const [lo, mid, hi] = maxRange(call);
  return h('div.max-call', [advisorPortrait('max', 66), h('div.grow', [
    h('p.max-say', SAYS[call.n % SAYS.length](move(lo), move(hi), portName(to))),
    sums ? h('p.small', `Résultat selon Max Mako : ${money(base + value * mid, true)}, entre ${money(base + value * lo, true)} et ${money(base + value * hi, true)}.`) : null, // la fenêtre d'un prix instable les dit déjà dans ses deux colonnes
  ])]);
}
