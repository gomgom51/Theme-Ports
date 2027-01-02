// Les paroles des conseillers (web/js/data/advisorlines.js) tiennent-elles la règle du propriétaire (2026-12-24) ? Le geste et sa
// raison en WORDS mots au plus, en français et en anglais, et rien qui reste en français dans la version anglaise. Les grands moments ont
// PRAISE_WORDS mots (choix du propriétaire, 2026-12-28) : comment on gagne, les bravos, et ce que chacun pense d'un sujet de la bibliothèque.
// Usage : node tools/advisor-lines.mjs [conseiller | tous]  (sans argument : les fautes seulement ; sinon imprime les paroles)
//
// Chaque parole est écrite avec des noms et des nombres d'exemple, y compris les paroles en deux morceaux (le coup du QG
// stratégique et qui mène, la cause d'une baisse et ce qu'elle coûte…), telles que sim/advisors.js les assemble. Un nom, une
// somme, un pourcentage ou une date compte pour un mot ; un signe seul (🤝, …) ne compte pas. Lancé par `npm test`.
Object.defineProperty(globalThis, 'navigator', { value: { language: 'en' }, configurable: true });
const { tr, frenchWords, registerNames } = await import('../web/js/i18n.js');
const { ADVISOR_LINES, SHARED, WORDS } = await import('../web/js/data/advisorlines.js');
const { WARN, PRAISE, PRAISE_WORDS } = await import('../web/js/data/advisorwatch.js');
const { SUBJECTS } = await import('../web/js/data/advisorbook.js');
const { bookNumbers } = await import('../web/js/sim/advisorbook.js');
const { NOTE_NAMES } = await import('../web/js/sim/advisorwatch.js');
const { EMBARGOED } = await import('../web/js/data/sanctions.js');
// Une compagnie d'exemple, pour les chiffres du moment que la bibliothèque demande en plus des règles.
const BOOK = {
  ...bookNumbers(), endless: false, place: 3, of: 5, behind: '12 M$', cash: '1,2 M$', costs: '450 k$', seize: '1,5 M$', debt: '4 M$', limit: '9 M$', rate: '7,2 %', slots: 8, ships: 7, pledge: 'bénéfice', pace: '80 %',
  fdown: '6 %', worst: 'Mistral', worstAt: '58 %', weak: 'Mistral', weakGet: '4 %', weakMid: '11 %', emptyK: 4, emptyN: 12, emptyCost: '320 k$', idle: 'Mistral', idleD: 9, idleDay: '9 000 $', lateK: 2,
  nearDeed: 'Main tendue', nearHave: '4 / 10', rep: 38, trust: 52, virtue: 38, lowNote: 'la vertu 💚', infamy: 12, infCap: 83, compass: 60, hush: '3 mars 2031',
};

const NAMES = { r: 'Thalassa', o: 'Boréalis', s: 'Mistral', p: 'Zanzibar', who: 'Petruța' };
registerNames(Object.values(NAMES));
const X = { ...NAMES, n: 12, k: 5, m: 6, lv: 3, need: '2,5', have: '1,8', sum: '12 M$', fee: '3 M$', share: '10 %', rate: '20 %', date: '3 mars 2031', why: 'retards', ship: 'Mistral', kind: 'legend',
  v: 38, low40: 40, over60: 60, d: 12, pct: '72 %', strict: '55 %', soon: 'juillet 2028', late: 'juillet 2029', when: 'juillet 2029', cost: '1,2 M$', day: '9 000 $', cut: '6 %', step: '250 k$', free: 12, black: 80, cap: 55, wake: 40, order: 75, hold: 6, up: 5, was: '1,9', w: 'La trésorerie', left: '12 M$', gap: '12 M$' };
X.net = 4; // toute la baisse du mois (sim/advisors.js fallSay)
// Des noms du jeu à la place des noms d'exemple, là où la parole en dit un, et ses autres formes (un chiffre qui manque, un seul au lieu de plusieurs).
const HONOUR = 'L\'ami des villes', STEP = 'Échanger pour plus gros', LANDS = Object.values(EMBARGOED).map((E) => E.at);
const WITH = { image: { p: HONOUR, sum: '3,2 M$' }, gap: { p: HONOUR }, threeLast: { p: LANDS[3] }, threeTwo: { p: LANDS[1], o: LANDS[2] } };
const ALSO = { cash: { cheaper: true }, image: { p: null }, gap: { p: null }, level: { left: null }, offerLevel: { left: null }, grow: { left: null } };
const LAGS = {
  '': [{ p: HONOUR, sum: '3,2 M$' }], 'Concurrents éliminés': [{ need: '2', have: '1,6' }], 'Réputation': [{ p: NOTE_NAMES.virtue }, { p: NOTE_NAMES.confidence }],
  'Hauts faits': [3, 1].flatMap((k) => [{ k, p: 'Main tendue', done: '4', of: '10' }, { k, p: 'Mers propres' }]), 'Niveau': [{}],
  'Records détenus': [{ k: 4, n: 1, p: HONOUR }, { k: 1, n: 0, p: HONOUR }], 'Sur la liste noire': [{ left: 28, k: 4 }, { left: 6, k: 1 }], 'De la famille (✮4)': LANDS.map((p) => ({ p })),
};
// Les paroles que le propriétaire a écrites lui-même (2026-12-30) : ses mots passent avant la limite, au nombre de mots qu'elles ont.
const HIS = { 'max loin Concurrents éliminés': 19, 'petruta oneWay': 22, 'petruta garde weak (première fois)': 20 };
// Ceux de Leo (2027-01-01 et 2027-01-02) : la fin d'un coup reçu s'ajoute à la limite ; un compte à rebours arrêté est un grand moment.
const HIS_TAIL = { leo: ADVISOR_LINES.leo.hit.split(' ').length };
Object.assign(HIS, { 'leo fall pétrole': 27, 'leo chase': 19, 'leo gap': 20, 'leo gap (autre forme)': 21, 'leo brokeSea': 24, 'leo brokeLoaded': 28 });
const say = (v, x = {}) => (typeof v === 'function' ? v({ ...X, ...x }) : v);

// Toutes les paroles d'un conseiller : [clé, texte].
function linesOf(id) {
  const L = ADVISOR_LINES[id], out = [];
  const TAILS = new Set(['fall', 'block', 'lead', 'lossTrust', 'lossVirtue', 'hit', 'hitHold', 'far', 'road', 'lag']); // dits après ou avec un autre morceau
  for (const [key, v] of Object.entries(L)) if (!TAILS.has(key)) out.push([key, say(v, WITH[key]), ...(key.startsWith('win') ? [PRAISE_WORDS] : [])], ...(ALSO[key] ? [[`${key} (autre forme)`, say(v, ALSO[key])]] : []));
  const join = (key, ...parts) => out.push([key, parts.join(' ')]);
  for (const kind of Object.keys(SHARED.block)) {
    const now = say(L.block?.[kind] || SHARED.block[kind]), early = say(SHARED.blockEarly[kind], { n: 5 });
    join(`lead ${kind}`, now, say(L.lead, { kind })); join(`lead ${kind} (trop tôt)`, early, say(L.lead, { kind, early: true }));
    join(`far ${kind} (compte à rebours)`, now, say(L.far));
  }
  if (L.lossTrust) for (const [why, v] of [...Object.entries(SHARED.fall), ...Object.entries(L.fall || {}), ...Object.entries(SHARED.fallUp)]) {
    if (typeof v === 'function') { join(`fall ${why}`, say(v)); continue; }
    for (const loss of ['lossTrust', 'lossVirtue']) join(`fall ${why} (${loss})`, v, say(L[loss], { why: SHARED.fallUp[why] ? 'retards' : why === 'retour vers votre cible' ? 'fiabilité face aux autres' : why === 'bonus' ? 'un bonus s\'efface' : why }));
  }
  for (const [key, v] of Object.entries(SHARED.hit)) {
    const hold = key.includes('Hold') && L.hitHold; // comme sim/advisors.js warHits
    join(`hit ${key}`, say(v), say(hold || L.hit));
    if (HIS_TAIL[id]) out.at(-1).push(hold ? PRAISE_WORDS : WORDS + HIS_TAIL[id]);
  }
  join('far (autre chemin)', say(L.road), say(L.far, { here: true }));
  for (const [part, v] of Object.entries(L.lag || {})) for (const x of LAGS[part]) out.push([`loin ${part}`, say(v, x)]);
  for (const [path, moves] of Object.entries(SHARED.lag)) for (const [part, v] of Object.entries(moves)) join(`far ${path} ${part}`, say(v), say(L.far));
  join('far (étape en cours)', say(SHARED.lagStep, { p: STEP }), say(L.far));
  // Les mises en garde, les bravos, et la bibliothèque : ce qu'il pense de chaque sujet, sa méthode.
  for (const [k, by] of Object.entries(WARN)) (by[id] || []).forEach((v, i) => out.push([`garde ${k} (${i ? 'seconde' : 'première'} fois)`, say(v, k === 'goal' ? { p: STEP } : k === 'rival' ? { p: 'Compagnie légendaire' } : {})]));
  for (const [k, by] of Object.entries(PRAISE)) if (by[id]) out.push([`bravo ${k}`, say(by[id]), PRAISE_WORDS]);
  for (const [k, S] of Object.entries(SUBJECTS)) {
    out.push([`livre ${k}`, say(S.take[id], BOOK), PRAISE_WORDS]);
    if (k === 'win') out.push(['livre win (sans date de fin)', say(S.take[id], { ...BOOK, endless: true }), PRAISE_WORDS]);
    for (const [, v] of S.way[id]) out.push([`méthode ${k}`, say(v, BOOK)]);
  }
  return out;
}
const count = (t) => t.replace(/[$]?\d[\d.,]*(?:\s?(?:Md\$|[MkB]\$?|%)(?![\p{L}]))?/gu, 'N').replace(/N (?:mars|March|Mar) N|(?:March|Mar) N,? N/g, 'N').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;

const want = process.argv[2], bad = [];
let total = 0, all = 0, said = 0;
for (const id of Object.keys(ADVISOR_LINES)) {
  for (const [key, fr, limit = WORDS] of linesOf(id)) {
    const most = HIS[`${id} ${key}`] ?? limit;
    const en = tr(fr), a = count(fr), b = count(en), left = frenchWords(en);
    total += a; all++; said++;
    if (want === id || want === 'tous') console.log(`${id} · ${key} · ${a} / ${b}\n   ${fr}\n   ${en}`);
    if (/undefined|NaN|null/.test(fr)) bad.push(`${id} ${key} : un trou dans « ${fr} »`);
    if (a > most) bad.push(`${id} ${key} : ${a} mots en français, ${most} au plus : « ${fr} »`);
    if (b > most) bad.push(`${id} ${key} : ${b} mots en anglais, ${most} au plus : « ${en} »`);
    if (left.length) bad.push(`${id} ${key} : reste en français (${left.join(', ')}) : « ${en} »`);
  }
}
// Les faits de la bibliothèque : pas de limite de mots, mais rien en français dans la version anglaise, et pas de trou.
for (const [k, S] of Object.entries(SUBJECTS)) for (const v of (Array.isArray(S.facts) ? [S.facts] : Object.values(S.facts)).flat()) {
  const fr = typeof v === 'function' ? v(BOOK) : v, left = fr ? frenchWords(tr(fr)) : [];
  all++;
  if (fr && /undefined|NaN|null/.test(fr)) bad.push(`fait ${k} : un trou dans « ${fr} »`);
  if (left.length) bad.push(`fait ${k} : reste en français (${left.join(', ')}) : « ${tr(fr)} »`);
}
for (const x of bad) console.error(x);
console.log(`${all} paroles de conseillers vérifiées (${(total / said).toFixed(1)} mots en moyenne) : ${bad.length ? `${bad.length} à reprendre` : 'aucune faute'}.`);
process.exit(bad.length ? 1 : 0);
