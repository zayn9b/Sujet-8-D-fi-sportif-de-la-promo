// Onglet "Remise à zéro" : remet à 0 les points des activités du mois actif
import { useState } from 'react'
import { resetLeaderboard } from '../../services/api'
import ConfirmDialog from '../ConfirmDialog'

export default function ResetTab() {
  const [open, setOpen] = useState(false) // fenêtre de confirmation ouverte ?
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  // Lancée après la confirmation
  async function handleReset() {
    setOpen(false)
    setMessage('')
    setError('')
    setSending(true)
    try {
      const result = await resetLeaderboard()
      setMessage(
        `Classement remis à zéro : ${result.activites_remises_a_zero} activité(s) du mois passée(s) à 0 point.`
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="max-w-2xl rounded-xl border border-destructive/40 bg-card p-6 shadow-card">
      <h2 className="text-2xl font-bold uppercase">Remettre le classement à zéro</h2>
      <p className="mt-2 text-muted-foreground">
        Toutes les activités du mois actif passent à <strong>0 point</strong>. Les activités restent visibles,
        mais le classement du mois repart de zéro. <strong>Cette action est irréversible.</strong>
      </p>

      {message && <p className="mt-4 rounded-lg bg-accent/20 px-3 py-2 text-sm">{message}</p>}
      {error && <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

      <button
        type="button"
        disabled={sending}
        onClick={() => setOpen(true)}
        className="mt-6 h-11 rounded-lg bg-destructive px-6 font-semibold text-destructive-foreground hover:opacity-90 disabled:opacity-50"
      >
        {sending ? 'Remise à zéro…' : 'Remettre à zéro'}
      </button>

      <ConfirmDialog
        open={open}
        title="Tout remettre à zéro ?"
        message="Les points de toutes les activités du mois actif seront perdus."
        confirmLabel="Remettre à zéro"
        danger
        confirmText="CONFIRMER"
        onConfirm={handleReset}
        onCancel={() => setOpen(false)}
      />
    </div>
  )
}