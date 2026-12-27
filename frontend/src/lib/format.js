
export function currentMonthLabel() {
  return new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

// Écrit une date en français, par exemple "14 décembre 2026".
export function formatDate(date) {
  if (!date) return '—'
  // Le backend écrit parfois "2026-12-27 11:05:36" : on remplace l'espace par "T"
  // pour que tous les navigateurs comprennent la date
  return new Date(String(date).replace(' ', 'T')).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}