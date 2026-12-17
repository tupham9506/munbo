import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { addWord, addWords, onRoomWords, sendReaction, onReaction, type WordEntry } from '../services/firebase'
import { ActionIcon, Badge, Button, Group, Loader, Text, Textarea, Tooltip } from '@mantine/core'
import { Bell, BellOff, Copy, Check, Users, SendHorizontal, Type, Bookmark, ChevronUp, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

let swRegistration: ServiceWorkerRegistration | null = null

async function registerSW() {
  if ('serviceWorker' in navigator) {
    try {
      swRegistration = await navigator.serviceWorker.register('/munbo/sw.js')
    } catch { /* ignore */ }
  }
}

async function requestNotifPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'default') {
    const result = await Notification.requestPermission()
    return result === 'granted'
  }
  return false
}

function showNotif(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  if (swRegistration) {
    swRegistration.showNotification(title, {
      body,
      icon: '/munbo/favicon.svg',
      badge: '/munbo/favicon.svg',
      tag: 'munbo-word',
      ...({ renotify: true, vibrate: [200, 100, 200] } as NotificationOptions),
    })
  } else {
    new Notification(title, { body, icon: '/munbo/favicon.svg' })
  }
}

function loadDrafts(roomId: string): string[] {
  try {
    const saved = localStorage.getItem(`munbo_drafts_${roomId}`)
    return saved ? JSON.parse(saved) : []
  } catch { return [] }
}

function saveDrafts(roomId: string, drafts: string[]) {
  localStorage.setItem(`munbo_drafts_${roomId}`, JSON.stringify(drafts))
}

export default function TuLayGame({ roomId, playerName }: { roomId: string; playerName: string }) {
  const [words, setWords] = useState<WordEntry[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(false)
  const [copied, setCopied] = useState(false)
  const [notifOn, setNotifOn] = useState(true)
  const [notifPerm, setNotifPerm] = useState<NotificationPermission>(
    'Notification' in window ? Notification.permission : 'denied'
  )
  const [drafts, setDrafts] = useState<string[]>(() => loadDrafts(roomId))
  const [showDrafts, setShowDrafts] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const prevCountRef = useRef(0)

  const [particles, setParticles] = useState<{ id: number; x: number; y: number; emoji: string }[]>([])
  const [bombPhase, setBombPhase] = useState<'idle' | 'flying' | 'exploding'>('idle')
  const [flyingEmoji, setFlyingEmoji] = useState<string | null>(null)
  const particleIdRef = useRef(0)

  function burstParticles(cx: number, cy: number, emoji: string, count: number) {
    const batch = Array.from({ length: count }, () => ({
      id: particleIdRef.current++,
      x: cx + (Math.random() - 0.5) * 30,
      y: cy + (Math.random() - 0.5) * 30,
      emoji,
    }))
    setParticles(prev => [...prev, ...batch])
    setTimeout(() => {
      setParticles(prev => prev.filter(p => !batch.some(b => b.id === p.id)))
    }, 1800)
  }

  function triggerBomb() {
    if (bombPhase !== 'idle') return
    setBombPhase('flying')
    setTimeout(() => {
      setBombPhase('exploding')
      setTimeout(() => setBombPhase('idle'), 1000)
    }, 1000)
  }

  function triggerFlyingSpin(emoji: string) {
    if (flyingEmoji) return
    setFlyingEmoji(emoji)
    setTimeout(() => setFlyingEmoji(null), 2500)
  }

  function handleReaction(e: React.MouseEvent, emoji: string) {
    if (emoji === '💣') {
      triggerBomb()
    } else if (emoji === '❤️') {
      const vw = window.innerWidth
      const vh = window.innerHeight
      for (let i = 0; i < 15; i++) {
        setTimeout(() => {
          const cx = vw * 0.1 + Math.random() * vw * 0.8
          burstParticles(cx, vh + 20, emoji, 1)
        }, i * 80)
      }
    } else if (emoji === '🐄' || emoji === '🍉') {
      triggerFlyingSpin(emoji)
    } else {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      burstParticles(cx, cy, emoji, 10)
    }
    sendReaction(roomId, emoji, playerName)
  }

  useEffect(() => {
    const unsub = onReaction(roomId, (r) => {
      if (r.player === playerName) return
      if (r.emoji === '💣') {
        triggerBomb()
        return
      }
      if (r.emoji === '🐄' || r.emoji === '🍉') {
        triggerFlyingSpin(r.emoji)
        return
      }
      const vw = window.innerWidth
      const vh = window.innerHeight
      if (r.emoji === '❤️') {
        for (let i = 0; i < 15; i++) {
          setTimeout(() => {
            const cx = vw * 0.1 + Math.random() * vw * 0.8
            burstParticles(cx, vh + 20, r.emoji, 1)
          }, i * 80)
        }
        return
      }
      const cx = vw * 0.3 + Math.random() * vw * 0.4
      const cy = vh * 0.3 + Math.random() * vh * 0.3
      burstParticles(cx, cy, r.emoji, 15)
    })
    return unsub
  }, [roomId, playerName])

  useEffect(() => {
    registerSW()
  }, [])

  const toggleNotif = useCallback(async () => {
    if (!notifOn) {
      const granted = await requestNotifPermission()
      if (!granted) return
    }
    setNotifOn(v => !v)
  }, [notifOn])

  useEffect(() => {
    const unsubscribe = onRoomWords(roomId, (data) => {
      if (notifOn && prevCountRef.current > 0 && data.length > prevCountRef.current) {
        const newWords = data.slice(prevCountRef.current)
        const others = newWords.filter(w => w.player !== playerName)
        if (others.length > 0) {
          const last = others[others.length - 1]
          showNotif(
            `${last.player} đã thêm từ`,
            others.length === 1 ? last.word : `${others.map(w => w.word).join(', ')}`
          )
        }
      }
      prevCountRef.current = data.length
      setWords(data)
      setConnected(true)
    })
    return unsubscribe
  }, [roomId, playerName, notifOn])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [words])

  function parseWords(text: string): string[] {
    return text.split(/[,\n]+/).map(w => w.trim()).filter(Boolean)
  }

  const parsed = parseWords(input)
  const isMulti = parsed.length > 1
  const isDuplicateRaw = !isMulti && parsed.length === 1 && words.some(w => w.word.toLowerCase() === parsed[0].toLowerCase())

  const [isDuplicate, setIsDuplicate] = useState(false)
  useEffect(() => {
    if (!isDuplicateRaw) {
      setIsDuplicate(false)
      return
    }
    const timer = setTimeout(() => setIsDuplicate(true), 600)
    return () => clearTimeout(timer)
  }, [isDuplicateRaw, input])

  const currentQuery = input.split(/[,\n]/).pop()?.trimStart().toLowerCase() || ''
  const suggestions = useMemo(() => {
    if (!currentQuery || currentQuery.length < 1) return []
    return words
      .filter(w => w.word.toLowerCase().includes(currentQuery))
      .map(w => w.word)
      .filter((v, i, a) => a.indexOf(v) === i)
      .slice(0, 6)
  }, [currentQuery, words])

  function handleSaveDraft() {
    const text = input.trim()
    if (!text || drafts.includes(text)) return
    const next = [text, ...drafts]
    setDrafts(next)
    saveDrafts(roomId, next)
    setInput('')
  }

  function handleLoadDraft(draft: string) {
    setInput(draft)
    setShowDrafts(false)
  }

  function handleRemoveDraft(draft: string) {
    const next = drafts.filter(d => d !== draft)
    setDrafts(next)
    saveDrafts(roomId, next)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!parsed.length) return

    const submittedText = input.trim()
    setLoading(true)
    setError('')
    try {
      if (isMulti) {
        const { skipped } = await addWords(roomId, parsed, playerName)
        if (skipped.length > 0) {
          setError(`Đã bỏ qua ${skipped.length} từ trùng: ${skipped.join(', ')}`)
        }
      } else {
        if (isDuplicateRaw) return
        await addWord(roomId, parsed[0], playerName)
      }
      setInput('')
      if (drafts.includes(submittedText)) {
        const next = drafts.filter(d => d !== submittedText)
        setDrafts(next)
        saveDrafts(roomId, next)
      }
    } catch {
      setError('Lỗi gửi dữ liệu. Thử lại!')
    } finally {
      setLoading(false)
    }
  }

  function copyRoomId() {
    navigator.clipboard.writeText(roomId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const isMine = (w: WordEntry) => w.player === playerName
  const players = [...new Set(words.map(w => w.player))]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', maxWidth: 672, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--mantine-color-dark-6)', backdropFilter: 'blur(20px)', flexShrink: 0, position: 'relative', zIndex: 10 }}>
        <Group justify="space-between">
          <Group gap={14}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg, #3b82f6, #2563eb, #4f46e5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(59,130,246,0.2)',
            }}>
              <Type size={22} color="white" />
            </div>
            <div>
              <Text fw={700}>Từ Láy</Text>
              <Tooltip label={copied ? 'Đã copy!' : 'Copy mã phòng'}>
                <button onClick={copyRoomId} style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--mantine-color-dark-2)', fontSize: 12 }}>
                  <span style={{ fontFamily: 'monospace', letterSpacing: 1 }}>{roomId}</span>
                  {copied ? <Check size={12} color="var(--mantine-color-green-5)" /> : <Copy size={12} />}
                </button>
              </Tooltip>
            </div>
          </Group>

          <Group gap={12}>
            {players.length > 0 && (
              <Badge variant="light" leftSection={<Users size={12} />}>{players.length}</Badge>
            )}
            <Badge variant="gradient" gradient={{ from: 'blue', to: 'cyan' }} style={{ fontFamily: 'monospace', fontWeight: 700 }}>
              {words.length}
            </Badge>
            <Tooltip label={notifOn ? 'Tắt thông báo' : 'Bật thông báo'}>
              <ActionIcon variant="subtle" size="sm" onClick={toggleNotif} color={notifOn ? 'blue' : 'gray'}>
                {notifOn ? <Bell size={16} /> : <BellOff size={16} />}
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </div>

      {/* Notification permission banner */}
      {notifPerm === 'default' && (
        <div style={{ padding: '12px 24px', background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(14,165,233,0.15))', borderBottom: '1px solid var(--mantine-color-dark-6)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Group gap={8}>
            <Bell size={16} color="var(--mantine-color-blue-4)" />
            <Text size="sm">Bật thông báo để biết khi có người gõ từ mới</Text>
          </Group>
          <Button
            size="xs"
            variant="gradient"
            gradient={{ from: 'blue', to: 'cyan' }}
            onClick={async () => {
              const result = await Notification.requestPermission()
              setNotifPerm(result)
            }}
          >
            Cho phép
          </Button>
        </div>
      )}

      {/* Word list */}
      <div ref={listRef} style={{ flex: 1, overflowY: 'auto', padding: '28px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {words.length === 0 && connected && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 80, opacity: 0.5 }}>
            <div style={{ width: 80, height: 80, borderRadius: 20, background: 'var(--mantine-color-dark-6)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <Type size={36} color="var(--mantine-color-dark-3)" />
            </div>
            <Text size="md" fw={500}>Chưa có từ nào</Text>
            <Text size="sm" c="dimmed" mt={8}>Hãy bắt đầu nhập từ láy đầu tiên!</Text>
          </div>
        )}

        {!connected && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 80 }}>
            <Loader size="lg" color="blue" type="dots" />
            <Text size="md" fw={500} c="dimmed" mt={20}>Đang kết nối...</Text>
          </div>
        )}

        <AnimatePresence>
          {words.map((w, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flexDirection: isMine(w) ? 'row-reverse' : 'row' }}
            >
              <div style={{
                maxWidth: '70%', padding: '10px 18px', borderRadius: 18,
                ...(isMine(w) ? {
                  background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                  color: 'white',
                  borderBottomRightRadius: 6,
                  boxShadow: '0 4px 16px rgba(59,130,246,0.2)',
                } : {
                  background: 'var(--mantine-color-dark-6)',
                  borderBottomLeftRadius: 6,
                }),
              }}>
                <Text fw={600} size="md">{w.word}</Text>
              </div>
              <Text size="xs" c="dimmed" mb={4} style={{ flexShrink: 0 }}>{w.player}</Text>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Bomb animation */}
      {bombPhase !== 'idle' && (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {bombPhase === 'flying' && (
            <span className="bomb-fly" style={{ fontSize: 64 }}>💣</span>
          )}
          {bombPhase === 'exploding' && (
            <span className="bomb-flash" style={{ fontSize: 120 }}>💥</span>
          )}
        </div>
      )}

      {/* Flying spin emoji (cow/watermelon) */}
      {flyingEmoji && (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span className="emoji-fly-spin" style={{ fontSize: 80 }}>{flyingEmoji}</span>
        </div>
      )}

      {/* Reaction particles */}
      {particles.length > 0 && (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999 }}>
          {particles.map(p => {
            const isBomb = p.emoji === '💣'
            return (
              <span
                key={p.id}
                className={isBomb ? 'reaction-particle-bomb' : 'reaction-particle'}
                style={{
                  position: 'absolute',
                  left: p.x,
                  top: p.y,
                  fontSize: isBomb ? 36 : 22,
                  '--dx': `${(Math.random() - 0.5) * (isBomb ? 300 : 80)}px`,
                  '--dy': `${(Math.random() - 0.5) * 300}px`,
                  '--extra-y': `${Math.random() * 150}px`,
                } as React.CSSProperties}
              >
                {isBomb ? '💥' : p.emoji}
              </span>
            )
          })}
        </div>
      )}

      {/* Error / Duplicate */}
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} style={{ margin: '0 24px 8px' }}>
            <Badge color="red" variant="light" size="lg" fullWidth>{error}</Badge>
          </motion.div>
        )}
        {input.trim() && isDuplicate && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} style={{ margin: '0 24px 8px' }}>
            <Badge color="yellow" variant="light" size="lg" fullWidth>Từ này đã được nhập rồi!</Badge>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Suggestions */}
      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            style={{ padding: '8px 24px', display: 'flex', gap: 8, flexWrap: 'wrap' }}
          >
            <Text size="xs" c="dimmed" style={{ alignSelf: 'center' }}>Đã có:</Text>
            {suggestions.map(s => (
              <Badge
                key={s}
                color="yellow"
                variant="light"
                size="lg"
                style={{ cursor: 'default', fontWeight: 500 }}
              >
                {s}
              </Badge>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Drafts dropdown */}
      <AnimatePresence>
        {showDrafts && drafts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            style={{ padding: '8px 24px', borderTop: '1px solid var(--mantine-color-dark-6)', maxHeight: 160, overflowY: 'auto' }}
          >
            <Group gap={4} mb={6}>
              <Bookmark size={12} color="var(--mantine-color-yellow-5)" />
              <Text size="xs" c="dimmed">Bản nháp ({drafts.length})</Text>
            </Group>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {drafts.map((d, i) => (
                <Group key={i} gap={6} style={{ background: 'var(--mantine-color-dark-6)', borderRadius: 10, padding: '6px 12px', cursor: 'pointer' }}>
                  <Text size="sm" style={{ flex: 1 }} onClick={() => handleLoadDraft(d)} lineClamp={1}>{d}</Text>
                  <ActionIcon variant="subtle" size="xs" color="red" onClick={() => handleRemoveDraft(d)}>
                    <X size={12} />
                  </ActionIcon>
                </Group>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reactions bar */}
      <div style={{ display: 'flex', gap: 8, padding: '8px 20px 0', borderTop: '1px solid var(--mantine-color-dark-6)', alignItems: 'center' }}>
        <Tooltip label="Thả tim">
          <ActionIcon
            variant="subtle"
            size={36}
            radius="xl"
            color="red"
            onClick={(e) => handleReaction(e as unknown as React.MouseEvent, '❤️')}
            style={{ fontSize: 18 }}
          >
            ❤️
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Thả bom">
          <ActionIcon
            variant="subtle"
            size={36}
            radius="xl"
            color="orange"
            onClick={(e) => handleReaction(e as unknown as React.MouseEvent, '💣')}
            style={{ fontSize: 18 }}
          >
            💣
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Thả dưa">
          <ActionIcon
            variant="subtle"
            size={36}
            radius="xl"
            onClick={(e) => handleReaction(e as unknown as React.MouseEvent, '🍉')}
            style={{ fontSize: 18 }}
          >
            🍉
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Thả bò">
          <ActionIcon
            variant="subtle"
            size={36}
            radius="xl"
            onClick={(e) => handleReaction(e as unknown as React.MouseEvent, '🐄')}
            style={{ fontSize: 18 }}
          >
            🐄
          </ActionIcon>
        </Tooltip>
        <div style={{ flex: 1 }} />
        <Tooltip label={drafts.length > 0 ? `Nháp (${drafts.length})` : 'Chưa có nháp'}>
          <ActionIcon
            variant="subtle"
            size={36}
            radius="xl"
            color={drafts.length > 0 ? 'yellow' : 'gray'}
            onClick={() => drafts.length > 0 ? setShowDrafts(v => !v) : handleSaveDraft()}
            disabled={drafts.length === 0 && !input.trim()}
          >
            {drafts.length > 0
              ? <ChevronUp size={18} style={{ transform: showDrafts ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              : <Bookmark size={18} />
            }
          </ActionIcon>
        </Tooltip>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, padding: '8px 20px 20px', backdropFilter: 'blur(20px)', alignItems: 'flex-end' }} className="safe-bottom">
        <Textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Nhập từ láy... (mỗi dòng hoặc phẩy = 1 từ)"
          size="md"
          disabled={loading}
          error={isDuplicate ? true : false}
          description={isMulti ? `${parsed.length} từ` : undefined}
          autoFocus
          autosize
          minRows={1}
          maxRows={5}
          style={{ flex: 1 }}
          styles={{ input: { borderRadius: 16 } }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSubmit(e)
            }
          }}
        />
        {input.trim() && (
          <Tooltip label="Lưu nháp">
            <ActionIcon
              variant="subtle"
              size={36}
              radius="xl"
              color="yellow"
              onClick={handleSaveDraft}
              disabled={!input.trim() || drafts.includes(input.trim())}
              style={{ marginBottom: isMulti ? 22 : 0 }}
            >
              <Bookmark size={18} />
            </ActionIcon>
          </Tooltip>
        )}
        <ActionIcon
          type="submit"
          variant="gradient"
          gradient={{ from: 'blue', to: 'cyan', deg: 135 }}
          size={52}
          radius="xl"
          disabled={loading || !parsed.length || (!isMulti && isDuplicate)}
          loading={loading}
          style={{ boxShadow: '0 4px 16px rgba(59,130,246,0.2)', marginBottom: isMulti ? 22 : 0 }}
        >
          <SendHorizontal size={22} />
        </ActionIcon>
      </form>
    </div>
  )
}
