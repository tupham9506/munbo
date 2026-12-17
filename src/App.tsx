import { useState } from 'react'
import { ActionIcon } from '@mantine/core'
import { ChevronLeft } from 'lucide-react'
import Home from './pages/Home'
import JoinRoom from './pages/JoinRoom'
import TuLayGame from './pages/TuLayGame'
import './index.css'

type Page =
  | { name: 'home' }
  | { name: 'join'; game: string }
  | { name: 'play'; game: string; roomId: string; playerName: string }

export default function App() {
  const [page, setPage] = useState<Page>({ name: 'home' })

  if (page.name === 'home') {
    return <Home onSelectGame={(game) => setPage({ name: 'join', game })} />
  }

  if (page.name === 'join') {
    return (
      <JoinRoom
        onJoin={(roomId, playerName) => setPage({ name: 'play', game: page.game, roomId, playerName })}
        onBack={() => setPage({ name: 'home' })}
      />
    )
  }

  return (
    <div className="relative max-w-2xl mx-auto">
      <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 20 }}>
        <ActionIcon variant="subtle" size="lg" onClick={() => setPage({ name: 'home' })}>
          <ChevronLeft size={20} />
        </ActionIcon>
      </div>
      <TuLayGame roomId={page.roomId} playerName={page.playerName} />
    </div>
  )
}
