// Fenêtre de confirmation, dans le style du site (remplace window.confirm).
// open      : afficher ou non la fenêtre
// title     : titre ; message : texte d'explication
// confirmLabel : texte du bouton de confirmation
// danger    : true = bouton rouge (action importante)
// onConfirm / onCancel : fonctions appelées au clic
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmer',
  danger = false,
  onConfirm,
  onCancel,
}) {
  // Fenêtre fermée : on n'affiche rien
  if (!open) return null

  return (
    // Fond sombre qui couvre toute la page (un clic dessus = annuler)
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onCancel}>
      {/* La fenêtre (un clic dedans ne ferme pas) */}
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl bg-card p-6 shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold uppercase">{title}</h2>
        <p className="mt-2 text-muted-foreground">{message}</p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg bg-secondary px-4 py-2 font-medium text-secondary-foreground hover:opacity-90"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 font-semibold hover:opacity-90 ${
              danger ? 'bg-destructive text-destructive-foreground' : 'bg-accent text-accent-foreground'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}