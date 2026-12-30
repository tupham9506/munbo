import { useState } from 'react'
import { ActionIcon, Button, Card, Group, Stack, Text, TextInput } from '@mantine/core'
import { ChevronLeft, Plus, LogIn, Type } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface JoinRoomProps {
  onJoin: (roomId: string, playerName: string) => void
  onBack: () => void
}

export default function JoinRoom({ onJoin, onBack }: JoinRoomProps) {
  const [roomId, setRoomId] = useState('')
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('player_name') || '')
  const hasName = !!playerName.trim()
  const [mode, setMode] = useState<'create' | 'join' | null>(null)

  function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    if (!roomId.trim() || !playerName.trim()) return
    localStorage.setItem('player_name', playerName.trim())
    onJoin(roomId.trim().toLowerCase(), playerName.trim())
  }

  function handleCreate() {
    setMode('create')
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--mantine-color-dark-9)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <div className="animate-float" style={{ position: 'absolute', top: '25%', left: -40, width: 320, height: 320, background: 'rgba(59,130,246,0.15)', borderRadius: '50%', filter: 'blur(120px)' }} />
        <div className="animate-float-reverse" style={{ position: 'absolute', bottom: '25%', right: -40, width: 288, height: 288, background: 'rgba(14,165,233,0.12)', borderRadius: '50%', filter: 'blur(100px)' }} />
      </div>

      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--mantine-color-dark-6)', backdropFilter: 'blur(20px)', position: 'relative', zIndex: 10 }}>
        <Group gap={12}>
          <ActionIcon variant="subtle" size="lg" onClick={onBack}>
            <ChevronLeft size={20} />
          </ActionIcon>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'linear-gradient(135deg, #3b82f6, #2563eb, #4f46e5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(59,130,246,0.25)',
          }}>
            <Type size={20} color="white" />
          </div>
          <div>
            <Text fw={700} size="lg">Từ Láy</Text>
            <Text size="xs" c="dimmed">Thi nhau gõ từ láy!</Text>
          </div>
        </Group>
      </div>

      {/* Content */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100dvh - 73px)', padding: '32px 24px', position: 'relative', zIndex: 10 }}>
        <div style={{ width: '100%', maxWidth: 420 }}>
          <AnimatePresence mode="wait">
            {!mode && (
              <motion.div
                key="mode"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              >
                <Stack gap="md">
                  <motion.div whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}>
                    <Card shadow="lg" padding="xl" withBorder onClick={handleCreate} style={{ cursor: 'pointer' }}>
                      <Group gap={20}>
                        <div style={{
                          width: 56, height: 56, borderRadius: 16,
                          background: 'linear-gradient(135deg, #3b82f6, #0ea5e9)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          boxShadow: '0 4px 20px rgba(59,130,246,0.25)',
                        }}>
                          <Plus size={28} color="white" />
                        </div>
                        <div>
                          <Text fw={700} size="lg">Tạo phòng mới</Text>
                          <Text size="sm" c="dimmed" mt={4}>Tạo phòng và mời bạn bè vào chơi</Text>
                        </div>
                      </Group>
                    </Card>
                  </motion.div>

                  <motion.div whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}>
                    <Card shadow="lg" padding="xl" withBorder onClick={() => setMode('join')} style={{ cursor: 'pointer' }}>
                      <Group gap={20}>
                        <div style={{
                          width: 56, height: 56, borderRadius: 16,
                          background: 'linear-gradient(135deg, #22d3ee, #3b82f6)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          boxShadow: '0 4px 20px rgba(6,182,212,0.25)',
                        }}>
                          <LogIn size={28} color="white" />
                        </div>
                        <div>
                          <Text fw={700} size="lg">Vào phòng có sẵn</Text>
                          <Text size="sm" c="dimmed" mt={4}>Nhập mã phòng bạn bè đã chia sẻ</Text>
                        </div>
                      </Group>
                    </Card>
                  </motion.div>
                </Stack>
              </motion.div>
            )}

            {mode && (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              >
                <Card shadow="lg" padding="xl" withBorder>
                  <Group gap={12} mb="xl">
                    <ActionIcon variant="subtle" size="sm" onClick={() => { setMode(null); setRoomId('') }}>
                      <ChevronLeft size={18} />
                    </ActionIcon>
                    <Text fw={700} size="lg">
                      {mode === 'create' ? 'Tạo phòng mới' : 'Vào phòng'}
                    </Text>
                  </Group>

                  <form onSubmit={handleJoin}>
                    <Stack gap="lg">
                      {hasName ? (
                        <Text size="sm" c="dimmed">Xin chào, <b style={{ color: 'var(--mantine-color-blue-5)' }}>{playerName}</b></Text>
                      ) : (
                        <TextInput
                          label="Tên của bạn"
                          placeholder="Nhập tên..."
                          value={playerName}
                          onChange={e => setPlayerName(e.target.value)}
                          size="md"
                          autoFocus
                        />
                      )}

                      <TextInput
                        label="Mã phòng"
                        placeholder={mode === 'create' ? 'Tự đặt mã phòng...' : 'Nhập mã phòng...'}
                        value={roomId}
                        onChange={e => setRoomId(e.target.value)}
                        size="md"
                        autoFocus={hasName}
                        styles={{ input: { fontFamily: 'monospace', fontWeight: 600, letterSpacing: 1 } }}
                      />

                      <Button
                        type="submit"
                        size="lg"
                        fullWidth
                        disabled={!roomId.trim() || !playerName.trim()}
                        variant="gradient"
                        gradient={{ from: 'blue', to: 'cyan', deg: 135 }}
                        mt="sm"
                        style={{ boxShadow: '0 4px 20px rgba(59,130,246,0.25)' }}
                      >
                        {mode === 'create' ? 'Tạo phòng & Vào chơi' : 'Vào phòng'}
                      </Button>
                    </Stack>
                  </form>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          <Text ta="center" size="sm" c="dimmed" mt="xl">
            Chia sẻ mã phòng cho bạn bè để chơi cùng!
          </Text>
        </div>
      </div>
    </div>
  )
}
