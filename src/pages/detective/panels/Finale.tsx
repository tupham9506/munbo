import { useState } from 'react'
import { Anchor, Crown, Feather, Flame, type LucideIcon } from 'lucide-react'
import { CHAPTERS } from '../content'
import { useDraft } from '../draft'
import { machineCode, type Letters, type Seal } from '../minigames'
import { Clock, Dial, Sheet, Tip } from '../ui'
import type { PanelProps } from './types'

const SEAL: Record<Seal, { name: string; Icon: LucideIcon }> = {
  anchor: { name: 'mỏ neo', Icon: Anchor }, crown: { name: 'vương miện', Icon: Crown },
  feather: { name: 'lông vũ', Icon: Feather }, flame: { name: 'ngọn lửa', Icon: Flame },
}

function WaxSeal({ seal, size }: { seal: Seal; size: number }) {
  const { Icon } = SEAL[seal]
  return (
    <span style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center' }}>
      <svg viewBox="0 0 100 100" width={size} height={size} style={{ position: 'absolute' }} aria-hidden="true">
        <path d="M50 3c12-2 17 7 27 11s18 9 18 21-1 15 2 26-7 19-16 25-18 12-31 11-22-2-31-10S4 73 4 61s-3-17 2-28 13-14 21-20S38 5 50 3Z" fill="#9d2219" />
        <circle cx="50" cy="50" r="33" fill="#b82f23" stroke="#7d1810" strokeWidth="3" />
      </svg>
      <Icon size={size * 0.4} color="#ffd9c9" strokeWidth={2.4} style={{ position: 'relative' }} />
    </span>
  )
}

type Props = PanelProps & { letters: Letters }

/** Evidence kept from earlier cases. A reads the postmarks, B the seals. */
export function LettersPanel({ g, role, partner, letters, onClose }: Props) {
  const other = partner || 'Đồng đội'
  return (
    <Sheet title="Thư nặc danh" subtitle="Vật chứng giữ lại từ những vụ trước" img="postcard_set_01" tone="#7d3b4f" onClose={onClose}>
      <p style={{ fontSize: 16 }}>Hung thủ nào cũng từng nhận một lá thư như thế này. {role === 'A'
        ? <>Bạn đọc được <b>giờ đóng dấu bưu điện</b>. {other} nhìn thấy con dấu sáp.</>
        : <>Bạn nhìn thấy <b>con dấu sáp</b>. {other} đọc được giờ đóng dấu bưu điện.</>}</p>
      <div className="ta-letters">
        {CHAPTERS.slice(0, Math.min(g.chapter, 4)).map((ch, i) => (
          <div className="ta-letter" key={ch.title}>
            {role === 'A' ? <Clock hour={letters.hour[i]} size={92} color="#7d3b4f" /> : <WaxSeal seal={letters.seal[i]} size={92} />}
            <div><b>Thư vụ {i + 1}</b><br />{role === 'A' ? `${letters.hour[i]} giờ` : `Dấu ${SEAL[letters.seal[i]].name}`}</div>
          </div>
        ))}
      </div>
      {g.chapter < 4 && <Tip>Cứ giữ lấy. Đến vụ cuối cùng, những lá thư này sẽ có ích.</Tip>}
    </Sheet>
  )
}

/** Four drawers, four seals, four hours: needs the letters of all four earlier cases. */
export function MachinePanel({ g, role, partner, patch, letters, onClose }: Props) {
  const code = machineCode(letters)
  const [set, setSet] = useDraft({ g, role }, 'machine', [12, 12, 12, 12])
  const [wrong, setWrong] = useState(false)
  const other = partner || 'đồng đội'
  return (
    <Sheet title="Cỗ máy của ông Hồi" subtitle="Bốn ngăn, bốn con dấu, bốn giờ" img="mantel_clock_01" tone="#4b3a78" onClose={onClose}>
      {g.machineSolved ? (
        <Tip kind="good">Cỗ máy đã mở. Mỗi người có thêm một manh mối cuối cùng trong sổ tay.</Tip>
      ) : role === 'A' ? (
        <>
          <p style={{ fontSize: 16 }}>Mỗi ngăn đóng một con dấu, giống dấu trên những lá thư nặc danh. {other} đang giữ các nút vặn giờ.</p>
          <div className="ta-letters">
            {letters.drawers.map((s, i) => <div className="ta-letter" key={s}><WaxSeal seal={s} size={92} /><div><b>Ngăn {i + 1}</b><br />Dấu {SEAL[s].name}</div></div>)}
          </div>
          <Tip>Đọc con dấu từng ngăn cho {other}. {other} biết dấu nào thuộc lá thư nào, còn bạn biết lá thư đó đóng dấu lúc mấy giờ.</Tip>
        </>
      ) : (
        <>
          <p style={{ fontSize: 16 }}>Vặn mỗi ngăn đến đúng giờ của lá thư có cùng con dấu. {other} nhìn thấy con dấu trên từng ngăn.</p>
          <div className="ta-dials">
            {set.map((h, i) => (
              <div key={i} style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
                <b>Ngăn {i + 1}</b><Clock hour={h} size={66} color="#4b3a78" />
                <Dial label={`Ngăn ${i + 1}`} value={h} min={1} max={12} onChange={v => { setSet(set.map((x, k) => (k === i ? v : x))); setWrong(false) }} />
              </div>
            ))}
          </div>
          {wrong && <Tip kind="bad">Bánh răng khựng lại. Ít nhất một ngăn chưa đúng giờ.</Tip>}
          <button type="button" className="ta-btn wide" onClick={() => (set.every((h, i) => h === code[i]) ? patch({ machineSolved: true }) : setWrong(true))}>Khởi động cỗ máy</button>
        </>
      )}
    </Sheet>
  )
}
