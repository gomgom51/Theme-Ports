// Le trésor de guerre de « Seul maître à bord » (choix du propriétaire 2026-12-28, « Build everything as written » ; sa question :
// « how do we make this mechanic reserved for Sole Master? this could be used by other players to protect themselves »).
//  Une fois par an, à partir de la troisième année, une compagnie maritime en difficulté est à vendre CHEST.days jours, sous les yeux
//  de tous : la première qui paie l'a. Elle vaut un dixième de ce que valent toutes les compagnies ensemble (sim/trident/prizes.js
//  tenth) et se vend la moitié, comptant, sans emprunt.
//  Il faut une tentative de rachat (sim/pact.js), le niveau des rachats, et ne pas être sur la liste noire ; elle coûte
//  BREAK.virtue de vertu, comme briser un concurrent. Aucun navire ne vient avec : elle est démantelée le jour même, et toute sa
//  valeur va au trésor de guerre (company.warChest).
//  Le trésor ne paie que le prix et les frais d'un rachat, et compte dans la taille de la compagnie quand elle vise quelqu'un
//  (sim/takeover.js raidCash, sizeRatio). Il ne la protège pas : il ne compte ni quand un concurrent se mesure à elle, ni au
//  classement, ni à la banque, ni pour la promesse faite aux actionnaires. Rachetée ou en faillite, elle le perd.
// Nombres approuvés par le propriétaire, pas encore mesurés. L'état : state.distress { year (la dernière année où une vente s'est
// ouverte), names (les compagnies déjà passées, des noms propres pour la traduction), sale: { id, name, t, until, value, price } | null }.
import { HOURS_PER_DAY, formatDate, rand01 } from './util.js';
import { book, changeVirtue, levelOf, news, portName, rivalsOf, netCash } from './core.js';
import { TAKEOVER, BREAK, NO_BUYS, canBreak, chestOf, mayBuy, outOfTakeovers, sizeRatio } from './takeover.js';
import { buysLeft } from './pact.js';
import { tenth } from './trident/prizes.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { aiMisses } from '../data/aistyles.js';
import { companyNameFor } from '../data/names.js';
import { money } from './format.js';

const D = HOURS_PER_DAY, YEAR = 365 * D;
export const CHEST = {
  from: 2,          // à partir de la troisième année (indice 2)
  open: [20, 320],  // le jour de l'année où la vente s'ouvre, tiré au sort
  days: 30,         // elle reste ouverte un mois
  price: 0.5,       // la moitié de ce qu'elle vaut
  aiWait: [3, 12],  // une compagnie de l'ordinateur se décide entre le troisième et le douzième jour
  aiReserve: 1.1,   // elle garde un dixième du prix de marge
};
export const distressSale = (state) => { const s = state.distress?.sale; return s && s.until > state.t ? s : null; };

/** Pourquoi cette compagnie ne peut pas l'acheter aujourd'hui (null : elle peut). */
export function chestWhy(state, cid) {
  const c = state.companies[cid], S = distressSale(state);
  if (!S) return 'Aucune compagnie en difficulté n\'est à vendre.';
  if (outOfTakeovers(c)) return 'Sur la liste noire, votre compagnie ne peut plus racheter personne.';
  if (levelOf(c) < TAKEOVER.minLevel) return `Les rachats s'ouvrent au niveau ${TAKEOVER.minLevel + 1} (${OFFICE_TIERS[TAKEOVER.minLevel].name.toLowerCase()}).`;
  if (buysLeft(c) <= 0) return NO_BUYS;
  if (netCash(state, c) < S.price) return `Il faut ${money(S.price)} de trésorerie nette (liquidités moins dettes et prêts sur cargaison), sans emprunt. Vous en avez ${money(Math.max(0, netCash(state, c)))}.`;
  return null;
}
export function buyDistressed(state, cid) {
  const why = chestWhy(state, cid);
  if (why) return { ok: false, msg: why };
  const c = state.companies[cid], S = state.distress.sale;
  book(state, c, -S.price, 'rachats');
  if (c.pact) c.pact.buys = Math.max(0, (c.pact.buys || 0) - 1);
  changeVirtue(c, -BREAK.virtue, 'compagnie démantelée');
  c.warChest = chestOf(c) + S.value;
  state.distress.sale = null;
  news(state, `${c.name} rachète ${S.name}, en difficulté, et la démantèle : ${money(S.value)} de plus dans son trésor de guerre, qui ne sert qu'à racheter des concurrents.`, { company: cid, kind: 'event' });
  return { ok: true, sale: S, chest: c.warChest };
}

function open(state, year, notes) {
  // Un nom d'un port où aucune compagnie de la partie n'a son siège : jamais celui d'une concurrente.
  const pick = (list, k) => list[Math.floor(rand01(state.seed, k, year) * list.length)], port = pick(PORT_IDS.filter((p) => !state.companies.some((c) => c.homePort === p)), 'epave');
  const name = companyNameFor(PORTS[port].name, PORTS[port].flag, (list) => pick(list, 'epave-nom'));
  const value = tenth(state), S = { id: state.nextId++, name, t: state.t, until: state.t + CHEST.days * D, value, price: Math.round((value * CHEST.price) / 1e4) * 1e4 };
  Object.assign(state.distress, { year, names: [...state.distress.names, name], sale: S });
  const text = `${S.name}, compagnie maritime de ${portName(port)}, est en difficulté : à vendre pour ${money(S.price)} jusqu'au ${formatDate(S.until, true)}, la moitié de ce qu'elle vaut. La première qui paie la démantèle, et garde ${money(value)} pour racheter ses concurrents.`;
  news(state, text, { kind: 'event' });
  // Dit de vive voix à qui a une tentative de rachat ; les autres le lisent dans les nouvelles et sur la page de la victoire.
  for (const c of state.companies) if (c.human && !c.bankrupt && !outOfTakeovers(c) && levelOf(c) >= TAKEOVER.minLevel && buysLeft(c) > 0) notes.push({ kind: 'distress', company: c.id, text });
}
/** Chaque jour (sim/game.js) : la vente de l'année s'ouvre, l'ordinateur se décide, la vente se ferme. */
export function chestDaily(state, rng, notes) {
  const S = state.distress ??= { year: 0, names: [], sale: null };
  if (state.companies.length < 2) return;
  if (S.sale) aiBuy(state, rng);
  if (S.sale && S.sale.until <= state.t) {
    news(state, `Personne n'a racheté ${S.sale.name} : ses créanciers se partagent ce qui reste.`, { kind: 'event' });
    S.sale = null;
  }
  const year = Math.floor(state.t / YEAR), [a, b] = CHEST.open;
  if (!S.sale && year >= CHEST.from && S.year < year && state.t - year * YEAR >= (a + rand01(state.seed, 'epave-jour', year) * (b - a)) * D) open(state, year, notes);
}

// L'ordinateur : une conquérante la prend quand elle peut la payer, et qu'il lui reste une tentative pour son vrai rachat ; avec une
// seule tentative, quand aucun concurrent n'est encore à sa portée (le trésor de guerre l'en rapproche, la tentative ne servait à rien).
function aiWants(state, c) {
  if (chestWhy(state, c.id) || !mayBuy(c) || netCash(state, c) < state.distress.sale.price * CHEST.aiReserve) return false;
  if (buysLeft(c) >= 2) return true;
  return !rivalsOf(state, c.id).some((r) => sizeRatio(state, c, r) >= TAKEOVER.size || canBreak(state, c.id, r.id).ok);
}
function aiBuy(state, rng) {
  const S = state.distress.sale, [a, b] = CHEST.aiWait;
  for (const c of state.companies) {
    if (c.human || c.bankrupt || !mayBuy(c)) continue;
    const day = Math.round(a + rand01(state.seed, 'epave-ia', S.id, c.id) * (b - a));
    if (Math.round((state.t - S.t) / D) !== day || !aiWants(state, c) || aiMisses(state, rng)) continue;
    buyDistressed(state, c.id);
    return;
  }
}
