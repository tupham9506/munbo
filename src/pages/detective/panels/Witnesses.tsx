import { faceUrl } from '../assets'
import { claimText } from '../case'
import { Sheet, Tip } from '../ui'
import type { Trust } from '../state'
import type { PanelProps } from './types'

const TAGS: { t: Trust; label: string; color: string }[] = [
  { t: 1, label: 'Nói thật', color: '#2f7d55' },
  { t: 2, label: 'Nói dối', color: '#b3352a' },
]

export default function Witnesses({ c, g, role, partner, patch, onClose }: PanelProps) {
  const other = partner || 'Đồng đội'
  return (
    <Sheet title="Phòng thẩm vấn" subtitle="Mỗi người lấy lời khai của một nửa nghi phạm" img="portable_cassette_player" tone="#5d3f86" onClose={onClose}>
      {c.rules.accomplice
        ? <Tip kind="bad"><b>Có hai kẻ nói dối: hung thủ và người bao che. Cả hai nói dối trong mọi câu, những người còn lại luôn nói thật.</b> “Vô tội” nghĩa là không thuộc hai người đó.</Tip>
        : <Tip><b>Hung thủ nói dối trong mọi câu. Người vô tội luôn nói thật.</b> Đọc lời khai cho nhau và tìm người mà mọi câu đều phải sai.</Tip>}
      <div style={{ display: 'grid', gap: 13, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))' }}>
        {c.suspects.map((s, i) => {
          const said = c.statements.filter(x => x.speaker === i)
          const mine = c.interviewer[i] === role
          const trust = g.trust[`s${i}`] ?? 0
          return (
            <article className="ta-talk" key={s.face}>
              <div><img src={faceUrl(s.face)} alt="" /></div>
              <div>
                <h3>{s.name}</h3>
                {said.length === 0 ? <p className="ta-note">Từ chối khai với cả hai người.</p>
                  : mine ? said.map((x, k) => <p className="ta-say" key={k}>“{claimText(c, x)}”</p>)
                    : <p className="ta-note">{other} đang lấy lời khai người này ({said.length} câu). Hãy hỏi {other}.</p>}
                <div className="ta-trust">
                  {TAGS.map(({ t, label, color }) => (
                    <button key={t} type="button" aria-pressed={trust === t} style={{ '--c': color } as React.CSSProperties}
                      onClick={() => patch({ [`trust/s${i}`]: trust === t ? 0 : t })}>{label}</button>
                  ))}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </Sheet>
  )
}
