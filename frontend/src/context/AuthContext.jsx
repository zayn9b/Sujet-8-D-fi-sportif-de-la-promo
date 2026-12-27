// Connexion de l'utilisateur via Discord.
// Garde en mémoire qui est connecté, pour tous les composants du site.
import { createContext, useContext, useEffect, useState } from 'react'
import { getMe, saveToken, logoutRequest, LOGIN_URL } from '../services/api'

// La "boîte" partagée
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // currentUser = { discord_id, username, role } ou null si personne n'est connecté
  const [currentUser, setCurrentUser] = useState(null)
  // loading = true pendant qu'on vérifie la connexion au démarrage
  const [loading, setLoading] = useState(true)

  // Au démarrage du site
  useEffect(() => {
    // 1. Retour de Discord : le token est-il dans l'adresse ?
    const params = new URLSearchParams(window.location.search)
    const tokenInUrl = params.get('token')

    if (tokenInUrl) {
      saveToken(tokenInUrl)
      // On efface le token de l'adresse, sans recharger la page
      window.history.replaceState(null, '', window.location.pathname)
    }

    // 2. On demande au backend qui est connecté
    getMe()
      .then((user) => setCurrentUser(user))
      .catch(() => setCurrentUser(null))
      .finally(() => setLoading(false))
  }, [])

  // Connexion : on part vers la page Discord (via le backend)
  function login() {
    window.location.href = LOGIN_URL
  }

  // Déconnexion : le backend fait expirer la session, puis on oublie l'utilisateur
  async function logout() {
    await logoutRequest()
    setCurrentUser(null)
  }

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// Raccourci pour ouvrir la boîte depuis un composant
export function useAuth() {
  return useContext(AuthContext)
}