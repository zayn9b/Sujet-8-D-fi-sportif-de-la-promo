// Page du classement : liste des participants, filtrable par sport
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getLeaderboard, getSports } from '../services/api'
import { Loading, RankBadge, UserAvatar } from '../components/common'

export default function LeaderboardPage() {
  // sports = la liste des sports
  const [sports, setSports] = useState([])
  // sport = le sport choisi dans le filtre
  const [sport, setSport] = useState('all')
  // rows = les lignes du classement (null pendant le chargement)
  const [rows, setRows] = useState(null)
  // permet de changer de page depuis le code
  const navigate = useNavigate()

  // À l'ouverture de la page, on charge la liste des sports
  useEffect(() => {
    getSports().then((list) => setSports(list))
  }, [])

  // À chaque changement de sport, on recharge le classement
  useEffect(() => {
    setRows(null) // affiche "Chargement…" pendant le calcul
    getLeaderboard(sport).then((ranking) => setRows(ranking))
  }, [sport])

  // Les boutons du filtre : "Tous les sports" + un bouton par sport
  const filters = [{ id: 'all', label: 'Tous les sports' }, ...sports]

  // Quand un sport est choisi, on cache ceux qui ont 0 point dans ce sport
  const visibleRows = !rows || sport === 'all' ? rows : rows.filter((row) => row.total_points > 0)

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

      {/* Tableau du classement */}
      <div className="mt-6 overflow-hidden rounded-xl border bg-card shadow-card">
        {!visibleRows ? (
          <Loading />
        ) : visibleRows.length === 0 ? (
          // Message si personne n'a de points dans ce sport
          <p className="py-10 text-center text-muted-foreground">Aucune activité pour ce sport</p>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-muted text-sm text-muted-foreground">
              <tr>
                <th className="p-3">Rang</th>
                <th className="p-3">Participant</th>
                <th className="p-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr
                  key={row.discord_id}
                  onClick={() => navigate(`/participant/${row.discord_id}`)}
                  // Fond vert seulement pour le top 3 qui a des points
                  className={`cursor-pointer border-t hover:bg-muted/60 ${row.rank <= 3 && row.total_points > 0 ? 'bg-accent/15 font-semibold' : ''}`}
                >
                  <td className="p-3">
                    {row.total_points > 0 ? (
                      <RankBadge rank={row.rank} />
                    ) : (
                      // Pas de médaille pour ceux qui n'ont aucun point : badge gris avec le rang
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted font-display text-lg font-bold text-muted-foreground">
                        {row.rank}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <span className="flex items-center gap-3">
                      <UserAvatar user={row} size={36} />
                      {row.username}
                    </span>
                  </td>
                  <td className="p-3 text-right font-display text-xl font-bold">{row.total_points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}