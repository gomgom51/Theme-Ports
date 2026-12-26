// Avantage du port d'attache : étiquette (liste des ports) et encadré (choix du port, Bureau).
import { h, money, pctOf, dec } from './dom.js';
import { HOME, homeKind, takeoverDiscount, START_PORT, embargoedPort, perkVal, perkTwice } from '../sim/home.js';
import { SHADOW_LENDER, shadowRateAt } from '../sim/core.js';
import { PAPERS } from '../sim/shady.js';
import { YARDS } from '../sim/actions.js';
import { MAFIA } from '../sim/mafia.js';
import { WARRANTY_DAYS, ELECTRIC } from '../data/tech.js';
import { PORTS } from '../data/ports.js';
import { GOODS } from '../data/goods.js';

// Les 36 ports sans atout jusque-là (revue des ports, 30 nov. 2026) : une étiquette et une couleur chacun (style.css, .pk-*).
const gradeIcons = (port) => HOME.grade[port].map((g) => GOODS[g].icon).join('');
const PERK_TAG = {
  choix: (p) => h('span.tag.home-tag.pk-grade', { title: 'Premier choix : ses marchandises phares, achetées chez vous, se revendent plus cher partout' }, `${gradeIcons(p)} premier choix`),
  mafia: () => h('span.tag.home-tag.pk-under', { title: 'La Mafia : des papiers réécrits chez vous ne laissent aucune trace' }, '🕴 la Mafia'),
  marins: () => h('span.tag.home-tag.pk-sea', { title: 'Nation de marins : vos équipages apprennent plus vite' }, '👨 nation de marins'),
  oreille: () => h('span.tag.home-tag.pk-tender', { title: 'L\'oreille des villes : les appels d\'offres, quelques jours avant les concurrents' }, '📣 l\'oreille des villes'),
  chantier: () => h('span.tag.home-tag.pk-yard', { title: 'Chantier national : commander chez soi, livré plus tôt, deux ans de garantie' }, '🏗 chantier national'),
  verte: () => h('span.tag.home-tag.pk-green', { title: `Ville verte : les marchandises utiles rapportent plus de vertu, l'électrique arrive ${HOME.greenElectric} ans plus tôt, et la vertu allège l'impôt (jusqu'à ${pctOf(HOME.greenTax.cut)} de moins)` }, '🌿 ville verte'),
};

export function homeTag(port) {
  const k = homeKind(port);
  if (k === 'ombre') return h('span.tag.home-tag.shadow', { title: 'Port de l\'ombre : un coup de pouce vers la flotte fantôme' }, '💀 port de l\'ombre');
  if (k === 'place') return h('span.tag.home-tag.hub', { title: 'Place financière : des rachats moins chers' }, '$ place financière');
  if (k === 'famille') return h('span.tag.home-tag.family', { title: 'Famille d\'abord : un contrat vous attend toujours chez vous' }, '♥ famille d\'abord');
  if (k === 'hiver') return h('span.tag.home-tag.winter', { title: 'Port d\'hiver : classe glace offerte et contrats arctiques mieux payés' }, '❄ port d\'hiver');
  return PERK_TAG[k]?.(port) ?? null;
}
// company : la compagnie installée là (montre sa remise actuelle), sinon un aperçu avant le choix.
// Pays sous embargo : en plus, le prêteur de l'ombre (au choix, à côté de la banque).
export function homeBonusBox(port, company = null) {
  const box = kindBox(port, company);
  if (!embargoedPort(port)) return box;
  return h('div', [box, h('div.card.home-bonus.lender', [h('div.card-main', [
    h('div.card-title', '💀 Prêteur de l\'ombre, au choix'),
    h('div.card-sub', `La banque d'un pays sous embargo prête cher. Un prêteur de l'ombre prête de ${Math.round(shadowRateAt(1) * 100)} % (✮1) à ${Math.round(shadowRateAt(4) * 100)} % (✮4) selon vos étoiles auprès du gang de votre ville, tant que vous lui livrez ${SHADOW_LENDER.quota} colis discrets tous les ${Math.round(SHADOW_LENDER.days / 30)} mois (Bureau, onglet Argent).`),
  ])])]);
}
// Un port gagné la nuit du Trident (company.harbours) ou à choisir ce soir-là : son avantage, sans les revers, qui viennent
// du pavillon et du siège.
export function wonBonusBox(port, company, won = company.harbours.includes(port)) {
  const box = kindBox(port, null), main = box?.querySelector('.card-main');
  if (!main) return null;
  box.querySelectorAll('.warn-text').forEach((e) => e.remove());
  if (won) main.prepend(h('div.card-sub', `🔱 ${PORTS[port].name}, gagné la nuit du Trident`));
  if (perkTwice(company, port)) main.append(h('div.card-sub.warn-text', 'Vous avez déjà cet avantage grâce à un autre port : les deux ne s\'additionnent pas.'));
  return box;
}
function kindBox(port, company) {
  const k = homeKind(port);
  if (k === 'ombre') {
    return h('div.card.home-bonus.shadow', [h('div.card-main', [
      h('div.card-title', '💀 Port de l\'ombre : vers la flotte fantôme'),
      h('ul.home-list', [
        h('li', `Le gang vous connaît : ✮${MAFIA.home} d'emblée chez vous, vos contacts s'ouvrent dès le départ.`),
        h('li', `La douane regarde ailleurs chez vous : risque de fouille × ${String(HOME.customs).replace('.', ',')} pour les colis et les cargaisons noires.`),
        h('li', 'Refuser une affaire ici ne vous attire ni rancune ni saisie.'),
        h('li', `Jusqu'à ${HOME.parcels} colis discrets proposés à la fois (2 ailleurs).`),
      ]),
      h('div.card-sub.warn-text', 'Revers : pays sous embargo. Vertu de départ basse, banque chère, et chaque commerce chez vous marque le navire : amende possible dans les ports qui appliquent les sanctions.'),
    ])]);
  }
  if (k === 'place') {
    const d = company ? takeoverDiscount(company) : null;
    return h('div.card.home-bonus.hub', [h('div.card-main', [
      h('div.card-title', '$ Place financière : vers « Seul maître à bord »'),
      h('div.card-sub', `Banquiers et avocats sur place : racheter un concurrent coûte moins cher quand on a la confiance des marchés. Remise de 0 % à ${HOME.takeoverFrom} de confiance, jusqu'à ${pctOf(HOME.takeoverMax)} à 100.`),
      d != null ? h('div.card-sub', [h('span', 'Votre remise actuelle :'), ' ', h('b', pctOf(d))]) : null,
      h('div.card-sub.warn-text', `Revers : racheter une compagnie d'un pays sous embargo vous coûterait une amende (la moitié du prix, ${money(HOME.embargoFineMin)} au moins) et l'expulsion : votre siège partirait dans ce pays.`),
    ])]);
  }
  if (k === 'famille') {
    return h('div.card.home-bonus.family', [h('div.card-main', [
      h('div.card-title', '♥ Famille d\'abord'),
      h('ul.home-list', [
        h('li', 'Un contrat à la mesure de votre navire vous attend toujours ici, si ses cales conviennent aux marchandises du port.'),
        h('li', 'Votre plus grand concurrent n\'y trouve jamais rien : ni contrat, ni démarchage.'),
        h('li', `Vos achats de marchandises ici coûtent ${Math.round(HOME.familyDiscount * 100)} % de moins.`),
      ]),
    ])]);
  }
  if (k === 'hiver') {
    const start = START_PORT[port];
    return h('div.card.home-bonus.winter', [h('div.card-main', [
      h('div.card-title', '❄ Port d\'hiver : la classe glace offerte'),
      h('ul.home-list', [
        h('li', 'Chaque navire acheté, d\'occasion ou neuf, est livré avec une coque de classe glace, gratuite : trois semaines de plus à chaque bout de la saison dans les ports arctiques et le passage du Nord-Est, et l\'escorte d\'un brise-glace à 40 % du prix.'),
        h('li', `Les contrats depuis ou vers un port d'hiver (❄) vous paient ${pctOf(perkVal(HOME.winterPay, port))} de plus, sans cumul avec la prime de fin de saison (la plus forte des deux).`),
      ]),
      start ? h('div.card-sub.warn-text', `Port saisonnier, pris par les glaces l'hiver : la partie commence en janvier, vos premiers navires et contrats vous attendent à ${PORTS[start].name}.`) : null,
    ])]);
  }
  return perkBox(port, k);
}
// Un encadré par avantage de la revue des ports ; les chiffres suivent la version du port (forte pour les plus modestes).
function perkBox(port, k) {
  const card = (cls, title, body) => h(`div.card.home-bonus.${cls}`, [h('div.card-main', [h('div.card-title', title), ...body])]);
  if (k === 'choix') {
    return card('pk-grade', `${gradeIcons(port)} Premier choix`, [
      h('div.card-sub', `Les producteurs vous gardent le meilleur : achetées ici, ces marchandises se revendent ${pctOf(perkVal(HOME.gradeBonus, port))} plus cher, au marché comme aux appels d'offres, partout dans le monde.`),
      h('div.card-sub', HOME.grade[port].map((g) => h('span.tag', `${GOODS[g].icon} ${GOODS[g].name}`))),
    ]);
  }
  if (k === 'mafia') {
    const cut = 1 - perkVal(HOME.mafiaPapers, port);
    return card('pk-under', '🕴 La Mafia : commercer sous embargo sans laisser de trace', [h('ul.home-list', [
      h('li', `Un navire marqué par l'embargo fait réécrire ses papiers chez vous : les inspecteurs ne remontent jamais la piste (ailleurs, ${dec(PAPERS.trace * 100)} % de risque à chaque escale dans un pays qui applique les sanctions).`),
      cut > 0 ? h('li', `Ces papiers vous coûtent ${pctOf(cut)} de moins chez vous.`) : null,
    ])]);
  }
  if (k === 'marins') {
    return card('pk-sea', '👨 Nation de marins', [
      h('div.card-sub', `Vos équipages apprennent ${pctOf(perkVal(HOME.seaLearn, port))} plus vite en mer : les spécialités arrivent plus tôt, et les ordres permanents (ligne régulière, choix du capitaine) aussi.`),
    ]);
  }
  if (k === 'oreille') {
    return card('pk-tender', '📣 L\'oreille des villes', [
      h('div.card-sub', `Chaque nouvel appel d'offres vous parvient ${perkVal(HOME.tenderDays, port)} jours avant les concurrents : le temps de charger et de partir le premier.`),
    ]);
  }
  if (k === 'chantier') {
    const base = YARDS[port] || HOME.yardNew, sooner = perkVal(HOME.yardSooner, port);
    return card('pk-yard', '🏗 Chantier national', [h('ul.home-list', [
      h('li', YARDS[port] ? 'Commandez vos navires neufs au chantier de votre port.' : 'Un chantier ouvre chez vous, au prix catalogue : commandez-y vos navires neufs.'),
      h('li', `Livrés ${pctOf(sooner)} plus tôt : ${Math.round(base.days * (1 - sooner))} jours au lieu de ${base.days}.`),
      h('li', `${Math.round(HOME.yardWarranty / 365)} ans de garantie au lieu de ${Math.round(WARRANTY_DAYS / 365)}.`),
    ])]);
  }
  if (k === 'verte') {
    const lead = HOME.greenElectric;
    return card('pk-green', '🌿 Ville verte : vers « La plus respectée »', [h('ul.home-list', [
      h('li', `Les marchandises utiles (céréales, café et cacao, fruits et viandes, bois, vaccins) livrées depuis ou vers chez vous rapportent ${perkVal(HOME.greenVirtue, port)} fois plus de vertu.`),
      h('li', `Navires électriques ${lead} ans avant les autres : dès ${ELECTRIC.from - lead}, les gros dès ${ELECTRIC.bigFrom - lead}, avec une batterie d'avance d'autant.`),
      h('li', `Impôt sur les bénéfices allégé par votre vertu : rien à ${HOME.greenTax.from}, jusqu'à ${pctOf(HOME.greenTax.cut)} de moins à 100.`),
    ])]);
  }
  return null;
}
