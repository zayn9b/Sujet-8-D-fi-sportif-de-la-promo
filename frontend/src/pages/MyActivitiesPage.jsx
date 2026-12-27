import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { getParticipant, getSports } from '../services/api'
import { formatDate } from '../lib/format'
import { Loading } from '../components/common'

export default function MyActivitiesPage() {
  const { currentUser, loading } = useAuth()

  const [activities, setActivities] = useState(null)
  const [sports, setSports] = useState([])

  // Liste des sports, chargée une fois
  useEffect(() => {
    getSports().then((list) => setSports(list))
  }, [])

  // Mes activités : chargées dès qu'on sait qui est connecté
  useEffect(() => {
    if (!currentUser) return
    getParticipant(currentUser.discord_id).then((data) => setActivities(data ? data.activites : []))
  }, [currentUser])

  // Renvoie le nom d'un sport ('randonnee' → 'Randonnée')
  function sportLabel(sportId) {
    const found = sports.find((s) => s.id === sportId)
    return found ? found.label : sportId
  }

  // Cas 1 : on vérifie encore la connexion
  if (loading) {
    return <Loading />
  }

  // Cas 2 : personne n'est connecté → retour à l'accueil
  if (!currentUser) {
    return <Navigate to="/" replace />
  }

  // Cas 3 : la page
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-5xl font-extrabold uppercase">Mes activités</h1>
      <p className="mt-2 text-muted-foreground">Déclare et corrige tes séances de sport.</p>

      {/* Liste de mes activités */}
      <div className="mt-6 overflow-hidden rounded-xl border bg-card shadow-card">
        {!activities ? (
          <Loading />
        ) : activities.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">Aucune activité pour le moment</p>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-muted text-sm text-muted-foreground">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Sport</th>
                <th className="p-3 text-right">Durée</th>
                <th className="p-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((activity) => (
                <tr key={activity.id_activite} className="border-t">
                  <td className="p-3">{formatDate(activity.jour)}</td>
                  <td className="p-3">{sportLabel(activity.type_sport)}</td>
                  <td className="p-3 text-right">{activity.duree_minutes} min</td>
                  <td className="p-3 text-right font-display text-xl font-bold">{activity.points_gagnes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}