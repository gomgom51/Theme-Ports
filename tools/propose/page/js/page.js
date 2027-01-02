// La page de proposition, construite à partir de proposal.json (docs/proposals.md). Ce fichier ne se modifie pas pour une proposition : ce qui
// change d'une proposition à l'autre est dans proposal.json. Les réponses (oui, mots, retours de Claude) : answers.js.
import { answers } from './answers.js';
const D = JSON.parse(document.getElementById('proposal').textContent), main = document.querySelector('main'), full = document.querySelector('dialog.full');
export const el = (tag, props = {}, ...kids) => { const [name, ...cls] = tag.split('.'), e = Object.assign(document.createElement(name || 'div'), props); if (cls.length) e.className = cls.join(' '); e.append(...kids.flat().filter((k) => k != null && k !== false && k !== 0)); return e; };
const day = (s) => new Date(`${s.slice(0, 10)}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const isPic = (p) => p && /\.(webp|png|jpe?g|gif)$/i.test(p.file || '');

// ---------- Une vue : l'écran entier, puis la partie qui change ----------
// Les touches : aujourd'hui, les versions d'avant (1st, 2nd…), puis ce qui est proposé.
function keys(columns, on, pick) {
  const row = el('.keys', { role: 'group' }, columns.map((c) => el(c.old ? 'button.old' : 'button', { type: 'button', textContent: c.name, title: c.changed || '', onclick: () => pick(c.id) })));
  row.show = (id) => columns.forEach((c, i) => row.children[i].setAttribute('aria-pressed', c.id === id)); row.show(on); return row;
}
const stack = (columns, view, on) => columns.map((c) => view.pictures[c.id] && el('img', { src: view.pictures[c.id].file, alt: `${view.name || ''} ${c.name}`.trim(), className: c.id === on ? 'on' : '', width: view.pictures[c.id].w, height: view.pictures[c.id].h })).filter(Boolean);

function screen(item) {
  const first = item.views[0], cols = item.columns.filter((c) => first.pictures[c.id]); let on = item.start;
  const imgs = Object.fromEntries(cols.map((c, i) => [c.id, stack(cols, first, on)[i]])), stage = el('button.stage', { type: 'button', onclick: () => open(item, first, on) }, Object.values(imgs));
  stage.style.aspectRatio = `${first.pictures[on].w}/${first.pictures[on].h}`; stage.setAttribute('aria-label', 'See it full size');
  const row = keys(cols, on, show), big = el('button', { type: 'button', textContent: 'Full size', onclick: () => open(item, first, on) });
  function show(id) { on = id; row.show(id); for (const [k, im] of Object.entries(imgs)) im.classList.toggle('on', k === id); }
  row.append(el('span.gap'), big);
  return [row, stage, item.fact && el('p.fact', { textContent: item.fact }), cases(item)];
}
// Chaque cas à sa taille à l'écran : un point de l'image sur un point de l'écran, tant que la place suffit.
function cases(item) {
  const shown = item.views.filter((v) => Object.values(v.pictures).some((p) => p.close)); if (!shown.length) return null;
  const cols = item.columns.filter((c) => !c.old);
  return el('.cases', {}, shown.map((v) => el('.case', {}, (shown.length > 1 || v !== item.views[0]) && v.name && el('h4', { textContent: v.name }), v.line && el('p.soft', { textContent: v.line }),
    el('.row', {}, cols.filter((c) => v.pictures[c.id]?.close).map((c) => {
      const p = v.pictures[c.id], im = el('img', { src: p.close, alt: `${v.name || ''} ${c.name}`.trim(), loading: 'lazy' }), cap = el('span'), [, , w, h] = v.focus;
      const fit = () => { const real = w / devicePixelRatio; im.style.width = `${real}px`; im.style.aspectRatio = `${w}/${h}`; const k = im.clientWidth / real; cap.textContent = im.clientWidth && k < 0.97 ? `, at ${Math.round(k * 100)} %` : ''; };
      addEventListener('resize', fit); requestAnimationFrame(fit);
      return el('figure', {}, el('button', { type: 'button', onclick: () => open(item, v, c.id) }, im), el('figcaption', {}, el('b', { textContent: c.name }), cap));
    })))));
}

// ---------- Dessins, films, sons, mots ----------
function thing(p, item, view, id) {
  const f = p.file || '';
  if (p.text != null) return el('p.words', { textContent: p.text });
  if (/\.(mp3|wav|ogg)$/i.test(f)) { const a = el('audio', { src: f, controls: true, preload: 'none' }); a.addEventListener('play', () => document.querySelectorAll('audio').forEach((o) => o !== a && o.pause())); return a; }
  if (/\.(webm|mp4)$/i.test(f)) { const v = el('video', { src: f, loop: true, muted: !p.sound, controls: !!p.sound, playsInline: true, preload: 'metadata' }); watch(v); return v; }
  if (/\.html$/i.test(f)) { const i = el('iframe', { src: f, loading: 'lazy', title: `${item.name}: ${view.name || ''}` }); i.setAttribute('sandbox', 'allow-scripts'); if (p.w) i.style.setProperty('--r', `${p.w}/${p.h}`); return i; }
  return el('button', { type: 'button', onclick: () => open(item, view, id) }, el(p.pixels ? 'img.px' : 'img', { src: f, alt: `${item.name} ${view.name || ''}`.trim(), loading: 'lazy', width: p.w, height: p.h }));
}
// Un film ne tourne que sous les yeux.
const eyes = new IntersectionObserver((list) => list.forEach((x) => (x.isIntersecting ? x.target.play().catch(() => { x.target.controls = true; }) : x.target.pause())), { threshold: 0.2 });
const watch = (v) => { if (matchMedia('(prefers-reduced-motion:reduce)').matches) v.controls = true; else if (!v.controls) eyes.observe(v); };
function plain(item) {
  return item.views.map((v) => {
    const box = el('.case'), olds = item.columns.filter((c) => c.old && v.pictures[c.id]); let past = null;
    const paint = () => {
      const now = v.pictures.today, next = item.columns.filter((c) => !c.old && c.id !== 'today' && v.pictures[c.id]), left = past ? { ...v.pictures[past.id], name: past.name } : now && { ...now, name: 'Today' };
      const pair = el('.pair', {}, left && el('figure', {}, el('figcaption', { textContent: left.name }), thing(left, item, v, past?.id || 'today')), next.map((c) => el('figure', {}, el('figcaption', { textContent: c.name }), thing(v.pictures[c.id], item, v, c.id))));
      pair.style.setProperty('--n', next.length); pair.classList.toggle('old', !!left); pair.classList.toggle('many', next.length > 1);
      const row = olds.length ? keys([...(now ? [{ id: 'today', name: 'Today' }] : []), ...olds], past?.id || 'today', (id) => { past = olds.find((c) => c.id === id) || null; paint(); }) : null;
      box.replaceChildren(...[v.name && item.views.length > 1 && el('h4', { textContent: v.name }), v.line && el('p.soft', { textContent: v.line }), row && el('.keys', {}, el('span.soft', { textContent: 'On the left:' }), row), pair].filter(Boolean));
    };
    paint(); return box;
  });
}

// ---------- En grand : un point pour un point sur l'écran de référence ----------
let close = () => {};
function open(item, view, on) {
  const cols = item.columns.filter((c) => isPic(view.pictures[c.id])), views = item.views.filter((v) => isPic(v.pictures[on])); if (!cols.length) return;
  const imgs = stack(cols, view, on), row = keys(cols, on, show), i = views.indexOf(view); let timer;
  function show(id) { on = id; row.show(id); cols.forEach((c, k) => imgs[k].classList.toggle('on', c.id === id)); }
  const go = (d) => { const v = views[(i + d + views.length) % views.length]; if (v !== view) open(item, v, on); };
  if (views.length > 1) { row.prepend(el('button', { type: 'button', textContent: '‹', onclick: () => go(-1), ariaLabel: 'Previous case' }), el('span', { textContent: view.name || `${i + 1} of ${views.length}` }), el('button', { type: 'button', textContent: '›', onclick: () => go(1), ariaLabel: 'Next case' })); }
  row.append(el('button', { type: 'button', textContent: '✕', onclick: () => close(), ariaLabel: 'Close' }));
  const wake = () => { full.classList.remove('still'); clearTimeout(timer); timer = setTimeout(() => { if (!row.contains(document.activeElement) || !row.querySelector(':focus-visible')) full.classList.add('still'); }, 2500); };
  imgs.forEach((im) => { im.style.width = `${im.width / devicePixelRatio}px`; im.style.height = 'auto'; im.onclick = () => close(); });
  full.replaceChildren(...imgs, row); full.onmousemove = wake; wake();
  full.onkeydown = (e) => { const n = Number(e.key); if (n && cols[n - 1]) show(cols[n - 1].id); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); show(cols[(cols.findIndex((c) => c.id === on) + 1) % cols.length].id); } };
  if (!full.open) { full.showModal(); full.requestFullscreen?.().catch(() => { /* pas de plein écran ici : toute la page suffit */ }); }
}
close = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (full.open) full.close(); full.replaceChildren(); };
full.addEventListener('close', () => close()); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && full.open) close(); });

// ---------- La page ----------
const TELL = {
  idea: 'Nothing is built yet. Press the green button on what you want built, or write what should change. The finished work comes back here for your approval.',
  built: 'This is built and works in the game. Press Approve and it goes in with the next release, or write what should change.',
};
const stages = new Set(D.items.map((i) => i.stage));
main.append(el('header', {}, el('h1', { textContent: D.title }), D.ask && el('p.asked', {}, el('b', { textContent: `You, ${day(D.ask.when)}: ` }), `“${D.ask.words}”`), el('p.idea', { textContent: D.idea }), stages.size === 1 && el('p.soft', { textContent: TELL[[...stages][0]] })));
const cards = [], screens = D.items.some((i) => i.screen), sections = [...new Set(D.items.map((i) => i.section || ''))], bar = el('.bar'); if (D.items.length > 1) main.append(bar);
for (const s of sections) {
  const list = el(!screens && D.items.length > 2 ? '.list.two' : '.list');
  for (const item of D.items.filter((i) => (i.section || '') === s)) {
    const chip = el('span.chip', { hidden: true }), card = el(item.columns.filter((c) => !c.old && c.id !== 'today').length > 1 ? 'article.item.wide' : 'article.item', { id: item.id }, el('.head', {}, el(s ? 'h3' : 'h2', { textContent: item.name }), chip), item.line && el('p', { textContent: item.line }), stages.size > 1 && el('p.soft', { textContent: TELL[item.stage] }), ...(item.screen ? screen(item) : plain(item)),
      item.mine?.length && el('.mine', {}, el('b', { textContent: 'I also decided this. Say so if it is wrong.' }), el('ul', {}, item.mine.map((t) => el('li', { textContent: t })))));
    cards.push({ item, card, chip }); list.append(card);
  }
  main.append(el('section', {}, s && el('h2', { textContent: s }), D.sections?.[s] && el('p.soft', { textContent: D.sections[s] }), list));
}
if (D.unseen?.length) main.append(el('footer', {}, el('p', { textContent: `Not checked: ${D.unseen.join(', ')}.` })));
answers(cards, bar, el);
