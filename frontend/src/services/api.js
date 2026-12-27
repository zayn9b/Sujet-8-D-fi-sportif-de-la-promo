// Adresse du backend : lue dans frontend/.env (VITE_API_URL),
// sinon l'adresse locale par défaut
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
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

// ===== Connexion =================================================

// Nom sous lequel le token est rangé dans la mémoire du navigateur
const TOKEN_KEY = 'token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// Adresse qui lance la connexion Discord (gérée par le backend)
export const LOGIN_URL = `${API_URL}/api/connexion`

// Qui est connecté ? (GET /api/moi)
// Renvoie null si pas de token, ou si le backend le refuse (expiré ou invalide)
export async function getMe() {
  const token = getToken()
  if (!token) return null

  const res = await fetch(`${API_URL}/api/moi`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  // Token refusé : on l'oublie
  if (res.status === 401) {
    removeToken()
    return null
  }
  if (!res.ok) throw new Error('Impossible de vérifier la connexion')
  return res.json()
}

// Déconnexion (POST /api/deconnexion) : le backend fait expirer la session
export async function logoutRequest() {
  const token = getToken()
  if (token) {
    try {
      await fetch(`${API_URL}/api/deconnexion`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
    } catch {
      // Si le serveur ne répond pas, on se déconnecte quand même côté site
    }
  }
  removeToken()
}

// ===== Mes activités =====


async function authFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
  })

  // On lit la réponse (si elle est vide ou illisible, on prend un objet vide)
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(data.error || 'Erreur du serveur')
  }
  return data
}


export function addActivity(activity) {
  return authFetch('/api/activites', {
    method: 'POST',
    body: JSON.stringify(activity),
  })
}

// Corriger une de ses activités (PUT /api/activites/:id)
export function updateActivity(id, activity) {
  return authFetch(`/api/activites/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(activity),
  })
}


// ===== Administration =====

export async function getScoring() {
  const { bareme } = await authFetch('/api/admin/bareme')
  return bareme
}

// Définir le barème d'un sport (PUT /api/admin/bareme)
export function updateScoring(sport, points_par_minute, plafond_quotidien) {
  return authFetch('/api/admin/bareme', {
    method: 'PUT',
    body: JSON.stringify({ sport, points_par_minute, plafond_quotidien }),
  })
}

// Modifier l'activité de n'importe quel participant 
export function adminUpdateActivity(id, activity) {
  return authFetch(`/api/admin/activites/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(activity),
  })
}

// Déconnecter un utilisateur : toutes ses sessions expirent ===================================
export function adminLogoutUser(discordId) {
  return authFetch(`/api/admin/deconnecter/${encodeURIComponent(discordId)}`, {
    method: 'POST',
  })
}

// Remettre à zéro le classement du mois actif ==================================
export function resetLeaderboard() {
  return authFetch('/api/admin/remise-a-zero', {
    method: 'POST',
  })
}

// Liste des discord_id actuellement connectés======================================
export async function getActiveSessions() {
  const { connectes } = await authFetch('/api/admin/sessions')
  return connectes
}

// Liste des utilisateurs avec leur rôle ===================================
export async function getUsers() {
  const { utilisateurs } = await authFetch('/api/admin/utilisateurs')
  return utilisateurs
}