import { faceUrl, roomUrl } from '../assets'
import { shownMark } from '../state'
import { Sheet, Tip } from '../ui'
import type { PanelProps } from './types'

const COLORS = ['#b3352a', '#2f6db0', '#2f7d55', '#b9781b', '#8046b8', '#157a86']

/** Who could have walked where. Routes appear as the shared grid fills up. */
export default function FloorPlan({ c, g, onClose }: PanelProps) {
  const at = (p: number) => {
    const t = (c.ring.indexOf(p) / c.n) * Math.PI * 2 - Math.PI / 2
    return { x: 50 + Math.cos(t) * 40, y: 50 + Math.sin(t) * 40 }
  }
  const all = Array.from({ length: c.n }, (_, i) => i)
  const ticked = (s: number, cat: 'before' | 'location' | 'time') => all.find(v => shownMark(g.marks, c.n, 'suspect', s, cat, v).mark === 1)
  const walks = all.map(s => ({ s, from: ticked(s, 'before'), to: ticked(s, 'location'), time: ticked(s, 'time') }))
  const routes = walks.flatMap(({ s, from, to }) => {
    if (from === undefined || to === undefined || from === to) return []
    const a = at(from), b = at(to)
    // bend every route to its own right, so two people swapping rooms do not overlap
    const mx = (a.x + b.x) / 2 - (b.y - a.y) * 0.17, my = (a.y + b.y) / 2 + (b.x - a.x) * 0.17
    return [{ s, a, b, mx, my, wall: !(c.doors![from] & (1 << to)) }]
  })
  return (
    <Sheet title="Bản đồ" subtitle="Ai đã đi từ đâu đến đâu" img="seadogs_compass" tone="#5f6b2e" onClose={onClose}>
      <Tip>Đêm đó <b>ai cũng đổi chỗ đúng một lần, qua đúng một cửa</b>. Không có hai người rời cùng một nơi hoặc đến cùng một nơi.</Tip>
      <div className="ta-map">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {all.flatMap(p => all.filter(q => q > p && c.doors![p] & (1 << q)).map(q => {
            const a = at(p), b = at(q)
            return <g key={`${p}-${q}`}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#a58c5f" strokeWidth="3.4" /><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#efe4c8" strokeWidth="2" /></g>
          }))}
          {routes.map(({ s, a, b, mx, my }) => {
            // stop short of the photo at the far end
            const t = 0.74, ex = (1 - t) ** 2 * a.x + 2 * t * (1 - t) * mx + t * t * b.x, ey = (1 - t) ** 2 * a.y + 2 * t * (1 - t) * my + t * t * b.y
            // the head is drawn by hand: Safari cannot colour SVG markers like their line
            const cx = (a.x + mx) / 2 + (mx - (a.x + b.x) / 2) * 0.4, cy = (a.y + my) / 2 + (my - (a.y + b.y) / 2) * 0.4
            const turn = Math.atan2(ey - cy, ex - cx) * 180 / Math.PI
            return <g key={s}><path d={`M${a.x} ${a.y} Q${cx} ${cy} ${ex} ${ey}`} fill="none" stroke={COLORS[s]} strokeWidth="1.5" /><path d="M-1-3.2 5 0-1 3.2z" fill={COLORS[s]} transform={`translate(${ex} ${ey}) rotate(${turn})`} /></g>
          })}
        </svg>
        {c.places.map((p, i) => {
          const { x, y } = at(i)
          return <div key={p.pano} className={`ta-node ${g.cipherSolved && i === c.crimeLocation ? 'crime' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}><img src={roomUrl(p.pano)} alt="" /><span>{p.name}</span></div>
        })}
        {routes.map(({ s, a, b, mx, my }) => (
          <img key={s} className="ta-walker" src={faceUrl(c.suspects[s].face)} alt="" style={{ '--c': COLORS[s], left: `${(a.x + b.x) / 4 + mx / 2}%`, top: `${(a.y + b.y) / 4 + my / 2}%` } as React.CSSProperties} />
        ))}
      </div>
      {routes.some(r => r.wall) && <Tip kind="bad">Có người đang đi xuyên tường: hai nơi bạn đánh dấu không có cửa thông nhau.</Tip>}
      <section>
        <h3 className="ta-sub">Đường đi đã biết</h3>
        <div className="ta-slips">
          {walks.map(({ s, from, to, time }) => (
            <div className="ta-slip" key={s}>
              <img src={faceUrl(c.suspects[s].face)} alt="" width={44} height={44} style={{ borderRadius: '50%', objectFit: 'cover', objectPosition: '50% 15%', border: `3px solid ${COLORS[s]}` }} />
              <p><b>{c.suspects[s].name}</b><small>{from === undefined ? '?' : c.places[from].name} → {to === undefined ? '?' : c.places[to].name}{time === undefined ? '' : `, lúc ${c.values.time[time].name}`}</small></p>
            </div>
          ))}
        </div>
        <p className="ta-note" style={{ marginTop: 9 }}>Đánh dấu ✓ nơi rời đi và nơi đến trong bảng suy luận, đường đi sẽ tự hiện lên bản đồ.</p>
      </section>
    </Sheet>
  )
}
