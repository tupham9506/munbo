import { useState, useMemo } from 'react'
import { RotateCcw, RotateCw, Clock } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { CLOCK_COUNT, CLOCK_POSITIONS } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton } from './HintSystem'
import { HologramFrame, DiagnosticRow, StatusIndicator, EnergyBar } from './effects'

const CLOCK_ICONS = ['🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚', '🕛']
const CLOCK_NAMES_VN = ['1 giờ', '2 giờ', '3 giờ', '4 giờ', '5 giờ', '6 giờ', '7 giờ', '8 giờ', '9 giờ', '10 giờ', '11 giờ', '12 giờ']

function ClockFace({ value, target, size, accent, canRotateCW, canRotateCCW, onRotateCW, onRotateCCW, name, showTarget }: {
  value: number; target: number; size: number; accent: string
  canRotateCW: boolean; canRotateCCW: boolean
  onRotateCW: () => void; onRotateCCW: () => void
  name: string; showTarget: boolean
}) {
  const angle = (value / CLOCK_POSITIONS) * 360 - 90
  const targetAngle = (target / CLOCK_POSITIONS) * 360 - 90
  const r = size * 0.35
  const cx = size / 2, cy = size / 2
  const isCorrect = value === target

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <span style={{ fontSize: 9, color: accent, fontWeight: 700, letterSpacing: 0.5 }}>{name}</span>
      <div style={{ position: 'relative' }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Clock face */}
          <circle cx={cx} cy={cy} r={r + 8} fill="rgba(0,0,0,0.3)" stroke={`${accent}25`} strokeWidth={2} />
          {/* Hour marks */}
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * 360 - 90
            const rad = a * Math.PI / 180
            const inner = r + 2
            const outer = r + 6
            return (
              <line key={i}
                x1={cx + inner * Math.cos(rad)} y1={cy + inner * Math.sin(rad)}
                x2={cx + outer * Math.cos(rad)} y2={cy + outer * Math.sin(rad)}
                stroke={`${accent}30`} strokeWidth={i % 3 === 0 ? 2 : 1}
              />
            )
          })}
          {/* Target hand (ghost) */}
          {showTarget && !isCorrect && (
            <line
              x1={cx} y1={cy}
              x2={cx + r * 0.6 * Math.cos(targetAngle * Math.PI / 180)}
              y2={cy + r * 0.6 * Math.sin(targetAngle * Math.PI / 180)}
              stroke="#4ade8030" strokeWidth={3} strokeLinecap="round"
              strokeDasharray="3 3"
            />
          )}
          {/* Current hand */}
          <line
            x1={cx} y1={cy}
            x2={cx + r * 0.7 * Math.cos(angle * Math.PI / 180)}
            y2={cy + r * 0.7 * Math.sin(angle * Math.PI / 180)}
            stroke={accent} strokeWidth={3} strokeLinecap="round"
          />
          {/* Center dot */}
          <circle cx={cx} cy={cy} r={3} fill={accent} />
        </svg>
      </div>

      {/* Controls — always shown, no individual correct/wrong feedback */}
      <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" onClick={onRotateCCW} disabled={!canRotateCCW} style={{
            ...BTN, width: 28, height: 28, borderRadius: 14,
            background: canRotateCCW ? `${accent}10` : 'rgba(255,255,255,0.02)',
            border: `1.5px solid ${canRotateCCW ? `${accent}30` : 'rgba(255,255,255,0.05)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            opacity: canRotateCCW ? 1 : 0.2,
          }}>
            <RotateCcw size={10} color={canRotateCCW ? accent : '#555'} />
          </button>
          <button type="button" onClick={onRotateCW} disabled={!canRotateCW} style={{
            ...BTN, width: 28, height: 28, borderRadius: 14,
            background: canRotateCW ? `${accent}10` : 'rgba(255,255,255,0.02)',
            border: `1.5px solid ${canRotateCW ? `${accent}30` : 'rgba(255,255,255,0.05)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            opacity: canRotateCW ? 1 : 0.2,
          }}>
            <RotateCw size={10} color={canRotateCW ? accent : '#555'} />
          </button>
        </div>
    </div>
  )
}

export function ClockPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room8']['clocks']
  state: { solved: boolean; values: number[]; totalMoves: number }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { targets, initials, clockNames } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(
    state || { solved: false, values: [...initials], totalMoves: 0 },
    onUpdate,
  )
  const solved = !!local.solved
  const values = padArray(local.values as number[], CLOCK_COUNT, 0)
  const totalMoves = (local.totalMoves ?? 0) as number

  const hints = useMemo(() => [
    { text: 'Người A chỉ xoay được THUẬN chiều kim đồng hồ', delay: 10 },
    { text: 'Người B chỉ xoay được NGƯỢC chiều kim đồng hồ', delay: 10 },
    { text: 'Phải phối hợp — đôi khi A xoay thừa, B phải xoay lùi!', delay: 25 },
  ], [])

  const canRotateCW = role === 'A'
  const canRotateCCW = role === 'B'

  function rotateCW(i: number) {
    if (solved || !canRotateCW) return
    const next = [...values]
    next[i] = (next[i] + 1) % CLOCK_POSITIONS
    const allCorrect = next.every((v, j) => v === targets[j])
    sync({ values: next, totalMoves: totalMoves + 1, solved: allCorrect })
  }

  function rotateCCW(i: number) {
    if (solved || !canRotateCCW) return
    const next = [...values]
    next[i] = (next[i] - 1 + CLOCK_POSITIONS) % CLOCK_POSITIONS
    const allCorrect = next.every((v, j) => v === targets[j])
    sync({ values: next, totalMoves: totalMoves + 1, solved: allCorrect })
  }

  function resetAll() {
    sync({ values: [...initials], totalMoves: 0, solved: false })
  }

  const correctCount = values.filter((v, i) => v === targets[i]).length
  const clockSize = CLOCK_COUNT <= 3 ? 90 : CLOCK_COUNT <= 5 ? 70 : 60

  const myTargetIndices = useMemo(() => {
    const indices: number[] = []
    for (let i = 0; i < CLOCK_COUNT; i++) {
      if (i % 2 === (role === 'A' ? 0 : 1)) indices.push(i)
    }
    return new Set(indices)
  }, [role])

  const A = '#06b6d4'
  return (
    <Panel title="Đồng Hồ Thời Gian" icon="🕐" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 60%, #081520, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />

      {/* Role indicator */}
      <div style={{
        padding: '6px 12px', borderRadius: 8, marginBottom: 8,
        background: `${A}08`, border: `1px solid ${A}15`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {canRotateCW && <RotateCw size={12} color={A} />}
          {canRotateCCW && <RotateCcw size={12} color={A} />}
          <span style={{ fontSize: 10, color: A, fontWeight: 700 }}>
            Bạn xoay {canRotateCW ? 'THUẬN' : 'NGƯỢC'} chiều kim đồng hồ
          </span>
        </div>
      </div>

      {/* Status — minimal, no correct count */}
      <HologramFrame color={A}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <StatusIndicator active={!solved} label="TIME SYNC" color={A} />
          <DiagnosticRow label="Lượt" value={`${totalMoves}`} color={A} />
        </div>
      </HologramFrame>

      {/* Clocks */}
      <div style={{
        display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap',
        padding: 10, marginTop: 6,
        background: 'rgba(0,10,20,0.3)', borderRadius: 14,
        border: `1px solid ${A}10`,
      }}>
        {values.map((v, i) => (
          <ClockFace
            key={i}
            value={v}
            target={targets[i]}
            size={clockSize}
            accent={A}
            canRotateCW={canRotateCW}
            canRotateCCW={canRotateCCW}
            onRotateCW={() => rotateCW(i)}
            onRotateCCW={() => rotateCCW(i)}
            name={clockNames[i]}
            showTarget={myTargetIndices.has(i)}
          />
        ))}
      </div>

      {/* Info */}
      {!solved && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, padding: '0 4px' }}>
          <span style={{ fontSize: 9, color: '#444', fontFamily: 'monospace' }}>
            {role === 'A' ? '⟳ THUẬN' : '⟲ NGƯỢC'} | Mục tiêu: đồng bộ tất cả
          </span>
          <button type="button" onClick={resetAll} style={{
            ...BTN, padding: '3px 8px', borderRadius: 6,
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', gap: 3,
          }}>
            <RotateCcw size={10} color="#555" />
            <span style={{ fontSize: 9, color: '#555' }}>Reset</span>
          </button>
        </div>
      )}

      {solved && <SuccessBar text="🕐 Đồng hồ đã đồng bộ — Thời gian được hiệu chỉnh!" />}
    </Panel>
  )
}
