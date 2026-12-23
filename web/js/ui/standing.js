// Bilan de la confiance 🤝 et de la vertu 💚 : ce qui les a fait monter ou baisser, par cause.
// (Le bilan du mois est dans la lettre du mois, ui/letter.js.)
// Causes d'une note, de la plus forte à la plus faible (en valeur absolue).
export function standingCauses(log, key) {
  return Object.entries(log?.[key] || {}).filter(([, v]) => Math.abs(v) >= 0.05).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
}
