// La cérémonie du salon naval, le 1er janvier (idée du propriétaire, 2026-12-19) : un grand panneau, presque plein écran
// (« it's only once a year »), qui arrive à sa façon (dans la veine du flash des opportunités, sans le copier). Dedans,
// comme au théâtre, un acte par rideau : les progrès de l'année ; les notes du jury, compagnie par compagnie, un mot sous
// les navires notés 0 ou 1 ; l'ancre du coup de cœur du jury ; le Pavillon d'honneur ; la parade des vainqueurs le long
// des quais sous les confettis ; « à l'an prochain », et le panneau repart comme il est venu. Un brûlot (sim/boatshow.js)
// qui a brûlé : un seul acte après les progrès, le défilé annulé ; pris : une ligne en tête des notes.
// Entrée choisie par le propriétaire (2026-12-19, « Projecteurs », retouchée) : le projecteur des scènes l'annonce, la
// salle s'assombrit, deux faisceaux balaient, le panneau monte lentement comme un navire qu'on lance, puis le rideau de
// l'année (ui/salonrideau.js) s'ouvre dedans et s'efface. Le premier acte change avec le port hôte (son choix, 2026-12-23,
// ui/salonopening.js) : à l'ouest le navire de l'année dévoilé dans la nef, à l'est son arrivée à l'aube, plein écran.
// Décor autour (son choix, 2026-12-19, « Both ») : une frise en haut de l'écran, assortie au rideau, et de chaque
// côté des mâts où l'on hisse les couleurs des pays, celles de l'hôte plus grandes.
// Musique : « Le Grand Pavois », sa valse de gala (TRACKS.salon, musique/salon.mp3, faite par l'auteur avec Suno) :
// l'ouverture une fois, la valse en boucle tant que le panneau est là, puis la musique de la partie revient.
// « Suivant » pendant qu'un acte se déroule le montre fini ; le suivant passe à l'acte d'après. Animations coupées
// (☰ → Animations) : chaque acte paraît d'un coup, sans rideaux.
import { h, numMax1, money } from './dom.js';
import { animationsOn } from './motion.js';
import { portName } from '../sim/core.js';
import { defectName } from '../sim/defects.js';
import { SHOW } from '../sim/boatshow.js';
import { flagSVG } from './flags.js';
import { logoBadge } from './logos.js';
import { artForShip } from './shipart.js';
import { sceneShipOf } from './sceneship.js';
import { W, H } from './pixel.js';
import { paintJury, paintParade, paintStuck, JURY_H } from './salonart.js';
import { ORDER } from '../sim/order.js';
import { curtainOf, friezeOf } from './salonrideau.js';
import { dawnAct, hallAct, isEastern, nationsOf, picture } from './salonopening.js';

const run = (node, frames, o) => node.animate(frames, { fill: 'both', ...o }).finished.catch(() => {});
const each = (nodes, fn) => Promise.all([...nodes].map(fn));
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const img = (k, cls = '') => h('img', { src: `img/salon/${k}.svg`, alt: '', class: cls, draggable: 'false' });

// ---------- Le décor autour du panneau ----------
// La frise en haut de l'écran, assortie au rideau de l'année.
function valance(state, year, me, motion) {
  const f = friezeOf(state, year, me);
  return h('div.sal-valance', [picture(f.paint, f.w, f.h, f.o, motion, { still: 6, half: true })]);
}
// Un pavillon qui flotte : tranches verticales du même drapeau, chacune ondule un peu après sa voisine.
const SLICES = 12;
function waving(code, k) {
  const url = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(flagSVG(code))}")`;
  return h('div.sal-flag', { style: `--img: ${url}` }, Array.from({ length: SLICES }, (_, i) => h('i', { style: `--i: ${i}; --k: ${k}` })));
}
// Trois mâts de chaque côté ; le pays hôte au mât le plus haut, près du panneau, son pavillon plus grand ; puis les pays
// des compagnies en lice (ports d'attache) et ceux des autres salons.
function decorOf(state, port, top) {
  const [host, ...pool] = nationsOf(state, port);
  const side = (cls, codes, hostAt) => h('div.sal-poles', { class: cls }, codes.map((code, i) => h('div.sal-pole', { class: i === hostAt ? 'host' : '', style: `--n: ${i}` }, [h('span.sal-mast'), waving(code, i)])));
  return h('div.sal-decor', { 'aria-hidden': 'true' }, [side('l', [pool[2] || host, pool[0] || host, host], 2), side('r', [host, pool[1] || host, pool[3] || host], 0), top]);
}

// ---------- Entrée et sortie ----------
// Les gestes de l'entrée ; le rideau s'ouvre OPEN_AT ms après le début, quand le panneau s'est posé.
const OPEN_AT = 2750;
const hoistValance = (decor) => run(decor.querySelector('.sal-valance'), [{ transform: 'translateY(-110%)', easing: 'cubic-bezier(.25,.9,.35,1.08)' }, { transform: 'none' }], { duration: 1100, delay: 150 });
// Les mâts montent du bas, puis les couleurs sont hissées, l'une après l'autre.
function hoistFlags(decor) {
  each(decor.querySelectorAll('.sal-pole'), (p, i) => run(p, [{ transform: 'translateY(105%)', easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: 'none' }], { duration: 900, delay: 100 + (i % 3) * 140 }));
  each(decor.querySelectorAll('.sal-flag'), (f, i) => run(f, [{ transform: 'translateY(calc(40 * var(--vh)))', opacity: 0 }, { opacity: 1, offset: 0.1 }, { transform: 'none', opacity: 1 }], { duration: 1500, delay: 700 + (i % 3) * 220, easing: 'cubic-bezier(.4,.1,.3,1)' }));
}
function sweepLights(lights) {
  [1, -1].forEach((s, i) => run(lights.children[i], [{ transform: `rotate(${-40 * s}deg)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `rotate(${16 * s}deg)`, offset: 0.55, easing: 'ease-in-out' }, { transform: `rotate(${-6 * s}deg)`, offset: 0.8, opacity: 1 }, { transform: `rotate(${4 * s}deg)`, opacity: 0 }], { duration: 4200, delay: 250 }));
}
// Le panneau monte lentement, comme un navire qu'on met à l'eau ; un reflet passe sur son titre.
function launch(panel, sheen, ms, delay) {
  run(panel, [
    { transform: 'translateY(calc(100 * var(--vh))) rotate(1.2deg)', easing: 'cubic-bezier(.22,.7,.3,1)' },
    { transform: 'translateY(-12px) rotate(-0.3deg)', offset: 0.78, easing: 'ease-in-out' },
    { transform: 'none' },
  ], { duration: ms, delay });
  run(sheen, [{ transform: 'skewX(-20deg) translateX(-160px)' }, { transform: 'skewX(-20deg) translateX(2600px)' }], { duration: 1300, delay: delay + ms - 100, easing: 'ease-in-out' });
}

// La sortie, l'entrée à l'envers : le rideau se ferme, le panneau redescend, le décor s'en va. À l'est, le port s'efface avec
// la salle ; quitté dès l'ouverture, c'est le rideau plein écran qui se ferme sur lui, puis remonte.
async function leave({ dim, decor, panel, curtain, dawn, wide, risen }) {
  (risen ? curtain : wide).shut(800);
  await sleep(800);
  const out = [];
  if (risen) {
    out.push(run(panel, [{ transform: 'none', easing: 'cubic-bezier(.55,0,.75,.3)' }, { transform: 'translateY(-12px)', offset: 0.15 }, { transform: 'translateY(calc(100 * var(--vh))) rotate(-1.2deg)' }], { duration: 1300 }));
    decor.querySelectorAll('.sal-flag').forEach((f, i) => out.push(run(f, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(calc(40 * var(--vh)))', opacity: 0 }], { duration: 900, delay: 500 + (i % 3) * 120, easing: 'ease-in' })));
    decor.querySelectorAll('.sal-pole').forEach((p, i) => out.push(run(p, [{ transform: 'none', easing: 'ease-in' }, { transform: 'translateY(105%)' }], { duration: 700, delay: 1200 + (i % 3) * 100 })));
    if (dawn) out.push(run(dawn.el, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 1100 }));
  } else out.push(run(dawn.el, [{ transform: 'none', easing: 'cubic-bezier(.5,0,.75,.3)' }, { transform: 'translateY(calc(-102 * var(--vh)))' }], { duration: 900, delay: 150 }));
  out.push(run(decor.querySelector('.sal-valance'), [{ transform: 'none', easing: 'cubic-bezier(.5,0,.75,.3)' }, { transform: 'translateY(-110%)' }], { duration: 800, delay: risen ? 700 : 250 }));
  out.push(run(dim, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: risen ? 1300 : 700 }));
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
// Le 1er janvier d'une année où le jury a noté un défilé (state.boatShowLast). Renvoie une promesse tenue à la fermeture.
// Pas de bouton vers l'onglet Neuf : il fermait toute la cérémonie dès les progrès (choix du propriétaire 2026-12-21).
export function salonCeremony(app, year) {
  const { state } = app, me = app.ui.activeCompany, L = state.boatShowLast;
  return new Promise((resolve) => {
    const motion = animationsOn();
    const dim = h('div.sal-dim');
    const decor = decorOf(state, L.port, valance(state, year, me, motion));
    const lights = h('div.sal-lights', { 'aria-hidden': 'true' }, [h('i'), h('i')]);
    const sheen = h('div.sal-sheen', { 'aria-hidden': 'true' });
    // À l'est, tout s'ouvre sur le port, plein écran ; le panneau ne monte qu'à l'acte du jury.
    const eastern = isEastern(L.port), curtain = motion ? curtainOf(state, L.port, year) : null, wide = motion && eastern ? curtainOf(state, L.port, year, { wide: true }) : null;
    const page = h('div.sal-page');
    const nextBtn = h('button.btn.primary', { onclick: () => next() });
    const foot = h('div.sal-foot', [h('button.btn.ghost', { onclick: () => close() }, 'Passer'), nextBtn]);
    const dawn = eastern ? dawnAct(state, year, L.port, motion, wide, foot) : null;
    const hall = eastern ? null : hallAct(state, year, L.port, motion, OPEN_AT + (curtain?.times.lead ?? 0));
    const stage = h('div.sal-stage', [page, dawn ? null : foot, motion ? curtain.el : null]);
    const panel = h('div.sal-panel', { role: 'dialog', class: hall ? 'hall' : 'below' }, [
      h('div.sal-head', [sheen, h('div.sal-title', `Salon naval ${year}`), h('div.sal-sub', `Le défilé à ${portName(L.port)} · 1er janvier`)]),
      stage,
    ]);
    if (dawn) decor.classList.add('bare');
    const root = h('div.sal', [dim, dawn?.el, decor, panel, lights]);
    const parts = { dim, decor, panel, curtain, dawn, wide, risen: !dawn };
    let done = false, tl = null, k = -1, teaser = null;
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    function close() {
      if (done) return;
      done = true;
      tl?.stop();
      clearInterval(teaser);
      document.removeEventListener('keydown', onKey, true);
      app.audio?.releaseSong?.('salon');
      (motion ? leave(parts) : Promise.resolve()).then(() => { root.remove(); resolve(); });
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

    // Un acte change de décor : le rideau se ferme, la page change, il se rouvre. À l'est, la première fois, le panneau
    // monte devant le port, rideau fermé. Renvoie le délai avant la suite.
    const show = (content) => { panel.classList.remove('hall'); page.replaceChildren(...content); page.scrollTop = 0; };
    const scene = (t, content) => {
      if (!parts.risen) {
        parts.risen = true;
        dawn.clear(!motion);
        stage.insertBefore(foot, page.nextSibling);
        panel.classList.remove('below');
        decor.classList.remove('bare');
        show(content);
        if (!motion) return 0;
        hoistFlags(decor);
        launch(panel, sheen, 1500, 250);
        t.at(1850, (instant) => curtain.open(instant ? 300 : curtain.times.again));
        return 1400 + curtain.times.again;
      }
      if (!motion) { show(content); return 0; }
      const { shut, again } = curtain.times;
      curtain.shut();
      t.at(shut + 20, (instant) => { show(content); curtain.open(instant ? 300 : again, instant ? 0 : 120); });
      return shut + again - 300;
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
      // 1. Le progrès de l'année, montré par un navire (ui/salonopening.js).
      { label: 'Le défilé', run: (t) => { if (hall) page.replaceChildren(...hall.nodes); (hall || dawn).reveal(t); } },
    ];
    acts.push(
      // 2. Les notes, compagnie par compagnie : chaque navire reçoit ses ancres une à une.
      {
        label: favRow ? 'Coup de cœur du jury' : winners.length ? 'Le Pavillon d\'honneur' : 'Au revoir',
        run: (t) => {
          const t0 = scene(t, [h('div.sal-top', [picture(paintJury, W, JURY_H, { port: L.port, year }, motion), verdict]), grid]);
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
          t.at(900, (instant) => verdictLine(instant, mine ? [h('b', 'Vous :'), h('span.sal-n', [String(mine.total), img('ancre', 'sal-pip')]), h('span.good', `💚 +${numMax1(mine.virtue + (mine.prize || 0) + (mine.lost || 0))}`), winners.includes(me) ? h('span.good', `🤝 cible +${SHOW.trust} pour un an`) : null] : [h('span.muted', 'Vous n\'aviez inscrit aucun navire.')], 'you'));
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
            ? fire.cid === me ? `Votre sabotage a fait son œuvre : la boussole morale recule de ${-ORDER.moves.fireship}.`
              : winners.includes(me) ? `Pas de parade : la vertu du salon vous échappe, 💚 ${numMax1(mine?.lost || 0)} ; la confiance du Pavillon vous reste.`
                : `Pas de parade : aucune vertu du salon pour ${names.join(', ')}.`
            : fire?.caught && fireCo ? fire.cid === me ? `Votre sabotage a été déjoué : vertu −${SHOW.fireship.virtue}, amende de ${money(fire.fine)}.`
              : `Un sabotage déjoué avant la parade : ${fireCo.name} est démasquée.` : null;
          const stage = h('div.sal-parade', [
            picture(blocked ? paintStuck : paintParade, W, H, { port: L.port, ships, year }, motion),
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
      nextBtn.textContent = acts[i].label;
      acts[i].run(tl);
    }
    function next() {
      if (tl?.busy) { tl.finish(); return; }
      if (k + 1 < acts.length) go(k + 1); else close();
    }

    document.getElementById('dialogs').append(root);
    document.addEventListener('keydown', onKey, true);
    // À l'est, les boutons n'arrivent qu'avec le panneau de bois : d'ici là, un clic sur le port montre l'acte fini.
    dawn?.el.addEventListener('click', (e) => { if (tl?.busy && !e.target.closest('button')) tl.finish(); });
    app.audio?.playProjector?.();
    app.audio?.playSong?.('salon', { hold: true });
    go(0);
    if (!motion) return;
    run(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
    hoistValance(decor);
    sweepLights(lights);
    if (dawn) return;
    hoistFlags(decor);
    launch(panel, sheen, 2000, 600);
    curtain.open(curtain.times.open, OPEN_AT);
  });
}
