// Les paroles des conseillers (web/js/data/advisorlines.js) tiennent-elles la règle du propriétaire (2026-12-24) ? Le geste et sa
// raison en WORDS mots au plus, en français et en anglais, et rien qui reste en français dans la version anglaise.
// Usage : node tools/advisor-lines.mjs [conseiller | tous]  (sans argument : les fautes seulement ; sinon imprime les paroles)
//
// Chaque parole est écrite avec des noms et des nombres d'exemple, y compris les paroles en deux morceaux (le coup du QG
// stratégique et qui mène, la cause d'une baisse et ce qu'elle coûte…), telles que sim/advisors.js les assemble. Un nom, une
// somme, un pourcentage ou une date compte pour un mot ; un signe seul (🤝, …) ne compte pas. Lancé par `npm test`.
Object.defineProperty(globalThis, 'navigator', { value: { language: 'en' }, configurable: true });
const { tr, frenchWords, registerNames } = await import('../web/js/i18n.js');
const { ADVISOR_LINES, SHARED, WORDS } = await import('../web/js/data/advisorlines.js');

const NAMES = { r: 'Thalassa', o: 'Boréalis', s: 'Mistral', p: 'Zanzibar', who: 'Petruța' };
registerNames(Object.values(NAMES));
const X = { ...NAMES, n: 12, k: 5, m: 6, lv: 3, need: '2,5', have: '1,8', sum: '12 M$', share: '10 %', rate: '20 %', date: '3 mars 2031', why: 'retards', ship: 'Mistral' };
const say = (v, x = {}) => (typeof v === 'function' ? v({ ...X, ...x }) : v);

// Toutes les paroles d'un conseiller : [clé, texte].
function linesOf(id) {
  const L = ADVISOR_LINES[id], out = [];
  const TAILS = new Set(['fall', 'block', 'lead', 'near', 'lossTrust', 'lossVirtue', 'hit', 'far', 'road', 'rent']); // dits après ou avec un autre morceau
  for (const [key, v] of Object.entries(L)) if (!TAILS.has(key) || (key === 'near' && id !== 'petruta')) out.push([key, say(v)], ...(key === 'cash' ? [['cash (navires aussi)', say(v, { cheaper: true })]] : []));
  const join = (key, ...parts) => out.push([key, parts.join(' ')]);
  for (const kind of Object.keys(SHARED.block)) {
    const now = say(L.block?.[kind] || SHARED.block[kind]), early = say(SHARED.blockEarly[kind], { n: 5 });
    join(`lead ${kind}`, now, say(L.lead, { kind })); join(`lead ${kind} (trop tôt)`, early, say(L.lead, { kind, early: true }));
    if (id === 'petruta') { join(`near ${kind}`, now, say(L.near)); join(`near ${kind} (trop tôt)`, early, say(L.near)); }
    join(`far ${kind} (compte à rebours)`, now, say(L.far));
  }
  if (L.lossTrust) for (const [why, v] of [...Object.entries(SHARED.fall), ...Object.entries(L.fall || {}), ...Object.entries(SHARED.fallUp)]) {
    if (typeof v === 'function') { join(`fall ${why}`, say(v)); continue; }
    for (const loss of ['lossTrust', 'lossVirtue']) join(`fall ${why} (${loss})`, v, say(L[loss], { why: SHARED.fallUp[why] ? 'retards' : why === 'retour vers votre cible' ? 'fiabilité face aux autres' : why }));
  }
  for (const [key, v] of Object.entries(SHARED.hit)) join(`hit ${key}`, say(v), say(L.hit));
  join('far (autre chemin)', say(L.road), say(L.far));
  for (const [path, moves] of Object.entries(SHARED.lag)) for (const [part, v] of Object.entries(moves)) join(`far ${path} ${part}`, say(v), say(L.far));
  join('far (étape en cours)', say(SHARED.lagStep), say(L.far));
  if (L.rent) for (const v of [SHARED.rentLoss, SHARED.rentShare]) join('rent', say(L.rent), say(v));
  return out;
}
const count = (t) => t.replace(/[$]?\d[\d.,]*(?:\s?(?:Md\$|[MkB]\$?|%)(?![\p{L}]))?/gu, 'N').replace(/N (?:mars|March|Mar) N|(?:March|Mar) N,? N/g, 'N').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;

const want = process.argv[2], bad = [];
let total = 0, all = 0;
for (const id of Object.keys(ADVISOR_LINES)) {
  for (const [key, fr] of linesOf(id)) {
    const en = tr(fr), a = count(fr), b = count(en), left = frenchWords(en);
    total += a; all++;
    if (want === id || want === 'tous') console.log(`${id} · ${key} · ${a} / ${b}\n   ${fr}\n   ${en}`);
    if (/undefined|NaN|null/.test(fr)) bad.push(`${id} ${key} : un trou dans « ${fr} »`);
    if (a > WORDS) bad.push(`${id} ${key} : ${a} mots en français, ${WORDS} au plus : « ${fr} »`);
    if (b > WORDS) bad.push(`${id} ${key} : ${b} mots en anglais, ${WORDS} au plus : « ${en} »`);
    if (left.length) bad.push(`${id} ${key} : reste en français (${left.join(', ')}) : « ${en} »`);
  }
}
for (const x of bad) console.error(x);
console.log(`${all} paroles de conseillers vérifiées (${(total / all).toFixed(1)} mots en moyenne) : ${bad.length ? `${bad.length} à reprendre` : 'aucune faute'}.`);
process.exit(bad.length ? 1 : 0);
