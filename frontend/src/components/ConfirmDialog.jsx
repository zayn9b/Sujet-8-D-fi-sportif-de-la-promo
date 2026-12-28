import { useEffect, useState } from 'react'

export default function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = 'Confirmer',
    danger = false,
    confirmText = null,
    onConfirm,
    onCancel,
}) {
    // NOUVEAU : ce que l'utilisateur a tapé
    const [typed, setTyped] = useState('')

    // NOUVEAU : quand la fenêtre se ferme, on efface la saisie
    useEffect(() => {
        if (!open) setTyped('')
    }, [open])

    // Fenêtre fermée : on n'affiche rien (après les hooks !)
    if (!open) return null

    // NOUVEAU : le bouton est actif si aucun mot n'est demandé, ou si le bon mot est tapé
    const canConfirm = !confirmText || typed === confirmText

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

                {/* NOUVEAU : champ de saisie, seulement si un mot est demandé */}
                {confirmText && (
                    <label className="mt-4 flex flex-col gap-1 text-sm font-medium">
                        <span>
                            Tape <strong>{confirmText}</strong> pour confirmer
                        </span>
                        <input
                            value={typed}
                            onChange={(e) => setTyped(e.target.value)}
                            className="rounded-lg border bg-background px-3 py-2"
                            autoFocus
                        />
                    </label>
                )}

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
                        disabled={!canConfirm} // NOUVEAU
                        className={`rounded-lg px-4 py-2 font-semibold hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 ${danger ? 'bg-destructive text-destructive-foreground' : 'bg-accent text-accent-foreground'
                            }`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}