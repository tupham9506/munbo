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
  MirrorPanel, PaintingPanel,
  BooksPanel, GlobePanel,
  PotionPanel, WiresPanel,
  Lock1Panel, Lock2Panel, ClockPanel,
} from './panels'

const ROOM_NAMES: Record<number, string> = {
  1: 'Tiền Sảnh',
  2: 'Thư Viện',
  3: 'Phòng Thí Nghiệm',
  4: 'Tầng Hầm',
}

const ROOM_ICONS: Record<number, string> = { 1: '🏚️', 2: '📚', 3: '🧪', 4: '🔐' }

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

  const journalEntries = useMemo(
    () => role ? getJournalEntries(params, solvedMap, role) : [],
    [params, solvedMap, role],
  )

  useEffect(() => {
    if (currentRoom >= 1 && currentRoom <= 4 && !transitioning) {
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
    setActivePanel(prev => prev === id ? null : id)
    setShowChat(false)
    setShowJournal(false)
  }, [])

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
          <Loader color="#d4a853" type="dots" size="lg" />
          <Text c="#8b8778" mt="lg">Đang kết nối...</Text>
        </div>
      </div>
    )
  }

  if (roomFull) {
    return (
      <div className="puzzle-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh' }}>
        <Text c="#d4a853" size="lg" fw={700}>Phòng đã đầy (2/2 người chơi)</Text>
      </div>
    )
  }

  // ── Waiting for 2nd player ──
  if (playerCount < 2 || currentRoom === 0) {
    return (
      <div className="puzzle-bg" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', padding: 24 }}>
        <div className="puzzle-fog" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
          <Text size="3rem" mb="md">🏚️</Text>
          <Text size="xl" fw={800} c="#d4a853" mb="xs">Ngôi Nhà Bí Ẩn</Text>
          <Text c="#8b8778" mb="xl">Bạn là Người chơi {role}</Text>

          {playerCount < 2 ? (
            <>
              <Loader color="#d4a853" type="dots" size="sm" />
              <Text c="#8b8778" mt="md" size="sm">Đang chờ người chơi thứ 2...</Text>
              <Text c="#555" size="xs" mt="xs">Mã phòng: <b style={{ color: '#d4a853', fontFamily: 'monospace' }}>{roomId}</b></Text>
            </>
          ) : (
            <Button
              variant="gradient"
              gradient={{ from: '#d4a853', to: '#b8860b' }}
              size="lg"
              onClick={() => startPuzzleGame(roomId)}
              mt="md"
              style={{ boxShadow: '0 4px 20px rgba(212,168,83,0.3)' }}
            >
              Bắt đầu khám phá
            </Button>
          )}
        </motion.div>
      </div>
    )
  }

  // ── Victory ──
  if (currentRoom === 5) {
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
            <Text size="4rem">🎉</Text>
          </motion.div>
          <Text size="xl" fw={800} c="#4ade80" mt="md">Thoát thành công!</Text>
          <Text c="#8b8778" mt="xs">Các bạn đã giải mã Ngôi Nhà Bí Ẩn</Text>
          <div style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 16, padding: '16px 32px', marginTop: 24 }}>
            <Text c="#4ade80" size="2rem" fw={800} style={{ fontFamily: 'monospace' }}>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </Text>
            <Text c="#8b8778" size="sm" mt={4}>Thời gian hoàn thành</Text>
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
    const puzzleState = (puzzles[activePanel] ?? {}) as Record<string, unknown>
    const onBack = () => setActivePanel(null)
    const onUpdate = (d: Record<string, unknown>) => handleUpdate(activePanel, d)

    switch (activePanel) {
      case 'r1_mirror':
        return <MirrorPanel role={role} params={params.room1.mirror} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r1_painting':
        return <PaintingPanel role={role} params={params.room1.painting} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r2_books':
        return <BooksPanel role={role} params={params.room2.books} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r2_globe':
        return <GlobePanel role={role} params={params.room2.globe} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r3_potion':
        return <PotionPanel role={role} params={params.room3.potion} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r3_wires':
        return <WiresPanel role={role} params={params.room3.wires} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r4_lock1':
        return <Lock1Panel role={role} params={params.room4.lock1} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r4_lock2':
        return <Lock2Panel role={role} params={params.room4.lock2} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      case 'r4_lock3':
        return <ClockPanel role={role} params={params.room4.lock3} state={puzzleState as never} onUpdate={onUpdate} onBack={onBack} />
      default: return null
    }
  }

  return (
    <div className="puzzle-bg" style={{ display: 'flex', flexDirection: 'column', height: '100dvh', position: 'relative' }}>
      <div className="puzzle-fog" />

      {/* Header */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(212,168,83,0.12)', flexShrink: 0, position: 'relative', zIndex: 10, backdropFilter: 'blur(20px)' }}>
        <Group justify="space-between">
          <Group gap={10}>
            <Text size="xl">{ROOM_ICONS[currentRoom]}</Text>
            <div>
              <Text fw={700} size="sm" c="#d4a853">Phòng {currentRoom}: {ROOM_NAMES[currentRoom]}</Text>
              <Group gap={4} mt={2}>
                {[1, 2, 3, 4].map(r => (
                  <div key={r} style={{
                    width: 8, height: 8, borderRadius: 4,
                    background: r < currentRoom ? '#4ade80' : r === currentRoom ? '#d4a853' : '#333',
                    transition: 'background 0.3s',
                  }} />
                ))}
                <Text size="xs" c="#555" ml={4}>{solvedCount}/{totalPuzzles}</Text>
              </Group>
            </div>
          </Group>
          <Group gap={8}>
            <Badge variant="light" color="yellow" size="sm" style={{ fontFamily: 'monospace' }}>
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
              <Text c="#4ade80" fw={700} size="lg" ta="center" mt="sm">Phòng đã giải!</Text>
              <Text c="#8b8778" size="sm" ta="center" mt={4}>Đang mở cửa tiếp theo...</Text>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content: Phaser canvas + panel overlay */}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column' }}>
        {/* Phaser room scene */}
        <div style={{ flex: activePanel ? '0 0 45%' : '1', transition: 'flex 0.3s', minHeight: 0 }}>
          <PhaserGame currentRoom={currentRoom} solvedPuzzles={solvedMap} onObjectClick={handleObjectClick} inputDisabled={!!activePanel} />
        </div>

        {/* Puzzle panel overlay */}
        <AnimatePresence mode="wait">
          {activePanel && (
            <motion.div
              key={activePanel}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ duration: 0.25 }}
              style={{ flex: 1, overflow: 'auto', minHeight: 0, touchAction: 'manipulation', position: 'relative', zIndex: 5 }}
            >
              {renderPanel()}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tap hint when no panel open */}
        {!activePanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
            style={{ position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}
          >
            <Text size="xs" c="#555">Chạm vào đồ vật để tương tác</Text>
          </motion.div>
        )}
      </div>

      {/* Bottom bar */}
      <div style={{ flexShrink: 0, borderTop: '1px solid rgba(212,168,83,0.12)', position: 'relative', zIndex: 10, backdropFilter: 'blur(20px)' }}>
        {/* Journal drawer */}
        <AnimatePresence>
          {showJournal && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{ overflow: 'hidden', borderTop: '1px solid rgba(212,168,83,0.12)' }}
            >
              <div style={{ maxHeight: 240, overflow: 'auto', padding: 16 }}>
                <Group gap={6} mb={8}>
                  <BookOpen size={14} color="#d4a853" />
                  <Text size="xs" fw={700} c="#d4a853">Nhật ký manh mối</Text>
                </Group>
                {journalEntries.length === 0 ? (
                  <Text size="xs" c="#555">Chưa có manh mối nào. Hãy giải các câu đố!</Text>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {journalEntries.map((e, i) => (
                      <div key={i} style={{
                        padding: '8px 12px', borderRadius: 10,
                        background: e.visibleTo !== 'all' ? 'rgba(212,168,83,0.08)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${e.visibleTo !== 'all' ? 'rgba(212,168,83,0.2)' : 'rgba(255,255,255,0.05)'}`,
                      }}>
                        <Group gap={6}>
                          <Text size="sm">{e.icon}</Text>
                          <Text size="xs" c={e.visibleTo !== 'all' ? '#d4a853' : '#8b8778'}>{e.text}</Text>
                        </Group>
                        {e.visibleTo !== 'all' && (
                          <Badge size="xs" color="yellow" variant="light" mt={4}>Chỉ bạn thấy</Badge>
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
              style={{ overflow: 'hidden', borderTop: '1px solid rgba(212,168,83,0.12)' }}
            >
              <div style={{ maxHeight: 200, overflow: 'auto', padding: '12px 16px' }}>
                {chatMessages.length === 0 ? (
                  <Text size="xs" c="#555" ta="center">Nhắn tin để trao đổi manh mối!</Text>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {chatMessages.map((m, i) => (
                      <div key={i} style={{ display: 'flex', gap: 6, justifyContent: m.player === playerName ? 'flex-end' : 'flex-start' }}>
                        <div style={{
                          padding: '6px 12px', borderRadius: 12, maxWidth: '80%',
                          background: m.player === playerName ? 'rgba(212,168,83,0.15)' : 'rgba(255,255,255,0.05)',
                          border: `1px solid ${m.player === playerName ? 'rgba(212,168,83,0.2)' : 'rgba(255,255,255,0.08)'}`,
                        }}>
                          <Text size="xs" c="#555" mb={2}>{m.player}</Text>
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
                  styles={{ input: { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(212,168,83,0.15)', color: '#e2e0d8' } }}
                  autoFocus
                />
                <ActionIcon type="submit" variant="gradient" gradient={{ from: '#d4a853', to: '#b8860b' }} size={36} radius="xl" disabled={!chatInput.trim()}>
                  <Send size={16} />
                </ActionIcon>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bar buttons */}
        <div style={{ display: 'flex', gap: 8, padding: '8px 16px', alignItems: 'center' }} className="safe-bottom">
          <Tooltip label="Nhật ký manh mối">
            <ActionIcon
              variant={showJournal ? 'filled' : 'subtle'}
              color={showJournal ? 'yellow' : 'gray'}
              size={40}
              radius="xl"
              onClick={() => { setShowJournal(v => !v); setShowChat(false); setActivePanel(null) }}
            >
              <BookOpen size={18} />
            </ActionIcon>
          </Tooltip>
          <Text size="xs" c="#555" style={{ flex: 1, textAlign: 'center' }}>
            {journalEntries.filter(e => e.visibleTo !== 'all').length > 0 && '🔑 Có manh mối riêng!'}
          </Text>
          <Tooltip label="Chat">
            <div style={{ position: 'relative' }}>
              <ActionIcon
                variant={showChat ? 'filled' : 'subtle'}
                color={showChat ? 'yellow' : 'gray'}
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
