import { useState } from 'react'
import { faceUrl } from '../assets'
import type { CaseData } from '../case'
import { useDraft } from '../draft'
import { MAX_STRIKES, accusationRight, type Accusation } from '../state'
import { Sheet, Tip, ValuePicker } from '../ui'
import type { PanelProps } from './types'

function People({ c, picked, without, onPick }: { c: CaseData; picked?: number; without?: number; onPick: (i: number) => void }) {
  return (
    <div className="ta-people">
      {c.suspects.map((s, i) => i === without ? null : (
        <button key={s.face} type="button" className="ta-person" aria-pressed={picked === i} onClick={() => onPick(i)}>
          <img src={faceUrl(s.face)} alt="" /><b>{s.name}</b>
        </button>
      ))}
    </div>
  )
}

export default function Accuse({ c, g, role, onVerdict, onClose }: PanelProps & { onVerdict: (right: boolean) => Promise<void> }) {
  const [a, setA] = useDraft<Partial<Accusation>>({ g, role }, 'accuse', c.rules.accomplice ? {} : { accomplice: -1 })
  const [sent, setSent] = useState<'no' | 'busy' | 'wrong' | 'failed'>('no')
  const set = (p: Partial<Accusation>) => { setA({ ...a, ...p }); setSent('no') }
  const left = MAX_STRIKES - g.strikes
  const full = a.suspect !== undefined && a.accomplice !== undefined && a.accomplice !== a.suspect && a.weapon !== undefined && a.motive !== undefined && a.time !== undefined
  const send = async () => {
    if (!full) return
    const right = accusationRight(c, a as Accusation)
    setSent('busy')
    try {
      await onVerdict(right)
      setSent(right ? 'no' : 'wrong')
    } catch { setSent('failed') }
  }
  return (
    <Sheet title="Kết án" subtitle={`Còn ${left} lần buộc tội`} img="marble_bust_01" tone="#9c2c23" onClose={onClose}>
      <Tip>Phải đúng cả {c.rules.accomplice ? 'năm' : 'bốn'} điều. Nếu sai, bạn sẽ không được biết sai ở đâu. Hãy thống nhất với đồng đội trước.</Tip>
      <section>
        <h3 className="ta-sub">Hung thủ là ai?</h3>
        <People c={c} picked={a.suspect} onPick={suspect => set({ suspect })} />
      </section>
      {c.rules.accomplice && (
        <section>
          <h3 className="ta-sub">Ai bao che cho hung thủ?</h3>
          <People c={c} picked={a.accomplice} without={a.suspect} onPick={accomplice => set({ accomplice })} />
        </section>
      )}
      <section><h3 className="ta-sub">Hung khí nào?</h3><ValuePicker cat="weapon" values={c.values.weapon} picked={a.weapon} onPick={weapon => set({ weapon })} /></section>
      <section><h3 className="ta-sub">Vì sao?</h3><ValuePicker cat="motive" values={c.values.motive} picked={a.motive} onPick={motive => set({ motive })} /></section>
      <section><h3 className="ta-sub">Lúc mấy giờ?</h3><ValuePicker cat="time" values={c.values.time} picked={a.time} onPick={time => set({ time })} /></section>
      {sent === 'wrong' && <Tip kind="bad">Có điều gì đó không khớp. Còn {left} lần buộc tội.</Tip>}
      {sent === 'failed' && <Tip kind="bad">Chưa gửi được lời buộc tội. Kiểm tra mạng rồi thử lại.</Tip>}
      <button type="button" className="ta-btn wide" disabled={!full || sent === 'busy'} onClick={() => void send()}>
        {full ? `Buộc tội ${c.suspects[a.suspect!].name}` : `Chọn đủ ${c.rules.accomplice ? 'năm' : 'bốn'} điều để buộc tội`}
      </button>
    </Sheet>
  )
}
