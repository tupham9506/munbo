import { useState, useMemo, useCallback } from 'react'
import { RotateCcw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { GRAV_SIZE, GRAV_TOTAL, GRAV_MAX_MOVES } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton } from './HintSystem'
import { HologramFrame, DiagnosticRow, StatusIndicator, CornerBrackets, EnergyBar } from './effects'

const GRAV_COLORS = ['#3b82f6', '#ef4444', '#eab308', '#22c55e']

export function GravityPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room8']['gravity']
  state: { solved: boolean; positions: number[]; moves: number; history: string }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { walls, objects } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const initPositions = objects.map(o => o.pos)
  const [local, sync] = useLocalState(
    state || { solved: false, positions: [...initPositions], moves: 0, history: '' },
    onUpdate,
  )
  const solved = !!local.solved
  const positions = padArray(local.positions as number[], objects.length, 0)
  const moves = (local.moves ?? 0) as number
  const historyStr = (local.history ?? '') as string
  const [lastDir, setLastDir] = useState<string | null>(null)

  const hints = useMemo(() => [
    { text: 'Trọng lực kéo TẤT CẢ vật thể cùng hướng', delay: 15 },
    { text: 'Vật thể dừng khi chạm tường hoặc biên', delay: 20 },
    { text: 'Lên kế hoạch trước — tối đa 12 bước!', delay: 25 },
  ], [])

  const wallSet = useMemo(() => new Set(walls.map((w, i) => w ? i : -1).filter(i => i >= 0)), [walls])
  const targetSet = useMemo(() => {
    const m = new Map<number, { icon: string; color: string }>()
    objects.forEach((o, i) => m.set(o.target, { icon: o.icon, color: GRAV_COLORS[i % GRAV_COLORS.length] }))
    return m
  }, [objects])

  const posMap = useMemo(() => {
    const m = new Map<number, { icon: string; color: string; idx: number }>()
    positions.forEach((p, i) => m.set(p, { icon: objects[i].icon, color: GRAV_COLORS[i % GRAV_COLORS.length], idx: i }))
    return m
  }, [positions, objects])

  function applyGravity(dir: 'up' | 'down' | 'left' | 'right') {
    if (solved || moves >= GRAV_MAX_MOVES) return
    setLastDir(dir)

    const newPos = [...positions]
    let changed = false
    const maxIter = GRAV_SIZE

    for (let iter = 0; iter < maxIter; iter++) {
      let moved = false
      for (let oi = 0; oi < newPos.length; oi++) {
        const p = newPos[oi]
        const r = Math.floor(p / GRAV_SIZE), c = p % GRAV_SIZE
        let nr = r, nc = c

        if (dir === 'up') nr = r - 1
        else if (dir === 'down') nr = r + 1
        else if (dir === 'left') nc = c - 1
        else if (dir === 'right') nc = c + 1

        if (nr < 0 || nr >= GRAV_SIZE || nc < 0 || nc >= GRAV_SIZE) continue
        const np = nr * GRAV_SIZE + nc
        if (wallSet.has(np)) continue
        if (newPos.some((op, oj) => oj !== oi && op === np)) continue

        newPos[oi] = np
        moved = true
        changed = true
      }
      if (!moved) break
    }

    if (!changed) return

    const newMoves = moves + 1
    const dirChar = { up: 'U', down: 'D', left: 'L', right: 'R' }[dir]
    const newHistory = historyStr ? `${historyStr},${dirChar}` : dirChar
    const allOnTarget = objects.every((o, i) => newPos[i] === o.target)
    sync({ positions: newPos, moves: newMoves, history: newHistory, solved: allOnTarget })
  }

  function reset() {
    sync({ positions: [...initPositions], moves: 0, history: '', solved: false })
    setLastDir(null)
  }

  const onTarget = objects.filter((o, i) => positions[i] === o.target).length

  const CS = Math.min(44, Math.floor(240 / GRAV_SIZE))
  const A = '#a855f7'
  return (
    <Panel title="Trọng Lực" icon="🌀" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 50%, #150a1a, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />

      {/* Status */}
      <HologramFrame color={A}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <StatusIndicator active={!solved} label="GRAVITY SIM" color={A} />
          <div style={{ display: 'flex', gap: 10 }}>
            <DiagnosticRow label="Bước" value={`${moves}/${GRAV_MAX_MOVES}`} color={moves > GRAV_MAX_MOVES * 0.75 ? '#ef4444' : A} status={moves > GRAV_MAX_MOVES * 0.75 ? 'warn' : undefined} />
            <DiagnosticRow label="Đúng vị trí" value={`${onTarget}/${objects.length}`} color={onTarget === objects.length ? '#4ade80' : A} status={onTarget === objects.length ? 'ok' : undefined} />
          </div>
        </div>
        <div style={{ marginTop: 6 }}>
          <EnergyBar segments={GRAV_MAX_MOVES} activeSegments={GRAV_MAX_MOVES - moves} color={moves > GRAV_MAX_MOVES * 0.75 ? '#ef4444' : A} width={240} />
        </div>
        {historyStr && (
          <div style={{ marginTop: 4 }}>
            <span style={{ fontSize: 8, color: '#555', fontFamily: 'monospace' }}>
              Lịch sử: {historyStr.split(',').map(d =>
                d === 'U' ? '⬆' : d === 'D' ? '⬇' : d === 'L' ? '⬅' : '➡'
              ).join(' ')}
            </span>
          </div>
        )}
      </HologramFrame>

      {/* Grid */}
      <div style={{
        position: 'relative', width: CS * GRAV_SIZE + 2, height: CS * GRAV_SIZE + 2,
        margin: '10px auto', background: 'rgba(0,5,15,0.5)', border: `2px solid ${A}20`,
        borderRadius: 10, boxShadow: `0 0 20px ${A}08`,
      }}>
        <CornerBrackets color={A} size={8} thickness={1.5} offset={2} />
        {Array.from({ length: GRAV_TOTAL }, (_, i) => {
          const r = Math.floor(i / GRAV_SIZE), c = i % GRAV_SIZE
          const isWall = wallSet.has(i)
          const obj = posMap.get(i)
          const target = targetSet.get(i)
          const isOnTarget = obj && target && objects[obj.idx]?.target === i

          return (
            <div key={i} style={{
              position: 'absolute', left: c * CS + 1, top: r * CS + 1,
              width: CS, height: CS,
              background: isWall
                ? 'rgba(255,255,255,0.08)'
                : target
                  ? `${target.color}08`
                  : 'transparent',
              border: isWall ? '1px solid rgba(255,255,255,0.12)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: isWall ? 4 : 0,
            }}>
              {isWall && (
                <div style={{
                  width: CS - 4, height: CS - 4, borderRadius: 3,
                  background: 'rgba(255,255,255,0.05)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <span style={{ fontSize: 10, color: '#444' }}>█</span>
                </div>
              )}

              {!isWall && target && !obj && (
                <div style={{
                  width: CS - 8, height: CS - 8, borderRadius: 6,
                  border: `2px dashed ${target.color}40`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  animation: 'pp-pulse 2s ease-in-out infinite',
                }}>
                  <span style={{ fontSize: 14, opacity: 0.3 }}>{target.icon}</span>
                </div>
              )}

              {obj && (
                <div style={{
                  width: CS - 6, height: CS - 6, borderRadius: 8,
                  background: `radial-gradient(circle, ${obj.color}30, ${obj.color}10)`,
                  border: `2px solid ${isOnTarget ? '#4ade80' : obj.color}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 0 10px ${isOnTarget ? 'rgba(74,222,128,0.3)' : `${obj.color}25`}`,
                  transition: 'all 0.3s',
                }}>
                  <span style={{ fontSize: 18 }}>{obj.icon}</span>
                </div>
              )}
            </div>
          )
        })}

        {/* Gravity direction indicator */}
        {lastDir && (
          <div style={{
            position: 'absolute',
            ...(lastDir === 'up' ? { top: -16, left: '50%', transform: 'translateX(-50%)' } :
              lastDir === 'down' ? { bottom: -16, left: '50%', transform: 'translateX(-50%)' } :
              lastDir === 'left' ? { left: -16, top: '50%', transform: 'translateY(-50%)' } :
              { right: -16, top: '50%', transform: 'translateY(-50%)' }),
          }}>
            <span style={{ fontSize: 12, color: A, opacity: 0.5 }}>
              {lastDir === 'up' ? '⬆' : lastDir === 'down' ? '⬇' : lastDir === 'left' ? '⬅' : '➡'}
            </span>
          </div>
        )}
      </div>

      {/* D-pad */}
      {!solved && moves < GRAV_MAX_MOVES && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 50px)', gap: 4, margin: '0 auto', justifyContent: 'center' }}>
          {(['', 'up', '', 'left', 'reset', 'right', '', 'down', ''] as const).map((dir, i) => {
            if (!dir) return <div key={i} />
            if (dir === 'reset') {
              return (
                <button key={i} type="button" onClick={reset} style={{
                  ...BTN, height: 46, borderRadius: 12,
                  background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <RotateCcw size={14} color="#666" />
                </button>
              )
            }
            const Icon = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight }[dir]
            return (
              <button key={i} type="button" onClick={() => applyGravity(dir as 'up' | 'down' | 'left' | 'right')} style={{
                ...BTN, height: 46, borderRadius: 12,
                background: `radial-gradient(circle, ${A}12, ${A}05)`,
                border: `1.5px solid ${A}25`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 0 6px ${A}08`,
              }}>
                <Icon size={18} color={A} />
              </button>
            )
          })}
        </div>
      )}

      {moves >= GRAV_MAX_MOVES && !solved && (
        <div style={{
          padding: '8px 12px', borderRadius: 10, marginTop: 6,
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
          textAlign: 'center',
        }}>
          <span style={{ color: '#ef4444', fontSize: 12 }}>Hết bước! </span>
          <button type="button" onClick={reset} style={{
            ...BTN, display: 'inline', color: A, fontSize: 12, fontWeight: 600, textDecoration: 'underline',
          }}>Thử lại</button>
        </div>
      )}

      {/* Object legend */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8 }}>
        {objects.map((o, i) => {
          const isOnTarget = positions[i] === o.target
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <span style={{ fontSize: 14 }}>{o.icon}</span>
              <span style={{ fontSize: 9, color: isOnTarget ? '#4ade80' : '#555' }}>
                → [{Math.floor(o.target / GRAV_SIZE) + 1},{o.target % GRAV_SIZE + 1}]
                {isOnTarget && ' ✓'}
              </span>
            </div>
          )
        })}
      </div>

      {solved && <SuccessBar text="🌀 Trọng lực đã hiệu chỉnh — Vật thể đúng vị trí!" />}
    </Panel>
  )
}
