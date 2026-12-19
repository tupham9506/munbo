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
// Every puzzle: answer data + aClues/bClues (split constraints for each player)

export interface Room1Params {
  mirror: { symbols: string[]; digits: number[]; lockOrder: number[]; aClues: string[]; bClues: string[] }
  painting: { targetCells: number[]; aClues: string[]; bClues: string[] }
  codeHintA: string
  codeHintB: string
}

export interface Room2Params {
  books: { colors: string[]; correctOrder: number[]; aClues: string[]; bClues: string[] }
  globe: { targetLat: number; targetLng: number; aClues: string[]; bClues: string[] }
  lock2AClue: string
  lock2BClue: string
}

export interface Room3Params {
  potion: { elements: string[]; colors: string[]; correctOrder: number[]; aClues: string[]; bClues: string[] }
  wires: { wireColors: string[]; correctPorts: number[]; aClues: string[]; bClues: string[] }
  lock3Hour: number
  lock3Minute: number
}

export interface Room4Params {
  lock1: { code: string; aClues: string[]; bClues: string[] }
  lock2: { symbols: string[]; aClues: string[]; bClues: string[] }
  lock3: { hour: number; minute: number; aClue: string; bClue: string }
}

export interface AllPuzzleParams {
  room1: Room1Params
  room2: Room2Params
  room3: Room3Params
  room4: Room4Params
}

// ── Generation helpers ──

const ALL_SYMBOLS = ['☽', '★', '♦', '☀', '♠', '⚡', '❂', '♣', '◆', '▲']
const BOOK_COLORS = ['Đỏ', 'Xanh', 'Tím', 'Vàng', 'Trắng']
const ELEMENTS = ['Lửa', 'Nước', 'Đất', 'Gió']
const ELEMENT_RIDDLES: Record<string, string[]> = {
  Lửa: ['Thứ mà bóng tối sợ nhất', 'Sinh từ ma sát, chết trong mưa', 'Đỏ rực khi giận, tàn khi buồn'],
  Nước: ['Rơi từ trời, chảy về biển', 'Mềm mà phá được đá', 'Trong suốt nhưng nhấn chìm mọi thứ'],
  Đất: ['Vạn vật đứng trên, không ai nhìn xuống', 'Nặng nề nhưng nuôi sống muôn loài', 'Nền tảng mà ai cũng bước qua'],
  Gió: ['Không thể thấy, chỉ cảm nhận', 'Lay cây mà không có tay', 'Đi khắp nơi mà không để lại dấu chân'],
}
const POTION_COLORS = ['Đỏ', 'Xanh', 'Lục', 'Vàng']
const WIRE_COLORS = ['Đỏ', 'Xanh', 'Lục', 'Vàng']
const ROWS = ['A', 'B', 'C', 'D']

type Rng = ReturnType<typeof createRng>

// ── Mirror: math relationship clues split between players ──

function genMirrorClues(symbols: string[], digits: number[], rng: Rng) {
  const pairs = symbols.map((s, i) => ({ s, d: digits[i] }))
  const sorted = [...pairs].sort((a, b) => a.d - b.d)
  const [s0, s1, s2, s3] = sorted

  const clues: string[] = []
  clues.push(`${s0.s} + ${s1.s} = ${s0.d + s1.d}`)
  clues.push(`${s3.s} - ${s0.s} = ${s3.d - s0.d}`)
  clues.push(`${s2.s} + ${s3.s} = ${s2.d + s3.d}`)
  clues.push(`${s0.s} < ${s1.s} < ${s2.s} < ${s3.s}`)
  clues.push(`${s0.s} là số ${s0.d % 2 === 0 ? 'chẵn' : 'lẻ'}`)
  clues.push(`${s3.s} là số ${s3.d % 2 === 0 ? 'chẵn' : 'lẻ'}`)

  const shuffled = rng.shuffle(clues)
  return { aClues: shuffled.slice(0, 3), bClues: shuffled.slice(3, 6) }
}

// ── Painting: nonogram-style row/column count constraints ──

function genPaintingClues(targetCells: number[], rng: Rng) {
  const grid = new Array(16).fill(false)
  targetCells.forEach(i => { grid[i] = true })

  const rowCounts = [0, 1, 2, 3].map(r => targetCells.filter(c => Math.floor(c / 4) === r).length)
  const colCounts = [0, 1, 2, 3].map(c => targetCells.filter(cell => cell % 4 === c).length)

  const aClues = rowCounts.map((n, i) => `Hàng ${ROWS[i]}: ${n} ô`)
  const revealA = rng.pick(targetCells)
  aClues.push(`${ROWS[Math.floor(revealA / 4)]}${(revealA % 4) + 1} sáng`)

  const bClues = colCounts.map((n, i) => `Cột ${i + 1}: ${n} ô`)
  const remaining = targetCells.filter(c => c !== revealA)
  const revealB = rng.pick(remaining)
  bClues.push(`${ROWS[Math.floor(revealB / 4)]}${(revealB % 4) + 1} sáng`)

  return { aClues, bClues }
}

// ── Books: logic ordering constraints ──

function genBookClues(colors: string[], correctOrder: number[], rng: Rng) {
  const pos: number[] = new Array(5)
  correctOrder.forEach((bi, p) => { pos[bi] = p })

  const aClues: string[] = []
  const bClues: string[] = []

  aClues.push(`${colors[correctOrder[0]]} đứng đầu`)
  aClues.push(`${colors[correctOrder[4]]} đứng cuối`)

  const adj1 = rng.nextInt(0, 3)
  aClues.push(`${colors[correctOrder[adj1]]} ngay cạnh ${colors[correctOrder[adj1 + 1]]}`)

  const mid = correctOrder[2]
  bClues.push(`${colors[mid]} ở chính giữa (vị trí 3)`)

  for (let i = 0; i < 5; i++) {
    for (let j = i + 1; j < 5; j++) {
      if (pos[i] < pos[j] && bClues.length < 3) {
        bClues.push(`${colors[i]} đứng trước ${colors[j]}`)
      }
    }
  }
  while (bClues.length < 3) {
    const bi = rng.nextInt(0, 4)
    bClues.push(`${colors[bi]} ở vị trí ${pos[bi] % 2 === 0 ? 'lẻ' : 'chẵn'} (1,3,5 hoặc 2,4)`)
  }

  return { aClues, bClues }
}

// ── Globe: indirect range/property constraints ──

function genGlobeClues(lat: number, lng: number, rng: Rng) {
  function numClues(val: number, max: number, label: string): string[] {
    const clues: string[] = []
    const lo = Math.max(0, val - rng.nextInt(5, 12))
    const hi = Math.min(max, val + rng.nextInt(5, 12))
    clues.push(`${label} nằm trong khoảng ${lo}° — ${hi}°`)
    clues.push(`${label} ${val % 2 === 0 ? 'là số chẵn' : 'là số lẻ'}`)
    const dsum = String(val).split('').reduce((a, c) => a + parseInt(c), 0)
    clues.push(`Tổng các chữ số của ${label} = ${dsum}`)
    return clues
  }
  return {
    aClues: numClues(lat, 90, 'Vĩ độ'),
    bClues: numClues(lng, 180, 'Kinh độ'),
  }
}

// ── Potion: cryptic riddles + constraint clues ──

function genPotionClues(elements: string[], colors: string[], correctOrder: number[], rng: Rng) {
  const aClues = correctOrder.map((ei, step) =>
    `Bước ${step + 1}: ${rng.pick(ELEMENT_RIDDLES[elements[ei]])}`
  )

  const bClues: string[] = []
  bClues.push(`Bảng: ${colors.map((c, i) => `${c}=${elements[i]}`).join(', ')}`)
  const unused = [0, 1, 2, 3].filter(i => !correctOrder.includes(i))[0]
  bClues.push(`${elements[unused]} KHÔNG được dùng`)
  if (correctOrder[0] < correctOrder[2]) {
    bClues.push(`Bước 1 dùng nguyên tố "nhẹ hơn" bước 3 (theo bảng)`)
  } else {
    bClues.push(`Bước 1 dùng nguyên tố "nặng hơn" bước 3 (theo bảng)`)
  }

  return { aClues, bClues }
}

// ── Wires: constraint-based clues instead of direct answers ──

function genWireClues(wireColors: string[], correctPorts: number[], rng: Rng) {
  const aClues: string[] = []
  const bClues: string[] = []

  const wi0 = rng.nextInt(0, 3)
  aClues.push(`${wireColors[wi0]} ở cổng ${correctPorts[wi0] % 2 === 1 ? 'lẻ' : 'chẵn'} (${correctPorts[wi0] % 2 === 1 ? '1 hoặc 3' : '2 hoặc 4'})`)

  const wi1 = (wi0 + 1) % 4
  const wi2 = (wi0 + 2) % 4
  if (correctPorts[wi1] < correctPorts[wi2]) {
    aClues.push(`Cổng ${wireColors[wi1]} < cổng ${wireColors[wi2]}`)
  } else {
    aClues.push(`Cổng ${wireColors[wi1]} > cổng ${wireColors[wi2]}`)
  }

  const wi3 = (wi0 + 3) % 4
  aClues.push(`${wireColors[wi3]} KHÔNG ở cổng ${correctPorts[wi3] === 1 ? 4 : correctPorts[wi3] - 1}`)

  const sorted = wireColors.map((_, i) => i).sort((a, b) => correctPorts[a] - correctPorts[b])
  bClues.push(`${wireColors[sorted[0]]} ở cổng nhỏ nhất`)
  bClues.push(`${wireColors[sorted[3]]} ở cổng lớn nhất`)

  const sumPair = rng.shuffle([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]])[0]
  bClues.push(`Cổng ${wireColors[sumPair[0]]} + cổng ${wireColors[sumPair[1]]} = ${correctPorts[sumPair[0]] + correctPorts[sumPair[1]]}`)

  return { aClues, bClues }
}

// ── Lock1: math relationship clues between digit positions ──

function genLock1Clues(code: string, rng: Rng) {
  const d = code.split('').map(Number)
  const aClues: string[] = []
  const bClues: string[] = []

  const pairs = rng.shuffle([[0, 3], [1, 4], [2, 5]])
  aClues.push(`Vị trí ${pairs[0][0] + 1} + vị trí ${pairs[0][1] + 1} = ${d[pairs[0][0]] + d[pairs[0][1]]}`)
  aClues.push(`Vị trí ${pairs[1][0] + 1} ${d[pairs[1][0]] > d[pairs[1][1]] ? '>' : d[pairs[1][0]] < d[pairs[1][1]] ? '<' : '='} vị trí ${pairs[1][1] + 1}`)
  aClues.push(`Vị trí ${pairs[2][0] + 1} là số ${d[pairs[2][0]] % 2 === 0 ? 'chẵn' : 'lẻ'}`)

  const total = d.reduce((a, b) => a + b, 0)
  bClues.push(`Tổng 6 số = ${total}`)
  const tripleIdx = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).sort((a, b) => a - b)
  bClues.push(`Vị trí ${tripleIdx.map(i => i + 1).join('+')} = ${tripleIdx.reduce((s, i) => s + d[i], 0)}`)
  const singleIdx = rng.nextInt(0, 5)
  bClues.push(`Vị trí ${singleIdx + 1} ${d[singleIdx] > 5 ? '> 5' : d[singleIdx] < 5 ? '< 5' : '= 5'}`)

  return { aClues, bClues }
}

// ── Lock2: positional logic clues ──

function genLock2Clues(symbols: string[], rng: Rng) {
  const aClues: string[] = []
  const bClues: string[] = []

  const revealA = rng.nextInt(0, 5)
  aClues.push(`Vị trí ${revealA + 1} = ${symbols[revealA]}`)

  let pairA: number[]
  do { pairA = [rng.nextInt(0, 5), rng.nextInt(0, 5)] } while (pairA[0] === pairA[1])
  if (pairA[0] < pairA[1]) {
    aClues.push(`${symbols[pairA[0]]} đứng trước ${symbols[pairA[1]]}`)
  } else {
    aClues.push(`${symbols[pairA[0]]} đứng sau ${symbols[pairA[1]]}`)
  }

  const oddSyms = symbols.filter((_, i) => i % 2 === 0)
  aClues.push(`Ở vị trí lẻ (1,3,5): ${oddSyms.join(' ')}`)

  let revealB = rng.nextInt(0, 5)
  while (revealB === revealA) revealB = rng.nextInt(0, 5)
  bClues.push(`Vị trí ${revealB + 1} = ${symbols[revealB]}`)

  let pairB: number[]
  do { pairB = [rng.nextInt(0, 5), rng.nextInt(0, 5)] } while (pairB[0] === pairB[1] || (pairB[0] === pairA[0] && pairB[1] === pairA[1]))
  const adj = Math.abs(pairB[0] - pairB[1]) === 1
  bClues.push(`${symbols[pairB[0]]} ${adj ? 'ngay cạnh' : 'KHÔNG cạnh'} ${symbols[pairB[1]]}`)

  const evenSyms = symbols.filter((_, i) => i % 2 === 1)
  bClues.push(`Ở vị trí chẵn (2,4,6): ${evenSyms.join(' ')}`)

  return { aClues, bClues }
}

// ── Clock: indirect time clues ──

function genClockClues(hour: number, minute: number) {
  const minNum = minute === 0 ? 12 : minute / 5
  const aClue = minute === 0
    ? 'Kim phút chỉ đỉnh đồng hồ (số 12)'
    : `Kim phút: lấy ${minNum > 6 ? `${12} trừ ${12 - minNum}` : `${minNum - 1} cộng 1`}`
  const bClue = hour <= 6
    ? `Kim giờ: nhỏ hơn 7, ${hour % 2 === 0 ? 'là số chẵn' : 'là số lẻ'}, ${hour > 3 ? '> 3' : '≤ 3'}`
    : `Kim giờ: lớn hơn 6, ${hour % 2 === 0 ? 'là số chẵn' : 'là số lẻ'}, ${hour > 9 ? '> 9' : '≤ 9'}`
  return { aClue, bClue }
}

// ── Main generation ──

export function generatePuzzles(roomId: string): AllPuzzleParams {
  const rng = createRng(hashString(roomId))

  // ── Room 1: Mirror ──
  const r1Symbols = rng.shuffle(ALL_SYMBOLS).slice(0, 4)
  const pool = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).sort((a, b) => a - b)
  const r1Digits = rng.shuffle([...pool])
  const r1LockOrder = rng.shuffle([0, 1, 2, 3])
  const mirrorClues = genMirrorClues(r1Symbols, r1Digits, rng)

  // ── Room 1: Painting (nonogram-style, 6 cells) ──
  const allCells = Array.from({ length: 16 }, (_, i) => i)
  const targetCells = rng.shuffle(allCells).slice(0, 6).sort((a, b) => a - b)
  const paintingClues = genPaintingClues(targetCells, rng)

  // ── Room 1: Code hints for Room 4 (indirect) ──
  const r4Code = Array.from({ length: 6 }, () => rng.nextInt(1, 9)).join('')
  const d = r4Code.split('').map(Number)
  const codeHintA = `Nửa sau (vị trí 4,5,6): tổng=${d[3] + d[4] + d[5]}, số ${d[3] % 2 === 0 ? 'đầu chẵn' : 'đầu lẻ'}, số cuối ${d[5] > 5 ? '> 5' : '≤ 5'}`
  const codeHintB = `Nửa đầu (vị trí 1,2,3): tổng=${d[0] + d[1] + d[2]}, số ${d[0] % 2 === 0 ? 'đầu chẵn' : 'đầu lẻ'}, số cuối ${d[2] > 5 ? '> 5' : '≤ 5'}`

  // ── Room 2: Books ──
  const bookNumbers = rng.shuffle([1, 2, 3, 4, 5])
  const correctBookOrder = bookNumbers.map((n, i) => ({ n, i })).sort((a, b) => a.n - b.n).map(x => x.i)
  const bookClues = genBookClues([...BOOK_COLORS], correctBookOrder, rng)

  // ── Room 2: Globe ──
  const actualLat = rng.nextInt(15, 75)
  const actualLng = rng.nextInt(20, 160)
  const globeClues = genGlobeClues(actualLat, actualLng, rng)

  // ── Room 2: Lock2 symbols for Room 4 ──
  const lock2Symbols = rng.shuffle(ALL_SYMBOLS).slice(0, 6)
  const lock2Shuffle = rng.shuffle([0, 1, 2, 3, 4, 5])
  const lock2APos = lock2Shuffle.slice(0, 3).sort((a, b) => a - b)
  const lock2BPos = lock2Shuffle.slice(3, 6).sort((a, b) => a - b)

  // ── Room 3: Potion ──
  const potionColorMap = rng.shuffle([...POTION_COLORS])
  const potionOrder = rng.shuffle([0, 1, 2, 3]).slice(0, 3)
  const potionClues = genPotionClues([...ELEMENTS], potionColorMap, potionOrder, rng)

  // ── Room 3: Wires ──
  const wirePorts = rng.shuffle([1, 2, 3, 4])
  const wireClues = genWireClues([...WIRE_COLORS], wirePorts, rng)

  // ── Room 3/4: Clock ──
  const lock3Hour = rng.nextInt(1, 12)
  const lock3Minute = rng.nextInt(0, 11) * 5
  const clockClues = genClockClues(lock3Hour, lock3Minute)

  // ── Room 4: Lock1 ──
  const lock1Clues = genLock1Clues(r4Code, rng)

  // ── Room 4: Lock2 ──
  const lock2Clues = genLock2Clues(lock2Symbols, rng)

  return {
    room1: {
      mirror: { symbols: r1Symbols, digits: r1Digits, lockOrder: r1LockOrder, ...mirrorClues },
      painting: { targetCells, ...paintingClues },
      codeHintA,
      codeHintB,
    },
    room2: {
      books: { colors: [...BOOK_COLORS], correctOrder: correctBookOrder, ...bookClues },
      globe: { targetLat: actualLat, targetLng: actualLng, ...globeClues },
      lock2AClue: `Vị trí ${lock2APos.map(i => i + 1).join(', ')}: ${lock2APos.map(i => lock2Symbols[i]).join('  ')}`,
      lock2BClue: `Vị trí ${lock2BPos.map(i => i + 1).join(', ')}: ${lock2BPos.map(i => lock2Symbols[i]).join('  ')}`,
    },
    room3: {
      potion: { elements: [...ELEMENTS], colors: potionColorMap, correctOrder: potionOrder, ...potionClues },
      wires: { wireColors: [...WIRE_COLORS], correctPorts: wirePorts, ...wireClues },
      lock3Hour,
      lock3Minute,
    },
    room4: {
      lock1: { code: r4Code, ...lock1Clues },
      lock2: { symbols: lock2Symbols, ...lock2Clues },
      lock3: { hour: lock3Hour, minute: lock3Minute, ...clockClues },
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
    entries.push({ text: 'Gương soi hé lộ bí mật. Những con số ẩn sau biểu tượng...', visibleTo: 'all', room: 1, icon: '🪞' })
  }

  if (solved.r1_painting) {
    entries.push({ text: 'Ngăn bí mật sau bức tranh chứa mảnh giấy rách...', visibleTo: 'all', room: 1, icon: '🖼️' })
    entries.push({ text: `📜 ${params.room1.codeHintA}`, visibleTo: 'A', room: 1, icon: '📜' })
    entries.push({ text: `📜 ${params.room1.codeHintB}`, visibleTo: 'B', room: 1, icon: '📜' })
  }

  if (solved.r2_books) {
    entries.push({ text: 'Sau kệ sách: trang giấy ghi manh mối tọa độ...', visibleTo: 'all', room: 2, icon: '📚' })
    params.room2.globe.aClues.forEach(c =>
      entries.push({ text: `📐 ${c}`, visibleTo: 'A', room: 2, icon: '📐' }))
    params.room2.globe.bClues.forEach(c =>
      entries.push({ text: `📐 ${c}`, visibleTo: 'B', room: 2, icon: '📐' }))
  }

  if (solved.r2_globe) {
    entries.push({ text: 'Quả cầu mở ra: mảnh bản đồ với ký hiệu cổ...', visibleTo: 'all', room: 2, icon: '🌍' })
    entries.push({ text: `🔮 Mảnh bản đồ: ${params.room2.lock2AClue}`, visibleTo: 'A', room: 2, icon: '🔮' })
    entries.push({ text: `🔮 Mảnh bản đồ: ${params.room2.lock2BClue}`, visibleTo: 'B', room: 2, icon: '🔮' })
  }

  if (solved.r3_potion) {
    entries.push({ text: 'Bóng ma hiện từ nồi thuốc, thì thầm về thời gian...', visibleTo: 'all', room: 3, icon: '👻' })
  }

  if (solved.r3_wires) {
    entries.push({ text: 'Màn hình sáng lên, nhấp nháy thông điệp bí ẩn...', visibleTo: 'all', room: 3, icon: '🔌' })
    entries.push({ text: `🕐 ${params.room4.lock3.aClue}`, visibleTo: 'A', room: 3, icon: '🕐' })
    entries.push({ text: `🕐 ${params.room4.lock3.bClue}`, visibleTo: 'B', room: 3, icon: '🕐' })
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
