// Page du classement : liste des participants, filtrable par sport
import { useEffect, useState } from 'react'
import { getSports } from '../services/api'

export default function LeaderboardPage() {
  // sports = la liste des sports 
  const [sports, setSports] = useState([])
  // sport = le sport choisi dans le filtre
  const [sport, setSport] = useState('all')

  // À l'ouverture de la page, on charge la liste des sports
  useEffect(() => {
    getSports().then((list) => setSports(list))
  }, [])

  // Les boutons du filtre : "Tous les sports" + un bouton par sport
  const filters = [{ id: 'all', label: 'Tous les sports' }, ...sports]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-5xl font-extrabold uppercase">Classement</h1>

      {/* Boutons du filtre */}
      <div className="mt-5 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setSport(filter.id)}
            className={
              sport === filter.id
                ? 'rounded-full border border-primary bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground'
                : 'rounded-full border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted'
            }
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Ligne de test provisoire  */}
      <p className="mt-4 text-muted-foreground">Sport choisi : {sport}</p>
    </div>
  )
}