import { useMemo } from 'react'
import type { AllPuzzleParams, Role } from '../types'
import { rotatePipe, PIPE_SIZE, PIPE_TOTAL } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

function PipeTile({ type, size, isPath }: { type: number; size: number; isPath: boolean }) {
  const s = size, h = s / 2, t = 5
  const c = isPath ? '#ffcc00' : '#555'
  const hasT = !!(type & 1), hasR = !!(type & 2), hasB = !!(type & 4), hasL = !!(type & 8)
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      <circle cx={h} cy={h} r={5} fill={c} opacity={0.5} />
      {hasT && <rect x={h - t / 2} y={0} width={t} height={h} fill={c} opacity={0.7} rx={2} />}
      {hasR && <rect x={h} y={h - t / 2} width={h} height={t} fill={c} opacity={0.7} rx={2} />}
      {hasB && <rect x={h - t / 2} y={h} width={t} height={h} fill={c} opacity={0.7} rx={2} />}
      {hasL && <rect x={0} y={h - t / 2} width={h} height={t} fill={c} opacity={0.7} rx={2} />}
      {isPath && (
        <circle cx={h} cy={h} r={3} fill="#ffcc00" opacity={0.3}>
          <animate attributeName="r" values="3;6;3" dur="2s" repeatCount="indefinite" />
        </circle>
      )}
    </svg>
  )
}

export function ReactorPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room3']['reactor']; state: { solved: boolean; rots: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { tiles, scramble, pathCells } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, rots: [...scramble] }, onUpdate)
  const solved = !!local.solved
  const rots = padArray(local.rots as number[], PIPE_TOTAL, 0)
  const pathSet = new Set(pathCells)

  function tap(i: number) {
    if (solved) return
    const next = [...rots]; next[i] = (next[i] + 1) % 4
    sync({ rots: next, solved: pathCells.every(c => next[c] % 4 === 0) })
  }

  const tileSize = PIPE_SIZE <= 4 ? 52 : 44
  const A = '#ffcc00'
  const hints = useMemo(() => generateHints('reactor', role, params as never), [role, params])
  return (
    <Panel title="Nối Ống Dẫn" icon="🔧" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 40%, #1a1508, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <div style={{
          width: 20, height: 44, borderRadius: '10px 0 0 10px',
          background: `${A}15`, border: `1px solid ${A}25`, borderRight: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}><span style={{ fontSize: 10, color: A }}>▶</span></div>
        <div style={{
          display: 'grid', gridTemplateColumns: `repeat(${PIPE_SIZE}, 1fr)`, gap: 3,
          background: 'rgba(0,0,0,0.3)', padding: 6, borderRadius: 10,
          border: `1px solid ${A}15`,
        }}>
          {Array.from({ length: PIPE_TOTAL }, (_, i) => {
            const visual = rotatePipe(tiles[i], rots[i])
            const isPath = pathSet.has(i)
            return (
              <button key={i} type="button" onClick={() => tap(i)} style={{
                ...BTN, width: tileSize, height: tileSize, borderRadius: 8,
                background: isPath ? `${A}08` : 'rgba(255,255,255,0.01)',
                border: `1.5px solid ${isPath ? `${A}25` : 'rgba(255,255,255,0.04)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'border-color 0.15s',
              }}>
                <PipeTile type={visual} size={tileSize - 8} isPath={isPath} />
              </button>
            )
          })}
        </div>
        <div style={{
          width: 20, height: 44, borderRadius: '0 10px 10px 0',
          background: `${A}15`, border: `1px solid ${A}25`, borderLeft: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}><span style={{ fontSize: 10, color: A }}>▶</span></div>
      </div>
      {solved && <SuccessBar text="🔧 Dòng chảy kết nối!" />}
    </Panel>
  )
}
