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
  mirror: { symbols: string[]; digits: number[]; lockOrder: number[] }
  painting: { targetCells: number[]; aCells: number[]; bCells: number[] }
  noteA: string
  noteB: string
}

export interface Room2Params {
  books: { colors: string[]; numbers: number[]; titles: string[]; correctOrder: number[] }
  globe: { targetLat: number; targetLng: number }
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
  1: ['Một đêm sao rơi', 'Một vì sao lạc', 'Một giấc mơ dài'],
  2: ['Hai bờ sông tối', 'Hai bóng mèo đen', 'Hai mặt gương vỡ'],
  3: ['Ba con quạ đen', 'Ba giấc mơ kỳ', 'Ba ngọn nến tắt'],
  4: ['Bốn cánh cửa đóng', 'Bốn mùa trong phòng', 'Bốn ngọn gió thổi'],
  5: ['Năm ngọn núi xa', 'Năm cánh hoa héo', 'Năm vì tinh tú'],
}

export function generatePuzzles(roomId: string): AllPuzzleParams {
  const rng = createRng(hashString(roomId))

  // ── Room 1 ──
  const r1Symbols = rng.shuffle(ALL_SYMBOLS).slice(0, 4)
  const r1Digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4)
  const r1LockOrder = rng.shuffle([0, 1, 2, 3])

  const allCells = Array.from({ length: 16 }, (_, i) => i)
  const targetCells = rng.shuffle(allCells).slice(0, 8)
  const r1ACells = targetCells.slice(0, 4).sort((a, b) => a - b)
  const r1BCells = targetCells.slice(4, 8).sort((a, b) => a - b)

  const r4Code = Array.from({ length: 6 }, () => rng.nextInt(1, 9)).join('')

  // ── Room 2 ──
  const bookNumbers = rng.shuffle([1, 2, 3, 4, 5])
  const bookTitles = bookNumbers.map(n => rng.pick(BOOK_TITLES[n]))
  const correctBookOrder = bookNumbers.map((n, i) => ({ n, i })).sort((a, b) => a.n - b.n).map(x => x.i)

  const globeLat = rng.nextInt(15, 75)
  const globeLng = rng.nextInt(20, 160)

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

  return {
    room1: {
      mirror: { symbols: r1Symbols, digits: r1Digits, lockOrder: r1LockOrder },
      painting: { targetCells: targetCells.sort((a, b) => a - b), aCells: r1ACells, bCells: r1BCells },
      noteA: r4Code.slice(3),
      noteB: r4Code.slice(0, 3),
    },
    room2: {
      books: { colors: [...BOOK_COLORS], numbers: bookNumbers, titles: bookTitles, correctOrder: correctBookOrder },
      globe: { targetLat: globeLat, targetLng: globeLng },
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
    entries.push({ text: 'Gương đã hé lộ bí mật. Những con số kết nối với biểu tượng...', visibleTo: 'all', room: 1, icon: '🪞' })
    entries.push({ text: 'Tiếng thì thầm từ gương: "Đừng tin mọi thứ bạn thấy..."', visibleTo: 'all', room: 1, icon: '👁️' })
  }

  if (solved.r1_painting) {
    entries.push({ text: 'Bức tranh ẩn giấu lối đi bí mật.', visibleTo: 'all', room: 1, icon: '🖼️' })
    entries.push({ text: `📜 Mảnh giấy A (trong ngăn kéo): _ _ _ ${params.room1.noteA.split('').join(' ')}`, visibleTo: 'A', room: 1, icon: '📜' })
    entries.push({ text: `📜 Mảnh giấy B (dưới bức tranh): ${params.room1.noteB.split('').join(' ')} _ _ _`, visibleTo: 'B', room: 1, icon: '📜' })
  }

  if (solved.r2_books) {
    entries.push({ text: 'Kệ sách trượt sang bên, mùi giấy cũ lan tỏa...', visibleTo: 'all', room: 2, icon: '📚' })
    entries.push({ text: 'Ai đó đã ở đây trước các bạn. Dấu tay trên bụi...', visibleTo: 'all', room: 2, icon: '✨' })
  }

  if (solved.r2_globe) {
    entries.push({ text: 'Quả cầu mở ra, bên trong có các mảnh giấy cổ...', visibleTo: 'all', room: 2, icon: '🌍' })
    entries.push({ text: `🔮 Trang giấy cũ: ${params.room2.lock2AClue}`, visibleTo: 'A', room: 2, icon: '🔮' })
    entries.push({ text: `🔮 Trang giấy cũ: ${params.room2.lock2BClue}`, visibleTo: 'B', room: 2, icon: '🔮' })
  }

  if (solved.r3_potion) {
    entries.push({ text: 'Hơi nước từ nồi thuốc tạo thành hình một bóng người mờ ảo.', visibleTo: 'all', room: 3, icon: '👻' })
  }

  if (solved.r3_wires) {
    entries.push({ text: 'Dây đã nối đúng. Bảng điện sáng lên, hé lộ thông tin...', visibleTo: 'all', room: 3, icon: '🔌' })
    const minLabel = params.room3.lock3Minute === 0 ? 12 : params.room3.lock3Minute / 5
    entries.push({ text: `🕐 Trên bảng điện khắc: "Kim phút chỉ số ${minLabel}"`, visibleTo: 'A', room: 3, icon: '🕐' })
    entries.push({ text: `🕐 Trên bảng điện khắc: "Kim giờ chỉ số ${params.room3.lock3Hour}"`, visibleTo: 'B', room: 3, icon: '🕐' })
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
