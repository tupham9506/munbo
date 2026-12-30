import { useMemo } from 'react'
import type { AllPuzzleParams, Role } from '../types'
import { CIPHER_CODE_LEN, CIPHER_TOTAL_SYMS } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

const CIPHER_LETTERS = 'ABCDEFGHIJ'.split('')

export function DishPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room4']['dish']; state: { solved: boolean; decoded: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { codeSyms, answer } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, decoded: new Array(CIPHER_CODE_LEN).fill(-1) }, onUpdate)
  const solved = !!local.solved
  const decoded = padArray(local.decoded as number[], CIPHER_CODE_LEN, -1)

  function cycle(i: number) {
    if (solved) return
    const next = [...decoded]
    if (next[i] < 0) next[i] = 0
    else if (next[i] >= CIPHER_TOTAL_SYMS - 1) next[i] = -1
    else next[i] = next[i] + 1
    sync({ decoded: next, solved: next.every((v, j) => v === answer[j]) })
  }

  const dialSize = CIPHER_CODE_LEN <= 5 ? 48 : CIPHER_CODE_LEN <= 7 ? 40 : 36
  const A = '#ff9933'
  const hints = useMemo(() => generateHints('dish', role, params as never), [role, params])
  return (
    <Panel title="Giải Mật Mã" icon="🔤" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 60%, #1a1208, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
        {codeSyms.map((sym, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <div style={{
              width: dialSize, height: dialSize, borderRadius: 10,
              background: `radial-gradient(circle at 50% 30%, ${A}18, ${A}06)`,
              border: `2px solid ${A}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `inset 0 -3px 6px ${A}08`,
            }}><span style={{ fontSize: dialSize > 40 ? 22 : 18 }}>{sym}</span></div>
            <div style={{ width: 1, height: 10, background: `${A}25` }} />
            <button type="button" onClick={() => cycle(i)} style={{
              ...BTN, width: dialSize, height: dialSize, borderRadius: dialSize / 2,
              background: decoded[i] < 0 ? 'rgba(255,255,255,0.02)' : `radial-gradient(circle, ${A}18, ${A}08)`,
              border: `2px solid ${decoded[i] < 0 ? 'rgba(255,255,255,0.08)' : `${A}50`}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: decoded[i] >= 0 ? `0 0 8px ${A}15` : 'none',
              transition: 'all 0.15s',
            }}>
              <span style={{
                fontSize: dialSize > 40 ? 20 : 16, fontWeight: 800, fontFamily: 'monospace',
                color: decoded[i] < 0 ? '#333' : A,
              }}>{decoded[i] < 0 ? '?' : CIPHER_LETTERS[decoded[i]]}</span>
            </button>
          </div>
        ))}
      </div>
      {solved && <SuccessBar text="🔤 Mật mã giải thành công!" />}
    </Panel>
  )
}
