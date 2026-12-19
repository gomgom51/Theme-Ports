// La cérémonie du salon naval, le 1er janvier (idée du propriétaire, 2026-12-19) : un grand panneau, presque plein écran
// (« it's only once a year »), qui arrive à sa façon (dans la veine du flash des opportunités, sans le copier). Dedans,
// comme au théâtre, un acte par rideau : les progrès de l'année ; les notes du jury, compagnie par compagnie, un mot sous
// les navires notés 0 ou 1 ; l'ancre du coup de cœur du jury ; le Pavillon d'honneur ; la parade des vainqueurs le long
// des quais sous les confettis ; « à l'an prochain », et le panneau repart comme il est venu. Un brûlot (sim/boatshow.js)
// qui a brûlé : un seul acte après les progrès, le défilé annulé ; pris : une ligne en tête des notes.
// Entrée choisie par le propriétaire (2026-12-19, « Projecteurs », retouchée) : le projecteur des scènes l'annonce, la
// salle s'assombrit, deux faisceaux balaient, le panneau monte lentement comme un navire qu'on lance, puis des rideaux
// rouges s'ouvrent dedans puis s'effacent. Décor autour (son choix, 2026-12-19, « Both ») : un lambrequin de velours frangé
// d'or en haut de l'écran, et de chaque côté des mâts où l'on hisse les couleurs des pays, celles de l'hôte plus grandes.
// Musique : « Le Grand Pavois », sa valse de gala (TRACKS.salon, musique/salon.mp3, faite par l'auteur avec Suno) :
// l'ouverture une fois, la valse en boucle tant que le panneau est là, puis la musique de la partie revient.
// « Suivant » pendant qu'un acte se déroule le montre fini ; le suivant passe à l'acte d'après. Animations coupées
// (☰ → Animations) : chaque acte paraît d'un coup, sans rideaux.
import { h, numMax1, money } from './dom.js';
import { animationsOn } from './motion.js';
import { portName } from '../sim/core.js';
import { defectName } from '../sim/defects.js';
import { SHOW } from '../sim/boatshow.js';
import { PORTS } from '../data/ports.js';
import { flagSVG } from './flags.js';
import { logoBadge } from './logos.js';
import { artForShip } from './shipart.js';
import { sceneShipOf } from './sceneship.js';
import { W, H } from './pixel.js';
import { paintJury, paintParade, paintStuck, JURY_H } from './salonart.js';
import { ORDER } from '../sim/order.js';
import { techShowBody } from './tech.js';

const run = (node, frames, o) => node.animate(frames, { fill: 'both', ...o }).finished.catch(() => {});
const each = (nodes, fn) => Promise.all([...nodes].map(fn));
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const img = (k, cls = '') => h('img', { src: `img/salon/${k}.svg`, alt: '', class: cls, draggable: 'false' });

// ---------- Le décor autour du panneau ----------
// Le lambrequin : des festons de velours en haut de l'écran, frangés d'or, un gland à chaque raccord.
const valance = () => h('div.sal-valance', Array.from({ length: 7 }, () => h('i')));
// Un pavillon qui flotte : tranches verticales du même drapeau, chacune ondule un peu après sa voisine.
const SLICES = 12;
function waving(code, k) {
  const url = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(flagSVG(code))}")`;
  return h('div.sal-flag', { style: `--img: ${url}` }, Array.from({ length: SLICES }, (_, i) => h('i', { style: `--i: ${i}; --k: ${k}` })));
}
// Trois mâts de chaque côté ; le pays hôte au mât le plus haut, près du panneau, son pavillon plus grand ; puis les pays
// des compagnies en lice (ports d'attache) et ceux des autres salons.
function decorOf(state, port) {
  const host = PORTS[port]?.flag;
  const seen = new Set([host]);
  const pool = [...state.companies.map((c) => PORTS[c.homePort]?.flag), ...SHOW.ports.map((p) => PORTS[p]?.flag)].filter((f) => f && !seen.has(f) && seen.add(f));
  const side = (cls, codes, hostAt) => h('div.sal-poles', { class: cls }, codes.map((code, i) => h('div.sal-pole', { class: i === hostAt ? 'host' : '', style: `--n: ${i}` }, [h('span.sal-mast'), waving(code, i)])));
  return h('div.sal-decor', { 'aria-hidden': 'true' }, [side('l', [pool[2] || host, pool[0] || host, host], 2), side('r', [host, pool[1] || host, pool[3] || host], 0), valance()]);
}

// ---------- Rideaux du panneau ----------
// Ouverts, ils se froncent sur les côtés puis s'effacent (choix du propriétaire, 2026-12-19) ; fermés, ils couvrent la page.
const SHUT = { transform: 'none', opacity: 1 }, GATHERED = { transform: 'scaleX(0.075)', opacity: 1 }, GONE = { transform: 'scaleX(0.04)', opacity: 0 };
function curtainsTo(curtains, open, ms = 0, delay = 0) {
  if (!curtains.isConnected) return;
  for (const c of curtains.children) {
    c.getAnimations().forEach((a) => a.cancel());
    Object.assign(c.style, open ? GONE : SHUT);
    if (!ms) continue;
    const frames = open ? [{ ...SHUT, easing: 'cubic-bezier(.45,.05,.3,1)' }, { ...GATHERED, offset: 0.78 }, GONE] : [{ ...GONE, easing: 'cubic-bezier(.5,0,.4,1)' }, { ...GATHERED, offset: 0.2 }, SHUT];
    c.animate(frames, { duration: ms, delay, fill: 'backwards' });
  }
}

// ---------- Entrée et sortie ----------
function enter({ dim, decor, lights, panel, sheen, curtains }) {
  run(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
  run(decor.querySelector('.sal-valance'), [{ transform: 'translateY(-110%)', easing: 'cubic-bezier(.25,.9,.35,1.08)' }, { transform: 'none' }], { duration: 1100, delay: 150 });
  // Les mâts montent du bas, puis les couleurs sont hissées, l'une après l'autre.
  each(decor.querySelectorAll('.sal-pole'), (p, i) => run(p, [{ transform: 'translateY(105%)', easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: 'none' }], { duration: 900, delay: 100 + (i % 3) * 140 }));
  each(decor.querySelectorAll('.sal-flag'), (f, i) => run(f, [{ transform: 'translateY(calc(40 * var(--vh)))', opacity: 0 }, { opacity: 1, offset: 0.1 }, { transform: 'none', opacity: 1 }], { duration: 1500, delay: 700 + (i % 3) * 220, easing: 'cubic-bezier(.4,.1,.3,1)' }));
  const [l, r] = lights.children;
  run(l, [{ transform: 'rotate(-40deg)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'rotate(16deg)', offset: 0.55, easing: 'ease-in-out' }, { transform: 'rotate(-6deg)', offset: 0.8, opacity: 1 }, { transform: 'rotate(4deg)', opacity: 0 }], { duration: 4200, delay: 250 });
  run(r, [{ transform: 'rotate(40deg)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'rotate(-16deg)', offset: 0.55, easing: 'ease-in-out' }, { transform: 'rotate(6deg)', offset: 0.8, opacity: 1 }, { transform: 'rotate(-4deg)', opacity: 0 }], { duration: 4200, delay: 250 });
  // Le panneau monte lentement, comme un navire qu'on met à l'eau, puis les rideaux s'ouvrent.
  run(panel, [
    { transform: 'translateY(calc(100 * var(--vh))) rotate(1.2deg)', easing: 'cubic-bezier(.22,.7,.3,1)' },
    { transform: 'translateY(-12px) rotate(-0.3deg)', offset: 0.78, easing: 'ease-in-out' },
    { transform: 'none' },
  ], { duration: 2000, delay: 600 });
  run(sheen, [{ transform: 'skewX(-20deg) translateX(-160px)' }, { transform: 'skewX(-20deg) translateX(2600px)' }], { duration: 1300, delay: 2500, easing: 'ease-in-out' });
  curtainsTo(curtains, true, 1800, 2750);
}

// La sortie, l'entrée à l'envers : les rideaux se ferment, le panneau redescend, le décor s'en va.
async function leave({ dim, decor, panel, curtains }) {
  curtainsTo(curtains, false, 800);
  await sleep(800);
  const out = [run(panel, [{ transform: 'none', easing: 'cubic-bezier(.55,0,.75,.3)' }, { transform: 'translateY(-12px)', offset: 0.15 }, { transform: 'translateY(calc(100 * var(--vh))) rotate(-1.2deg)' }], { duration: 1300 })];
  out.push(run(decor.querySelector('.sal-valance'), [{ transform: 'none', easing: 'cubic-bezier(.5,0,.75,.3)' }, { transform: 'translateY(-110%)' }], { duration: 800, delay: 700 }));
  decor.querySelectorAll('.sal-flag').forEach((f, i) => out.push(run(f, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(calc(40 * var(--vh)))', opacity: 0 }], { duration: 900, delay: 500 + (i % 3) * 120, easing: 'ease-in' })));
  decor.querySelectorAll('.sal-pole').forEach((p, i) => out.push(run(p, [{ transform: 'none', easing: 'ease-in' }, { transform: 'translateY(105%)' }], { duration: 700, delay: 1200 + (i % 3) * 100 })));
  out.push(run(dim, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 1300 }));
  await Promise.all(out);
}

// ---------- Un acte qui se déroule ----------
// Des actions datées ; finish() joue tout de suite ce qui reste. Chaque action reçoit `instant` (sans animation).
function timeline(motion) {
  const jobs = [];
  let timers = [];
  const play = (j, instant) => { if (!j.done) { j.done = true; j.fn(instant || !motion); } };
  return {
    at(ms, fn) { const j = { fn, done: false }; jobs.push(j); if (motion) timers.push(setTimeout(() => play(j, false), ms)); else play(j, true); },
    finish() { timers.forEach(clearTimeout); timers = []; jobs.forEach((j) => play(j, true)); },
    get busy() { return jobs.some((j) => !j.done); },
    stop() { timers.forEach(clearTimeout); timers = []; },
  };
}
const pop = (el, instant, frames, o) => { if (!instant) el.animate(frames, o); };

// Un tableau du fil des scènes (ui/salonart.js), animé tant qu'il est à l'écran.
function picture(paint, hh, o, motion) {
  const canvas = h('canvas.sal-pic', { width: W, height: hh, 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const t0 = performance.now();
  const frame = () => {
    if (motion && !canvas.isConnected && performance.now() - t0 > 1000) return;
    paint(g, motion ? (performance.now() - t0) / 1000 : 3, o);
    if (motion) requestAnimationFrame(frame);
  };
  frame();
  return canvas;
}

// ---------- Les notes du jury ----------
// Ce qui a coûté à un navire noté 0 ou 1, dit après coup (avant le jour, rien n'est montré : c'est un concours).
function issue(r) {
  if (!r.here) return 'Absent le jour dit';
  if (r.refused) return r.bad ? `Refusé : ${defectName(r.bad)}` : 'Refusé : une avarie grave en vue';
  const bits = [];
  if (r.seen) bits.push(r.seen > 1 ? `${r.seen} avaries en vue` : 'Une avarie en vue');
  if (r.old && r.age != null) bits.push(`${r.age} ans`);
  return bits.join(' · ') || null;
}
function shipRow(state, r) {
  const ship = state.ships.find((s) => s.id === r.id);
  const base = r.anchors - (r.fav ? 1 : 0);
  const slots = Array.from({ length: 5 }, () => img('ancre-vide'));
  const scored = r.here && !r.refused;
  const anc = h('span.sal-anc', scored ? slots : [h('span.sal-stamp', r.here ? 'Refusé' : 'Absent')]);
  const note = base <= 1 ? issue(r) : null;
  const noteEl = note ? h('div.sal-note', note) : null;
  const el = h('div.sal-row', [
    h('span.sal-art', ship ? { html: artForShip(state, ship, { sky: false, slot: 'thumb' }) } : {}),
    h('div.sal-ship', [h('div.sal-name', { 'data-no-tr': '' }, r.name), noteEl]),
    anc,
  ]);
  return { el, r, base, slots, anc, noteEl, scored, shown: 0 };
}
function companyCard(state, cid, res, me) {
  const c = state.companies[cid];
  const sum = h('b', '0');
  const rows = res.rows.map((r) => shipRow(state, r));
  const el = h('div.sal-card.pre', { class: cid === me ? 'me' : '' }, [
    h('div.sal-card-head', [h('span.opp-logo', { html: logoBadge(c.logo, c.color, 30) }), h('span.sal-co', { 'data-no-tr': '' }, c.name), cid === me ? h('span.sal-you', 'Vous') : null, h('span.sal-sum', [sum, img('ancre', 'sal-pip')])]),
    ...rows.map((x) => x.el),
  ]);
  return { el, cid, res, rows, sum };
}
const ROW_STEP = 150;
const FAV_WHY = { crew: 'un équipage aguerri', care: 'un équipage soigneux', home: 'un enfant du pays' };

// ---------- La cérémonie ----------
// Le 1er janvier d'une année où le jury a noté un défilé (state.boatShowLast). Renvoie une promesse : true pour « Voir
// les navires neufs » (l'onglet Neuf du courtier), false sinon.
export function salonCeremony(app, year) {
  const { state } = app, me = app.ui.activeCompany, L = state.boatShowLast;
  return new Promise((resolve) => {
    const motion = animationsOn();
    const dim = h('div.sal-dim');
    const decor = decorOf(state, L.port);
    const lights = h('div.sal-lights', { 'aria-hidden': 'true' }, [h('i'), h('i')]);
    const sheen = h('div.sal-sheen', { 'aria-hidden': 'true' });
    const curtains = h('div.sal-curtains', { 'aria-hidden': 'true' }, [h('i.l'), h('i.r')]);
    const page = h('div.sal-page');
    const nextBtn = h('button.btn.primary', { onclick: () => next() });
    const newBtn = h('button.btn.ghost', { onclick: () => close(true) }, 'Voir les navires neufs');
    const panel = h('div.sal-panel', { role: 'dialog' }, [
      h('div.sal-head', [sheen, h('div.sal-title', `Salon naval ${year}`), h('div.sal-sub', `Le défilé à ${portName(L.port)} · 1er janvier`)]),
      h('div.sal-stage', [page, h('div.sal-foot', [h('button.btn.ghost', { onclick: () => close(false) }, 'Passer'), newBtn, nextBtn]), curtains]),
    ]);
    const root = h('div.sal', [dim, decor, panel, lights]);
    const parts = { root, dim, decor, lights, panel, sheen, curtains };
    let done = false, tl = null, k = -1, teaser = null;
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } };
    function close(v) {
      if (done) return;
      done = true;
      tl?.stop();
      clearInterval(teaser);
      document.removeEventListener('keydown', onKey, true);
      app.audio?.releaseSong?.('salon');
      (motion ? leave(parts) : Promise.resolve()).then(() => { root.remove(); resolve(v); });
    }

    // Les compagnies, de la moins notée à la mieux notée : le Pavillon d'honneur paraît en dernier.
    const cards = Object.entries(L.results).map(([key, res]) => ({ cid: Number(key), res })).filter((x) => state.companies[x.cid])
      .sort((a, b) => a.res.total - b.res.total || state.companies[a.cid].name.localeCompare(state.companies[b.cid].name))
      .map((x) => companyCard(state, x.cid, x.res, me));
    const favCard = L.fav ? cards.find((c) => c.cid === L.fav.cid) : null;
    const favRow = favCard?.rows.find((x) => x.r.id === L.fav.id) || null;
    const winners = L.winners.filter((cid) => state.companies[cid]);
    const verdict = h('div.sal-verdict', [h('div.sal-jury', 'Le jury rend ses notes')]);
    const grid = h('div.sal-cards', { class: cards.length > 6 ? 'many' : '' }, cards.map((c) => c.el));
    const bye = h('div.sal-bye', [h('b', 'À l\'an prochain !'), h('span', `Salon naval ${year + 1}`)]);

    // Un acte change de décor : les rideaux se ferment, la page change, ils se rouvrent. Renvoie le délai avant la suite.
    const scene = (t, content) => {
      if (!motion) { page.replaceChildren(...content); return 0; }
      curtainsTo(curtains, false, 700);
      t.at(720, (instant) => { page.replaceChildren(...content); page.scrollTop = 0; curtainsTo(curtains, true, instant ? 0 : 1300); });
      return 1700;
    };
    const total = (c) => c.rows.reduce((a, x) => a + x.shown, 0);
    const bump = (c, instant) => { c.sum.textContent = String(total(c)); pop(c.sum, instant, [{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 260 }); };
    const verdictLine = (instant, kids, cls = '') => {
      const line = h('div.sal-line', { class: cls }, kids);
      verdict.append(line);
      pop(line, instant, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'ease-out' });
    };
    const farewell = (instant, where) => {
      where.append(bye);
      pop(bye, instant, [{ transform: 'translateY(-40px) scale(0.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    };

    const fire = L.fireship, fireCo = fire ? state.companies[fire.cid] : null;
    const acts = [
      // 1. Les progrès de l'année.
      { label: 'Le défilé', run: () => page.replaceChildren(techShowBody(year)) },
    ];
    acts.push(
      // 2. Les notes, compagnie par compagnie : chaque navire reçoit ses ancres une à une.
      {
        label: favRow ? 'Coup de cœur du jury' : winners.length ? 'Le Pavillon d\'honneur' : 'Au revoir',
        run: (t) => {
          const t0 = scene(t, [h('div.sal-top', [picture(paintJury, JURY_H, { port: L.port, year }, motion), verdict]), grid]);
          const gap = Math.max(600, Math.min(1400, 10000 / Math.max(1, cards.length)));
          cards.forEach((c, i) => {
            const at = t0 + i * gap;
            t.at(at, (instant) => {
              c.el.classList.remove('pre');
              pop(c.el, instant, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
              if (!instant) c.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            });
            for (const x of c.rows) {
              if (!x.scored) t.at(at + 250, (instant) => pop(x.anc.firstChild, instant, [{ opacity: 0, transform: 'scale(2.2) rotate(-8deg)' }, { opacity: 1, transform: 'rotate(-4deg)' }], { duration: 300, easing: 'cubic-bezier(.3,1.4,.5,1)' }));
              for (let a = 0; a < x.base; a++) {
                t.at(at + 250 + a * ROW_STEP, (instant) => {
                  x.slots[a].src = 'img/salon/ancre.svg';
                  x.shown = a + 1;
                  bump(c, instant);
                  pop(x.slots[a], instant, [{ transform: 'scale(1.8)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.5,1)' });
                });
              }
              if (x.noteEl) {
                x.noteEl.style.visibility = 'hidden';
                t.at(at + 250 + 5 * ROW_STEP, (instant) => { x.noteEl.style.visibility = ''; pop(x.noteEl, instant, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); });
              }
            }
          });
          if (!favRow && !winners.length) t.at(t0 + cards.length * gap + 600, (instant) => farewell(instant, grid));
        },
      },
    );
    // 3. Le coup de cœur du jury. D'abord le suspense : une lueur d'or saute d'un navire à l'autre jusqu'à ce que le
    // joueur ouvre le pli (choix du propriétaire, 2026-12-19 : « a button for the jury's favorite to pop … to make his
    // own suspense ») ; puis son ancre d'or tombe sur le navire, après les cinq.
    if (favRow) {
      const pool = cards.flatMap((c) => c.rows.filter((x) => x.r.here && !x.r.refused));
      acts.push({
        label: 'Ouvrir le pli',
        run: (t) => {
          const reveal = h('button.btn.sal-reveal', { onclick: () => next() }, [img('ancre-favori', 'sal-pip'), h('span', 'Ouvrir le pli')]);
          t.at(0, (instant) => verdictLine(instant, [h('b', 'Le jury a un coup de cœur…'), reveal], 'fav tease'));
          if (!motion || pool.length < 2) return;
          let last = null;
          teaser = setInterval(() => {
            last?.el.classList.remove('pick');
            let x = pool[Math.floor(Math.random() * pool.length)]; // un simple effet : le vrai choix est fait (sim/boatshow.js)
            if (x === last) x = pool[(pool.indexOf(x) + 1) % pool.length];
            x.el.classList.add('pick');
            last = x;
          }, 420);
        },
      });
      acts.push({
        label: winners.length ? 'Le Pavillon d\'honneur' : 'Au revoir',
        run: (t) => {
          verdict.querySelector('.sal-line.tease')?.remove();
          t.at(0, (instant) => favRow.el.scrollIntoView({ block: 'nearest', behavior: instant ? 'auto' : 'smooth' }));
          t.at(350, (instant) => {
            const gold = img('ancre-favori', 'fav');
            favRow.anc.append(gold);
            favRow.el.classList.add('fav');
            favRow.shown += 1;
            bump(favCard, instant);
            pop(gold, instant, [{ transform: 'translateY(-220px) scale(2.6) rotate(-35deg)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translateY(6px) scale(1) rotate(6deg)', offset: 0.8 }, { transform: 'none', opacity: 1 }], { duration: 950, easing: 'cubic-bezier(.3,.6,.4,1)' });
          });
          const c = state.companies[favCard.cid], why = favRow.r.fav || [];
          t.at(1100, (instant) => verdictLine(instant, [img('ancre-favori', 'sal-pip'), h('b', 'Coup de cœur du jury'), h('span', favCard.cid === me ? `votre ${favRow.r.name}` : `le ${favRow.r.name} (${c.name})`), h('span.muted', why.length ? why.map((id) => FAV_WHY[id]).join(', ') : 'le jury a simplement craqué')], 'fav'));
          if (!winners.length) t.at(2200, (instant) => farewell(instant, grid));
        },
      });
    }
    // 4. Le Pavillon d'honneur : les vainqueurs en avant, les autres s'effacent ; ce que vous gagnez.
    if (winners.length) {
      const names = winners.map((cid) => state.companies[cid].name);
      acts.push({
        label: 'La parade',
        run: (t) => {
          t.at(0, (instant) => {
            for (const c of cards) {
              if (!winners.includes(c.cid)) { c.el.classList.add('dim'); continue; }
              c.el.classList.add('win');
              const flag = h('div.sal-ribbon', 'Pavillon d\'honneur');
              c.el.append(flag);
              pop(flag, instant, [{ transform: 'translateY(-30px) rotate(-6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.3,1.4,.5,1)' });
              if (!instant) c.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
          });
          t.at(500, (instant) => verdictLine(instant, [h('span.sal-cup', '🏆'), h('b', names.length > 1 ? `Pavillon d'honneur partagé : ${names.join(', ')}` : `Pavillon d'honneur : ${names[0]}`), h('span.sal-n', [String(L.best), img('ancre', 'sal-pip')])], 'win'));
          const mine = L.results[me];
          t.at(900, (instant) => verdictLine(instant, mine ? [h('b', 'Vous :'), h('span.sal-n', [String(mine.total), img('ancre', 'sal-pip')]), h('span.good', `💚 +${numMax1(mine.virtue + (mine.prize || 0) + (mine.lost || 0))}`), winners.includes(me) && !(fire && !fire.caught) ? h('span.good', `🤝 cible +${SHOW.trust} pour un an`) : null] : [h('span.muted', 'Vous n\'aviez inscrit aucun navire.')], 'you'));
        },
      });
      // 5. La parade des vainqueurs le long des quais, sous les confettis ; ou, un brûlot en travers de la passe, leurs
      // navires restent à quai (pas de parade, la vertu du salon leur échappe). « À l'an prochain ».
      const blocked = fire && !fire.caught, mine = L.results[me];
      acts.push({
        label: 'Au revoir',
        run: (t) => {
          if (!blocked) app.audio?.songFinale?.('salon'); // le final de la valse et la foule qui acclame, pendant la parade
          const ships = winners.flatMap((cid) => L.results[cid].rows.filter((r) => r.here && !r.refused).map((r) => ({ r, s: state.ships.find((s) => s.id === r.id) })))
            .filter((x) => x.s).sort((a, b) => b.r.anchors - a.r.anchors).slice(0, SHOW.max).map((x) => sceneShipOf(state, x.s));
          const sub = blocked
            ? fire.cid === me ? `Votre sabotage a fait son œuvre : l'ordre des mers recule de ${-ORDER.moves.fireship}.`
              : winners.includes(me) ? `Pas de parade : la vertu et la confiance du salon vous échappent, 💚 ${numMax1(mine?.lost || 0)}.`
                : `Pas de parade : aucune vertu du salon pour ${names.join(', ')}.`
            : fire?.caught && fireCo ? fire.cid === me ? `Votre sabotage a été déjoué : vertu −${SHOW.fireship.virtue}, amende de ${money(fire.fine)}.`
              : `Un sabotage déjoué avant la parade : ${fireCo.name} est démasquée.` : null;
          const stage = h('div.sal-parade', [
            picture(blocked ? paintStuck : paintParade, H, { port: L.port, ships, year }, motion),
            h('div.sal-caption', blocked ? `Le défilé est bloqué : l'écluse de ${portName(L.port)} ne s'ouvre plus.` : `Le Pavillon d'honneur défile à ${portName(L.port)} : ${names.join(', ')}`),
            sub ? h('div.sal-sub2', { class: fire ? 'fire' : '' }, [h('span', '🧨'), ' ', h('span', sub)]) : null,
          ]);
          const t0 = scene(t, [stage]);
          t.at(t0 + 3200, (instant) => farewell(instant, stage));
        },
      });
    }

    function go(i) {
      tl?.finish();
      clearInterval(teaser);
      root.querySelectorAll('.sal-row.pick').forEach((e) => e.classList.remove('pick'));
      k = i;
      tl = timeline(motion);
      newBtn.hidden = i !== 0;
      nextBtn.textContent = acts[i].label;
      acts[i].run(tl);
    }
    function next() {
      if (tl?.busy) { tl.finish(); return; }
      if (k + 1 < acts.length) go(k + 1); else close(false);
    }

    document.getElementById('dialogs').append(root);
    document.addEventListener('keydown', onKey, true);
    app.audio?.playProjector?.();
    app.audio?.playSong?.('salon', { hold: true });
    go(0);
    if (motion) enter(parts);
    else curtains.remove();
  });
}
