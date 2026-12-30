import { useMemo } from 'react'
import { RotateCcw } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { DIFF_SIZE, DIFF_COUNT } from '../types'
import { useLocalState, BTN, Panel, ClueBox, ProgressBar, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

export function CargoPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room5']['cargo']; state: { solved: boolean; marked: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { gridA, gridB, diffs } = params
  const myGrid = role === 'A' ? gridA : gridB
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, marked: [] }, onUpdate)
  const solved = !!local.solved
  const marked = (local.marked ?? []) as number[]

  function tap(i: number) {
    if (solved) return
    let next: number[]
    if (marked.includes(i)) { next = marked.filter(m => m !== i) }
    else { if (marked.length >= DIFF_COUNT) return; next = [...marked, i] }
    const ok = next.length === DIFF_COUNT && diffs.every(d => next.includes(d)) && next.every(n => diffs.includes(n))
    sync({ marked: next, solved: ok })
  }

  const A = '#66ff33'
  const hints = useMemo(() => generateHints('cargo', role, params as never), [role, params])
  return (
    <Panel title="Tìm Khác Biệt" icon="👁️" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 50%, #0a1a08, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <ProgressBar current={marked.length} total={DIFF_COUNT} accent={A} />
      <div style={{
        position: 'relative', maxWidth: DIFF_SIZE * 65, margin: '0 auto',
        background: 'rgba(0,15,5,0.4)', borderRadius: 12, padding: 12,
        border: `1px solid ${A}18`,
      }}>
        <div style={{ position: 'absolute', top: 3, left: 3, width: 12, height: 12, borderTop: `2px solid ${A}40`, borderLeft: `2px solid ${A}40` }} />
        <div style={{ position: 'absolute', top: 3, right: 3, width: 12, height: 12, borderTop: `2px solid ${A}40`, borderRight: `2px solid ${A}40` }} />
        <div style={{ position: 'absolute', bottom: 3, left: 3, width: 12, height: 12, borderBottom: `2px solid ${A}40`, borderLeft: `2px solid ${A}40` }} />
        <div style={{ position: 'absolute', bottom: 3, right: 3, width: 12, height: 12, borderBottom: `2px solid ${A}40`, borderRight: `2px solid ${A}40` }} />
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${DIFF_SIZE}, 1fr)`, gap: 6, position: 'relative' }}>
          {myGrid.map((item, i) => {
            const isMarked = marked.includes(i)
            return (
              <button key={i} type="button" onClick={() => tap(i)} style={{
                ...BTN, aspectRatio: '1', borderRadius: 12, position: 'relative',
                background: isMarked ? `${A}12` : 'rgba(255,255,255,0.02)',
                border: `2px solid ${isMarked ? `${A}55` : 'rgba(255,255,255,0.06)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: isMarked ? `0 0 12px ${A}18` : 'none',
                transition: 'all 0.15s',
              }}>
                <span style={{ fontSize: 24 }}>{item}</span>
                {isMarked && (
                  <div style={{
                    position: 'absolute', inset: -2, borderRadius: 12, pointerEvents: 'none',
                    border: `2px solid ${A}80`,
                    animation: 'pp-pulse 2s ease-in-out infinite',
                  }} />
                )}
              </button>
            )
          })}
        </div>
      </div>
      {!solved && marked.length > 0 && (
        <div style={{ textAlign: 'center', marginTop: 6 }}>
          <button type="button" onClick={() => sync({ marked: [], solved: false })} style={{
            ...BTN, padding: '4px 12px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
          }}><RotateCcw size={12} color="#555" /></button>
        </div>
      )}
      {solved && <SuccessBar text={`👁️ Tìm đúng ${DIFF_COUNT} khác biệt!`} />}
    </Panel>
  )
}
