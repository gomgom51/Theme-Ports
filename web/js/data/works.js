// Grands travaux (choix du propriétaire, 2026-12-11) : des ports qui grandissent pendant la partie. Chaque projet
// s'inspire d'un vrai plan des dix ans à venir ; une partie en tire WORKS.count au hasard (sim/works.js), un par port.
// Toujours une croissance, jamais une fermeture : rien ne surprend le joueur (règle n° 1), et chaque projet est
// annoncé de 18 à 24 mois avant d'ouvrir.
//  count  : projets d'une partie de dix ans ou sans fin (moins dans une partie plus courte : WORKS.span)
//  lead   : premier jour d'ouverture possible après le début de la partie (ou le chargement d'une ancienne partie)
//  last   : dernière année d'ouverture ; span : années d'une fenêtre pleine (count projets)
//  notice : jours d'annonce avant l'ouverture ; endGap : pas d'ouverture dans les derniers jours d'une partie limitée
export const WORKS = { count: 10, lead: 548, last: 2036, span: 8, notice: [540, 730], endGap: 90 };

// kind : 'deep' (chenal plus profond), 'size' (port agrandi), 'terminal' (nouveau terminal), 'trade' (nouveau commerce).
// Ce que le projet change : draft (tirant d'eau en mètres, jamais en baisse), size (taille du port), terminals (cales
// ajoutées), exp / imp (marchandises ajoutées, poids comme PORTS.exp / imp). name : le chantier, dans les nouvelles.
export const PROJECTS = [
  { id: 'vadhavan', port: 'mumbai', kind: 'deep', draft: 20, name: 'le nouveau port en eau profonde de Vadhavan' },
  { id: 'matarbari', port: 'chittagong', kind: 'deep', draft: 16, name: 'le port en eau profonde de Matarbari' },
  { id: 'santos', port: 'santos', kind: 'deep', draft: 17, name: 'le dragage du chenal' },
  { id: 'plata', port: 'buenos_aires', kind: 'deep', draft: 13, name: 'le dragage du chenal du Río de la Plata' },
  { id: 'alexandrie', port: 'alexandrie', kind: 'deep', draft: 15, name: 'un nouveau terminal en eau profonde' },
  { id: 'karachi', port: 'karachi', kind: 'deep', draft: 16, name: 'un terminal à conteneurs en eau profonde' },
  { id: 'durban', port: 'durban', kind: 'deep', draft: 16, name: 'l\'approfondissement des quais à conteneurs' },
  { id: 'lekki', port: 'lagos', kind: 'size', size: 4, draft: 16.5, name: 'le port en eau profonde de Lekki' },
  { id: 'can_gio', port: 'ho_chi_minh', kind: 'size', size: 5, draft: 17, name: 'le port de transbordement de Can Gio' },
  { id: 'north_field', port: 'ras_laffan', kind: 'size', size: 5, name: 'de nouvelles lignes de liquéfaction du gaz' },
  { id: 'roberts_bank', port: 'vancouver', kind: 'size', size: 5, name: 'le terminal 2 de Roberts Bank' },
  { id: 'colombo', port: 'colombo', kind: 'size', size: 4, name: 'les nouveaux terminaux ouest' },
  { id: 'mombasa', port: 'mombasa', kind: 'size', size: 3, name: 'de nouveaux quais' },
  { id: 'tema', port: 'tema', kind: 'size', size: 3, name: 'un nouveau terminal à conteneurs' },
  { id: 'nome', port: 'nome', kind: 'size', size: 2, draft: 12, name: 'le premier port arctique en eau profonde des États-Unis' },
  { id: 'jakarta', port: 'jakarta', kind: 'terminal', terminals: ['vehicules'], exp: { vehicules: 0.5 }, name: 'un terminal pour les voitures' },
  { id: 'gdansk', port: 'gdansk', kind: 'terminal', terminals: ['vehicules'], exp: { camions: 0.3 }, imp: { vehicules: 0.4 }, name: 'une rampe ro-ro' },
  { id: 'djibouti', port: 'djibouti', kind: 'terminal', terminals: ['vehicules'], imp: { camions: 0.5 }, name: 'une rampe ro-ro pour l\'Éthiopie' },
  { id: 'cartagena', port: 'cartagena', kind: 'terminal', terminals: ['vehicules'], imp: { camions: 0.3 }, name: 'une rampe ro-ro' },
  { id: 'manille', port: 'manille', kind: 'terminal', terminals: ['vehicules'], imp: { camions: 0.4 }, name: 'une rampe ro-ro' },
  { id: 'richards_bay', port: 'richards_bay', kind: 'terminal', terminals: ['gnl'], imp: { gnl: 0.5 }, name: 'un terminal d\'importation de gaz naturel liquéfié' },
  { id: 'lumsden', port: 'port_hedland', kind: 'terminal', terminals: ['divers', 'lourd'], imp: { machines: 0.4, colis: 0.4 }, name: 'un quai de marchandises diverses pour les mines' },
  { id: 'churchill', port: 'churchill', kind: 'trade', exp: { minerai: 0.5 }, name: 'de nouvelles mines de fer du Grand Nord' },
  { id: 'veracruz', port: 'veracruz', kind: 'trade', exp: { machines: 0.5 }, name: 'de nouvelles usines tournées vers les États-Unis' },
  { id: 'baleine', port: 'abidjan', kind: 'trade', exp: { brut: 0.5 }, name: 'un nouveau champ pétrolier en mer' },
];
