import { useMemo } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { canMoveMaze, MAZE_SIZE, MAZE_TOTAL } from '../types'
import { useLocalState, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

export function CoordsPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room4']['coords']; state: { solved: boolean; pos: number }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { hWalls, vWalls } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, pos: 0 }, onUpdate)
  const solved = !!local.solved
  const pos = (local.pos ?? 0) as number
  const myWallType = role === 'A' ? 'h' : 'v'
  const endCell = MAZE_TOTAL - 1

  function move(dir: string) {
    if (solved) return
    const [can, newPos] = canMoveMaze(pos, dir, hWalls, vWalls, MAZE_SIZE)
    if (!can) return
    sync({ pos: newPos, solved: newPos === endCell })
  }

  const CS = Math.min(36, Math.floor(260 / MAZE_SIZE))
  const A = '#33ccff'
  const hints = useMemo(() => generateHints('coords', role, params as never), [role, params])
  return (
    <Panel title="Mê Cung" icon="🏃" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 40%, #081520, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <div style={{
        position: 'relative', width: CS * MAZE_SIZE + 2, height: CS * MAZE_SIZE + 2, margin: '0 auto',
        background: 'rgba(0,15,25,0.5)', border: `2px solid ${A}25`, borderRadius: 6,
        boxShadow: `0 0 20px ${A}08`,
      }}>
        {Array.from({ length: MAZE_TOTAL }, (_, i) => {
          const r = Math.floor(i / MAZE_SIZE), c = i % MAZE_SIZE
          return (
            <div key={i} style={{
              position: 'absolute', left: c * CS, top: r * CS, width: CS, height: CS,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {i === pos && (
                <div style={{
                  width: 14, height: 14, borderRadius: 7, background: A,
                  boxShadow: `0 0 12px ${A}, 0 0 4px ${A}`,
                  transition: 'all 0.15s',
                }} />
              )}
              {i === 0 && i !== pos && <span style={{ fontSize: 9, opacity: 0.4 }}>🚶</span>}
              {i === endCell && (
                <div style={{
                  width: 18, height: 18, borderRadius: 9,
                  background: 'rgba(74,222,128,0.12)', border: '2px solid rgba(74,222,128,0.35)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  animation: 'pp-pulse 2s ease-in-out infinite',
                }}><span style={{ fontSize: 8 }}>🚪</span></div>
              )}
            </div>
          )
        })}
        {hWalls.map((w, i) => {
          if (!w) return null
          const r = Math.floor(i / MAZE_SIZE), c = i % MAZE_SIZE
          const vis = myWallType === 'h'
          return <div key={`h${i}`} style={{
            position: 'absolute', left: c * CS, top: (r + 1) * CS - 1,
            width: CS, height: vis ? 3 : 1,
            background: vis ? A : 'rgba(255,255,255,0.04)',
            boxShadow: vis ? `0 0 6px ${A}50` : 'none', borderRadius: 1,
          }} />
        })}
        {vWalls.map((w, i) => {
          if (!w) return null
          const r = Math.floor(i / (MAZE_SIZE - 1)), c = i % (MAZE_SIZE - 1)
          const vis = myWallType === 'v'
          return <div key={`v${i}`} style={{
            position: 'absolute', left: (c + 1) * CS - 1, top: r * CS,
            width: vis ? 3 : 1, height: CS,
            background: vis ? A : 'rgba(255,255,255,0.04)',
            boxShadow: vis ? `0 0 6px ${A}50` : 'none', borderRadius: 1,
          }} />
        })}
      </div>
      {!solved && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 46px)', gap: 4, margin: '10px auto 0', justifyContent: 'center' }}>
          {(['', 'up', '', 'left', '', 'right', '', 'down', ''] as const).map((dir, i) => {
            if (!dir) return <div key={i} />
            const Icon = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight }[dir]
            return (
              <button key={i} type="button" onClick={() => move(dir)} style={{
                ...BTN, height: 42, borderRadius: 10,
                background: `radial-gradient(circle, ${A}12, ${A}05)`,
                border: `1.5px solid ${A}25`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 0 6px ${A}08`,
              }}><Icon size={16} color={A} /></button>
            )
          })}
        </div>
      )}
      {solved && <SuccessBar text="🏃 Vượt mê cung!" />}
    </Panel>
  )
}
