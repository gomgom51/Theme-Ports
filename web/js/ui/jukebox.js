// Juke-box du bureau : rejouer, en boucle ou à la suite, les chansons déjà entendues en jeu
// (débloquées pour toutes les parties). Les autres restent sous cadenas, avec la façon de les entendre.
import { h, dialog } from './dom.js';
import { unlockedTracks, unlockTracks, once } from './profile.js';
import { OFFICE_TIERS, officeTier, MUSIC_LOW } from '../data/offices.js';
import { VICTORY_KINDS } from '../sim/victory.js';
import { orderOf } from '../sim/order.js';
import { eggFor } from '../data/eggs.js';
import { familyIn } from '../sim/mafia.js';
import { versionsOf } from './audio.js';

// id : clé de TRACKS (audio.js) ; title : le titre de la chanson ; role : où on l'entend.
export const JUKEBOX = [
  { id: 'title', title: 'Port d\'attache', role: 'Écran d\'accueil', hint: '' },
  { id: 'tier1', title: 'Chant des Marins', role: 'Le cagibi du quai', hint: 'Commencer une partie' },
  { id: 'tier1v2', title: 'The Sailor\'s Lullaby', role: 'Le cagibi du quai, autre version', hint: 'Commencer une partie' },
  { id: 'tier1v3', title: 'Haul, My Hearts', role: 'Le cagibi du quai, chantée en anglais', hint: 'Commencer une partie' },
  { id: 'tier1v4', title: 'Mon rafiot', role: 'Le cagibi du quai, chantée en français', hint: 'Commencer une partie' },
  { id: 'tier1b', title: 'Chant des Marins (II)', role: 'Le cagibi du quai, seconde chanson', hint: 'Atteindre 10 M$ de valeur nette' },
  { id: 'tier1bv2', title: 'Empty Harbour Tavern', role: 'Le cagibi du quai, seconde chanson, autre version', hint: 'Atteindre 10 M$ de valeur nette' },
  { id: 'tier2', title: 'Harbour Festival Jig', role: 'Le bureau sur le port', hint: 'Atteindre 15 M$ de valeur nette' },
  { id: 'tier2v2', title: 'Dawn Departure', role: 'Le bureau sur le port, autre version', hint: 'Atteindre 15 M$ de valeur nette' },
  { id: 'tier2b', title: 'Harbour Festival Jig (II)', role: 'Le bureau sur le port, seconde chanson', hint: 'Atteindre 23 M$ de valeur nette' },
  { id: 'tier2bv2', title: 'Fresh Air Jig', role: 'Le bureau sur le port, seconde chanson, autre version', hint: 'Atteindre 23 M$ de valeur nette' },
  { id: 'tier3', title: 'Celtic Drive', role: 'Le siège de la compagnie', hint: 'Atteindre 35 M$ de valeur nette' },
  { id: 'tier3v2', title: 'Sunset Quay Jig', role: 'Le siège de la compagnie, autre version', hint: 'Atteindre 35 M$ de valeur nette' },
  { id: 'tier3v3', title: 'Brass Swells of the Highlands', role: 'Le siège de la compagnie, autre version', hint: 'Atteindre 35 M$ de valeur nette' },
  { id: 'tier3v4', title: 'Minor to Major', role: 'Le siège de la compagnie, autre version', hint: 'Atteindre 35 M$ de valeur nette' },
  { id: 'tier3b', title: 'Celtic Drive (II)', role: 'Le siège de la compagnie, seconde chanson', hint: 'Atteindre 55 M$ de valeur nette' },
  { id: 'tier3bv2', title: 'Sunset Harbour Jig', role: 'Le siège de la compagnie, seconde chanson, autre version', hint: 'Atteindre 55 M$ de valeur nette' },
  { id: 'tier3bv3', title: 'Rise of the Valley (live)', role: 'Le siège de la compagnie, seconde chanson, autre version', hint: 'Atteindre 55 M$ de valeur nette' },
  { id: 'tier3bv4', title: 'Rise of the Valley', role: 'Le siège de la compagnie, seconde chanson, autre version', hint: 'Atteindre 55 M$ de valeur nette' },
  { id: 'tier4', title: 'De port en port', role: 'L\'étage de direction', hint: 'Atteindre 100 M$ de valeur nette' },
  { id: 'tier4v2', title: 'Escale aux Caraïbes', role: 'L\'étage de direction, autre version', hint: 'Atteindre 100 M$ de valeur nette' },
  { id: 'tier4b', title: 'Horizon Lumineux', role: 'L\'étage de direction, seconde chanson', hint: 'Atteindre 175 M$ de valeur nette' },
  { id: 'tier4bv2', title: 'Luminous Horizon', role: 'L\'étage de direction, seconde chanson, autre version', hint: 'Atteindre 175 M$ de valeur nette' },
  { id: 'tier5', title: 'Harbour at Dawn', role: 'La tour de verre', hint: 'Atteindre 300 M$ de valeur nette' },
  { id: 'tier5v2', title: 'Fleet at Sunrise', role: 'La tour de verre, autre version', hint: 'Atteindre 300 M$ de valeur nette' },
  { id: 'tier5v3', title: 'Yacht Departure', role: 'La tour de verre, autre version', hint: 'Atteindre 300 M$ de valeur nette' },
  { id: 'tier5v4', title: 'Fleet at Sunrise (II)', role: 'La tour de verre, autre version', hint: 'Atteindre 300 M$ de valeur nette' },
  { id: 'tier0', title: 'Windswept Harbour', role: 'Au bord de la faillite', hint: 'Frôler la faillite (sous 5 M$ de valeur nette, ou le banquier qui s\'inquiète)' },
  { id: 'menace', title: 'Le temps presse', role: 'Un concurrent va gagner', hint: 'Voir un concurrent tout près d\'une victoire' },
  { id: 'domination', title: 'Armada al Viento', role: 'Seul maître à bord en vue', hint: 'Approcher de la victoire « Seul maître à bord »' },
  { id: 'dominationv2', title: 'Armada al Viento (II)', role: 'Seul maître à bord en vue, autre version', hint: 'Approcher de la victoire « Seul maître à bord »' },
  { id: 'reputation', title: 'Le pavillon d\'honneur', role: 'La plus respectée en vue', hint: 'Approcher de la victoire « La plus respectée »' },
  { id: 'legend', title: 'La légende des sept mers', role: 'Compagnie légendaire en vue', hint: 'Approcher de la victoire « Compagnie légendaire »' },
  { id: 'shadow', title: 'La flotte fantôme', role: 'La flotte de l\'ombre en vue', hint: 'Approcher de la victoire « La flotte fantôme »' },
  { id: 'blacklist', title: 'Pavillon noir', role: 'Sur la liste noire', hint: 'Finir sur la liste noire internationale' },
  { id: 'blacklistb', title: 'Pavillon noir (II)', role: 'Deux ans sur la liste noire', hint: 'Rester deux ans sur la liste noire' },
  { id: 'blacklist2', title: 'Liaison secrète', role: 'Sur la liste noire, niveau 2', hint: 'Être sur la liste noire au niveau 2 ou plus' },
  { id: 'blacklist3', title: 'La Negociación', role: 'Sur la liste noire, niveau 3', hint: 'Être sur la liste noire au niveau 3 ou plus' },
  { id: 'blacklist3b', title: 'La Negociación (II)', role: 'Sur la liste noire, niveau 3, seconde chanson', hint: 'Être sur la liste noire au niveau 3 ou plus' },
  { id: 'lawless', title: 'The Harbour March', role: 'La boussole morale s\'effondre', get hint() { return `Voir la boussole morale tomber sous ${LAWLESS_SONG_ORDER}`; } },
  { id: 'pirates', title: 'Toast Beneath the Moon', role: 'La fête des pirates', hint: 'Voir une vague de piraterie' },
  { id: 'familyKP', title: 'The Solemn Vow', role: 'De la famille en Corée du Nord', hint: 'Gagner la quatrième étoile d\'un gang de Corée du Nord' },
  { id: 'familyRU', title: 'The Brother\'s Oath', role: 'De la famille en Russie', hint: 'Gagner la quatrième étoile d\'un gang de Russie' },
  { id: 'familyIR', title: 'Ceremonial Resolve', role: 'De la famille en Iran', hint: 'Gagner la quatrième étoile d\'un gang d\'Iran' },
  { id: 'familyVE', title: 'Dawn Call', role: 'De la famille au Venezuela', hint: 'Gagner la quatrième étoile d\'un gang du Venezuela' },
  { id: 'darkJob', title: 'The Ring and the Star', role: 'Une affaire noire', hint: 'Prendre une affaire noire' },
  { id: 'trident', title: 'Harbour at Dawn', role: 'L\'annonce du Trident des Sept Mers', hint: 'Voir la première annonce du Trident, un 1er juin' },
  { id: 'tridentNight', title: 'A Moment of Triumph', role: 'La nuit du Trident', hint: 'Voir un vainqueur lever un trident, un 15 septembre' },
  { id: 'end', title: 'Au soleil couchant', role: 'Fin à la date limite', hint: 'Voir une partie finir à la date limite, sans victoire' },
  { id: 'endLost', title: 'Le quai désert', role: 'Partie perdue', hint: 'Perdre la partie : faillite ou rachat' },
  { id: 'endDomination', title: 'Hissez le pavillon', role: 'Victoire « Seul maître à bord »', hint: 'Voir une partie finir sur la victoire « Seul maître à bord »' },
  { id: 'endReputation', title: 'Les ports vous saluent', role: 'Victoire « La plus respectée »', hint: 'Voir une partie finir sur la victoire « La plus respectée »' },
  { id: 'endLegend', title: 'On chantera votre nom', role: 'Victoire « Compagnie légendaire »', hint: 'Voir une partie finir sur la victoire « Compagnie légendaire »' },
  { id: 'endShadow', title: 'Ni foi ni loi', role: 'Victoire « La flotte fantôme »', hint: 'Voir une partie finir sur la victoire « La flotte fantôme »' },
  { id: 'credits', title: 'Port d\'attache', role: 'Générique de fin', hint: 'Regarder le générique' },
  { id: 'levelUp', title: 'Level Up', role: 'Un nom bien trouvé', hint: 'Trouver le bon nom pour un navire ou un capitaine' },
];
const byId = Object.fromEntries(JUKEBOX.map((t) => [t.id, t]));

// La chanson d'accueil est toujours là ; les autres, dès qu'on les a entendues une fois.
function unlocked() {
  const set = unlockedTracks();
  set.add('title');
  return set;
}

// Chanson de l'écran de fin (clé de TRACKS dans audio.js), choix du propriétaire 2026-12-15 : celle de la victoire remportée ;
// sans victoire, « Le quai désert » si toutes les compagnies des joueurs ont fait faillite ou ont été rachetées (checkEnd
// dans sim/game.js), sinon victoire.mp3 (« end », la date limite).
const END_SONGS = { domination: 'endDomination', reputation: 'endReputation', legend: 'endLegend', shadow: 'endShadow' };
export function endSong(state) {
  const over = state?.over;
  if (END_SONGS[over?.kind]) return END_SONGS[over.kind];
  const humans = (state?.companies || []).filter((c) => c.human);
  return humans.length && humans.every((c) => c.bankrupt) ? 'endLost' : 'end';
}

const BLACKLIST_SONG_YEARS = 2; // années sur la liste noire avant la seconde chanson
// Les bureaux de l'ombre ont leurs chansons (choix du propriétaire, 2026-12-28) : niveau du bureau → sa chanson. Un niveau absent
// garde « Pavillon noir », puis sa seconde chanson après BLACKLIST_SONG_YEARS.
const SHADOW_OFFICE_SONGS = { 2: 'blacklist2', 3: 'blacklist3' };
// La chanson d'une compagnie sur la liste noire ; tier : son bureau, de 0 à 4 (reachedTier, data/offices.js).
export const blacklistSong = (state, c, tier) => SHADOW_OFFICE_SONGS[tier + 1]
  || (state.t - c.blacklisted.t >= BLACKLIST_SONG_YEARS * 365 * 24 ? 'blacklistb' : 'blacklist');

// Chansons méritées par une compagnie, lues dans la partie elle-même : elles se débloquent même si
// la musique était coupée, si le juke-box jouait autre chose à ce moment-là, ou si la partie date
// d'avant le juke-box. Mêmes étapes que la musique de la partie (musicStep, musicMood dans main.js).
// nw : valeur nette actuelle (en partie) ; sinon, l'historique hebdomadaire suffit.
export const LAWLESS_SONG_ORDER = 20;  // ordre des mers sous lequel « The Harbour March » joue (choix du propriétaire, 2026-12-11)
export function earnedTracks(state, c, nw = null) {
  const ids = [];
  const nws = (c.history || []).map((x) => x.nw).filter(Number.isFinite);
  if (Number.isFinite(nw)) nws.push(nw);
  const peak = nws.reduce((a, b) => Math.max(a, b), 0);
  // Bureaux atteints (un niveau est acquis), et seconde chanson de chaque niveau passé à mi-chemin.
  const top = Math.max(c.level ?? 0, officeTier(peak));
  OFFICE_TIERS.forEach((o, t) => {
    if (t <= top) ids.push(`tier${t + 1}`);
    if (peak >= o.half) ids.push(`tier${t + 1}b`);
  });
  // Au bord de la faillite : sous 5 M$ de valeur nette (là où la chanson joue), ou le banquier qui
  // s'inquiète (avertissement en cours, navire saisi) ; une partie perdue aussi.
  const seized = (c.pastShips || []).some((p) => p.why === 'saisi par la banque');
  if (nws.some((v) => v < MUSIC_LOW) || c.bankerWarned || seized || c.bankrupt) ids.push('tier0');
  // Victoire en vue (alerte à 75 %), ou un concurrent tout près de gagner (alerte à 90 %).
  for (const k of VICTORY_KINDS) if ((c.victoryMarks?.[k] || 0) >= 1) ids.push(k);
  if ((state.companies || []).some((o) => o.id !== c.id && Object.values(o.victoryMarks || {}).some((m) => m >= 2))) ids.push('menace');
  if (c.blacklisted) {
    ids.push('blacklist');
    if (state.t - c.blacklisted.t >= BLACKLIST_SONG_YEARS * 365 * 24) ids.push('blacklistb');
    for (const [level, id] of Object.entries(SHADOW_OFFICE_SONGS)) if (top + 1 >= level) ids.push(id);
  }
  if (orderOf(state) < LAWLESS_SONG_ORDER) ids.push('lawless'); // l'ordre des mers effondré, en ce moment
  // Une vague de piraterie au journal : la chanson de la fête des pirates, même sans l'avoir entendue (musique coupée,
  // illustrations ou événements en « nouvelle »), choix du propriétaire 2026-12-13.
  if ((state.news || []).some((n) => n.ev === 'pirates')) ids.push('pirates');
  if (c.crossed) ids.push('darkJob'); // une affaire noire déjà prise, un jour
  for (const f of familyIn(c)) ids.push(`family${f}`); // la quatrième étoile d'un pays, même sans avoir vu son film
  // La chanson d'un nom (data/eggs.js `song`, « Grand Taurus ») : un navire ou un capitaine de la compagnie qui le porte.
  for (const s of state.ships || []) {
    if (s.owner !== c.id) continue;
    for (const e of [eggFor(s.name, 'ship'), eggFor(s.captainName, 'captain')]) if (e?.song) ids.push(e.song);
  }
  if (state.over) ids.push(endSong(state)); // la chanson de fin qui a joué
  return ids.flatMap(versionsOf); // une chanson méritée l'est avec toutes ses versions
}

// Débloque, pour toutes les parties, ce que les compagnies humaines de cette partie ont mérité.
// nwOf(c) : valeur nette actuelle (facultatif).
export function unlockEarned(state, nwOf = null) {
  const ids = [];
  for (const c of state?.companies || []) if (c.human) ids.push(...earnedTracks(state, c, nwOf ? nwOf(c) : null));
  return unlockTracks(ids);
}

// Une fois par profil : relire toutes les sauvegardes, y compris celles d'avant le juke-box.
// states() : les parties enregistrées (save.js).
export function unlockFromSaves(states) {
  once('jukebox-saves-2', () => { // -2 : relire avec la règle « au bord de la faillite »
    for (const s of states()) { try { unlockEarned(s); } catch { /* sauvegarde abîmée : on passe */ } }
  });
}

export function jukeboxDialog(app) {
  const audio = app.audio;
  let mode = audio.juke?.mode || 'one';
  const next = (id) => {
    const open = unlocked(), list = JUKEBOX.filter((t) => open.has(t.id));
    const i = list.findIndex((t) => t.id === id);
    return list[(i + 1) % list.length]?.id || id;
  };
  const body = h('div.juke-box');
  const render = () => {
    const open = unlocked(), cur = audio.juke?.id || null;
    const n = JUKEBOX.filter((t) => open.has(t.id)).length;
    const pick = (m) => { mode = m; audio.setJukeMode(m); render(); };
    body.replaceChildren(...[
      h('p.small.muted', `Chaque chanson entendue en jeu se débloque ici, pour toutes vos parties : ${n} / ${JUKEBOX.length}.`),
      h('div.juke-modes', [
        h('button.chip', { class: mode === 'one' ? 'on' : '', 'aria-pressed': String(mode === 'one'), onclick: () => pick('one') }, '🔂 En boucle'),
        h('button.chip', { class: mode === 'all' ? 'on' : '', 'aria-pressed': String(mode === 'all'), onclick: () => pick('all') }, '🔁 À la suite'),
      ]),
      cur ? h('p.juke-now', [h('span', '♪ En cours :'), ' ', h('b', { 'data-no-tr': '' }, byId[cur]?.title || cur)]) : h('p.juke-now.muted', 'La musique suit la partie.'),
      audio.settings.music ? null : h('p.small.warn-text', 'La musique est coupée : choisir un morceau la remet.'),
      h('div.list.compact.juke-list', JUKEBOX.map((t) => {
        if (!open.has(t.id)) {
          return h('div.row.juke-row.locked', [
            h('span.juke-btn', { 'aria-hidden': 'true' }, '🔒'),
            h('span.grow', [h('b', '? ? ?'), h('div.small.muted', [h('span', 'Pour l\'entendre :'), ' ', h('span', t.hint)])]),
          ]);
        }
        const playing = cur === t.id;
        return h('div.row.juke-row', { class: playing ? 'playing' : '' }, [
          h('button.juke-btn', {
            title: playing ? 'Arrêter' : 'Écouter', 'aria-label': playing ? 'Arrêter' : 'Écouter',
            onclick: () => { if (playing) audio.stopJuke(); else audio.playJuke(t.id, mode, next); render(); app.refresh(); },
          }, playing ? '⏸' : '▶'),
          h('span.grow', [h('b', { 'data-no-tr': '' }, t.title), h('div.small.muted', t.role)]),
          playing ? h('span.juke-eq', { 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]) : null,
        ]);
      })),
    ].filter(Boolean)); // replaceChildren écrirait « null »
  };
  audio.onJuke = () => { render(); app.refresh(); }; // « à la suite » : le morceau suivant commence
  render();
  dialog({
    title: '🎵 Juke-box', body,
    buttons: [{ label: '⏹ Musique de la partie', value: 'stop', kind: 'ghost' }, { label: 'Fermer', value: null, kind: 'primary' }],
  }).then((v) => {
    if (v === 'stop') audio.stopJuke();
    audio.onJuke = () => app.refresh();
    app.refresh();
  });
}
