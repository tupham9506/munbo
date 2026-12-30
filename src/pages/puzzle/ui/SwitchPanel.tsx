import { useMemo } from 'react'
import { RotateCcw } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { LO_SIZE, LO_TOTAL } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

export function SwitchPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room2']['switches']; state: { solved: boolean; cells: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { initial } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, cells: [...initial] }, onUpdate)
  const solved = !!local.solved
  const cells = padArray(local.cells as number[], LO_TOTAL, 0)

  function toggle(idx: number) {
    if (solved) return
    const next = [...cells]
    next[idx] ^= 1
    const r = Math.floor(idx / LO_SIZE), c = idx % LO_SIZE
    if (r > 0) next[idx - LO_SIZE] ^= 1
    if (r < LO_SIZE - 1) next[idx + LO_SIZE] ^= 1
    if (c > 0) next[idx - 1] ^= 1
    if (c < LO_SIZE - 1) next[idx + 1] ^= 1
    sync({ cells: next, solved: next.every(v => v === 0) })
  }

  const A = '#00ff88'
  const hints = useMemo(() => generateHints('switches', role, params as never), [role, params])
  return (
    <Panel title="Đèn Liên Kết" icon="💡" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 30% 30%, #081a10, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <div style={{
        display: 'grid', gridTemplateColumns: `repeat(${LO_SIZE}, 1fr)`, gap: 8,
        maxWidth: LO_SIZE * 60, margin: '0 auto', padding: 10,
        background: 'rgba(0,10,5,0.4)', borderRadius: 14, border: `1px solid ${A}15`,
      }}>
        {cells.map((on, i) => (
          <button key={i} type="button" onClick={() => toggle(i)} style={{
            ...BTN, aspectRatio: '1', borderRadius: 12, position: 'relative',
            background: on ? `radial-gradient(circle at 50% 40%, ${A}35, ${A}12)` : 'rgba(0,0,0,0.3)',
            border: `2px solid ${on ? `${A}60` : 'rgba(255,255,255,0.06)'}`,
            boxShadow: on ? `0 0 16px ${A}25, inset 0 -3px 6px ${A}10` : 'inset 0 1px 3px rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
          }}>
            <div style={{
              width: 20, height: 20, borderRadius: 10,
              background: on ? A : '#151515',
              boxShadow: on ? `0 0 10px ${A}, 0 0 3px ${A}` : 'inset 0 1px 3px rgba(0,0,0,0.5)',
              transition: 'all 0.15s',
            }} />
          </button>
        ))}
      </div>
      {!solved && (
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <button type="button" onClick={() => sync({ cells: [...initial], solved: false })} style={{
            ...BTN, padding: '5px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>
            <RotateCcw size={12} color="#555" />
            <span style={{ fontSize: 11, color: '#555' }}>Reset</span>
          </button>
        </div>
      )}
      {solved && <SuccessBar text="💡 Mạch đã tắt hoàn toàn!" />}
    </Panel>
  )
}
