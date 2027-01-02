// Les réponses, gardées dans la base de la page. Une collection par plume, jamais deux sur le même document :
//   answers/<sujet>  { item, name, log: [{ at, did: 'yes' | 'undo' | 'note', stage: 'idea' | 'built', round, option, optionName, text }] }   écrit ici, par la personne
//   replies/<sujet>  { log: [{ at, text }] }                                                                                            écrit par Claude
// Le journal ne fait que s'allonger : chaque oui garde sa date, ce qui a été choisi et à quelle étape. Un oui à l'étape « idea » (construis-le) n'est
// jamais un oui au résultat : quand le sujet passe à « built », ou qu'une nouvelle version arrive (round), la page redemande.
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* fenêtre privée */ } return ''; };
const hour = (at) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const MANY = 7; // à partir de là, les oui partent ensemble et les onglets apparaissent

export function answers(cards, bar, el) {
  const said = new Map(), replies = new Map(), waiting = new Map(); let db = null, comments = null, thread = null, ready = false, lost = '', filter = 'all', back = null;
  const many = cards.length >= MANY, log = (c) => said.get(c.item.id)?.log || [], here = (c, x) => x.stage === c.item.stage && x.round === c.item.round;
  const lastReply = (c) => replies.get(c.item.id)?.log?.at(-1)?.at || 0;
  const yesOf = (c) => { let y = null; for (const x of log(c)) y = x.did === 'yes' && here(c, x) ? x : null; return y; };
  // open : rien encore ; yes : d'accord ; sent : des mots attendent Claude ; answered : Claude a répondu ; again : refait, à revoir.
  const stateOf = (c) => { const last = log(c).filter((x) => x.did !== 'undo').at(-1); if (yesOf(c)) return 'yes'; if (!last) return 'open'; if (!here(c, last)) return 'again'; return last.did === 'yes' ? 'open' : lastReply(c) > last.at ? 'answered' : 'sent'; };
  const CHIP = (c) => ({ open: '', yes: c.item.stage === 'idea' ? 'Picked, to be built' : 'Approved', sent: 'With Claude', answered: 'Claude answered', again: log(c).some((x) => x.did === 'yes' && x.stage !== c.item.stage) && c.item.stage === 'built' ? 'Built, look again' : 'Redone, look again' })[stateOf(c)];

  // ---------- Sous chaque sujet ----------
  for (const c of cards) {
    const { item, card } = c, options = item.columns.filter((x) => !x.old && x.id !== 'today'), draft = `proposal-draft-${location.pathname}-${item.id}`;
    c.yes = options.map((o) => { const b = el('button.yes', { type: 'button', disabled: true, onclick: () => (yesOf(c)?.option === o.id ? write(c, { did: 'undo', option: o.id, optionName: o.name }) : write(c, { did: 'yes', option: o.id, optionName: o.name }, true)) }); b.words = item.stage === 'built' ? (options.length > 1 ? `Approve: ${o.name}` : 'Approve') : options.length > 1 ? `Build: ${o.name}` : 'Build it'; b.option = o; return b; });
    c.box = el('textarea', { rows: 1, maxLength: 1800, placeholder: 'What should change?', value: keep(draft) }); c.box.setAttribute('aria-label', `What should change in: ${item.name}`);
    c.send = el('button', { type: 'button', textContent: 'Send', disabled: true, onclick: () => write(c, { did: 'note' }, true) }); c.log = el('.log', { hidden: true }); c.said = el('p.said', { role: 'status' });
    c.clear = () => { c.box.value = ''; keep(draft, ''); }; c.grow = () => { c.box.style.height = 'auto'; c.box.style.height = `${c.box.scrollHeight + 2}px`; c.send.disabled = !ready || c.busy || !c.box.value.trim(); };
    c.box.addEventListener('input', () => { keep(draft, c.box.value); c.said.textContent = ''; c.grow(); });
    c.box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !c.send.disabled) { e.preventDefault(); c.send.click(); } });
    card.append(el('.say', {}, c.log, el('.keys', {}, c.yes), el('.note', {}, c.box, c.send), c.said));
  }
  // Un oui, un oui repris, des mots ; les mots encore dans la case partent avec le oui.
  async function write(c, x, withText) {
    const text = withText ? c.box.value.trim() : ''; if (x.did === 'note' && !text) return;
    const { id, name, stage, round } = c.item, doc = { item: id, name, log: [...log(c), { at: Date.now(), stage, round, ...x, ...(text ? { text } : {}) }].slice(-80) };
    c.busy = true; paint(c);
    try { await db.doc(`answers/${id}`).set(doc); said.set(id, doc); } catch { c.said.textContent = 'Not saved. Please try again.'; return; } finally { c.busy = false; paint(c); count(); }
    if (text) c.clear(); c.grow();
    const what = x.did === 'note' ? 'note' : `${x.did === 'undo' ? 'took back ' : ''}${stage === 'built' ? 'Approve' : 'Build it'}${c.yes.length > 1 ? ` (${x.optionName})` : ''}`, line = `${name}, ${what}${text ? `: ${text}` : ''}`;
    if (many && !text) { waiting.set(id, line); count(); return; }
    waiting.delete(id); count(); c.said.textContent = 'Saved. Telling Claude…'; c.said.textContent = await tell(line) ? 'Sent to Claude.' : 'Saved. Claude was not told: write “look at my answers” in the project thread.';
  }
  // Un seul fil de commentaires par visite : il réveille Claude, la réponse est déjà gardée.
  async function tell(text) {
    if (!comments) return false;
    try { const r = await comments.sendToClaude(thread ? { threadId: thread, text } : { anchor: await comments.anchorFor(document.querySelector('header h1')), text }); thread = r.threadId; return true; } catch { thread = null; return false; }
  }

  // ---------- Ce que chaque sujet montre ----------
  // Un oui repris ne se lit plus (il reste dans le journal gardé), sauf s'il portait des mots.
  const kept = (list) => list.filter((x, i) => { const next = list.slice(i + 1).find((y) => y.did !== 'note'); return x.did === 'note' || x.text || (x.did === 'yes' && next?.did !== 'undo'); });
  function paint(c) {
    const s = stateOf(c), y = yesOf(c), lines = [...kept(log(c)).map((x) => ({ ...x, who: 'You' })), ...(replies.get(c.item.id)?.log || []).map((x) => ({ ...x, who: 'Claude' }))].sort((a, b) => a.at - b.at);
    const told = (x) => (x.who === 'Claude' || x.did === 'note' ? x.text : `${x.did === 'undo' ? 'took it back' : x.stage === 'built' ? 'approved' : 'build it'}${x.optionName && c.yes.length > 1 ? `, ${x.optionName}` : ''}${x.text ? `. ${x.text}` : ''}`);
    c.card.dataset.state = s; c.chip.textContent = CHIP(c); c.chip.hidden = !c.chip.textContent;
    c.yes.forEach((b) => { const on = y?.option === b.option.id; b.disabled = !ready || c.busy; b.textContent = on ? `${b.words} ✓` : b.words; b.title = on ? 'Press again to take it back' : ''; b.setAttribute('aria-pressed', on); });
    c.log.replaceChildren(...lines.map((x) => el('p', {}, el('b', { textContent: `${x.who}, ${hour(x.at)}: ` }), told(x)))); c.log.hidden = !lines.length; c.grow();
  }

  // ---------- Où on en est ----------
  const line = el('p', { role: 'status', textContent: 'Loading your answers…' }), parts = [el('i'), el('i')], tabs = [['all', 'All'], ['todo', 'Left to check'], ['sent', 'With Claude'], ['yes', 'Done']].map(([value, name]) => el('button', { type: 'button', value, onclick: () => { filter = value; sift(); } }, name, ' ', el('span'))), all = el('button', { type: 'button', hidden: true, onclick: flush });
  bar.append(line, el('.track', { ariaHidden: 'true' }, parts), many ? el('.tabs', { role: 'group' }, tabs) : '', all);
  const built = cards.every((c) => c.item.stage === 'built'), group = (s) => (s === 'yes' || s === 'sent' ? s : 'todo');
  function count() {
    const N = { yes: 0, sent: 0, todo: 0 }, n = cards.length; cards.forEach((c) => { N[group(stateOf(c))]++; });
    if (ready) line.textContent = `${N.yes === n ? `All ${n}` : `${N.yes} of ${n}`} ${built ? 'approved' : 'picked'}`; else if (lost) line.textContent = lost;
    parts[0].style.width = `${N.yes / n * 100}%`; parts[1].style.width = `${N.sent / n * 100}%`;
    tabs.forEach((b) => { b.setAttribute('aria-pressed', b.value === filter); b.querySelector('span').textContent = { ...N, all: n }[b.value]; });
    all.hidden = !waiting.size; all.textContent = `Send ${waiting.size} to Claude`; if (waiting.size && N.yes === n) flush();
  }
  async function flush() { const list = [...waiting.values()]; if (!list.length) return; waiting.clear(); count(); if (!await tell(list.join('\n').slice(0, 3500))) line.textContent = 'Saved. Claude was not told: write “look at my answers” in the project thread.'; }
  // Le tri se fait quand on choisit un onglet, jamais sous la souris : un sujet à peine approuvé reste en place.
  function sift() { cards.forEach((c) => { c.card.hidden = filter !== 'all' && group(stateOf(c)) !== filter; }); document.querySelectorAll('main > section').forEach((s) => { s.hidden = !s.querySelector('.item:not([hidden])'); }); count(); cards.forEach((c) => c.grow()); }

  // ---------- Départ ----------
  const hot = window.claude?.hot; // une nouvelle version recharge la page : on la retrouve au même endroit
  hot?.snapshot?.(() => { const c = cards.find((x) => !x.card.hidden && x.card.getBoundingClientRect().bottom > 90); return c && scrollY > 200 ? { id: c.item.id, top: c.card.getBoundingClientRect().top } : {}; }); hot?.ready?.((d) => { back = d; });
  const reveal = () => { const c = back?.id && cards.find((x) => x.item.id === back.id); if (c) scrollBy(0, c.card.getBoundingClientRect().top - back.top); back = null; };
  const fail = (text) => { if (ready) return; lost = text; cards.forEach((c) => { c.said.textContent = text; paint(c); }); count(); reveal(); };
  const late = setTimeout(() => fail('Your answers are not loaded yet.'), 10000), got = {};
  const listen = (name, map) => db.collection(name).onSnapshot((q) => {
    map.clear(); q.docs.forEach((d) => map.set(d.id, d.data())); if (!q.metadata.fromCache) got[name] = true; const first = !ready && got.answers && got.replies;
    if (first) { ready = true; clearTimeout(late); cards.forEach((c) => { if (c.said.textContent === lost) c.said.textContent = ''; }); } if (!ready) return; cards.forEach(paint); count(); if (first) reveal();
  }, () => { clearTimeout(late); ready = false; fail('Your answers cannot be saved right now. Reload the page.'); });
  const use = async (name) => { try { return await window.claude?.use?.(name) || null; } catch { return null; } };
  cards.forEach(paint); sift(); use('comments').then((x) => { comments = x; });
  use('db').then((d) => { db = d; if (!db) { clearTimeout(late); return fail('Your answers cannot be saved in this view.'); } listen('answers', said); listen('replies', replies); });
}
