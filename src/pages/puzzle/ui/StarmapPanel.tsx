import { useState, useMemo } from 'react'
import type { AllPuzzleParams, Role } from '../types'
import { HO_COLS, HO_ROWS, HO_TOTAL, HO_TARGETS } from '../types'
import { useLocalState, padArray, BTN, Panel, ClueBox, ProgressBar, SuccessBar } from './shared'
import { HintButton, generateHints } from './HintSystem'
import { Scanline, CornerBrackets, RadarSweep, DiagnosticRow, HologramFrame, EnergyBar, StatusIndicator } from './effects'

export function StarmapPanel({ role, params, state, onUpdate, onBack }: {
  role: Role; params: AllPuzzleParams['room1']['starmap']; state: { solved: boolean; found: number[] }
  onUpdate: (d: Record<string, unknown>) => void; onBack: () => void
}) {
  const { grid, targets } = params
  const myClues = role === 'A' ? params.aClues : params.bClues
  const [local, sync] = useLocalState(state || { solved: false, found: new Array(HO_TOTAL).fill(0) }, onUpdate)
  const solved = !!local.solved
  const found = padArray(local.found as number[], HO_TOTAL, 0)
  const [wrong, setWrong] = useState(-1)
  const [lastFound, setLastFound] = useState<number | null>(null)
  const [showRadar, setShowRadar] = useState(false)

  const foundCount = found.filter(Boolean).length
  const hints = useMemo(() => generateHints('starmap', role, params as unknown as Record<string, unknown>), [role, params])

  const radarTargets = useMemo(() => {
    return targets.map(t => {
      const row = Math.floor(t / HO_COLS)
      const col = t % HO_COLS
      return {
        x: (col / (HO_COLS - 1)) * 1.6 - 0.8,
        y: (row / (HO_ROWS - 1)) * 1.6 - 0.8,
        found: !!found[t],
      }
    })
  }, [targets, found])

  function tap(i: number) {
    if (solved || found[i]) return
    if (!targets.includes(i)) {
      setWrong(i)
      setTimeout(() => setWrong(-1), 600)
      return
    }
    const next = [...found]; next[i] = 1
    setLastFound(i)
    setTimeout(() => setLastFound(null), 1500)
    sync({ found: next, solved: targets.every(t => next[t]) })
  }

  const sectorMap = useMemo(() => {
    const sectors: Record<string, { total: number; found: number }> = {}
    for (let r = 0; r < HO_ROWS; r++) {
      const sectorName = r < HO_ROWS / 2 ? 'ALPHA' : 'BETA'
      if (!sectors[sectorName]) sectors[sectorName] = { total: 0, found: 0 }
      for (let c = 0; c < HO_COLS; c++) {
        const idx = r * HO_COLS + c
        if (targets.includes(idx)) {
          sectors[sectorName].total++
          if (found[idx]) sectors[sectorName].found++
        }
      }
    }
    return sectors
  }, [targets, found])

  const A = '#00d4ff'
  return (
    <Panel title="Bản Đồ Sao" icon="🔭" onBack={onBack} solved={solved} accent={A} bg="radial-gradient(ellipse at 50% 20%, #0a1e3a, #060c14)" footer={<HintButton hints={hints} accent={A} solved={solved} />}>
      <ClueBox clues={myClues} accent={A} />

      {/* Status bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
        padding: '6px 10px', borderRadius: 8, marginBottom: 8,
        background: 'rgba(0,15,30,0.4)', border: `1px solid ${A}10`,
      }}>
        <StatusIndicator active={!solved} label="SCANNING" color={A} />
        <EnergyBar segments={HO_TARGETS} activeSegments={foundCount} color={A} width={100} />
        <span style={{ fontSize: 9, color: A, fontFamily: 'monospace', fontWeight: 700 }}>
          {foundCount}/{HO_TARGETS}
        </span>
      </div>

      {/* Sector diagnostics */}
      <HologramFrame color={A}>
        <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
          {Object.entries(sectorMap).map(([name, data]) => (
            <div key={name} style={{ flex: 1 }}>
              <DiagnosticRow
                label={`Khu ${name}`}
                value={`${data.found}/${data.total}`}
                color={A}
                status={data.found === data.total ? 'ok' : data.found > 0 ? 'warn' : undefined}
              />
            </div>
          ))}
        </div>

        {/* Radar toggle */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
          <button type="button" onClick={() => setShowRadar(v => !v)} style={{
            ...BTN, padding: '4px 10px', borderRadius: 6,
            background: showRadar ? `${A}12` : 'rgba(255,255,255,0.02)',
            border: `1px solid ${showRadar ? `${A}30` : 'rgba(255,255,255,0.06)'}`,
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            <span style={{ fontSize: 9, color: showRadar ? A : '#555', fontWeight: 600 }}>
              {showRadar ? '▼ Ẩn radar' : '▶ Hiện radar'}
            </span>
          </button>
        </div>

        {showRadar && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
            <RadarSweep color={A} size={110} targets={radarTargets} />
          </div>
        )}
      </HologramFrame>

      {/* Last found notification */}
      {lastFound !== null && (
        <div style={{
          padding: '6px 10px', borderRadius: 8, marginBottom: 6,
          background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)',
          textAlign: 'center', animation: 'pp-pop 0.3s ease-out',
        }}>
          <span style={{ fontSize: 11, color: '#4ade80' }}>
            ✓ Phát hiện {grid[lastFound]} tại [{Math.floor(lastFound / HO_COLS) + 1},{(lastFound % HO_COLS) + 1}]
          </span>
        </div>
      )}

      {/* Scanner display */}
      <div style={{ position: 'relative', background: 'rgba(0,15,30,0.5)', borderRadius: 14, padding: 8, border: `1px solid ${A}15` }}>
        <Scanline color={A} speed={5} />
        <CornerBrackets color={A} size={12} thickness={2} offset={3} />

        {/* Row labels */}
        <div style={{ display: 'flex', gap: 4 }}>
          <div style={{ width: 14, display: 'flex', flexDirection: 'column', gap: 4, justifyContent: 'center' }}>
            {Array.from({ length: HO_ROWS }, (_, r) => (
              <div key={r} style={{
                aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ fontSize: 7, color: `${A}40`, fontFamily: 'monospace' }}>{r + 1}</span>
              </div>
            ))}
          </div>

          <div style={{ flex: 1 }}>
            {/* Col labels */}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${HO_COLS}, 1fr)`, gap: 4, marginBottom: 2 }}>
              {Array.from({ length: HO_COLS }, (_, c) => (
                <div key={c} style={{ textAlign: 'center' }}>
                  <span style={{ fontSize: 7, color: `${A}40`, fontFamily: 'monospace' }}>{String.fromCharCode(65 + c)}</span>
                </div>
              ))}
            </div>

            {/* Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${HO_COLS}, 1fr)`, gap: 4, position: 'relative' }}>
              {grid.map((item, i) => {
                const isFound = !!found[i]
                const isWrong = wrong === i
                const isTarget = targets.includes(i)
                const justFound = lastFound === i
                return (
                  <button key={i} type="button" onClick={() => tap(i)} style={{
                    ...BTN, aspectRatio: '1', borderRadius: 8, position: 'relative',
                    background: isFound
                      ? 'rgba(74,222,128,0.12)'
                      : isWrong
                        ? 'rgba(239,68,68,0.15)'
                        : 'rgba(0,20,40,0.5)',
                    border: `1.5px solid ${
                      isFound ? '#4ade8060'
                      : isWrong ? '#ef444460'
                      : `${A}12`
                    }`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.2s',
                    boxShadow: isFound
                      ? '0 0 10px rgba(74,222,128,0.15)'
                      : justFound
                        ? '0 0 20px rgba(74,222,128,0.4)'
                        : 'none',
                    transform: justFound ? 'scale(1.1)' : 'scale(1)',
                  }}>
                    <span style={{
                      fontSize: 14,
                      filter: isFound ? 'none' : 'saturate(0.3) brightness(0.6)',
                      transition: 'filter 0.3s',
                    }}>{item}</span>
                    {isFound && (
                      <div style={{
                        position: 'absolute', top: -2, right: -2,
                        width: 8, height: 8, borderRadius: 4,
                        background: '#4ade80',
                        boxShadow: '0 0 4px rgba(74,222,128,0.6)',
                      }} />
                    )}
                    {isWrong && (
                      <div style={{
                        position: 'absolute', inset: 0, borderRadius: 8,
                        background: 'rgba(239,68,68,0.1)',
                        border: '1px solid rgba(239,68,68,0.3)',
                        pointerEvents: 'none',
                      }}>
                        <span style={{
                          position: 'absolute', top: '50%', left: '50%',
                          transform: 'translate(-50%, -50%)',
                          fontSize: 16, color: '#ef4444', fontWeight: 800, opacity: 0.5,
                        }}>✕</span>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Wrong counter */}
      {!solved && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, padding: '0 4px' }}>
          <span style={{ fontSize: 9, color: '#444', fontFamily: 'monospace' }}>
            {role === 'A' ? 'PHI HÀNH GIA A' : 'PHI HÀNH GIA B'} | QUÉT KHU VỰC
          </span>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <div style={{ width: 4, height: 4, borderRadius: 2, background: A, animation: 'pp-blink 2s infinite' }} />
            <span style={{ fontSize: 9, color: `${A}80`, fontFamily: 'monospace' }}>LIVE</span>
          </div>
        </div>
      )}

      {solved && <SuccessBar text="🔭 Quét hoàn tất — Tất cả vật thể đã được xác định!" />}
    </Panel>
  )
}
