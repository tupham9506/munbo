import { useState, useMemo, useEffect, useRef } from 'react'
import { RotateCcw } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { SIMON_STEPS, SIMON_BUTTONS } from '../types'
import { useLocalState, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'
import { HologramFrame, WaveformDisplay, DiagnosticRow, StatusIndicator, EnergyBar, FlickerText } from './effects'

const SIMON_HEX = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#e5e5e5']
const SIMON_EMOJI = ['🔴', '🔵', '🟢', '🟡', '🟣', '⚪']
const SIMON_LABEL = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta']

export function FreqPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room1']['freq']; state: { solved: boolean; input: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { sequence } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, input: [] }, onUpdate)
  const solved = !!local.solved
  const input = (local.input ?? []) as number[]
  const [wrongFlash, setWrongFlash] = useState(false)
  const [flashBtn, setFlashBtn] = useState(-1)
  const [attempts, setAttempts] = useState(0)

  const hints = useMemo(() => generateHints('freq', role, params as unknown as Record<string, unknown>), [role, params])

  const waveData = useMemo(() => {
    return Array.from({ length: 20 }, (_, i) => {
      const base = Math.sin(i * 0.5) * 0.3
      const signal = input.length > 0
        ? Math.sin(i * 0.8 + input[input.length - 1]) * 0.5
        : 0
      return base + signal
    })
  }, [input])

  function tap(color: number) {
    if (solved || wrongFlash) return
    setFlashBtn(color)
    setTimeout(() => setFlashBtn(-1), 200)

    const next = [...input, color]
    if (sequence[next.length - 1] !== color) {
      setWrongFlash(true)
      setAttempts(prev => prev + 1)
      setTimeout(() => { setWrongFlash(false); sync({ input: [], solved: false }) }, 800)
      return
    }
    sync({ input: next, solved: next.length === SIMON_STEPS && next.every((c, i) => c === sequence[i]) })
  }

  const A = '#ff6b35'
  return (
    <Panel title="Chuỗi Tín Hiệu" icon="🎵" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 60%, #1a1008, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />

      {/* Signal analyzer */}
      <HologramFrame color={A}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <FlickerText text="FREQ ANALYZER" color={A} fontSize={9} />
          <StatusIndicator active={!solved && !wrongFlash} label={wrongFlash ? 'ERROR' : 'ACTIVE'} color={wrongFlash ? '#ef4444' : A} />
        </div>
        <WaveformDisplay data={waveData} color={wrongFlash ? '#ef4444' : A} width={240} height={35} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
          <DiagnosticRow label="Bước" value={`${input.length}/${SIMON_STEPS}`} color={A} />
          <DiagnosticRow label="Thử" value={`${attempts}`} color={attempts > 3 ? '#ef4444' : A} status={attempts > 3 ? 'warn' : undefined} />
        </div>
      </HologramFrame>

      {/* Sequence timeline */}
      <div style={{
        padding: '8px 6px', borderRadius: 10, marginBottom: 10,
        background: 'rgba(0,0,0,0.2)', border: `1px solid ${A}10`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
          {Array.from({ length: SIMON_STEPS }, (_, i) => {
            const filled = i < input.length
            const hex = filled ? SIMON_HEX[input[i]] : '#222'
            const isNext = !filled && i === input.length
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <div style={{
                  width: 20, height: 20, borderRadius: 10,
                  background: filled ? `${hex}30` : 'rgba(255,255,255,0.03)',
                  border: `2px solid ${
                    filled ? hex
                    : isNext ? `${A}60`
                    : 'rgba(255,255,255,0.08)'
                  }`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: filled ? `0 0 6px ${hex}40` : 'none',
                  transition: 'all 0.2s',
                  position: 'relative',
                }}>
                  {filled && <span style={{ fontSize: 8 }}>{SIMON_EMOJI[input[i]]}</span>}
                  {isNext && <div style={{ width: 3, height: 3, borderRadius: 2, background: A, animation: 'pp-blink 1s infinite' }} />}
                </div>
                {i < SIMON_STEPS - 1 && (
                  <div style={{
                    width: 4, height: 1,
                    background: filled && i + 1 < input.length ? hex : 'rgba(255,255,255,0.06)',
                  }} />
                )}
              </div>
            )
          })}
        </div>
        <div style={{ textAlign: 'center', marginTop: 4 }}>
          <EnergyBar segments={SIMON_STEPS} activeSegments={input.length} color={A} width={200} />
        </div>
      </div>

      {/* Error flash */}
      {wrongFlash && (
        <div style={{
          textAlign: 'center', marginBottom: 8, padding: '8px 12px',
          background: 'rgba(239,68,68,0.1)', borderRadius: 10,
          border: '1px solid rgba(239,68,68,0.2)',
          animation: 'pp-pop 0.3s ease-out',
        }}>
          <span style={{ color: '#ef4444', fontSize: 12, fontWeight: 700 }}>⚠ TÍN HIỆU SAI — Chuỗi đặt lại</span>
          <div style={{ marginTop: 4 }}>
            <span style={{ color: '#ef444480', fontSize: 10 }}>
              Sai ở bước {input.length + 1}: bấm {SIMON_EMOJI[input[input.length - 1]] ?? '?'} thay vì đúng
            </span>
          </div>
        </div>
      )}

      {/* Button grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8,
        maxWidth: 230, margin: '0 auto', padding: 8,
        background: 'rgba(0,0,0,0.15)', borderRadius: 14,
        border: `1px solid ${A}08`,
      }}>
        {Array.from({ length: SIMON_BUTTONS }, (_, c) => {
          const isFlashing = flashBtn === c
          return (
            <button key={c} type="button" onClick={() => tap(c)} style={{
              ...BTN, height: 56, borderRadius: 14, position: 'relative',
              background: isFlashing
                ? `radial-gradient(circle at 50% 35%, ${SIMON_HEX[c]}60, ${SIMON_HEX[c]}25)`
                : `radial-gradient(circle at 50% 35%, ${SIMON_HEX[c]}25, ${SIMON_HEX[c]}08)`,
              border: `2px solid ${SIMON_HEX[c]}${isFlashing ? 'aa' : '50'}`,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
              boxShadow: isFlashing
                ? `0 0 25px ${SIMON_HEX[c]}40, inset 0 0 15px ${SIMON_HEX[c]}20`
                : `0 0 15px ${SIMON_HEX[c]}0a, inset 0 -3px 8px ${SIMON_HEX[c]}06`,
              transform: isFlashing ? 'scale(0.95)' : 'scale(1)',
              transition: 'all 0.1s',
            }}>
              <span style={{ fontSize: 20 }}>{SIMON_EMOJI[c]}</span>
              <span style={{ fontSize: 7, color: `${SIMON_HEX[c]}80`, fontWeight: 600, letterSpacing: 0.5 }}>
                {SIMON_LABEL[c]}
              </span>
            </button>
          )
        })}
      </div>

      {/* Controls */}
      {!solved && input.length > 0 && !wrongFlash && (
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <button type="button" onClick={() => sync({ input: [], solved: false })} style={{
            ...BTN, padding: '5px 14px', borderRadius: 8,
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>
            <RotateCcw size={12} color="#666" />
            <span style={{ fontSize: 10, color: '#666' }}>Nhập lại</span>
          </button>
        </div>
      )}

      {/* Footer info */}
      {!solved && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, padding: '0 4px' }}>
          <span style={{ fontSize: 9, color: '#444', fontFamily: 'monospace' }}>
            {role === 'A' ? 'FREQ-A' : 'FREQ-B'} | {SIMON_BUTTONS} KÊNH
          </span>
          <span style={{ fontSize: 9, color: `${A}60`, fontFamily: 'monospace' }}>
            {SIMON_STEPS} BƯỚC
          </span>
        </div>
      )}

      {solved && <SuccessBar text="🎵 Chuỗi tín hiệu chính xác — Hệ thống đã đồng bộ!" />}
    </Panel>
  )
}
