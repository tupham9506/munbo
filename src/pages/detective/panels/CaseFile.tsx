import { faceUrl } from '../assets'
import { CHAPTERS } from '../content'
import { CATEGORIES } from '../solver'
import { CAT_NAME, Pic, Sheet, Tip } from '../ui'
import type { PanelProps } from './types'

export default function CaseFile({ c, g, onClose }: PanelProps) {
  return (
    <Sheet title={c.chapter.title} subtitle={`${c.chapter.place}. Nạn nhân: ${c.chapter.victim}`} img="clipboard" onClose={onClose}>
      <p style={{ fontSize: 16 }}>{c.chapter.intro}</p>
      <Tip>
        Mỗi nghi phạm ở <b>một nơi</b>, vào <b>một giờ</b>, có <b>một động cơ</b> và mang <b>một hung khí</b>. Không ai trùng ai.
        Hung thủ là người ở đúng hiện trường.
      </Tip>
      <section>
        <h3 className="ta-sub">{c.n} nghi phạm</h3>
        <div className="ta-people">
          {c.suspects.map(s => (
            <div className="ta-person" key={s.face}><img src={faceUrl(s.face)} alt="" /><b>{s.name}</b><span>{s.trait}</span></div>
          ))}
        </div>
      </section>
      {CATEGORIES.map(cat => (
        <section key={cat}>
          <h3 className="ta-sub">{CAT_NAME[cat]}</h3>
          <div className="ta-vals">
            {c.values[cat].map(v => <div className="ta-val" key={v.name}><Pic cat={cat} value={v} size={64} />{v.name}</div>)}
          </div>
        </section>
      ))}
      {g.chapter > 0 && (
        <section>
          <h3 className="ta-sub">Những vụ trước</h3>
          <div className="ta-slips">
            {CHAPTERS.slice(0, g.chapter).map(ch => <div className="ta-thread" key={ch.title}><b>{ch.title}.</b> {ch.thread}</div>)}
          </div>
        </section>
      )}
    </Sheet>
  )
}
