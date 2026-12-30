import { useState, useEffect, useRef } from 'react'
import { Search, X, Eye, Lightbulb } from 'lucide-react'
import { BTN, ensureStyles } from './shared'

interface HintLevel {
  text: string
  delay: number
}

export function HintButton({ hints, accent = '#d4a853', solved = false }: {
  hints: HintLevel[]
  accent?: string
  solved?: boolean
}) {
  ensureStyles()
  const [open, setOpen] = useState(false)
  const [revealed, setRevealed] = useState(0)
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval>>()

  useEffect(() => {
    if (cooldown <= 0) return
    timerRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [cooldown])

  useEffect(() => {
    if (solved) { setOpen(false); setRevealed(0); setCooldown(0) }
  }, [solved])

  function revealNext() {
    if (revealed >= hints.length || cooldown > 0) return
    setRevealed(prev => prev + 1)
    const nextHint = hints[revealed]
    if (nextHint?.delay) setCooldown(nextHint.delay)
  }

  if (solved || hints.length === 0) return null

  return (
    <div style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen(v => !v)} style={{
        ...BTN, width: 36, height: 36, borderRadius: 18,
        background: open ? `${accent}18` : 'rgba(255,255,255,0.03)',
        border: `1.5px solid ${open ? `${accent}40` : 'rgba(255,255,255,0.08)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: open ? `0 0 12px ${accent}15` : 'none',
        transition: 'all 0.2s',
        position: 'relative',
      }}>
        {open ? <X size={14} color={accent} /> : <Search size={14} color={revealed > 0 ? accent : '#555'} />}
        {revealed > 0 && !open && (
          <div style={{
            position: 'absolute', top: -3, right: -3,
            width: 14, height: 14, borderRadius: 7,
            background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontSize: 8, color: '#000', fontWeight: 800 }}>{revealed}</span>
          </div>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute', bottom: 44, left: '50%', transform: 'translateX(-50%)', width: 260,
          background: 'rgba(10,8,15,0.95)', border: `1px solid ${accent}25`,
          borderRadius: 14, padding: 12, backdropFilter: 'blur(20px)',
          boxShadow: `0 8px 30px rgba(0,0,0,0.5), 0 0 20px ${accent}08`,
          zIndex: 100,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <Search size={12} color={accent} />
            <span style={{ fontSize: 10, color: accent, fontWeight: 700, letterSpacing: 1 }}>MANH MỐI</span>
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 9, color: '#555', fontFamily: 'monospace' }}>{revealed}/{hints.length}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
            {hints.map((hint, i) => {
              const isRevealed = i < revealed
              return (
                <div key={i} style={{
                  padding: '8px 10px', borderRadius: 8,
                  background: isRevealed ? `${accent}08` : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${isRevealed ? `${accent}18` : 'rgba(255,255,255,0.04)'}`,
                  display: 'flex', alignItems: 'flex-start', gap: 6,
                }}>
                  <div style={{ flexShrink: 0, marginTop: 1 }}>
                    {isRevealed
                      ? <Eye size={10} color={accent} />
                      : <div style={{ width: 10, height: 10, borderRadius: 5, border: '1.5px solid #333' }} />
                    }
                  </div>
                  {isRevealed ? (
                    <span style={{ fontSize: 11, color: '#b8a888', lineHeight: '1.4' }}>{hint.text}</span>
                  ) : (
                    <span style={{ fontSize: 11, color: '#333', fontStyle: 'italic' }}>Chưa mở khóa</span>
                  )}
                </div>
              )
            })}
          </div>

          {revealed < hints.length && (
            <button type="button" onClick={revealNext} disabled={cooldown > 0} style={{
              ...BTN, width: '100%', padding: '8px 12px', borderRadius: 8,
              background: cooldown > 0 ? 'rgba(255,255,255,0.02)' : `${accent}10`,
              border: `1px solid ${cooldown > 0 ? 'rgba(255,255,255,0.05)' : `${accent}25`}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              opacity: cooldown > 0 ? 0.5 : 1,
              transition: 'all 0.2s',
            }}>
              <Lightbulb size={12} color={cooldown > 0 ? '#555' : accent} />
              {cooldown > 0 ? (
                <span style={{ fontSize: 11, color: '#555', fontFamily: 'monospace' }}>Đợi {cooldown}s...</span>
              ) : (
                <span style={{ fontSize: 11, color: accent, fontWeight: 600 }}>Mở gợi ý tiếp</span>
              )}
            </button>
          )}

          {revealed >= hints.length && (
            <div style={{ textAlign: 'center', padding: '4px 0' }}>
              <span style={{ fontSize: 10, color: '#555' }}>Hết gợi ý — trao đổi với đồng đội!</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function generateHints(puzzleType: string, role: 'A' | 'B', params: Record<string, unknown>): HintLevel[] {
  switch (puzzleType) {
    case 'starmap': {
      const targets = (params.targets ?? []) as number[]
      const grid = (params.grid ?? []) as string[]
      const myTargets = role === 'A' ? targets.slice(0, Math.ceil(targets.length / 2)) : targets.slice(Math.ceil(targets.length / 2))
      return [
        { text: 'Hãy quan sát kỹ từng ô — một số vật thể ẩn trong bóng tối', delay: 15 },
        { text: `Bạn cần tìm ${myTargets.length} vật thể. Đồng đội tìm phần còn lại`, delay: 20 },
        { text: `Thử tìm ở hàng ${Math.floor(myTargets[0] / 6) + 1}`, delay: 30 },
      ]
    }
    case 'freq': {
      const sequence = (params.sequence ?? []) as number[]
      const names = ['🔴', '🔵', '🟢', '🟡', '🟣', '⚪']
      return [
        { text: 'Mỗi người chơi biết một nửa chuỗi. Trao đổi!', delay: 15 },
        { text: `Chuỗi có ${sequence.length} bước. Nhập từ trái sang phải`, delay: 20 },
        { text: role === 'A' ? `Bước 1 là ${names[sequence[0]]}` : `Bước 2 là ${names[sequence[1]]}`, delay: 30 },
      ]
    }
    case 'switches': {
      return [
        { text: 'Bấm 1 ô sẽ đổi trạng thái ô đó và 4 ô xung quanh', delay: 15 },
        { text: 'Mục tiêu: tắt TẤT CẢ đèn (không còn ô sáng)', delay: 20 },
        { text: 'Thử bấm các ô ở góc trước', delay: 25 },
      ]
    }
    case 'tank': {
      return [
        { text: 'Chọn 1 mục bên trái, rồi chọn mục bên phải để nối', delay: 10 },
        { text: 'Mỗi người biết 1 nửa đáp án. Chat để trao đổi!', delay: 20 },
        { text: 'Nếu nối sai, bấm lại mục bên trái để bỏ chọn', delay: 15 },
      ]
    }
    case 'reactor': {
      return [
        { text: 'Xoay các ống để tạo đường nối từ trái sang phải', delay: 15 },
        { text: 'Chỉ cần đúng các ô trên đường path (sáng vàng)', delay: 20 },
        { text: 'Bấm vào ô để xoay 90°. Xoay đến khi ống thẳng hàng', delay: 25 },
      ]
    }
    case 'wave': {
      return [
        { text: 'Đoán mã gồm 5 vị trí, mỗi vị trí là 1 biểu tượng', delay: 15 },
        { text: '● xanh = đúng vị trí, ○ vàng = có nhưng sai vị trí', delay: 20 },
        { text: 'Dùng thông tin loại trừ từ các lần đoán trước', delay: 25 },
      ]
    }
    case 'coords': {
      return [
        { text: 'Người A thấy tường ngang, người B thấy tường dọc', delay: 15 },
        { text: 'Phải chat để biết đường đi — không ai thấy hết!', delay: 20 },
        { text: 'Di chuyển bằng mũi tên. Đến ô cuối cùng (cửa) để thắng', delay: 10 },
      ]
    }
    case 'dish': {
      return [
        { text: 'Mỗi biểu tượng = 1 chữ cái. Bấm để xoay chữ cái', delay: 15 },
        { text: 'Các manh mối cho biết 1 số ký hiệu → chữ cái', delay: 20 },
        { text: 'Trao đổi manh mối với đồng đội để ghép đủ bảng mã', delay: 25 },
      ]
    }
    case 'cargo': {
      return [
        { text: 'Hai người xem 2 bảng khác nhau. Tìm ô khác biệt!', delay: 15 },
        { text: `Có ${5} ô khác biệt. Đánh dấu tất cả`, delay: 20 },
        { text: 'Chat cho nhau biết bảng mình thấy gì ở từng ô', delay: 25 },
      ]
    }
    case 'colorLock': {
      return [
        { text: 'Bấm ô để đổi màu. Mỗi người thấy 1 nửa màu đích', delay: 15 },
        { text: 'Ô có chấm nhỏ góc = bạn thấy màu đích ô đó', delay: 20 },
        { text: 'Chat cho đồng đội biết màu đích các ô bạn thấy', delay: 25 },
      ]
    }
    case 'launch': {
      return [
        { text: 'Sắp xếp các biểu tượng theo thứ tự đúng', delay: 15 },
        { text: 'Bấm 2 mục để hoán đổi vị trí', delay: 10 },
        { text: 'Manh mối từ các phòng trước chứa thứ tự — xem nhật ký!', delay: 25 },
      ]
    }
    case 'ignition': {
      return [
        { text: `Nhập mã ${8} số chính xác`, delay: 10 },
        { text: 'Mỗi người biết 1 nửa mã. Chat để ghép!', delay: 20 },
        { text: 'Nhập từ trái sang phải. Bấm Xóa nếu sai', delay: 15 },
      ]
    }
    default:
      return []
  }
}
