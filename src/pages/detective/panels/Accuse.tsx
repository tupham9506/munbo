import { useState } from 'react'
import { faceUrl } from '../assets'
import { MAX_STRIKES, accusationRight, type Accusation } from '../state'
import { Sheet, Tip, ValuePicker } from '../ui'
import type { PanelProps } from './types'

export default function Accuse({ c, g, onVerdict, onClose }: PanelProps & { onVerdict: (right: boolean) => Promise<void> }) {
  const [a, setA] = useState<Partial<Accusation>>({})
  const [sent, setSent] = useState<'no' | 'busy' | 'wrong' | 'failed'>('no')
  const set = (p: Partial<Accusation>) => { setA({ ...a, ...p }); setSent('no') }
  const left = MAX_STRIKES - g.strikes
  const full = a.suspect !== undefined && a.weapon !== undefined && a.motive !== undefined && a.time !== undefined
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
      <Tip>Phải đúng cả bốn điều. Nếu sai, bạn sẽ không được biết sai ở đâu. Hãy thống nhất với đồng đội trước.</Tip>
      <section>
        <h3 className="ta-sub">1. Hung thủ là ai?</h3>
        <div className="ta-people">
          {c.suspects.map((s, i) => (
            <button key={s.face} type="button" className="ta-person" aria-pressed={a.suspect === i} onClick={() => set({ suspect: i })}>
              <img src={faceUrl(s.face)} alt="" /><b>{s.name}</b>
            </button>
          ))}
        </div>
      </section>
      <section><h3 className="ta-sub">2. Hung khí nào?</h3><ValuePicker cat="weapon" values={c.values.weapon} picked={a.weapon} onPick={weapon => set({ weapon })} /></section>
      <section><h3 className="ta-sub">3. Vì sao?</h3><ValuePicker cat="motive" values={c.values.motive} picked={a.motive} onPick={motive => set({ motive })} /></section>
      <section><h3 className="ta-sub">4. Lúc mấy giờ?</h3><ValuePicker cat="time" values={c.values.time} picked={a.time} onPick={time => set({ time })} /></section>
      {sent === 'wrong' && <Tip kind="bad">Có điều gì đó không khớp. Còn {left} lần buộc tội.</Tip>}
      {sent === 'failed' && <Tip kind="bad">Chưa gửi được lời buộc tội. Kiểm tra mạng rồi thử lại.</Tip>}
      <button type="button" className="ta-btn wide" disabled={!full || sent === 'busy'} onClick={() => void send()}>
        {full ? `Buộc tội ${c.suspects[a.suspect!].name}` : 'Chọn đủ bốn điều để buộc tội'}
      </button>
    </Sheet>
  )
}
