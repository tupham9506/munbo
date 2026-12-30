import { faceUrl, objectUrl, textureUrl } from './assets'
import type { CaseData, DetRole } from './case'
import type { BoardConfig, CardState } from './DetectiveScene'
import { MAX_STRIKES, isOpen, roomProgress, type GameState, type LockId } from './state'

export type PanelId = 'case' | 'rooms' | 'notes' | 'cipher' | 'lab' | 'witness' | 'chest' | 'grid' | 'accuse' | 'map' | 'letters' | 'machine'

/** Why a card is still locked, in the player's words. */
export const LOCK_REASON: Record<LockId, string> = {
  lab: 'Cần giải bức điện mật trước.',
  chest: 'Cần giải bức điện mật trước.',
  witness: 'Cần tìm chủ nhân dấu tay ở phòng lab trước.',
  machine: 'Cần mở được rương khóa trước.',
  accuse: 'Chưa đủ bằng chứng. Hãy mở hết các ổ khóa trước.',
}

export function boardFor(c: CaseData, g: GameState, role: DetRole): BoardConfig {
  const rooms = roomProgress(c, g, role)
  const lock = (id: LockId, done: boolean): CardState => (!isOpen(c, g, id) ? 'locked' : done ? 'done' : 'open')
  const card = (id: PanelId, title: string, note: string, img: string, tone: string, state: CardState, x: number, y: number, tilt: number) =>
    ({ id, title, note, img: objectUrl(img), tone, state, x, y, tilt })
  const chestOpen = isOpen(c, g, 'chest'), labOpen = isOpen(c, g, 'lab')
  // the last row depends on what this chapter plays with
  const extra: [PanelId, string, string, string, string, CardState][] = []
  if (c.rules.moves) extra.push(['map', 'Bản đồ', 'Ai đã đi đâu', 'seadogs_compass', '#5f6b2e', 'open'])
  if (g.chapter > 0) extra.push(['letters', 'Thư nặc danh', `${Math.min(g.chapter, 4)} vật chứng cũ`, 'postcard_set_01', '#7d3b4f', 'open'])
  if (c.rules.machine) extra.push(['machine', 'Cỗ máy', !isOpen(c, g, 'machine') ? 'Đang khóa' : g.machineSolved ? 'Đã mở' : 'Bốn ngăn, bốn con dấu', 'mantel_clock_01', '#4b3a78', lock('machine', g.machineSolved)])
  const columns = [[540], [365, 715], [190, 540, 890]][extra.length - 1] ?? []
  return {
    wood: textureUrl('dark_wood'),
    height: extra.length ? 1608 : 1290,
    links: [['cipher', 'lab'], ['lab', 'witness'], ['cipher', 'chest'], ['witness', 'accuse'], ...(c.rules.machine ? [['chest', 'machine'], ['letters', 'machine'], ['machine', 'accuse']] as [string, string][] : [['chest', 'accuse']] as [string, string][])],
    people: c.suspects.map((s, i) => ({ face: faceUrl(s.face), name: s.name, trust: g.trust[`s${i}`] ?? 0 })),
    cards: [
      card('case', 'Hồ sơ vụ án', c.chapter.place, 'clipboard', '#6b4a2a', 'open', 190, 160, -2),
      card('rooms', 'Khám phòng', `Tìm được: ${rooms.found}/${rooms.total}`, 'magnifying_glass_01', '#1f6f63', rooms.found === rooms.total ? 'done' : 'open', 540, 168, 1.2),
      card('notes', 'Sổ tay của bạn', 'Mọi thứ bạn đã tìm', 'binder_notebook', '#2f5f93', 'open', 890, 158, 2),
      card('cipher', 'Bức điện mật', g.cipherSolved ? `Hiện trường: ${c.places[c.crimeLocation].name}` : 'Tìm ra hiện trường', 'vintage_radio_transceiver', '#7a5a1e', g.cipherSolved ? 'done' : 'open', 190, 478, 1.5),
      card('lab', 'Phòng lab', g.printSolved ? 'Đã khớp dấu tay' : labOpen ? 'So dấu vân tay' : 'Đang khóa', 'vintage_microscope', '#157a86', lock('lab', g.printSolved), 540, 486, -1.4),
      card('witness', 'Thẩm vấn', isOpen(c, g, 'witness') ? (c.rules.accomplice ? 'Hai người đang nói dối' : 'Ai đang nói dối?') : 'Đang khóa', 'portable_cassette_player', '#5d3f86', lock('witness', false), 890, 476, -1.6),
      card('chest', 'Rương khóa số', g.safeSolved ? 'Đã mở' : chestOpen ? `Mã ${c.safe.code.length} chữ số` : 'Đang khóa', 'treasure_chest', '#8a4b2a', lock('chest', g.safeSolved), 190, 796, -1.2),
      card('grid', 'Bảng suy luận', 'Loại trừ từng khả năng', 'chess_set', '#2f6db0', 'open', 540, 804, 1.6),
      card('accuse', 'Kết án', isOpen(c, g, 'accuse') ? `Còn ${MAX_STRIKES - g.strikes} lần buộc tội` : 'Đang khóa', 'marble_bust_01', '#9c2c23', lock('accuse', g.verdict === 'solved'), 890, 794, 1.8),
      ...extra.map(([id, title, note, img, tone, state], i) => card(id, title, note, img, tone, state, columns[i], 1112, [-1.5, 1.3, -1][i])),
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
  if (rooms.found < rooms.total) return { title: 'Khám phòng', text: `Bạn còn ${rooms.total - rooms.found} thứ chưa tìm.`, open: 'rooms' }
  if (!g.safeSolved) return { title: 'Mở rương', text: `Ghép mẩu giấy của bạn với ${other} để tìm mã.`, open: 'chest' }
  if (c.rules.machine && !g.machineSolved) return { title: 'Khởi động cỗ máy', text: role === 'A' ? `Đọc con dấu trên từng ngăn cho ${other}.` : `Hỏi ${other} con dấu trên từng ngăn.`, open: 'machine' }
  if (c.rules.accomplice) return { title: 'Tìm hai kẻ nói dối', text: 'Một là hung thủ, một là kẻ bao che.', open: 'grid' }
  return { title: 'Tìm kẻ nói dối', text: 'Ghép lời khai với manh mối, rồi buộc tội.', open: 'grid' }
}
