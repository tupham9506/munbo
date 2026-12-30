import { useMemo } from 'react'
import { RotateCcw } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { PAIR_COUNT } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, ProgressBar, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

const PAIR_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#06b6d4']

export function TankPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room2']['tank']; state: { solved: boolean; conn: number[]; sel: number }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { left, right, matches } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, conn: new Array(PAIR_COUNT).fill(9), sel: 9 }, onUpdate)
  const solved = !!local.solved
  const conn = padArray(local.conn as number[], PAIR_COUNT, 9)
  const sel = (local.sel ?? 9) as number

  function tapLeft(i: number) { if (!solved) sync({ sel: sel === i ? 9 : i }) }
  function tapRight(j: number) {
    if (solved || sel === 9) return
    const next = [...conn]
    for (let k = 0; k < PAIR_COUNT; k++) { if (next[k] === j) next[k] = 9 }
    next[sel] = j
    sync({ conn: next, sel: 9, solved: next.every((v, k) => v === matches[k]) })
  }
  function clearAll() { sync({ conn: new Array(PAIR_COUNT).fill(9), sel: 9, solved: false }) }

  const A = '#ff3366'
  const hints = useMemo(() => generateHints('tank', role, params as never), [role, params])
  return (
    <Panel title="Nối Đôi" icon="🔗" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 30% 50%, #1a0a10, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <ProgressBar current={conn.filter(v => v !== 9).length} total={PAIR_COUNT} accent={A} />
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, maxWidth: 130 }}>
          {left.map((item, i) => {
            const connected = conn[i] !== 9
            const selected = sel === i
            const color = connected ? PAIR_COLORS[conn[i] % PAIR_COLORS.length] : A
            return (
              <button key={i} type="button" onClick={() => tapLeft(i)} style={{
                ...BTN, padding: '7px 8px', borderRadius: 10, textAlign: 'left' as const,
                background: selected ? `${A}18` : connected ? `${color}0a` : 'rgba(255,255,255,0.02)',
                border: `2px solid ${selected ? A : connected ? `${color}50` : 'rgba(255,255,255,0.06)'}`,
                boxShadow: selected ? `0 0 10px ${A}20` : 'none',
                position: 'relative', overflow: 'hidden', transition: 'all 0.15s',
              }}>
                {connected && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: color }} />}
                <span style={{ fontSize: 11, color: connected ? color : selected ? A : '#777', fontWeight: 600, paddingLeft: connected ? 6 : 0 }}>{item}</span>
              </button>
            )
          })}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center', paddingTop: 6 }}>
          {Array.from({ length: PAIR_COUNT }, (_, i) => {
            const connected = conn[i] !== 9
            const color = connected ? PAIR_COLORS[conn[i] % PAIR_COLORS.length] : '#222'
            return (
              <div key={i} style={{ width: 14, height: 23, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {connected
                  ? <div style={{ width: 10, height: 2, background: color, boxShadow: `0 0 6px ${color}60`, borderRadius: 1 }} />
                  : <div style={{ width: 5, height: 5, borderRadius: 3, border: '1px solid rgba(255,255,255,0.08)' }} />
                }
              </div>
            )
          })}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, maxWidth: 130 }}>
          {right.map((item, j) => {
            const usedBy = conn.indexOf(j)
            const connected = usedBy !== -1
            const color = connected ? PAIR_COLORS[j % PAIR_COLORS.length] : A
            return (
              <button key={j} type="button" onClick={() => tapRight(j)} style={{
                ...BTN, padding: '7px 8px', borderRadius: 10, textAlign: 'left' as const,
                background: connected ? `${color}0a` : sel !== 9 ? `${A}06` : 'rgba(255,255,255,0.02)',
                border: `2px solid ${connected ? `${color}50` : sel !== 9 ? `${A}18` : 'rgba(255,255,255,0.06)'}`,
                position: 'relative', overflow: 'hidden', transition: 'all 0.15s',
              }}>
                {connected && <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 3, background: color }} />}
                <span style={{ fontSize: 11, color: connected ? color : '#777', fontWeight: 600, paddingRight: connected ? 6 : 0 }}>{item}</span>
              </button>
            )
          })}
        </div>
      </div>
      {!solved && conn.some(v => v !== 9) && (
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <button type="button" onClick={clearAll} style={{
            ...BTN, padding: '5px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>
            <RotateCcw size={12} color="#555" />
            <span style={{ fontSize: 11, color: '#555' }}>Xóa hết</span>
          </button>
        </div>
      )}
      {solved && <SuccessBar text="🔗 Nối đúng tất cả!" />}
    </Panel>
  )
}
