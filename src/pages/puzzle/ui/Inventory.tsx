import { useState } from 'react'
import { Package, X, ChevronDown, ChevronUp } from 'lucide-react'
import { BTN, ensureStyles } from './shared'

export interface InventoryItem {
  id: string
  icon: string
  name: string
  description: string
  room: number
  usedIn?: string
}

const ROOM_ITEMS: Record<number, InventoryItem[]> = {
  1: [
    { id: 'star_chart', icon: '🗺️', name: 'Bản đồ sao', description: 'Bản đồ cổ hiển thị vị trí các chòm sao. Có vết mực đánh dấu 3 điểm.', room: 1 },
    { id: 'freq_crystal', icon: '💎', name: 'Tinh thể tần số', description: 'Tinh thể phát sáng theo nhịp lặp lại. Có thể liên quan đến chuỗi tín hiệu.', room: 1 },
    { id: 'pilot_log', icon: '📔', name: 'Nhật ký phi công', description: 'Trang cuối ghi: "Nhớ thứ tự bấm: đỏ trước, xanh sau..."', room: 1 },
    { id: 'broken_compass', icon: '🧭', name: 'La bàn hỏng', description: 'Kim la bàn chỉ sai hướng. Trên mặt khắc ký hiệu lạ.', room: 1 },
  ],
  2: [
    { id: 'circuit_board', icon: '🔌', name: 'Bo mạch', description: 'Bo mạch bị đứt dây. Các LED trên bo cho thấy pattern bật/tắt.', room: 2 },
    { id: 'pair_manual', icon: '📋', name: 'Sổ kỹ thuật', description: 'Liệt kê cặp linh kiện tương thích. Một số dòng bị mờ.', room: 2 },
    { id: 'wire_spool', icon: '🧵', name: 'Cuộn dây', description: 'Dây đồng để nối mạch. Có 7 đoạn với 7 màu khác nhau.', room: 2 },
    { id: 'battery_pack', icon: '🔋', name: 'Bộ pin', description: 'Bộ pin dự phòng. Trên nhãn ghi: "Chỉ dùng khi tất cả đèn tắt."', room: 2 },
  ],
  3: [
    { id: 'pipe_wrench', icon: '🔧', name: 'Cờ lê ống', description: 'Dùng để xoay các ống nối. Trên cán khắc "xoay theo chiều kim đồng hồ 90°."', room: 3 },
    { id: 'color_wheel', icon: '🎨', name: 'Vòng màu', description: 'Đĩa tròn với 7 màu. Mỗi màu có ký hiệu riêng ở mặt sau.', room: 3 },
    { id: 'reactor_manual', icon: '📖', name: 'Hướng dẫn lò phản ứng', description: 'Sơ đồ cho thấy dòng chảy phải đi từ trái sang phải.', room: 3 },
    { id: 'code_fragment', icon: '🧩', name: 'Mảnh mã', description: 'Mảnh giấy ghi: "... ● ● ○ ..." — dấu tròn đen = đúng vị trí.', room: 3 },
  ],
  4: [
    { id: 'maze_map', icon: '🗺️', name: 'Sơ đồ khoang', description: 'Bản vẽ mê cung nhưng chỉ hiện một nửa tường (ngang hoặc dọc).', room: 4 },
    { id: 'cipher_disk', icon: '🔮', name: 'Đĩa giải mã', description: 'Đĩa xoay với ký hiệu và chữ cái. Giúp dịch ký hiệu → chữ cái.', room: 4 },
    { id: 'walkie_talkie', icon: '📻', name: 'Bộ đàm', description: 'Phát tín hiệu morse. Dịch ra: "TƯỜNG NGANG CHO A, DỌC CHO B."', room: 4 },
    { id: 'keycard_a', icon: '🪪', name: 'Thẻ từ A', description: 'Thẻ từ bị trầy. Trên có dãy ký hiệu cổ: 🌙⭐🔥💧.', room: 4 },
  ],
  5: [
    { id: 'scanner', icon: '🔍', name: 'Máy quét', description: 'Máy quét so sánh. Hiện "5 khác biệt phát hiện" nhưng không chỉ vị trí.', room: 5 },
    { id: 'pattern_sample', icon: '🧪', name: 'Mẫu hình', description: 'Mẫu hình với 5 màu. Một nửa bị che — chỉ thấy 1 phần pattern.', room: 5 },
    { id: 'cargo_manifest', icon: '📦', name: 'Phiếu hàng', description: 'Liệt kê vật phẩm trong khoang. Một số mục bị đánh dấu khác biệt.', room: 5 },
    { id: 'uv_light', icon: '🔦', name: 'Đèn UV', description: 'Chiếu UV lên bề mặt sẽ hiện chữ ẩn. Trên sàn ghi: "SO SÁNH VỚI ĐỒNG ĐỘI."', room: 5 },
  ],
  6: [
    { id: 'launch_sequence', icon: '📜', name: 'Trình tự phóng', description: 'Giấy ghi thứ tự nhưng bị xé mất nửa. Phần còn lại: "🌙 đầu tiên... 🔥 trước 💧..."', room: 6 },
    { id: 'ignition_key', icon: '🔑', name: 'Chìa khóa khởi động', description: 'Chìa kim loại với 8 rãnh. Mỗi rãnh sâu khác nhau = 1 số.', room: 6 },
    { id: 'final_note', icon: '📝', name: 'Lá thư cuối', description: '"Nếu bạn đọc được... hãy khởi động bằng mã __ __ __ __ __ __ __ __. Mỗi người biết 4 số."', room: 6 },
    { id: 'escape_pod_key', icon: '🛸', name: 'Thẻ pod thoát', description: 'Thẻ mở khóa pod thoát. Chỉ hoạt động sau khi nhập đúng mã phóng.', room: 6 },
  ],
}

export function getItemsForRoom(room: number): InventoryItem[] {
  return ROOM_ITEMS[room] ?? []
}

export function InventoryBar({ currentRoom, discoveredItems, onItemClick, accent = '#d4a853' }: {
  currentRoom: number
  discoveredItems: Set<string>
  onItemClick: (item: InventoryItem) => void
  accent?: string
}) {
  ensureStyles()
  const [expanded, setExpanded] = useState(false)
  const allItems = Array.from({ length: currentRoom }, (_, i) => getItemsForRoom(i + 1)).flat()
  const discovered = allItems.filter(item => discoveredItems.has(item.id))
  const undiscovered = allItems.length - discovered.length

  if (allItems.length === 0) return null

  return (
    <div style={{
      background: 'rgba(10,8,15,0.9)', borderTop: `1px solid ${accent}15`,
      backdropFilter: 'blur(20px)',
    }}>
      <button type="button" onClick={() => setExpanded(v => !v)} style={{
        ...BTN, width: '100%', padding: '6px 16px',
        display: 'flex', alignItems: 'center', gap: 6,
      }}>
        <Package size={12} color={accent} />
        <span style={{ fontSize: 10, color: accent, fontWeight: 700, letterSpacing: 0.5 }}>VẬT PHẨM</span>
        <span style={{ fontSize: 9, color: '#555', fontFamily: 'monospace' }}>
          {discovered.length}/{allItems.length}
        </span>
        {undiscovered > 0 && (
          <span style={{ fontSize: 9, color: '#666', marginLeft: 2 }}>({undiscovered} chưa tìm)</span>
        )}
        <div style={{ flex: 1 }} />
        {expanded ? <ChevronDown size={12} color="#555" /> : <ChevronUp size={12} color="#555" />}
      </button>

      {expanded && (
        <div style={{ padding: '0 12px 10px', maxHeight: 200, overflowY: 'auto' }}>
          {discovered.length === 0 ? (
            <div style={{ padding: '12px 0', textAlign: 'center' }}>
              <span style={{ fontSize: 11, color: '#444' }}>Chưa tìm thấy vật phẩm nào. Khám phá phòng!</span>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
              {discovered.map(item => (
                <button key={item.id} type="button" onClick={() => onItemClick(item)} style={{
                  ...BTN, padding: '8px 4px', borderRadius: 10,
                  background: `${accent}06`, border: `1px solid ${accent}15`,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                  transition: 'all 0.15s',
                }}>
                  <span style={{ fontSize: 20 }}>{item.icon}</span>
                  <span style={{ fontSize: 8, color: '#888', textAlign: 'center', lineHeight: '1.2' }}>{item.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function ItemDetail({ item, onClose, accent = '#d4a853' }: {
  item: InventoryItem; onClose: () => void; accent?: string
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(0,0,0,0.85)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, backdropFilter: 'blur(8px)',
    }} onClick={onClose}>
      <div style={{
        background: 'rgba(15,12,20,0.98)', border: `1px solid ${accent}25`,
        borderRadius: 20, padding: 24, maxWidth: 300, width: '100%',
        boxShadow: `0 20px 60px rgba(0,0,0,0.6), 0 0 30px ${accent}08`,
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 50, height: 50, borderRadius: 14,
              background: `radial-gradient(circle, ${accent}18, ${accent}06)`,
              border: `2px solid ${accent}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 0 15px ${accent}10`,
            }}>
              <span style={{ fontSize: 28 }}>{item.icon}</span>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: accent }}>{item.name}</span>
              <span style={{ fontSize: 10, color: '#555' }}>Phòng {item.room}</span>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{
            ...BTN, width: 28, height: 28, borderRadius: 14,
            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <X size={12} color="#666" />
          </button>
        </div>

        <div style={{
          padding: '14px 12px', borderRadius: 12,
          background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
          borderLeft: `3px solid ${accent}30`,
        }}>
          <span style={{ fontSize: 12, color: '#a09888', lineHeight: '1.6' }}>{item.description}</span>
        </div>

        {item.usedIn && (
          <div style={{ marginTop: 12, padding: '8px 10px', borderRadius: 8, background: 'rgba(74,222,128,0.06)', border: '1px solid rgba(74,222,128,0.15)' }}>
            <span style={{ fontSize: 10, color: '#4ade80' }}>✓ Đã sử dụng trong: {item.usedIn}</span>
          </div>
        )}
      </div>
    </div>
  )
}

export function DiscoveryPopup({ item, onCollect, accent = '#d4a853' }: {
  item: InventoryItem; onCollect: () => void; accent?: string
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, backdropFilter: 'blur(8px)',
    }}>
      <div style={{
        background: 'rgba(15,12,20,0.98)', border: `1px solid ${accent}30`,
        borderRadius: 20, padding: 24, maxWidth: 280, width: '100%',
        textAlign: 'center',
        boxShadow: `0 20px 60px rgba(0,0,0,0.6), 0 0 40px ${accent}12`,
        animation: 'pp-pop 0.5s ease-out',
      }}>
        <div style={{
          width: 64, height: 64, borderRadius: 20, margin: '0 auto 16px',
          background: `radial-gradient(circle, ${accent}20, ${accent}08)`,
          border: `2px solid ${accent}40`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 0 20px ${accent}15`,
          animation: 'pp-pulse 2s ease-in-out infinite',
        }}>
          <span style={{ fontSize: 32 }}>{item.icon}</span>
        </div>
        <span style={{ display: 'block', fontSize: 10, color: accent, fontWeight: 700, letterSpacing: 1, marginBottom: 4 }}>PHÁT HIỆN</span>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: '#e2e0d8', marginBottom: 8 }}>{item.name}</span>
        <span style={{ display: 'block', fontSize: 11, color: '#888', lineHeight: '1.5', marginBottom: 16 }}>{item.description}</span>
        <button type="button" onClick={onCollect} style={{
          ...BTN, width: '100%', padding: '10px 20px', borderRadius: 12,
          background: `linear-gradient(135deg, ${accent}20, ${accent}10)`,
          border: `1.5px solid ${accent}40`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          boxShadow: `0 0 15px ${accent}10`,
        }}>
          <Package size={14} color={accent} />
          <span style={{ fontSize: 13, color: accent, fontWeight: 700 }}>Thu thập</span>
        </button>
      </div>
    </div>
  )
}
