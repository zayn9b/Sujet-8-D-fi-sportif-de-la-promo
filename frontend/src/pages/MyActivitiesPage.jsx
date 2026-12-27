import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { addActivity, getParticipant, getSports, updateActivity } from '../services/api' // NOUVEAU : updateActivity
import { formatDate } from '../lib/format'
import { Loading } from '../components/common'


function today() {
  return new Date().toLocaleDateString('sv-SE')
}

export default function MyActivitiesPage() {
  const { currentUser, loading } = useAuth()

  const [activities, setActivities] = useState(null)
  const [sports, setSports] = useState([])

  const [sport, setSport] = useState('')
  const [duree, setDuree] = useState('')
  const [jour, setJour] = useState(today())
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [sending, setSending] = useState(false)
  const [editingId, setEditingId] = useState(null)


  useEffect(() => {
    getSports().then((list) => setSports(list))
  }, [])

  function loadActivities() {
    getParticipant(currentUser.discord_id).then((data) => setActivities(data ? data.activites : []))
  }

  useEffect(() => {
    if (!currentUser) return
    loadActivities()
  }, [currentUser])

  // Renvoie le nom d'un sport ('randonnee' → 'Randonnée')
  function sportLabel(sportId) {
    const found = sports.find((s) => s.id === sportId)
    return found ? found.label : sportId
  }

  function resetForm() {
    setEditingId(null)
    setSport('')
    setDuree('')
    setJour(today())
  }

  function startEdit(activity) {
    setEditingId(activity.id_activite)
    setSport(activity.type_sport)
    setDuree(String(activity.duree_minutes))
    setJour(activity.jour)
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' }) // on remonte vers le formulaire
  }

  function cancelEdit() {
    resetForm()
    setError('')
    setSuccess('')
  }

  async function handleSubmit(event) {
    event.preventDefault() 
    setError('')
    setSuccess('')

    // Vérifications avant d'envoyer
    const minutes = Number(duree)
    if (!sport) {
      setError('Choisis un sport.')
      return
    }
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      setError('La durée doit être un nombre entier entre 1 et 1440 minutes.')
      return
    }
    if (!jour) {
      setError('Choisis une date.')
      return
    }

   
    setSending(true)
    try {
      const activity = { sport, duree: minutes, jour }

      if (editingId) {
        const result = await updateActivity(editingId, activity)
        setSuccess(`Activité corrigée : ${result.points} points.`)
      } else {
        const result = await addActivity(activity)
        setSuccess(`Activité ajoutée : ${result.points} points gagnés.`)
      }

      resetForm()
      loadActivities() 
    } catch (err) {
      setError(err.message) 
    } finally {
      setSending(false)
    }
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

      {/* Formulaire : déclarer ou corriger */}
      <form onSubmit={handleSubmit} className="mt-6 rounded-xl border bg-card p-6 shadow-card">
        {/* NOUVEAU : le titre change selon le mode */}
        <h2 className="text-2xl font-bold uppercase">
          {editingId ? 'Corriger une activité' : 'Déclarer une activité'}
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Sport
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              className="rounded-lg border bg-background px-3 py-2"
            >
              <option value="">-- Choisir --</option>
              {sports.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium">
            Durée (minutes)
            <input
              type="number"
              min="1"
              max="1440"
              value={duree}
              onChange={(e) => setDuree(e.target.value)}
              className="rounded-lg border bg-background px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium">
            Jour
            <input
              type="date"
              max={today()}
              value={jour}
              onChange={(e) => setJour(e.target.value)}
              className="rounded-lg border bg-background px-3 py-2"
            />
          </label>
        </div>

        {/* Messages d'erreur et de réussite */}
        {error && (
          <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
        )}
        {success && (
          <p className="mt-4 rounded-lg bg-accent/20 px-3 py-2 text-sm">{success}</p>
        )}

        <div className="mt-4 flex gap-3">
          <button
            type="submit"
            disabled={sending}
            className="h-11 rounded-lg bg-accent px-6 font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50"
          >
            {sending ? 'Envoi…' : editingId ? 'Enregistrer' : 'Déclarer'}
          </button>

          {/* NOUVEAU : bouton Annuler, seulement en mode correction */}
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="h-11 rounded-lg bg-secondary px-6 font-semibold text-secondary-foreground hover:opacity-90"
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      {/* Liste de mes activités */}
      <h2 className="mt-10 text-2xl font-bold uppercase">Mon historique</h2>
      <div className="mt-4 overflow-hidden rounded-xl border bg-card shadow-card">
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
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((activity) => (
                <tr
                  key={activity.id_activite}
                  className={`border-t ${editingId === activity.id_activite ? 'bg-accent/15' : ''}`}
                >
                  <td className="p-3">{formatDate(activity.jour)}</td>
                  <td className="p-3">{sportLabel(activity.type_sport)}</td>
                  <td className="p-3 text-right">{activity.duree_minutes} min</td>
                  <td className="p-3 text-right font-display text-xl font-bold">{activity.points_gagnes}</td>
                  {/* NOUVEAU : bouton Corriger */}
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => startEdit(activity)}
                      className="rounded-lg border px-3 py-1 text-sm font-medium hover:bg-muted"
                    >
                      Corriger
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}