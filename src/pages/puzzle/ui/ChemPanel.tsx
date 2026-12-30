import { useState, useMemo } from 'react'
import { RotateCcw, FlaskConical } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { CHEM_GRID_SIZE, CHEM_GRID_TOTAL, CHEM_COMPOUNDS } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, ProgressBar, SuccessBar } from './shared'
import { HintButton } from './HintSystem'
import { HologramFrame, CornerBrackets, DiagnosticRow, StatusIndicator, EnergyBar } from './effects'

const ELEM_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#06b6d4', '#f97316', '#ec4899']
const ELEM_SYMS = ['H₂', 'O₂', 'N₂', 'C', 'Fe', 'Na', 'Cl', 'S']

export function ChemPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room7']['chem']
  state: { solved: boolean; selected: number[]; completed: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { grid, compounds, targets } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(
    state || { solved: false, selected: [], completed: [] },
    onUpdate,
  )
  const solved = !!local.solved
  const selected = (local.selected ?? []) as number[]
  const completed = (local.completed ?? []) as number[]
  const [reaction, setReaction] = useState<string | null>(null)
  const [wrongFlash, setWrongFlash] = useState(false)

  const hints = useMemo(() => [
    { text: 'Chọn các ô chứa nguyên tố đúng để tạo hợp chất', delay: 15 },
    { text: 'Mỗi hợp chất cần 2-3 nguyên tố kết hợp', delay: 20 },
    { text: 'Đồng đội có công thức khác bạn — hãy chat!', delay: 25 },
  ], [])

  function tapCell(i: number) {
    if (solved) return
    let next: number[]
    if (selected.includes(i)) {
      next = selected.filter(s => s !== i)
    } else {
      if (selected.length >= 3) return
      next = [...selected, i]
    }
    sync({ selected: next })
  }

  function tryMix() {
    if (solved || selected.length < 2) return
    const selectedElements = selected.map(i => grid[i]).sort((a, b) => a - b)

    for (let ci = 0; ci < compounds.length; ci++) {
      if (completed.includes(ci)) continue
      const target = targets[ci]
      const targetElements = target.map(i => grid[i]).sort((a, b) => a - b)
      if (selectedElements.length === targetElements.length &&
          selectedElements.every((e, j) => e === targetElements[j])) {
        const newCompleted = [...completed, ci]
        const allDone = newCompleted.length === compounds.length
        setReaction(`${compounds[ci].icon} ${compounds[ci].name} (${compounds[ci].formula})`)
        setTimeout(() => setReaction(null), 2000)
        sync({ selected: [], completed: newCompleted, solved: allDone })
        return
      }
    }

    setWrongFlash(true)
    setTimeout(() => { setWrongFlash(false); sync({ selected: [] }) }, 800)
  }

  const A = '#22c55e'
  return (
    <Panel title="Phòng Hóa Chất" icon="🧪" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 30% 40%, #081a0a, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />

      <ProgressBar current={completed.length} total={compounds.length} accent={A} />

      {/* Compound status */}
      <HologramFrame color={A}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 9, color: A, fontWeight: 700, letterSpacing: 1 }}>HỢP CHẤT</span>
          <StatusIndicator active={!solved} label={wrongFlash ? 'LỖI' : 'SẴN SÀNG'} color={wrongFlash ? '#ef4444' : A} />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {compounds.map((c, i) => {
            const done = completed.includes(i)
            return (
              <div key={i} style={{
                padding: '4px 8px', borderRadius: 6,
                background: done ? 'rgba(74,222,128,0.1)' : 'rgba(255,255,255,0.02)',
                border: `1px solid ${done ? 'rgba(74,222,128,0.3)' : 'rgba(255,255,255,0.05)'}`,
                display: 'flex', alignItems: 'center', gap: 4,
              }}>
                <span style={{ fontSize: 14 }}>{c.icon}</span>
                <div>
                  <span style={{ display: 'block', fontSize: 9, color: done ? '#4ade80' : '#888', fontWeight: 600 }}>{c.name}</span>
                  <span style={{ fontSize: 8, color: '#555', fontFamily: 'monospace' }}>{c.formula}</span>
                </div>
                {done && <span style={{ fontSize: 8, color: '#4ade80' }}>✓</span>}
              </div>
            )
          })}
        </div>
      </HologramFrame>

      {/* Reaction notification */}
      {reaction && (
        <div style={{
          padding: '8px 12px', borderRadius: 10, marginTop: 6, marginBottom: 6,
          background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.25)',
          textAlign: 'center', animation: 'pp-pop 0.3s ease-out',
        }}>
          <span style={{ color: '#4ade80', fontSize: 12, fontWeight: 700 }}>⚗️ Phản ứng thành công: {reaction}</span>
        </div>
      )}

      {wrongFlash && (
        <div style={{
          padding: '6px 10px', borderRadius: 8, marginTop: 6, marginBottom: 6,
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
          textAlign: 'center',
        }}>
          <span style={{ color: '#ef4444', fontSize: 11 }}>⚠ Không tạo được hợp chất từ tổ hợp này</span>
        </div>
      )}

      {/* Element grid */}
      <div style={{
        position: 'relative', background: 'rgba(0,15,5,0.4)', borderRadius: 14, padding: 10,
        border: `1px solid ${A}15`, marginTop: 6,
      }}>
        <CornerBrackets color={A} size={10} thickness={1.5} offset={3} />
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${CHEM_GRID_SIZE}, 1fr)`, gap: 6 }}>
          {grid.map((elemIdx, i) => {
            const isSelected = selected.includes(i)
            const color = ELEM_COLORS[elemIdx % ELEM_COLORS.length]
            return (
              <button key={i} type="button" onClick={() => tapCell(i)} style={{
                ...BTN, aspectRatio: '1', borderRadius: 12, position: 'relative',
                background: isSelected
                  ? `radial-gradient(circle, ${color}25, ${color}0a)`
                  : 'rgba(0,0,0,0.3)',
                border: `2px solid ${isSelected ? color : 'rgba(255,255,255,0.06)'}`,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1,
                boxShadow: isSelected ? `0 0 12px ${color}25` : 'none',
                transition: 'all 0.15s',
                transform: isSelected ? 'scale(1.05)' : 'scale(1)',
              }}>
                <div style={{
                  width: 24, height: 24, borderRadius: 12,
                  background: `radial-gradient(circle at 40% 35%, ${color}50, ${color}20)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 2px 6px ${color}30`,
                }}>
                  <span style={{ fontSize: 9, fontWeight: 800, color, fontFamily: 'monospace' }}>
                    {ELEM_SYMS[elemIdx]}
                  </span>
                </div>
                {isSelected && (
                  <div style={{
                    position: 'absolute', top: -3, right: -3,
                    width: 14, height: 14, borderRadius: 7,
                    background: color, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: `0 0 4px ${color}60`,
                  }}>
                    <span style={{ fontSize: 8, color: '#000', fontWeight: 800 }}>{selected.indexOf(i) + 1}</span>
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Controls */}
      {!solved && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 10 }}>
          <button type="button" onClick={() => sync({ selected: [] })} disabled={selected.length === 0} style={{
            ...BTN, padding: '8px 16px', borderRadius: 10,
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex', alignItems: 'center', gap: 4,
            opacity: selected.length === 0 ? 0.3 : 1,
          }}>
            <RotateCcw size={12} color="#666" />
            <span style={{ fontSize: 11, color: '#666' }}>Bỏ chọn</span>
          </button>
          <button type="button" onClick={tryMix} disabled={selected.length < 2} style={{
            ...BTN, padding: '8px 20px', borderRadius: 10,
            background: selected.length >= 2 ? `${A}12` : 'rgba(255,255,255,0.02)',
            border: `1.5px solid ${selected.length >= 2 ? `${A}40` : 'rgba(255,255,255,0.06)'}`,
            display: 'flex', alignItems: 'center', gap: 4,
            opacity: selected.length < 2 ? 0.3 : 1,
            boxShadow: selected.length >= 2 ? `0 0 10px ${A}10` : 'none',
          }}>
            <FlaskConical size={14} color={selected.length >= 2 ? A : '#555'} />
            <span style={{ fontSize: 12, color: selected.length >= 2 ? A : '#555', fontWeight: 700 }}>Trộn!</span>
          </button>
        </div>
      )}

      {/* Element legend */}
      <div style={{ display: 'flex', gap: 4, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap' }}>
        {ELEM_SYMS.map((sym, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <div style={{ width: 8, height: 8, borderRadius: 4, background: ELEM_COLORS[i], boxShadow: `0 0 3px ${ELEM_COLORS[i]}40` }} />
            <span style={{ fontSize: 8, color: '#555' }}>{sym}</span>
          </div>
        ))}
      </div>

      {solved && <SuccessBar text="🧪 Tất cả hợp chất đã được tổng hợp!" />}
    </Panel>
  )
}
