import { useState, useEffect, useRef } from 'react'
import { ActionIcon, Badge, Group, Slider, Text } from '@mantine/core'
import { ArrowDown, ArrowUp, ChevronLeft, Delete, RotateCcw } from 'lucide-react'
import type { AllPuzzleParams, Role } from './types'

// ── Local state hook to avoid Firebase re-render breaking iOS touch ──

function useLocalState<T extends Record<string, unknown>>(
  serverState: T,
  onUpdate: (d: Record<string, unknown>) => void,
) {
  const [local, setLocal] = useState<T>(serverState)
  const pendingRef = useRef(false)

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

function Panel({ title, onBack, solved, accent, children }: { title: string; onBack: () => void; solved?: boolean; accent?: string; children: React.ReactNode }) {
  const c = accent || '#d4a853'
  return (
    <div style={{ padding: '12px 12px 0' }}>
      <div style={{ background: 'rgba(20,18,30,0.97)', border: `1px solid ${c}22`, borderRadius: 20, padding: '16px 16px 20px', backdropFilter: 'blur(20px)' }}>
        <Group justify="space-between" mb="sm">
          <Group gap={6}>
            <ActionIcon variant="subtle" onClick={onBack} color="yellow" size="sm"><ChevronLeft size={16} /></ActionIcon>
            <Text fw={700} size="sm" c={c}>{title}</Text>
          </Group>
          {solved && <Badge color="green" variant="light" size="xs">Đã giải ✓</Badge>}
        </Group>
        {children}
      </div>
    </div>
  )
}

const BTN: React.CSSProperties = { touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', padding: 0, outline: 'none', cursor: 'pointer' }

// ══════════════════════════════════════
//  Room 1 — Mirror: Rotary Number Dials
// ══════════════════════════════════════

function DialSlot({ symbol, value, onChange, disabled }: { symbol: string; value: number; onChange: (v: number) => void; disabled?: boolean }) {
  const v = typeof value === 'number' && !Number.isNaN(value) ? value : 0
  const up = () => { if (!disabled) onChange(v >= 9 ? 1 : v + 1) }
  const down = () => { if (!disabled) onChange(v <= 1 ? 9 : v - 1) }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <Text size="1.5rem">{symbol}</Text>
      <button type="button" onClick={up} style={{ ...BTN, width: 44, height: 28, borderRadius: '10px 10px 0 0', background: 'rgba(100,160,255,0.08)', border: '1px solid rgba(100,160,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ArrowUp size={14} color="#64a0ff" />
      </button>
      <div style={{
        width: 48, height: 52, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: v ? 'rgba(100,160,255,0.12)' : 'rgba(255,255,255,0.03)',
        border: `2px solid ${v ? 'rgba(100,160,255,0.4)' : 'rgba(255,255,255,0.1)'}`,
      }}>
        <Text size="1.6rem" fw={800} c={v ? '#64a0ff' : '#444'}>{v || '?'}</Text>
      </div>
      <button type="button" onClick={down} style={{ ...BTN, width: 44, height: 28, borderRadius: '0 0 10px 10px', background: 'rgba(100,160,255,0.08)', border: '1px solid rgba(100,160,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ArrowDown size={14} color="#64a0ff" />
      </button>
    </div>
  )
}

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
    <Panel title="🪞 Gương Soi" onBack={onBack} solved={solved} accent="#64a0ff">
      {role === 'A' ? (
        <>
          <Text c="#8b8778" size="xs" mb="md">Gương hiện câu đố về biểu tượng. Suy luận và đọc cho đồng đội!</Text>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {riddles.map((r, i) => (
              <div key={i} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(100,160,255,0.06)', border: '1px solid rgba(100,160,255,0.1)' }}>
                <Text size="xs" c="#555" mb={2}>Câu đố {i + 1}:</Text>
                <Text size="sm" c="#64a0ff" fw={600}>"{r}"</Text>
              </div>
            ))}
          </div>
          <div style={{ padding: 10, borderRadius: 10, marginTop: 12, background: 'rgba(100,160,255,0.04)', border: '1px dashed rgba(100,160,255,0.15)' }}>
            <Text size="xs" c="#8b8778">Biểu tượng: {symbols.join('  ')}</Text>
            <Text size="xs" c="#555" mt={2}>Mỗi biểu tượng = 1 số (1-9). Suy luận từ các mối quan hệ trên!</Text>
          </div>
        </>
      ) : (
        <>
          <Text c="#8b8778" size="xs" mb="md">Xoay mỗi vòng số cho đúng biểu tượng. Đồng đội có câu đố!</Text>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            {lockOrder.map((si, i) => <DialSlot key={i} symbol={symbols[si]} value={inputs[i]} onChange={v => set(i, v)} disabled={solved} />)}
          </div>
          {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🔓 Mở khóa thành công!</Text>}
        </>
      )}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 1 — Painting: Light Grid
// ══════════════════════════════════════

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
    <Panel title="🖼️ Bức Tranh Bí Ẩn" onBack={onBack} solved={solved} accent="#e8a948">
      <Text c="#8b8778" size="xs" mb="xs">8 điểm sáng: bạn thấy 3 (viền vàng) + 1 ô ẩn phải suy luận.</Text>
      <div style={{ padding: 8, borderRadius: 8, marginBottom: 10, background: 'rgba(232,169,72,0.06)', border: '1px dashed rgba(232,169,72,0.15)' }}>
        <Text size="xs" c="#e8a948" fw={600}>📜 Gợi ý ô ẩn của bạn: {myHint}</Text>
      </div>
      <Text c="#e8a948" size="xs" mb="md" ta="center">Mô tả vị trí cho nhau! Đồng đội cũng có 1 ô ẩn.</Text>
      <div style={{ display: 'grid', gridTemplateColumns: '20px repeat(4, 1fr)', gap: 5, maxWidth: 240, margin: '0 auto' }}>
        <div />
        {[1, 2, 3, 4].map(c => <Text key={c} size="xs" c="#555" ta="center" fw={600}>{c}</Text>)}
        {Array.from({ length: 16 }, (_, i) => {
          const isMyTarget = myCells.includes(i)
          const isActive = cells[i]
          return [
            i % 4 === 0 && <Text key={`r${i / 4}`} size="xs" c="#555" fw={600} style={{ display: 'flex', alignItems: 'center' }}>{rows[i / 4]}</Text>,
            <button key={i} type="button" onClick={() => toggle(i)} style={{
              ...BTN, aspectRatio: '1', borderRadius: 8,
              background: isActive ? 'rgba(232,169,72,0.5)' : (isMyTarget ? 'rgba(232,169,72,0.12)' : 'rgba(255,255,255,0.03)'),
              border: `2px solid ${isMyTarget ? 'rgba(232,169,72,0.5)' : isActive ? 'rgba(232,169,72,0.3)' : 'rgba(255,255,255,0.08)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: isActive ? '0 0 8px rgba(232,169,72,0.3)' : 'none',
            }}>
              {isActive && <div style={{ width: 10, height: 10, borderRadius: 5, background: '#e8a948', boxShadow: '0 0 6px #e8a948' }} />}
            </button>,
          ]
        })}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🚪 Lối đi bí mật!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 2 — Books: Card Sorting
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
    <Panel title="📚 Kệ Sách" onBack={onBack} solved={solved} accent="#c97a4a">
      {role === 'A' ? (
        <>
          <Text c="#8b8778" size="xs" mb="md">Tiêu đề mỗi sách ẩn chứa con số. Suy luận và đọc cho đồng đội!</Text>
          {colors.map((c, i) => (
            <div key={i} style={{ padding: '8px 12px', borderRadius: 10, marginBottom: 6, background: 'rgba(201,122,74,0.06)', border: '1px solid rgba(201,122,74,0.12)' }}>
              <Group gap={6}>
                <Text size="md">{COLOR_DOT[c]}</Text>
                <div>
                  <Text size="xs" c="#c97a4a" fw={600}>Sách {c}</Text>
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
            <div key={pos} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 12, marginBottom: 6, background: 'rgba(201,122,74,0.04)', border: '1px solid rgba(201,122,74,0.1)', transition: 'transform 0.15s' }}>
              <div style={{ width: 24, height: 24, borderRadius: 12, background: 'rgba(201,122,74,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Text c="#c97a4a" fw={700} size="xs">{pos + 1}</Text>
              </div>
              <Text size="md">{COLOR_DOT[colors[bi]]}</Text>
              <Text size="xs" c="#c97a4a" fw={600} style={{ flex: 1 }}>Sách {colors[bi]}</Text>
              {!solved && (
                <Group gap={2}>
                  <ActionIcon variant="subtle" size="xs" color="orange" onClick={() => move(pos, -1)} disabled={pos === 0}><ArrowUp size={12} /></ActionIcon>
                  <ActionIcon variant="subtle" size="xs" color="orange" onClick={() => move(pos, 1)} disabled={pos === 4}><ArrowDown size={12} /></ActionIcon>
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

// ══════════════════════════════════════
//  Room 2 — Globe: Compass Dial
// ══════════════════════════════════════

export function GlobePanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room2']['globe']; state: { solved: boolean; lat: number; lng: number }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { targetLat, targetLng, hintA, hintB } = params
  const [local, sync] = useLocalState(state || { solved: false, lat: 0, lng: 0 }, onUpdate)
  const { solved, lat = 0, lng = 0 } = local
  const check = (la: number, ln: number) => Math.abs(la - targetLat) <= 2 && Math.abs(ln - targetLng) <= 2

  return (
    <Panel title="🌍 Quả Cầu Cổ" onBack={onBack} solved={solved} accent="#2dd4bf">
      <Text c="#8b8778" size="xs" mb="md">Xoay quả cầu đến tọa độ đúng. Manh mối ở nhật ký!</Text>
      {[
        { label: 'Kinh độ (Người A)', val: lng, mine: role === 'A', max: 180, onChange: (v: number) => !solved && sync({ lng: v, solved: check(lat, v) }) },
        { label: 'Vĩ độ (Người B)', val: lat, mine: role === 'B', max: 90, onChange: (v: number) => !solved && sync({ lat: v, solved: check(v, lng) }) },
      ].map(({ label, val, mine, max, onChange }) => (
        <div key={label} style={{ padding: 12, borderRadius: 12, marginBottom: 8, background: mine ? 'rgba(45,212,191,0.06)' : 'rgba(255,255,255,0.02)', border: `1px solid ${mine ? 'rgba(45,212,191,0.15)' : 'rgba(255,255,255,0.04)'}` }}>
          <Group justify="space-between" mb={6}>
            <Text size="xs" fw={600} c={mine ? '#2dd4bf' : '#555'}>{label}</Text>
            <Text size="xs" fw={700} c="#2dd4bf" style={{ fontFamily: 'monospace' }}>{val}°</Text>
          </Group>
          {mine ? <Slider value={val} onChange={onChange} min={0} max={max} disabled={solved} color="teal" styles={{ track: { background: 'rgba(255,255,255,0.08)' } }} />
            : <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)', position: 'relative' }}><div style={{ position: 'absolute', left: `${(val / max) * 100}%`, top: -5, width: 14, height: 14, borderRadius: 7, background: '#2dd4bf', transform: 'translateX(-50%)' }} /></div>}
        </div>
      ))}
      <div style={{ padding: 10, borderRadius: 10, background: 'rgba(45,212,191,0.04)', border: '1px dashed rgba(45,212,191,0.15)' }}>
        <Text size="xs" c="#2dd4bf" fw={600}>📜 Gợi ý:</Text>
        <Text size="xs" c="#8b8778" mt={2}>{role === 'A' ? (hintA || `Vĩ độ mục tiêu: ${targetLat}°`) : (hintB || `Kinh độ mục tiêu: ${targetLng}°`)}</Text>
        <Text size="xs" c="#555" mt={2}>💡 Giải sách ở kệ để tìm tọa độ!</Text>
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🗺️ Quả cầu mở ra!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 3 — Potion: Ingredient Bottles
// ══════════════════════════════════════

const CC: Record<string, string> = { 'Đỏ': '🔴', 'Xanh': '🔵', 'Lục': '🟢', 'Vàng': '🟡' }
const BOTTLE_COLORS: Record<string, string> = { 'Đỏ': '#ef4444', 'Xanh': '#3b82f6', 'Lục': '#22c55e', 'Vàng': '#eab308' }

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
    <Panel title="🧪 Pha Chế" onBack={onBack} solved={solved} accent="#a855f7">
      {role === 'A' ? (
        <>
          <Text c="#8b8778" size="xs" mb="sm">Công thức 3 bước. Đọc gợi ý cho đồng đội!</Text>
          {recipes.map((r, i) => (
            <div key={i} style={{ padding: '8px 12px', borderRadius: 10, marginBottom: 6, background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.12)' }}>
              <Text size="xs" c="#555">Bước {i + 1}:</Text>
              <Text size="xs" c="#a855f7" fw={600}>"{r}"</Text>
            </div>
          ))}
        </>
      ) : (
        <>
          <Text c="#8b8778" size="xs" mb="sm">Bảng nguyên tố. Hỏi đồng đội thứ tự!</Text>
          {labels.map((l, i) => (
            <div key={i} style={{ padding: '6px 10px', borderRadius: 8, marginBottom: 4, background: 'rgba(168,85,247,0.04)' }}>
              <Text size="xs" c="#8b8778">{l}</Text>
            </div>
          ))}
        </>
      )}
      {/* Cauldron */}
      <div style={{ textAlign: 'center', margin: '12px 0 8px' }}>
        <Text size="xs" c="#555" mb={6}>Nồi ({mixed.length}/3)</Text>
        <div style={{
          display: 'flex', gap: 8, justifyContent: 'center', minHeight: 48, alignItems: 'center',
          padding: '8px 16px', borderRadius: 16,
          background: wrongFlash ? 'rgba(239,68,68,0.15)' : solved ? 'rgba(74,222,128,0.08)' : 'rgba(168,85,247,0.06)',
          border: `2px solid ${wrongFlash ? 'rgba(239,68,68,0.4)' : solved ? 'rgba(74,222,128,0.3)' : 'rgba(168,85,247,0.15)'}`,
          transition: 'all 0.3s',
        }}>
          {mixed.length === 0 && <Text size="xs" c="#444">Trống</Text>}
          {mixed.map((ei, i) => (
            <div key={i} style={{
              width: 36, height: 36, borderRadius: 18,
              background: `${BOTTLE_COLORS[colors[ei]]}33`,
              border: `2px solid ${BOTTLE_COLORS[colors[ei]]}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Text size="sm" fw={700}>{i + 1}</Text>
            </div>
          ))}
        </div>
        {wrongFlash && <Text size="xs" c="#ef4444" mt={2} fw={600}>💥 Sai thứ tự! Nồi bốc khói...</Text>}
      </div>
      {/* Bottles */}
      {!solved && (
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
          {elements.map((_, ei) => {
            const bc = BOTTLE_COLORS[colors[ei]]
            return (
              <button key={ei} type="button" onClick={() => add(ei)} style={{
                ...BTN, width: 64, height: 80, borderRadius: 16,
                background: `linear-gradient(180deg, ${bc}15 0%, ${bc}30 100%)`,
                border: `2px solid ${bc}60`,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
              }}>
                <div style={{ width: 20, height: 8, borderRadius: '4px 4px 0 0', background: `${bc}60` }} />
                <div style={{ width: 32, height: 36, borderRadius: '4px 4px 12px 12px', background: `${bc}40`, border: `1px solid ${bc}80` }} />
                <Text size="10px" c="#8b8778" fw={600}>{colors[ei]}</Text>
              </button>
            )
          })}
          <ActionIcon variant="subtle" color="gray" size={36} radius="xl" onClick={() => !solved && sync({ mixed: [], solved: false })} style={{ alignSelf: 'center' }}>
            <RotateCcw size={14} />
          </ActionIcon>
        </div>
      )}
      {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">✨ Phép thuật thành công!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 3 — Wires: Visual Connection
// ══════════════════════════════════════

export function WiresPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room3']['wires']; state: { solved: boolean; connections: (number | null)[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { wireColors, correctPorts, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, connections: [0, 0, 0, 0] }, onUpdate)
  const solved = !!local.solved
  const connections = padArray(local.connections as number[], 4, 0)
  const myClues = role === 'A' ? aClues : bClues
  const [selectedWire, setSelectedWire] = useState<number | null>(null)
  const WIRE_C = ['#ef4444', '#3b82f6', '#22c55e', '#eab308']

  function connect(wire: number, port: number) {
    if (solved) return
    const next = [...connections]
    if (next[wire] === port) { next[wire] = 0 } else {
      const other = next.findIndex(p => p === port)
      if (other !== -1) next[other] = 0
      next[wire] = port
    }
    setSelectedWire(null)
    sync({ connections: next, solved: next.every((p, i) => p === correctPorts[i]) })
  }

  function tapWire(wi: number) {
    if (solved) return
    setSelectedWire(selectedWire === wi ? null : wi)
  }

  function tapPort(port: number) {
    if (solved || selectedWire === null) return
    connect(selectedWire, port)
  }

  return (
    <Panel title="🔌 Nối Dây" onBack={onBack} solved={solved} accent="#f97316">
      <Text c="#8b8778" size="xs" mb="sm">Chọn dây bên trái, rồi chọn cổng bên phải để nối.</Text>
      <div style={{ padding: 10, borderRadius: 10, marginBottom: 12, background: 'rgba(249,115,22,0.04)', border: '1px dashed rgba(249,115,22,0.15)' }}>
        <Text size="xs" c="#f97316" fw={600} mb={2}>📜 Manh mối:</Text>
        {myClues.map(wi => <Text key={wi} size="xs" c="#8b8778">{CC[wireColors[wi]]} {wireColors[wi]} → Cổng {correctPorts[wi]}</Text>)}
      </div>
      {/* Wires ↔ Ports visual */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'stretch', padding: '0 12px', minHeight: 200, position: 'relative' }}>
        {/* Left: Wires */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'center' }}>
          {wireColors.map((color, wi) => {
            const sel = selectedWire === wi
            return (
              <button key={wi} type="button" onClick={() => tapWire(wi)} style={{
                ...BTN, width: 72, height: 40, borderRadius: 10,
                background: sel ? `${WIRE_C[wi]}30` : `${WIRE_C[wi]}12`,
                border: `2px solid ${sel ? WIRE_C[wi] : `${WIRE_C[wi]}40`}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                boxShadow: sel ? `0 0 10px ${WIRE_C[wi]}40` : 'none',
                transition: 'all 0.15s',
              }}>
                <div style={{ width: 10, height: 10, borderRadius: 5, background: WIRE_C[wi] }} />
                <Text size="xs" c="#ccc" fw={600}>{color}</Text>
              </button>
            )
          })}
        </div>
        {/* Center: Connection lines (SVG) */}
        <svg style={{ position: 'absolute', left: 72, top: 0, right: 72, bottom: 0, width: 'calc(100% - 144px - 24px)', marginLeft: 12, height: '100%', pointerEvents: 'none' }}>
          {connections.map((port, wi) => {
            if (!port) return null
            const y1 = (wi * 52 + 20) / 220 * 100
            const y2 = ((port - 1) * 52 + 20) / 220 * 100
            return <line key={wi} x1="0" y1={`${y1}%`} x2="100%" y2={`${y2}%`} stroke={WIRE_C[wi]} strokeWidth="3" strokeLinecap="round" opacity={0.7} />
          })}
        </svg>
        {/* Right: Ports */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'center' }}>
          {[1, 2, 3, 4].map(port => {
            const connectedBy = connections.findIndex(p => p === port)
            const isTarget = selectedWire !== null
            return (
              <button key={port} type="button" onClick={() => tapPort(port)} style={{
                ...BTN, width: 48, height: 40, borderRadius: 10,
                background: connectedBy >= 0 ? `${WIRE_C[connectedBy]}20` : (isTarget ? 'rgba(249,115,22,0.1)' : 'rgba(255,255,255,0.03)'),
                border: `2px solid ${connectedBy >= 0 ? WIRE_C[connectedBy] : (isTarget ? 'rgba(249,115,22,0.4)' : 'rgba(255,255,255,0.08)')}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.15s',
              }}>
                <Text size="sm" fw={700} c={connectedBy >= 0 ? WIRE_C[connectedBy] : '#555'}>{port}</Text>
              </button>
            )
          })}
        </div>
      </div>
      {selectedWire !== null && <Text size="xs" c="#f97316" ta="center" mt="sm">Đang chọn dây {wireColors[selectedWire]} — bấm cổng bên phải</Text>}
      {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">⚡ Mạch điện kết nối!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 4 — Lock1: Number Keypad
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

  function tapKey(digit: number) {
    if (solved) return
    const nextSlot = code.findIndex(d => !d)
    if (nextSlot === -1) return
    const next = [...code]; next[nextSlot] = String(digit)
    sync({ code: next, solved: next.join('') === correctCode })
  }

  function backspace() {
    if (solved) return
    const lastFilled = code.reduce((last, d, i) => d ? i : last, -1)
    if (lastFilled === -1) return
    const next = [...code]; next[lastFilled] = ''
    sync({ code: next, solved: false })
  }

  function clear() {
    if (solved) return
    sync({ code: ['', '', '', '', '', ''], solved: false })
  }

  return (
    <Panel title="🔢 Mã Số" onBack={onBack} solved={solved} accent="#94a3b8">
      <Text c="#8b8778" size="xs" mb="sm">6 chữ số. Mỗi người biết 3 vị trí từ nhật ký.</Text>
      <div style={{ padding: 10, borderRadius: 10, marginBottom: 12, background: 'rgba(148,163,184,0.06)', border: '1px dashed rgba(148,163,184,0.15)' }}>
        <Text size="xs" c="#94a3b8" fw={600}>📜 Vị trí {myPos.map(p => p + 1).join(', ')}:</Text>
        <Text size="sm" c="#94a3b8" fw={700} style={{ fontFamily: 'monospace', letterSpacing: 4, marginTop: 2 }}>
          {Array.from({ length: 6 }, (_, i) => myPos.includes(i) ? correctCode[i] : '_').join(' ')}
        </Text>
      </div>
      {/* Display strip */}
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginBottom: 16 }}>
        {code.map((d, i) => {
          const isNext = !d && code.findIndex(x => !x) === i
          return (
            <div key={i} style={{
              width: 40, height: 48, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: d ? 'rgba(148,163,184,0.15)' : 'rgba(255,255,255,0.02)',
              border: `2px solid ${isNext ? 'rgba(148,163,184,0.5)' : d ? 'rgba(148,163,184,0.3)' : 'rgba(255,255,255,0.08)'}`,
              boxShadow: isNext ? '0 0 8px rgba(148,163,184,0.2)' : 'none',
            }}>
              <Text size="1.3rem" fw={800} c={d ? '#94a3b8' : '#333'}>{d || '·'}</Text>
            </div>
          )
        })}
      </div>
      {/* Keypad */}
      {!solved && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, maxWidth: 200, margin: '0 auto' }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
            <button key={n} type="button" onClick={() => tapKey(n)} style={{
              ...BTN, height: 48, borderRadius: 12,
              background: 'rgba(148,163,184,0.08)',
              border: '1px solid rgba(148,163,184,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Text size="lg" fw={700} c="#94a3b8">{n}</Text>
            </button>
          ))}
          <button type="button" onClick={clear} style={{
            ...BTN, height: 48, borderRadius: 12,
            background: 'rgba(239,68,68,0.06)',
            border: '1px solid rgba(239,68,68,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <RotateCcw size={16} color="#ef4444" />
          </button>
          <div />
          <button type="button" onClick={backspace} style={{
            ...BTN, height: 48, borderRadius: 12,
            background: 'rgba(148,163,184,0.06)',
            border: '1px solid rgba(148,163,184,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Delete size={16} color="#94a3b8" />
          </button>
        </div>
      )}
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🔓 Khóa số đã mở!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 4 — Lock2: Rotating Symbol Rings
// ══════════════════════════════════════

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
  const allUniqueSymbols = [...new Set(symbols)]

  function rotateSlot(slot: number, dir: 1 | -1) {
    if (solved) return
    const cur = sequence[slot]
    const idx = allUniqueSymbols.indexOf(cur)
    let nextIdx: number
    if (idx === -1) nextIdx = dir === 1 ? 0 : allUniqueSymbols.length - 1
    else nextIdx = (idx + dir + allUniqueSymbols.length) % allUniqueSymbols.length
    const next = [...sequence]; next[slot] = allUniqueSymbols[nextIdx]
    sync({ sequence: next, solved: next.every((s, i) => s === symbols[i]) })
  }

  return (
    <Panel title="🔮 Vòng Biểu Tượng" onBack={onBack} solved={solved} accent="#c084fc">
      <Text c="#8b8778" size="xs" mb="sm">Xoay mỗi vòng để đặt đúng biểu tượng. Mỗi người biết 3 vị trí.</Text>
      <div style={{ padding: 10, borderRadius: 10, marginBottom: 12, background: 'rgba(192,132,252,0.06)', border: '1px dashed rgba(192,132,252,0.15)' }}>
        <Text size="xs" c="#c084fc" fw={600} mb={2}>📜 Bạn biết:</Text>
        <Group gap={8}>{mySymbols.map(({ pos, sym }) => <div key={pos} style={{ textAlign: 'center' }}><Text size="xs" c="#555">#{pos + 1}</Text><Text size="lg">{sym}</Text></div>)}</Group>
      </div>
      {/* Ring dials */}
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
        {sequence.map((sym, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <Text size="xs" c="#555" fw={600}>{i + 1}</Text>
            {!solved && (
              <button type="button" onClick={() => rotateSlot(i, -1)} style={{
                ...BTN, width: 44, height: 24, borderRadius: '10px 10px 0 0',
                background: 'rgba(192,132,252,0.08)', border: '1px solid rgba(192,132,252,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <ArrowUp size={12} color="#c084fc" />
              </button>
            )}
            <div style={{
              width: 48, height: 48, borderRadius: 24,
              background: sym ? 'rgba(192,132,252,0.12)' : 'rgba(255,255,255,0.03)',
              border: `2px solid ${sym ? 'rgba(192,132,252,0.4)' : 'rgba(255,255,255,0.1)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: sym ? '0 0 8px rgba(192,132,252,0.15)' : 'none',
            }}>
              <Text size="1.3rem">{sym || '·'}</Text>
            </div>
            {!solved && (
              <button type="button" onClick={() => rotateSlot(i, 1)} style={{
                ...BTN, width: 44, height: 24, borderRadius: '0 0 10px 10px',
                background: 'rgba(192,132,252,0.08)', border: '1px solid rgba(192,132,252,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <ArrowDown size={12} color="#c084fc" />
              </button>
            )}
          </div>
        ))}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">🔓 Biểu tượng khớp!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 4 — Clock: Interactive Face
// ══════════════════════════════════════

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
    <Panel title="🕐 Đồng Hồ" onBack={onBack} solved={solved} accent="#f472b6">
      <Text c="#8b8778" size="xs" mb="sm">A xoay kim giờ, B xoay kim phút. Mỗi người biết mục tiêu cho kim đồng đội.</Text>
      <div style={{ padding: 10, borderRadius: 10, marginBottom: 12, background: 'rgba(244,114,182,0.06)', border: '1px dashed rgba(244,114,182,0.15)' }}>
        <Text size="xs" c="#f472b6" fw={600}>📜 Nói cho đồng đội:</Text>
        <Text size="xs" c="#8b8778" mt={2}>{role === 'A' ? `Kim phút chỉ số ${minLabel}` : `Kim giờ chỉ số ${tH}`}</Text>
      </div>
      {/* Clock face */}
      <div style={{ position: 'relative', width: 200, height: 200, margin: '0 auto' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(20,18,30,0.9)', border: '2px solid rgba(244,114,182,0.25)' }} />
        {Array.from({ length: 12 }, (_, i) => {
          const n = i + 1; const a = (n * 30 - 90) * Math.PI / 180; const r = 76
          const x = 100 + Math.cos(a) * r; const y = 100 + Math.sin(a) * r
          const active = (role === 'A' && hour === n) || (role === 'B' && minute === (n * 5 === 60 ? 0 : n * 5))
          return (
            <button key={n} type="button" onClick={() => tapNum(n)} style={{
              ...BTN, position: 'absolute', left: x - 14, top: y - 14, width: 28, height: 28, borderRadius: 14,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: active ? 'rgba(244,114,182,0.25)' : 'transparent',
              border: '1px solid rgba(244,114,182,0.15)',
              boxShadow: active ? '0 0 10px rgba(244,114,182,0.3)' : 'none',
            }}><Text size="xs" fw={600} c="#f472b6">{n}</Text></button>
          )
        })}
        {hour > 0 && <div style={{ position: 'absolute', left: 100, top: 100, width: 45, height: 4, borderRadius: 2, background: '#ef4444', transformOrigin: '0 50%', transform: `rotate(${hAngle}deg)`, transition: 'transform 0.3s', zIndex: 2 }} />}
        {(minute > 0 || hour > 0) && <div style={{ position: 'absolute', left: 100, top: 100, width: 62, height: 3, borderRadius: 2, background: '#3b82f6', transformOrigin: '0 50%', transform: `rotate(${mAngle}deg)`, transition: 'transform 0.3s', zIndex: 3 }} />}
        <div style={{ position: 'absolute', left: 96, top: 96, width: 8, height: 8, borderRadius: 4, background: '#f472b6', zIndex: 4 }} />
      </div>
      <Group justify="center" gap="md" mt="sm">
        <Group gap={3}><div style={{ width: 10, height: 3, borderRadius: 2, background: '#ef4444' }} /><Text size="xs" c="#8b8778">Giờ: {hour || '?'}{role === 'A' ? ' (bạn)' : ''}</Text></Group>
        <Group gap={3}><div style={{ width: 10, height: 2, borderRadius: 2, background: '#3b82f6' }} /><Text size="xs" c="#8b8778">Phút: {minute}{role === 'B' ? ' (bạn)' : ''}</Text></Group>
      </Group>
      {solved && <Text c="#4ade80" ta="center" mt="sm" fw={700} size="sm">🔓 Đồng hồ khớp!</Text>}
    </Panel>
  )
}
