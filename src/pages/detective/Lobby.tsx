import { useState } from 'react'
import { Lock, Star } from 'lucide-react'
import { roomUrl } from './assets'
import { CAMPAIGN_SIZES, type DetRole, type Difficulty } from './case'
import { CAMPAIGN_TITLE, CHAPTERS } from './content'
import type { RoomState } from './state'

const NEWS = ['Đồ vật phải kết hợp', 'Nghi phạm di chuyển trong đêm', 'Hung thủ có đồng phạm', 'Vừa di chuyển, vừa có đồng phạm', 'Cần vật chứng của cả bốn vụ']

const LEVELS: { id: Difficulty; name: string; note: string }[] = [
  { id: 'easy', name: 'Dễ', note: '4 đến 5 nghi phạm' },
  { id: 'medium', name: 'Vừa', note: '4 đến 6 nghi phạm' },
  { id: 'hard', name: 'Khó', note: '5 đến 6 nghi phạm' },
]

export function Stars({ n, size = 17 }: { n: number; size?: number }) {
  return <span className="ta-stars" aria-label={`${n} sao`}>{[1, 2, 3].map(i => <Star key={i} size={size} fill={i <= n ? 'currentColor' : 'none'} />)}</span>
}

export default function Lobby({ room, role, roomId, onStart }: {
  room: RoomState; role: DetRole; roomId: string; onStart: (d: Difficulty, chapter: number) => Promise<void>
}) {
  // a case opens when the one before it is solved
  const reached = CHAPTERS.findIndex((_, i) => !room.stars[`c${i}`])
  const newest = reached < 0 ? CHAPTERS.length - 1 : reached
  const [level, setLevel] = useState<Difficulty>('medium')
  const [picked, setPicked] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const chapter = picked ?? newest
  const both = room.players.length === 2
  const start = async () => {
    setBusy(true)
    setFailed(false)
    try { await onStart(level, chapter) } catch { setFailed(true) }
    setBusy(false)
  }
  return (
    <div className="ta-lobby" style={{ backgroundImage: `linear-gradient(#120c08a8, #120c08f0 60%), url(${roomUrl(CHAPTERS[chapter].places[0].pano)})` }}>
      <div className="ta-lobby-in">
        <header>
          <h1>Trọng Án</h1>
          <p style={{ fontSize: 18, color: '#e9cf98' }}>Hồ sơ {CAMPAIGN_TITLE}</p>
        </header>
        <p style={{ maxWidth: 620 }}>
          Hai thám tử, mỗi người thấy một nửa sự thật. Khám phòng, giải mã, so vân tay, hỏi cung rồi cùng nhau tìm ra hung thủ.
          Nói chuyện với nhau là cách duy nhất để phá án.
        </p>
        <div className="ta-duo">
          {(['A', 'B'] as const).map(r => {
            const p = room.players.find(x => x.role === r)
            return <div key={r}><b>{p?.name ?? 'Đang chờ…'}</b><span>{r === role ? 'Bạn' : p ? 'Đồng đội đã vào' : `Mời vào phòng ${roomId}`}</span></div>
          })}
        </div>
        <div className="ta-cases">
          {CHAPTERS.map((ch, i) => (
            <button key={ch.title} type="button" className="ta-case" disabled={i > newest} aria-pressed={i === chapter} onClick={() => setPicked(i)}>
              <img className="bg" src={roomUrl(ch.places[0].pano)} alt="" />
              <div>
                {i > newest && <Lock size={20} />}
                <b>{i + 1}. {ch.title}</b>
                <span>{i > newest ? 'Phá vụ trước để mở' : `${ch.place}, ${CAMPAIGN_SIZES[level][i]} nghi phạm`}</span>
                {i <= newest && <span style={{ color: '#ffd98a' }}>{NEWS[i]}</span>}
                {room.stars[`c${i}`] && <Stars n={room.stars[`c${i}`]} />}
              </div>
            </button>
          ))}
        </div>
        <div className="ta-seg" role="radiogroup" aria-label="Độ khó">
          {LEVELS.map(l => (
            <button key={l.id} type="button" role="radio" aria-checked={level === l.id} onClick={() => setLevel(l.id)}><b>{l.name}</b><span>{l.note}</span></button>
          ))}
        </div>
        <button type="button" className="ta-btn wide" disabled={!both || busy} onClick={() => void start()}>
          {both ? `Mở hồ sơ “${CHAPTERS[chapter].title}”` : 'Chờ đồng đội vào phòng'}
        </button>
        {failed && <p role="alert">Chưa mở được hồ sơ. Kiểm tra mạng rồi thử lại.</p>}
      </div>
    </div>
  )
}
