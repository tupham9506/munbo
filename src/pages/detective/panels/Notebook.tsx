import { clueFound, noteFound } from '../state'
import { ClueSlip, NoteSlip, Sheet, Tip } from '../ui'
import type { PanelProps } from './types'

export default function Notebook({ c, g, role, partner, onClose }: PanelProps) {
  const clues = c.clues.filter((b, i) => b.owner === role && clueFound(c, g, i))
  const notes = c.notes.filter((x, i) => x.owner === role && noteFound(c, g, i))
  return (
    <Sheet title="Sổ tay của bạn" subtitle={`${partner || 'Đồng đội'} không thấy những gì ghi ở đây`} img="binder_notebook" tone="#2f5f93" onClose={onClose}>
      {clues.length + notes.length === 0 && <Tip>Sổ còn trống. Vào “Khám phòng” để tìm manh mối đầu tiên.</Tip>}
      {clues.length > 0 && (
        <section>
          <h3 className="ta-sub">Manh mối</h3>
          <div className="ta-slips">
            {clues.map((b, i) => (
              <ClueSlip key={i} c={c} clue={b.clue}
                source={b.hiding.in === 'safe' ? 'Trong rương khóa' : `${c.places[b.hiding.room].name}: ${c.places[b.hiding.room].spots[b.hiding.spot].name}`} />
            ))}
          </div>
        </section>
      )}
      {notes.length > 0 && !g.safeSolved && (
        <section>
          <h3 className="ta-sub">Mẩu giấy về mã rương</h3>
          <div className="ta-slips">{notes.map((x, i) => <NoteSlip key={i} note={x} source={`${c.places[x.room].name}: ${c.places[x.room].spots[x.spot].name}`} />)}</div>
        </section>
      )}
    </Sheet>
  )
}
