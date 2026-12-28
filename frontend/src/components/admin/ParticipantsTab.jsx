// Onglet "Participants" : liste des utilisateurs, leur état de connexion,
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { adminLogoutUser, getActiveSessions, getUsers } from '../../services/api'
import { Loading, UserAvatar } from '../common'
import ConfirmDialog from '../ConfirmDialog' // NOUVEAU

export default function ParticipantsTab() {
    const { currentUser } = useAuth()

    const [users, setUsers] = useState(null)
    const [connected, setConnected] = useState([])
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    const [userToLogout, setUserToLogout] = useState(null)

    function loadSessions() {
        getActiveSessions()
            .then((list) => setConnected(list))
            .catch((err) => setError(err.message))
    }

    useEffect(() => {
        getUsers().then((list) => {
            setUsers([...list].sort((a, b) => a.username.localeCompare(b.username)))
        })
        loadSessions()
    }, [])

    async function confirmLogout() {
        const user = userToLogout
        setUserToLogout(null) // on ferme la fenêtre
        setMessage('')
        setError('')
        try {
            const result = await adminLogoutUser(user.discord_id)
            setMessage(`${user.username} a été déconnecté (${result.sessions_fermees} session(s) fermée(s)).`)
            loadSessions()
        } catch (err) {
            setError(err.message)
        }
    }

    if (!users) {
        return <Loading />
    }

    return (
        <div>
            <p className="text-muted-foreground">
                Déconnecter un utilisateur invalide son token : il devra se reconnecter avec Discord.
            </p>

            {message && <p className="mt-4 rounded-lg bg-accent/20 px-3 py-2 text-sm">{message}</p>}
            {error && <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

            <div className="mt-4 overflow-hidden rounded-xl border bg-card shadow-card">
                <table className="w-full text-left">
                    <thead className="bg-muted text-sm text-muted-foreground">
                        <tr>
                            <th className="p-3">Participant</th>
                            <th className="p-3">État</th>
                            <th className="p-3 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => {
                            // Est-ce que cet utilisateur est connecté ? Est-ce moi ?
                            const isConnected = connected.includes(user.discord_id)
                            const isMe = user.discord_id === currentUser.discord_id

                            return (
                                <tr key={user.discord_id} className="border-t">
                                    <td className="p-3">
                                        <span className="flex items-center gap-3">
                                            <UserAvatar user={user} size={36} />
                                            {user.username}
                                            {user.role === 'admin' && (
                                                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                                                    Admin
                                                </span>
                                            )}
                                        </span>
                                    </td>

                                    {/* Badge d'état */}
                                    <td className="p-3">
                                        {isConnected ? (
                                            <span className="rounded-full bg-accent/30 px-2 py-0.5 text-xs font-semibold">Connecté</span>
                                        ) : (
                                            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Déconnecté</span>
                                        )}
                                    </td>

                                    {/* Bouton seulement si l'utilisateur est connecté, et si ce n'est pas moi */}
                                    <td className="p-3 text-right">
                                        {isMe ? (
                                            <span className="text-sm text-muted-foreground">C'est toi</span>
                                        ) : isConnected ? (
                                            <button
                                                type="button"
                                                onClick={() => setUserToLogout(user)} // NOUVEAU : ouvre la fenêtre
                                                className="rounded-lg bg-destructive px-3 py-1 text-sm font-medium text-destructive-foreground hover:opacity-90"
                                            >
                                                Déconnecter
                                            </button>
                                        ) : null}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {/* NOUVEAU : fenêtre de confirmation */}
            <ConfirmDialog
                open={userToLogout !== null}
                title="Déconnecter ?"
                message={userToLogout ? `${userToLogout.username} devra se reconnecter avec Discord.` : ''}
                confirmLabel="Déconnecter"
                danger
                onConfirm={confirmLogout}
                onCancel={() => setUserToLogout(null)}
            />
        </div>
    )
}