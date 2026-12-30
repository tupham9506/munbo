import { useState, useMemo, useCallback } from 'react'
import { RotateCcw, Zap, CheckCircle } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { WIRE_COUNT } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, ProgressBar, SuccessBar } from './shared'
import { HintButton } from './HintSystem'
import { HologramFrame, DiagnosticRow, StatusIndicator, CornerBrackets, EnergyBar } from './effects'

const WIRE_HEX = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#e5e5e5']

export function WirePanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room7']['wires']
  state: { solved: boolean; conn: number[]; selL: number }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { connections, nodeLabelsL, nodeLabelsR, wireColors } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(
    state || { solved: false, conn: new Array(WIRE_COUNT).fill(-1), selL: -1 },
    onUpdate,
  )
  const solved = !!local.solved
  const conn = padArray(local.conn as number[], WIRE_COUNT, -1)
  const selL = (local.selL ?? -1) as number
  const [testResult, setTestResult] = useState<null | 'pass' | 'fail'>(null)
  const [testedWires, setTestedWires] = useState<boolean[]>(new Array(WIRE_COUNT).fill(false))

  const hints = useMemo(() => [
    { text: 'Mỗi nút bên trái nối với đúng 1 nút bên phải', delay: 15 },
    { text: 'Chọn nút trái, rồi chọn nút phải để nối dây', delay: 10 },
    { text: 'Mỗi người biết vị trí 1 nửa số dây. Chat để ghép!', delay: 25 },
  ], [])

  const connectedCount = conn.filter(v => v !== -1).length

  function tapLeft(i: number) {
    if (solved) return
    sync({ selL: selL === i ? -1 : i })
  }

  function tapRight(j: number) {
    if (solved || selL === -1) return
    const next = [...conn]
    for (let k = 0; k < WIRE_COUNT; k++) { if (next[k] === j) next[k] = -1 }
    next[selL] = j
    const allDone = next.every(v => v !== -1) && next.every((v, k) => v === connections[k])
    sync({ conn: next, selL: -1, solved: allDone })
  }

  function testWire(i: number) {
    if (conn[i] === -1) return
    const isCorrect = conn[i] === connections[i]
    const newTested = [...testedWires]
    newTested[i] = true
    setTestedWires(newTested)
    setTestResult(isCorrect ? 'pass' : 'fail')
    setTimeout(() => setTestResult(null), 1500)
  }

  function clearAll() {
    sync({ conn: new Array(WIRE_COUNT).fill(-1), selL: -1, solved: false })
    setTestedWires(new Array(WIRE_COUNT).fill(false))
  }

  const A = '#eab308'
  return (
    <Panel title="Nối Dây Dẫn" icon="🔌" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 60% 30%, #1a1808, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />

      <ProgressBar current={connectedCount} total={WIRE_COUNT} accent={A} />

      {/* Test result */}
      {testResult && (
        <div style={{
          padding: '6px 10px', borderRadius: 8, marginBottom: 6,
          background: testResult === 'pass' ? 'rgba(74,222,128,0.08)' : 'rgba(239,68,68,0.08)',
          border: `1px solid ${testResult === 'pass' ? 'rgba(74,222,128,0.2)' : 'rgba(239,68,68,0.2)'}`,
          textAlign: 'center', animation: 'pp-pop 0.3s ease-out',
        }}>
          <span style={{ color: testResult === 'pass' ? '#4ade80' : '#ef4444', fontSize: 11, fontWeight: 600 }}>
            {testResult === 'pass' ? '✓ Dây nối đúng!' : '✕ Dây nối sai!'}
          </span>
        </div>
      )}

      {/* Wire status panel */}
      <HologramFrame color={A}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 9, color: A, fontWeight: 700, letterSpacing: 1 }}>BẢNG NỐI DÂY</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <StatusIndicator active={!solved} label="WIRING" color={A} />
            <EnergyBar segments={WIRE_COUNT} activeSegments={connectedCount} color={A} width={60} />
          </div>
        </div>

        {/* Wire diagram */}
        <div style={{ position: 'relative', padding: '8px 0' }}>
          {/* SVG wires */}
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} viewBox="0 0 300 240" preserveAspectRatio="none">
            {conn.map((rightIdx, leftIdx) => {
              if (rightIdx === -1) return null
              const y1 = 20 + leftIdx * (200 / (WIRE_COUNT - 1))
              const y2 = 20 + rightIdx * (200 / (WIRE_COUNT - 1))
              const isCorrect = rightIdx === connections[leftIdx]
              const color = WIRE_HEX[leftIdx % WIRE_HEX.length]
              return (
                <path
                  key={`w${leftIdx}`}
                  d={`M 70 ${y1} C 150 ${y1}, 150 ${y2}, 230 ${y2}`}
                  fill="none" stroke={color} strokeWidth={2.5}
                  opacity={testedWires[leftIdx] ? (isCorrect ? 0.9 : 0.3) : 0.6}
                  strokeDasharray={testedWires[leftIdx] && !isCorrect ? '4 4' : 'none'}
                />
              )
            })}
          </svg>

          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
            {/* Left nodes */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, zIndex: 1 }}>
              {nodeLabelsL.map((label, i) => {
                const isSelected = selL === i
                const isConnected = conn[i] !== -1
                const color = WIRE_HEX[i % WIRE_HEX.length]
                return (
                  <button key={i} type="button" onClick={() => tapLeft(i)} style={{
                    ...BTN, padding: '6px 10px', borderRadius: 8, minWidth: 70,
                    background: isSelected ? `${color}20` : isConnected ? `${color}08` : 'rgba(0,0,0,0.3)',
                    border: `2px solid ${isSelected ? color : isConnected ? `${color}40` : 'rgba(255,255,255,0.08)'}`,
                    boxShadow: isSelected ? `0 0 10px ${color}25` : 'none',
                    display: 'flex', alignItems: 'center', gap: 4, transition: 'all 0.15s',
                  }}>
                    <span style={{ fontSize: 12 }}>{wireColors[i]}</span>
                    <span style={{ fontSize: 10, color: isSelected ? color : isConnected ? `${color}cc` : '#666', fontWeight: 600, fontFamily: 'monospace' }}>
                      {label}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Center */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={16} color={`${A}40`} />
            </div>

            {/* Right nodes */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, zIndex: 1 }}>
              {nodeLabelsR.map((label, j) => {
                const usedBy = conn.indexOf(j)
                const isConnected = usedBy !== -1
                const color = isConnected ? WIRE_HEX[usedBy % WIRE_HEX.length] : A
                return (
                  <button key={j} type="button" onClick={() => tapRight(j)} style={{
                    ...BTN, padding: '6px 10px', borderRadius: 8, minWidth: 70,
                    background: isConnected ? `${color}08` : selL !== -1 ? `${A}06` : 'rgba(0,0,0,0.3)',
                    border: `2px solid ${isConnected ? `${color}40` : selL !== -1 ? `${A}20` : 'rgba(255,255,255,0.08)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4,
                    transition: 'all 0.15s',
                  }}>
                    <span style={{ fontSize: 10, color: isConnected ? `${color}cc` : '#666', fontWeight: 600, fontFamily: 'monospace' }}>
                      {label}
                    </span>
                    {isConnected && <span style={{ fontSize: 12 }}>{wireColors[usedBy]}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Test buttons */}
        {!solved && connectedCount > 0 && (
          <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {conn.map((rightIdx, leftIdx) => {
              if (rightIdx === -1) return null
              const tested = testedWires[leftIdx]
              const isCorrect = tested && rightIdx === connections[leftIdx]
              return (
                <button key={leftIdx} type="button" onClick={() => testWire(leftIdx)} style={{
                  ...BTN, padding: '3px 8px', borderRadius: 6,
                  background: tested ? (isCorrect ? 'rgba(74,222,128,0.08)' : 'rgba(239,68,68,0.08)') : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${tested ? (isCorrect ? 'rgba(74,222,128,0.2)' : 'rgba(239,68,68,0.2)') : 'rgba(255,255,255,0.06)'}`,
                  display: 'flex', alignItems: 'center', gap: 3,
                }}>
                  <span style={{ fontSize: 10 }}>{wireColors[leftIdx]}</span>
                  <span style={{ fontSize: 8, color: tested ? (isCorrect ? '#4ade80' : '#ef4444') : '#555' }}>
                    {tested ? (isCorrect ? '✓' : '✕') : 'test'}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </HologramFrame>

      {/* Controls */}
      {!solved && connectedCount > 0 && (
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <button type="button" onClick={clearAll} style={{
            ...BTN, padding: '5px 14px', borderRadius: 8,
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>
            <RotateCcw size={12} color="#555" />
            <span style={{ fontSize: 11, color: '#555' }}>Xóa hết</span>
          </button>
        </div>
      )}

      {solved && <SuccessBar text="🔌 Hệ thống dây dẫn đã nối đúng hoàn toàn!" />}
    </Panel>
  )
}
