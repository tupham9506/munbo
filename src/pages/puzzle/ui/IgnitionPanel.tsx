import { useMemo } from 'react'
import { RotateCcw } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { IGNITION_DIGITS } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

export function IgnitionPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room6']['ignition']; state: { solved: boolean; code: string[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { code: correctCode } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const emptyCode = new Array(IGNITION_DIGITS).fill('')
  const [local, sync] = useLocalState(state || { solved: false, code: [...emptyCode] }, onUpdate)
  const solved = !!local.solved
  const code = padArray(local.code as string[], IGNITION_DIGITS, '')

  function tapKey(digit: number) {
    if (solved) return
    const nextSlot = code.findIndex(d => !d)
    if (nextSlot === -1) return
    const next = [...code]; next[nextSlot] = String(digit)
    sync({ code: next, solved: next.join('') === correctCode })
  }
  function clear() {
    if (solved) return
    sync({ code: [...emptyCode], solved: false })
  }

  const digitW = IGNITION_DIGITS <= 6 ? 38 : IGNITION_DIGITS <= 8 ? 32 : 28
  const A = '#ff3333'
  const hints = useMemo(() => generateHints('ignition', role, params as never), [role, params])
  return (
    <Panel title="Mã Phóng" icon="🔥" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 50%, #1a0808, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <div style={{
        background: 'rgba(0,0,0,0.4)', borderRadius: 12, padding: '10px 12px', marginBottom: 12,
        border: `1px solid ${A}18`, boxShadow: `inset 0 2px 8px rgba(0,0,0,0.3)`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginBottom: 8 }}>
          <div style={{ width: 5, height: 5, borderRadius: 3, background: solved ? '#4ade80' : A, animation: solved ? 'none' : 'pp-blink 1s infinite' }} />
          <span style={{ fontSize: 9, fontFamily: 'monospace', color: solved ? '#4ade80' : A, fontWeight: 700, letterSpacing: 1 }}>
            {solved ? 'IGNITION ARMED' : 'ENTER CODE'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 4, justifyContent: 'center', flexWrap: 'wrap' }}>
          {code.map((d, i) => {
            const isNext = !d && code.findIndex(x => !x) === i
            return (
              <div key={i} style={{
                width: digitW, height: digitW + 8, borderRadius: 6,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: d ? `${A}10` : 'rgba(255,255,255,0.01)',
                border: `2px solid ${isNext ? `${A}55` : d ? `${A}30` : 'rgba(255,255,255,0.05)'}`,
                boxShadow: d ? `0 0 8px ${A}0d` : 'none', transition: 'all 0.15s',
              }}>
                <span style={{ fontSize: digitW > 32 ? 22 : 18, fontWeight: 800, fontFamily: 'monospace', color: d ? A : '#1a1a1a' }}>{d || '·'}</span>
              </div>
            )
          })}
        </div>
      </div>
      {!solved && (
        <div style={{ maxWidth: 190, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
              <button key={n} type="button" onClick={() => tapKey(n)} style={{
                ...BTN, height: 44, borderRadius: 10,
                background: `radial-gradient(circle at 50% 40%, ${A}10, ${A}05)`,
                border: `1.5px solid ${A}1a`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
              }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: A, fontFamily: 'monospace' }}>{n}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={clear} style={{
            ...BTN, width: '100%', height: 34, borderRadius: 10, marginTop: 6,
            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
          }}>
            <RotateCcw size={12} color="#555" />
            <span style={{ fontSize: 11, color: '#555' }}>Xóa</span>
          </button>
        </div>
      )}
      {solved && <SuccessBar text="🔥 Mã phóng chính xác — Khởi động!" />}
    </Panel>
  )
}
