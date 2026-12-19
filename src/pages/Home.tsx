import { Card, Group, Text } from '@mantine/core'
import { Gamepad2, Type, Zap, KeyRound } from 'lucide-react'
import { motion } from 'framer-motion'

interface HomeProps {
  onSelectGame: (game: string) => void
}

const games = [
  { id: 'tulay', name: 'Từ Láy', icon: Type },
  { id: 'puzzle', name: 'Bí Ẩn', icon: KeyRound },
]

export default function Home({ onSelectGame }: HomeProps) {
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
        <Group gap={12}>
          <div style={{
            width: 36, height: 36, borderRadius: 12,
            background: 'linear-gradient(135deg, #3b82f6, #0ea5e9, #1d4ed8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(59,130,246,0.3)',
          }}>
            <Zap size={18} color="white" fill="white" />
          </div>
          <Text fw={700} size="xl" className="shimmer-text">munbo</Text>
        </Group>
      </div>

      {/* Content */}
      <div style={{ padding: '28px 24px', position: 'relative', zIndex: 10 }}>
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
                  onClick={() => onSelectGame(game.id)}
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
      </div>
    </div>
  )
}
