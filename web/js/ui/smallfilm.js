// Le petit écran (choix du propriétaire, 2026-12-25 : « a way for the small movies to still play but not interrupt the player,
// so he doesn't have to click to keep playing ») : un film qui ne demande rien joue au pied de la colonne de gauche, au-dessus du
// classement, puis s'en va seul. Les grands moments et les décisions gardent leur fenêtre au milieu (`big`, ui/scenes.js).
// - Le temps passe à la vitesse 1 pendant le film, puis revient à celle du joueur (« to avoid crowding ») ; arrêté, il le reste.
//   Une vitesse choisie pendant le film l'emporte (keepSpeed).
// - Un clic sur le film arrête le temps et garde le film à l'écran ; un second clic repart comme avant.
// - Plusieurs à la fois : l'un après l'autre ; au-delà de `QUEUE` en attente, un simple message.
// - La souris posée dessus le garde (sans ralentir le temps) ; ⤢ l'ouvre en grand, au milieu, le temps arrêté ; une case
//   propose alors d'y jouer tous les films (choix du propriétaire, 2026-12-31).
// - Une fenêtre s'ouvre par-dessus : le film l'attend. Une longue lettre ou un conseiller qui descend jusqu'à sa place : le film
//   suivant attend qu'elle soit rangée (et le temps garde sa vitesse).
import { h, keyText, toast, windowOpen } from './dom.js';
import { SCENES, drawFilm, filmCanvas, filmLength, filmSound, hushFilm, setCenterFilmsOn } from './scenes.js';
import { rehearse, skipperOf } from './bigfilm.js';
import { visiting } from './guestvisit.js';
import { animationsOn } from './motion.js';
import { localRect, viewport } from './scale.js';

const QUEUE = 2, SLOW = 1, SLIDE = 0.35, GAP = 8; // films en attente ; vitesse du temps ; glissade (s) ; écart entre les cartes (px)
const FREE = { left: 12, bottom: 46, width: 410 }; // sans classement (première partie) : sa place
const TALL = 400; // la hauteur qu'il lui faut sous une lettre ou un conseiller (px)
let queue = [], cur = null, back = 0, kept = false;

// Un petit film joue, ou l'hôte de passage est là (ui/guestvisit.js) : les cartes et les paroles attendent leur tour, le temps passe à la vitesse 1.
export const filmOn = () => !!cur || visiting();
// La hauteur prise au-dessus du classement (px de l'interface) : la colonne des opportunités s'arrête plus haut (ui/opps.js).
export const filmRoom = () => (cur ? cur.box.offsetHeight + GAP : 0);
// Le joueur vient de choisir une vitesse : ce film-ci ne la change plus.
export function keepSpeed() { if (filmOn() || queue.length) { kept = true; back = 0; } }

// o : les options d'une scène (showScene). after(valeur) : la suite d'un bouton ; elle rend true pour garder le temps arrêté.
export function smallFilm(app, kind, o, after = null) {
  const film = { game: app.state, kind, o: { captain: skipperOf(app.company()), ...o }, after };
  if (queue.length < QUEUE + (cur ? 0 : 1)) { queue.push(film); return; }
  const b = o.buttons?.[0], mood = SCENES[kind].mood;
  toast(h('span', words(o).flatMap((x) => [h('span', typeof x === 'string' ? x : x.textContent), ' '])), {
    kind: mood === 'bad' ? 'warn' : mood === 'good' ? 'money' : 'info', timeout: 12000, action: b?.label, onAction: () => press(app, film, b),
  });
}
// Le texte sous l'image : sans la photo épinglée (elle va sur l'image) ni la case « ne plus montrer » (en grand, et dans ☰ → Scènes).
const isPin = (x) => !!x?.classList?.contains('scene-pin');
const words = (o) => (o.content ? [o.content].flat().filter((x) => x && !isPin(x) && x.tagName !== 'LABEL') : [o.text]);
const waits = (app) => app.sceneQueue.length > 0 || windowOpen();
// Sa place : au-dessus du classement, à sa largeur.
function place() {
  const r = localRect(document.getElementById('standings'));
  return r.height ? { left: r.left, bottom: viewport().h - r.top + GAP, width: r.width } : FREE;
}
// La lettre du mois (ui/letter.js) ou le conseiller (ui/advisors.js), en haut de la même colonne, descend jusque-là.
const covered = () => [...document.querySelectorAll('.calm-card:not([hidden]), .adv-box:not([hidden])')].some((e) => localRect(e).bottom > viewport().h - place().bottom - TALL);

// Son décor se peint par morceaux avant qu'il n'arrive : le jeu ne se fige pas.
const ready = ({ kind, o }) => rehearse(() => drawFilm(filmCanvas().g, kind, 0, o));

// Agrandi, le film propose de rester là : la case règle ☰ → Scènes sur « Au milieu ».
const alwaysHere = () => h('label.check', { title: 'Pour revenir en arrière : menu ☰ → Scènes.' }, [h('input', { type: 'checkbox', onchange: (e) => setCenterFilmsOn(e.target.checked) }), h('span', 'Toujours jouer les films ici')]);

function open(app, film) {
  const { kind, o } = film, S = SCENES[kind], { canvas, g } = filmCanvas();
  const over = (on) => (e) => { if (e.pointerType === 'mouse' && cur) cur.over = on; }; // un doigt ne « survole » pas
  const box = h('div.small-film', { class: S.mood || null, role: 'status', onpointerenter: over(true), onpointerleave: over(false) }, [
    h('div.sf-screen', { title: 'Cliquer : arrêter ou relancer le temps', onclick: () => stopOrGo(app) }, [
      canvas, o.content ? [o.content].flat().find(isPin) : null, h('span.sf-stopped', { 'aria-hidden': 'true' }, '❚❚'),
      h('div.sf-keys', [
        h('button', { type: 'button', title: 'Voir en grand (arrête le temps)', 'aria-label': 'Voir en grand', onclick: (e) => { e.stopPropagation(); shut(); app.bigFilm(kind, { ...o, content: [...(o.content ? [o.content].flat() : [h('p', o.text)]), alwaysHere()] }, film.after); } }, '⤢'),
        h('button.shut', { type: 'button', title: 'Fermer', 'aria-label': 'Fermer', onclick: (e) => { e.stopPropagation(); if (cur) cur.gone = true; } }, '✕'),
      ]),
    ]),
    h('div.sf-says', [
      h('div.sf-text', [h('b', o.title || S.title), ...words(o).map((x) => (typeof x === 'string' ? h('p', x) : x))]),
      ...(o.buttons || []).map((b) => h('button.btn.small', { type: 'button', class: b.kind || '', onclick: () => { cur.gone = true; press(app, film, b); } }, keyText(b))),
    ]),
  ]);
  document.body.append(box);
  cur = { ...film, box, g, t: 0, in: animationsOn() ? 0 : 1, out: 0, long: filmLength(kind, o.variant), stopped: false, go: 0, over: false, heard: false, kept: [], hush: () => hushFilm(app, cur.kept), gone: false };
  app.audio.playScene(kind, o.variant);
}
// La vitesse du joueur, sans le ralenti du film (0 : le temps est arrêté).
const normal = (app) => app.speed && (back || app.speed);
function shut() { cur?.hush(); cur?.box.remove(); cur = null; }
// Un clic sur le film : le temps s'arrête et le film reste ; un autre, et il repart s'il était en marche.
function stopOrGo(app) {
  if (!cur) return;
  if (cur.stopped) { cur.stopped = false; if (cur.go) app.setSpeed(cur.go); return; }
  cur.go = normal(app);
  cur.stopped = true;
  if (app.speed) app.setSpeed(0);
}
// Un bouton : le temps s'arrête le temps de la suite, puis repart comme avant, sauf si elle demande de le garder arrêté.
async function press(app, film, b) {
  const was = normal(app);
  app.speed = 0;
  const hold = await film.after?.(b.value);
  if (!hold && was && !app.speed && !app.sceneQueue.length && !app.moneyHold && app.state === film.game && app.mode === 'game') app.speed = was;
}

// À chaque image (dt en secondes) : le film suivant, l'image du moment, sa place, puis la vitesse du temps.
export function filmTick(app, dt) {
  if (app.mode !== 'game' || app.state.over) { queue = []; shut(); back = 0; kept = false; return; }
  queue = queue.filter((f) => f.game === app.state); // une autre partie a été chargée
  if (cur && cur.game !== app.state) shut();
  if (cur || queue.length) {
    const held = waits(app);
    if (!filmOn() && !held && !covered() && ready(queue[0])) open(app, queue.shift());
    if (cur && (!held || cur.gone)) step(app, Math.min(dt, 0.1));
  }
  pace(app);
}
function step(app, dt) {
  const c = cur;
  c.t += dt;
  if (app.speed) c.stopped = false; // le temps est reparti
  c.box.classList.toggle('stopped', c.stopped);
  if (c.t >= c.long && !c.stopped && !c.over) c.gone = true;
  c.heard ||= filmSound(app, c.kind, c.t, c.o.ship, c.kept);
  c.in = Math.min(1, c.in + dt / SLIDE);
  if (c.gone) c.out = animationsOn() ? c.out + dt / SLIDE : 1;
  if (c.out >= 1) { shut(); return; }
  drawFilm(c.g, c.kind, c.t, c.o);
  const at = place();
  c.box.style.left = `${at.left}px`;
  c.box.style.bottom = `${at.bottom}px`;
  c.box.style.width = `${Math.max(at.width, FREE.width - 40)}px`;
  const slid = (1 - c.in) ** 3 + c.out ** 2;
  c.box.style.transform = slid ? `translateX(${-slid * 110}%)` : '';
}
// La vitesse 1 le temps du film (et de ceux qui le suivent, et d'une visite), puis celle d'avant. En silence : le projecteur le dit déjà.
function pace(app) {
  const playing = visiting() || (cur ? cur.t < cur.long || (cur.gone && queue.length > 0) : queue.length > 0 && !covered());
  if (!playing) {
    if (back && app.speed === SLOW) turn(app, back);
    back = 0; kept = false;
  } else if (!kept && app.speed > SLOW) { back = app.speed; turn(app, SLOW); }
}
const turn = (app, v) => { app.speed = v; app.lastSpeed = v; };
