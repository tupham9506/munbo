import { useState } from 'react'
import { roomUrl } from '../assets'
import PanoRoom from '../PanoRoom'
import { roomProgress, spotKey } from '../state'
import { ClueSlip, NoteSlip, Sheet, Tip } from '../ui'
import type { PanelProps } from './types'

export default function Rooms({ c, g, role, partner, patch, onClose }: PanelProps) {
  const [room, setRoom] = useState<number | null>(null)
  const [spot, setSpot] = useState<number | null>(null)
  const mine = roomProgress(c, g, role)

  if (room !== null) {
    const here = mine.items.filter(x => x.room === room)
    const left = here.filter(x => !x.found).length
    const clue = c.clues.find(b => b.owner === role && b.hiding.in === 'room' && b.hiding.room === room && b.hiding.spot === spot)
    const note = c.notes.find(x => x.owner === role && x.room === room && x.spot === spot)
    return (
      <PanoRoom
        place={c.places[room]}
        searched={c.places[room].spots.map((_, i) => g.searched[spotKey(role, room, i)] === true)}
        progress={left ? `Còn ${left} manh mối của bạn ở đây.` : 'Bạn đã tìm hết ở đây.'}
        onSearch={i => { patch({ [`searched/${spotKey(role, room, i)}`]: true }); setSpot(i) }}
        onLeave={() => { setRoom(null); setSpot(null) }}
        result={spot !== null && (
          <div className="ta-found" role="status">
            <div>
              <b>{c.places[room].spots[spot].name}</b>
              {clue ? <ClueSlip c={c} clue={clue.clue} source="Đã ghi vào sổ tay" />
                : note ? <NoteSlip note={note} source="Mẩu giấy ghi một lần thử mở rương" />
                  : <p style={{ margin: '8px 0 12px' }}>Không có gì ở đây{partner ? `. Nhưng ${partner} có thể thấy điều khác.` : '.'}</p>}
              <button type="button" className="ta-btn wide" autoFocus onClick={() => setSpot(null)}>Tìm tiếp</button>
            </div>
          </div>
        )}
      />
    )
  }

  return (
    <Sheet title="Khám phòng" subtitle={`Bạn đã tìm được ${mine.found}/${mine.total} manh mối`} img="magnifying_glass_01" tone="#1f6f63" onClose={onClose}>
      <Tip>Mỗi thám tử để ý những thứ khác nhau. Hãy kể cho nhau nghe những gì tìm được.</Tip>
      <div className="ta-rooms">
        {c.places.map((p, i) => {
          const here = mine.items.filter(x => x.room === i)
          const found = here.filter(x => x.found).length
          return (
            <button key={p.pano} type="button" className="ta-room" onClick={() => setRoom(i)}>
              <img src={roomUrl(p.pano)} alt="" />
              {g.cipherSolved && i === c.crimeLocation && <span className="ta-crime">Hiện trường</span>}
              <div><b>{p.name}</b><span>{here.length ? `Manh mối: ${found}/${here.length}` : 'Không có manh mối của bạn'}</span></div>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
