import { useState, useMemo } from 'react'
import type { AllPuzzleParams, Role } from '../types'
import { ORDER_COUNT } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

export function LaunchPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room6']['launch']; state: { solved: boolean; order: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { items, correct } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const defaultOrder = Array.from({ length: ORDER_COUNT }, (_, i) => i)
  const [local, sync] = useLocalState(state || { solved: false, order: [...defaultOrder] }, onUpdate)
  const solved = !!local.solved
  const order = padArray(local.order as number[], ORDER_COUNT, 0)
  const [selIdx, setSelIdx] = useState<number | null>(null)

  function tap(idx: number) {
    if (solved) return
    if (selIdx === null) { setSelIdx(idx) }
    else {
      if (selIdx === idx) { setSelIdx(null); return }
      const next = [...order]
      ;[next[selIdx], next[idx]] = [next[idx], next[selIdx]]
      sync({ order: next, solved: next.every((v, i) => correct[v] === i) })
      setSelIdx(null)
    }
  }

  const A = '#3399ff'
  const hints = useMemo(() => generateHints('launch', role, params as never), [role, params])
  return (
    <Panel title="Thứ Tự Phóng" icon="📋" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 80%, #081225, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <div style={{ position: 'relative', maxWidth: 240, margin: '0 auto', paddingLeft: 28 }}>
        <div style={{ position: 'absolute', left: 13, top: 6, bottom: 6, width: 2, background: `${A}18`, borderRadius: 1 }} />
        {order.map((itemIdx, i) => {
          const selected = selIdx === i
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: i < ORDER_COUNT - 1 ? 4 : 0, position: 'relative' }}>
              <div style={{
                position: 'absolute', left: -20, width: 10, height: 10, borderRadius: 5,
                background: selected ? A : `${A}25`,
                border: `2px solid ${selected ? A : `${A}40`}`,
                boxShadow: selected ? `0 0 8px ${A}50` : 'none', transition: 'all 0.15s',
              }} />
              <span style={{ fontSize: 9, color: `${A}70`, fontFamily: 'monospace', fontWeight: 700, width: 18 }}>{i + 1}.</span>
              <button type="button" onClick={() => tap(i)} style={{
                ...BTN, flex: 1, padding: '7px 10px', borderRadius: 10,
                background: selected ? `${A}15` : 'rgba(255,255,255,0.02)',
                border: `2px solid ${selected ? A : 'rgba(255,255,255,0.06)'}`,
                boxShadow: selected ? `0 0 10px ${A}18` : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                transition: 'all 0.15s',
              }}>
                <span style={{ fontSize: 20 }}>{items[itemIdx]}</span>
              </button>
            </div>
          )
        })}
      </div>
      {solved && <SuccessBar text="📋 Thứ tự chính xác!" />}
    </Panel>
  )
}
