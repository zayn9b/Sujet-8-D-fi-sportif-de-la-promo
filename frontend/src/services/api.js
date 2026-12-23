

const FAKE_PARTICIPANTS = [
  { id: '1', username: 'maxime.b', avatarUrl: null, totalPoints: 136 },
  { id: '2', username: 'ines.swim', avatarUrl: null, totalPoints: 132 },
  { id: '3', username: 'camille_zen', avatarUrl: null, totalPoints: 98 },
  { id: '4', username: 'lucas.velo', avatarUrl: null, totalPoints: 87 },
  { id: '5', username: 'sara.run', avatarUrl: null, totalPoints: 74 },
]

// Petite pause pour imiter le temps de réponse d'un serveur
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}


export async function getLeaderboard() {
  await wait(300)
  const sorted = [...FAKE_PARTICIPANTS].sort((a, b) => b.totalPoints - a.totalPoints)
  return sorted.map((participant, index) => ({ ...participant, rank: index + 1 }))
}