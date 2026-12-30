import { useEffect, useRef, useState } from 'react'

export function Scanline({ color = '#00d4ff', speed = 4 }: { color?: string; speed?: number }) {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', borderRadius: 'inherit' }}>
      <div style={{
        position: 'absolute', width: '100%', height: 60,
        background: `linear-gradient(transparent, ${color}06, ${color}0a, ${color}06, transparent)`,
        animation: `pp-scan ${speed}s linear infinite`,
      }} />
    </div>
  )
}

export function GridOverlay({ color = '#00d4ff', size = 28, opacity = 0.02 }: { color?: string; size?: number; opacity?: number }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, opacity, pointerEvents: 'none', borderRadius: 'inherit',
      backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
      backgroundSize: `${size}px ${size}px`,
    }} />
  )
}

export function NeonBorder({ color = '#00d4ff', thickness = 1, glow = 8 }: { color?: string; thickness?: number; glow?: number }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: 'inherit',
      border: `${thickness}px solid ${color}30`,
      boxShadow: `inset 0 0 ${glow}px ${color}10, 0 0 ${glow}px ${color}08`,
    }} />
  )
}

export function CornerBrackets({ color = '#00d4ff', size = 14, thickness = 2, offset = 4 }: {
  color?: string; size?: number; thickness?: number; offset?: number
}) {
  const s = { position: 'absolute' as const, width: size, height: size }
  const c = `${thickness}px solid ${color}50`
  return (
    <>
      <div style={{ ...s, top: offset, left: offset, borderTop: c, borderLeft: c }} />
      <div style={{ ...s, top: offset, right: offset, borderTop: c, borderRight: c }} />
      <div style={{ ...s, bottom: offset, left: offset, borderBottom: c, borderLeft: c }} />
      <div style={{ ...s, bottom: offset, right: offset, borderBottom: c, borderRight: c }} />
    </>
  )
}

export function PulsingDot({ color = '#4ade80', size = 6 }: { color?: string; size?: number }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: size / 2,
      background: color, boxShadow: `0 0 ${size}px ${color}80`,
      animation: 'pp-pulse 2s ease-in-out infinite',
    }} />
  )
}

export function GlowLine({ color = '#00d4ff', direction = 'horizontal' }: { color?: string; direction?: 'horizontal' | 'vertical' }) {
  if (direction === 'horizontal') {
    return (
      <div style={{
        width: '100%', height: 1,
        background: `linear-gradient(90deg, transparent, ${color}50, transparent)`,
      }} />
    )
  }
  return (
    <div style={{
      width: 1, height: '100%',
      background: `linear-gradient(transparent, ${color}50, transparent)`,
    }} />
  )
}

export function DataStream({ color = '#00d4ff', lines = 6, width = 60 }: { color?: string; lines?: number; width?: number }) {
  const [offsets, setOffsets] = useState<number[]>(() => Array.from({ length: lines }, () => Math.random() * 100))
  const ref = useRef<number>(0)

  useEffect(() => {
    let running = true
    const tick = () => {
      if (!running) return
      setOffsets(prev => prev.map(o => (o + 0.3 + Math.random() * 0.2) % 100))
      ref.current = requestAnimationFrame(tick)
    }
    ref.current = requestAnimationFrame(tick)
    return () => { running = false; cancelAnimationFrame(ref.current) }
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, width, overflow: 'hidden' }}>
      {offsets.map((o, i) => (
        <div key={i} style={{
          height: 1.5, borderRadius: 1,
          background: `linear-gradient(90deg, transparent ${Math.max(0, o - 30)}%, ${color}60 ${o}%, transparent ${Math.min(100, o + 30)}%)`,
          opacity: 0.4 + (i % 3) * 0.2,
        }} />
      ))}
    </div>
  )
}

export function HexPattern({ color = '#00d4ff', size = 200 }: { color?: string; size?: number }) {
  const hexSize = 20
  const rows = Math.ceil(size / (hexSize * 1.5))
  const cols = Math.ceil(size / (hexSize * 1.73))
  const points: { x: number; y: number }[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * hexSize * 1.73 + (r % 2) * hexSize * 0.866
      const y = r * hexSize * 1.5
      points.push({ x, y })
    }
  }
  return (
    <svg width={size} height={size} style={{ position: 'absolute', inset: 0, opacity: 0.03, pointerEvents: 'none' }}>
      {points.map((p, i) => (
        <polygon key={i}
          points={Array.from({ length: 6 }, (_, k) => {
            const angle = (Math.PI / 3) * k - Math.PI / 6
            return `${p.x + hexSize * 0.5 * Math.cos(angle)},${p.y + hexSize * 0.5 * Math.sin(angle)}`
          }).join(' ')}
          fill="none" stroke={color} strokeWidth={0.5}
        />
      ))}
    </svg>
  )
}

export function CircuitLines({ color = '#00d4ff', width = 300, height = 100 }: { color?: string; width?: number; height?: number }) {
  const paths: string[] = []
  const rng = { s: 42 }
  const next = () => { rng.s = (rng.s * 1664525 + 1013904223) | 0; return (rng.s >>> 0) / 4294967296 }
  for (let i = 0; i < 8; i++) {
    const y = 10 + next() * (height - 20)
    let x = 0
    let d = `M ${x} ${y}`
    while (x < width) {
      const segLen = 20 + next() * 40
      x += segLen
      if (next() > 0.5) {
        const dy = (next() > 0.5 ? 1 : -1) * (8 + next() * 15)
        d += ` L ${x} ${y} L ${x} ${y + dy}`
        d += ` L ${x + segLen * 0.3} ${y + dy}`
        x += segLen * 0.3
      } else {
        d += ` L ${x} ${y}`
      }
    }
    paths.push(d)
  }
  return (
    <svg width={width} height={height} style={{ position: 'absolute', bottom: 0, left: 0, opacity: 0.04, pointerEvents: 'none' }}>
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={color} strokeWidth={0.8} />
      ))}
    </svg>
  )
}

export function Gauge({ value, max, color = '#00d4ff', label, size = 80 }: {
  value: number; max: number; color?: string; label?: string; size?: number
}) {
  const pct = max > 0 ? value / max : 0
  const r = size * 0.4
  const circumference = 2 * Math.PI * r
  const strokeDasharray = `${circumference * pct * 0.75} ${circumference}`
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <svg width={size} height={size * 0.65} viewBox={`0 0 ${size} ${size * 0.65}`}>
        <path
          d={`M ${size * 0.1} ${size * 0.55} A ${r} ${r} 0 0 1 ${size * 0.9} ${size * 0.55}`}
          fill="none" stroke={`${color}15`} strokeWidth={4} strokeLinecap="round"
        />
        <path
          d={`M ${size * 0.1} ${size * 0.55} A ${r} ${r} 0 0 1 ${size * 0.9} ${size * 0.55}`}
          fill="none" stroke={color} strokeWidth={4} strokeLinecap="round"
          strokeDasharray={strokeDasharray}
          style={{ transition: 'stroke-dasharray 0.5s' }}
        />
        <text x={size / 2} y={size * 0.5} textAnchor="middle" fill={color} fontSize={size * 0.18} fontWeight={700} fontFamily="monospace">
          {value}/{max}
        </text>
      </svg>
      {label && <span style={{ fontSize: 9, color: `${color}99`, fontWeight: 600, letterSpacing: 0.5 }}>{label}</span>}
    </div>
  )
}

export function WaveformDisplay({ data, color = '#00d4ff', width = 200, height = 40 }: {
  data: number[]; color?: string; width?: number; height?: number
}) {
  if (!data.length) return null
  const step = width / (data.length - 1 || 1)
  const mid = height / 2
  const scale = height * 0.4
  const points = data.map((v, i) => `${i * step},${mid - v * scale}`).join(' ')
  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <line x1={0} y1={mid} x2={width} y2={mid} stroke={`${color}15`} strokeWidth={0.5} />
      <polyline points={points} fill="none" stroke={color} strokeWidth={1.5} opacity={0.6} />
      {data.map((v, i) => (
        <circle key={i} cx={i * step} cy={mid - v * scale} r={2} fill={color} opacity={0.4} />
      ))}
    </svg>
  )
}

export function StatusIndicator({ active, label, color = '#4ade80' }: { active: boolean; label: string; color?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <div style={{
        width: 6, height: 6, borderRadius: 3,
        background: active ? color : '#333',
        boxShadow: active ? `0 0 6px ${color}60` : 'none',
        transition: 'all 0.3s',
      }} />
      <span style={{ fontSize: 9, color: active ? color : '#555', fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase' as const }}>{label}</span>
    </div>
  )
}

export function MiniMap({ rooms, current, accent = '#00d4ff' }: { rooms: number; current: number; accent?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
      {Array.from({ length: rooms }, (_, i) => {
        const r = i + 1
        const done = r < current
        const active = r === current
        return (
          <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <div style={{
              width: active ? 16 : 8, height: 8, borderRadius: 4,
              background: done ? '#4ade80' : active ? accent : '#222',
              boxShadow: active ? `0 0 8px ${accent}40` : done ? '0 0 4px rgba(74,222,128,0.3)' : 'none',
              transition: 'all 0.3s',
            }} />
            {i < rooms - 1 && <div style={{ width: 6, height: 1, background: done ? '#4ade8040' : '#1a1a1a' }} />}
          </div>
        )
      })}
    </div>
  )
}

export function TerminalText({ text, color = '#00d4ff', typingSpeed = 30 }: { text: string; color?: string; typingSpeed?: number }) {
  const [displayed, setDisplayed] = useState('')
  const indexRef = useRef(0)

  useEffect(() => {
    indexRef.current = 0
    setDisplayed('')
    const interval = setInterval(() => {
      indexRef.current++
      if (indexRef.current > text.length) { clearInterval(interval); return }
      setDisplayed(text.slice(0, indexRef.current))
    }, typingSpeed)
    return () => clearInterval(interval)
  }, [text, typingSpeed])

  return (
    <span style={{ fontFamily: 'monospace', fontSize: 11, color, whiteSpace: 'pre-wrap' }}>
      {displayed}
      <span style={{ animation: 'pp-blink 1s infinite', marginLeft: 1 }}>▊</span>
    </span>
  )
}

export function RadarSweep({ color = '#00d4ff', size = 120, targets = [] as { x: number; y: number; found: boolean }[] }: {
  color?: string; size?: number; targets?: { x: number; y: number; found: boolean }[]
}) {
  const [angle, setAngle] = useState(0)
  const ref = useRef<number>(0)

  useEffect(() => {
    let running = true
    const tick = () => {
      if (!running) return
      setAngle(a => (a + 1.2) % 360)
      ref.current = requestAnimationFrame(tick)
    }
    ref.current = requestAnimationFrame(tick)
    return () => { running = false; cancelAnimationFrame(ref.current) }
  }, [])

  const cx = size / 2, cy = size / 2, r = size * 0.42
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={`${color}15`} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={r * 0.6} fill="none" stroke={`${color}0a`} strokeWidth={0.5} />
      <circle cx={cx} cy={cy} r={r * 0.3} fill="none" stroke={`${color}08`} strokeWidth={0.5} />
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={`${color}08`} strokeWidth={0.5} />
      <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke={`${color}08`} strokeWidth={0.5} />
      <line
        x1={cx} y1={cy}
        x2={cx + r * Math.cos((angle - 90) * Math.PI / 180)}
        y2={cy + r * Math.sin((angle - 90) * Math.PI / 180)}
        stroke={color} strokeWidth={1.5} opacity={0.6}
      />
      <defs>
        <linearGradient id="radarGrad" gradientTransform={`rotate(${angle} 0.5 0.5)`}>
          <stop offset="0%" stopColor={color} stopOpacity={0.15} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path
        d={`M ${cx} ${cy} L ${cx + r * Math.cos((angle - 90) * Math.PI / 180)} ${cy + r * Math.sin((angle - 90) * Math.PI / 180)} A ${r} ${r} 0 0 0 ${cx + r * Math.cos((angle - 130) * Math.PI / 180)} ${cy + r * Math.sin((angle - 130) * Math.PI / 180)} Z`}
        fill="url(#radarGrad)"
      />
      {targets.map((t, i) => (
        <circle key={i}
          cx={cx + t.x * r}
          cy={cy + t.y * r}
          r={t.found ? 4 : 3}
          fill={t.found ? '#4ade80' : color}
          opacity={t.found ? 0.8 : 0.5}
        >
          {!t.found && <animate attributeName="opacity" values="0.5;0.2;0.5" dur="1.5s" repeatCount="indefinite" />}
        </circle>
      ))}
      <circle cx={cx} cy={cy} r={2} fill={color} />
    </svg>
  )
}

export function EnergyBar({ segments, activeSegments, color = '#00d4ff', width = 200 }: {
  segments: number; activeSegments: number; color?: string; width?: number
}) {
  const segW = (width - (segments - 1) * 2) / segments
  return (
    <div style={{ display: 'flex', gap: 2, width }}>
      {Array.from({ length: segments }, (_, i) => {
        const active = i < activeSegments
        return (
          <div key={i} style={{
            width: segW, height: 8, borderRadius: 2,
            background: active ? color : `${color}12`,
            boxShadow: active ? `0 0 4px ${color}40` : 'none',
            transition: 'all 0.3s',
          }} />
        )
      })}
    </div>
  )
}

export function HologramFrame({ children, color = '#00d4ff', glitch = false }: {
  children: React.ReactNode; color?: string; glitch?: boolean
}) {
  return (
    <div style={{
      position: 'relative', padding: '16px 14px',
      background: `linear-gradient(135deg, ${color}04, ${color}08, ${color}04)`,
      border: `1px solid ${color}20`,
      borderRadius: 12, overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', top: 0, left: 20, right: 20, height: 1,
        background: `linear-gradient(90deg, transparent, ${color}40, transparent)`,
      }} />
      <div style={{
        position: 'absolute', bottom: 0, left: 20, right: 20, height: 1,
        background: `linear-gradient(90deg, transparent, ${color}20, transparent)`,
      }} />
      <CornerBrackets color={color} size={10} thickness={1} offset={2} />
      {glitch && (
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: `repeating-linear-gradient(0deg, transparent, transparent 2px, ${color}03 2px, ${color}03 4px)`,
        }} />
      )}
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
    </div>
  )
}

export function FlickerText({ text, color = '#00d4ff', fontSize = 11 }: { text: string; color?: string; fontSize?: number }) {
  return (
    <span style={{
      fontFamily: 'monospace', fontSize, color, fontWeight: 700, letterSpacing: 1,
      textShadow: `0 0 4px ${color}60`,
      animation: 'pp-blink 3s ease-in-out infinite',
    }}>
      {text}
    </span>
  )
}

export function DiagnosticRow({ label, value, color = '#00d4ff', status }: {
  label: string; value: string; color?: string; status?: 'ok' | 'warn' | 'error'
}) {
  const statusColor = status === 'ok' ? '#4ade80' : status === 'warn' ? '#eab308' : status === 'error' ? '#ef4444' : color
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 0' }}>
      <span style={{ fontSize: 9, color: '#555', fontFamily: 'monospace', flex: 1 }}>{label}</span>
      <span style={{ fontSize: 10, color: statusColor, fontFamily: 'monospace', fontWeight: 600 }}>{value}</span>
      {status && <div style={{ width: 4, height: 4, borderRadius: 2, background: statusColor }} />}
    </div>
  )
}

export function HexGrid({ cols, rows, cellSize = 20, color = '#00d4ff', highlights = [] as number[] }: {
  cols: number; rows: number; cellSize?: number; color?: string; highlights?: number[]
}) {
  const w = cols * cellSize * 1.73 + cellSize
  const h = rows * cellSize * 1.5 + cellSize
  const cells: { x: number; y: number; idx: number }[] = []
  let idx = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cellSize * 1.73 + (r % 2) * cellSize * 0.866 + cellSize
      const y = r * cellSize * 1.5 + cellSize
      cells.push({ x, y, idx: idx++ })
    }
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {cells.map(({ x, y, idx: ci }) => {
        const hl = highlights.includes(ci)
        return (
          <polygon key={ci}
            points={Array.from({ length: 6 }, (_, k) => {
              const angle = (Math.PI / 3) * k - Math.PI / 6
              return `${x + cellSize * 0.5 * Math.cos(angle)},${y + cellSize * 0.5 * Math.sin(angle)}`
            }).join(' ')}
            fill={hl ? `${color}15` : 'none'} stroke={hl ? `${color}50` : `${color}12`} strokeWidth={hl ? 1.5 : 0.5}
          />
        )
      })}
    </svg>
  )
}
