// Page d'accueil : présentation du défi, fonctionnement en 3 étapes, aperçu du podium
import { useEffect, useState } from 'react' // NOUVEAU
import { Link } from 'react-router'
import heroImg from '../assets/hero-sport.jpg'
import { getLeaderboard } from '../services/api' // NOUVEAU
import { useAuth } from '../context/AuthContext'
import { currentMonthLabel } from '../lib/format'
import { DiscordButton, Loading, RankBadge, UserAvatar } from '../components/common' // NOUVEAU : Loading, RankBadge, UserAvatar

// Les 3 étapes de la section "Comment ça marche"
const steps = [
  { number: '1', title: 'Connecte-toi', text: 'Un clic avec ton compte Discord, sans mot de passe.' },
  { number: '2', title: 'Déclare tes séances', text: 'Sport, durée, date : tes points sont calculés selon le barème.' },
  { number: '3', title: 'Grimpe au classement', text: 'Cumule des points tout le mois et vise le podium.' },
]

export default function HomePage() {
  // On récupère l'utilisateur connecté et la fonction de connexion
  const { currentUser, login } = useAuth()

  // NOUVEAU : top = les 3 premiers (null tant que les données ne sont pas arrivées)
  const [top, setTop] = useState(null)

  // NOUVEAU : à l'ouverture de la page, on charge le classement et on garde les 3 premiers
  useEffect(() => {
    // On garde seulement ceux qui ont des points, puis les 3 premiers
    getLeaderboard().then((ranking) => setTop(ranking.filter((p) => p.total_points > 0).slice(0, 3)))
  }, [])

  return (
    <div>
      {/* ===== Bandeau principal avec photo ===== */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        {/* Photo en fond, à moitié transparente */}
        <img src={heroImg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        {/* Dégradé posé sur la photo */}
        <div className="absolute inset-0 bg-hero opacity-70" />

        {/* Contenu, au-dessus de la photo et du dégradé */}
        <div className="relative mx-auto max-w-6xl px-4 py-20 md:py-28">
          <p className="mb-3 inline-block rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">
            Défi de {currentMonthLabel()}
          </p>
          <h1 className="max-w-3xl text-5xl font-extrabold uppercase leading-none md:text-7xl">
            Défi Sportif de la Promo
          </h1>
          <p className="mt-5 max-w-xl text-lg text-primary-foreground/85">
            Tout le mois, chaque séance de sport te rapporte des points. Course, vélo, natation, yoga… tout compte !
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/classement"
              className="inline-flex h-11 items-center rounded-lg bg-accent px-6 font-semibold text-accent-foreground hover:opacity-90"
            >
              Voir le classement
            </Link>
            {/* Bouton de connexion seulement si personne n'est connecté */}
            {!currentUser && <DiscordButton onClick={() => login()} />}
          </div>
        </div>
      </section>

      {/* ===== Comment ça marche ===== */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-4xl font-bold uppercase">Comment ça marche</h2>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {/* Une carte par étape du tableau steps */}
          {steps.map((step) => (
            <div key={step.number} className="rounded-xl border bg-card p-6 shadow-card">
              <span className="font-display text-5xl font-extrabold text-ring">{step.number}</span>
              <h3 className="mt-2 text-2xl font-bold">{step.title}</h3>
              <p className="mt-1 text-muted-foreground">{step.text}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-muted-foreground">
          Chaque sport rapporte des points selon un barème défini par les organisateurs, avec un plafond de points par jour pour garder le défi équitable.
        </p>
      </section>

      {/* ===== NOUVEAU : Podium ===== */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex items-end justify-between">
          <h2 className="text-4xl font-bold uppercase">Le podium</h2>
          <Link to="/classement" className="text-sm font-semibold underline">Classement complet</Link>
        </div>

        {/* Si top vaut null : chargement. Sinon : les 3 cartes. */}
        {!top ? (
          <Loading />
        ) : top.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed py-10 text-center text-muted-foreground">
            Personne n'a encore de points ce mois-ci. À toi de lancer le défi !
          </p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {top.map((participant) => (
              <Link
                key={participant.discord_id}
                to={`/participant/${participant.discord_id}`}
                className="flex items-center gap-4 rounded-xl border bg-card p-5 shadow-card transition hover:-translate-y-0.5"
              >
                <RankBadge rank={participant.rank} />
                <UserAvatar user={participant} size={48} />
                <div>
                  <p className="font-semibold">{participant.username}</p>
                  <p className="font-display text-2xl font-bold">{participant.total_points} pts</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}