import { useState, useEffect, useRef } from 'react'
import { ActionIcon, Badge, Group, Slider, Text } from '@mantine/core'
import { ArrowDown, ArrowUp, ChevronLeft, RotateCcw } from 'lucide-react'
import type { AllPuzzleParams, Role } from './types'

// ── Local state hook to avoid Firebase re-render breaking iOS touch ──

function useLocalState<T extends Record<string, unknown>>(
  serverState: T,
  onUpdate: (d: Record<string, unknown>) => void,
) {
  const [local, setLocal] = useState<T>(serverState)
  const pendingRef = useRef(false)

  // Sync from server only when we don't have a pending local update
  useEffect(() => {
    if (!pendingRef.current) setLocal(serverState)
    pendingRef.current = false
  }, [serverState])

  const update = (patch: Record<string, unknown>) => {
    setLocal(prev => ({ ...prev, ...patch } as T))
    pendingRef.current = true
    onUpdate(patch)
  }

  return [local, update] as const
}

function padArray<T>(arr: T[] | undefined, len: number, fill: T): T[] {
  if (!arr || !Array.isArray(arr)) return new Array(len).fill(fill)
  return Array.from({ length: len }, (_, i) => arr[i] ?? fill)
}

// ── Shared wrapper ──

function Panel({ title, onBack, solved, children }: { title: string; onBack: () => void; solved?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ padding: '12px 12px 0' }}>
      <div style={{ background: 'rgba(20,18,30,0.97)', border: '1px solid rgba(212,168,83,0.15)', borderRadius: 20, padding: '16px 16px 20px', backdropFilter: 'blur(20px)' }}>
        <Group justify="space-between" mb="sm">
          <Group gap={6}>
            <ActionIcon variant="subtle" onClick={onBack} color="yellow" size="sm"><ChevronLeft size={16} /></ActionIcon>
            <Text fw={700} size="sm" c="#d4a853">{title}</Text>
          </Group>
          {solved && <Badge color="green" variant="light" size="xs">Đã giải ✓</Badge>}
        </Group>
        {children}
      </div>
    </div>
  )
}

// ── Digit slot (tap to cycle 1-9) ──

function Digit({ value, symbol, onChange, disabled }: { value: number | null; symbol?: string; onChange: (v: number) => void; disabled?: boolean }) {
  const v = typeof value === 'number' && !Number.isNaN(value) ? value : 0
  return (
    <div style={{ textAlign: 'center' }}>
      {symbol && <Text size="1.5rem" mb={6}>{symbol}</Text>}
      <button
        type="button"
        onClick={() => { if (!disabled) onChange(v >= 9 ? 1 : v + 1) }}
        style={{
          width: 48, height: 58, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: v ? 'rgba(212,168,83,0.12)' : 'rgba(255,255,255,0.03)',
          border: `2px solid ${v ? 'rgba(212,168,83,0.4)' : 'rgba(255,255,255,0.1)'}`,
          cursor: disabled ? 'default' : 'pointer', userSelect: 'none', touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent', padding: 0, outline: 'none',
        }}
      >
        <Text size="1.5rem" fw={800} c={v ? '#d4a853' : '#444'}>{v || '?'}</Text>
      </button>
    </div>
  )
}

// ══════════════════════════════════════
//  Room 1 Panels
// ══════════════════════════════════════

export function MirrorPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room1']['mirror']; state: { solved: boolean; inputs: (number | null)[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { symbols, digits, lockOrder, riddles } = params
  const [local, sync] = useLocalState(state || { solved: false, inputs: [0, 0, 0, 0] }, onUpdate)
  const solved = !!local.solved
  const inputs = padArray(local.inputs as number[], 4, 0)

  function set(slot: number, v: number) {
    if (solved) return
    const next = [...inputs]; next[slot] = v
    sync({ inputs: next, solved: lockOrder.every((si, i) => next[i] === digits[si]) })
  }

  return (
    <Panel title="🪞 Gương Soi" onBack={onBack} solved={solved}>
      {role === 'A' ? (
        <>
          <Text c="#8b8778" size="xs" mb="md">Gương hiện câu đố về biểu tượng. Suy luận và đọc cho đồng đội!</Text>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {riddles.map((r, i) => (
              <div key={i} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(212,168,83,0.06)', border: '1px solid rgba(212,168,83,0.1)' }}>
                <Text size="xs" c="#555" mb={2}>Câu đố {i + 1}:</Text>
                <Text size="sm" c="#d4a853" fw={600}>"{r}"</Text>
              </div>
            ))}
          </div>
          <div style={{ padding: 10, borderRadius: 10, marginTop: 12, background: 'rgba(212,168,83,0.04)', border: '1px dashed rgba(212,168,83,0.15)' }}>
            <Text size="xs" c="#8b8778">Biểu tượng: {symbols.join('  ')}</Text>
            <Text size="xs" c="#555" mt={2}>Mỗi biểu tượng = 1 số (1-9). Suy luận từ các mối quan hệ trên!</Text>
          </div>
        </>
      ) : (
        <>
          <Text c="#8b8778" size="xs" mb="md">Nhập số cho mỗi biểu tượng. Đồng đội có câu đố — cùng suy luận!</Text>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {lockOrder.map((si, i) => <Digit key={i} symbol={symbols[si]} value={inputs[i]} onChange={v => set(i, v)} disabled={solved} />)}
          </div>
          {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🔓 Mở khóa thành công!</Text>}
        </>
      )}
    </Panel>
  )
}

export function PaintingPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room1']['painting']; state: { solved: boolean; cells: boolean[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { targetCells, aCells, bCells, hintA, hintB } = params
  const [local, sync] = useLocalState(state || { solved: false, cells: new Array(16).fill(false) }, onUpdate)
  const solved = !!local.solved
  const cells = padArray(local.cells as boolean[], 16, false)
  const myCells = role === 'A' ? aCells : bCells
  const myHint = role === 'A' ? hintA : hintB
  const rows = ['A', 'B', 'C', 'D']

  function toggle(idx: number) {
    if (solved) return
    const next = [...cells]; next[idx] = !next[idx]
    sync({ cells: next, solved: targetCells.every(t => next[t]) && next.every((v, i) => v === targetCells.includes(i)) })
  }

  return (
    <Panel title="🖼️ Bức Tranh Bí Ẩn" onBack={onBack} solved={solved}>
      <Text c="#8b8778" size="xs" mb="xs">8 điểm sáng: bạn thấy 3 (viền vàng) + 1 ô ẩn phải suy luận.</Text>
      <div style={{ padding: 8, borderRadius: 8, marginBottom: 10, background: 'rgba(212,168,83,0.06)', border: '1px dashed rgba(212,168,83,0.15)' }}>
        <Text size="xs" c="#d4a853" fw={600}>📜 Gợi ý ô ẩn của bạn: {myHint}</Text>
      </div>
      <Text c="#d4a853" size="xs" mb="md" ta="center">Mô tả vị trí cho nhau! Đồng đội cũng có 1 ô ẩn.</Text>
      <div style={{ display: 'grid', gridTemplateColumns: '20px repeat(4, 1fr)', gap: 5, maxWidth: 240, margin: '0 auto' }}>
        <div />
        {[1, 2, 3, 4].map(c => <Text key={c} size="xs" c="#555" ta="center" fw={600}>{c}</Text>)}
        {Array.from({ length: 16 }, (_, i) => {
          const isMyTarget = myCells.includes(i)
          const isActive = cells[i]
          return [
            i % 4 === 0 && <Text key={`r${i / 4}`} size="xs" c="#555" fw={600} style={{ display: 'flex', alignItems: 'center' }}>{rows[i / 4]}</Text>,
            <button key={i} type="button" onClick={() => toggle(i)} style={{
              aspectRatio: '1', borderRadius: 8, cursor: solved ? 'default' : 'pointer',
              background: isActive ? (isMyTarget ? 'rgba(212,168,83,0.5)' : 'rgba(212,168,83,0.3)') : (isMyTarget ? 'rgba(212,168,83,0.12)' : 'rgba(255,255,255,0.03)'),
              border: `2px solid ${isMyTarget ? 'rgba(212,168,83,0.5)' : isActive ? 'rgba(212,168,83,0.3)' : 'rgba(255,255,255,0.08)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'manipulation',
              padding: 0, outline: 'none', WebkitTapHighlightColor: 'transparent',
            }}>
              {isActive && <div style={{ width: 10, height: 10, borderRadius: 5, background: '#d4a853' }} />}
            </button>,
          ]
        })}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🚪 Lối đi bí mật!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 2 Panels
// ══════════════════════════════════════

const COLOR_DOT: Record<string, string> = { 'Đỏ': '🔴', 'Xanh': '🔵', 'Tím': '🟣', 'Vàng': '🟡', 'Trắng': '⚪' }

export function BooksPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room2']['books']; state: { solved: boolean; order: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { colors, titles, correctOrder } = params
  const [local, sync] = useLocalState(state || { solved: false, order: [0, 1, 2, 3, 4] }, onUpdate)
  const solved = !!local.solved
  const order = padArray(local.order as number[], 5, 0)

  function move(from: number, dir: -1 | 1) {
    if (solved) return
    const to = from + dir; if (to < 0 || to >= 5) return
    const next = [...order]; [next[from], next[to]] = [next[to], next[from]]
    sync({ order: next, solved: next.every((bi, i) => bi === correctOrder[i]) })
  }

  return (
    <Panel title="📚 Kệ Sách" onBack={onBack} solved={solved}>
      {role === 'A' ? (
        <>
          <Text c="#8b8778" size="xs" mb="md">Tiêu đề mỗi sách ẩn chứa con số. Suy luận và đọc cho đồng đội!</Text>
          {colors.map((c, i) => (
            <div key={i} style={{ padding: '8px 12px', borderRadius: 10, marginBottom: 6, background: 'rgba(212,168,83,0.04)', border: '1px solid rgba(212,168,83,0.08)' }}>
              <Group gap={6}>
                <Text size="md">{COLOR_DOT[c]}</Text>
                <div>
                  <Text size="xs" c="#d4a853" fw={600}>Sách {c}</Text>
                  <Text size="xs" c="#8b8778">"{titles[i]}"</Text>
                </div>
              </Group>
            </div>
          ))}
          <Text c="#555" size="xs" ta="center" mt="sm">Đồng đội cần sắp xếp theo thứ tự tăng dần!</Text>
        </>
      ) : (
        <>
          <Text c="#8b8778" size="xs" mb="md">Sắp xếp sách theo số tăng dần. Hỏi đồng đội!</Text>
          {order.map((bi, pos) => (
            <div key={bi} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 10, marginBottom: 6, background: 'rgba(212,168,83,0.04)', border: '1px solid rgba(212,168,83,0.1)' }}>
              <Text c="#555" fw={700} size="sm" style={{ width: 20 }}>{pos + 1}</Text>
              <Text size="md">{COLOR_DOT[colors[bi]]}</Text>
              <Text size="xs" c="#d4a853" fw={600} style={{ flex: 1 }}>Sách {colors[bi]}</Text>
              {!solved && (
                <Group gap={2}>
                  <ActionIcon variant="subtle" size="xs" color="yellow" onClick={() => move(pos, -1)} disabled={pos === 0}><ArrowUp size={12} /></ActionIcon>
                  <ActionIcon variant="subtle" size="xs" color="yellow" onClick={() => move(pos, 1)} disabled={pos === 4}><ArrowDown size={12} /></ActionIcon>
                </Group>
              )}
            </div>
          ))}
          {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">📖 Kệ sách trượt sang bên!</Text>}
        </>
      )}
    </Panel>
  )
}

export function GlobePanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room2']['globe']; state: { solved: boolean; lat: number; lng: number }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { targetLat, targetLng, hintA, hintB } = params
  const [local, sync] = useLocalState(state || { solved: false, lat: 0, lng: 0 }, onUpdate)
  const { solved, lat = 0, lng = 0 } = local
  const check = (la: number, ln: number) => Math.abs(la - targetLat) <= 2 && Math.abs(ln - targetLng) <= 2

  return (
    <Panel title="🌍 Quả Cầu Cổ" onBack={onBack} solved={solved}>
      <Text c="#8b8778" size="xs" mb="md">Xoay quả cầu đến tọa độ đúng. Manh mối ở nhật ký!</Text>
      {[
        { label: 'Kinh độ (Người A)', val: lng, mine: role === 'A', max: 180, onChange: (v: number) => !solved && sync({ lng: v, solved: check(lat, v) }) },
        { label: 'Vĩ độ (Người B)', val: lat, mine: role === 'B', max: 90, onChange: (v: number) => !solved && sync({ lat: v, solved: check(v, lng) }) },
      ].map(({ label, val, mine, max, onChange }) => (
        <div key={label} style={{ padding: 12, borderRadius: 12, marginBottom: 8, background: mine ? 'rgba(212,168,83,0.06)' : 'rgba(255,255,255,0.02)', border: `1px solid ${mine ? 'rgba(212,168,83,0.15)' : 'rgba(255,255,255,0.04)'}` }}>
          <Group justify="space-between" mb={6}>
            <Text size="xs" fw={600} c={mine ? '#d4a853' : '#555'}>{label}</Text>
            <Text size="xs" fw={700} c="#d4a853" style={{ fontFamily: 'monospace' }}>{val}°</Text>
          </Group>
          {mine ? <Slider value={val} onChange={onChange} min={0} max={max} disabled={solved} color="yellow" styles={{ track: { background: 'rgba(255,255,255,0.08)' } }} />
            : <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)', position: 'relative' }}><div style={{ position: 'absolute', left: `${(val / max) * 100}%`, top: -5, width: 14, height: 14, borderRadius: 7, background: '#d4a853', transform: 'translateX(-50%)' }} /></div>}
        </div>
      ))}
      <div style={{ padding: 10, borderRadius: 10, background: 'rgba(212,168,83,0.04)', border: '1px dashed rgba(212,168,83,0.15)' }}>
        <Text size="xs" c="#d4a853" fw={600}>📜 Gợi ý:</Text>
        <Text size="xs" c="#8b8778" mt={2}>{role === 'A' ? (hintA || `Vĩ độ mục tiêu: ${targetLat}°`) : (hintB || `Kinh độ mục tiêu: ${targetLng}°`)}</Text>
        <Text size="xs" c="#555" mt={2}>💡 Cần "chìa khóa" từ phòng 1 để tính tọa độ!</Text>
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🗺️ Quả cầu mở ra!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 3 Panels
// ══════════════════════════════════════

const CC: Record<string, string> = { 'Đỏ': '🔴', 'Xanh': '🔵', 'Lục': '🟢', 'Vàng': '🟡' }

export function PotionPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room3']['potion']; state: { solved: boolean; mixed: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { elements, colors, correctOrder, recipes, labels } = params
  const [local, sync] = useLocalState(state || { solved: false, mixed: [] }, onUpdate)
  const { solved, mixed = [] } = local
  const [wrongFlash, setWrongFlash] = useState(false)

  function add(elIdx: number) {
    if (solved || mixed.length >= 3) return
    const next = [...mixed, elIdx]
    if (correctOrder[next.length - 1] !== elIdx) {
      setWrongFlash(true)
      setTimeout(() => { setWrongFlash(false); sync({ mixed: [], solved: false }) }, 800)
      return
    }
    sync({ mixed: next, solved: next.length === 3 && next.every((v, i) => v === correctOrder[i]) })
  }

  return (
    <Panel title="🧪 Pha Chế" onBack={onBack} solved={solved}>
      {role === 'A' ? (
        <>
          <Text c="#8b8778" size="xs" mb="sm">Công thức 3 bước. Đọc gợi ý cho đồng đội!</Text>
          {recipes.map((r, i) => (
            <div key={i} style={{ padding: '8px 12px', borderRadius: 10, marginBottom: 6, background: 'rgba(212,168,83,0.04)', border: '1px solid rgba(212,168,83,0.08)' }}>
              <Text size="xs" c="#555">Bước {i + 1}:</Text>
              <Text size="xs" c="#d4a853" fw={600}>"{r}"</Text>
            </div>
          ))}
        </>
      ) : (
        <>
          <Text c="#8b8778" size="xs" mb="sm">Bảng nguyên tố. Hỏi đồng đội thứ tự!</Text>
          {labels.map((l, i) => (
            <div key={i} style={{ padding: '6px 10px', borderRadius: 8, marginBottom: 4, background: 'rgba(212,168,83,0.03)' }}>
              <Text size="xs" c="#8b8778">{l}</Text>
            </div>
          ))}
        </>
      )}
      {/* Cauldron */}
      <div style={{ textAlign: 'center', margin: '12px 0 8px' }}>
        <Text size="xs" c="#555" mb={6}>Nồi ({mixed.length}/3)</Text>
        <div style={{
          display: 'flex', gap: 6, justifyContent: 'center', minHeight: 40, alignItems: 'center',
          padding: '6px 14px', borderRadius: 12,
          background: wrongFlash ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.02)',
          border: `1.5px solid ${wrongFlash ? 'rgba(239,68,68,0.3)' : solved ? 'rgba(74,222,128,0.3)' : 'rgba(255,255,255,0.06)'}`,
        }}>
          {mixed.length === 0 && <Text size="xs" c="#444">Trống</Text>}
          {mixed.map((ei, i) => <span key={i} style={{ fontSize: 20 }}>{CC[colors[ei]]}</span>)}
        </div>
        {wrongFlash && <Text size="xs" c="#ef4444" mt={2}>Sai thứ tự!</Text>}
      </div>
      {!solved && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          {elements.map((_, ei) => (
            <button key={ei} type="button" onClick={() => add(ei)} style={{
              width: 56, height: 68, borderRadius: 12, cursor: 'pointer',
              background: 'rgba(212,168,83,0.05)', border: '1px solid rgba(212,168,83,0.12)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, touchAction: 'manipulation',
              padding: 0, outline: 'none', WebkitTapHighlightColor: 'transparent',
            }}>
              <Text size="lg">{CC[colors[ei]]}</Text>
              <Text size="xs" c="#8b8778">{colors[ei]}</Text>
            </button>
          ))}
          <ActionIcon variant="subtle" color="gray" size={36} radius="xl" onClick={() => !solved && sync({ mixed: [], solved: false })} style={{ alignSelf: 'center' }}>
            <RotateCcw size={14} />
          </ActionIcon>
        </div>
      )}
      {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">✨ Phép thuật thành công!</Text>}
    </Panel>
  )
}

export function WiresPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room3']['wires']; state: { solved: boolean; connections: (number | null)[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { wireColors, correctPorts, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, connections: [0, 0, 0, 0] }, onUpdate)
  const solved = !!local.solved
  const connections = padArray(local.connections as number[], 4, 0)
  const myClues = role === 'A' ? aClues : bClues

  function connect(wire: number, port: number) {
    if (solved) return
    const next = [...connections]
    if (next[wire] === port) { next[wire] = 0 } else {
      const other = next.findIndex(p => p === port)
      if (other !== -1) next[other] = 0
      next[wire] = port
    }
    sync({ connections: next, solved: next.every((p, i) => p === correctPorts[i]) })
  }

  return (
    <Panel title="🔌 Nối Dây" onBack={onBack} solved={solved}>
      <Text c="#8b8778" size="xs" mb="sm">4 dây → 4 cổng. Mỗi người có clue cho 2 dây.</Text>
      <div style={{ padding: 10, borderRadius: 10, marginBottom: 12, background: 'rgba(212,168,83,0.04)', border: '1px dashed rgba(212,168,83,0.15)' }}>
        <Text size="xs" c="#d4a853" fw={600} mb={2}>📜 Manh mối:</Text>
        {myClues.map(wi => <Text key={wi} size="xs" c="#8b8778">{CC[wireColors[wi]]} {wireColors[wi]} → Cổng {correctPorts[wi]}</Text>)}
      </div>
      {wireColors.map((color, wi) => (
        <div key={wi} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Group gap={4} style={{ width: 70 }}><Text size="md">{CC[color]}</Text><Text size="xs" c="#8b8778" fw={600}>{color}</Text></Group>
          <div style={{ display: 'flex', gap: 5, flex: 1, justifyContent: 'center' }}>
            {[1, 2, 3, 4].map(port => {
              const on = connections[wi] === port
              const taken = !on && connections.some(p => p === port)
              return (
                <button key={port} type="button" onClick={() => !taken && connect(wi, port)} style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: on ? 'rgba(212,168,83,0.2)' : 'rgba(255,255,255,0.02)',
                  border: `2px solid ${on ? '#d4a853' : taken ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: solved || taken ? 'default' : 'pointer', opacity: taken ? 0.3 : 1, touchAction: 'manipulation',
                  padding: 0, outline: 'none', WebkitTapHighlightColor: 'transparent',
                }}>
                  <Text size="xs" fw={700} c={on ? '#d4a853' : '#555'}>{port}</Text>
                </button>
              )
            })}
          </div>
        </div>
      ))}
      {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">⚡ Mạch điện kết nối!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 4 Panels
// ══════════════════════════════════════

export function Lock1Panel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room4']['lock1']; state: { solved: boolean; code: string[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { code: correctCode, aPositions, bPositions } = params
  const [local, sync] = useLocalState(state || { solved: false, code: ['', '', '', '', '', ''] }, onUpdate)
  const solved = !!local.solved
  const code = padArray(local.code as string[], 6, '')
  const myPos = role === 'A' ? aPositions : bPositions

  function tap(pos: number) {
    if (solved) return
    const next = [...code]; const cur = parseInt(next[pos]) || 0
    next[pos] = String(cur >= 9 ? 1 : cur + 1)
    sync({ code: next, solved: next.join('') === correctCode })
  }

  return (
    <Panel title="🔢 Mã Số" onBack={onBack} solved={solved}>
      <Text c="#8b8778" size="xs" mb="sm">6 chữ số. Mỗi người biết 3 vị trí từ nhật ký.</Text>
      <div style={{ padding: 10, borderRadius: 10, marginBottom: 12, background: 'rgba(212,168,83,0.04)', border: '1px dashed rgba(212,168,83,0.15)' }}>
        <Text size="xs" c="#d4a853" fw={600}>📜 Vị trí {myPos.map(p => p + 1).join(', ')}:</Text>
        <Text size="sm" c="#d4a853" fw={700} style={{ fontFamily: 'monospace', letterSpacing: 4, marginTop: 2 }}>
          {Array.from({ length: 6 }, (_, i) => myPos.includes(i) ? correctCode[i] : '_').join(' ')}
        </Text>
      </div>
      <div style={{ display: 'flex', gap: 7, justifyContent: 'center' }}>
        {code.map((d, i) => <Digit key={i} value={d ? parseInt(d) : null} onChange={() => tap(i)} disabled={solved} />)}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🔓 Khóa số đã mở!</Text>}
    </Panel>
  )
}

export function Lock2Panel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room4']['lock2']; state: { solved: boolean; sequence: (string | null)[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { symbols, aPositions, bPositions } = params
  const [local, sync] = useLocalState(state || { solved: false, sequence: ['', '', '', '', '', ''] }, onUpdate)
  const solved = !!local.solved
  const sequence = padArray(local.sequence as string[], 6, '')
  const myPos = role === 'A' ? aPositions : bPositions
  const mySymbols = myPos.map(i => ({ pos: i, sym: symbols[i] }))

  function place(slot: number, sym: string) {
    if (solved) return
    const next = [...sequence]; next[slot] = next[slot] === sym ? '' : sym
    sync({ sequence: next, solved: next.every((s, i) => s === symbols[i]) })
  }

  return (
    <Panel title="🔮 Biểu Tượng" onBack={onBack} solved={solved}>
      <Text c="#8b8778" size="xs" mb="sm">6 vị trí. Mỗi người biết 3 biểu tượng từ nhật ký.</Text>
      <div style={{ padding: 10, borderRadius: 10, marginBottom: 12, background: 'rgba(212,168,83,0.04)', border: '1px dashed rgba(212,168,83,0.15)' }}>
        <Text size="xs" c="#d4a853" fw={600} mb={2}>📜 Bạn biết:</Text>
        <Group gap={8}>{mySymbols.map(({ pos, sym }) => <div key={pos} style={{ textAlign: 'center' }}><Text size="xs" c="#555">#{pos + 1}</Text><Text size="lg">{sym}</Text></div>)}</Group>
      </div>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginBottom: 12 }}>
        {sequence.map((s, i) => (
          <div key={i} style={{ width: 44, height: 52, borderRadius: 10, background: s ? 'rgba(212,168,83,0.1)' : 'rgba(255,255,255,0.02)', border: `2px solid ${s ? 'rgba(212,168,83,0.3)' : 'rgba(255,255,255,0.08)'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <Text size="xs" c="#555">{i + 1}</Text><Text size="md">{s || '·'}</Text>
          </div>
        ))}
      </div>
      {!solved && mySymbols.map(({ pos, sym }) => (
        <div key={pos} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <Text size="lg" style={{ width: 28 }}>{sym}</Text>
          <Text size="xs" c="#555">→</Text>
          <div style={{ display: 'flex', gap: 4 }}>
            {[0, 1, 2, 3, 4, 5].map(slot => (
              <button key={slot} type="button" onClick={() => place(slot, sym)} style={{
                width: 32, height: 32, borderRadius: 7,
                background: sequence[slot] === sym ? 'rgba(212,168,83,0.2)' : 'rgba(255,255,255,0.02)',
                border: `1.5px solid ${sequence[slot] === sym ? '#d4a853' : 'rgba(255,255,255,0.06)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', touchAction: 'manipulation',
                padding: 0, outline: 'none', WebkitTapHighlightColor: 'transparent',
              }}><Text size="xs" c="#555">{slot + 1}</Text></button>
            ))}
          </div>
        </div>
      ))}
      {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">🔓 Biểu tượng khớp!</Text>}
    </Panel>
  )
}

export function ClockPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room4']['lock3']; state: { solved: boolean; hour: number; minute: number }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { hour: tH, minute: tM } = params
  const [local, sync] = useLocalState(state || { solved: false, hour: 0, minute: 0 }, onUpdate)
  const { solved, hour = 0, minute = 0 } = local
  const check = (h: number, m: number) => h === tH && m === tM
  const minLabel = tM === 0 ? 12 : tM / 5

  function tapNum(n: number) {
    if (solved) return
    if (role === 'A') sync({ hour: n, solved: check(n, minute) })
    else { const m = n * 5 === 60 ? 0 : n * 5; sync({ minute: m, solved: check(hour, m) }) }
  }

  const hAngle = (hour % 12) * 30 - 90
  const mAngle = (minute / 5) * 30 - 90

  return (
    <Panel title="🕐 Đồng Hồ" onBack={onBack} solved={solved}>
      <Text c="#8b8778" size="xs" mb="sm">A xoay kim giờ, B xoay kim phút. Mỗi người biết mục tiêu cho kim đồng đội.</Text>
      <div style={{ padding: 10, borderRadius: 10, marginBottom: 12, background: 'rgba(212,168,83,0.04)', border: '1px dashed rgba(212,168,83,0.15)' }}>
        <Text size="xs" c="#d4a853" fw={600}>📜 Nói cho đồng đội:</Text>
        <Text size="xs" c="#8b8778" mt={2}>{role === 'A' ? `Kim phút chỉ số ${minLabel}` : `Kim giờ chỉ số ${tH}`}</Text>
      </div>
      {/* Clock face */}
      <div style={{ position: 'relative', width: 200, height: 200, margin: '0 auto' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(20,18,30,0.9)', border: '2px solid rgba(212,168,83,0.25)' }} />
        {Array.from({ length: 12 }, (_, i) => {
          const n = i + 1; const a = (n * 30 - 90) * Math.PI / 180; const r = 76
          const x = 100 + Math.cos(a) * r; const y = 100 + Math.sin(a) * r
          const active = (role === 'A' && hour === n) || (role === 'B' && minute === (n * 5 === 60 ? 0 : n * 5))
          return (
            <button key={n} type="button" onClick={() => tapNum(n)} style={{
              position: 'absolute', left: x - 14, top: y - 14, width: 28, height: 28, borderRadius: 14,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: solved ? 'default' : 'pointer',
              background: active ? 'rgba(212,168,83,0.25)' : 'transparent',
              border: `1px solid rgba(212,168,83,0.15)`, touchAction: 'manipulation',
              padding: 0, outline: 'none', WebkitTapHighlightColor: 'transparent',
            }}><Text size="xs" fw={600} c="#d4a853">{n}</Text></button>
          )
        })}
        {hour > 0 && <div style={{ position: 'absolute', left: 100, top: 100, width: 45, height: 4, borderRadius: 2, background: '#ef4444', transformOrigin: '0 50%', transform: `rotate(${hAngle}deg)`, transition: 'transform 0.3s', zIndex: 2 }} />}
        {(minute > 0 || hour > 0) && <div style={{ position: 'absolute', left: 100, top: 100, width: 62, height: 3, borderRadius: 2, background: '#3b82f6', transformOrigin: '0 50%', transform: `rotate(${mAngle}deg)`, transition: 'transform 0.3s', zIndex: 3 }} />}
        <div style={{ position: 'absolute', left: 96, top: 96, width: 8, height: 8, borderRadius: 4, background: '#d4a853', zIndex: 4 }} />
      </div>
      <Group justify="center" gap="md" mt="sm">
        <Group gap={3}><div style={{ width: 10, height: 3, borderRadius: 2, background: '#ef4444' }} /><Text size="xs" c="#8b8778">Giờ: {hour || '?'}{role === 'A' ? ' (bạn)' : ''}</Text></Group>
        <Group gap={3}><div style={{ width: 10, height: 2, borderRadius: 2, background: '#3b82f6' }} /><Text size="xs" c="#8b8778">Phút: {minute}{role === 'B' ? ' (bạn)' : ''}</Text></Group>
      </Group>
      {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">🔓 Đồng hồ khớp!</Text>}
    </Panel>
  )
}
