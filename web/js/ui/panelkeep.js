// Un panneau ouvert se compose de nouveau toutes les 1,2 s pendant que le temps passe. Le poser à l'écran coûte plus que le
// composer : style, mise en page, traduction, dessins (revue de la vitesse, 2026-12-29). Ici, on garde ce qui n'a pas changé.
//  - Le panneau entier est resté le même (une page du courtier, des marchés, des nouvelles…) : rien n'est touché.
//  - Une page dont chaque morceau ne parle que de lui (def.patch : la flotte, un navire par ligne) : seuls les morceaux qui ont
//    changé sont remplacés. Ses boîtes de morceaux portent `data-patch`. Ne jamais la demander pour une page où un morceau en
//    commande un autre (une réglette et la somme qu'elle change, une recherche et sa liste) : l'un serait neuf et l'autre ancien.
//  - Sinon, ou si une image s'y peint (canvas), ou si la nouvelle page a repris un élément à l'ancienne : tout est remplacé.
// On compare le HTML tel que la page l'a composé, avant la traduction et les dessins ; un clic lit toujours la partie en cours.
// Seulement au rafraîchissement automatique : une action du joueur (app.refresh) recompose tout.
const prints = new WeakMap(); // élément → son HTML d'origine, et ce que ses champs contiennent (une valeur posée par le code n'est pas dans le HTML)
const FIELDS = 'input, select, textarea';
// Les dessins (jauges, logos) numérotent leurs dégradés à chaque fois : le même, un cran plus loin, n'est pas un changement.
function print(el) {
  const own = new Map();
  let html = el.outerHTML;
  for (const [, id] of html.matchAll(/url\((?:&quot;)?#([\w-]+)/g)) if (!own.has(id)) own.set(id, own.size);
  if (own.size) html = html.replace(/(id="|url\((?:&quot;)?#|href="#)([\w-]+)/g, (all, sign, id) => (own.has(id) ? sign + own.get(id) : all));
  return html + [...(el.matches(FIELDS) ? [el] : el.querySelectorAll(FIELDS))].map((f) => `|${f.value}${f.checked}`).join('');
}

export const countNodes = (panel) => panel.getElementsByTagName('*').length;

/** À appeler sur les morceaux neufs du panneau, avant de les poser. */
export function notePrints(pieces) {
  for (const el of pieces) {
    prints.set(el, print(el));
    if ('patch' in el.dataset) notePrints(el.children);
  }
}

/** Garde le panneau affiché, à ses morceaux changés près. `whole` : son nombre d'éléments avant de composer les nouveaux. Faux : à remplacer. */
export function keepPanel(panel, pieces, patch, whole) {
  const shown = [...panel.children];
  if (countNodes(panel) !== whole || shown.length !== pieces.length || pieces.some((el) => el.querySelector('canvas'))) return false;
  const swap = [];
  const compare = (olds, news) => news.forEach((el, i) => {
    const old = olds[i];
    if (prints.get(old) === prints.get(el)) return;
    if ('patch' in el.dataset && 'patch' in old.dataset && old.children.length === el.children.length) compare([...old.children], [...el.children]);
    else swap.push([old, el]);
  });
  compare(shown, pieces);
  if (swap.length && !patch) return false;
  for (const [old, el] of swap) old.replaceWith(el);
  return true;
}
