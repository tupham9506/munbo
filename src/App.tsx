import { useState } from 'react'
import Home from './pages/Home'
import TuLayGame from './pages/TuLayGame'
import './index.css'

export default function App() {
  const [game, setGame] = useState<{ roomId: string; playerName: string } | null>(null)

  if (!game) {
    return <Home onJoin={(roomId, playerName) => setGame({ roomId, playerName })} />
  }

  return (
    <div className="relative">
      <button
        onClick={() => setGame(null)}
        className="absolute top-3 left-3 z-10 p-2 rounded-xl glass text-zinc-400 hover:text-white active:scale-90 transition-all"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <TuLayGame roomId={game.roomId} playerName={game.playerName} />
    </div>
  )
}
