// Interface du commerce gris et noir : propositions discrètes, risques affichés
// avant de s'engager (douane, sanctions), décision après une saisie.
import { PORTS, FLAGS } from '../data/ports.js';
import { EMBARGOED, embargoOn, LIFTABLE, ENFORCING, SHADY_PORTS, customsLevel, corruption, gangName } from '../data/sanctions.js';
import { darkPort } from '../sim/dark.js';
import { starAt, ladderOf, MAFIA } from '../sim/mafia.js';
import { portName, pickShipName, assetWorth } from '../sim/core.js';
import { detectionChance, seizureFine, sanctionRisk, sanctionPreview, taintActive, isEmbargoed, acceptOffer, resolveCase, taintEnd, markDays, cargoSteps, cargoCustomsK, gangPay, FINE_SHARE, proposeParcel, acceptProposal, PAPERS, papersActive, papersRisk, papersQuote, buyPapers, GAP, gapRisk } from '../sim/shady.js';
import { Rng } from '../sim/util.js';
import { h, money, date, dialog, toast, dec, pctOf } from './dom.js';
import { flagEl } from './flags.js';
import { crewPic } from './intel.js';
import { showScene, scenesOn } from './scenes.js';
import { sceneShipOf } from './sceneship.js';
import { SKILLS } from '../sim/crew.js';
import { concealEl } from './shiproles.js';
import { starEl } from './mafiastar.js';
import { hasEquip, equipOff } from '../sim/equipment.js';
import { crewHint, justWarn, darkAboardLine } from './risk.js';
import { sealedTransponder } from '../sim/tech.js';

// Le risque, dit par l'équipage : avis général, arrondi, ou précis selon son expérience.
export function riskWords(p, crewLevel) {
  if (crewLevel >= 2) return `${dec(p * 100, p < 0.1 ? 1 : 0)} %`;
  if (crewLevel === 1) return `≈ ${dec(Math.max(5, Math.round(p * 20) * 5))} %`;
  return p < 0.1 ? 'faible' : p < 0.2 ? 'réel' : 'élevé';
}
const levelClass = (p) => (p >= 0.2 ? 'neg' : p >= 0.1 ? 'warn-text' : '');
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
  return `Papiers réécrits (ancien ${P.oldName}) jusqu'au ${date(P.until, true)} : à chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie, risque de ${dec(PAPERS.trace * 100)} % que les inspecteurs remontent le numéro OMI. Alors : amende de ${fine}, navire retenu ${PAPERS.held[0]} à ${PAPERS.held[1]} jours, vertu −${-PAPERS.virtue} et le tampon revient.`;
}

// Trou dans la trace (sim/shady.js GAP) : avant de basculer le transpondeur en mer, puis en route.
export const gapWarn = () => `Basculer le transpondeur en mer laisse un trou dans la trace jusqu'à l'arrivée. Dans un pays qui applique les sanctions, 1 risque sur ${Math.round(1 / GAP.odds)} que les inspecteurs le remarquent : amende de ${money(GAP.fine)}, navire retenu ${GAP.held} jours, et le transpondeur ne compte pas à cette escale. Ailleurs, le trou s'oublie à l'arrivée. Allumé au port et gardé tout le voyage, il n'en laisse aucun.`;
export const gapShort = () => `En mer, le basculer laisse un trou dans la trace : contrôle 1 fois sur ${Math.round(1 / GAP.odds)} à l'arrivée dans un pays qui applique les sanctions (${money(GAP.fine)}, ${GAP.held} jours retenu).`;
const gapText = (r, to) => `Le transpondeur a basculé en mer : à ${portName(to)}, 1 risque sur ${Math.round(1 / r.odds)} que les inspecteurs remarquent le trou dans la trace. Alors : amende de ${money(r.fine)}, navire retenu ${r.held} jours, et le transpondeur ne compte pas à cette escale.`;

// L'amende d'une prise, rapportée à ce que possède la compagnie (choix du propriétaire 2026-12-09 : une jeune compagnie
// peut mourir d'un colis pris trop tôt ; le risque est permis, mais il doit se lire à sa taille).
export function fineShareLine(state, cid, fine) {
  const share = fine / Math.max(1, assetWorth(state, cid));
  if (share < FINE_SHARE.show) return null;
  return h('div.card-sub.warn-text', share >= FINE_SHARE.sink ? `⚠ Pris, ce colis vous coûterait ${pctOf(share)} de ce que possède votre compagnie : à votre taille, une prise peut la couler.` : `Pris, ce colis vous coûterait ${pctOf(share)} de ce que possède votre compagnie.`);
}
// Lignes de risque (colis caché à bord, navire marqué par un embargo) pour un départ vers `to`.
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
      h('span', `Si la douane le trouve : amende de ${money(seizureFine(ship.contraband.pay))} et 10 à 25 jours d'immobilisation.`),
      corruption(PORTS[to].flag) > 0.15 ? h('span', ' Un arrangement sera peut-être possible.') : null,
    ]));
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
    if (r && beaconIdle(ship)) out.push(beaconHint());
    else if (general) {
      const p = sanctionPreview(state, ship, 0);
      out.push(h('div.risk-line.warn-text', [h('span', where), ' ', h('span', `Chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie : risque d'amende ${riskWords(p.odds, 2)} (${money(p.fine)}).`)]));
    }
  }
  if (ship.contraband && to && beaconIdle(ship) && !(taint && sanctionRisk(state, ship, to))) out.push(beaconHint());
  // Papiers réécrits : la piste du numéro OMI, dite avant chaque départ vers un pays qui applique les sanctions.
  const pr = to ? papersRisk(state, ship, to) : null;
  if (pr) out.push(h('div.risk-line.warn-text', [h('span', `🕴 Papiers réécrits : ${FLAGS[PORTS[to].flag].name} applique les sanctions.`), ' ', h('span', papersText(state, ship))]));
  else if (general && papersActive(state, ship)) out.push(h('div.risk-line', ['🕴 ', h('span', papersText(state, ship))]));
  const gr = to ? gapRisk(ship, to) : null;
  if (gr) out.push(h('div.risk-line.warn-text', ['📡 ', h('span', gapText(gr, to))]));
  if (to) {
    if (isEmbargoed(to)) out.push(h('div.risk-line.warn-text', `⚖ ${FLAGS[PORTS[to].flag].name} est sous embargo : y commercer marquera le navire pendant ${Math.round(markDays(state, ship) / 30)} mois. Pendant ce temps, chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie peut coûter une amende.`));
  }
  return out;
}

// Les mêmes risques en lignes courtes (en-tête de la fiche) ; le détail au survol.
function shadyShort(state, ship, to) {
  const out = [];
  if (ship.contraband && to) {
    const p = detectionChance(ship, to, state.companies[ship.owner], ship.contraband.steps || 0, ship.contraband.customsK ?? 1);
    out.push(h(`div.risk-line.${levelClass(p) || 'x'}`, { title: `Si la douane le trouve : amende de ${money(seizureFine(ship.contraband.pay))} et 10 à 25 jours d'immobilisation.` }, [h('span', `🕵 Fouille du colis à ${portName(to)} :`), ' ', h('b', riskWords(p, ship.crew || 0))]));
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
  const gr = to ? gapRisk(ship, to) : null;
  if (gr) out.push(h('div.risk-line.warn-text', { title: gapText(gr, to) }, `📡 Trou dans la trace : contrôle 1 sur ${Math.round(1 / gr.odds)} à ${portName(to)} (${money(gr.fine)})`));
  // En mer, l'allumer laisserait un trou dans la trace : le dire avec la suggestion (règle n° 1).
  else if (beaconIdle(ship) && to && (ship.contraband || (taint && sanctionRisk(state, ship, to)))) out.push(h('div.risk-line', { title: ship.status === 'sea' ? `Allumé (onglet Équipement), il rend les amendes et les contrôles en mer plus rares, mais augmente le risque d'abordage. ${gapWarn()}` : 'Allumé (onglet Équipement), il rend les amendes et les contrôles en mer plus rares, mais augmente le risque d\'abordage.' }, '📡 Transpondeur « discret » coupé'));
  if (to && isEmbargoed(to)) out.push(h('div.risk-line.warn-text', { title: 'Pendant ce temps, chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie peut coûter une amende.' }, `⚖ ${FLAGS[PORTS[to].flag].name} est sous embargo : le navire y sera marqué ${Math.round(markDays(state, ship) / 30)} mois`));
  return out;
}

// Transpondeur « discret » installé mais coupé : le rappeler quand il servirait (règle n° 1 : le joueur
// sait ce qu'il peut faire contre le risque).
const beaconIdle = (ship) => hasEquip(ship, 'brouilleur') && equipOff(ship, 'brouilleur');
const beaconHint = () => h('div.risk-line', '📡 Le transpondeur « discret » est coupé. Allumé (onglet Équipement), il rend les amendes et les contrôles en mer plus rares, mais augmente le risque d\'abordage.');

// Propositions discrètes du port (onglet Contrats).
export function offersSection(app, ship) {
  const { state } = app;
  const here = ship.port;
  if (!SHADY_PORTS.includes(here)) return null;
  const offers = (state.offers || []).filter((o) => o.from === here);
  const box = h('div');
  box.append(h('h3.pic-title', [crewPic(SKILLS.contrebande.icon), 'Propositions discrètes'])); // le contrebandier de l'équipage (choix du propriétaire, 2026-12-02)
  box.append(h('p.hint', { title: 'Un intermédiaire cherche un navire pour un petit colis, à cacher à bord en plus de votre cargaison. Payé en liquide à la livraison. Les cargos le cachent bien mieux que les pétroliers ; un équipage aguerri est plus discret.' }, 'Un petit colis à cacher à bord, payé en liquide à la livraison.'));
  // Dans un port noir, le colis est aussi la clé du tableau du gang (sim/dark.js) : le dire là où on le prend.
  if (darkPort(here) && starAt(state.companies[ship.owner], here) < MAFIA.contactsFrom) {
    const L = ladderOf(state.companies[ship.owner], here), n = L.need.parcel - (L.have.parcel || 0);
    box.append(h('p.hint', n > 1 ? `Un colis livré au départ d'ici gagne la confiance de ${gangName(here)} : encore ${n} colis, et vous serez ★${MAFIA.contactsFrom}.` : `Un colis livré au départ d'ici gagne la confiance de ${gangName(here)} : encore un, et vous serez ★${MAFIA.contactsFrom}.`));
  }
  if (sealedTransponder(ship)) { box.append(h('p.muted', '🔒 Transpondeur scellé : ce navire est suivi en permanence, aucun colis discret.')); return box; }
  box.append(concealEl(ship, cargoSteps(state, ship)));
  if (ship.contraband) { box.append(h('p.muted', `Un colis est déjà caché à bord (pour ${portName(ship.contraband.to)}).`)); return box; }
  if (!offers.length) { box.append(h('p.muted', 'Personne ne vous a approché aujourd\'hui.')); return box; }
  const darkLine = darkAboardLine(state.companies[ship.owner], ship); // une cargaison noire à bord : un colis peut voyager avec
  if (darkLine) box.append(darkLine);
  for (const o of offers) {
    const p = detectionChance(ship, o.to, state.companies[ship.owner], cargoSteps(state, ship), cargoCustomsK(state)), pay = gangPay(state, ship.owner, o.pay);
    box.append(h('div.card', [
      h('div.card-main', [
        h('div.card-title', ['📦 Colis pour ', flagEl(PORTS[o.to].flag), ` ${portName(o.to)}`, h('span.tag', `douane ${customsWord(PORTS[o.to].flag)}`)]),
        h('div.card-sub', `À livrer avant le ${date(o.deadline, true)}. Risque de fouille à l'arrivée : `),
        h('div.card-sub', [h('b', { class: levelClass(p) }, riskWords(p, ship.crew || 0)), ` (et à chaque escale en route). Si la douane le trouve : amende de ${money(seizureFine(pay))}, navire immobilisé 10 à 25 jours, vertu entachée.`, crewHint(ship.crew)]),
        fineShareLine(state, ship.owner, seizureFine(pay)),
        justWarn(state.companies[ship.owner]),
      ]),
      h('div.card-side', [h('div.price', { title: pay > o.pay ? 'Méfait « Le couteau dans le bureau » : les gangs vous paient plus, compris dans ce prix.' : null }, money(pay)), h('button.btn.small', { onclick: () => app.act(() => acceptOffer(state, ship.id, o.id)) }, 'Accepter')]),
    ]));
  }
  return box;
}

// Papiers réécrits (sim/shady.js) : dans un port louche, le gang rebaptise un navire marqué par l'embargo.
// Le prix, le temps et la piste qui reste sont dits avant de payer ; le joueur choisit le nouveau nom.
// En tête de l'onglet Contrats (au bas, sous la liste des contrats, on ne la voyait pas).
export function papersCard(app, ship) {
  const { state } = app;
  const q = papersQuote(state, ship);
  if (!q || state.companies[ship.owner]?.blacklisted) return null;
  const odds = `${dec(PAPERS.trace * 100)} %`, fine = money(Math.round((q.fine * PAPERS.fineK) / 10000) * 10000);
  const risk = q.home ? `🕴 La Mafia, chez vous : du travail propre. Jusqu'au ${date(q.until, true)}, les inspecteurs ne remontent aucune piste.` : `Le numéro OMI ne change jamais : jusqu'au ${date(q.until, true)}, à chaque escale en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie, risque de ${odds} que les inspecteurs remontent la piste. Alors : amende de ${fine}, navire retenu ${PAPERS.held[0]} à ${PAPERS.held[1]} jours, vertu −${-PAPERS.virtue} et le tampon revient.`;
  const open = async () => {
    const input = h('input.input', { value: pickShipName(state, new Rng(Date.now()), PORTS[ship.port].flag), maxlength: 24, 'aria-label': 'Nouveau nom' });
    const ok = await dialog({
      title: 'Faire réécrire les papiers ?',
      body: h('div', [
        h('p', `À ${portName(ship.port)}, ${q.gang} rebaptise le ${ship.name} et le passe sous un pavillon de complaisance : ${money(q.cost)}, ${Math.round(q.hours / 24)} jours à quai. Le tampon Embargo est recouvert (amende en jeu aujourd'hui : ${money(q.fine)}).`),
        h(q.home ? 'p.hint' : 'p.warn-text', risk),
        h('p.muted', `Après le ${date(q.until, true)}, l'embargo est oublié et le nouveau nom reste. Un nouveau commerce sous embargo fait tomber les papiers.`),
        h('label.field-label', 'Nouveau nom'), input,
      ]),
      buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: 'Payer', value: 'ok', kind: 'primary' }],
    });
    if (ok) app.act(() => buyPapers(state, ship.id, input.value), { sound: 'pay' });
  };
  return h('div', [
    h('h3', '🕴 Papiers réécrits'),
    h('div.card', [
      h('div.card-main', [
        h('div.card-title', `À ${portName(ship.port)}, ${q.gang} peut rebaptiser le ${ship.name}`),
        h('div.card-sub', q.home ? `🕴 La Mafia, chez vous : le tampon Embargo est recouvert et aucune piste ne reste.` : `Le tampon Embargo est recouvert, mais il reste une piste : ${odds} à chaque escale dans un pays qui applique les sanctions, jusqu'au ${date(q.until, true)}.`),
      ]),
      h('div.card-side', [q.star ? h('span.tag.mafia-tag', { title: `★2 et plus avec ce gang : papiers ${pctOf(MAFIA.papers)} moins chers.` }, [starEl(2, { size: 14 }), ` −${pctOf(MAFIA.papers)}`]) : null, h('div.price', money(q.cost)), h('button.btn.small', { title: risk, disabled: !!ship.busyWhat, onclick: open }, 'Réécrire')]),
    ]),
  ]);
}

// Fiche du port : douane, corruption, embargo.
export function portShadyInfo(id) {
  const P = PORTS[id], F = FLAGS[P.flag];
  const lines = [];
  if (embargoOn(P.flag)) lines.push(h('p.warn-text', `⚖ Pays sous embargo (${EMBARGOED[P.flag].why}) : ses importations se paient cher, son brut est bradé et le fret y est mieux payé, mais un navire qui y commerce risque des amendes pendant un an dans les pays qui appliquent les sanctions.`));
  if (ENFORCING.has(P.flag)) lines.push(h('p.hint', `${F.name} applique les sanctions : un navire passé par un pays sous embargo dans l'année peut y être mis à l'amende.`));
  lines.push(h('p.hint', `Douane ${customsWord(P.flag)}${corruption(P.flag) > 0.15 ? ', fonctionnaires réputés accommodants' : ''}.${SHADY_PORTS.includes(id) ? ' Des intermédiaires y proposent des colis discrets.' : ''}`));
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
      h('p', [`Risque de fouille à l'arrivée : `, h('b', { class: levelClass(p) }, riskWords(p, ship.crew || 0)), ` (et à chaque escale en route). Si la douane le trouve : amende de ${money(seizureFine(offer.pay))}, 10 à 25 jours d'immobilisation, vertu entachée.`, crewHint(ship.crew)]),
      concealEl(ship, cargoSteps(state, ship)),
      darkAboardLine(state.companies[ship.owner], ship),
    ])]);
    const buttons = [
      ...(insisting ? [] : [{ label: 'Ne plus me proposer', value: 'jamais', kind: 'ghost' }]),
      { label: 'Refuser', value: 'non', kind: 'ghost' },
      { label: `Accepter · ${money(offer.pay)}`, value: 'oui', kind: 'primary' },
    ];
    // Avec les illustrations, la scène de l'homme au manteau sur le quai annonce la proposition (pas quand il insiste).
    if (!insisting && scenesOn()) await showScene(app, 'offer', { color: state.companies[ship.owner]?.color, ship: sceneShipOf(state, ship), next: true });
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

// Décision après une saisie : payer l'amende ou tenter un arrangement.
export async function openCase(app, caseId) {
  const { state } = app;
  const c = (state.cases || []).find((x) => x.id === caseId);
  if (!c) return;
  const ship = state.ships.find((s) => s.id === c.shipId);
  const choice = await dialog({
    title: 'La douane a trouvé le colis',
    body: h('div', [
      h('p', `À ${portName(c.port)}, les douaniers ont découvert le colis caché à bord du ${ship?.name || 'navire'}.`),
      h('p', `Amende : ${money(c.fine)}, et ${c.days} jours d'immobilisation.`),
      h('p', `Un douanier laisse entendre qu'un arrangement est possible pour ${money(c.bribe)}. Chance que ça marche : ${Math.round(c.chance * 100)} %. En cas d'échec : amende et immobilisation majorées de moitié, en plus de la somme versée.`),
    ]),
    buttons: [
      { label: `Payer l'amende · ${money(c.fine)}`, value: 'payer', kind: 'ghost' },
      { label: `Tenter l'arrangement · ${money(c.bribe)}`, value: 'soudoyer', kind: 'primary' },
    ],
  });
  if (!choice) return;
  const r = app.act(() => app.withRng((rng) => resolveCase(state, rng, caseId, choice)), { sound: 'pay' });
  if (r?.ok && choice === 'soudoyer') toast(r.bribed ? 'L\'arrangement a fonctionné : le navire repart.' : 'Le douanier a refusé : amende et immobilisation majorées.');
}
