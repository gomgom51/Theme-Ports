// La flotte fantôme : la liste noire internationale.
//  Quand l'infamie (affaires noires) atteint son maximum, la compagnie entre sur la liste noire,
//  pour toujours : ses navires ne peuvent plus entrer dans les ports des pays qui appliquent
//  les sanctions (ils y seraient saisis), les banques régulières ferment la porte (seule une
//  « banque de l'ombre » prête encore, chèrement et moins), et les bons chargeurs se détournent
//  (réputation plafonnée au plus bas). Prévenu à 60 d'infamie, et avant chaque affaire qui
//  ferait franchir la ligne (règle n° 1).
//  Victoire « La flotte fantôme » : sur la liste, ✮4 auprès d'un gang de chaque pays sous embargo (sim/mafia.js), et l'ordre
//  des mers tombé à VICTORY.shadowOrder et tenu (sim/victory.js, sim/order.js).
//  Dossier secret (choix du propriétaire : l'infamie frappe quand on est découvert) : tant que personne ne sait
//  (aucune infamie publique), les affaires noires remplissent un dossier caché (company.secretInfamy), sans effet sur
//  les plafonds. La première cargaison noire trouvée par la douane le rend public d'un coup (sim/dark.js) ; il sort
//  aussi de lui-même à la ligne de la liste noire (une flotte fantôme ne se cache pas). Une fois connue, chaque
//  nouvelle affaire compte tout de suite. Il ne passe pas au repreneur d'une compagnie (on ne pouvait pas le voir).
import { PORTS } from '../data/ports.js';
import { ENFORCING } from '../data/sanctions.js';
import { news, changeReputation, infamyTotal, shadowRateAt, SHADOW_LENDER, SHADOW_BANK } from './core.js';
import { creditBonus, fullShadowCredit } from './perks.js';
import { VICTORY } from './victory.js';
import { pctOf } from './format.js';

export const BLACKLIST = {
  infamy: 80,   // l'infamie maximale (le plafond de réputation tombe à 20)
  warn: 60,     // (le crédit de la banque de l'ombre : core.SHADOW_BANK)
};
export const isBlacklisted = (c) => !!c?.blacklisted;
// Ports fermés à une compagnie sur la liste noire : ceux des pays qui appliquent les sanctions.
export const closedPort = (company, port) => isBlacklisted(company) && ENFORCING.has(PORTS[port]?.flag);
// Cette infamie en plus ferait-elle franchir la ligne ? (dossier secret compris : il sortirait à la ligne)
export const crossesLine = (company, add) => !isBlacklisted(company) && infamyTotal(company) + add >= BLACKLIST.infamy;
// Infamie d'une affaire noire : publique si la compagnie est déjà connue, sinon dans le dossier secret.
export function addInfamy(company, n) {
  if ((company.infamy || 0) > 0) company.infamy += n;
  else company.secretInfamy = (company.secretInfamy || 0) + n;
}
// Le dossier secret sort au grand jour : 'douane' (cargaison noire trouvée) ou 'ligne' (trop d'affaires pour rester cachées).
export function revealFile(state, company, why) {
  const n = company.secretInfamy || 0;
  if (!n) return 0;
  company.secretInfamy = 0;
  company.infamy = (company.infamy || 0) + n;
  changeReputation(company, 0, 'infamie'); // les plafonds tombent
  news(state, why === 'douane'
    ? `Les enquêteurs remontent le fil : ${company.name} avait déjà trempé dans d'autres affaires noires. Tout sort dans la presse.`
    : `Trop d'affaires noires pour rester secrètes : le dossier de ${company.name} sort dans la presse.`, { company: company.id, kind: 'disaster' });
  return n;
}

// La banque de l'ombre prête sa part pleine (core.SHADOW_BANK.full) au détenteur du méfait « Ennemi public numéro un »
// (sim/perks.js ; pas tant qu'il l'a mis en gage), sa part ordinaire aux autres : ce que cette compagnie a, ou aurait en entrant sur la liste noire.
export const shadowCreditFull = (state, company) => (state.evil?.ennemi ? fullShadowCredit(state, company.id) : !state.companies.some((c) => c.blacklisted && c.id !== company.id));
// La part de la flotte qu'elle prête à cette compagnie, le crédit de « Sans tache » compris (comme core.creditShare) :
// celle que disent l'annonce, l'alerte et l'avertissement d'une affaire noire.
export const shadowLoan = (state, company) => (shadowCreditFull(state, company) ? SHADOW_BANK.full : SHADOW_BANK.credit) + creditBonus(company);

export function shadowDaily(state, notes) {
  for (const c of state.companies) {
    if (c.bankrupt) continue;
    const inf = infamyTotal(c);
    if (!c.blacklisted && inf >= BLACKLIST.infamy) {
      revealFile(state, c, 'ligne'); // le dossier secret sort avec
      c.blacklisted = { t: state.t };
      news(state, `${c.name} est placée sur la liste noire internationale : ses navires n'entreront plus dans les ports des pays qui appliquent les sanctions.`, { company: c.id, kind: 'disaster' });
      if (c.human) notes.push({ kind: 'blacklisted', company: c.id, text: shadowCreditFull(state, c)
        ? `${c.name} est sur la liste noire internationale, pour toujours. Vos navires n'entreront plus dans les ports d'Europe, d'Amérique du Nord, du Japon, de Corée et d'Océanie (ils y seraient saisis) ; les banques régulières ferment la porte (Ennemi public numéro un, la banque de l'ombre vous prête ${pctOf(shadowLoan(state, c))} de votre flotte, à ${Math.round(shadowRateAt(SHADOW_LENDER.from) * 100)} %, moins avec vos étoiles ✮). La victoire « La flotte fantôme » vous tend les bras : faites tomber la boussole morale à ${VICTORY.shadowOrder}.`
        : `${c.name} est sur la liste noire internationale, pour toujours. Vos navires n'entreront plus dans les ports d'Europe, d'Amérique du Nord, du Japon, de Corée et d'Océanie (ils y seraient saisis) ; les banques régulières ferment la porte (la banque de l'ombre vous prête ${pctOf(shadowLoan(state, c))} de votre flotte, à ${Math.round(shadowRateAt(SHADOW_LENDER.from) * 100)} %, moins avec vos étoiles ✮). La victoire « La flotte fantôme » vous tend les bras : faites tomber la boussole morale à ${VICTORY.shadowOrder}.` });
    } else if (!c.blacklisted && inf >= BLACKLIST.warn && !c.blacklistWarned) {
      c.blacklistWarned = true;
      if (c.human) notes.push({ kind: 'blacklistWarn', company: c.id, text: c.secretInfamy
        ? `Votre dossier secret porte votre infamie à ${Math.round(inf)} : à ${BLACKLIST.infamy}, il sortira au grand jour et votre compagnie entrera sur la liste noire internationale, pour toujours (ports des pays qui appliquent les sanctions fermés, banques régulières fermées). Chaque affaire noire qui ferait franchir la ligne vous sera signalée avant.`
        : `Votre infamie atteint ${Math.round(inf)} : à ${BLACKLIST.infamy}, votre compagnie entrera sur la liste noire internationale, pour toujours (ports des pays qui appliquent les sanctions fermés, banques régulières fermées). Chaque affaire noire qui ferait franchir la ligne vous sera signalée avant.` });
    }
  }
}
