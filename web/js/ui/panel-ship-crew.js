// Fiche d'un navire, onglet Équipage : le capitaine, l'expérience, les spécialités, ce qu'elles ouvrent (ligne régulière, barre).
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import * as crew from '../sim/crew.js';
import { seaLearnK } from '../sim/home.js';
import { canCaptain, canLine, captainWhy, lineWhy } from '../sim/orders.js';
import { TRAINER, trainerWord } from '../sim/specialty.js';
import { CAPTAIN_NAMES, CREW_LEVELS, SHIP_TYPES } from '../data/ships.js';
import { bar, fold, h, money, num1, payText, promptBox, tips } from './dom.js';
import { captainNamed, nameRefused } from './eggs.js';
import { gradeEl } from './grade.js';
import { hurricaneSetting } from './hurricane.js';
import { crewPic } from './intel.js';
import { captainArrives } from './orders.js';
import { ADVISOR_INFO, advisorPortrait, advisorSay } from './advisors.js';

// ---------- Équipage : expérience et spécialités ----------
// Nom du capitaine : proposé dès le premier point gagné (jamais imposé), modifiable à tout moment.
function captainCard(app, ship) {
  const { state } = app;
  if (ship.owner !== app.ui.activeCompany) return ship.captainName ? h('p.captain-line', [crewPic('🧑‍✈️'), h('span', 'Capitaine'), h('b', { 'data-no-tr': '' }, ship.captainName)]) : null;
  const rename = async () => {
    const v = await promptBox('Nom du capitaine', ship.captainName || '', `Capitaine du ${ship.name}`);
    if (v && !nameRefused(app, ship, v)) { ship.captainName = v.slice(0, 30); captainNamed(app, ship); app.refresh(); }
  };
  if (ship.captainName) {
    return h('p.captain-line', [crewPic('🧑‍✈️'), h('span', 'Capitaine'), h('b', { 'data-no-tr': '' }, ship.captainName),
      h('button.icon-btn.small', { title: 'Renommer le capitaine', 'aria-label': 'Renommer le capitaine', onclick: rename }, '✎')]);
  }
  if ((ship.xp || 0) < crew.XP_STEPS[0]) return null; // pas encore de premier point : rien à proposer
  const used = new Set([...state.ships.map((s) => s.captainName), ...state.companies.flatMap((c) => c.ashore.map((a) => a.captain))].filter(Boolean));
  const free = CAPTAIN_NAMES.filter((n) => !used.has(n));
  const input = h('input.input', { maxlength: 30, placeholder: 'Nom du capitaine', 'aria-label': 'Nom du capitaine' });
  const save = () => {
    const v = input.value.trim();
    if (v && nameRefused(app, ship, v)) { input.value = ''; return; } // « Half-Life 3 » chez Valve (ui/eggs.js)
    if (v) { ship.captainName = v.slice(0, 30); captainNamed(app, ship); app.refresh(); }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  return h('p.captain-line.captain-form', [crewPic('🧑‍✈️'), h('span', { title: 'Son équipage vient de gagner son premier point d\'expérience. Facultatif, modifiable plus tard.' }, 'Donnez un nom au capitaine'), input,
    h('button.btn.small', { title: 'Proposer un nom', onclick: () => { input.value = (free.length ? free : CAPTAIN_NAMES)[Math.floor(Math.random() * (free.length || CAPTAIN_NAMES.length))]; input.focus(); } }, '🎲'),
    h('button.btn.small.primary', { onclick: save }, 'Baptiser')]);
}
// Une spécialité, en une ligne : ce que donne le prochain point, et le 3e niveau, toujours écrit ; tous les niveaux au survol. Les barres
// disent de quel niveau on parle.
function skillGains(id, r) {
  const at = (n, cls) => h('span.sk-gain', { class: cls }, [gradeEl(n, { max: crew.MAX_RANK, title: `Niveau ${n}` }), h('span', crew.rankGives(id, n).map((x, i) => (i ? [' · ', h('span', x)] : h('span', x))).flat())]);
  const top = crew.SKILLS[id].at?.[crew.MAX_RANK];
  if (r >= crew.MAX_RANK) return h('div.card-sub.sk-line', at(r, 'has'));
  return h('div.card-sub.sk-line', [at(r + 1), top && r + 1 < crew.MAX_RANK ? h('span.sk-gain.top', [gradeEl(crew.MAX_RANK, { max: crew.MAX_RANK, title: `Niveau ${crew.MAX_RANK}` }), h('span', top)]) : null]);
}
export function crewSkillsTab(app, ship) {
  const { state } = app;
  const box = h('div');
  const xp = ship.xp || 0, next = crew.nextStep(ship), free = crew.pointsFree(ship);
  const steps = crew.xpSteps(ship), prev = [0, ...steps].filter((x) => x <= xp).pop();
  // Le capitaine en haut de la page (demande du propriétaire, 2026-12-29), puis l'équipage à engager, ses décisions, ses spécialités.
  const cap = captainCard(app, ship);
  if (cap) box.append(cap); // pas encore de premier point : pas de ligne (et surtout pas le mot « null »)
  box.append(...crewLevelsSection(app, ship));
  // L'équipage décide (choix du propriétaire 2026-12-14) : devant un ouragan, le choix gardé pour ce navire.
  box.append(h('h3', 'Décisions'), hurricaneSetting(app, ship));
  // Une ligne : l'expérience, la barre, le point à placer. Comment l'équipage apprend, au survol.
  box.append(h('h3', 'Spécialités'), h('div.xp-line', { title: tips([
    'L\'équipage apprend en mer : à chaque palier, un point pour une spécialité.',
    ship.crew ? `Mieux formé, l'équipage apprend plus vite (${CREW_LEVELS[ship.crew].name}).` : null,
    seaLearnK(state.companies[ship.owner]) > 1 ? `Nation de marins : vos équipages apprennent ${Math.round((seaLearnK(state.companies[ship.owner]) - 1) * 100)} % plus vite.` : null,
    `La première affaire de votre compagnie dans un port donne ${crew.PORT_XP} jours d'expérience à l'équipage.`,
    `${crew.MAX_RANK} niveaux au plus par spécialité, ${steps.length} points en tout. Navire vendu : l'équipage attend votre prochain navire.`,
    steps.length > crew.XP_STEPS.length ? `L'IA de bord en permet ${steps.length - crew.XP_STEPS.length} de plus, à gagner en mer.` : null,
  ]) }, [
    h('span', next ? `${Math.floor(xp)} / ${next} jours d'expérience` : `${Math.floor(xp)} jours d'expérience · tous les points sont gagnés`),
    bar(next ? (xp - prev) / (next - prev) : 1, { good: 0, warn: 0 }),
    free ? h('b.pos', free === 1 ? '1 point à placer' : `${free} points à placer`) : null,
  ]));
  const card = (id) => {
    const S = crew.SKILLS[id], r = crew.rank(ship, id);
    return h('div.card', { class: r ? 'owned' : '', title: S.text }, [crewPic(S.icon),
      h('div.card-main', [
        h('div.card-title', [h('span', S.name), gradeEl(r, { max: crew.MAX_RANK, title: `Niveau ${r} sur ${crew.MAX_RANK}` })]),
        skillGains(id, r),
      ]),
      h('div.card-side', free && r < crew.MAX_RANK ? [h('button.btn.small.primary', { onclick: () => {
        const was = automationOpen(ship);
        const res = app.act(() => crew.train(state, ship.id, id));
        // Vieux briscards : le film dit que le capitaine est là ; scènes coupées, les notifications d'avant.
        if (res?.promoted && captainArrives(app, ship, () => announceAutomation(app, ship, { ...was, captain: true }))) return;
        if (res?.ok) app.audio.play('skill', id); // le son de la spécialité (ui/audio.js) ; pas sous le film du capitaine, qui a le sien
        if (res?.promoted) app.toast(`🧔 L'équipage du ${ship.name} devient vieux briscards : 4e niveau d'équipage, sans hausse de salaire.`, { kind: 'money', timeout: 6000 });
        announceAutomation(app, ship, was);
      } }, 'Former')] : []),
    ]);
  };
  // Un point à placer : toutes les spécialités, avec leur bouton. Sinon, celles que l'équipage a ; le choix à venir, replié
  // (choix du propriétaire, 2026-12-22).
  if (free) box.append(h('div.list', crew.SKILL_IDS.map(card)));
  else {
    const has = crew.SKILL_IDS.filter((id) => crew.rank(ship, id));
    box.append(has.length ? h('div.list', has.map(card)) : h('p.muted', 'Aucune spécialité pour l\'instant.'),
      fold('specialites', `Les ${crew.SKILL_IDS.length} spécialités à choisir`, () => h('div.list', crew.SKILL_IDS.map(card))));
  }
  box.append(automationLine(ship));
  return box;
}

// Ordres permanents : ce qu'il faut pour les gagner, dit ici ; leurs puces n'apparaissent en haut de la fiche
// qu'une fois gagnées, et le joueur en est prévenu (« l'automatisation se mérite »).
const automationOpen = (ship) => ({ line: canLine(ship), captain: canCaptain(ship) });
function announceAutomation(app, ship, was) {
  const now = automationOpen(ship);
  if (now.line && !was.line) app.toast(`↻ Ligne régulière débloquée pour le ${ship.name} : elle apparaît dans la rangée Ordres, en haut de sa fiche.`, { kind: 'money', timeout: 8000 });
  if (now.captain && !was.captain) app.toast(`🧭 Capitaine à la barre débloqué pour le ${ship.name} : il apparaît dans la rangée Ordres, en haut de sa fiche.`, { kind: 'money', timeout: 8000 });
}
// Pas encore gagnés : deux étiquettes, ce qu'il faut au survol ; gagnés, leurs puces sont en haut de la fiche (ui/orders.js).
function automationLine(ship) {
  const line = lineWhy(ship), cap = captainWhy(ship);
  return line || cap ? h('div.chips.locked-orders', [line ? h('span.tag', { title: line }, '🔒 Ligne régulière') : null, cap ? h('span.tag', { title: cap }, '🔒 Capitaine à la barre') : null]) : h('span');
}

// Le niveau de l'équipage : mieux formé, il coûte plus cher, provoque moins d'incidents et lit mieux les dangers. Monter : une formation de quelques
// jours, au port ou en mer, payée au départ (sim/crew.js TRAINING) ; les jours sont sur la touche, puis ce qu'il en reste à côté du nom.
function crewLevelsSection(app, ship) {
  const { state } = app, T = SHIP_TYPES[ship.type], company = state.companies[ship.owner];
  const inPort = ship.status === 'port' || ship.status === 'laidup', goal = crew.crewGoal(ship);
  const daysTo = (lv) => Math.max(1, Math.ceil(crew.trainDays(state, ship, lv)));
  // La première formation avancée, puis la première d'élite : celui qui la donne le dit (sim/specialty.js).
  const train = (lv) => { const r = app.act(() => act.setCrew(state, ship.id, lv)), W = r?.ok ? trainerWord(company, lv) : null; if (W) advisorSay(app, { company: company.id, role: CREW_LEVELS[lv].name, ...W }); };
  const button = (L, lv) => {
    if (lv > goal && !L.unlock) return h('button.btn.small.pay', { title: 'Au port ou en mer, le navire continue son travail. Payé tout de suite ; le nouveau niveau et sa paie commencent à la fin.', onclick: () => train(lv) }, payText(`Former · ${daysTo(lv)} j · ${money(act.crewChangeFee(state, ship, lv))}`));
    if (ship.training && !L.unlock) return null;
    return h('button.btn.small', { disabled: !inPort, title: inPort ? null : 'Au port seulement.', onclick: () => {
      const was = automationOpen(ship);
      app.act(() => act.setCrew(state, ship.id, lv));
      announceAutomation(app, ship, was);
    } }, 'Choisir');
  };
  return [h('h3', 'Équipage'), h('div.list', CREW_LEVELS.map((L, lv) => {
    const cur = (ship.crew || 0) === lv, learning = !cur && lv > (ship.crew || 0) && lv <= goal && !!ship.training;
    // 4e niveau : on ne l'engage pas, la spécialité Vieux briscards au niveau 3 le débloque (montré d'avance).
    const locked = L.unlock && !crew.briscardsUnlocked(ship);
    return h('div.card', { class: cur ? 'owned' : locked ? 'locked' : '', title: tips([L.blurb, locked ? 'Débloqué quand la spécialité Vieux briscards atteint le niveau 3 (plus bas) : sans rien payer, au salaire de base.' : null]) }, [crewPic(L.icon),
      h('div.card-main', [
        h('div.card-title', [h('span', L.name), cur ? h('span.tag.good', 'à bord') : null, learning ? h('span.tag', `encore ${daysTo(lv)} j`) : null, locked ? h('span.tag', '🔒 spécialité au niveau 3') : null]),
        h('div.card-sub.muted', [h('span', `${money(eco.crewDayCost(T, company.flag, lv))}/jour · incidents ${lv ? `−${Math.round((1 - L.safety) * 100)} %` : 'normaux'}`), L.fight ? ' · ' : null, L.fight ? h('span', `défense +${num1(L.fight)}`) : null]),
      ]),
      h('div.card-side', { class: TRAINER[lv] && lv > (ship.crew || 0) && !locked ? 'trained' : null }, [TRAINER[lv] && lv > (ship.crew || 0) && !locked ? h('span.trainer', { title: `Formation donnée par ${ADVISOR_INFO[TRAINER[lv]].name}` }, advisorPortrait(TRAINER[lv], 52)) : null, cur || locked || learning ? null : button(L, lv)]),
    ]);
  }))];
}
