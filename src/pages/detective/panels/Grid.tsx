import { useState } from 'react'
import { Check, Lightbulb, X } from 'lucide-react'
import { faceUrl } from '../assets'
import { hintText, findHint, type CaseData } from '../case'
import { AXES, MAX_HINTS, markKey, progressOf, shownMark, type Axis, type GameState } from '../state'
import { CATEGORIES, type Category } from '../solver'
import { CAT_COLOR, CAT_NAME, Pic, Sheet, Tip } from '../ui'
import type { PanelProps } from './types'

const nameOf = (a: Axis) => (a === 'suspect' ? 'Nghi phạm' : CAT_NAME[a])
const labelOf = (c: CaseData, a: Axis, i: number) => (a === 'suspect' ? c.suspects[i].name : c.values[a][i].name)

function Head({ c, axis, i, size }: { c: CaseData; axis: Axis; i: number; size: number }) {
  return axis === 'suspect'
    ? <span className="ta-pic" style={{ width: size, height: size }}><img src={faceUrl(c.suspects[i].face)} alt="" style={{ objectFit: 'cover', objectPosition: '50% 15%' }} /></span>
    : <Pic cat={axis} value={c.values[axis][i]} size={size} />
}

function Block({ c, g, row, col, glow, patch }: {
  c: CaseData; g: GameState; row: Axis; col: Category; glow: string | null; patch: PanelProps['patch']
}) {
  const all = Array.from({ length: c.n }, (_, i) => i)
  return (
    <section>
      <h3 className="ta-sub" style={{ color: CAT_COLOR[col] }}>{nameOf(row)} và {nameOf(col).toLowerCase()}</h3>
      <div className="ta-grid" style={{ gridTemplateColumns: `minmax(84px, 1.7fr) repeat(${c.n}, minmax(38px, 1fr))` }}>
        <span />
        {all.map(j => <div className="h" key={j}><Head c={c} axis={col} i={j} size={34} />{labelOf(c, col, j)}</div>)}
        {all.map(i => [
          <div className="r" key={`r${i}`}><Head c={c} axis={row} i={i} size={34} />{labelOf(c, row, i)}</div>,
          ...all.map(j => {
            const { mark, auto } = shownMark(g.marks, c.n, row, i, col, j)
            const key = markKey(row, i, col, j)
            const own = g.marks[key] ?? 0
            return (
              <button key={j} type="button"
                className={`ta-cell ${auto ? 'auto' : mark === 1 ? 'yes' : mark === 2 ? 'no' : ''} ${glow === key ? 'hint' : ''}`}
                aria-label={`${labelOf(c, row, i)}, ${labelOf(c, col, j)}: ${mark === 1 ? 'đúng' : mark === 2 ? 'loại' : 'chưa rõ'}`}
                // blank → no → yes → blank
                onClick={() => patch({ [`marks/${key}`]: own === 0 ? 2 : own === 2 ? 1 : null })}>
                {mark === 1 ? <Check size={22} strokeWidth={3.4} /> : mark === 2 ? <X size={auto ? 15 : 19} strokeWidth={3} /> : null}
              </button>
            )
          }),
        ])}
      </div>
    </section>
  )
}

export default function Grid({ c, g, patch, onClose }: PanelProps) {
  const [row, setRow] = useState<Axis>('suspect')
  const [none, setNone] = useState(false)
  const last = g.hints.at(-1)
  const [glow, setGlow] = useState<string | null>(null)
  const askHint = () => {
    const h = findHint(c, progressOf(c, g), (cat, s, v) => shownMark(g.marks, c.n, 'suspect', s, cat, v).mark, g.hints.length)
    setNone(!h)
    if (!h) return
    setRow('suspect')
    setGlow(markKey('suspect', h.suspect, h.cat, h.val))
    patch({ [`hints/h${g.hints.length}`]: hintText(c, h) })
  }
  const cols = CATEGORIES.filter(cat => AXES.indexOf(cat) > AXES.indexOf(row))
  return (
    <Sheet title="Bảng suy luận" subtitle="Hai người cùng đánh dấu trên một bảng" img="chess_set" tone="#2f6db0" onClose={onClose}>
      <p className="ta-note">Chạm một lần để loại (✕), chạm lần nữa để chọn (✓). Khi chọn một ô, các ô cùng hàng và cột tự mờ đi.</p>
      <div className="ta-tabs" role="tablist" aria-label="So sánh theo">
        {AXES.slice(0, 4).map(a => (
          <button key={a} type="button" role="tab" aria-selected={row === a} className="ta-tab"
            style={{ '--c': a === 'suspect' ? '#2f6db0' : CAT_COLOR[a] } as React.CSSProperties} onClick={() => setRow(a)}>
            Theo {nameOf(a).toLowerCase()}
          </button>
        ))}
      </div>
      <div className="ta-grids">{cols.map(col => <Block key={col} c={c} g={g} row={row} col={col} glow={glow} patch={patch} />)}</div>
      <section>
        <button type="button" className="ta-btn quiet" disabled={g.hints.length >= MAX_HINTS} onClick={askHint}>
          <Lightbulb size={19} />Xin gợi ý (còn {MAX_HINTS - g.hints.length})
        </button>
        <p className="ta-note" style={{ marginTop: 7 }}>Gợi ý suy ra từ những gì hai bạn đã tìm được. Dùng từ gợi ý thứ hai sẽ mất một sao.</p>
      </section>
      {none && <Tip>Với những gì đã tìm được thì chưa suy ra thêm gì. Hãy tìm thêm manh mối trước.</Tip>}
      {!none && last && <Tip kind="good">{last}</Tip>}
    </Sheet>
  )
}
