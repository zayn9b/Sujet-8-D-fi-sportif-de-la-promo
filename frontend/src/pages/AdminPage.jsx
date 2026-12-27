// Administration : réservée aux admins, organisée en onglets
import { useState } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { Loading } from '../components/common'
import ParticipantsTab from '../components/admin/ParticipantsTab'
import ActivitiesTab from '../components/admin/ActivitiesTab'
import ScoringTab from '../components/admin/ScoringTab'
import ResetTab from '../components/admin/ResetTab'

// Les onglets de la page
const TABS = [
    { id: 'participants', label: 'Participants' },
    { id: 'activites', label: 'Activités' },
    { id: 'bareme', label: 'Barème' },
    { id: 'reset', label: 'Remise à zéro' },
]

export default function AdminPage() {
    const { currentUser, loading } = useAuth()
    // tab = l'onglet affiché
    const [tab, setTab] = useState('participants')

    // Cas 1 : on vérifie encore la connexion
    if (loading) {
        return <Loading />
    }

    // Cas 2 : personne n'est connecté → retour à l'accueil
    if (!currentUser) {
        return <Navigate to="/" replace />
    }

    // Cas 3 : connecté, mais pas admin
    if (currentUser.role !== 'admin') {
        return (
            <div className="mx-auto max-w-6xl px-4 py-16 text-center">
                <h1 className="text-4xl font-bold uppercase">Accès refusé</h1>
                <p className="mt-2 text-muted-foreground">Cette page est réservée aux administrateurs.</p>
            </div>
        )
    }

    // Cas 4 : la page d'administration
    return (
        <div className="mx-auto max-w-6xl px-4 py-8">
            <h1 className="text-5xl font-extrabold uppercase">Administration</h1>

            {/* Boutons des onglets */}
            <div className="mt-5 flex flex-wrap gap-2 border-b pb-3">
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={
                            tab === t.id
                                ? 'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground'
                                : 'rounded-lg px-4 py-2 text-sm font-medium hover:bg-muted'
                        }
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Contenu de l'onglet choisi */}
            <div className="mt-6">
                {tab === 'participants' && <ParticipantsTab />}
                {tab === 'activites' && <ActivitiesTab />}
                {tab === 'bareme' && <ScoringTab />}
                {tab === 'reset' && <ResetTab />}
            </div>
        </div>
    )
}