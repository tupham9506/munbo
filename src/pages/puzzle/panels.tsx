import { useState, useEffect, useRef } from 'react'
import { ActionIcon, Badge, Group, Slider, Text } from '@mantine/core'
import { ArrowDown, ArrowUp, ChevronLeft, Minus, Plus, RotateCcw } from 'lucide-react'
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

// ── Shared ──

function Panel({ title, onBack, solved, accent, children }: { title: string; onBack: () => void; solved?: boolean; accent?: string; children: React.ReactNode }) {
  const c = accent || '#00d4ff'
  return (
    <div style={{ padding: '12px 12px 0' }}>
      <div style={{ background: 'rgba(8,12,20,0.97)', border: `1px solid ${c}22`, borderRadius: 20, padding: '16px 16px 20px', backdropFilter: 'blur(20px)' }}>
        <Group justify="space-between" mb="sm">
          <Group gap={6}>
            <ActionIcon variant="subtle" onClick={onBack} color="cyan" size="sm"><ChevronLeft size={16} /></ActionIcon>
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

function ClueList({ clues, accent }: { clues: string[]; accent: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
      {clues.map((c, i) => (
        <div key={i} style={{ padding: '6px 10px', borderRadius: 8, background: `${accent}0a`, border: `1px solid ${accent}1a` }}>
          <Text size="xs" c={accent} fw={600}>{c}</Text>
        </div>
      ))}
    </div>
  )
}

// ══════════════════════════════════════
//  Room 1 — Star Map: 5x5 Grid Tap
// ══════════════════════════════════════

export function StarmapPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room1']['starmap']; state: { solved: boolean; cells: boolean[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { positions, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, cells: new Array(25).fill(false) }, onUpdate)
  const solved = !!local.solved
  const cells = padArray(local.cells as boolean[], 25, false)
  const myClues = role === 'A' ? aClues : bClues

  function toggle(idx: number) {
    if (solved) return
    const next = [...cells]; next[idx] = !next[idx]
    const on = next.filter(Boolean).length
    const ok = on === 5 && positions.every((col, row) => next[row * 5 + col])
    sync({ cells: next, solved: ok })
  }

  return (
    <Panel title="⭐ Bản Đồ Sao" onBack={onBack} solved={solved} accent="#00d4ff">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#00d4ff" />
      <Text c="#445" size="xs" mb="xs" ta="center">Đặt đúng 5 sao: mỗi hàng 1, mỗi cột 1</Text>
      <div style={{ display: 'grid', gridTemplateColumns: '20px repeat(5, 1fr)', gap: 4, maxWidth: 280, margin: '0 auto' }}>
        <div />
        {[1, 2, 3, 4, 5].map(c => <Text key={c} size="xs" c="#445" ta="center" fw={600}>{c}</Text>)}
        {Array.from({ length: 25 }, (_, i) => {
          const isOn = cells[i]
          return [
            i % 5 === 0 && <Text key={`r${i / 5}`} size="xs" c="#445" fw={600} style={{ display: 'flex', alignItems: 'center' }}>{Math.floor(i / 5) + 1}</Text>,
            <button key={i} type="button" onClick={() => toggle(i)} style={{
              ...BTN, aspectRatio: '1', borderRadius: 6,
              background: isOn ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.02)',
              border: `2px solid ${isOn ? 'rgba(0,212,255,0.5)' : 'rgba(255,255,255,0.06)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: isOn ? '0 0 10px rgba(0,212,255,0.3)' : 'none',
            }}>
              {isOn && <Text size="sm">⭐</Text>}
            </button>,
          ]
        })}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🗺️ Tọa độ xác nhận!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 1 — Frequency: Horizontal Sliders
// ══════════════════════════════════════

export function FreqPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room1']['freq']; state: { solved: boolean; values: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { values: target, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, values: [1, 1, 1, 1] }, onUpdate)
  const solved = !!local.solved
  const values = padArray(local.values as number[], 4, 1)
  const myClues = role === 'A' ? aClues : bClues
  const isMine = (i: number) => role === 'A' ? i < 2 : i >= 2

  function set(i: number, v: number) {
    if (solved || !isMine(i)) return
    const next = [...values]; next[i] = v
    sync({ values: next, solved: next.every((n, j) => n === target[j]) })
  }

  return (
    <Panel title="📻 Tần Số" onBack={onBack} solved={solved} accent="#ff6b35">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#ff6b35" />
      {values.map((v, i) => {
        const mine = isMine(i)
        return (
          <div key={i} style={{ padding: '8px 12px', borderRadius: 10, marginBottom: 6, background: mine ? 'rgba(255,107,53,0.06)' : 'rgba(255,255,255,0.02)', border: `1px solid ${mine ? 'rgba(255,107,53,0.15)' : 'rgba(255,255,255,0.04)'}` }}>
            <Group justify="space-between" mb={4}>
              <Text size="xs" fw={600} c={mine ? '#ff6b35' : '#445'}>F{i + 1} {mine ? '(bạn)' : '(đồng đội)'}</Text>
              <Text size="xs" fw={700} c="#ff6b35" style={{ fontFamily: 'monospace' }}>{v}</Text>
            </Group>
            {mine ? <Slider value={v} onChange={n => set(i, n)} min={1} max={8} step={1} disabled={solved} color="orange" marks={[{ value: 1 }, { value: 4 }, { value: 8 }]} styles={{ track: { background: 'rgba(255,255,255,0.08)' } }} />
              : <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)', position: 'relative' }}><div style={{ position: 'absolute', left: `${((v - 1) / 7) * 100}%`, top: -4, width: 12, height: 12, borderRadius: 6, background: '#ff6b35', transform: 'translateX(-50%)' }} /></div>}
          </div>
        )
      })}
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">📡 Tần số đã khớp!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 2 — Switches: Binary Toggles
// ══════════════════════════════════════

export function SwitchPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room2']['switches']; state: { solved: boolean; switches: boolean[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { pattern, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, switches: new Array(6).fill(false) }, onUpdate)
  const solved = !!local.solved
  const sw = padArray(local.switches as boolean[], 6, false)
  const myClues = role === 'A' ? aClues : bClues

  function toggle(i: number) {
    if (solved) return
    const next = [...sw]; next[i] = !next[i]
    sync({ switches: next, solved: next.every((v, j) => v === pattern[j]) })
  }

  return (
    <Panel title="🫧 Công Tắc Oxy" onBack={onBack} solved={solved} accent="#00ff88">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#00ff88" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, maxWidth: 260, margin: '0 auto' }}>
        {sw.map((on, i) => (
          <button key={i} type="button" onClick={() => toggle(i)} style={{
            ...BTN, height: 72, borderRadius: 14,
            background: on ? 'rgba(0,255,136,0.15)' : 'rgba(255,255,255,0.03)',
            border: `2px solid ${on ? 'rgba(0,255,136,0.4)' : 'rgba(255,255,255,0.08)'}`,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
            boxShadow: on ? '0 0 15px rgba(0,255,136,0.2)' : 'none',
          }}>
            <div style={{ width: 20, height: 20, borderRadius: 10, background: on ? '#00ff88' : '#333', transition: 'all 0.2s', boxShadow: on ? '0 0 8px #00ff88' : 'none' }} />
            <Text size="xs" fw={700} c={on ? '#00ff88' : '#555'}>S{i + 1}</Text>
            <Text size="10px" c={on ? '#00ff88' : '#444'}>{on ? 'BẬT' : 'TẮT'}</Text>
          </button>
        ))}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🫧 Oxy ổn định!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 2 — Tank: Vertical Level Bars
// ══════════════════════════════════════

export function TankPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room2']['tank']; state: { solved: boolean; levels: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { levels: target, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, levels: [1, 1, 1, 1] }, onUpdate)
  const solved = !!local.solved
  const levels = padArray(local.levels as number[], 4, 1)
  const myClues = role === 'A' ? aClues : bClues
  const TANK_C = ['#ef4444', '#3b82f6', '#22c55e', '#eab308']

  function adj(i: number, dir: 1 | -1) {
    if (solved) return
    const next = [...levels]; next[i] = Math.max(1, Math.min(9, next[i] + dir))
    sync({ levels: next, solved: next.every((v, j) => v === target[j]) })
  }

  return (
    <Panel title="🧪 Bể Phản Ứng" onBack={onBack} solved={solved} accent="#ff3366">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#ff3366" />
      <div style={{ display: 'flex', gap: 16, justifyContent: 'center', alignItems: 'flex-end', height: 160, marginBottom: 8 }}>
        {levels.map((lv, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <button type="button" onClick={() => adj(i, 1)} style={{ ...BTN, width: 36, height: 24, borderRadius: '8px 8px 0 0', background: `${TANK_C[i]}15`, border: `1px solid ${TANK_C[i]}40`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Plus size={12} color={TANK_C[i]} />
            </button>
            <div style={{ width: 44, height: 100, borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: `1px solid ${TANK_C[i]}30`, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${(lv / 9) * 100}%`, background: `${TANK_C[i]}40`, transition: 'height 0.2s', borderRadius: '0 0 5px 5px' }} />
              <Text size="sm" fw={800} c={TANK_C[i]} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }}>{lv}</Text>
            </div>
            <button type="button" onClick={() => adj(i, -1)} style={{ ...BTN, width: 36, height: 24, borderRadius: '0 0 8px 8px', background: `${TANK_C[i]}15`, border: `1px solid ${TANK_C[i]}40`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Minus size={12} color={TANK_C[i]} />
            </button>
            <Text size="xs" c="#445" fw={600}>Bể {i + 1}</Text>
          </div>
        ))}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🧪 Phản ứng ổn định!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 3 — Reactor: 4x4 Grid Placement
// ══════════════════════════════════════

export function ReactorPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room3']['reactor']; state: { solved: boolean; cells: boolean[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { positions, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, cells: new Array(16).fill(false) }, onUpdate)
  const solved = !!local.solved
  const cells = padArray(local.cells as boolean[], 16, false)
  const myClues = role === 'A' ? aClues : bClues

  function toggle(idx: number) {
    if (solved) return
    const next = [...cells]; next[idx] = !next[idx]
    const on = next.filter(Boolean).length
    const ok = on === 4 && positions.every((col, row) => next[row * 4 + col])
    sync({ cells: next, solved: ok })
  }

  return (
    <Panel title="⚡ Lõi Năng Lượng" onBack={onBack} solved={solved} accent="#ffcc00">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#ffcc00" />
      <Text c="#445" size="xs" mb="xs" ta="center">Đặt 4 lõi: mỗi hàng 1, mỗi cột 1</Text>
      <div style={{ display: 'grid', gridTemplateColumns: '20px repeat(4, 1fr)', gap: 5, maxWidth: 220, margin: '0 auto' }}>
        <div />
        {[1, 2, 3, 4].map(c => <Text key={c} size="xs" c="#445" ta="center" fw={600}>{c}</Text>)}
        {Array.from({ length: 16 }, (_, i) => {
          const isOn = cells[i]
          return [
            i % 4 === 0 && <Text key={`r${i / 4}`} size="xs" c="#445" fw={600} style={{ display: 'flex', alignItems: 'center' }}>{Math.floor(i / 4) + 1}</Text>,
            <button key={i} type="button" onClick={() => toggle(i)} style={{
              ...BTN, aspectRatio: '1', borderRadius: 8,
              background: isOn ? 'rgba(255,204,0,0.3)' : 'rgba(255,255,255,0.02)',
              border: `2px solid ${isOn ? 'rgba(255,204,0,0.5)' : 'rgba(255,255,255,0.06)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: isOn ? '0 0 12px rgba(255,204,0,0.3)' : 'none',
            }}>
              {isOn && <Text size="lg">⚡</Text>}
            </button>,
          ]
        })}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">⚡ Lõi hoạt động!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 3 — Wave: Circular Knobs
// ══════════════════════════════════════

export function WavePanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room3']['wave']; state: { solved: boolean; freqs: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { freqs: target, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, freqs: [1, 1, 1, 1] }, onUpdate)
  const solved = !!local.solved
  const freqs = padArray(local.freqs as number[], 4, 1)
  const myClues = role === 'A' ? aClues : bClues
  const isMine = (i: number) => role === 'A' ? i < 2 : i >= 2
  const KNOB_C = ['#9933ff', '#cc66ff', '#ff66cc', '#ff3399']

  function adj(i: number, dir: 1 | -1) {
    if (solved || !isMine(i)) return
    const next = [...freqs]; next[i] = Math.max(1, Math.min(12, next[i] + dir))
    sync({ freqs: next, solved: next.every((v, j) => v === target[j]) })
  }

  return (
    <Panel title="🌊 Sóng Cộng Hưởng" onBack={onBack} solved={solved} accent="#9933ff">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#9933ff" />
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        {freqs.map((f, i) => {
          const mine = isMine(i)
          const angle = ((f - 1) / 11) * 270 - 135
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, opacity: mine ? 1 : 0.5 }}>
              <Text size="xs" c={KNOB_C[i]} fw={600}>W{i + 1} {mine ? '(bạn)' : ''}</Text>
              <div style={{ width: 60, height: 60, borderRadius: 30, background: 'rgba(153,51,255,0.08)', border: `2px solid ${mine ? KNOB_C[i] : '#333'}`, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 4, height: 20, background: KNOB_C[i], borderRadius: 2, transformOrigin: '50% 100%', transform: `rotate(${angle}deg)`, position: 'absolute', top: 8 }} />
                <Text size="lg" fw={800} c={KNOB_C[i]} style={{ marginTop: 10 }}>{f}</Text>
              </div>
              {mine && !solved && (
                <Group gap={4}>
                  <button type="button" onClick={() => adj(i, -1)} style={{ ...BTN, width: 28, height: 28, borderRadius: 14, background: 'rgba(153,51,255,0.1)', border: '1px solid rgba(153,51,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Minus size={12} color="#9933ff" /></button>
                  <button type="button" onClick={() => adj(i, 1)} style={{ ...BTN, width: 28, height: 28, borderRadius: 14, background: 'rgba(153,51,255,0.1)', border: '1px solid rgba(153,51,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Plus size={12} color="#9933ff" /></button>
                </Group>
              )}
            </div>
          )
        })}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🌊 Sóng đồng bộ!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 4 — Coords: Number Pairs +/-
// ══════════════════════════════════════

export function CoordsPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room4']['coords']; state: { solved: boolean; values: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { values: target, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, values: [1, 1, 1, 1, 1, 1] }, onUpdate)
  const solved = !!local.solved
  const values = padArray(local.values as number[], 6, 1)
  const myClues = role === 'A' ? aClues : bClues
  const isMine = (i: number) => role === 'A' ? i % 2 === 0 : i % 2 === 1

  function adj(i: number, dir: 1 | -1) {
    if (solved || !isMine(i)) return
    const next = [...values]; next[i] = Math.max(1, Math.min(9, next[i] + dir))
    sync({ values: next, solved: next.every((v, j) => v === target[j]) })
  }

  const labels = ['X₁', 'Y₁', 'X₂', 'Y₂', 'X₃', 'Y₃']

  return (
    <Panel title="📍 Tọa Độ SOS" onBack={onBack} solved={solved} accent="#33ccff">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#33ccff" />
      <Text c="#445" size="xs" mb="xs" ta="center">{role === 'A' ? 'Bạn chỉnh X (cột lẻ)' : 'Bạn chỉnh Y (cột chẵn)'}</Text>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, maxWidth: 280, margin: '0 auto' }}>
        {[0, 1, 2].map(pair => (
          <div key={pair} style={{ padding: 8, borderRadius: 12, background: 'rgba(51,204,255,0.04)', border: '1px solid rgba(51,204,255,0.1)' }}>
            <Text size="xs" c="#33ccff" fw={600} ta="center" mb={4}>Điểm {pair + 1}</Text>
            {[0, 1].map(sub => {
              const idx = pair * 2 + sub
              const mine = isMine(idx)
              return (
                <div key={sub} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginBottom: 4 }}>
                  <Text size="xs" c={mine ? '#33ccff' : '#445'} fw={600} style={{ width: 20 }}>{labels[idx]}</Text>
                  {mine && !solved && <button type="button" onClick={() => adj(idx, -1)} style={{ ...BTN, width: 22, height: 22, borderRadius: 11, background: 'rgba(51,204,255,0.1)', border: '1px solid rgba(51,204,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Minus size={10} color="#33ccff" /></button>}
                  <div style={{ width: 28, height: 28, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', background: mine ? 'rgba(51,204,255,0.12)' : 'rgba(255,255,255,0.03)', border: `1px solid ${mine ? 'rgba(51,204,255,0.3)' : 'rgba(255,255,255,0.06)'}` }}>
                    <Text size="sm" fw={700} c={mine ? '#33ccff' : '#445'}>{values[idx]}</Text>
                  </div>
                  {mine && !solved && <button type="button" onClick={() => adj(idx, 1)} style={{ ...BTN, width: 22, height: 22, borderRadius: 11, background: 'rgba(51,204,255,0.1)', border: '1px solid rgba(51,204,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Plus size={10} color="#33ccff" /></button>}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">📍 SOS đã gửi!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 4 — Dish: Angle Pickers
// ══════════════════════════════════════

const ANGLE_OPTS = Array.from({ length: 12 }, (_, i) => i * 30)

export function DishPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room4']['dish']; state: { solved: boolean; angles: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { angles: target, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, angles: [0, 0, 0] }, onUpdate)
  const solved = !!local.solved
  const angles = padArray(local.angles as number[], 3, 0)
  const myClues = role === 'A' ? aClues : bClues
  const isMine = (i: number) => role === 'A' ? i < 2 : i >= 1

  function rotate(i: number, dir: 1 | -1) {
    if (solved || !isMine(i)) return
    const cur = ANGLE_OPTS.indexOf(angles[i])
    const next = [...angles]; next[i] = ANGLE_OPTS[(cur + dir + 12) % 12]
    sync({ angles: next, solved: next.every((v, j) => v === target[j]) })
  }

  return (
    <Panel title="📡 Chảo Vệ Tinh" onBack={onBack} solved={solved} accent="#ff9933">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#ff9933" />
      <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
        {angles.map((a, i) => {
          const mine = isMine(i)
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, opacity: mine ? 1 : 0.5 }}>
              <Text size="xs" c="#ff9933" fw={600}>Chảo {i + 1}</Text>
              <div style={{ width: 72, height: 72, borderRadius: 36, background: 'rgba(255,153,51,0.06)', border: `2px solid ${mine ? '#ff9933' : '#333'}`, position: 'relative' }}>
                {/* Compass marks */}
                {[0, 90, 180, 270].map(m => {
                  const rad = (m - 90) * Math.PI / 180
                  return <div key={m} style={{ position: 'absolute', left: 34 + Math.cos(rad) * 30, top: 34 + Math.sin(rad) * 30, width: 4, height: 4, borderRadius: 2, background: 'rgba(255,153,51,0.3)' }} />
                })}
                {/* Arrow */}
                <div style={{ position: 'absolute', left: 34, top: 34, width: 28, height: 3, background: '#ff9933', borderRadius: 2, transformOrigin: '2px 50%', transform: `rotate(${a - 90}deg)`, transition: 'transform 0.2s' }} />
                <div style={{ position: 'absolute', left: 32, top: 32, width: 8, height: 8, borderRadius: 4, background: '#ff9933' }} />
              </div>
              <Text size="sm" fw={700} c="#ff9933" style={{ fontFamily: 'monospace' }}>{a}°</Text>
              {mine && !solved && (
                <Group gap={4}>
                  <button type="button" onClick={() => rotate(i, -1)} style={{ ...BTN, width: 28, height: 28, borderRadius: 14, background: 'rgba(255,153,51,0.1)', border: '1px solid rgba(255,153,51,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowDown size={12} color="#ff9933" /></button>
                  <button type="button" onClick={() => rotate(i, 1)} style={{ ...BTN, width: 28, height: 28, borderRadius: 14, background: 'rgba(255,153,51,0.1)', border: '1px solid rgba(255,153,51,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowUp size={12} color="#ff9933" /></button>
                </Group>
              )}
            </div>
          )
        })}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">📡 Tín hiệu bắt được!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 5 — Cargo: Weight Entry
// ══════════════════════════════════════

export function CargoPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room5']['cargo']; state: { solved: boolean; weights: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { weights: target, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, weights: [1, 1, 1, 1, 1] }, onUpdate)
  const solved = !!local.solved
  const weights = padArray(local.weights as number[], 5, 1)
  const myClues = role === 'A' ? aClues : bClues

  function adj(i: number, dir: 1 | -1) {
    if (solved) return
    const next = [...weights]; next[i] = Math.max(1, Math.min(9, next[i] + dir))
    sync({ weights: next, solved: next.every((v, j) => v === target[j]) })
  }

  const labels = ['A', 'B', 'C', 'D', 'E']

  return (
    <Panel title="📦 Hàng Hóa" onBack={onBack} solved={solved} accent="#66ff33">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#66ff33" />
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        {weights.map((w, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <Text size="xs" c="#66ff33" fw={700}>Thùng {labels[i]}</Text>
            {!solved && <button type="button" onClick={() => adj(i, 1)} style={{ ...BTN, width: 40, height: 24, borderRadius: '8px 8px 0 0', background: 'rgba(102,255,51,0.08)', border: '1px solid rgba(102,255,51,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowUp size={12} color="#66ff33" /></button>}
            <div style={{ width: 48, height: 48, borderRadius: 8, background: 'rgba(102,255,51,0.08)', border: '2px solid rgba(102,255,51,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Text size="xl" fw={800} c="#66ff33">{w}</Text>
            </div>
            {!solved && <button type="button" onClick={() => adj(i, -1)} style={{ ...BTN, width: 40, height: 24, borderRadius: '0 0 8px 8px', background: 'rgba(102,255,51,0.08)', border: '1px solid rgba(102,255,51,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowDown size={12} color="#66ff33" /></button>}
            <Text size="10px" c="#445">{w} kg</Text>
          </div>
        ))}
      </div>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">📦 Hàng hóa đúng!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 5 — Color Lock: Tap to Cycle
// ══════════════════════════════════════

const COLOR_HEX: Record<string, string> = { 'Đỏ': '#ef4444', 'Cam': '#f97316', 'Vàng': '#eab308', 'Lục': '#22c55e', 'Lam': '#3b82f6', 'Tím': '#a855f7' }
const COLOR_LIST = ['Đỏ', 'Cam', 'Vàng', 'Lục', 'Lam', 'Tím']

export function ColorPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room5']['colorLock']; state: { solved: boolean; colors: string[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { colors: target, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, colors: ['Đỏ', 'Đỏ', 'Đỏ', 'Đỏ'] }, onUpdate)
  const solved = !!local.solved
  const colors = padArray(local.colors as string[], 4, 'Đỏ')
  const myClues = role === 'A' ? aClues : bClues

  function cycle(i: number) {
    if (solved) return
    const cur = COLOR_LIST.indexOf(colors[i])
    const next = [...colors]; next[i] = COLOR_LIST[(cur + 1) % 6]
    sync({ colors: next, solved: next.every((v, j) => v === target[j]) })
  }

  return (
    <Panel title="🎨 Khóa Màu" onBack={onBack} solved={solved} accent="#ff33cc">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#ff33cc" />
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        {colors.map((c, i) => {
          const hex = COLOR_HEX[c] || '#888'
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <Text size="xs" c="#ff33cc" fw={600}>Ô {i + 1}</Text>
              <button type="button" onClick={() => cycle(i)} style={{
                ...BTN, width: 56, height: 56, borderRadius: 12,
                background: `${hex}30`, border: `3px solid ${hex}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 0 15px ${hex}40`,
              }}>
                <div style={{ width: 24, height: 24, borderRadius: 12, background: hex, boxShadow: `0 0 8px ${hex}` }} />
              </button>
              <Text size="xs" c={hex} fw={600}>{c}</Text>
            </div>
          )
        })}
      </div>
      <Text c="#445" size="xs" ta="center" mt="sm">Nhấn để đổi màu</Text>
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🎨 Khóa đã mở!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 6 — Launch: Keypad
// ══════════════════════════════════════

export function LaunchPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room6']['launch']; state: { solved: boolean; code: string[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { code: correctCode, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, code: ['', '', '', '', '', ''] }, onUpdate)
  const solved = !!local.solved
  const code = padArray(local.code as string[], 6, '')
  const myClues = role === 'A' ? aClues : bClues

  function tapKey(digit: number) {
    if (solved) return
    const nextSlot = code.findIndex(d => !d)
    if (nextSlot === -1) return
    const next = [...code]; next[nextSlot] = String(digit)
    sync({ code: next, solved: next.join('') === correctCode })
  }

  function clear() {
    if (solved) return
    sync({ code: ['', '', '', '', '', ''], solved: false })
  }

  return (
    <Panel title="🚀 Mã Phóng" onBack={onBack} solved={solved} accent="#3399ff">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}) + manh mối ẩn từ nhật ký:</Text>
      <ClueList clues={myClues} accent="#3399ff" />
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginBottom: 12 }}>
        {code.map((d, i) => {
          const isNext = !d && code.findIndex(x => !x) === i
          return (
            <div key={i} style={{
              width: 40, height: 48, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: d ? 'rgba(51,153,255,0.15)' : 'rgba(255,255,255,0.02)',
              border: `2px solid ${isNext ? 'rgba(51,153,255,0.5)' : d ? 'rgba(51,153,255,0.3)' : 'rgba(255,255,255,0.08)'}`,
            }}>
              <Text size="1.3rem" fw={800} c={d ? '#3399ff' : '#333'}>{d || '·'}</Text>
            </div>
          )
        })}
      </div>
      {!solved && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, maxWidth: 200, margin: '0 auto' }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
            <button key={n} type="button" onClick={() => tapKey(n)} style={{
              ...BTN, height: 44, borderRadius: 12, background: 'rgba(51,153,255,0.08)', border: '1px solid rgba(51,153,255,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}><Text size="lg" fw={700} c="#3399ff">{n}</Text></button>
          ))}
          <button type="button" onClick={clear} style={{
            ...BTN, height: 44, borderRadius: 12, gridColumn: '1 / 4', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          }}>
            <RotateCcw size={14} color="#ef4444" />
            <Text size="xs" c="#ef4444" fw={600}>Xóa</Text>
          </button>
        </div>
      )}
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🚀 Mã phóng chính xác!</Text>}
    </Panel>
  )
}

// ══════════════════════════════════════
//  Room 6 — Ignition: Sequence Buttons
// ══════════════════════════════════════

export function IgnitionPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room6']['ignition']; state: { solved: boolean; pressed: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { symbols, order, aClues, bClues } = params
  const [local, sync] = useLocalState(state || { solved: false, pressed: [] }, onUpdate)
  const solved = !!local.solved
  const pressed = (local.pressed ?? []) as number[]
  const myClues = role === 'A' ? aClues : bClues
  const [wrongFlash, setWrongFlash] = useState(false)

  function tap(btnIdx: number) {
    if (solved || pressed.includes(btnIdx)) return
    const next = [...pressed, btnIdx]
    if (order[next.length - 1] !== btnIdx) {
      setWrongFlash(true)
      setTimeout(() => { setWrongFlash(false); sync({ pressed: [], solved: false }) }, 800)
      return
    }
    sync({ pressed: next, solved: next.length === 5 && next.every((b, i) => b === order[i]) })
  }

  return (
    <Panel title="🔥 Khởi Động" onBack={onBack} solved={solved} accent="#ff3333">
      <Text c="#445" size="xs" mb="sm">Manh mối ({role}):</Text>
      <ClueList clues={myClues} accent="#ff3333" />
      <div style={{ display: 'flex', gap: 4, justifyContent: 'center', marginBottom: 8, minHeight: 32 }}>
        {pressed.map((b, i) => (
          <div key={i} style={{ width: 32, height: 32, borderRadius: 16, background: 'rgba(255,51,51,0.2)', border: '1px solid rgba(255,51,51,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Text size="sm">{symbols[b]}</Text>
          </div>
        ))}
        {pressed.length < 5 && <Text c="#445" size="xs" style={{ alignSelf: 'center' }}>Bước {pressed.length + 1}/5</Text>}
      </div>
      {wrongFlash && <Text size="xs" c="#ef4444" ta="center" fw={600} mb="sm">💥 Sai thứ tự!</Text>}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        {symbols.map((sym, i) => {
          const done = pressed.includes(i)
          return (
            <button key={i} type="button" onClick={() => tap(i)} disabled={solved || done} style={{
              ...BTN, width: 56, height: 56, borderRadius: 28,
              background: done ? 'rgba(74,222,128,0.1)' : wrongFlash ? 'rgba(239,68,68,0.15)' : 'rgba(255,51,51,0.08)',
              border: `3px solid ${done ? 'rgba(74,222,128,0.4)' : 'rgba(255,51,51,0.3)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              opacity: done ? 0.4 : 1,
            }}>
              <Text size="1.5rem">{sym}</Text>
            </button>
          )
        })}
      </div>
      {!solved && pressed.length > 0 && (
        <Group justify="center" mt="sm">
          <ActionIcon variant="subtle" color="gray" size={32} radius="xl" onClick={() => sync({ pressed: [], solved: false })}><RotateCcw size={14} /></ActionIcon>
        </Group>
      )}
      {solved && <Text c="#4ade80" ta="center" mt="md" fw={700} size="sm">🔥 Động cơ khởi động!</Text>}
    </Panel>
  )
}

// ── Secret Popup ──

export function SecretPopup({ secret, role, onBack }: {
  secret: { icon: string; aText: string; bText: string }; role: Role; onBack: () => void
}) {
  const text = role === 'A' ? secret.aText : secret.bText
  return (
    <Panel title={`${secret.icon} Phát hiện!`} onBack={onBack} accent="#d4a853">
      <div style={{ padding: '12px 8px', borderRadius: 12, background: 'rgba(212,168,83,0.08)', border: '1px solid rgba(212,168,83,0.2)' }}>
        <Text c="#e2e0d8" size="sm" fw={600}>{text}</Text>
      </div>
      <Text c="#445" size="xs" mt="sm" ta="center">Manh mối đã thêm vào nhật ký 📓</Text>
    </Panel>
  )
}
