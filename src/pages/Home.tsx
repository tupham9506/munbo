import { useState, useEffect } from 'react'
import { Button, Card, Group, Text, TextInput, ActionIcon, Stack } from '@mantine/core'
import { Gamepad2, Type, Zap, KeyRound, Search, Plus, Lock, User, ChevronLeft } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { createLobbyRoom, onLobbyRooms, type LobbyRoom } from '../services/puzzleFirebase'

interface HomeProps {
  onPlay: (game: string, roomId: string, playerName: string) => void
}

function loadName(): string {
  return localStorage.getItem('player_name') || ''
}

const games = [
  { id: 'tulay', name: 'Từ Láy', icon: Type },
  { id: 'puzzle', name: 'Bí Ẩn', icon: KeyRound },
  { id: 'detective', name: 'Trọng Án', icon: Search },
]

export default function Home({ onPlay }: HomeProps) {
  const [name, setName] = useState(loadName)
  const [lobbyRooms, setLobbyRooms] = useState<LobbyRoom[]>([])
  const [selectedGame, setSelectedGame] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [newRoomId, setNewRoomId] = useState('')
  const [newRoomPw, setNewRoomPw] = useState('')
  const [joining, setJoining] = useState<LobbyRoom | null>(null)
  const [joinPw, setJoinPw] = useState('')
  const [pwError, setPwError] = useState(false)

  const hasName = !!name.trim()

  useEffect(() => {
    if (name.trim()) localStorage.setItem('player_name', name.trim())
  }, [name])

  useEffect(() => {
    if (!selectedGame) return
    return onLobbyRooms(selectedGame, setLobbyRooms)
  }, [selectedGame])

  function addRoom() {
    if (!newRoomId.trim() || !selectedGame || !hasName) return
    const id = newRoomId.trim().toLowerCase()
    const pw = newRoomPw.trim()
    createLobbyRoom(selectedGame, id, name.trim(), pw)
    setAdding(false)
    setNewRoomId('')
    setNewRoomPw('')
    onPlay(selectedGame, id, name.trim())
  }

  function enterRoom(room: LobbyRoom) {
    if (!hasName) return
    if (room.hasPassword) {
      setJoining(room)
      setJoinPw('')
      setPwError(false)
      return
    }
    onPlay(room.game, room.id, name.trim())
  }

  function confirmPassword() {
    if (!joining) return
    if (joinPw.trim() === joining.password) {
      onPlay(joining.game, joining.id, name.trim())
      setJoining(null)
    } else {
      setPwError(true)
    }
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--mantine-color-dark-9)', position: 'relative', overflow: 'hidden' }}>
      {/* Background orbs */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <div className="animate-float" style={{ position: 'absolute', top: -80, left: -80, width: 384, height: 384, background: 'rgba(59,130,246,0.15)', borderRadius: '50%', filter: 'blur(140px)' }} />
        <div className="animate-float-reverse" style={{ position: 'absolute', top: '33%', right: -80, width: 320, height: 320, background: 'rgba(14,165,233,0.12)', borderRadius: '50%', filter: 'blur(120px)' }} />
        <div className="animate-pulse-glow" style={{ position: 'absolute', bottom: '25%', left: '33%', width: 384, height: 384, background: 'rgba(99,102,241,0.08)', borderRadius: '50%', filter: 'blur(160px)' }} />
      </div>

      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--mantine-color-dark-6)', backdropFilter: 'blur(20px)', position: 'relative', zIndex: 10 }}>
        <Group justify="space-between">
          <Group gap={12}>
            {selectedGame ? (
              <ActionIcon variant="subtle" color="gray" size={36} radius="xl" onClick={() => { setSelectedGame(null); setAdding(false) }}>
                <ChevronLeft size={20} />
              </ActionIcon>
            ) : (
              <div style={{
                width: 36, height: 36, borderRadius: 12,
                background: 'linear-gradient(135deg, #3b82f6, #0ea5e9, #1d4ed8)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 20px rgba(59,130,246,0.3)',
              }}>
                <Zap size={18} color="white" fill="white" />
              </div>
            )}
            <Text fw={700} size="xl" className="shimmer-text">
              {selectedGame ? games.find(g => g.id === selectedGame)?.name : 'munbo'}
            </Text>
          </Group>
          {hasName && (
            <Group gap={6}>
              <User size={14} color="var(--mantine-color-dimmed)" />
              <Text size="sm" c="dimmed" fw={500}>{name}</Text>
            </Group>
          )}
        </Group>
      </div>

      {/* Content */}
      <div style={{ padding: '28px 24px', position: 'relative', zIndex: 10 }}>

        {/* Name input (one-time) */}
        {!hasName && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 24 }}>
            <Card shadow="md" padding="lg" withBorder>
              <Text fw={600} size="sm" mb="sm">Tên của bạn</Text>
              <TextInput
                placeholder="Nhập tên..."
                value={name}
                onChange={e => setName(e.target.value)}
                size="md"
                autoFocus
                leftSection={<User size={16} />}
              />
            </Card>
          </motion.div>
        )}

        {/* Game grid (original square cards) */}
        {hasName && !selectedGame && (
          <Group gap={16}>
            {games.map((game, i) => {
              const Icon = game.icon
              return (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, scale: 0.85, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ delay: i * 0.1, type: 'spring', stiffness: 200, damping: 20 }}
                  whileHover={{ scale: 1.05, y: -4 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Card
                    shadow="lg"
                    padding="lg"
                    withBorder
                    onClick={() => setSelectedGame(game.id)}
                    style={{ width: 120, height: 120, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: 14,
                        background: 'linear-gradient(135deg, #3b82f6, #2563eb, #4f46e5)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 4px 16px rgba(59,130,246,0.3)',
                      }}>
                        <Icon size={24} color="white" />
                      </div>
                      <Text fw={700} size="sm">{game.name}</Text>
                    </div>
                  </Card>
                </motion.div>
              )
            })}

            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 16 }}
              animate={{ opacity: 0.4, scale: 1, y: 0 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 20 }}
            >
              <Card
                shadow="sm"
                padding="lg"
                style={{ width: 120, height: 120, border: '1px dashed var(--mantine-color-dark-4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--mantine-color-dark-6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Gamepad2 size={22} color="var(--mantine-color-dark-3)" />
                  </div>
                  <Text fw={700} size="xs" c="dimmed">Sắp có</Text>
                </div>
              </Card>
            </motion.div>
          </Group>
        )}

        {/* Room list (inside a game) */}
        {hasName && selectedGame && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <Group justify="space-between" mb={16}>
              <Text size="sm" c="dimmed">{lobbyRooms.length} phòng</Text>
              <ActionIcon
                variant="light" color="blue" size="sm" radius="xl"
                onClick={() => { setAdding(!adding); setNewRoomId(''); setNewRoomPw('') }}
              >
                <Plus size={14} />
              </ActionIcon>
            </Group>

            <AnimatePresence>
              {adding && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  style={{ overflow: 'hidden', marginBottom: 16 }}
                >
                  <Card shadow="sm" padding="md" withBorder>
                    <Stack gap="sm">
                      <TextInput
                        placeholder="Mã phòng..."
                        value={newRoomId}
                        onChange={e => setNewRoomId(e.target.value)}
                        size="sm"
                        autoFocus
                        styles={{ input: { fontFamily: 'monospace', fontWeight: 600 } }}
                      />
                      <TextInput
                        placeholder="Mật khẩu (không bắt buộc)"
                        value={newRoomPw}
                        onChange={e => setNewRoomPw(e.target.value)}
                        size="sm"
                        leftSection={<Lock size={14} />}
                      />
                      <Group gap="sm">
                        <Button size="xs" variant="light" onClick={() => setAdding(false)}>Huỷ</Button>
                        <Button size="xs" disabled={!newRoomId.trim()} onClick={addRoom}>Tạo & Vào</Button>
                      </Group>
                    </Stack>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {lobbyRooms.length === 0 && !adding && (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <Text size="2rem" mb="sm">📂</Text>
                <Text size="sm" c="dimmed">Chưa có phòng nào</Text>
                <Text size="xs" c="dimmed" mt={4}>Ấn + để tạo phòng mới</Text>
              </div>
            )}

            <Stack gap={8}>
              {lobbyRooms.map(room => (
                <motion.div key={room.id} whileTap={{ scale: 0.98 }}>
                  <Card
                    shadow="sm" padding="sm" withBorder
                    onClick={() => enterRoom(room)}
                    style={{ cursor: 'pointer' }}
                  >
                    <Group justify="space-between">
                      <Group gap={10}>
                        <Text size="sm" fw={600} ff="monospace" c="blue">{room.id}</Text>
                        {room.hasPassword && <Lock size={12} color="var(--mantine-color-dimmed)" />}
                      </Group>
                      <Text size="xs" c="dimmed">{room.createdBy}</Text>
                    </Group>
                  </Card>
                </motion.div>
              ))}
            </Stack>
          </motion.div>
        )}
      </div>

      {/* Password modal */}
      <AnimatePresence>
        {joining && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 100,
              background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
            }}
            onClick={() => setJoining(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()}
              style={{ width: '100%', maxWidth: 360 }}
            >
              <Card shadow="xl" padding="xl" withBorder>
                <Text fw={700} size="md" mb="md">
                  <Lock size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: -2 }} />
                  Phòng: {joining.id}
                </Text>
                <form onSubmit={e => { e.preventDefault(); confirmPassword() }}>
                  <TextInput
                    placeholder="Nhập mật khẩu..."
                    value={joinPw}
                    onChange={e => { setJoinPw(e.target.value); setPwError(false) }}
                    size="md"
                    autoFocus
                    error={pwError ? 'Sai mật khẩu' : undefined}
                    type="password"
                  />
                  <Group mt="md" gap="sm">
                    <Button variant="light" onClick={() => setJoining(null)}>Huỷ</Button>
                    <Button type="submit" disabled={!joinPw.trim()}>Vào phòng</Button>
                  </Group>
                </form>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
