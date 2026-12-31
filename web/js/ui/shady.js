// Interface du commerce gris et noir : offres discrètes, risques affichés
// avant de s'engager (douane, sanctions), décision après une saisie.
import { PORTS, FLAGS } from '../data/ports.js';
import { isSealed } from '../data/goods.js';
import { EMBARGOED, embargoOn, LIFTABLE, ENFORCING, SHADY_PORTS, customsLevel, corruption, gangName } from '../data/sanctions.js';
import { BRIBE, bribeOffers, bribeParts, canBribe, customsMemory, officerKnows } from '../sim/bribe.js';
import { darkPort } from '../sim/dark.js';
import { gangHere, freedAt } from '../sim/gangstars.js';
import { starAt, ladderOf, MAFIA } from '../sim/mafia.js';
import { contractById, portName, pickShipName, assetWorth } from '../sim/core.js';
import { PARCEL_HOLD, detectionChance, seizureFine, sanctionRisk, sanctionPreview, taintActive, isEmbargoed, acceptOffer, resolveCase, caseDays, caseVirtue, firstCatch, seizureVirtue, SEIZURE, taintEnd, markDays, cargoSteps, cargoCustomsK, gangPay, FINE_SHARE, proposeParcel, acceptProposal, PAPERS, papersActive, papersRisk, papersQuote, papersRate, buyPapers } from '../sim/shady.js';
import { Rng } from '../sim/util.js';
import { h, money, date, dialog, toast, dec, pctOf, numMax1 } from './dom.js';
import { flagEl } from './flags.js';
import { crewPic } from './intel.js';
import { showScene, scenesOn, nextOffer } from './scenes.js';
import { sceneShipOf } from './sceneship.js';
import { SKILLS } from '../sim/crew.js';
import { concealEl } from './shiproles.js';
import { parcelLook, parcelScene, parcelMini, STREETS } from './parcelart.js';
import { animationsOn } from './motion.js';
import { deadCard } from './deadship.js';
import { pro, but, reasonsEl, lockEl } from './tile.js';
import { crewHint, justWarn, darkAboardLine } from './risk.js';
import { sealedTransponder } from '../sim/tech.js';
import { orderOf } from '../sim/order.js';
import { coverReady } from '../sim/cover.js';
import { coverLine, COVER_TIP } from './cover.js';

// Le risque, dit par l'équipage : avis général, arrondi, ou précis selon son expérience.
export function riskWords(p, crewLevel) {
  if (crewLevel >= 2) return `${dec(p * 100, p < 0.1 ? 1 : 0)} %`;
  if (crewLevel === 1) return `≈ ${dec(Math.max(5, Math.round(p * 20) * 5))} %`;
  return p < 0.1 ? 'faible' : p < 0.2 ? 'réel' : 'élevé';
}
// Couleur d'un risque de fouille : rouge dès 20 %, orange dès 10 % (aussi ui/dark.js).
export const levelClass = (p) => (p >= 0.2 ? 'neg' : p >= 0.1 ? 'warn-text' : '');
export const customsWord = (flag) => { const c = customsLevel(flag); return c >= 0.3 ? 'stricte' : c >= 0.2 ? 'sérieuse' : c >= 0.12 ? 'moyenne' : 'laxiste'; };

// Tampon « Embargo » à côté du nom d'un navire marqué (un an après un commerce sous embargo), et lui seul.
// Papiers réécrits : le même tampon, une bande de papier collée par-dessus, « Totalement réglo ! » écrit à la main
// (clin d'œil de l'auteur) ; le risque restant au survol (règle n° 1).
export function embargoStamp(state, ship) {
  const taint = taintActive(state, ship);
  if (taint) return h('span.embargo-stamp', { title: `Marqué par l'embargo jusqu'au ${date(taintEnd(taint), true)} : risque d'amende à chaque escale dans un pays qui applique les sanctions.` }, 'Embargo');
  return papersActive(state, ship) ? h('span.embargo-stamp.papered', { title: papersText(state, ship) }, ['Embargo', h('span.papers-strip', h('span', 'Totalement réglo !'))]) : null;
}
// Papiers réécrits : la piste, ce qu'elle coûte si on la remonte, et quand elle s'éteint.
function papersText(state, ship) {
  const P = papersActive(state, ship), fine = money(Math.round((P.fine * PAPERS.fineK) / 10000) * 10000);
  if (P.home) return `Papiers réécrits par la Mafia de votre port d'attache (ancien ${P.oldName}) jusqu'au ${date(P.until, true)} : du travail propre, les inspecteurs ne remontent aucune piste.`;
  return `Papiers réécrits (ancien ${P.oldName}) jusqu'au ${date(P.until, true)} : à chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie, risque de ${dec(PAPERS.trace * 100)} % que les inspecteurs remontent le numéro OMI. Alors : amende de ${fine}, navire retenu ${PAPERS.held} jours, vertu −${-PAPERS.virtue}, puis plus aucun tampon.`;
}

// L'amende d'une prise, rapportée à ce que possède la compagnie (choix du propriétaire 2026-12-09 : une jeune compagnie
// peut mourir d'un colis pris trop tôt ; le risque est permis, mais il doit se lire à sa taille).
export function fineShareLine(state, cid, fine) {
  const share = fine / Math.max(1, assetWorth(state, cid));
  if (share < FINE_SHARE.show) return null;
  return h('div.card-sub.warn-text', share >= FINE_SHARE.sink ? `⚠ Pris, ce colis vous coûterait ${pctOf(share)} de ce que possède votre compagnie : à votre taille, une prise peut la couler.` : `Pris, ce colis vous coûterait ${pctOf(share)} de ce que possède votre compagnie.`);
}
// Lignes de risque (colis caché à bord, navire marqué par un embargo) pour un départ vers `to`.
// La première prise de l'année est légère (sim/shady.js firstCatch) : l'amende d'aujourd'hui pour ce navire, et la règle, une ligne pour
// toutes les offres. Rien tant que la Mafia couvre la première prise : sa ligne le dit déjà (ui/cover.js).
const light = (state, ship) => firstCatch(state, state.companies[ship.owner]);
const fineNow = (state, ship, pay) => seizureFine(pay, light(state, ship));
function lightLine(state, company) {
  if (coverReady(company)) return null;
  return firstCatch(state, company)
    ? h('p.hint', `La première prise de l'année est légère. Les suivantes coûtent ${SEIZURE.next.k} fois la paie et ${SEIZURE.next.virtue} de vertu, jusqu'au 1er janvier.`)
    : h('p.hint.warn-text', `Déjà une prise cette année : l'amende est de ${SEIZURE.next.k} fois la paie jusqu'au 1er janvier.`);
}
// `general` : dire aussi le marquage quand la destination n'applique pas les sanctions (fiche du navire).
// `short` : en-tête de la fiche, une ligne courte chacune, la phrase complète au survol.
export function shadyLines(state, ship, to, { general = true, short = false } = {}) {
  if (short) return shadyShort(state, ship, to);
  const out = [];
  if (ship.contraband && to) {
    const p = detectionChance(ship, to, state.companies[ship.owner], ship.contraband.steps || 0, ship.contraband.customsK ?? 1);
    const dest = ship.contraband.to === to;
    // Morceaux dans des nœuds séparés : chacun se traduit seul (la destination et le niveau de risque varient).
    out.push(h(`div.risk-line.${levelClass(p) || 'x'}`, [
      h('span', dest ? '📦 Colis caché à bord, à livrer ici.' : `📦 Colis caché à bord, à livrer à ${portName(ship.contraband.to)}.`), ' ',
      h('span', `Risque de fouille à ${portName(to)} :`), ' ', h('b', riskWords(p, ship.crew || 0)), '.', crewHint(ship.crew), ' ',
      h('span', `Si la douane le trouve : amende de ${money(fineNow(state, ship, ship.contraband.pay))} et ${PARCEL_HOLD[0]} à ${PARCEL_HOLD[1]} jours d'immobilisation.`),
      light(state, ship) ? h('span', ` C'est l'amende de la première prise de l'année ; la suivante serait de ${money(seizureFine(ship.contraband.pay))}.`) : null,
      canBribe(state.companies[ship.owner], to) ? h('span', ' Un arrangement sera peut-être possible.') : null,
      memoryText(state.companies[ship.owner], to) ? h('span', ` ${memoryText(state.companies[ship.owner], to)}`) : null,
    ]));
    if (!ship.dark || ship.dark.kind === 'vip') out.push(coverLine(state.companies[ship.owner])); // cargaison noire à bord : déjà dit (ui/dark.js darkLines)
  }
  // Retour des sanctions annoncé (sim/events.js) : y commercer après la date marquera le navire (règle n° 1).
  const back = state.embargo?.next?.kind === 'back' ? state.embargo.next : null;
  if (to && back && LIFTABLE.includes(PORTS[to].flag)) out.push(h('div.risk-line.warn-text', `⚖ L'embargo sur ${FLAGS[PORTS[to].flag].name} revient le ${date(back.at, true)} : y commercer après cette date marquera le navire (un contrat signé avant garde ses conditions).`));
  // Navire marqué par un embargo : dit en permanence sur sa fiche, avec la date de fin (règle n° 1).
  const taint = taintActive(state, ship);
  if (taint) {
    const r = to ? sanctionRisk(state, ship, to) : null;
    const where = `⚖ Le ${ship.name} a commercé avec un pays sous embargo (${FLAGS[PORTS[taint.port].flag].name}, le ${date(taint.t, true)}) : sanctionnable jusqu'au ${date(taintEnd(taint), true)}.`;
    if (r) out.push(h('div.risk-line.warn-text', [h('span', where), ' ', h('span', `${FLAGS[PORTS[to].flag].name} applique les sanctions : risque d'amende ${riskWords(r.odds, 2)} (${money(r.fine)}).`)]));
    if (!r && general) {
      const p = sanctionPreview(state, ship, 0);
      out.push(h('div.risk-line.warn-text', [h('span', where), ' ', h('span', `Chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie : risque d'amende ${riskWords(p.odds, 2)} (${money(p.fine)}).`)]));
    }
  }
  // Papiers réécrits : la piste du numéro OMI, dite avant chaque départ vers un pays qui applique les sanctions.
  const pr = to ? papersRisk(state, ship, to) : null;
  if (pr) out.push(h('div.risk-line.warn-text', [h('span', `🕴 Papiers réécrits : ${FLAGS[PORTS[to].flag].name} applique les sanctions.`), ' ', h('span', papersText(state, ship))]));
  else if (general && papersActive(state, ship)) out.push(h('div.risk-line', ['🕴 ', h('span', papersText(state, ship))]));
  if (to) {
    if (isEmbargoed(to) && !isSealed(ship.cargo?.good) && !carriesAid(state, ship)) out.push(h('div.risk-line.warn-text', `⚖ ${FLAGS[PORTS[to].flag].name} est sous embargo : y commercer marquera le navire pendant ${Math.round(markDays(state, ship) / 30)} mois. Pendant ce temps, chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie peut coûter une amende.`));
  }
  return out;
}

// Une aide d'urgence à bord : permise dans un pays sous embargo, le navire n'y est pas marqué.
const carriesAid = (state, ship) => !!contractById(state, ship.cargo?.contractId)?.charity;
// (La cargaison confidentielle du Conseil portée chez un gang n'est écrite nulle part : pas de tampon, sim/trident/elsewhere.js.)
// Les mêmes risques en lignes courtes (en-tête de la fiche) ; le détail au survol.
function shadyShort(state, ship, to) {
  const out = [];
  if (ship.contraband && to) {
    const p = detectionChance(ship, to, state.companies[ship.owner], ship.contraband.steps || 0, ship.contraband.customsK ?? 1);
    out.push(h(`div.risk-line.${levelClass(p) || 'x'}`, { title: coverReady(state.companies[ship.owner]) ? COVER_TIP : `Si la douane le trouve : amende de ${money(fineNow(state, ship, ship.contraband.pay))} et ${PARCEL_HOLD[0]} à ${PARCEL_HOLD[1]} jours d'immobilisation.` }, [h('span', `🕵 Fouille du colis à ${portName(to)} :`), ' ', h('b', riskWords(p, ship.crew || 0))]));
  }
  const taint = taintActive(state, ship);
  if (taint) {
    const r = to ? sanctionRisk(state, ship, to) : null;
    const p = r || sanctionPreview(state, ship, 0);
    out.push(h('div.risk-line.warn-text', { title: `Le ${ship.name} a commercé avec un pays sous embargo (${FLAGS[PORTS[taint.port].flag].name}, le ${date(taint.t, true)}). Chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie : risque d'amende ${riskWords(p.odds, 2)} (${money(p.fine)}).` },
      r ? `⚖ Marqué par l'embargo : amende ${riskWords(r.odds, 2)} à ${portName(to)} (${money(r.fine)})` : `⚖ Marqué par l'embargo jusqu'au ${date(taintEnd(taint), true)}`));
  }
  const P = papersActive(state, ship), pr = P && to ? papersRisk(state, ship, to) : null;
  if (P) out.push(h(`div.risk-line.${pr ? 'warn-text' : 'x'}`, { title: papersText(state, ship) },
    pr ? `🕴 Papiers réécrits : piste ${dec(pr.odds * 100)} % à ${portName(to)} (${money(pr.fine)})` : `🕴 Papiers réécrits jusqu'au ${date(P.until, true)}`));
  if (to && isEmbargoed(to) && !isSealed(ship.cargo?.good) && !carriesAid(state, ship)) out.push(h('div.risk-line.warn-text', { title: 'Pendant ce temps, chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie peut coûter une amende.' }, `⚖ ${FLAGS[PORTS[to].flag].name} est sous embargo : le navire y sera marqué ${Math.round(markDays(state, ship) / 30)} mois`));
  return out;
}

// Les offres discrètes du port où le navire est à quai. Un navire suivi en permanence n'en prend jamais : pas d'offre pour lui.
const offersHere = (state, ship) => (ship.status !== 'port' || !SHADY_PORTS.includes(ship.port) || sealedTransponder(ship) ? []
  : (state.offers || []).filter((o) => o.from === ship.port).sort((a, b) => a.id - b.id));
// L'onglet « Offres discrètes » (choix du propriétaire, 2026-12-24) : là quand il y en a, et tant que le colis pris ici est à
// bord, pour que la carte ne disparaisse pas sous le clic.
export const hasOffersTab = (state, ship) => offersHere(state, ship).length > 0 || (ship.status === 'port' && ship.contraband?.from === ship.port);
// Le lien de la fiche du navire, à côté de l'informateur : seulement quand il y a des offres à prendre.
export function offersLink(app, ship) {
  const n = ship.contraband ? 0 : offersHere(app.state, ship).length;
  return n ? h('button.services-link', { type: 'button', title: 'Un petit colis à cacher à bord, payé en liquide à la livraison.', onclick: () => app.openTab('discret') }, [
    h('span.services-icon', SKILLS.contrebande.icon), h('b', 'Offres discrètes'), n > 1 ? h('span.services-count', String(n)) : null,
  ]) : null;
}

const STOW_MS = 460; // le colis est soulevé, monte à bord (style.css .parcel-card.stowing), puis l'offre est prise
export function offersTab(app, ship) {
  const { state } = app, company = state.companies[ship.owner], here = ship.port, steps = cargoSteps(state, ship);
  const box = h('div.parcel-tab', [h('div.parcel-head', [
    h('h3.pic-title', [crewPic(SKILLS.contrebande.icon), 'Offres discrètes']), // le contrebandier de l'équipage (choix du propriétaire, 2026-12-02)
    concealEl(ship, steps, { short: true }),
  ])]);
  box.append(h('p.hint', { title: 'Un intermédiaire cherche un navire pour un petit colis, à cacher à bord en plus de votre cargaison. Payé en liquide à la livraison. Les cargos le cachent bien mieux que les pétroliers ; un équipage aguerri est plus discret.' }, 'Un petit colis à cacher à bord, payé en liquide à la livraison.'));
  // Dans un port noir, le colis est aussi la clé du tableau du gang (sim/dark.js) : le dire là où on le prend.
  if (darkPort(here) && starAt(company, here) < MAFIA.contactsFrom) {
    const L = ladderOf(company, here), n = L.need.parcel - (L.have.parcel || 0);
    box.append(h('p.hint', n > 1 ? `Un colis livré au départ d'ici gagne la confiance de ${gangName(here)} : encore ${n} colis, et vous serez ✮${MAFIA.contactsFrom}.` : `Un colis livré au départ d'ici gagne la confiance de ${gangName(here)} : encore un, et vous serez ✮${MAFIA.contactsFrom}.`));
  }
  const darkLine = darkAboardLine(company, ship); // une cargaison noire à bord : un colis peut voyager avec
  if (darkLine) box.append(darkLine);
  const just = justWarn(company); // une fois pour toutes les offres : le haut fait perdu au premier colis (règle n° 1)
  if (just) box.append(just);
  const cover = coverLine(company); // une fois pour toutes les offres, elle aussi : elle couvre la compagnie, pas un colis
  if (cover) box.append(cover);
  const rule = lightLine(state, company);
  if (rule) box.append(rule);
  const cards = h('div.parcel-cards'), cb = ship.contraband;
  if (cb) cards.append(h('div.card.parcel-card.owned', [
    h('div.parcel-top', [parcelScene(cb, { aboard: true }), parcelTag(cb.to)]),
    h('div.parcel-row', [h('span.tag.good', 'caché à bord'), h('div.price', money(cb.pay))]),
    h('div.card-sub', `À livrer avant le ${date(cb.deadline, true)}.`),
  ]));
  // Un décor par offre, jamais deux fois de suite le même ; le colis pris garde sa place dans le compte, les autres leur décor.
  let last = -1;
  for (const o of [...offersHere(state, ship), ...(cb ? [cb] : [])].sort((a, b) => a.id - b.id)) {
    last = (o.id + (o.id % STREETS.length === last ? 1 : 0)) % STREETS.length;
    if (o !== cb) cards.append(offerCard(app, ship, o, { street: STREETS[last], steps }));
  }
  box.append(cards);
  return box;
}
// L'étiquette de carton nouée au colis : où il va.
const parcelTag = (to) => h('div.parcel-tag', [flagEl(PORTS[to].flag), ' ', h('span', portName(to))]);
function offerCard(app, ship, o, { street, steps }) {
  const { state } = app, company = state.companies[ship.owner];
  const p = detectionChance(ship, o.to, company, steps, cargoCustomsK(state)), pay = gangPay(state, ship.owner, o.pay), level = ship.crew || 0;
  const take = () => {
    if (card.classList.contains('stowing')) return; // déjà en route
    card.classList.add('stowing');
    setTimeout(() => app.act(() => acceptOffer(state, ship.id, o.id), { sound: 'crates' }), animationsOn() ? STOW_MS : 0);
  };
  const card = h('div.card.parcel-card', { class: ship.contraband ? 'disabled' : null }, [
    h('div.parcel-top', [parcelScene({ ...o, pay }, { street }), parcelTag(o.to)]),
    h('div.parcel-row', [
      h('div.parcel-risk', { title: `Risque de fouille à l'arrivée, et à chaque escale en route.${level ? '' : ' Un équipage mieux formé saurait le chiffrer.'}` }, [
        h('span', 'Risque de fouille :'), ' ', h('b', { class: levelClass(p) }, riskWords(p, level)), ' ', h('span.tag', `douane ${customsWord(PORTS[o.to].flag)}`)]),
      h('div.price', { title: pay > o.pay ? 'Méfait « Menace mondiale » : les gangs vous paient plus, compris dans ce prix.' : null }, money(pay)),
    ]),
    h('div.card-sub', { title: 'Si la douane trouve le colis, à l\'arrivée ou en route.' }, `Pris : amende de ${money(fineNow(state, ship, pay))}, navire retenu ${PARCEL_HOLD[0]} à ${PARCEL_HOLD[1]} jours, vertu −${seizureVirtue(light(state, ship))}.`),
    fineShareLine(state, ship.owner, fineNow(state, ship, pay)),
    ship.contraband ? h('div.card-sub', `À livrer avant le ${date(o.deadline, true)}.`) : null,
    ship.contraband ? lockEl('Un seul colis à la fois') : h('div.parcel-row.end', [
      h('div.card-sub', `À livrer avant le ${date(o.deadline, true)}.`),
      h('button.btn.stow', { onclick: take }, [h('span.stow-hole', parcelMini(o)), h('span', 'Cacher à bord')]),
    ]),
  ]);
  return card;
}

// Papiers réécrits (sim/shady.js) : dans un port louche, le gang rebaptise un navire marqué par l'embargo.
// Le prix ne s'explique pas (choix du propriétaire 2026-12-18 : « believe me my friend, it's the best price you can get ») ;
// le gang dit son propre cours du moment, jamais celui des autres (choix du propriétaire 2026-12-18 : « what kind of Mafia
// would do that? »), et la piste qui reste est écrite en petit au bas de la fenêtre, juste avant de payer. En tête de l'onglet Contrats (au bas, sous la liste des contrats, on ne la voyait pas).
export function papersCard(app, ship) {
  const { state } = app;
  if (state.companies[ship.owner]?.blacklisted) return null;
  const q = papersQuote(state, ship), dead = deadCard(app, ship); // le numéro d'un navire mort (ui/deadship.js) : aussi pour effacer la piste de papiers déjà réécrits
  if (!q) return dead;
  const odds = `${dec(PAPERS.trace * 100)} %`, fine = money(Math.round((q.fine * PAPERS.fineK) / 10000) * 10000);
  const until = date(q.until, true);
  const risk = q.home
    ? `🕴 La Mafia, chez vous : du travail propre. Jusqu'au ${until}, les inspecteurs ne remontent aucune piste.`
    : `Le numéro OMI ne change jamais : jusqu'au ${until}, à chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie, risque de ${odds} que les inspecteurs remontent la piste. Alors : amende de ${fine} (${numMax1(PAPERS.fineK)} × l'amende d'origine), navire retenu ${PAPERS.held} jours, vertu −${-PAPERS.virtue}, puis plus aucun tampon.`;
  // La même chose au bas de la fenêtre, l'amende, les jours retenus et la vertu en gras (demande du propriétaire 2026-12-18).
  const riskEls = q.home ? [h('span', risk)] : [
    h('span', `Le numéro OMI ne change jamais : jusqu'au ${until}, à chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie, risque de ${odds} que les inspecteurs remontent la piste.`),
    ' ', h('span', 'Alors :'), ' ', h('b', `amende de ${fine}`), ' ', h('span', `(${numMax1(PAPERS.fineK)} × l'amende d'origine),`), ' ',
    h('b', `navire retenu ${PAPERS.held} jours`), ', ', h('b', `vertu −${-PAPERS.virtue}`), ', ', h('span', 'puis plus aucun tampon.'),
  ];
  const open = async () => {
    const input = h('input.input', { value: pickShipName(state, new Rng(Date.now()), PORTS[ship.port].flag), maxlength: 24, 'aria-label': 'Nouveau nom' });
    const ok = await dialog({
      title: 'Faire réécrire les papiers ?',
      body: h('div', [
        h('p', `À ${portName(ship.port)}, ${q.gang} rebaptise le ${ship.name} et le passe sous un pavillon de complaisance : ${money(q.cost)}, ${Math.round(q.hours / 24)} jours à quai. Le tampon Embargo est recouvert (amende en jeu aujourd'hui : ${money(q.fine)}).`),
        h('p.mafia-say', '« Crois-moi, mon ami : c\'est le meilleur prix que tu trouveras. »'),
        h('label.field-label', 'Nouveau nom'), input,
        h('p.papers-note', ['* ', ...riskEls, ' ', h('span', `Un nouveau commerce sous embargo fait tomber les papiers ; après le ${until}, tout est oublié.`)]),
        justWarn(state.companies[ship.owner]),
      ]),
      buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: `Payer · ${money(q.cost)}`, value: 'ok', kind: 'pay' }],
    });
    if (ok) app.act(() => buyPapers(state, ship.id, input.value), { sound: 'pay' });
  };
  return h('div', [
    h('h3', '🕴 Papiers réécrits'),
    h('div.card', [
      h('div.card-main', [
        h('div.card-title', `À ${portName(ship.port)}, ${q.gang} peut rebaptiser le ${ship.name}`),
        h('div.card-sub', q.home ? `🕴 La Mafia, chez vous : le tampon Embargo est recouvert et aucune piste ne reste.` : `Le tampon Embargo est recouvert, mais il reste une piste : ${odds} à chaque escale dans un pays qui applique les sanctions, jusqu'au ${until}.`),
        h('div.card-sub', `Prix du moment ici : ${rateWord(papersRate(state, ship.port))}.`),
      ]),
      h('div.card-side', [q.friend ? h('span.tag.mafia-tag', { title: 'Ce que la Mafia pense de vous : elle soigne ses amis.' }, ['🕴 ', h('span', FRIEND_WORDS[q.friend])]) : null, h('div.price', money(q.cost)), h('button.btn.small', { title: risk, disabled: !!ship.busyWhat, onclick: open }, 'Réécrire')]),
    ]),
    dead,
  ]);
}
// Le cours des papiers d'un gang en un mot (sim/shady.js papersRate : 1 = le prix habituel).
const rateWord = (k) => (k < 0.85 ? 'bas' : k < 1.15 ? 'habituel' : k < 1.6 ? 'élevé' : 'en flambée');
// L'amitié de la Mafia (sim/mafia.js MAFIA.friend : niveau 1 à 3) : le mot sur la carte.
const FRIEND_WORDS = [null, 'Client', 'Ami', 'Famille'];

// Ce que la douane d'un port garde de vous (sim/bribe.js), en une phrase, ou null.
function memoryText(company, port) {
  const m = customsMemory(company, port);
  if (!m) return null;
  return m.no ? `Vous y avez essuyé un refus : plus personne n'y prendra votre argent avant le ${date(m.until, true)}.`
    : `Un douanier vous y connaît jusqu'au ${date(m.until, true)} : vos navires y sont fouillés deux fois moins, mais son prix a monté.`;
}
// Fiche du port : douane, corruption, embargo ; company : la compagnie qui regarde.
export function portShadyInfo(id, state, company) {
  const P = PORTS[id], F = FLAGS[P.flag];
  const lines = [];
  if (embargoOn(P.flag)) lines.push(h('p.warn-text', `⚖ Pays sous embargo (${EMBARGOED[P.flag].why}) : ses importations se paient cher, son brut est bradé et le fret y est mieux payé, mais un navire qui y commerce risque des amendes pendant un an dans les pays qui appliquent les sanctions.`));
  if (ENFORCING.has(P.flag)) lines.push(h('p.hint', `${F.name} applique les sanctions : un navire passé par un pays sous embargo dans l'année peut y être mis à l'amende.`));
  lines.push(h('p.hint', `Douane ${customsWord(P.flag)}${corruption(P.flag) > 0.15 ? ', fonctionnaires réputés accommodants' : ''}.${gangHere(state, id) ? ' Des intermédiaires y proposent des colis discrets.' : ''}`));
  const known = memoryText(company, id);
  if (known) lines.push(h('p.hint', { class: officerKnows(company, id) ? '' : 'warn-text' }, ['✉ ', h('span', known), officerKnows(company, id) ? h('span', ` Il sera remplacé si le cap moral dépasse ${BRIBE.lostAt}.`) : null]));
  const free = freedAt(state, id);
  if (free) lines.push(h('p.hint', `🚷 ${state.companies[free.by].name} a chassé ${gangName(id)} : ni colis, ni marchandise volée, ni papiers réécrits ici jusqu'au ${date(free.until, true)}.`));
  if (gangHere(state, id)) lines.push(h('p.hint', `🕴 Papiers réécrits chez ${gangName(id)} : prix du moment ${rateWord(papersRate(state, id))}.`));
  return lines;
}

// Proposition spontanée d'un colis, juste après avoir accepté un contrat. Refuser fait
// parfois doubler l'offre. « Ne plus me proposer » se réactive dans le menu.
export async function maybeProposeParcel(app, ship, to) {
  const { state, ctx } = app;
  if (state.settings.noParcelOffers || !ship || ship.contraband) return;
  const o = app.withRng((rng) => proposeParcel(state, ctx, rng, ship, to));
  if (!o) return;
  const ask = async (offer, insisting) => {
    const p = detectionChance(ship, offer.to, state.companies[ship.owner], cargoSteps(state, ship), cargoCustomsK(state));
    const title = insisting ? 'Il insiste' : 'Une proposition discrète';
    // Le contrebandier de l'équipage (onglet Équipage), en grand à gauche du texte (choix du propriétaire, 2026-11-30).
    const body = h('div.offer-body', [crewPic(SKILLS.contrebande.icon), h('div', [
      h('p', insisting
        ? `L'intermédiaire revient à la charge : il double la mise, ${money(offer.pay)} en liquide pour le même colis.`
        : `Sur le quai, un intermédiaire vous aborde : un petit colis à glisser dans la cargaison du ${ship.name}, pour ${portName(offer.to)}, payé ${money(offer.pay)} en liquide à la livraison (avant le ${date(offer.deadline, true)}).`),
      h('p', [`Risque de fouille à l'arrivée : `, h('b', { class: levelClass(p) }, riskWords(p, ship.crew || 0)), ` (et à chaque escale en route). Si la douane le trouve : amende de ${money(fineNow(state, ship, offer.pay))}, ${PARCEL_HOLD[0]} à ${PARCEL_HOLD[1]} jours d'immobilisation, vertu entachée.`, crewHint(ship.crew)]),
      coverLine(state.companies[ship.owner]),
      lightLine(state, state.companies[ship.owner]),
      concealEl(ship, cargoSteps(state, ship)),
      darkAboardLine(state.companies[ship.owner], ship),
    ])]);
    const buttons = [
      ...(insisting ? [] : [{ label: 'Ne plus me proposer', value: 'jamais', kind: 'ghost' }]),
      { label: 'Refuser', value: 'non', kind: 'ghost' },
      { label: `Accepter · ${money(offer.pay)}`, value: 'oui', kind: 'primary' },
    ];
    // Avec les illustrations, un film annonce la proposition, jamais deux fois de suite le même (pas quand il insiste).
    if (!insisting && scenesOn()) await showScene(app, 'offer', { color: state.companies[ship.owner]?.color, ship: sceneShipOf(state, ship), variant: nextOffer(), parcel: parcelLook(offer), next: true });
    return dialog({ title, body, buttons, wide: true });
  };
  let choice = await ask(o, false);
  if (choice === 'jamais') { state.settings.noParcelOffers = true; toast('Plus de propositions spontanées (réactivables dans le menu).', { timeout: 4000 }); return; }
  if (choice !== 'oui' && o.insist) {
    o.pay *= 2;
    choice = await ask(o, true);
  }
  if (choice === 'oui') {
    const r = app.act(() => acceptProposal(state, ship.id, o));
    if (r?.ok) toast(`Colis caché à bord du ${ship.name}.`, { timeout: 3000 });
  }
}

// Les raisons de la chance d'un arrangement (sim/bribe.js bribeParts), en mots ; les points au survol.
const points = (add) => `${add > 0 ? '+' : '−'}${Math.round(Math.abs(add) * 100)} points de chance`;
const partRow = {
  pays: (p) => (p.add >= 0.5 ? pro('Ici, les douaniers se laissent facilement acheter', `${pctOf(p.add)} de chance au départ, selon le pays.`)
    : but(p.add >= 0.3 ? 'Ici, certains douaniers se laissent acheter' : 'Ici, peu de douaniers se laissent acheter', `${pctOf(p.add)} de chance au départ, selon le pays.`)),
  ordre: (p) => (p.add > 0 ? pro('Les mers sont peu surveillées', points(p.add)) : but('Les mers sont très surveillées', points(p.add))),
  chasse: (p) => but('Chasse aux trafics votée par le conseil : ils se méfient', points(p.add)),
  gang: (p) => pro(`Le gang de la ville parle pour vous (✮${p.n})`, points(p.add)),
};
const ENVELOPES = { mince: 'Enveloppe mince', habituelle: 'Enveloppe habituelle', epaisse: 'Enveloppe épaisse' };

// Décision après une saisie : payer l'amende, ou tenter un arrangement avec l'enveloppe de son choix. Tout est écrit avant
// le clic (règle n° 1) : la chance de chaque enveloppe, ce qu'un oui et un non changent, ici et pour l'année.
export async function openCase(app, caseId) {
  const { state } = app;
  const c = (state.cases || []).find((x) => x.id === caseId);
  if (!c) return;
  const ship = state.ships.find((s) => s.id === c.shipId), company = state.companies[c.company];
  const offers = bribeOffers(state, c), mem = customsMemory(company, c.port), parts = bribeParts(state, company, c.port).filter((p) => partRow[p.id] && Math.abs(p.add) >= 0.02);
  const vain = (o, i) => offers.slice(0, i).some((x) => x.chance >= o.chance); // plus chère sans une chance de plus (bornes BRIBE.odds)
  const fineUp = Math.round(c.fine * BRIBE.refused), keeps = orderOf(state) <= BRIBE.lostAt;
  const choice = await dialog({
    title: 'La douane a trouvé le colis', cls: 'bribe',
    body: (close) => h('div', [
      h('p', [h('span', `À ${portName(c.port)}, les douaniers ont découvert le colis caché à bord du ${ship?.name || 'navire'}.`), ' ', h('b', `Amende : ${money(c.fine)}, ${caseDays(state, c)} jours à quai, vertu −${caseVirtue(c)}.`)]),
      offers.length ? h('p', 'Un douanier laisse entendre qu\'un arrangement est possible. Combien glissez-vous dans l\'enveloppe ?') : h('p.warn-text', memoryText(company, c.port)),
      offers.length ? h('div.bribe-opts', offers.map((o, i) => h(`button.bribe-opt.${o.id}`, { disabled: vain(o, i), onclick: () => close(o.id) }, [
        h('span.bribe-pic', { 'aria-hidden': 'true' }, '✉'), h('span.bribe-name', ENVELOPES[o.id]), h('b.bribe-cost', money(o.cost)),
        vain(o, i) ? h('span.muted', 'Rien de plus à gagner') : h('span.bribe-odds', { class: o.chance >= 0.6 ? 'pos' : o.chance >= 0.35 ? 'warn-text' : 'neg' }, `${pctOf(o.chance)} de chance`),
      ]))) : null,
      offers.length ? reasonsEl([...parts.map((p) => partRow[p.id](p)), mem?.n ? but('Il vous connaît déjà : son prix a monté', `× ${dec(BRIBE.dearer)} à chaque arrangement.`) : null], 5) : null,
      offers.length ? h('div.bribe-after', [
        h('p', [h('b.pos', 'S\'il accepte :'), ' ', h('span', `le navire repart dans ${BRIBE.hours} h, vertu −${BRIBE.virtue.yes}.`), ' ', h('span', keeps ? 'Pendant un an, vos navires sont fouillés deux fois moins ici, mais son prix monte.' : 'Les mers sont trop surveillées pour qu\'il vous rende service ensuite.')]),
        h('p', [h('b.neg', 'S\'il refuse :'), ' ', h('span', `l'enveloppe est perdue, l'amende passe à ${money(fineUp)}, ${caseDays(state, c, BRIBE.refused)} jours à quai, vertu −${caseVirtue(c) + BRIBE.virtue.no}.`), ' ', h('span', 'Plus personne ici ne prendra votre argent pendant un an.')]),
      ]) : null,
      h('p.muted', `Réponse avant le ${date(c.until, true)}, depuis les alertes. Sans réponse, la douane prend l'amende ce jour-là et laisse repartir le navire.`),
    ]),
    buttons: [
      { label: 'Décider plus tard', value: null, kind: 'ghost' },
      { label: `Payer l'amende · ${money(c.fine)}`, value: 'payer', kind: 'pay' },
    ],
  });
  if (!choice) return;
  const r = app.act(() => app.withRng((rng) => resolveCase(state, rng, caseId, choice)), { sound: 'pay' });
  if (r?.ok && choice !== 'payer') toast(r.bribed ? 'L\'arrangement a fonctionné : le navire repart.' : 'Le douanier a refusé : amende et immobilisation majorées.', r.bribed ? {} : { kind: 'bad' });
}
