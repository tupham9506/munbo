import { useState, useMemo } from 'react'
import { RotateCcw } from 'lucide-react'
import type { AllPuzzleParams, Role } from '../types'
import { evaluateGuess, MASTER_SYMS, MASTER_SLOTS, MASTER_SYM_COUNT } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'

const SYM_HEX = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#e5e5e5', '#a16207']

export function WavePanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room3']['wave']; state: { solved: boolean; hist: string; pick: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { code } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const emptyPick = new Array(MASTER_SLOTS).fill(9)
  const [local, sync] = useLocalState(state || { solved: false, hist: '', pick: [...emptyPick] }, onUpdate)
  const solved = !!local.solved
  const pick = padArray(local.pick as number[], MASTER_SLOTS, 9)
  const histStr = (local.hist ?? '') as string

  const history = histStr ? histStr.split('|').filter(Boolean).map(entry => {
    const [gStr, fStr] = entry.split(':')
    const guess = gStr.split(',').map(Number)
    const [exact, color] = fStr.split(',').map(Number)
    return { guess, exact, color }
  }) : []

  function selectSym(sym: number) {
    if (solved) return
    const slot = pick.indexOf(9)
    if (slot === -1) return
    const next = [...pick]; next[slot] = sym
    sync({ pick: next })
  }
  function submit() {
    if (solved || pick.includes(9)) return
    const [exact, color] = evaluateGuess(pick, code)
    const entry = `${pick.join(',')}:${exact},${color}`
    sync({ hist: histStr ? `${histStr}|${entry}` : entry, pick: [...emptyPick], solved: exact === MASTER_SLOTS })
  }
  function clearPick() { sync({ pick: [...emptyPick] }) }

  const A = '#9933ff'
  const hints = useMemo(() => generateHints('wave', role, params as never), [role, params])
  return (
    <Panel title="Giải Mã Màu" icon="🎯" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 30%, #120a1a, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />
      {history.length > 0 && (
        <div style={{
          background: 'rgba(0,0,0,0.3)', borderRadius: 8, padding: 8, marginBottom: 10,
          maxHeight: 140, overflowY: 'auto', border: `1px solid ${A}12`,
        }}>
          {history.map((h, hi) => (
            <div key={hi} style={{
              display: 'flex', alignItems: 'center', gap: 4, padding: '3px 0',
              borderBottom: hi < history.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none',
            }}>
              <span style={{ fontSize: 9, color: '#444', fontFamily: 'monospace', width: 18 }}>#{hi + 1}</span>
              <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                {h.guess.map((g, gi) => (
                  <div key={gi} style={{
                    width: 16, height: 16, borderRadius: 8,
                    background: `${SYM_HEX[g % SYM_HEX.length]}35`, border: `1.5px solid ${SYM_HEX[g % SYM_HEX.length]}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}><span style={{ fontSize: 7 }}>{MASTER_SYMS[g]}</span></div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 2, marginLeft: 'auto' }}>
                {Array.from({ length: h.exact }, (_, i) => <div key={`e${i}`} style={{ width: 6, height: 6, borderRadius: 3, background: '#4ade80' }} />)}
                {Array.from({ length: h.color }, (_, i) => <div key={`c${i}`} style={{ width: 6, height: 6, borderRadius: 3, border: '1.5px solid #eab308' }} />)}
                {Array.from({ length: MASTER_SLOTS - h.exact - h.color }, (_, i) => <div key={`x${i}`} style={{ width: 6, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)' }} />)}
              </div>
            </div>
          ))}
        </div>
      )}
      {!solved && (
        <>
          <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
            {pick.map((p, i) => {
              const isNext = p === 9 && pick.indexOf(9) === i
              return (
                <div key={i} style={{
                  width: 36, height: 36, borderRadius: 18,
                  background: p === 9 ? 'rgba(255,255,255,0.03)' : `${SYM_HEX[p % SYM_HEX.length]}20`,
                  border: `2px solid ${p === 9 ? (isNext ? `${A}50` : 'rgba(255,255,255,0.06)') : SYM_HEX[p % SYM_HEX.length]}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: p !== 9 ? `0 0 8px ${SYM_HEX[p % SYM_HEX.length]}20` : 'none', transition: 'all 0.15s',
                }}>
                  {p !== 9 ? <span style={{ fontSize: 14 }}>{MASTER_SYMS[p]}</span>
                    : isNext ? <div style={{ width: 4, height: 4, borderRadius: 2, background: A, animation: 'pp-blink 1s infinite' }} /> : null}
                </div>
              )
            })}
          </div>
          <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
            {MASTER_SYMS.map((sym, i) => (
              <button key={i} type="button" onClick={() => selectSym(i)} disabled={pick.includes(i)} style={{
                ...BTN, width: 34, height: 34, borderRadius: 17,
                opacity: pick.includes(i) ? 0.2 : 1,
                background: `radial-gradient(circle, ${SYM_HEX[i % SYM_HEX.length]}20, ${SYM_HEX[i % SYM_HEX.length]}08)`,
                border: `2px solid ${SYM_HEX[i % SYM_HEX.length]}80`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'opacity 0.15s',
              }}><span style={{ fontSize: 13 }}>{sym}</span></button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button type="button" onClick={clearPick} style={{
              ...BTN, padding: '6px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)',
            }}><span style={{ fontSize: 11, color: '#ef4444', fontWeight: 600 }}>Xóa</span></button>
            <button type="button" onClick={submit} disabled={pick.includes(9)} style={{
              ...BTN, padding: '6px 20px', borderRadius: 8, opacity: pick.includes(9) ? 0.3 : 1,
              background: `${A}0d`, border: `1px solid ${A}25`,
            }}><span style={{ fontSize: 11, color: A, fontWeight: 600 }}>Đoán!</span></button>
          </div>
        </>
      )}
      {solved && <SuccessBar text="🎯 Giải mã thành công!" />}
    </Panel>
  )
}
