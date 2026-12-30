import { useMemo } from 'react'
import type { AllPuzzleParams, Role } from '../types'
import { PATTERN_COLORS, PATTERN_SIZE, PATTERN_TOTAL, PATTERN_COLOR_COUNT } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

const PAT_HEX = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7']

export function ColorPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room5']['colorLock']; state: { solved: boolean; grid: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { target, aVisible, bVisible } = params
  const visible = role === 'A' ? aVisible : bVisible
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, grid: new Array(PATTERN_TOTAL).fill(0) }, onUpdate)
  const solved = !!local.solved
  const grid = padArray(local.grid as number[], PATTERN_TOTAL, 0)
  const visSet = new Set(visible)

  function cycle(i: number) {
    if (solved) return
    const next = [...grid]; next[i] = (next[i] + 1) % PATTERN_COLOR_COUNT
    sync({ grid: next, solved: next.every((v, j) => v === target[j]) })
  }

  const A = '#ff33cc'
  const hints = useMemo(() => generateHints('colorLock', role, params as never), [role, params])
  return (
    <Panel title="Mẫu Hình" icon="🎨" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 40%, #1a0818, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${PATTERN_SIZE}, 1fr)`, gap: 7, maxWidth: PATTERN_SIZE * 62, margin: '0 auto' }}>
        {grid.map((v, i) => {
          const canSee = visSet.has(i)
          const hex = PAT_HEX[v % PAT_HEX.length]
          const targetHex = canSee ? PAT_HEX[target[i] % PAT_HEX.length] : null
          const isCorrect = canSee && v === target[i]
          return (
            <button key={i} type="button" onClick={() => cycle(i)} style={{
              ...BTN, aspectRatio: '1', borderRadius: 14, position: 'relative',
              background: `radial-gradient(circle at 50% 38%, ${hex}30, ${hex}0d)`,
              border: `2px solid ${hex}70`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 0 10px ${hex}18, inset 0 -3px 8px ${hex}0a`,
              transition: 'all 0.15s',
            }}>
              <div style={{
                width: 24, height: 24, borderRadius: 12,
                background: `radial-gradient(circle at 40% 35%, ${hex}ee, ${hex})`,
                boxShadow: `0 2px 6px ${hex}40`,
              }} />
              {canSee && (
                <div style={{
                  position: 'absolute', top: 3, right: 3, width: 10, height: 10, borderRadius: 5,
                  background: targetHex!, border: '1px solid rgba(255,255,255,0.3)',
                  boxShadow: isCorrect ? `0 0 6px ${targetHex}80` : 'none',
                }} />
              )}
              {isCorrect && <span style={{ position: 'absolute', bottom: 2, right: 4, fontSize: 8, color: '#4ade80' }}>✓</span>}
            </button>
          )
        })}
      </div>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap' }}>
        {PATTERN_COLORS.map((sym, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <div style={{ width: 10, height: 10, borderRadius: 5, background: PAT_HEX[i], boxShadow: `0 0 4px ${PAT_HEX[i]}40` }} />
            <span style={{ fontSize: 9, color: '#555' }}>{sym}</span>
          </div>
        ))}
      </div>
      {solved && <SuccessBar text="🎨 Mẫu hình khớp!" />}
    </Panel>
  )
}
