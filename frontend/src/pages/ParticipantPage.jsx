// Fiche d'un participant : ses informations, son total, ses activités
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getParticipant, getSports } from '../services/api' // NOUVEAU : getSports
import { formatDate } from '../lib/format'
import { Loading, UserAvatar } from '../components/common'

export default function ParticipantPage() {
  // L'identifiant dans l'adresse : /participant/1001 → discordId = "1001"
  const { discordId } = useParams()

  // participant : undefined = chargement, null = introuvable, sinon = ses données
  const [participant, setParticipant] = useState(undefined)
  // NOUVEAU : la liste des sports (pour afficher leur nom)
  const [sports, setSports] = useState([])

  // On charge le participant, et on recharge si l'adresse change
  useEffect(() => {
    setParticipant(undefined)
    getParticipant(discordId).then((data) => setParticipant(data))
  }, [discordId])

  // NOUVEAU : on charge la liste des sports une seule fois
  useEffect(() => {
    getSports().then((list) => setSports(list))
  }, [])

  // NOUVEAU : renvoie le nom d'un sport ('randonnee' → 'Randonnée')
  function sportLabel(sportId) {
    const found = sports.find((s) => s.id === sportId)
    return found ? found.label : sportId
  }

  // Cas 1 : chargement
  if (participant === undefined) {
    return <Loading />
  }

  // Cas 2 : participant introuvable
  if (participant === null) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="text-4xl font-bold uppercase">Participant introuvable</h1>
        <Link to="/classement" className="mt-4 inline-block underline">Retour au classement</Link>
      </div>
    )
  }

  // Cas 3 : on affiche la fiche
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/classement" className="text-sm font-semibold underline">← Retour au classement</Link>

      {/* En-tête : avatar, nom, date, total */}
      <div className="mt-4 flex flex-wrap items-center gap-5 rounded-xl border bg-card p-6 shadow-card">
        <UserAvatar user={participant} size={72} />
        <div className="flex-1">
          <h1 className="text-4xl font-bold uppercase">{participant.username}</h1>
          <p className="text-sm text-muted-foreground">
            Dernière mise à jour : {formatDate(participant.date_dern_maj)}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-5xl font-extrabold">{participant.total_points}</p>
          <p className="text-sm text-muted-foreground">points au total</p>
        </div>
      </div>

      {/* NOUVEAU : liste des activités */}
      <h2 className="mt-10 text-3xl font-bold uppercase">Ses activités</h2>

      <div className="mt-4 overflow-hidden rounded-xl border bg-card shadow-card">
        {participant.activites.length === 0 ? (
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
              {participant.activites.map((activity) => (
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