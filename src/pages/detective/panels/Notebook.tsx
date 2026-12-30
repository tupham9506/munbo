import type { BoardClue } from '../case'
import { clueFound, noteFound, spotKey } from '../state'
import { ClueSlip, NoteSlip, Sheet, Tip, TornSlip } from '../ui'
import type { PanelProps } from './types'

export default function Notebook({ c, g, role, partner, onClose }: PanelProps) {
  const other = partner || 'đồng đội'
  const place = (at: { room: number; spot: number }) => `${c.places[at.room].name}: ${c.places[at.room].spots[at.spot].name}`
  const source = ({ hiding: h }: BoardClue) =>
    h.in === 'safe' ? 'Trong rương khóa' : h.in === 'machine' ? 'Trong cỗ máy của ông Hồi' : h.in === 'room' ? place(h) : place(h[role])
  const clues = c.clues.flatMap((b, i) => {
    if (b.hiding.in === 'torn') {
      const { room, spot } = b.hiding[role]
      return g.searched[spotKey(role, room, spot)] ? [<TornSlip key={i} c={c} clue={b.clue} role={role} whole={clueFound(c, g, i)} partner={other} />] : []
    }
    return b.owner === role && clueFound(c, g, i) ? [<ClueSlip key={i} c={c} clue={b.clue} source={source(b)} />] : []
  })
  const notes = c.notes.filter((x, i) => x.owner === role && noteFound(c, g, i))
  return (
    <Sheet title="Sổ tay của bạn" subtitle={`${partner || 'Đồng đội'} không thấy những gì ghi ở đây`} img="binder_notebook" tone="#2f5f93" onClose={onClose}>
      {clues.length + notes.length === 0 && <Tip>Sổ còn trống. Vào “Khám phòng” để tìm manh mối đầu tiên.</Tip>}
      {clues.length > 0 && <section><h3 className="ta-sub">Manh mối</h3><div className="ta-slips">{clues}</div></section>}
      {notes.length > 0 && !g.safeSolved && (
        <section>
          <h3 className="ta-sub">Mẩu giấy về mã rương</h3>
          <div className="ta-slips">{notes.map((x, i) => <NoteSlip key={i} note={x} source={place(x)} />)}</div>
        </section>
      )}
    </Sheet>
  )
}
