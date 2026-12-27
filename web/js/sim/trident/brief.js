// La mallette (Viktor) : chaque compagnie inscrit deux navires (enter.js). La mallette attend dans un port ; le premier navire inscrit
// qui y passe la prend, et chaque jour en mer avec elle compte. Quand elle arrive quelque part, un navire inscrit d'une autre
// compagnie déjà à quai la lui prend (celui qui attend depuis le plus longtemps). Vingt jours sans arriver dans un port, ou le navire
// perdu : elle retourne chez Viktor, qui la laisse ailleurs. Tout le monde voit où elle est, et où elle va.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import { embargoOn } from '../../data/sanctions.js';
import { portName, shipById } from '../core.js';
import { isSeasonal } from '../ice.js';
import { alive, byCount, draw, oneOf } from './kit.js';
import { enteredShips, isEntered } from './enter.js';

const B = TRIDENT.brief, D = 24;
const docked = (s) => s.status !== 'sea' && s.status !== 'laidup' && !s.seized && !s.hijacked;
// Les navires inscrits à quai dans ce port, celui qui y attend depuis le plus longtemps d'abord (here : son arrivée).
export const waitingAt = (state, now, port) => alive(state).flatMap((c) => enteredShips(state, now, c.id)).filter((s) => docked(s) && s.port === port).sort((a, b) => (now.data.here[a.id] ?? 0) - (now.data.here[b.id] ?? 0) || a.id - b.id);
// Elle attend dans un port ouvert à tous, où aucun navire inscrit ne se trouve déjà.
function hide(state, now) {
  const X = now.data, ok = PORT_IDS.filter((p) => PORTS[p].size >= B.size && !isSeasonal(p) && !embargoOn(PORTS[p].flag) && p !== X.port && !waitingAt(state, now, p).length);
  Object.assign(X, { port: oneOf(ok, draw(state, now.year, 'mallette', X.hides)), holder: null, cid: null, t: state.t, hides: X.hides + 1 });
}
const take = (state, X, ship) => Object.assign(X, { holder: ship.id, cid: ship.owner, port: null, t: state.t });
export const BRIEF = {
  id: 'brief',
  // ship : les navires inscrits ; port : là où elle attend ; holder, cid : le navire qui l'a, sa compagnie ; t : la dernière escale ;
  // days : { cid: { n, t } } ; here : l'arrivée de chaque navire inscrit dans son port.
  open(state, year, now) {
    now.data = { ship: {}, port: null, holder: null, cid: null, t: state.t, hides: 0, days: {}, here: {} };
    hide(state, now);
    return now.data;
  },
  arrived(state, now, ship) {
    const X = now.data;
    if (X.holder === ship.id) {
      X.t = state.t; X.here[ship.id] = state.t;
      const thief = waitingAt(state, now, ship.port).find((s) => s.owner !== ship.owner);
      if (!thief) return null;
      take(state, X, thief);
      const by = state.companies[thief.owner], from = state.companies[ship.owner], at = portName(ship.port);
      if (by.human) (state.queuedNotes ??= []).push({ kind: 'trident', step: 'briefIn', company: by.id, shipId: thief.id, port: ship.port, good: true, text: `À ${at}, le ${thief.name} attendait le ${ship.name} : la mallette est à vous. Prenez la mer.` });
      return { k: 'briefOut', text: `À ${at}, le ${thief.name} attendait le ${ship.name} : la mallette est à ${by.name}.`, warn: true, news: `La mallette change de mains à ${at} : ${by.name} la prend à ${from.name}.` };
    }
    if (!isEntered(now, ship)) return null;
    X.here[ship.id] = state.t;
    if (X.port !== ship.port) return null;
    take(state, X, ship);
    return { k: 'briefIn', text: `Le ${ship.name} prend la mallette à ${portName(ship.port)}. Chaque jour en mer avec elle compte.`, good: true, news: `La mallette de Viktor est à bord du ${ship.name} (${state.companies[ship.owner].name}).` };
  },
  daily(state, now) {
    const X = now.data, s = X.holder != null ? shipById(state, X.holder) : null;
    if (X.holder == null) { // un navire inscrit après coup, déjà à quai là où elle attend
      const first = waitingAt(state, now, X.port)[0];
      if (!first) return null;
      take(state, X, first);
      return [{ k: 'briefIn', only: first.owner, good: true, text: `Le ${first.name} prend la mallette à ${portName(first.port)}. Chaque jour en mer avec elle compte.` }];
    }
    const lost = !s || s.owner !== X.cid || !isEntered(now, s) || s.seized || s.hijacked || s.status === 'laidup';
    if (lost || state.t - X.t >= B.days * D) {
      const cid = X.cid;
      hide(state, now);
      return [{ k: 'briefBack', only: cid, warn: true, text: `La mallette est retournée chez Viktor, qui l'a laissée à ${portName(X.port)}.`, news: `Viktor a repris sa mallette. Elle attend à ${portName(X.port)}.` }];
    }
    if (s.status === 'sea') { const S = (X.days[X.cid] ??= { n: 0, t: 0 }); S.n += 1; S.t = state.t; }
    return null;
  },
  rows: (state, now) => byCount(alive(state).filter((c) => enteredShips(state, now, c.id).length || now.data.days[c.id]).map((c) => ({ cid: c.id, v: now.data.days[c.id]?.n || 0, t: now.data.days[c.id]?.t ?? null, ok: !!now.data.days[c.id]?.n }))),
};
// Les jours qui restent avant qu'elle retourne chez Viktor.
export const briefLeft = (state, now) => Math.max(0, B.days - (state.t - now.data.t) / D);
// Dans combien de jours elle arrive au port où elle va, ou null.
export const briefEta = (state, now) => { const v = shipById(state, now.data.holder)?.voyage; return v ? Math.max(0, (v.eta - state.t) / D) : null; };
