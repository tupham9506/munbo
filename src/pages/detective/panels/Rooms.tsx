import { useState } from 'react'
import { objectUrl, roomUrl } from '../assets'
import { TOOLS, clueText, type ToolId } from '../case'
import { useDraft } from '../draft'
import PanoRoom from '../PanoRoom'
import { clueFound, roomProgress, spotKey, toolsFound } from '../state'
import { ClueSlip, NoteSlip, Sheet, Tip, TornSlip } from '../ui'
import Unlock, { wireOrder } from '../Unlock'
import type { PanelProps } from './types'

function Bag({ tools, total, onUse }: { tools: ToolId[]; total: number; onUse?: (t: ToolId) => void }) {
  return (
    <div className="ta-bag">
      {tools.map(t => (
        <button key={t} type="button" className="ta-tool" disabled={!onUse} onClick={() => onUse?.(t)}><img src={objectUrl(TOOLS[t].img)} alt="" />{TOOLS[t].name}</button>
      ))}
      {Array.from({ length: total - tools.length }, (_, i) => <div key={i} className="ta-tool none" style={{ justifyContent: 'center' }}>Chưa tìm thấy</div>)}
    </div>
  )
}

export default function Rooms(props: PanelProps) {
  const { c, g, role, partner, patch, onClose } = props
  const [room, setRoom] = useDraft<number | null>({ g, role }, 'room', null)
  const [spot, setSpot] = useState<number | null>(null)
  const [using, setUsing] = useState<ToolId | null>(null)
  const [misfit, setMisfit] = useState<ToolId | null>(null)
  const mine = roomProgress(c, g, role)
  const tools = toolsFound(c, g)
  const other = partner || 'đồng đội'
  const leaveSpot = () => { setSpot(null); setUsing(null); setMisfit(null) }

  if (room !== null) {
    const left = mine.items.filter(x => x.room === room && !x.found).length
    const here = (at: { room: number; spot: number }) => at.room === room && at.spot === spot
    const key = spot === null ? '' : spotKey(role, room, spot)

    const find = () => {
      const i = c.clues.findIndex(b => b.owner === role ? b.hiding.in === 'room' && here(b.hiding) : b.hiding.in === 'torn' && here(b.hiding[role]))
      const note = c.notes.find(x => x.owner === role && here(x))
      const item = c.tools.find(x => x.owner === role && here(x))
      if (i >= 0) {
        const { clue, hiding } = c.clues[i]
        if (hiding.in === 'torn') return <TornSlip c={c} clue={clue} role={role} whole={clueFound(c, g, i)} partner={other} />
        const need = hiding.in === 'room' ? hiding.tool : undefined
        if (!need || g.opened[key]) return <ClueSlip c={c} clue={clue} source="Đã ghi vào sổ tay" />
        if (using === need) return <Unlock tool={need} text={clueText(c, clue)} wires={c.wires} partner={partner} onDone={() => patch({ [`opened/${key}`]: true })} />
        return (
          <>
            <p>{TOOLS[need].problem}</p>
            {misfit && <Tip kind="bad">{TOOLS[misfit].name} không giúp được gì ở đây.</Tip>}
            <b>Dùng thứ gì trong túi đồ chung?</b>
            <Bag tools={tools} total={c.tools.length} onUse={t => (t === need ? setUsing(t) : setMisfit(t))} />
            {!tools.includes(need) && <p className="ta-note">Món cần dùng nằm ở phía {other}. Đồ ai tìm được cũng vào túi chung.</p>}
          </>
        )
      }
      if (note) return <NoteSlip note={note} source="Mẩu giấy ghi một lần thử mở rương" />
      if (item) {
        return (
          <>
            <div className="ta-slip"><img src={objectUrl(TOOLS[item.id].img)} alt="" style={{ width: 74, height: 74, objectFit: 'contain' }} /><p><b>{TOOLS[item.id].name}</b><small>Đã cho vào túi đồ chung, {other} cũng dùng được.</small></p></div>
            {item.id === 'pliers' && <Tip>Trên cán khắc: cắt dây <b>{wireOrder(c.wires)}</b>. Chỉ bạn thấy dòng này.</Tip>}
          </>
        )
      }
      return <p>Không có gì ở đây. Nhưng {other} có thể thấy điều khác.</p>
    }

    return (
      <PanoRoom
        place={c.places[room]}
        searched={c.places[room].spots.map((_, i) => g.searched[spotKey(role, room, i)] === true)}
        progress={left ? `Còn ${left} thứ dành cho bạn ở đây.` : 'Bạn đã tìm hết ở đây.'}
        onSearch={i => { leaveSpot(); patch({ [`searched/${spotKey(role, room, i)}`]: true }); setSpot(i) }}
        onLeave={() => { setRoom(null); leaveSpot() }}
        result={spot !== null && (
          <div className="ta-found" role="status">
            <div>
              <b style={{ fontSize: 17 }}>{c.places[room].spots[spot].name}</b>
              {find()}
              <button type="button" className={`ta-btn wide ${using && !g.opened[key] ? 'quiet' : ''}`} onClick={leaveSpot}>Tìm tiếp</button>
            </div>
          </div>
        )}
      />
    )
  }

  return (
    <Sheet title="Khám phòng" subtitle={`Bạn đã tìm được ${mine.found}/${mine.total} thứ`} img="magnifying_glass_01" tone="#1f6f63" onClose={onClose}>
      <Tip>Mỗi thám tử để ý những thứ khác nhau. Có chỗ cần dụng cụ mà chỉ đồng đội mới tìm ra.</Tip>
      <div className="ta-rooms">
        {c.places.map((p, i) => {
          const here = mine.items.filter(x => x.room === i)
          const found = here.filter(x => x.found).length
          return (
            <button key={p.pano} type="button" className="ta-room" onClick={() => setRoom(i)}>
              <img src={roomUrl(p.pano)} alt="" />
              {g.cipherSolved && i === c.crimeLocation && <span className="ta-crime">Hiện trường</span>}
              <div><b>{p.name}</b><span>{here.length ? `Tìm được: ${found}/${here.length}` : 'Không có gì dành cho bạn'}</span></div>
            </button>
          )
        })}
      </div>
      <section><h3 className="ta-sub">Túi đồ chung</h3><Bag tools={tools} total={c.tools.length} /></section>
      {c.tools.some(t => t.id === 'pliers' && t.owner === role) && tools.includes('pliers') && <Tip>Trên cán kìm khắc: cắt dây <b>{wireOrder(c.wires)}</b>. Chỉ bạn thấy dòng này.</Tip>}
    </Sheet>
  )
}
