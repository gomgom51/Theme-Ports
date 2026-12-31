// La Mafia à l'écran (sim/mafia.js, choix du propriétaire 2026-12-10) : l'étoile de chaque gang et ses avantages (page du
// port, page de la flotte fantôme), la carte « Vos contacts » de l'onglet Contrats d'un navire à quai dans une ville de
// gang (l'étoile, ce qu'il manque pour la suivante, le bouton, l'attente, les services trouvés), et la fenêtre d'un service.
// Les missions ne se voient qu'en activant les contacts ; la page du port ne montre que l'étoile et ses avantages.
// Le partenariat (sim/mafia.js PARTNER) : le compte des ventes que le gang a vues, sa part sur une vente, l'étiquette des
// destinations et la fenêtre des trois sorties (faire les cargaisons, payer, refuser).
// Thème de la Mafia partout (fond --shady, or --shady-gold, titres en --serif).
import { h, money, num, date, dialog, toast, pctOf } from './dom.js';
import { starEl } from './mafiastar.js';
import { risk } from './tile.js';
import { riskWords } from './shady.js';
import { RESPECT_TIP, frontsText } from './lowrespect.js';
import { MAFIA, STAR_NAMES, STAR_PERKS, FAVOURS, starAt, ladderOf, regainText, contactsWhy, contactsDays, startContacts, stopWait, favourFor, acceptFavour, declineFavour, hideoutOdds, PARTNER, partnerTake, partnerState, partnerKeep, payOffPartner, refusePartner } from '../sim/mafia.js';
import { darkPort, vendettaOf, DARK } from '../sim/dark.js';
import { coverOwed } from '../sim/cover.js';
import { gangName } from '../data/sanctions.js';
import { portName, shipById } from '../sim/core.js';
import { coverNote } from './cover.js';
import { SUPPLY } from '../sim/supplies.js';
import { supplyButton } from './supplies.js';

// Les avantages en deux mots (le texte entier au survol).
const PERK_SHORT = { 2: 'Papiers moins chers', 3: 'Retard pardonné', 4: 'Jamais fouillé' };
const MISSION_WORDS = { parcel: 'colis', favour: 'services', dark: 'affaires noires', any: 'missions au choix' };
// Ce que les contacts rapportent à chaque étoile : le texte de la bulle, et la ligne de la carte avec les étoiles dessinées
// (le ✮ du texte est l'étoile d'or de la réputation, ui/icons : jamais pour un gang là où l'on peut dessiner l'argent).
const FINDS = {
  2: 'un service : un prêt, une enveloppe à porter ou une planque',
  3: 'une affaire noire de ✮3, ou un service tant qu\'il en manque un',
  4: 'une affaire de ✮4 une fois sur trois, sinon de ✮3',
};
const s15 = (n) => starEl(n, { size: 16 });
const FIND_NODES = {
  2: () => [FINDS[2]],
  3: () => [s15(3), ' une affaire noire, ou un service tant qu\'il en manque un'],
  4: () => [s15(4), ' une fois sur trois, sinon ', s15(3)],
};

// Les trois avantages, ceux de votre étoile allumés.
export const perkChips = (lv) => h('div.mafia-perks', [2, 3, 4].map((n) => h('span.mafia-perk', { class: n <= lv ? 'on' : null, title: `✮${n} ${STAR_NAMES[n]} : ${STAR_PERKS[n]}` }, [starEl(n, { size: 15 }), h('span', PERK_SHORT[n])])));
// L'en-tête d'un gang : son étoile, le nom de l'étoile, le gang.
export function gangHead(company, port) {
  const lv = starAt(company, port);
  return h('div.mafia-head', [starEl(lv, { size: 34, title: lv ? `✮${lv} · ${STAR_NAMES[lv]}` : 'Ce gang ne vous connaît pas.' }), h('div', [
    h('div.mafia-name', lv ? STAR_NAMES[lv] : 'Inconnu'),
    h('div.mafia-gang', `${gangName(port)} · ${portName(port)}`), // nom du gang : article minuscule (milieu de phrase)
  ])]);
}
// La fiche d'un gang vue de loin (page du port, page de la flotte fantôme) : l'étoile et ses avantages, rien d'autre.
// compact : la page de la flotte fantôme (huit gangs) : l'étoile et son nom, les avantages sont dits une fois en tête.
export function gangCard(state, company, port, extra = [], { compact = false } = {}) {
  const lv = starAt(company, port);
  if (compact) return h('div.mafia-card.compact', [gangHead(company, port), ...extra]);
  return h('div.mafia-card', [
    gangHead(company, port),
    perkChips(lv),
    lv < MAFIA.contactsFrom ? h('p.small.mafia-dim', 'Livrez des colis discrets partis d\'ici pour ouvrir vos contacts.') : null,
    lv ? h('p.small.mafia-dim', { title: RESPECT_TIP }, frontsText(lv)) : null, // partout : ses sociétés-écrans (sim/lowrespect.js)
    coverNote(company), // la première prise étouffée (sim/cover.js)
    ...extra,
  ]);
}

// Ce qu'il manque pour l'étoile suivante : une puce par sorte de mission.
function ladderRow(company, port) {
  const L = ladderOf(company, port);
  if (!L.need) return h('p.small.mafia-dim', 'Au sommet : vous êtes de la famille.');
  return h('div.mafia-ladder', { title: L.need.any ? `Un rival a pris cette étoile. ${regainText()}` : null }, [h('span', ['Vers ', starEl(L.lv + 1, { size: 18 }), ' :']), ...Object.entries(L.need).map(([k, n]) => {
    const have = Math.min(n, L.have[k] || 0);
    return h('span.mafia-step', { class: have >= n ? 'done' : null }, `${MISSION_WORDS[k]} ${have}/${n}${have >= n ? ' ✓' : ''}`);
  })]);
}

// Un service trouvé, en une ligne, avec son bouton.
function favourRow(app, f) {
  const { state } = app;
  const F = FAVOURS[f.kind], q = favourFor(state, f);
  const what = f.kind === 'pret' ? `Prêter ${money(f.amount)}, rendu dans ${MAFIA.loan.days} jours avec ${Math.round(MAFIA.loan.rate * 100)} %`
    : f.kind === 'enveloppe' ? `Porter une enveloppe à ${portName(f.to)} · ${money(f.pay)}`
      : `${f.days} jours à quai, cales vides · ${money(f.pay)}`;
  return h('div.mafia-favour', [
    h('div', [h('b', `${F.icon} ${F.name}`), ' ', h('span', what), h('div.small.mafia-dim', q.ok ? `Proposé jusqu'au ${date(f.until, true)}.` : q.why)]),
    h('button.btn.small', { onclick: () => favourDialog(app, f.id) }, 'Voir…'),
  ]);
}

// La carte « Vos contacts » (onglet Contrats d'un navire à quai dans une ville de gang).
export function contactsCard(app, ship) {
  const { state } = app;
  const port = ship.port, company = state.companies[ship.owner];
  if (!port || ship.status !== 'port' || !darkPort(port) || !company?.human) return null;
  const lv = starAt(company, port);
  const box = h('div.mafia-card.contacts', [gangHead(company, port), perkChips(lv)]);
  if (!lv) { box.append(h('p.small.mafia-dim', 'Ce gang ne vous connaît pas. Livrez un colis discret parti d\'ici (onglet « Offres discrètes »).')); return box; }
  box.append(ladderRow(company, port));
  if (coverOwed(company)) box.append(coverNote(company));
  const v = vendettaOf(state, company, port);
  // L'attente en cours : les contacts, ou la planque (l'arrêter ne coûte rien, mais la planque ne compte pas).
  if (ship.busyWhat === 'contacts') {
    box.append(h('div.mafia-wait', [h('span', `Vos hommes cherchent. Réponse avant le ${date(ship.busyUntil, true)}.`), h('button.btn.small.ghost', { onclick: () => app.act(() => stopWait(state, ship.id)) }, 'Arrêter')]));
  } else if (ship.busyWhat === 'planque' && ship.hideout) {
    box.append(h('div.mafia-wait', [h('span', [`🕳 Planque jusqu'au ${date(ship.busyUntil, true)} : ${money(ship.hideout.pay)} à la fin. Descente de police : `, h('b', riskWords(ship.hideout.odds, ship.crew || 0)), '.']),
      h('button.btn.small.ghost', { title: 'Le navire est libre, mais la planque ne compte pas et ne paie rien.', onclick: () => app.act(() => stopWait(state, ship.id)) }, 'Arrêter')]));
  } else if (lv >= MAFIA.contactsFrom) {
    const why = contactsWhy(state, ship);
    const [a, b] = contactsDays(company, port);
    box.append(h('div.mafia-go', [
      h('button.btn.mafia-btn', { disabled: !!why, title: why, onclick: () => app.act(() => app.withRng((rng) => startContacts(state, rng, ship))) }, [starEl(lv, { size: 18 }), h('span', 'Activer vos contacts')]),
      h('div.small', { title: `${num(a)} à ${num(b)} jours à quai${a < MAFIA.contacts.days[0] ? ' (deux fois moins chez vous)' : ''}. Trois fois sur quatre, vos hommes reviennent avec ${FINDS[Math.min(4, lv)]}, rien que pour vous, gardé ${MAFIA.contacts.keep} jours. Sinon, rien : une autre escale.` },
        [`${num(a)} à ${num(b)} jours à quai · 3 fois sur 4 : `, ...FIND_NODES[Math.min(4, lv)](), '.']),
      why && !v ? h('div.small.mafia-dim', why) : null,
    ]));
  }
  if (lv >= SUPPLY.star && !v && !ship.busyWhat) box.append(supplyButton(app, ship)); // armes et carburant pour les pirates (ui/supplies.js)
  if (v) box.append(h('p.small.neg', 'Vendetta dans ce pays : la Mafia veut votre sang, pas vos services.'));
  const mine = (company.favours || []).filter((f) => f.port === port && f.until > state.t && (f.kind === 'pret' || f.shipId === ship.id));
  if (mine.length) box.append(h('div.mafia-favours', mine.map((f) => favourRow(app, f))));
  const loans = (company.mafiaLoans || []).filter((L) => L.port === port);
  for (const L of loans) box.append(h('p.small', `💰 Prêt de ${money(L.amount)} : rendu le ${date(L.due, true)}${L.late ? ' (déjà en retard)' : ` avec ${money(L.back - L.amount)} d'intérêts`}.`));
  return box;
}

// La fenêtre d'un service : tout ce qu'il coûte et rapporte, et ce qui arrive s'il tourne mal (règle n° 1).
export async function favourDialog(app, favourId) {
  const { state } = app;
  const company = app.company(), f = (company?.favours || []).find((x) => x.id === favourId);
  if (!f) return toast('Ce service n\'est plus proposé.', { kind: 'warn' });
  const F = FAVOURS[f.kind], ship = shipById(state, f.shipId), q = favourFor(state, f);
  const L = MAFIA.loan;
  const lines = f.kind === 'pret' ? [
    h('p', [`${gangName(f.port)} a besoin de liquide. Prêtez-lui `, h('b', money(f.amount)), ` : il vous le rend le ${date(state.t + L.days * 24, true)} avec `, h('b.pos', money(Math.round(f.amount * L.rate))), ' d\'intérêts.']),
    h('p.warn-text', `Mais la Mafia paie quand elle veut : une fois sur deux, ${Math.round(L.lateDays / 30)} mois de retard ; une fois sur dix, jamais. Un prêt jamais rendu compte alors pour deux services.`),
    h('p.small.mafia-dim', 'Pas d\'infamie, pas de vertu perdue. Le prêt compte comme service dès qu\'il est fait.'),
  ] : f.kind === 'enveloppe' ? [
    h('p', [`Une enveloppe pour un fonctionnaire de ${portName(f.to)} (${num(f.nm)} milles d'ici) : à remettre avant le ${date(state.t + f.days * 24, true)}. `, h('b.pos', money(f.pay)), ' pour la course.']),
    h('p', 'Le navire la prend avec n\'importe quelle cargaison ou contrat. Personne ne fouille une enveloppe.'),
    h('p.warn-text', `En retard : rapportez-la à ${portName(f.port)} dans les ${MAFIA.envelope.back} jours, sinon ${gangName(f.port)} vous retire une étoile.`),
  ] : [
    h('p', [`Le ${ship?.name || 'navire'} reste ${f.days} jours à quai, cales vides, pour les affaires du gang : `, h('b.pos', money(f.pay)), ` (${money(MAFIA.hideout.perDay)} par jour).`]),
    ship ? h('p.warn-text', ['Descente de police : ', h('b', riskWords(hideoutOdds(state, ship), ship.crew || 0)), ' (plus le navire est discret, moins elle vient). Si elle descend : rien à votre nom, mais le navire repart à vide vers le port ouvert le plus proche, et le service ne compte pas.']) : null,
    h('p.small.mafia-dim', 'Vous pouvez l\'arrêter quand vous voulez : elle ne compte pas et ne paie rien.'),
  ];
  const body = h('div', [...lines, q.ok ? h('p.small.mafia-dim', `Proposé jusqu'au ${date(f.until, true)}.`) : h('p.warn-text', q.why)]);
  const v = await dialog({ title: `${F.icon} ${F.name} · ${portName(f.port)}`, body, dark: true, buttons: [
    { label: 'Refuser', value: 'no', kind: 'ghost' }, { label: 'Plus tard', value: null, kind: 'ghost' },
    { label: f.kind === 'pret' ? `Prêter ${money(f.amount)}` : 'Accepter', value: 'yes', kind: 'primary', attrs: { disabled: !q.ok } },
  ] });
  if (v === 'no') { app.act(() => declineFavour(state, company.id, f.id)); return; }
  if (v !== 'yes') return;
  const r = app.act(() => acceptFavour(state, company.id, f.id), { sound: f.kind === 'pret' ? 'pay' : null });
  if (!r?.ok) return;
  toast(f.kind === 'pret' ? `${money(f.amount)} prêtés à ${gangName(f.port)}.` : f.kind === 'enveloppe' ? `L'enveloppe est à bord du ${ship.name}. Cap sur ${portName(f.to)} quand vous voulez.` : `Le ${ship.name} reste à quai pour ${gangName(f.port)}.`, { timeout: 6000 });
}

// ---------- Le partenariat ----------
const GANG_KEEPS = (company, port) => pctOf(1 - partnerKeep(company, port));
// Où en est la compagnie avec le gang de ce port (page du port, carte de la cargaison) : les ventes qu'il a vues, ou les
// cargaisons dues, dans un cadre aux couleurs de la Mafia (.mafia-line). Rien tant qu'il n'a rien vu.
export function partnerLine(state, company, port) {
  const st = partnerState(state, company, port);
  if (!st || (!st.owed && !st.deals)) return null;
  const G = gangName(port);
  if (st.owed) return h('div.mafia-line', `🕴 Associé de ${G} : ${st.owed} cargaison${st.owed > 1 ? 's' : ''} d'au moins ${money(st.min)} à vendre ici avant le ${date(st.until, true)}, dont elle garde ${GANG_KEEPS(company, port)} du bénéfice. Ou ${money(st.cost)} pour en finir.`);
  if (st.deals >= PARTNER.free) return h('div.mafia-line.alert', `🕴 Ventes avec bénéfice vues ici par ${G} : ${st.deals} sur ${PARTNER.free}. Vendre encore ici avec bénéfice avant le ${date(st.fades, true)} : tout le bénéfice pour elle, puis ${st.next} cargaisons dont elle garde ${GANG_KEEPS(company, port)} du bénéfice.`);
  return h('div.mafia-line', `🕴 Ventes avec bénéfice vues ici par ${G} : ${st.deals} sur ${PARTNER.free} en ${PARTNER.window} jours. Au-delà, la suivante sera pour elle.`);
}
// L'étiquette d'une destination (achat, débouchés, appareiller) : la prochaine vente y est pour le gang, ou vous y êtes associé.
// Ce que le gang prendra sur une vente ici : en étiquette (listes de ports) ou en raison (tuile du négoce, ui/tile.js).
const RACKET_TIP = (G) => `Ventes avec bénéfice vues ici par ${G} en ${PARTNER.window} jours : ${PARTNER.free}. Le bénéfice de la prochaine sera pour elle, et le partenariat commence.`;
const LOAD_TIP = (company, port) => `Associé de ${gangName(port)} : elle garde ${GANG_KEEPS(company, port)} du bénéfice de vos cargaisons vendues ici.`;
export function partnerTag(state, company, port) {
  const g = partnerTake(state, company, port);
  if (!g) return null;
  return g.kind === 'racket'
    ? h('span.tag.bad', { title: RACKET_TIP(gangName(port)) }, '🕴 pour le gang')
    : h('span.tag.warn', { title: LOAD_TIP(company, port) }, '🕴 associé');
}
export function partnerReason(state, company, port) {
  const g = partnerTake(state, company, port);
  if (!g) return null;
  return g.kind === 'racket'
    ? risk('🕴', 'Le gang prendra tout le bénéfice de cette vente', RACKET_TIP(gangName(port)))
    : risk('🕴', `Le gang garde ${GANG_KEEPS(company, port)} du bénéfice de cette vente`, LOAD_TIP(company, port));
}
// La part du gang sur cette vente (carte de la cargaison, bilan du négoce), dite avant de vendre.
export function gangCutLine(state, ship, q) {
  const g = q?.gang;
  if (!g || (g.kind === 'racket' && g.taken <= 0)) return null;
  const company = state.companies[ship.owner], port = ship.port, G = gangName(port), st = partnerState(state, company, port);
  return g.kind === 'racket'
    ? h('div.mafia-line.alert', [h('span.tag.bad', '🕴 pour le gang'), ` Tout le bénéfice de cette vente pour ${G} (${money(g.taken)}), puis ${st?.next ?? PARTNER.loads} cargaisons vendues ici dont elle garde ${GANG_KEEPS(company, port)} du bénéfice.`])
    : h('div.mafia-line', [h('span.tag', '🕴 associé'), ` Pour ${G} : ${money(g.taken)} du bénéfice. Votre généreuse part : `, h('b', money(g.kept)), '.']);
}
// Les trois sorties du partenariat (règle n° 2), avec ce que chacune coûte (règle n° 1). Ouverte au début du partenariat,
// puis depuis les notifications importantes.
export async function partnerDialog(app, port) {
  const { state } = app;
  const company = app.company(), st = partnerState(state, company, port);
  if (!st?.owed) return toast('Plus rien à régler avec ce gang.', { kind: 'warn' });
  const G = gangName(port), lv = starAt(company, port), grudgeTo = state.t + PARTNER.grudgeDays * 24;
  const seize = pctOf(DARK.grudgeSeize);
  const body = h('div', [
    h('p', [h('i', '« Désormais, nous sommes associés. »'), ` À ${portName(port)}, ${G} prend sa part de vos affaires.`]),
    h('p', ['Vendez ici ', h('b', `${st.owed} cargaison${st.owed > 1 ? 's' : ''} d'au moins ${money(st.min)}`), ` avant le ${date(st.until, true)} : elle garde ${GANG_KEEPS(company, port)} de leur bénéfice. Les ${pctOf(partnerKeep(company, port))} restants : « votre généreuse part ».`]),
    h('ul.small', [
      h('li', [h('b', 'Faire les cargaisons'), ...(lv < PARTNER.starCap ? [' : elle vous fera monter d\'une étoile, ', starEl(lv + 1, { size: 15 }), ` ${STAR_NAMES[lv + 1]}.`] : [` : pas d'étoile de plus, elle ne fait pas monter au-delà de ✮${PARTNER.starCap} pour si peu.`])]),
      h('li', [h('b', `Payer ${money(st.cost)}`), ' : le bénéfice qu\'elle attendait de ces cargaisons. Fini tout de suite, sans étoile.']),
      h('li', [h('b', 'Refuser'), ` : elle vous en voudra jusqu'au ${date(grudgeTo, true)}, avec ${seize} de risque de saisie à chaque escale ici. Cargaisons pas vendues à temps : la même chose.`]),
    ]),
    h('p.small.mafia-dim', `Un nouveau partenariat avec ${G} dans l'année : ${st.next} cargaisons.`),
  ]);
  const v = await dialog({ title: `🕴 Votre associé · ${portName(port)}`, body, dark: true, buttons: [
    { label: 'Refuser', value: 'no', kind: 'ghost' },
    { label: `Payer · ${money(st.cost)}`, value: 'pay', kind: 'ghost', attrs: { disabled: company.cash < st.cost, title: company.cash < st.cost ? `Il faut ${money(st.cost)} en caisse.` : null } },
    { label: 'Faire les cargaisons', value: null, kind: 'primary' },
  ] });
  if (v === 'pay' && app.act(() => payOffPartner(state, company.id, port), { sound: 'pay' })?.ok) toast(`Le partenariat est fini : ${G} empoche ${money(st.cost)}.`, { timeout: 6000 });
  if (v === 'no' && app.act(() => refusePartner(state, company.id, port))?.ok) toast(`Refusé. Mais ${G} n'oubliera pas : ${seize} de risque de saisie à chaque escale à ${portName(port)} jusqu'au ${date(grudgeTo, true)}.`, { kind: 'warn', timeout: 8000 });
}
