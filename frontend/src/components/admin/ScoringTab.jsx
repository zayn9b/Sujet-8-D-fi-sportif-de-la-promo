// Onglet "Barème" : points par minute et plafond quotidien de chaque sport
import { useEffect, useState } from 'react'
import { getScoring, getSports, updateScoring } from '../../services/api'
import { Loading } from '../common'

export default function ScoringTab() {
  // rows = les lignes du barème (null pendant le chargement)
  const [rows, setRows] = useState(null)
  const [sports, setSports] = useState([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  // savingSport = le sport en cours d'enregistrement (pour désactiver son bouton)
  const [savingSport, setSavingSport] = useState(null)

  // Au chargement : le barème et la liste des sports
  useEffect(() => {
    getSports().then((list) => setSports(list))
    getScoring()
      .then((bareme) =>
        // Les valeurs deviennent du texte, pour les champs de saisie
        setRows(
          bareme.map((row) => ({
            ...row,
            points_par_minute: String(row.points_par_minute),
            plafond_quotidien: String(row.plafond_quotidien),
          }))
        )
      )
      .catch((err) => {
        setError(err.message)
        setRows([])
      })
  }, [])

  // Renvoie le nom d'un sport ('randonnee' → 'Randonnée')
  function sportLabel(sportId) {
    const found = sports.find((s) => s.id === sportId)
    return found ? found.label : sportId
  }

  // Modifie un champ d'une ligne, sans toucher aux autres lignes
  function handleChange(sport, field, value) {
    setRows(rows.map((row) => (row.sport === sport ? { ...row, [field]: value } : row)))
  }

  // Enregistre le barème d'un sport
  async function handleSave(row) {
    setMessage('')
    setError('')

    const points = Number(row.points_par_minute)
    const plafond = Number(row.plafond_quotidien)
    if (row.points_par_minute === '' || row.plafond_quotidien === '' || !(points >= 0) || !(plafond >= 0)) {
      setError(`Valeurs invalides pour ${sportLabel(row.sport)} : il faut des nombres positifs.`)
      return
    }

    setSavingSport(row.sport)
    try {
      await updateScoring(row.sport, points, plafond)
      setMessage(`Barème de ${sportLabel(row.sport)} enregistré.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingSport(null)
    }
  }

  if (!rows) {
    return <Loading />
  }

  return (
    <div>
      <p className="text-muted-foreground">
        Les nouvelles valeurs s'appliquent aux activités déclarées ou corrigées après l'enregistrement.
      </p>

      {message && <p className="mt-4 rounded-lg bg-accent/20 px-3 py-2 text-sm">{message}</p>}
      {error && <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

      <div className="mt-4 overflow-hidden rounded-xl border bg-card shadow-card">
        <table className="w-full text-left">
          <thead className="bg-muted text-sm text-muted-foreground">
            <tr>
              <th className="p-3">Sport</th>
              <th className="p-3">Points par minute</th>
              <th className="p-3">Plafond par jour</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.sport} className="border-t">
                <td className="p-3 font-medium">{sportLabel(row.sport)}</td>
                <td className="p-3">
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={row.points_par_minute}
                    onChange={(e) => handleChange(row.sport, 'points_par_minute', e.target.value)}
                    className="w-28 rounded-lg border bg-background px-3 py-1"
                  />
                </td>
                <td className="p-3">
                  <input
                    type="number"
                    min="0"
                    value={row.plafond_quotidien}
                    onChange={(e) => handleChange(row.sport, 'plafond_quotidien', e.target.value)}
                    className="w-28 rounded-lg border bg-background px-3 py-1"
                  />
                </td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    disabled={savingSport === row.sport}
                    onClick={() => handleSave(row)}
                    className="rounded-lg bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    {savingSport === row.sport ? 'Envoi…' : 'Enregistrer'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}