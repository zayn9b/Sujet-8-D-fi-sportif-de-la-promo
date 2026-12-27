// Onglet "Activités" : l'admin choisit un participant et corrige ses activités
import { useEffect, useState } from 'react'
import { adminUpdateActivity, getParticipant, getSports, getUsers } from '../../services/api'
import { formatDate } from '../../lib/format'
import { Loading } from '../common'

export default function ActivitiesTab() {
  // Listes pour les menus déroulants
  const [users, setUsers] = useState([])
  const [sports, setSports] = useState([])

  // Le participant choisi ('' = aucun) et ses activités (null = chargement)
  const [selectedId, setSelectedId] = useState('')
  const [activities, setActivities] = useState(null)

  // Formulaire de correction (editingId = null → formulaire caché)
  const [editingId, setEditingId] = useState(null)
  const [sport, setSport] = useState('')
  const [duree, setDuree] = useState('')
  const [jour, setJour] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [sending, setSending] = useState(false)

  // Au chargement : les utilisateurs (triés par pseudo) et les sports
  useEffect(() => {
    getUsers().then((list) => setUsers([...list].sort((a, b) => a.username.localeCompare(b.username))))
    getSports().then((list) => setSports(list))
  }, [])

  // Charge (ou recharge) les activités d'un participant
  function loadActivities(discordId) {
    setActivities(null)
    getParticipant(discordId).then((data) => setActivities(data ? data.activites : []))
  }

  // Choix d'un participant dans la liste
  function handleSelect(discordId) {
    setSelectedId(discordId)
    setEditingId(null)
    setError('')
    setSuccess('')
    if (discordId) loadActivities(discordId)
  }

  // Renvoie le nom d'un sport ('randonnee' → 'Randonnée')
  function sportLabel(sportId) {
    const found = sports.find((s) => s.id === sportId)
    return found ? found.label : sportId
  }

  // Clic sur "Corriger" : on remplit le formulaire
  function startEdit(activity) {
    setEditingId(activity.id_activite)
    setSport(activity.type_sport)
    setDuree(String(activity.duree_minutes))
    setJour(activity.jour)
    setError('')
    setSuccess('')
  }

  // Envoi de la correction
  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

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
      const result = await adminUpdateActivity(editingId, { sport, duree: minutes, jour })
      setSuccess(`Activité corrigée : ${result.points} points.`)
      setEditingId(null)
      loadActivities(selectedId)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      {/* Choix du participant */}
      <label className="flex max-w-sm flex-col gap-1 text-sm font-medium">
        Participant
        <select
          value={selectedId}
          onChange={(e) => handleSelect(e.target.value)}
          className="rounded-lg border bg-background px-3 py-2"
        >
          <option value="">-- Choisir un participant --</option>
          {users.map((u) => (
            <option key={u.discord_id} value={u.discord_id}>{u.username}</option>
          ))}
        </select>
      </label>

      {/* Formulaire de correction, visible seulement pendant une correction */}
      {editingId && (
        <form onSubmit={handleSubmit} className="mt-6 rounded-xl border bg-card p-6 shadow-card">
          <h2 className="text-2xl font-bold uppercase">Corriger l'activité</h2>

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
                value={jour}
                onChange={(e) => setJour(e.target.value)}
                className="rounded-lg border bg-background px-3 py-2"
              />
            </label>
          </div>

          <div className="mt-4 flex gap-3">
            <button
              type="submit"
              disabled={sending}
              className="h-11 rounded-lg bg-accent px-6 font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50"
            >
              {sending ? 'Envoi…' : 'Enregistrer'}
            </button>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="h-11 rounded-lg bg-secondary px-6 font-semibold text-secondary-foreground hover:opacity-90"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Messages */}
      {error && <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      {success && <p className="mt-4 rounded-lg bg-accent/20 px-3 py-2 text-sm">{success}</p>}

      {/* Activités du participant choisi */}
      {!selectedId ? (
        <p className="mt-6 text-muted-foreground">Choisis un participant pour voir ses activités.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border bg-card shadow-card">
          {!activities ? (
            <Loading />
          ) : activities.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">Aucune activité pour ce participant</p>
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
      )}
    </div>
  )
}