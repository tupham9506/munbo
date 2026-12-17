import { useCallback, useState } from 'react'
import { ActionIcon } from '@mantine/core'
import { ChevronLeft } from 'lucide-react'
import Crow from './components/Crow'
import Home from './pages/Home'
import JoinRoom from './pages/JoinRoom'
import TuLayGame from './pages/TuLayGame'
import './index.css'

type Page =
  | { name: 'home' }
  | { name: 'join'; game: string }
  | { name: 'play'; game: string; roomId: string; playerName: string }

function loadPage(): Page {
  try {
    const saved = localStorage.getItem('munbo_page')
    if (saved) {
      const parsed = JSON.parse(saved)
      if (parsed?.name) return parsed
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

  const crow = <Crow />

  if (page.name === 'home') {
    return <>{crow}<Home onSelectGame={(game) => setPage({ name: 'join', game })} /></>
  }

  if (page.name === 'join') {
    return (
      <>{crow}<JoinRoom
        onJoin={(roomId, playerName) => setPage({ name: 'play', game: page.game, roomId, playerName })}
        onBack={() => setPage({ name: 'home' })}
      /></>
    )
  }

  return (
    <>{crow}<div className="relative max-w-2xl mx-auto">
      <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 20 }}>
        <ActionIcon variant="subtle" size="lg" onClick={() => setPage({ name: 'home' })}>
          <ChevronLeft size={20} />
        </ActionIcon>
      </div>
      <TuLayGame roomId={page.roomId} playerName={page.playerName} />
    </div></>
  )
}
