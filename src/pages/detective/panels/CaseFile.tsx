import { faceUrl } from '../assets'
import { CHAPTERS } from '../content'
import { Pic, catName, Sheet, Tip } from '../ui'
import type { PanelProps } from './types'

export default function CaseFile({ c, g, onClose }: PanelProps) {
  return (
    <Sheet title={c.chapter.title} subtitle={`${c.chapter.place}. Nạn nhân: ${c.chapter.victim}`} img="clipboard" onClose={onClose}>
      <p style={{ fontSize: 16 }}>{c.chapter.intro}</p>
      <Tip>
        {c.rules.moves
          ? <>Mỗi nghi phạm <b>rời một nơi</b>, <b>đến một nơi</b> ngay cạnh, vào <b>một giờ</b>, có <b>một động cơ</b> và mang <b>một hung khí</b>. Không ai trùng ai. Hung thủ là người đã đến hiện trường.</>
          : <>Mỗi nghi phạm ở <b>một nơi</b>, vào <b>một giờ</b>, có <b>một động cơ</b> và mang <b>một hung khí</b>. Không ai trùng ai. Hung thủ là người ở đúng hiện trường.</>}
      </Tip>
      {c.rules.accomplice && <Tip kind="bad">Vụ này có <b>đồng phạm</b>: một người nữa bao che cho hung thủ. Cả hai đều nói dối trong mọi câu.</Tip>}
      <section>
        <h3 className="ta-sub">{c.n} nghi phạm</h3>
        <div className="ta-people">
          {c.suspects.map(s => (
            <div className="ta-person" key={s.face}><img src={faceUrl(s.face)} alt="" /><b>{s.name}</b><span>{s.trait}</span></div>
          ))}
        </div>
      </section>
      {c.cats.filter(cat => cat !== 'before').map(cat => (
        <section key={cat}>
          <h3 className="ta-sub">{cat === 'location' ? 'Nơi' : catName(c, cat)}</h3>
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
