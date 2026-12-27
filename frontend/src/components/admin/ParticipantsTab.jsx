// Onglet "Participants" : liste des utilisateurs, avec un bouton pour les déconnecter
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { adminLogoutUser, getLeaderboard } from '../../services/api'
import { Loading, UserAvatar } from '../common'

export default function ParticipantsTab() {
  const { currentUser } = useAuth()

  // users = tous les utilisateurs (null pendant le chargement)
  const [users, setUsers] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // On charge la liste des utilisateurs, triée par pseudo
  useEffect(() => {
    getLeaderboard('all').then((list) => {
      setUsers([...list].sort((a, b) => a.username.localeCompare(b.username)))
    })
  }, [])

  // Déconnecter un utilisateur (après confirmation)
  async function handleLogout(user) {
    if (!window.confirm(`Déconnecter ${user.username} ?`)) return

    setMessage('')
    setError('')
    try {
      const result = await adminLogoutUser(user.discord_id)
      setMessage(`${user.username} a été déconnecté (${result.sessions_fermees} session(s) fermée(s)).`)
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
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.discord_id} className="border-t">
                <td className="p-3">
                  <span className="flex items-center gap-3">
                    <UserAvatar user={user} size={36} />
                    {user.username}
                  </span>
                </td>
                <td className="p-3 text-right">
                  {/* On ne peut pas se déconnecter soi-même depuis ici */}
                  {user.discord_id === currentUser.discord_id ? (
                    <span className="text-sm text-muted-foreground">C'est toi</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleLogout(user)}
                      className="rounded-lg bg-destructive px-3 py-1 text-sm font-medium text-destructive-foreground hover:opacity-90"
                    >
                      Déconnecter
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}