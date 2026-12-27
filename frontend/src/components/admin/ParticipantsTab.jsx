// Onglet "Participants" : liste des utilisateurs, leur état de connexion,
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { adminLogoutUser, getActiveSessions, getLeaderboard } from '../../services/api' // NOUVEAU : getActiveSessions
import { Loading, UserAvatar } from '../common'

export default function ParticipantsTab() {
  const { currentUser } = useAuth()

  // users = tous les utilisateurs (null pendant le chargement)
  const [users, setUsers] = useState(null)
  // NOUVEAU : connected = les discord_id des utilisateurs connectés
  const [connected, setConnected] = useState([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // NOUVEAU : charge (ou recharge) la liste des connectés
  function loadSessions() {
    getActiveSessions()
      .then((list) => setConnected(list))
      .catch((err) => setError(err.message))
  }

  // Au chargement : les utilisateurs (triés par pseudo) et les connectés
  useEffect(() => {
    getLeaderboard('all').then((list) => {
      setUsers([...list].sort((a, b) => a.username.localeCompare(b.username)))
    })
    loadSessions()
  }, [])

  // Déconnecter un utilisateur (après confirmation)
  async function handleLogout(user) {
    if (!window.confirm(`Déconnecter ${user.username} ?`)) return

    setMessage('')
    setError('')
    try {
      const result = await adminLogoutUser(user.discord_id)
      setMessage(`${user.username} a été déconnecté (${result.sessions_fermees} session(s) fermée(s)).`)
      loadSessions() // NOUVEAU : on met à jour les états de connexion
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
              // NOUVEAU : est-ce que cet utilisateur est connecté ?
              const isConnected = connected.includes(user.discord_id)
              const isMe = user.discord_id === currentUser.discord_id

              return (
                <tr key={user.discord_id} className="border-t">
                  <td className="p-3">
                    <span className="flex items-center gap-3">
                      <UserAvatar user={user} size={36} />
                      {user.username}
                    </span>
                  </td>

                  {/* NOUVEAU : badge d'état */}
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
                        onClick={() => handleLogout(user)}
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
    </div>
  )
}