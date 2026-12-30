import { faceUrl, objectUrl, textureUrl } from './assets'
import type { CaseData, DetRole } from './case'
import type { BoardConfig, CardState } from './DetectiveScene'
import { MAX_STRIKES, isOpen, roomProgress, type GameState, type LockId } from './state'

export type PanelId = 'case' | 'rooms' | 'notes' | 'cipher' | 'lab' | 'witness' | 'chest' | 'grid' | 'accuse'

/** Why a card is still locked, in the player's words. */
export const LOCK_REASON: Record<LockId, string> = {
  lab: 'Cần giải bức điện mật trước.',
  chest: 'Cần giải bức điện mật trước.',
  witness: 'Cần tìm chủ nhân dấu tay ở phòng lab trước.',
  accuse: 'Cần có lời khai và mở được rương trước.',
}

export function boardFor(c: CaseData, g: GameState, role: DetRole): BoardConfig {
  const rooms = roomProgress(c, g, role)
  const lock = (id: LockId, done: boolean): CardState => (!isOpen(g, id) ? 'locked' : done ? 'done' : 'open')
  const card = (id: PanelId, title: string, note: string, img: string, tone: string, state: CardState, x: number, y: number, tilt: number) =>
    ({ id, title, note, img: objectUrl(img), tone, state, x, y, tilt })
  const chestOpen = isOpen(g, 'chest'), labOpen = isOpen(g, 'lab')
  return {
    wood: textureUrl('dark_wood'),
    links: [['cipher', 'lab'], ['lab', 'witness'], ['cipher', 'chest'], ['witness', 'accuse'], ['chest', 'accuse']],
    people: c.suspects.map((s, i) => ({ face: faceUrl(s.face), name: s.name, trust: g.trust[`s${i}`] ?? 0 })),
    cards: [
      card('case', 'Hồ sơ vụ án', c.chapter.place, 'clipboard', '#6b4a2a', 'open', 190, 160, -2),
      card('rooms', 'Khám phòng', `Manh mối: ${rooms.found}/${rooms.total}`, 'magnifying_glass_01', '#1f6f63', rooms.found === rooms.total ? 'done' : 'open', 540, 168, 1.2),
      card('notes', 'Sổ tay của bạn', 'Mọi thứ bạn đã tìm', 'binder_notebook', '#2f5f93', 'open', 890, 158, 2),
      card('cipher', 'Bức điện mật', g.cipherSolved ? `Hiện trường: ${c.places[c.crimeLocation].name}` : 'Tìm ra hiện trường', 'vintage_radio_transceiver', '#7a5a1e', g.cipherSolved ? 'done' : 'open', 190, 478, 1.5),
      card('lab', 'Phòng lab', g.printSolved ? 'Đã khớp dấu tay' : labOpen ? 'So dấu vân tay' : 'Đang khóa', 'vintage_microscope', '#157a86', lock('lab', g.printSolved), 540, 486, -1.4),
      card('witness', 'Thẩm vấn', isOpen(g, 'witness') ? 'Ai đang nói dối?' : 'Đang khóa', 'portable_cassette_player', '#5d3f86', lock('witness', false), 890, 476, -1.6),
      card('chest', 'Rương khóa số', g.safeSolved ? 'Đã mở' : chestOpen ? `Mã ${c.safe.code.length} chữ số` : 'Đang khóa', 'treasure_chest', '#8a4b2a', lock('chest', g.safeSolved), 190, 796, -1.2),
      card('grid', 'Bảng suy luận', 'Loại trừ từng khả năng', 'chess_set', '#2f6db0', 'open', 540, 804, 1.6),
      card('accuse', 'Kết án', isOpen(g, 'accuse') ? `Còn ${MAX_STRIKES - g.strikes} lần buộc tội` : 'Đang khóa', 'marble_bust_01', '#9c2c23', lock('accuse', g.verdict === 'solved'), 890, 794, 1.8),
    ],
  }
}

/** The one thing worth doing next. */
export function nextGoal(c: CaseData, g: GameState, role: DetRole, partner: string): { title: string; text: string; open: PanelId } {
  const rooms = roomProgress(c, g, role)
  const other = partner || 'đồng đội'
  if (g.verdict === 'solved') return { title: 'Đã phá án', text: 'Bạn có thể xem lại mọi thứ.', open: 'case' }
  if (!g.cipherSolved) return { title: 'Tìm hiện trường', text: role === 'A' ? `Đọc giờ trên đồng hồ cho ${other}.` : `Hỏi ${other} giờ trên đồng hồ để giải điện.`, open: 'cipher' }
  if (!g.printSolved) return { title: 'So dấu tay', text: role === 'A' ? `Tả dấu tay ở hiện trường cho ${other}.` : `Nghe ${other} tả rồi chọn hồ sơ khớp.`, open: 'lab' }
  if (rooms.found < rooms.total) return { title: 'Khám phòng', text: `Bạn còn ${rooms.total - rooms.found} manh mối chưa tìm.`, open: 'rooms' }
  if (!g.safeSolved) return { title: 'Mở rương', text: `Ghép mẩu giấy của bạn với ${other} để tìm mã.`, open: 'chest' }
  return { title: 'Tìm kẻ nói dối', text: 'Ghép lời khai với manh mối, rồi buộc tội.', open: 'grid' }
}
