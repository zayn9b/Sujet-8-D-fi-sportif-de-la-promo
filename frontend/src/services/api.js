// Accès aux données du site.
// Pour l'instant : données FICTIVES, avec les mêmes noms de colonnes que le Google Sheets.
// Plus tard, chaque fonction appellera le backend Node avec fetch(),
// sans changer les pages.

// Liste des sports (provisoire : viendra de l'onglet barème)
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

// Onglet "utilisateurs"
const FAKE_USERS = [
  { discord_id: '1001', username: 'maxime.b', date_dern_maj: '2026-12-14', role: 'USER' },
  { discord_id: '1002', username: 'ines.swim', date_dern_maj: '2026-12-15', role: 'ADMIN' },
  { discord_id: '1003', username: 'camille_zen', date_dern_maj: '2026-12-13', role: 'USER' },
  { discord_id: '1004', username: 'lucas.velo', date_dern_maj: '2026-12-12', role: 'USER' },
  { discord_id: '1005', username: 'sara.run', date_dern_maj: '2026-12-07', role: 'USER' },
]

// Onglet "activites"
const FAKE_ACTIVITIES = [
  { id_activite: 'a1', discord_id: '1001', type_sport: 'course', duree_minutes: 60, jour: '2026-12-02', points_gagnes: 40 },
  { id_activite: 'a2', discord_id: '1001', type_sport: 'velo', duree_minutes: 90, jour: '2026-12-05', points_gagnes: 46 },
  { id_activite: 'a3', discord_id: '1001', type_sport: 'musculation', duree_minutes: 60, jour: '2026-12-09', points_gagnes: 30 },
  { id_activite: 'a4', discord_id: '1001', type_sport: 'course', duree_minutes: 30, jour: '2026-12-14', points_gagnes: 20 },

  { id_activite: 'a5', discord_id: '1002', type_sport: 'natation', duree_minutes: 60, jour: '2026-12-01', points_gagnes: 50 },
  { id_activite: 'a6', discord_id: '1002', type_sport: 'natation', duree_minutes: 45, jour: '2026-12-08', points_gagnes: 40 },
  { id_activite: 'a7', discord_id: '1002', type_sport: 'yoga', duree_minutes: 60, jour: '2026-12-10', points_gagnes: 22 },
  { id_activite: 'a8', discord_id: '1002', type_sport: 'course', duree_minutes: 30, jour: '2026-12-15', points_gagnes: 20 },

  { id_activite: 'a9', discord_id: '1003', type_sport: 'yoga', duree_minutes: 60, jour: '2026-12-03', points_gagnes: 30 },
  { id_activite: 'a10', discord_id: '1003', type_sport: 'yoga', duree_minutes: 45, jour: '2026-12-11', points_gagnes: 24 },
  { id_activite: 'a11', discord_id: '1003', type_sport: 'randonnee', duree_minutes: 120, jour: '2026-12-13', points_gagnes: 44 },

  { id_activite: 'a12', discord_id: '1004', type_sport: 'velo', duree_minutes: 120, jour: '2026-12-06', points_gagnes: 60 },
  { id_activite: 'a13', discord_id: '1004', type_sport: 'velo', duree_minutes: 45, jour: '2026-12-12', points_gagnes: 27 },

  { id_activite: 'a14', discord_id: '1005', type_sport: 'course', duree_minutes: 60, jour: '2026-12-04', points_gagnes: 40 },
  { id_activite: 'a15', discord_id: '1005', type_sport: 'football', duree_minutes: 60, jour: '2026-12-07', points_gagnes: 34 },
]

// Petite pause pour imiter le temps de réponse d'un serveur
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Liste des sports
export async function getSports() {
  await wait(100)
  return SPORTS
}

// Classement (comme GET /api/classement?sport=... du backend).
// sport = 'all' pour tous les sports, ou l'id d'un sport ('velo', 'yoga'...)
export async function getLeaderboard(sport = 'all') {
  await wait(300)

  // Pour chaque utilisateur, on additionne ses points
  const rows = FAKE_USERS.map((user) => {
    let total_points = 0

    for (const activity of FAKE_ACTIVITIES) {
      // On compte l'activité si elle est à cet utilisateur
      // ET (on veut tous les sports OU c'est le bon sport)
      if (activity.discord_id === user.discord_id && (sport === 'all' || activity.type_sport === sport)) {
        total_points += activity.points_gagnes
      }
    }

    return { discord_id: user.discord_id, username: user.username, total_points, date_dern_maj: user.date_dern_maj }
  })

  // Tri : le plus de points en premier
  rows.sort((a, b) => b.total_points - a.total_points)

  // Le backend ne donne pas le rang : on l'ajoute ici (1, 2, 3...)
  return rows.map((row, index) => ({ ...row, rank: index + 1 }))
}

// Fiche d'un participant (comme GET /api/participants/:discord_id du backend)
// Renvoie null si le participant n'existe pas
export async function getParticipant(discordId) {
  await wait(300)

  // On cherche l'utilisateur
  const user = FAKE_USERS.find((u) => u.discord_id === discordId)
  if (!user) return null

  // Ses activités, de la plus récente à la plus ancienne
  const activites = FAKE_ACTIVITIES
    .filter((activity) => activity.discord_id === discordId)
    .sort((a, b) => b.jour.localeCompare(a.jour))

  // Son total de points
  let total_points = 0
  for (const activity of activites) {
    total_points += activity.points_gagnes
  }

  return {
    discord_id: user.discord_id,
    username: user.username,
    date_dern_maj: user.date_dern_maj,
    total_points,
    activites,
  }
}