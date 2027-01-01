// Ce que les conseillers nomment et chiffrent dans leurs paroles (choix du propriétaire, 2026-12-30 : chaque phrase « Add something by being
// said ») : l'honneur le plus proche et ce qu'il vaut, les actifs qui manquent, les pays qui manquent, l'étape qui traîne, et le geste du moment
// quand un concurrent est loin devant. sim/advisors.js les met dans data/advisorlines.js. Rien n'est écrit ici, sauf le compte d'un
// ancien haut fait que lit DEEDS.progress. Un nombre qui ne serait pas vrai aujourd'hui est rendu null : la parole se dit sans lui.
import { OFFICE_TIERS } from '../data/offices.js';
import { EMBARGOED } from '../data/sanctions.js';
import { netWorth, assetWorth, infamyTotal, standing, trustCap, virtueCap, deedBonus } from './core.js';
import { VICTORY, dominationRivals } from './victory.js';
import { DEEDS, DEED_IDS, RECORDS, RECORD_IDS, hon, deedCount, honoursHeld, imageFor, legendCount, recordHolder, recordWeight } from './honours.js';
import { recordReach, missionsIn } from './closeness.js';
import { TAKEOVER, alone, sizeRatio } from './takeover.js';
import { DARK_KINDS } from './dark.js';
import { DARK_FLAGS, starIn } from './mafia.js';
import { BLACKLIST } from './shadow.js';
import { lowNote, NOTE_NAMES } from './advisorwatch.js';
import { trustTarget } from './trust.js';
import { money, dec, numMax1 } from './format.js';

// Petruța ne montre l'honneur le plus proche à qui est loin derrière que s'il rend au moins cette part de l'écart avec le meneur.
export const HONOUR_WORTH = 0.1;
const best = (xs, f) => xs.reduce((a, x) => (!a || f(x) > f(a) ? x : a), null);

// ---------- Les honneurs ----------
// Le haut fait le plus proche, parmi ceux que la compagnie n'a pas : { d, p } (son nom, son avancement).
export const nearDeed = (state, c) => best(DEED_IDS.filter((d) => !hon(c).deeds?.[d]).map((d) => ({ d, p: DEEDS[d].progress(state, c) })).filter((x) => !x.p.impossible), (x) => x.p.frac);
// Le record le plus proche, parmi ceux qu'elle ne tient pas et qui se prennent encore : { id, f }, ou null.
export const nearRecord = (state, c) => best(RECORD_IDS.filter((id) => recordHolder(state, id)?.holder !== c.id).map((id) => ({ id, f: recordReach(state, id, c) })).filter((x) => x.f > 0), (x) => x.f);
// L'honneur le plus proche, haut fait ou record, et ce que la compagnie vaudrait de plus avec lui (IMAGE) : { p, more, sum (écrit) }, ou null.
export function nearHonour(state, c) {
  const d = nearDeed(state, c), r = nearRecord(state, c), rec = r && (!d || r.f > d.p.frac);
  if (!d && !r) return null;
  const n = honoursHeld(state, c), more = (imageFor(n + (rec ? recordWeight(r.id) : 1)) - imageFor(n)) * assetWorth(state, c.id);
  return more > 0 ? { p: rec ? RECORDS[r.id].name : DEEDS[d.d].name, more, sum: money(more) } : null;
}
// Où en est ce haut fait, quand il se compte un par un (« 4 / 10 aides » : [4, 10]) ; null pour des mois, des ans ou deux comptes.
const tally = (text) => { const m = /^(\d+) \/ (\d+) (?!ans|mois)[^·]*$/.exec(text); return m && [m[1], m[2]]; };

// ---------- Grandir ----------
// Les actifs qui manquent pour un niveau du bureau (indice), écrits ; null quand ils y sont déjà (le niveau se lit une fois par jour).
export const assetsLeft = (state, c, tier) => { const d = OFFICE_TIERS[tier].min - assetWorth(state, c.id); return d > 0 ? money(d) : null; };

// ---------- Les gangs ----------
// Les pays où la compagnie n'a pas encore ces étoiles, le plus avancé d'abord, tels qu'on les dit (« en Iran »).
export const landsLeft = (c, star) => DARK_FLAGS.filter((f) => starIn(c, f) < star).sort((a, b) => missionsIn(c, b) - missionsIn(c, a)).map((f) => EMBARGOED[f].at);

// ---------- La confiance ----------
// La confiance redescend vers sa cible alors que la compagnie livre aussi bien que les autres : c'est un bonus qui s'efface, pas un retard. Un
// haut fait de plus relèverait la cible pour de bon (TRUST.deed, les cinq premiers).
export const bonusFades = (state, c) => { const T = trustTarget(state, c); return T.known && T.rivals >= 0 && deedBonus(c) < VICTORY.repDeeds; };

// ---------- L'étape qui traîne ----------
// Sur laquelle on piétine depuis `months` mois : l'étape en cours (age, ses mois), ou, si elle vient de s'ouvrir, la dernière passée sans
// être franchie, qui est restée ouverte au moins `wait` mois avant elle. Celles qui attendent une date (moment) n'y sont pour rien.
export function stuckOn(stages, at, steps, age, months) {
  let last = stages[at], n = age;
  for (let i = at - 1; i >= 0 && n < months; i--) {
    const s = stages[i];
    if (steps[s.key] || s.done() || s.moment) continue;
    last = s;
    n += s.wait || 0;
  }
  return last;
}

// ---------- Loin derrière ----------
// Les nombres de ADVISOR_LINES[…].lag, par chemin et par part de la victoire (libellés de victoryProgress), face au meneur r ; null : rien de
// vrai à dire là, le conseiller renvoie à l'étape en cours (SHARED.lagStep).
const behind = {
  riche: { '': (state, c, r) => {
    const gap = netWorth(state, r.id) - netWorth(state, c.id), near = nearHonour(state, c);
    return gap > 0 && near?.more >= HONOUR_WORTH * gap && { gap: money(gap), ...near };
  } },
  domination: { 'Concurrents éliminés': (state, c) => {
    const small = best(dominationRivals(state, c).left, (o) => sizeRatio(state, alone(c), o)), have = small && sizeRatio(state, alone(c), small);
    return small && have < TAKEOVER.size && { o: small.name, have: dec(Math.max(0, have), 1), need: numMax1(TAKEOVER.size) };
  } },
  reputation: {
    'Réputation': (state, c) => {
      const key = lowNote(c), v = Math.floor(standing(c)[key]);
      return v < Math.floor((key === 'virtue' ? virtueCap : trustCap)(c)) && { p: NOTE_NAMES[key], v };
    },
    'Hauts faits': (state, c) => {
      const near = nearDeed(state, c), k = VICTORY.repDeeds - deedCount(c), at = near && tally(near.p.text);
      return near && k > 0 && { k, p: DEEDS[near.d].name, done: at?.[0], of: at?.[1] };
    },
    'Niveau': (state, c) => { const left = assetsLeft(state, c, VICTORY.repLevel); return left && { left, n: VICTORY.repLevel + 1 }; },
  },
  legend: { 'Records détenus': (state, c, r) => {
    const near = nearRecord(state, c), k = legendCount(state, r), n = legendCount(state, c);
    return near && k > n && { k, n, p: RECORDS[near.id].name };
  } },
  shadow: {
    'Sur la liste noire': (state, c) => {
      const left = Math.ceil(BLACKLIST.infamy - infamyTotal(c));
      return left > 0 && { left, k: Math.ceil(left / Math.min(...Object.values(DARK_KINDS).map((K) => K.infamy))) }; // les moins infâmes : ce nombre-là suffit toujours
    },
    'De la famille (✮4)': (state, c) => DARK_FLAGS.some((f) => starIn(c, f) < 4 && missionsIn(c, f) > 0) && { p: landsLeft(c, 4)[0] },
  },
};
export const lagFacts = (state, c, path, lag, r) => behind[path]?.[lag ?? '']?.(state, c, r) || null;
