import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActionIcon, Badge, Button, Group, Loader, Text, TextInput, Tooltip } from '@mantine/core'
import { BookOpen, MessageCircle, Send } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  joinPuzzleRoom, onPuzzleRoom, startPuzzleGame, advanceRoom,
  updatePuzzleData, sendPuzzleChat, onPuzzleChat, type ChatMessage,
} from '../../services/puzzleFirebase'
import { generatePuzzles, getJournalEntries, isRoomSolved, ROOM_PUZZLES, type Role } from './types'
import PhaserGame from '../../game/PhaserGame'
import {
  StarmapPanel, FreqPanel,
  SwitchPanel, TankPanel,
  ReactorPanel, WavePanel,
  CoordsPanel, DishPanel,
  CargoPanel, ColorPanel,
  LaunchPanel, IgnitionPanel,
  SecretPopup,
} from './panels'

const ROOM_NAMES: Record<number, string> = {
  1: 'Khoang Lái',
  2: 'Khoang Sinh Tồn',
  3: 'Khoang Máy',
  4: 'Khoang Liên Lạc',
  5: 'Khoang Hàng',
  6: 'Khoang Thoát',
}

const ROOM_ICONS: Record<number, string> = { 1: '🚀', 2: '🫧', 3: '⚡', 4: '📡', 5: '📦', 6: '🚪' }

export default function PuzzleGame({ roomId, playerName }: { roomId: string; playerName: string }) {
  const [role, setRole] = useState<Role | null>(null)
  const [roomFull, setRoomFull] = useState(false)
  const [gameState, setGameState] = useState<Record<string, unknown> | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [showChat, setShowChat] = useState(false)
  const [showJournal, setShowJournal] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [transitioning, setTransitioning] = useState(false)
  const [unreadChat, setUnreadChat] = useState(0)
  const [activePanel, setActivePanel] = useState<string | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const advancedRef = useRef<number>(0)

  const params = useMemo(() => generatePuzzles(roomId), [roomId])

  useEffect(() => {
    joinPuzzleRoom(roomId, playerName).then(r => {
      if (r === 'full') setRoomFull(true)
      else setRole(r)
    })
  }, [roomId, playerName])

  useEffect(() => {
    return onPuzzleRoom(roomId, setGameState)
  }, [roomId])

  useEffect(() => {
    return onPuzzleChat(roomId, (msg) => {
      setChatMessages(prev => [...prev, msg])
      if (!showChat) setUnreadChat(prev => prev + 1)
    })
  }, [roomId, showChat])

  useEffect(() => {
    if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, showChat])

  const players = (gameState?.players ?? {}) as Record<string, { role: string }>
  const playerCount = Object.keys(players).length
  const currentRoom = (gameState?.currentRoom ?? 0) as number
  const puzzles = (gameState?.puzzles ?? {}) as Record<string, Record<string, unknown>>
  const startedAt = gameState?.startedAt as number | undefined
  const completedAt = gameState?.completedAt as number | undefined

  const solvedMap = useMemo(() => {
    const m: Record<string, boolean> = {}
    for (const [k, v] of Object.entries(puzzles)) m[k] = !!v?.solved
    return m
  }, [puzzles])

  const foundSecrets = useMemo(() => {
    const m: Record<string, boolean> = {}
    for (const secret of params.secrets) {
      const sf = puzzles[secret.id] as Record<string, unknown> | undefined
      if (role === 'A' && sf?.foundA) m[secret.id] = true
      if (role === 'B' && sf?.foundB) m[secret.id] = true
    }
    return m
  }, [puzzles, params.secrets, role])

  const journalEntries = useMemo(
    () => role ? getJournalEntries(params, solvedMap, puzzles, role) : [],
    [params, solvedMap, puzzles, role],
  )

  useEffect(() => {
    if (currentRoom >= 1 && currentRoom <= 6 && !transitioning) {
      if (isRoomSolved(currentRoom, puzzles as Record<string, { solved?: boolean }>) && advancedRef.current < currentRoom) {
        advancedRef.current = currentRoom
        setActivePanel(null)
        setTransitioning(true)
        setTimeout(() => {
          advanceRoom(roomId, currentRoom + 1)
          setTimeout(() => setTransitioning(false), 600)
        }, 1800)
      }
    }
  }, [currentRoom, puzzles, roomId, transitioning])

  const handleUpdate = useCallback((puzzleId: string, data: Record<string, unknown>) => {
    updatePuzzleData(roomId, puzzleId, data)
  }, [roomId])

  const handleObjectClick = useCallback((id: string) => {
    if (id.startsWith('s') && role) {
      const foundKey = role === 'A' ? 'foundA' : 'foundB'
      const sf = puzzles[id] as Record<string, unknown> | undefined
      if (!sf?.[foundKey]) {
        updatePuzzleData(roomId, id, { [foundKey]: true })
      }
    }
    setActivePanel(prev => prev === id ? null : id)
    setShowChat(false)
    setShowJournal(false)
  }, [role, puzzles, roomId])

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault()
    const text = chatInput.trim()
    if (!text) return
    sendPuzzleChat(roomId, playerName, text)
    setChatInput('')
  }

  const elapsed = startedAt ? Math.floor(((completedAt || Date.now()) - startedAt) / 1000) : 0
  const minutes = Math.floor(elapsed / 60)
  const seconds = elapsed % 60

  // ── Loading ──
  if (role === null && !roomFull) {
    return (
      <div className="puzzle-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh' }}>
        <div style={{ textAlign: 'center' }}>
          <Loader color="#00d4ff" type="dots" size="lg" />
          <Text c="#667788" mt="lg">Đang kết nối...</Text>
        </div>
      </div>
    )
  }

  if (roomFull) {
    return (
      <div className="puzzle-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh' }}>
        <Text c="#00d4ff" size="lg" fw={700}>Phòng đã đầy (2/2 người chơi)</Text>
      </div>
    )
  }

  // ── Waiting for 2nd player ──
  if (playerCount < 2 || currentRoom === 0) {
    return (
      <div className="puzzle-bg" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', padding: 24 }}>
        <div className="puzzle-fog" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
          <Text size="3rem" mb="md">🛸</Text>
          <Text size="xl" fw={800} c="#00d4ff" mb="xs">Trạm Không Gian</Text>
          <Text c="#667788" mb="xl">Bạn là Phi hành gia {role}</Text>

          {playerCount < 2 ? (
            <>
              <Loader color="#00d4ff" type="dots" size="sm" />
              <Text c="#667788" mt="md" size="sm">Đang chờ phi hành gia thứ 2...</Text>
              <Text c="#445" size="xs" mt="xs">Mã phòng: <b style={{ color: '#00d4ff', fontFamily: 'monospace' }}>{roomId}</b></Text>
            </>
          ) : (
            <Button
              variant="gradient"
              gradient={{ from: '#00d4ff', to: '#0066cc' }}
              size="lg"
              onClick={() => startPuzzleGame(roomId)}
              mt="md"
              style={{ boxShadow: '0 4px 20px rgba(0,212,255,0.3)' }}
            >
              Khởi động trạm
            </Button>
          )}
        </motion.div>
      </div>
    )
  }

  // ── Victory ──
  if (currentRoom === 7) {
    return (
      <div className="puzzle-bg" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', padding: 24 }}>
        <div className="puzzle-fog" />
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}
        >
          <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ repeat: Infinity, duration: 2 }}>
            <Text size="4rem">🚀</Text>
          </motion.div>
          <Text size="xl" fw={800} c="#4ade80" mt="md">Thoát khỏi trạm!</Text>
          <Text c="#667788" mt="xs">Các phi hành gia đã trở về Trái Đất an toàn</Text>
          <div style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 16, padding: '16px 32px', marginTop: 24 }}>
            <Text c="#4ade80" size="2rem" fw={800} style={{ fontFamily: 'monospace' }}>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </Text>
            <Text c="#667788" size="sm" mt={4}>Thời gian hoàn thành</Text>
          </div>
        </motion.div>
      </div>
    )
  }

  // ── Game ──
  const totalPuzzles = Object.values(ROOM_PUZZLES).flat().length
  const solvedCount = Object.values(solvedMap).filter(Boolean).length

  function renderPanel() {
    if (!activePanel || !role) return null

    // Secret popup
    if (activePanel.startsWith('s')) {
      const secret = params.secrets.find(s => s.id === activePanel)
      if (secret) return <SecretPopup secret={secret} role={role} onBack={() => setActivePanel(null)} />
      return null
    }

    const puzzleState = (puzzles[activePanel] ?? {}) as Record<string, unknown>
    const onBack = () => setActivePanel(null)
    const onUpdate = (d: Record<string, unknown>) => handleUpdate(activePanel, d)

    switch (activePanel) {
      case 'r1_starmap':
        return <StarmapPanel role={role} params={params.room1.starmap} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r1_freq':
        return <FreqPanel role={role} params={params.room1.freq} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r2_switches':
        return <SwitchPanel role={role} params={params.room2.switches} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r2_tank':
        return <TankPanel role={role} params={params.room2.tank} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r3_reactor':
        return <ReactorPanel role={role} params={params.room3.reactor} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r3_wave':
        return <WavePanel role={role} params={params.room3.wave} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r4_coords':
        return <CoordsPanel role={role} params={params.room4.coords} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r4_dish':
        return <DishPanel role={role} params={params.room4.dish} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r5_cargo':
        return <CargoPanel role={role} params={params.room5.cargo} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r5_color':
        return <ColorPanel role={role} params={params.room5.colorLock} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r6_launch':
        return <LaunchPanel role={role} params={params.room6.launch} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r6_ignition':
        return <IgnitionPanel role={role} params={params.room6.ignition} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      default: return null
    }
  }

  return (
    <div className="puzzle-bg" style={{ display: 'flex', flexDirection: 'column', height: '100dvh', position: 'relative' }}>
      <div className="puzzle-fog" />

      {/* Header */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(0,212,255,0.1)', flexShrink: 0, position: 'relative', zIndex: 10, backdropFilter: 'blur(20px)' }}>
        <Group justify="space-between">
          <Group gap={10}>
            <Text size="xl">{ROOM_ICONS[currentRoom]}</Text>
            <div>
              <Text fw={700} size="sm" c="#00d4ff">Phòng {currentRoom}: {ROOM_NAMES[currentRoom]}</Text>
              <Group gap={4} mt={2}>
                {[1, 2, 3, 4, 5, 6].map(r => (
                  <div key={r} style={{
                    width: 7, height: 7, borderRadius: 4,
                    background: r < currentRoom ? '#4ade80' : r === currentRoom ? '#00d4ff' : '#222',
                    transition: 'background 0.3s',
                  }} />
                ))}
                <Text size="xs" c="#445" ml={4}>{solvedCount}/{totalPuzzles}</Text>
              </Group>
            </div>
          </Group>
          <Group gap={8}>
            <Badge variant="light" color="cyan" size="sm" style={{ fontFamily: 'monospace' }}>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </Badge>
            <Badge variant="light" color="gray" size="sm">{role}</Badge>
          </Group>
        </Group>
      </div>

      {/* Room transition overlay */}
      <AnimatePresence>
        {transitioning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'absolute', inset: 0, zIndex: 100,
              background: 'rgba(0,0,0,0.9)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3, type: 'spring' }}
            >
              <Text size="3rem" ta="center">✨</Text>
              <Text c="#4ade80" fw={700} size="lg" ta="center" mt="sm">Khoang đã mở khóa!</Text>
              <Text c="#667788" size="sm" ta="center" mt={4}>Đang di chuyển...</Text>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div style={{ flex: 1, position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: activePanel ? '0 0 40%' : '1', minHeight: 0, pointerEvents: activePanel ? 'none' : 'auto' }}>
          <PhaserGame currentRoom={currentRoom} solvedPuzzles={solvedMap} foundSecrets={foundSecrets} onObjectClick={handleObjectClick} inputDisabled={!!activePanel} />
        </div>

        {activePanel && (
          <div style={{ flex: 1, minHeight: 0, overflowY: 'scroll', position: 'relative', zIndex: 5 }}>
            {renderPanel()}
          </div>
        )}

        {!activePanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
            style={{ position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}
          >
            <Text size="xs" c="#445">Chạm vào thiết bị để tương tác</Text>
          </motion.div>
        )}
      </div>

      {/* Bottom bar */}
      <div style={{ flexShrink: 0, borderTop: '1px solid rgba(0,212,255,0.1)', position: 'relative', zIndex: 10, backdropFilter: 'blur(20px)' }}>
        {/* Journal drawer */}
        <AnimatePresence>
          {showJournal && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{ overflow: 'hidden', borderTop: '1px solid rgba(0,212,255,0.1)' }}
            >
              <div style={{ maxHeight: 240, overflow: 'auto', padding: 16 }}>
                <Group gap={6} mb={8}>
                  <BookOpen size={14} color="#00d4ff" />
                  <Text size="xs" fw={700} c="#00d4ff">Nhật ký phi hành</Text>
                </Group>
                {journalEntries.length === 0 ? (
                  <Text size="xs" c="#445">Chưa có dữ liệu. Giải mã các thiết bị!</Text>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {journalEntries.map((e, i) => (
                      <div key={i} style={{
                        padding: '8px 12px', borderRadius: 10,
                        background: e.visibleTo !== 'all' ? 'rgba(0,212,255,0.06)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${e.visibleTo !== 'all' ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.05)'}`,
                      }}>
                        <Group gap={6}>
                          <Text size="sm">{e.icon}</Text>
                          <Text size="xs" c={e.visibleTo !== 'all' ? '#00d4ff' : '#8b8778'}>{e.text}</Text>
                        </Group>
                        {e.visibleTo !== 'all' && (
                          <Badge size="xs" color="cyan" variant="light" mt={4}>Chỉ bạn thấy</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat drawer */}
        <AnimatePresence>
          {showChat && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{ overflow: 'hidden', borderTop: '1px solid rgba(0,212,255,0.1)' }}
            >
              <div style={{ maxHeight: 200, overflow: 'auto', padding: '12px 16px' }}>
                {chatMessages.length === 0 ? (
                  <Text size="xs" c="#445" ta="center">Nhắn tin để trao đổi manh mối!</Text>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {chatMessages.map((m, i) => (
                      <div key={i} style={{ display: 'flex', gap: 6, justifyContent: m.player === playerName ? 'flex-end' : 'flex-start' }}>
                        <div style={{
                          padding: '6px 12px', borderRadius: 12, maxWidth: '80%',
                          background: m.player === playerName ? 'rgba(0,212,255,0.12)' : 'rgba(255,255,255,0.05)',
                          border: `1px solid ${m.player === playerName ? 'rgba(0,212,255,0.2)' : 'rgba(255,255,255,0.08)'}`,
                        }}>
                          <Text size="xs" c="#445" mb={2}>{m.player}</Text>
                          <Text size="sm" c="#e2e0d8">{m.text}</Text>
                        </div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>
                )}
              </div>
              <form onSubmit={handleSendChat} style={{ display: 'flex', gap: 8, padding: '8px 16px 12px' }}>
                <TextInput
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="Nhắn manh mối..."
                  size="sm"
                  style={{ flex: 1 }}
                  styles={{ input: { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(0,212,255,0.12)', color: '#e2e0d8' } }}
                  autoFocus
                />
                <ActionIcon type="submit" variant="gradient" gradient={{ from: '#00d4ff', to: '#0066cc' }} size={36} radius="xl" disabled={!chatInput.trim()}>
                  <Send size={16} />
                </ActionIcon>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bar buttons */}
        <div style={{ display: 'flex', gap: 8, padding: '8px 16px', alignItems: 'center' }} className="safe-bottom">
          <Tooltip label="Nhật ký phi hành">
            <ActionIcon
              variant={showJournal ? 'filled' : 'subtle'}
              color={showJournal ? 'cyan' : 'gray'}
              size={40}
              radius="xl"
              onClick={() => { setShowJournal(v => !v); setShowChat(false); setActivePanel(null) }}
            >
              <BookOpen size={18} />
            </ActionIcon>
          </Tooltip>
          <Text size="xs" c="#445" style={{ flex: 1, textAlign: 'center' }}>
            {journalEntries.filter(e => e.visibleTo !== 'all').length > 0 && '🔑 Có dữ liệu riêng!'}
          </Text>
          <Tooltip label="Chat">
            <div style={{ position: 'relative' }}>
              <ActionIcon
                variant={showChat ? 'filled' : 'subtle'}
                color={showChat ? 'cyan' : 'gray'}
                size={40}
                radius="xl"
                onClick={() => { setShowChat(v => !v); setShowJournal(false); setUnreadChat(0); setActivePanel(null) }}
              >
                <MessageCircle size={18} />
              </ActionIcon>
              {unreadChat > 0 && !showChat && (
                <div style={{
                  position: 'absolute', top: -4, right: -4,
                  width: 18, height: 18, borderRadius: 9,
                  background: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text size="xs" c="white" fw={700}>{unreadChat}</Text>
                </div>
              )}
            </div>
          </Tooltip>
        </div>
      </div>
    </div>
  )
}
