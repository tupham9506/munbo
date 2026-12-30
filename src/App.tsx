import { useCallback, useState } from 'react'
import Home from './pages/Home'
import TuLayGame from './pages/TuLayGame'
import PuzzleGame from './pages/puzzle'
import DetectiveGame from './pages/detective'
import './index.css'

type Page =
  | { name: 'home' }
  | { name: 'play'; game: string; roomId: string; playerName: string }

function loadPage(): Page {
  try {
    const saved = localStorage.getItem('munbo_page')
    if (saved) {
      const parsed = JSON.parse(saved)
      if (parsed?.name === 'play' && parsed.roomId && parsed.playerName) return parsed
    }
  } catch { /* ignore */ }
  return { name: 'home' }
}

export default function App() {
  const [page, _setPage] = useState<Page>(loadPage)

  const setPage = useCallback((p: Page) => {
    localStorage.setItem('munbo_page', JSON.stringify(p))
    _setPage(p)
  }, [])

  if (page.name === 'home') {
    return (
      <Home onPlay={(game, roomId, playerName) => setPage({ name: 'play', game, roomId, playerName })} />
    )
  }

  return (
    <div className="relative max-w-2xl mx-auto">
      {page.game === 'puzzle'
        ? <PuzzleGame roomId={page.roomId} playerName={page.playerName} onExit={() => setPage({ name: 'home' })} />
        : page.game === 'detective'
          ? <DetectiveGame roomId={page.roomId} playerName={page.playerName} onExit={() => setPage({ name: 'home' })} onRename={playerName => setPage({ ...page, playerName })} />
          : <TuLayGame roomId={page.roomId} playerName={page.playerName} />
      }
    </div>
  )
}
