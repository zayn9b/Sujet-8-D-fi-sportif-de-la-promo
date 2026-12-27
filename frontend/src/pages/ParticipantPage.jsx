// Fiche d'un participant : ses informations, son total, ses activités
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getParticipant } from '../services/api'
import { formatDate } from '../lib/format'
import { Loading, UserAvatar } from '../components/common'

export default function ParticipantPage() {
  // L'identifiant dans l'adresse : /participant/1001 → discordId = "1001"
  const { discordId } = useParams()

  // participant : undefined = chargement, null = introuvable, sinon = ses données
  const [participant, setParticipant] = useState(undefined)

  // On charge le participant, et on recharge si l'adresse change
  useEffect(() => {
    setParticipant(undefined)
    getParticipant(discordId).then((data) => setParticipant(data))
  }, [discordId])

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
    </div>
  )
}