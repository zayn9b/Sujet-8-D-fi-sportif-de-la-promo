// Accès aux données du site : appels au backend Node.
// Les pages n'appellent jamais fetch directement : tout passe par ce fichier.

// Adresse du backend
const API_URL = 'http://localhost:5000'

// Liste des sports (provisoire : doit correspondre aux noms de l'onglet Bareme)
const SPORTS = [
  { id: 'course', label: 'Course à pied' },
  { id: 'velo', label: 'Vélo' },
  { id: 'natation', label: 'Natation' },
  { id: 'musculation', label: 'Musculation' },
  { id: 'football', label: 'Football' },
  { id: 'basketball', label: 'Basketball' },
  { id: 'randonnee', label: 'Randonnée' },
  { id: 'yoga', label: 'Yoga' },
]

// Liste des sports
export async function getSports() {
  return SPORTS
}

// Classement (GET /api/classement?sport=...)
// sport = 'all' pour tous les sports, ou l'id d'un sport ('velo', 'yoga'...)
export async function getLeaderboard(sport = 'all') {
  const filtre = sport === 'all' ? '' : sport
  const res = await fetch(`${API_URL}/api/classement?sport=${encodeURIComponent(filtre)}`)
  if (!res.ok) throw new Error('Classement indisponible')
  const { classement } = await res.json()
  // Le backend ne donne pas le rang : on l'ajoute ici (1, 2, 3...)
  return classement.map((row, index) => ({ ...row, rank: index + 1 }))
}

// Fiche d'un participant (GET /api/participants/:discord_id)
// Renvoie null si le participant n'existe pas
export async function getParticipant(discordId) {
  const res = await fetch(`${API_URL}/api/participants/${encodeURIComponent(discordId)}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error('Fiche indisponible')
  const participant = await res.json()

  // Quand l'identifiant n'existe pas, le backend renvoie "Inconnu" sans activité
  if (participant.username === 'Inconnu' && participant.activites.length === 0) {
    return null
  }

  // Activités de la plus récente à la plus ancienne
  participant.activites.sort((a, b) => String(b.jour).localeCompare(String(a.jour)))
  return participant
}