import { useId } from 'react'
import type { Print } from './minigames'

const W = 140, H = 180, CX = 70, CY = 84

/** Ridge lines for each basic pattern, `gap` pixels apart. */
function ridges(p: Print): string[] {
  const gap = [14, 9.5, 6.4][p.ridges]
  const out: string[] = []
  if (p.pattern === 2) {
    for (let r = gap * 0.6; r < 130; r += gap) out.push(`M${CX - r * 0.8} ${CY} a${r * 0.8} ${r} 0 1 0 ${r * 1.6} 0 a${r * 0.8} ${r} 0 1 0 ${-r * 1.6} 0`)
  } else if (p.pattern === 3) {
    for (let y = -40; y < H + 70; y += gap) {
      const lift = 52 * Math.exp(-(((y - CY - 20) / 75) ** 2)) + 8
      out.push(`M-10 ${y} C40 ${y} 48 ${y - lift} ${CX} ${y - lift} S100 ${y} 150 ${y}`)
    }
  } else {
    // loops open towards the bottom left or bottom right
    const d = p.pattern === 0 ? -1 : 1
    for (let r = gap * 0.5; r < 125; r += gap) {
      out.push(`M${CX - r + d * 62} ${H + 40} C${CX - r + d * 8} ${CY + 55} ${CX - r} ${CY + 25} ${CX - r} ${CY} A${r} ${r} 0 0 1 ${CX + r} ${CY} C${CX + r} ${CY + 25} ${CX + r + d * 8} ${CY + 55} ${CX + r + d * 62} ${H + 40}`)
    }
  }
  return out
}

const SCARS = ['', 'M22 96 H118', 'M28 48 L112 136', 'M28 136 L112 48']
const DOTS = [[46, 40], [96, 62], [58, 146]]

export default function Fingerprint({ print, size }: { print: Print; size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={size} role="img" aria-label="Dấu vân tay">
      <defs>
        <clipPath id={`c${id}`}><ellipse cx={CX} cy="90" rx="58" ry="82" /></clipPath>
        {/* wobbly ridges and patchy ink, as on a real print */}
        <filter id={`f${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="9" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.6" result="m" />
          <feComposite in="d" in2="m" operator="in" />
        </filter>
      </defs>
      <g clipPath={`url(#c${id})`}>
        <g filter={`url(#f${id})`} fill="none" stroke="#24324a" strokeWidth={[4.6, 3.7, 2.8][p(print)]}>
          {ridges(print).map((d, i) => <path key={i} d={d} />)}
        </g>
        {print.scar > 0 && <path d={SCARS[print.scar]} stroke="#fffdf6" strokeWidth="8" strokeLinecap="round" />}
        {DOTS.slice(0, print.dots).map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill="#24324a" stroke="#fffdf6" strokeWidth="4" />)}
      </g>
    </svg>
  )
}
const p = (x: Print) => x.ridges
