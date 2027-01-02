// Les oui du propriétaire, PR par PR : ce qu'une release peut prendre, et ce qu'elle doit laisser (choix du 2027-01-02, après des
// barres annoncées « prêtes » sans avoir jamais été approuvées). Chaque PR qui change le jeu porte ses mots exacts, leur date et le message,
// dans la section « Clement's yes » de son texte (forme : .github/pull_request_template.md).
// Usage : node tools/approvals.mjs [--json] [numéros de PR]   (sans numéro : toutes les PR ouvertes ; il faut `gh`)
// --json : les mêmes lignes pour la page « Waiting for you » de Clement, une par PR (marche à suivre : mémoire du projet, approval-record).
//
// Une PR reste dehors (HOLD) sans aucun oui, si une partie attend encore le sien, ou si le jeu a changé après le commit que le oui
// couvre. Le script lit la forme, pas la vérité : la release ouvre ensuite chaque message listé et compare les mots.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const REPO = 'repos/gomgom51/theme-ports';
const GAME = /^(web|android)\//; // ce que le joueur reçoit ; le reste (docs, tests, outils) n'attend pas de oui
const YES = /^- « (.+?) » · (\d{4}-\d{2}-\d{2} \d{2}:\d{2}) UTC · (?:message|card) ((?:`cmsg_\w+` ?)+)· (.+)$/;
const NOTHING = /^(nothing|none)\.?$/i;

// La section du texte d'une PR : ses oui, les lignes mal écrites, et ses trois champs.
export function readYes(body) {
  const text = (body || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\r/g, '');
  const part = text.split(/^## /m).find((s) => s.startsWith('Clement\'s yes'));
  if (!part) return null;
  const lines = part.split('\n').slice(1).filter((l) => l.startsWith('- '));
  const field = (name) => lines.find((l) => l.startsWith(`- **${name}:**`))?.split(':**')[1].trim() ?? '';
  const said = lines.filter((l) => !l.startsWith('- **'));
  return {
    yes: said.map((l) => YES.exec(l)).filter(Boolean).map(([, words, at, ids, what]) => ({ words, at, ids: ids.match(/cmsg_\w+/g), what })),
    bad: said.filter((l) => !YES.test(l)),
    covers: /[0-9a-f]{7,40}/.exec(field('Covers'))?.[0], waits: field('Still needs a yes'), told: field('Told, not answered'),
  };
}

// Ce qui retient une PR. files : ses fichiers ; since(commit) : ceux qui ont changé depuis, null si ce commit n'est plus dans la branche.
export function holds(pr, files, since) {
  const game = files.filter((f) => GAME.test(f)), R = readYes(pr.body), why = [];
  if (pr.draft) why.push('still a draft');
  if (!game.length) return why;
  if (!R) return [...why, 'no « Clement\'s yes » section'];
  if (!R.yes.length) why.push('no yes from Clement');
  for (const l of R.bad) why.push(`a line not in the form of the template: ${l}`);
  if (!NOTHING.test(R.waits)) why.push(`still needs a yes: ${R.waits || 'the field is empty, write « nothing » or what waits'}`);
  const after = R.covers ? since(R.covers) : [];
  if (!R.covers) why.push('« Covers » names no commit');
  else if (!after) why.push(`the commit it covers (${R.covers}) is no longer in the branch`);
  else { const moved = after.filter((f) => game.includes(f)); if (moved.length) why.push(`changed after the yes (${R.covers}): ${moved.join(', ')}`); }
  return why;
}

const gh = (path) => JSON.parse(execFileSync('gh', ['api', `${REPO}/${path}`], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }));
function pages(path) {
  const all = [];
  for (let n = 1; ; n++) { const page = gh(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${n}`); all.push(...page); if (page.length < 100) return all; }
}
function changedSince(from, head) {
  try { const c = gh(`compare/${from}...${head}`); return ['ahead', 'identical'].includes(c.status) ? c.files.map((f) => f.filename) : null; }
  catch { return null; }
}

function main(args) {
  const numbers = args.filter((a) => /^\d+$/.test(a)), json = args.includes('--json'), rows = [];
  const prs = (numbers.length ? numbers : pages('pulls?state=open').map((p) => p.number).sort((a, b) => a - b)).map((n) => gh(`pulls/${n}`));
  const told = [], read = [];
  let held = 0;
  const say = json ? () => {} : console.log;
  for (const pr of prs) {
    const files = pages(`pulls/${pr.number}/files`).map((f) => f.filename), R = readYes(pr.body);
    const why = holds(pr, files, (from) => changedSince(from, pr.head.sha));
    if (why.length) held++;
    const last = R?.yes.at(-1);
    rows.push({ pr: pr.number, title: pr.title, url: pr.html_url, game: files.some((f) => GAME.test(f)), waits: why.length ? (R && !NOTHING.test(R.waits) && R.waits) || why[0] : '', words: last?.words ?? '', at: last ? `${last.at.replace(' ', 'T')}:00Z` : '' });
    say(`\n${why.length ? 'HOLD' : 'OK  '}  #${pr.number} ${pr.title}${files.some((f) => GAME.test(f)) ? '' : ' (no file of the game: no yes needed)'}`);
    for (const w of why) say(`      ✕ ${w}`);
    for (const y of R?.yes ?? []) { say(`      « ${y.words} » ${y.at} UTC · ${y.what}`); read.push(`${y.ids.join(' ')}  « ${y.words} »`); }
    if (R && !NOTHING.test(R.told)) told.push(`#${pr.number} ${R.told}`);
  }
  if (told.length) say(`\nTell Clement before the merge (told once, never answered):\n  ${told.join('\n  ')}`);
  if (read.length) say(`\nOpen each message (read_messages_by_id) and compare the words; a card has its question, then the press:\n  ${read.join('\n  ')}`);
  say(`\n${prs.length - held} of ${prs.length} can go in the release.`);
  if (json) console.log(JSON.stringify(rows));
  process.exitCode = held ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv.slice(2));
