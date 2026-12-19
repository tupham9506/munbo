export type Role = 'A' | 'B'

export function hashString(s: string): number {
  let hash = 0
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) - hash) + s.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash) || 1
}

export function createRng(seed: number) {
  let s = seed | 0 || 1
  return {
    next(): number {
      s = (s * 1664525 + 1013904223) | 0
      return (s >>> 0) / 4294967296
    },
    nextInt(min: number, max: number): number {
      return min + Math.floor(this.next() * (max - min + 1))
    },
    shuffle<T>(arr: T[]): T[] {
      const result = [...arr]
      for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1))
        ;[result[i], result[j]] = [result[j], result[i]]
      }
      return result
    },
    pick<T>(arr: T[]): T {
      return arr[Math.floor(this.next() * arr.length)]
    },
  }
}

// ── Puzzle parameter types ──

export interface Room1Params {
  mirror: { symbols: string[]; digits: number[]; lockOrder: number[]; riddles: string[] }
  painting: { targetCells: number[]; aCells: number[]; bCells: number[]; hintA: string; hintB: string }
  noteA: string
  noteB: string
  cipherKey: number
}

export interface Room2Params {
  books: { colors: string[]; numbers: number[]; titles: string[]; correctOrder: number[]; decoyTitle: string }
  globe: { targetLat: number; targetLng: number; hintA: string; hintB: string }
  lock2AClue: string
  lock2BClue: string
}

export interface Room3Params {
  potion: { elements: string[]; colors: string[]; correctOrder: number[]; recipes: string[]; labels: string[] }
  wires: { wireColors: string[]; correctPorts: number[]; aClues: number[]; bClues: number[] }
  lock3Hour: number
  lock3Minute: number
}

export interface Room4Params {
  lock1: { code: string; aPositions: number[]; bPositions: number[] }
  lock2: { symbols: string[]; aPositions: number[]; bPositions: number[] }
  lock3: { hour: number; minute: number }
}

export interface AllPuzzleParams {
  room1: Room1Params
  room2: Room2Params
  room3: Room3Params
  room4: Room4Params
}

// ── Generation ──

const ALL_SYMBOLS = ['☽', '★', '♦', '☀', '♠', '⚡', '❂', '♣', '◆', '▲']
const BOOK_COLORS = ['Đỏ', 'Xanh', 'Tím', 'Vàng', 'Trắng']
const ELEMENTS = ['Lửa', 'Nước', 'Đất', 'Gió']
const ELEMENT_CLUES: Record<string, string> = {
  Lửa: 'Nguyên tố cháy rực, sưởi ấm đêm đông',
  Nước: 'Nguyên tố chảy miên man, mát lành như suối',
  Đất: 'Nguyên tố vững chắc, nền tảng vạn vật',
  Gió: 'Nguyên tố vô hình, thổi qua ngàn dặm',
}
const POTION_COLORS = ['Đỏ', 'Xanh', 'Lục', 'Vàng']
const WIRE_COLORS = ['Đỏ', 'Xanh', 'Lục', 'Vàng']

const BOOK_TITLES: Record<number, string[]> = {
  1: ['Khởi nguyên của bóng tối', 'Giọt sương đầu tiên', 'Tiếng chuông đơn độc'],
  2: ['Cặp mắt trong gương', 'Song sinh dưới trăng', 'Đôi cánh gãy'],
  3: ['Tam giác quỷ dữ', 'Bộ ba nguyền rủa', 'Ba lần gõ cửa'],
  4: ['Tứ linh thức giấc', 'Bốn mùa chết lặng', 'Ngã tư bóng đêm'],
  5: ['Ngũ hành tương khắc', 'Năm giác quan tắt', 'Ngôi sao thứ năm'],
}

const ROWS = ['A', 'B', 'C', 'D']

function genMirrorRiddles(symbols: string[], digits: number[]): string[] {
  const riddles: string[] = []
  const pairs = symbols.map((s, i) => ({ s, d: digits[i] }))
  const sorted = [...pairs].sort((a, b) => a.d - b.d)

  if (sorted[1].d - sorted[0].d === sorted[0].d) {
    riddles.push(`${sorted[0].s} nhân đôi thành ${sorted[1].s}`)
  } else {
    riddles.push(`${sorted[0].s} cộng ${sorted[1].d - sorted[0].d} bằng ${sorted[1].s}`)
  }

  riddles.push(`${sorted[2].s} trừ ${sorted[0].s} ra ${sorted[2].d - sorted[0].d}`)
  riddles.push(`Tổng ${sorted[0].s} và ${sorted[3].s} là ${sorted[0].d + sorted[3].d}`)
  riddles.push(`${sorted[3].s} là số lớn nhất, ${sorted[0].s} là nhỏ nhất`)

  return riddles
}

export function generatePuzzles(roomId: string): AllPuzzleParams {
  const rng = createRng(hashString(roomId))

  // ── Room 1 ──
  const r1Symbols = rng.shuffle(ALL_SYMBOLS).slice(0, 4)
  // Ensure digits are distinct and sorted for riddle generation
  const pool = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).sort((a, b) => a - b)
  const r1Digits = rng.shuffle(pool.map((d, i) => ({ d, i })).map(x => x.d))
  const r1LockOrder = rng.shuffle([0, 1, 2, 3])
  const mirrorRiddles = genMirrorRiddles(r1Symbols, r1Digits)

  const allCells = Array.from({ length: 16 }, (_, i) => i)
  const targetCells = rng.shuffle(allCells).slice(0, 8)
  // Each player sees only 3 cells directly, 2 cells via indirect hints
  const r1ACells = targetCells.slice(0, 3).sort((a, b) => a - b)
  const r1BCells = targetCells.slice(3, 6).sort((a, b) => a - b)
  const hiddenA = targetCells.slice(6, 7) // A must deduce from B's hint
  const hiddenB = targetCells.slice(7, 8) // B must deduce from A's hint
  const hintForA = `Ô ẩn: cùng hàng với ${ROWS[Math.floor(hiddenA[0] / 4)]}-${(hiddenA[0] % 4) + 1 > 2 ? 'phải' : 'trái'}`
  const hintForB = `Ô ẩn: cùng cột ${(hiddenB[0] % 4) + 1}, hàng ${ROWS[Math.floor(hiddenB[0] / 4)]}`

  const cipherKey = rng.nextInt(2, 5)
  const r4Code = Array.from({ length: 6 }, () => rng.nextInt(1, 9)).join('')

  // ── Room 2 ──
  const bookNumbers = rng.shuffle([1, 2, 3, 4, 5])
  const bookTitles = bookNumbers.map(n => rng.pick(BOOK_TITLES[n]))
  const correctBookOrder = bookNumbers.map((n, i) => ({ n, i })).sort((a, b) => a.n - b.n).map(x => x.i)
  const decoyTitle = rng.pick(BOOK_TITLES[rng.nextInt(1, 5)])

  // Globe clues are indirect — reference cipher from room 1
  const globeLat = rng.nextInt(15, 75)
  const globeLng = rng.nextInt(20, 160)
  const globeHintA = `Vĩ độ = ${Math.floor(globeLat / cipherKey)} × chìa khóa phòng 1`
  const globeHintB = `Kinh độ = ${Math.floor(globeLng / cipherKey)} × chìa khóa phòng 1`
  const actualLat = Math.floor(globeLat / cipherKey) * cipherKey
  const actualLng = Math.floor(globeLng / cipherKey) * cipherKey

  const lock2Symbols = rng.shuffle(ALL_SYMBOLS).slice(0, 6)
  const lock2Shuffle = rng.shuffle([0, 1, 2, 3, 4, 5])
  const lock2APos = lock2Shuffle.slice(0, 3).sort((a, b) => a - b)
  const lock2BPos = lock2Shuffle.slice(3, 6).sort((a, b) => a - b)

  // ── Room 3 ──
  const potionColorMap = rng.shuffle([...POTION_COLORS])
  const potionOrder = rng.shuffle([0, 1, 2, 3]).slice(0, 3)
  const potionRecipes = potionOrder.map(i => ELEMENT_CLUES[ELEMENTS[i]])
  const potionLabels = ELEMENTS.map((el, i) => `${potionColorMap[i]}: ${el}`)

  const wirePorts = rng.shuffle([1, 2, 3, 4])
  const wireCluesShuffle = rng.shuffle([0, 1, 2, 3])
  const aWireClues = wireCluesShuffle.slice(0, 2).sort((a, b) => a - b)
  const bWireClues = wireCluesShuffle.slice(2, 4).sort((a, b) => a - b)

  const lock3Hour = rng.nextInt(1, 12)
  const lock3Minute = rng.nextInt(0, 11) * 5

  // ── Encoded note pieces for room 4 code (use cipher from room 1) ──
  const encodedNoteA = r4Code.slice(3).split('').map(c => ((parseInt(c) + cipherKey - 1) % 9) + 1).join('')
  const encodedNoteB = r4Code.slice(0, 3).split('').map(c => ((parseInt(c) + cipherKey - 1) % 9) + 1).join('')

  return {
    room1: {
      mirror: { symbols: r1Symbols, digits: r1Digits, lockOrder: r1LockOrder, riddles: mirrorRiddles },
      painting: {
        targetCells: targetCells.sort((a, b) => a - b),
        aCells: r1ACells, bCells: r1BCells,
        hintA: hintForA, hintB: hintForB,
      },
      noteA: encodedNoteA,
      noteB: encodedNoteB,
      cipherKey,
    },
    room2: {
      books: { colors: [...BOOK_COLORS], numbers: bookNumbers, titles: bookTitles, correctOrder: correctBookOrder, decoyTitle },
      globe: { targetLat: actualLat, targetLng: actualLng, hintA: globeHintA, hintB: globeHintB },
      lock2AClue: `Vị trí ${lock2APos.map(i => i + 1).join(', ')}: ${lock2APos.map(i => lock2Symbols[i]).join('  ')}`,
      lock2BClue: `Vị trí ${lock2BPos.map(i => i + 1).join(', ')}: ${lock2BPos.map(i => lock2Symbols[i]).join('  ')}`,
    },
    room3: {
      potion: { elements: [...ELEMENTS], colors: potionColorMap, correctOrder: potionOrder, recipes: potionRecipes, labels: potionLabels },
      wires: { wireColors: [...WIRE_COLORS], correctPorts: wirePorts, aClues: aWireClues, bClues: bWireClues },
      lock3Hour,
      lock3Minute,
    },
    room4: {
      lock1: { code: r4Code, aPositions: [3, 4, 5], bPositions: [0, 1, 2] },
      lock2: { symbols: lock2Symbols, aPositions: lock2APos, bPositions: lock2BPos },
      lock3: { hour: lock3Hour, minute: lock3Minute },
    },
  }
}

// ── Journal ──

export interface JournalEntry {
  text: string
  visibleTo: 'all' | 'A' | 'B'
  room: number
  icon: string
}

export function getJournalEntries(params: AllPuzzleParams, solved: Record<string, boolean>, role: Role): JournalEntry[] {
  const entries: JournalEntry[] = []

  if (solved.r1_mirror) {
    entries.push({ text: 'Gương soi hé lộ mối liên hệ giữa biểu tượng và số. Hãy ghi nhớ!', visibleTo: 'all', room: 1, icon: '🪞' })
    entries.push({ text: `🔑 Chìa khóa bí mật: ${params.room1.cipherKey}. Con số này sẽ cần dùng lại...`, visibleTo: 'A', room: 1, icon: '🔑' })
    entries.push({ text: '🔑 Đồng đội A biết "chìa khóa" — một con số quan trọng cho các phòng sau.', visibleTo: 'B', room: 1, icon: '🔑' })
  }

  if (solved.r1_painting) {
    entries.push({ text: 'Bức tranh hé lộ ngăn bí mật. Bên trong có mảnh giấy mã hóa...', visibleTo: 'all', room: 1, icon: '🖼️' })
    entries.push({ text: `📜 Mảnh giấy MÃ HÓA: _ _ _ ${params.room1.noteA.split('').join(' ')} (phải giải mã bằng chìa khóa!)`, visibleTo: 'A', room: 1, icon: '📜' })
    entries.push({ text: `📜 Mảnh giấy MÃ HÓA: ${params.room1.noteB.split('').join(' ')} _ _ _ (phải giải mã bằng chìa khóa!)`, visibleTo: 'B', room: 1, icon: '📜' })
    entries.push({ text: '💡 Giải mã: lấy mỗi số trên giấy, trừ đi chìa khóa (quay vòng 1-9)', visibleTo: 'all', room: 1, icon: '💡' })
  }

  if (solved.r2_books) {
    entries.push({ text: 'Kệ sách trượt sang bên. Có trang giấy rơi ra từ cuốn sách cuối cùng...', visibleTo: 'all', room: 2, icon: '📚' })
    entries.push({ text: `📐 Ghi chú kỳ lạ: "${params.room2.globe.hintA}"`, visibleTo: 'A', room: 2, icon: '📐' })
    entries.push({ text: `📐 Ghi chú kỳ lạ: "${params.room2.globe.hintB}"`, visibleTo: 'B', room: 2, icon: '📐' })
  }

  if (solved.r2_globe) {
    entries.push({ text: 'Quả cầu mở ra. Bên trong là mảnh bản đồ cổ với ký hiệu lạ...', visibleTo: 'all', room: 2, icon: '🌍' })
    entries.push({ text: `🔮 Mảnh bản đồ: ${params.room2.lock2AClue}`, visibleTo: 'A', room: 2, icon: '🔮' })
    entries.push({ text: `🔮 Mảnh bản đồ: ${params.room2.lock2BClue}`, visibleTo: 'B', room: 2, icon: '🔮' })
  }

  if (solved.r3_potion) {
    entries.push({ text: 'Khói thuốc tạo hình bóng ma. Nó thì thầm về cánh cửa cuối cùng...', visibleTo: 'all', room: 3, icon: '👻' })
    entries.push({ text: 'Bóng ma nói: "Thời gian là chìa khóa cuối. Hãy nhớ những gì bảng điện nói."', visibleTo: 'all', room: 3, icon: '⏰' })
  }

  if (solved.r3_wires) {
    entries.push({ text: 'Mạch điện sáng lên — màn hình hiện thông điệp mã hóa...', visibleTo: 'all', room: 3, icon: '🔌' })
    const minLabel = params.room3.lock3Minute === 0 ? 12 : params.room3.lock3Minute / 5
    entries.push({ text: `🕐 Màn hình nhấp nháy: "Kim dài dừng ở ${minLabel}"`, visibleTo: 'A', room: 3, icon: '🕐' })
    entries.push({ text: `🕐 Màn hình nhấp nháy: "Kim ngắn chỉ ${params.room3.lock3Hour}"`, visibleTo: 'B', room: 3, icon: '🕐' })
  }

  return entries.filter(e => e.visibleTo === 'all' || e.visibleTo === role)
}

// ── Room solve check ──

export const ROOM_PUZZLES: Record<number, string[]> = {
  1: ['r1_mirror', 'r1_painting'],
  2: ['r2_books', 'r2_globe'],
  3: ['r3_potion', 'r3_wires'],
  4: ['r4_lock1', 'r4_lock2', 'r4_lock3'],
}

export function isRoomSolved(room: number, puzzles: Record<string, { solved?: boolean }>): boolean {
  return ROOM_PUZZLES[room]?.every(id => puzzles[id]?.solved) ?? false
}

// ── Shared component props ──

export interface RoomProps {
  role: Role
  params: AllPuzzleParams
  puzzles: Record<string, Record<string, unknown>>
  onUpdate: (puzzleId: string, data: Record<string, unknown>) => void
}
