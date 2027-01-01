// Les films de fin de partie (demande du propriétaire 2026-12-15 : « une vidéo pour chaque chanson, jouée au gagnant,
// sur le thème de la chanson »). Un film par chanson de fin, de la longueur de la chanson, calé sur elle
// (app.audio.endPlaying() : { id, t }), sur sa propre horloge si tout le son est coupé.
// La chanson passe même musique coupée (choix du propriétaire, 2026-12-31 ; musicOn dans audio.js).
// id : 'endDomination' « Hissez le pavillon », 'endReputation' « Les ports vous saluent », 'endLegend' « On chantera
// votre nom », 'endShadow' « Ni foi ni loi », 'end' « Au soleil couchant » (date limite), 'endLost' « Le quai désert ».
// Les images (bigendings.js, un fichier par film) ne se chargent qu'à la fin de la partie.
import { W, H } from './pixel.js';
import { logoMask } from './officepx.js';
import { sceneShipOf } from './sceneship.js';
import { h } from './dom.js';
import { nextFrame } from './pace.js';
import { scenesOn } from './scenes.js';
import { skipperOf } from './bigfilm.js';
import { shipsOf } from '../sim/core.js';
import { ranking } from '../sim/game.js';
import { shipValue } from '../sim/economy.js';
import { officeShot } from './officescene.js';

const RES = 3; // la toile du film : 600 × 336, la finesse de bigfilm.js

// Le film de cette fin : celui de la victoire remportée ; sans victoire, « Le quai désert » si toutes les compagnies des
// joueurs ont fait faillite ou ont été rachetées, sinon « Au soleil couchant » (même règle que endSong dans jukebox.js).
const BY_KIND = { domination: 'endDomination', reputation: 'endReputation', legend: 'endLegend', shadow: 'endShadow' };
export function endFilmOf(state) {
  if (BY_KIND[state.over?.kind]) return BY_KIND[state.over.kind];
  const humans = state.companies.filter((c) => c.human);
  return humans.length && humans.every((c) => c.bankrupt) ? 'endLost' : 'end';
}
// Ce que le film montre : la compagnie gagnante (ou, partie perdue, celle du joueur), ses plus beaux navires, les couleurs
// des autres.
function filmData(app, id) {
  const { state } = app;
  const r = ranking(state);
  const me = state.companies[app.ui.activeCompany];
  const hero = id === 'endLost' ? me || r[0].company : (state.over.winner != null ? state.companies[state.over.winner] : null) || r[0].company;
  const ships = shipsOf(state, hero.id).map((s) => [s, shipValue(state, s)]).sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 3).map((s) => sceneShipOf(state, s));
  const rivals = state.companies.filter((c) => c !== hero).map((c) => c.color); // tous : ceux que « Seul maître à bord » a fait tomber n'étaient plus « en course », et le film montrait des couleurs au hasard
  const office = id === 'endLost' ? officeShot({ tier: hero.level ?? 0, shadow: !!hero.blacklisted, color: hero.color, logo: hero.logo, model: null, held: { record: [], evil: [] } }) : null; // son bureau, vidé
  return { variant: id, captain: skipperOf(hero), color: hero.color, logo: hero.logo, ships, rivals, office };
}

// Le film joue une fois, calé sur la chanson qui joue (app.audio.endPlaying, s'il existe et que c'est bien sa chanson),
// sinon sur sa propre horloge ; « Passer ⏭ » ou Échap le coupent. Puis onDone (l'écran des résultats).
// « Aucun film » (☰ → Scènes) : pas de film, sauf demandé (« Revoir le film »).
export function playEndFilm(app, onDone, { force = false } = {}) {
  const id = endFilmOf(app.state);
  if (!force && !scenesOn()) return onDone();
  if (force) app.audio?.restartEndSong?.(id); // revu : la chanson repart avec lui
  const o = filmData(app, id);
  logoMask(o.logo || 'ancre', 8); // l'emblème se charge avant la première image
  const root = document.getElementById('screen');
  const canvas = h('canvas.ef-canvas', { width: W * RES, height: H * RES, 'aria-hidden': 'true' });
  const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false; g.setTransform(RES, 0, 0, RES, 0, 0);
  const skip = h('button.btn.ghost.cr-skip', { onclick: () => done() }, 'Passer ⏭');
  root.className = 'screen end-film';
  root.replaceChildren(canvas, skip);
  root.hidden = false;
  // Horloge : t = off + temps écoulé depuis base ; recalée sur la chanson quand elle avance et s'écarte de plus de 0,15 s
  // (une chanson finie rend sa durée : le film finit alors sur sa propre horloge).
  let base = 0, off = 0, lastA = null, closed = false, film = null;
  const frame = (now) => {
    if (closed || !root.contains(canvas)) return;
    const a = app.audio?.endPlaying?.();
    let t = off + Math.max(0, now - base) / 1000; // la première image peut porter une heure d'avant base
    if (a && a.id === id && a.t !== lastA) {
      lastA = a.t;
      if (Math.abs(a.t - t) > 0.15) { off = a.t; base = now; t = a.t; }
    }
    const len = film.END_FILM_LENGTH[id];
    if (t >= len + 0.6) { done(); return; }
    film.paintBigEnding(g, Math.min(t, len), o);
    nextFrame(frame);
  };
  // Les images arrivent (écran noir d'ici là, la chanson joue déjà) ; introuvables, on passe aux résultats.
  import('./bigendings.js').then((m) => { film = m; base = performance.now(); if (!closed) nextFrame(frame); }, () => done());
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); } };
  document.addEventListener('keydown', onKey, true);
  function done() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey, true);
    onDone();
  }
}
