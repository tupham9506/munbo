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

type Rng = ReturnType<typeof createRng>

// ═══════════════════════════════════
//  Game constants (exported for UI)
// ═══════════════════════════════════

export const HO_COLS = 6
export const HO_ROWS = 6
export const HO_TOTAL = HO_COLS * HO_ROWS
export const HO_TARGETS = 12

export const SIMON_STEPS = 12
export const SIMON_BUTTONS = 6

export const LO_SIZE = 4
export const LO_TOTAL = LO_SIZE * LO_SIZE

export const PAIR_COUNT = 7

export const PIPE_SIZE = 4
export const PIPE_TOTAL = PIPE_SIZE * PIPE_SIZE

export const MASTER_SLOTS = 5
export const MASTER_SYM_COUNT = 7
export const MASTER_SYMS = ['🔴', '🔵', '🟢', '🟡', '🟣', '⚪', '🟤']

export const MAZE_SIZE = 7
export const MAZE_TOTAL = MAZE_SIZE * MAZE_SIZE

export const CIPHER_CODE_LEN = 7
export const CIPHER_TOTAL_SYMS = 10

export const DIFF_SIZE = 4
export const DIFF_TOTAL = DIFF_SIZE * DIFF_SIZE
export const DIFF_COUNT = 5

export const PATTERN_SIZE = 4
export const PATTERN_TOTAL = PATTERN_SIZE * PATTERN_SIZE
export const PATTERN_COLOR_COUNT = 5
export const PATTERN_COLORS = ['🔴', '🔵', '🟢', '🟡', '🟣']

export const ORDER_COUNT = 8

export const IGNITION_DIGITS = 8

// Room 7: Khoang Nghiên Cứu
export const CHEM_ELEMENTS = 8
export const CHEM_COMPOUNDS = 5
export const CHEM_GRID_SIZE = 4
export const CHEM_GRID_TOTAL = CHEM_GRID_SIZE * CHEM_GRID_SIZE

export const WIRE_COUNT = 6
export const WIRE_NODES = 8

// Room 8: Khoang Thời Gian
export const GRAV_SIZE = 5
export const GRAV_TOTAL = GRAV_SIZE * GRAV_SIZE
export const GRAV_OBJECTS = 4
export const GRAV_MAX_MOVES = 12

export const CLOCK_COUNT = 5
export const CLOCK_POSITIONS = 12

// Room 9: Khoang Sinh Học
export const DNA_LENGTH = 8
export const DNA_BASES = ['A', 'T', 'G', 'C'] as const
export const DNA_PAIRS: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }

export const ECO_ORGANISMS = 8
export const ECO_CHAIN_LENGTH = 5
export const ECO_CHAINS = 3

// Room 10: Khoang Chiều Không Gian
export const MIRROR_SIZE = 5
export const MIRROR_TOTAL = MIRROR_SIZE * MIRROR_SIZE
export const MIRROR_TARGETS = 6

export const PORTAL_PAIRS = 5
export const PORTAL_GRID_SIZE = 6
export const PORTAL_GRID_TOTAL = PORTAL_GRID_SIZE * PORTAL_GRID_SIZE

// Room 11: Khoang Thiên Văn
export const STAR_COUNT = 12
export const CONSTELLATION_EDGES = 8
export const STAR_GRID = 8

export const SPECTRUM_CHANNELS = 4
export const SPECTRUM_TARGETS = 5
export const SPECTRUM_MAX = 10

// Room 12: Khoang Huyền Bí
export const RUNE_COUNT = 10
export const RUNE_CODE_LENGTH = 6

export const RITUAL_SLOTS = 7
export const RITUAL_SYMBOLS = 9

// ═══════════════════════════════════
//  Item pools
// ═══════════════════════════════════

const ITEM_POOL = [
  '🔧','🔑','🛸','💎','📡','⚡','🔬','🧲','🔭','💊',
  '🧪','📻','🛰️','🔋','⚙️','🗝️','📐','💡','🔩','📦',
  '🧯','🔮','📸','🔆','🧰','📏','🔌','🎚️','🔍','🧫',
  '🔗','🧿','🎛️','💿','📀','🔎',
]

const ITEM_HINTS: Record<string, string> = {
  '🔧': 'Dụng cụ vặn ốc', '🔑': 'Vật mở khóa', '🛸': 'Phương tiện bay lạ',
  '💎': 'Đá quý lấp lánh', '📡': 'Ăng-ten thu phát', '⚡': 'Nguồn năng lượng sét',
  '🔬': 'Kính phóng đại mẫu', '🧲': 'Hút kim loại', '🔭': 'Ống nhìn xa vũ trụ',
  '💊': 'Viên thuốc y tế', '🧪': 'Ống chứa hóa chất', '📻': 'Máy sóng radio',
  '🛰️': 'Vật bay quỹ đạo', '🔋': 'Lưu trữ điện năng', '⚙️': 'Bánh răng cơ khí',
  '🗝️': 'Chìa khóa cổ', '📐': 'Dụng cụ đo góc', '💡': 'Phát ra ánh sáng',
  '🔩': 'Ghép nối kim loại', '📦': 'Hộp chứa hàng', '🧯': 'Dụng cụ dập lửa',
  '🔮': 'Quả cầu bí ẩn', '📸': 'Máy chụp hình ảnh', '🔆': 'Tỏa sáng mạnh',
  '🧰': 'Hộp dụng cụ sửa chữa', '📏': 'Thước đo khoảng cách', '🔌': 'Phích cắm điện',
  '🎚️': 'Thanh điều chỉnh', '🔍': 'Kính lúp tìm kiếm', '🧫': 'Đĩa nuôi cấy vi sinh',
  '🔗': 'Mắt xích liên kết', '🧿': 'Mắt bảo hộ xanh', '🎛️': 'Bảng nút điều khiển',
  '💿': 'Đĩa tròn ánh bạc', '📀': 'Đĩa lưu dữ liệu', '🔎': 'Kính phóng to chi tiết',
}

const SIMON_NAMES = ['🔴', '🔵', '🟢', '🟡', '🟣', '⚪']

const PAIR_L = [
  '⚡ Nguồn', '📡 Ăng-ten', '🔧 Cờ lê', '💊 Thuốc',
  '🧪 Hóa chất', '🔑 Chìa', '📻 Radio', '💡 Đèn',
  '🧲 Nam châm', '🔬 Kính hiển vi',
]
const PAIR_R = [
  '🔋 Pin', '🛰️ Vệ tinh', '⚙️ Bánh răng', '🩺 Y tế',
  '🔬 Kính', '🔒 Khóa', '🎧 Tai nghe', '🔆 Ánh sáng',
  '🔗 Cực', '🧫 Lam kính',
]

const CIPHER_SYMS = ['🌙', '⭐', '🌟', '✨', '🔥', '💧', '🌊', '🍃', '🌸', '🪐']
const CIPHER_LETTERS = 'ABCDEFGHIJ'.split('')

const LAUNCH_ITEMS = ['🌙', '⭐', '🔥', '💧', '🌊', '🍃', '🌸', '🪐']

// Room 7
const ELEMENT_SYMS = ['H₂', 'O₂', 'N₂', 'C', 'Fe', 'Na', 'Cl', 'S']
// Element names for future UI use
// const ELEMENT_NAMES = ['Hydro', 'Oxy', 'Nitơ', 'Carbon', 'Sắt', 'Natri', 'Clo', 'Lưu huỳnh']
const COMPOUND_RECIPES: { name: string; formula: string; elements: number[]; icon: string }[] = [
  { name: 'Nước', formula: 'H₂O', elements: [0, 1], icon: '💧' },
  { name: 'Muối', formula: 'NaCl', elements: [5, 6], icon: '🧂' },
  { name: 'Amoniac', formula: 'NH₃', elements: [2, 0], icon: '🧪' },
  { name: 'CO₂', formula: 'CO₂', elements: [3, 1], icon: '💨' },
  { name: 'Gỉ sắt', formula: 'Fe₂O₃', elements: [4, 1], icon: '🔩' },
  { name: 'H₂S', formula: 'H₂S', elements: [0, 7], icon: '☁️' },
  { name: 'NaOH', formula: 'NaOH', elements: [5, 1, 0], icon: '⚗️' },
]

const WIRE_COLORS = ['🔴', '🔵', '🟢', '🟡', '🟣', '⚪']

// Room 8
const CLOCK_ICONS = ['🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚', '🕛']
const GRAV_ICONS = ['🟦', '🟥', '🟨', '🟩']

// Room 9
const ECO_POOL = [
  { name: 'Vi khuẩn', icon: '🦠', tier: 0 },
  { name: 'Tảo', icon: '🌿', tier: 0 },
  { name: 'Nấm', icon: '🍄', tier: 0 },
  { name: 'Côn trùng', icon: '🐛', tier: 1 },
  { name: 'Ốc sên', icon: '🐌', tier: 1 },
  { name: 'Cá nhỏ', icon: '🐟', tier: 1 },
  { name: 'Ếch', icon: '🐸', tier: 2 },
  { name: 'Chim', icon: '🐦', tier: 2 },
  { name: 'Rắn', icon: '🐍', tier: 2 },
  { name: 'Thỏ', icon: '🐰', tier: 2 },
  { name: 'Cáo', icon: '🦊', tier: 3 },
  { name: 'Đại bàng', icon: '🦅', tier: 3 },
  { name: 'Sói', icon: '🐺', tier: 3 },
  { name: 'Gấu', icon: '🐻', tier: 4 },
]

// Room 10
const PORTAL_COLORS = ['🔴', '🔵', '🟢', '🟡', '🟣']

// Room 11
const SPECTRUM_NAMES = ['Đỏ', 'Cam', 'Vàng', 'Lục']

// Room 12
const RUNE_SYMS = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ']
const RITUAL_SYM_ICONS = ['🌙', '⭐', '🔥', '💧', '🌊', '🍃', '💀', '👁️', '🗝️']

// ═══════════════════════════════════
//  Puzzle parameter types
// ═══════════════════════════════════

export interface Room1Params {
  starmap: { grid: string[]; targets: number[]; aClues: string[]; bClues: string[] }
  freq: { sequence: number[]; aClues: string[]; bClues: string[] }
}
export interface Room2Params {
  switches: { initial: number[]; solution: number[]; aClues: string[]; bClues: string[] }
  tank: { left: string[]; right: string[]; matches: number[]; aClues: string[]; bClues: string[] }
}
export interface Room3Params {
  reactor: { tiles: number[]; scramble: number[]; pathCells: number[]; aClues: string[]; bClues: string[] }
  wave: { code: number[]; aClues: string[]; bClues: string[] }
}
export interface Room4Params {
  coords: { hWalls: number[]; vWalls: number[]; aClues: string[]; bClues: string[] }
  dish: { codeSyms: string[]; answer: number[]; aClues: string[]; bClues: string[] }
}
export interface Room5Params {
  cargo: { gridA: string[]; gridB: string[]; diffs: number[]; aClues: string[]; bClues: string[] }
  colorLock: { target: number[]; aVisible: number[]; bVisible: number[]; aClues: string[]; bClues: string[] }
}
export interface Room6Params {
  launch: { items: string[]; correct: number[]; crossClues: { text: string; room: number; role: Role }[]; aClues: string[]; bClues: string[] }
  ignition: { code: string; aClues: string[]; bClues: string[] }
}
export interface Room7Params {
  chem: {
    elements: string[]; grid: number[]; compounds: { name: string; formula: string; icon: string; elements: number[] }[]
    targets: number[][]; aClues: string[]; bClues: string[]
  }
  wires: {
    connections: number[]; nodeLabelsL: string[]; nodeLabelsR: string[]; wireColors: string[]
    aClues: string[]; bClues: string[]
  }
}
export interface Room8Params {
  gravity: {
    walls: number[]; objects: { pos: number; target: number; icon: string }[]
    aClues: string[]; bClues: string[]
  }
  clocks: {
    targets: number[]; initials: number[]; clockNames: string[]
    aClues: string[]; bClues: string[]
  }
}
export interface Room9Params {
  dna: {
    strand: string[]; complement: string[]
    aVisible: number[]; bVisible: number[]
    aClues: string[]; bClues: string[]
  }
  ecosystem: {
    chains: { organisms: { name: string; icon: string; tier: number }[] }[]
    answer: number[][]
    aClues: string[]; bClues: string[]
  }
}
export interface Room10Params {
  mirror: {
    grid: number[]; targets: number[]; mirrorAxis: 'h' | 'v'
    aClues: string[]; bClues: string[]
  }
  portal: {
    entrances: number[]; exits: number[]; colors: string[]
    walls: number[]
    aClues: string[]; bClues: string[]
  }
}
export interface Room11Params {
  constellation: {
    stars: { x: number; y: number; id: number }[]
    edges: [number, number][]
    aClues: string[]; bClues: string[]
  }
  spectrum: {
    targets: number[][]; channelNames: string[]
    aClues: string[]; bClues: string[]
  }
}
export interface Room12Params {
  runes: {
    runeMap: Record<string, string>; code: string[]
    answer: string[]
    aClues: string[]; bClues: string[]
  }
  ritual: {
    slots: string[]; answer: number[]
    symbolIcons: string[]
    aClues: string[]; bClues: string[]
  }
}

export interface SecretInfo {
  id: string; room: number; xPct: number; yPct: number
  label: string; icon: string; aText: string; bText: string
}

export interface AllPuzzleParams {
  room1: Room1Params; room2: Room2Params; room3: Room3Params
  room4: Room4Params; room5: Room5Params; room6: Room6Params
  room7: Room7Params; room8: Room8Params
  room9: Room9Params; room10: Room10Params
  room11: Room11Params; room12: Room12Params
  secrets: SecretInfo[]
}

// ═══════════════════════════════════
//  Helper functions (exported)
// ═══════════════════════════════════

export function rotatePipe(type: number, times: number): number {
  let t = type
  for (let i = 0; i < ((times % 4) + 4) % 4; i++) {
    const T = t & 1, R = (t >> 1) & 1, B = (t >> 2) & 1, L = (t >> 3) & 1
    t = L | (T << 1) | (R << 2) | (B << 3)
  }
  return t
}

function getDir(from: number, to: number, size: number): number {
  if (to === from - size) return 1 // up
  if (to === from + 1) return 2    // right
  if (to === from + size) return 4 // down
  if (to === from - 1) return 8    // left
  return 0
}

export function canMoveMaze(pos: number, dir: string, hWalls: number[], vWalls: number[], size = MAZE_SIZE): [boolean, number] {
  const r = Math.floor(pos / size), c = pos % size
  if (dir === 'up') return [r > 0 && !hWalls[(r - 1) * size + c], pos - size]
  if (dir === 'down') return [r < size - 1 && !hWalls[r * size + c], pos + size]
  if (dir === 'left') return [c > 0 && !vWalls[r * (size - 1) + (c - 1)], pos - 1]
  if (dir === 'right') return [c < size - 1 && !vWalls[r * (size - 1) + c], pos + 1]
  return [false, pos]
}

export function evaluateGuess(guess: number[], code: number[]): [number, number] {
  let exact = 0
  const cr: number[] = [], gr: number[] = []
  for (let i = 0; i < code.length; i++) {
    if (guess[i] === code[i]) exact++
    else { cr.push(code[i]); gr.push(guess[i]) }
  }
  let color = 0
  for (const g of gr) {
    const idx = cr.indexOf(g)
    if (idx !== -1) { color++; cr.splice(idx, 1) }
  }
  return [exact, color]
}

// ═══════════════════════════════════
//  Generation functions
// ═══════════════════════════════════

// ── Room 1A: Hidden Object (6×6 grid, 10 targets) ──

function genHiddenObject(rng: Rng) {
  const pool = rng.shuffle([...ITEM_POOL]).slice(0, HO_TOTAL)
  const indices = rng.shuffle(Array.from({ length: HO_TOTAL }, (_, i) => i))
  const targets = indices.slice(0, HO_TARGETS)
  const half = Math.ceil(HO_TARGETS / 2)
  const aTargets = targets.slice(0, half)
  const bTargets = targets.slice(half)

  function makeClues(myTargets: number[], allTargets: number[]): string[] {
    const clues: string[] = []
    for (let i = 0; i < myTargets.length; i++) {
      const t = myTargets[i]
      const row = Math.floor(t / HO_COLS)
      const col = t % HO_COLS
      const icon = pool[t]
      const sector = row < HO_ROWS / 2 ? 'ALPHA' : 'BETA'

      if (i < 2) {
        clues.push(`🔍 ${icon}`)
      } else if (i < 4) {
        const desc = ITEM_HINTS[icon] || icon
        clues.push(`📝 "${desc}" — khu ${sector}`)
      } else {
        clues.push(`📍 Cột ${String.fromCharCode(65 + col)}, khu ${sector}`)
      }
    }
    const topCount = allTargets.filter(t => Math.floor(t / HO_COLS) < HO_ROWS / 2).length
    clues.push(`📊 ALPHA: ${topCount} | BETA: ${HO_TARGETS - topCount}`)
    return clues
  }

  return {
    grid: pool,
    targets,
    aClues: makeClues(aTargets, targets),
    bClues: makeClues(bTargets, targets),
  }
}

// ── Room 1B: Simon Says (10 steps, 6 buttons) ──

function genSimon(rng: Rng) {
  const sequence = Array.from({ length: SIMON_STEPS }, () => rng.nextInt(0, SIMON_BUTTONS - 1))
  const aSteps = Array.from({ length: SIMON_STEPS }, (_, i) => i).filter(i => i % 2 === 0)
  const bSteps = Array.from({ length: SIMON_STEPS }, (_, i) => i).filter(i => i % 2 === 1)

  function makeClues(mySteps: number[]): string[] {
    const clues: string[] = []
    for (let si = 0; si < mySteps.length; si++) {
      const idx = mySteps[si]
      if (si < 2) {
        clues.push(`Bước ${idx + 1}: ${SIMON_NAMES[sequence[idx]]}`)
      } else {
        let sameRef = -1
        for (let j = 0; j < idx; j++) {
          if (sequence[j] === sequence[idx]) { sameRef = j; break }
        }
        if (sameRef >= 0) {
          clues.push(`Bước ${idx + 1} = bước ${sameRef + 1}`)
        } else {
          const not = rng.shuffle(
            Array.from({ length: SIMON_BUTTONS }, (_, j) => j)
              .filter(c => c !== sequence[idx])
          ).slice(0, 3)
          clues.push(`Bước ${idx + 1} ≠ ${not.map(c => SIMON_NAMES[c]).join(', ')}`)
        }
      }
    }
    return clues
  }

  const aClues = makeClues(aSteps)
  const bClues = makeClues(bSteps)

  const freq: Record<number, number> = {}
  for (const s of sequence) freq[s] = (freq[s] || 0) + 1
  const top = Object.entries(freq).sort((a, b) => Number(b[1]) - Number(a[1]))
  if (top.length > 0) aClues.push(`📊 ${SIMON_NAMES[Number(top[0][0])]} ×${top[0][1]}`)

  let adj = 0
  for (let i = 1; i < SIMON_STEPS; i++) if (sequence[i] === sequence[i - 1]) adj++
  bClues.push(`📊 ${adj} cặp liên tiếp cùng màu`)

  return { sequence, aClues, bClues }
}

// ── Room 2A: Lights Out (4×4, 5-7 moves) ──

function genLightsOut(rng: Rng) {
  const cells = new Array(LO_TOTAL).fill(0)
  const solution: number[] = []
  const count = rng.nextInt(5, 7)
  const pool = rng.shuffle(Array.from({ length: LO_TOTAL }, (_, i) => i))
  for (let k = 0; k < count; k++) {
    const idx = pool[k]
    solution.push(idx)
    cells[idx] ^= 1
    const r = Math.floor(idx / LO_SIZE), c = idx % LO_SIZE
    if (r > 0) cells[idx - LO_SIZE] ^= 1
    if (r < LO_SIZE - 1) cells[idx + LO_SIZE] ^= 1
    if (c > 0) cells[idx - 1] ^= 1
    if (c < LO_SIZE - 1) cells[idx + 1] ^= 1
  }
  const POS_NAMES = Array.from({ length: LO_TOTAL }, (_, i) => {
    const r = Math.floor(i / LO_SIZE), c = i % LO_SIZE
    return `hàng ${r + 1} cột ${c + 1}`
  })
  const half = Math.ceil(solution.length / 2)
  const aClues: string[] = []
  const bClues: string[] = []
  const aSol = solution.slice(0, half)
  const bSol = solution.slice(half)
  const seenRows = new Set<number>()
  for (let k = 0; k < aSol.length; k++) {
    if (k === 0) aClues.push(`Bấm ô ${POS_NAMES[aSol[k]]}`)
    else {
      const r = Math.floor(aSol[k] / LO_SIZE)
      if (seenRows.has(r)) continue
      seenRows.add(r)
      aClues.push(`Hàng ${r + 1} có ${solution.filter(s => Math.floor(s / LO_SIZE) === r).length} ô cần bấm`)
    }
  }
  const seenCols = new Set<number>()
  for (let k = 0; k < bSol.length; k++) {
    if (k === 0) bClues.push(`Bấm ô ${POS_NAMES[bSol[k]]}`)
    else {
      const c = bSol[k] % LO_SIZE
      if (seenCols.has(c)) continue
      seenCols.add(c)
      bClues.push(`Cột ${c + 1} có ${solution.filter(s => s % LO_SIZE === c).length} ô cần bấm`)
    }
  }
  aClues.push(`📊 Tổng ${solution.length} ô cần bấm`)
  const emptyRows = Array.from({ length: LO_SIZE }, (_, r) => r)
    .filter(r => !solution.some(s => Math.floor(s / LO_SIZE) === r))
  if (emptyRows.length > 0) bClues.push(`📊 Hàng ${emptyRows.map(r => r + 1).join(', ')} không cần bấm`)
  else bClues.push(`📊 Mỗi hàng đều có ô cần bấm`)
  return {
    initial: [...cells],
    solution,
    aClues,
    bClues,
  }
}

// ── Room 2B: Match Pairs (7 pairs) ──

function genMatchPairs(rng: Rng) {
  const pairIdx = rng.shuffle(Array.from({ length: PAIR_L.length }, (_, i) => i)).slice(0, PAIR_COUNT)
  const left = pairIdx.map(i => PAIR_L[i])
  const correctRight = pairIdx.map(i => PAIR_R[i])
  const perm = rng.shuffle(Array.from({ length: PAIR_COUNT }, (_, i) => i))
  const right = perm.map(j => correctRight[j])
  const matches = Array.from({ length: PAIR_COUNT }, (_, i) => perm.indexOf(i))
  const aCount = Math.ceil(PAIR_COUNT / 2)
  const aClues = Array.from({ length: aCount }, (_, i) => `${left[i]} ↔ ${right[matches[i]]}`)
  const bClues: string[] = []
  for (let k = 0; k < PAIR_COUNT - aCount + 1; k++) {
    const idx = aCount - 1 + k
    if (k === 0) bClues.push(`${left[idx]} ↔ ${right[matches[idx]]}`)
    else bClues.push(`${left[idx]} → vị trí ${matches[idx] + 1} bên phải`)
  }
  bClues.push(`📊 Tổng ${PAIR_COUNT} cặp kết nối`)
  return {
    left,
    right,
    matches,
    aClues,
    bClues,
  }
}

// ── Room 3A: Pipes (4×4 grid) ──

function findPipePath(rng: Rng): number[] {
  const size = PIPE_SIZE
  for (let attempt = 0; attempt < 30; attempt++) {
    const startR = rng.nextInt(0, size - 1)
    const start = startR * size
    const endR = rng.nextInt(0, size - 1)
    const end = endR * size + size - 1

    const visited = new Set<number>()
    const path: number[] = []

    const dfs = (cell: number): boolean => {
      path.push(cell)
      visited.add(cell)
      if (cell === end && path.length >= size) return true

      const r = Math.floor(cell / size), c = cell % size
      const neighbors: number[] = []
      if (r > 0 && !visited.has(cell - size)) neighbors.push(cell - size)
      if (r < size - 1 && !visited.has(cell + size)) neighbors.push(cell + size)
      if (c > 0 && !visited.has(cell - 1)) neighbors.push(cell - 1)
      if (c < size - 1 && !visited.has(cell + 1)) neighbors.push(cell + 1)

      const shuffled = rng.shuffle(neighbors)
      for (const next of shuffled) {
        if (dfs(next)) return true
      }
      path.pop()
      visited.delete(cell)
      return false
    }

    if (dfs(start) && path.length >= size) return path
  }
  return Array.from({ length: size }, (_, i) => i)
}

function genPipes(rng: Rng) {
  const size = PIPE_SIZE
  const total = PIPE_TOTAL
  const path = findPipePath(rng)
  const pathSet = new Set(path)
  const tiles = new Array(total).fill(0)

  for (let i = 0; i < path.length; i++) {
    const cell = path[i]
    let mask = 0
    if (i === 0) mask |= 8
    if (i === path.length - 1) mask |= 2
    if (i > 0) mask |= getDir(cell, path[i - 1], size)
    if (i < path.length - 1) mask |= getDir(cell, path[i + 1], size)
    tiles[cell] = mask
  }
  for (let i = 0; i < total; i++) {
    if (!pathSet.has(i)) tiles[i] = rng.pick([1, 2, 4, 8, 3, 5, 6, 9, 10, 12])
  }

  const scramble = tiles.map(() => rng.nextInt(1, 3))
  const dirN: Record<number, string> = { 1: 'trên', 2: 'phải', 4: 'dưới', 8: 'trái' }
  function desc(t: number) {
    return [1, 2, 4, 8].filter(d => t & d).map(d => dirN[d]).join('+')
  }
  function posName(idx: number) {
    return `hàng ${Math.floor(idx / size) + 1} cột ${idx % size + 1}`
  }

  const pShuf = rng.shuffle([...path])
  const aClues: string[] = []
  const bClues: string[] = []
  aClues.push(`Ô ${posName(pShuf[0])}: hướng ${desc(tiles[pShuf[0]])}`)
  if (pShuf.length > 1) {
    const r = Math.floor(pShuf[1] / size)
    aClues.push(`Đường ống đi qua hàng ${r + 1}`)
  }
  bClues.push(`Ô ${posName(pShuf[Math.min(2, pShuf.length - 1)])}: hướng ${desc(tiles[pShuf[Math.min(2, pShuf.length - 1)]])}`)
  if (pShuf.length > 3) {
    const c = pShuf[3] % size
    bClues.push(`Đường ống đi qua cột ${c + 1}`)
  }
  aClues.push(`📊 Đường ống dài ${path.length} ô`)
  bClues.push(`📊 Bắt đầu bên trái, kết thúc bên phải`)
  return {
    tiles,
    scramble,
    pathCells: [...path],
    aClues,
    bClues,
  }
}

// ── Room 3B: Mastermind (5 slots, 7 symbols) ──

function genMastermind(rng: Rng) {
  const pool = rng.shuffle(Array.from({ length: MASTER_SYM_COUNT }, (_, i) => i))
  const code = pool.slice(0, MASTER_SLOTS)

  const aClues: string[] = []
  const bClues: string[] = []

  for (let i = 0; i < MASTER_SLOTS; i++) {
    const notThis = rng.pick(Array.from({ length: MASTER_SYM_COUNT }, (_, j) => j).filter(x => x !== code[i]))
    const clue = `Vị trí ${i + 1} KHÔNG phải ${MASTER_SYMS[notThis]}`
    if (i % 2 === 0) aClues.push(clue)
    else bClues.push(clue)
  }

  const firstHalf = code.filter(c => c < Math.ceil(MASTER_SYM_COUNT / 2)).length
  aClues.push(`Có ${firstHalf} trong ${Math.ceil(MASTER_SYM_COUNT / 2)} màu đầu (${MASTER_SYMS.slice(0, Math.ceil(MASTER_SYM_COUNT / 2)).join('')})`)

  const secondHalf = code.filter(c => c >= Math.floor(MASTER_SYM_COUNT / 2)).length
  bClues.push(`Có ${secondHalf} trong ${MASTER_SYM_COUNT - Math.floor(MASTER_SYM_COUNT / 2)} màu cuối (${MASTER_SYMS.slice(Math.floor(MASTER_SYM_COUNT / 2)).join('')})`)

  return { code, aClues, bClues }
}

// ── Room 4A: Maze (7×7) ──

function genMaze(rng: Rng) {
  const size = MAZE_SIZE
  const total = size * size
  const hWalls = new Array((size - 1) * size).fill(1)
  const vWalls = new Array(size * (size - 1)).fill(1)
  const visited = new Set<number>()
  const stack: number[] = [0]
  visited.add(0)
  while (stack.length > 0) {
    const cell = stack[stack.length - 1]
    const r = Math.floor(cell / size), c = cell % size
    const nbrs: { cell: number; wt: 'h' | 'v'; wi: number }[] = []
    if (r > 0 && !visited.has(cell - size)) nbrs.push({ cell: cell - size, wt: 'h', wi: (r - 1) * size + c })
    if (r < size - 1 && !visited.has(cell + size)) nbrs.push({ cell: cell + size, wt: 'h', wi: r * size + c })
    if (c > 0 && !visited.has(cell - 1)) nbrs.push({ cell: cell - 1, wt: 'v', wi: r * (size - 1) + (c - 1) })
    if (c < size - 1 && !visited.has(cell + 1)) nbrs.push({ cell: cell + 1, wt: 'v', wi: r * (size - 1) + c })
    if (nbrs.length === 0) { stack.pop(); continue }
    const n = nbrs[Math.floor(rng.next() * nbrs.length)]
    if (n.wt === 'h') hWalls[n.wi] = 0; else vWalls[n.wi] = 0
    visited.add(n.cell)
    stack.push(n.cell)
  }
  return {
    hWalls,
    vWalls,
    aClues: ['Bạn thấy tường NGANG (giữa hàng)', `Di chuyển đến 🚪 góc dưới-phải (ô ${total - 1})`],
    bClues: ['Bạn thấy tường DỌC (giữa cột)', `Di chuyển đến 🚪 góc dưới-phải (ô ${total - 1})`],
  }
}

// ── Room 4B: Cipher (7 code symbols, 10 total) ──

function genCipher(rng: Rng) {
  const symPerm = rng.shuffle(Array.from({ length: CIPHER_TOTAL_SYMS }, (_, i) => i))
  const codeIdx = rng.shuffle(Array.from({ length: CIPHER_TOTAL_SYMS }, (_, i) => i)).slice(0, CIPHER_CODE_LEN)
  const codeSyms = codeIdx.map(i => CIPHER_SYMS[i])
  const answer = codeIdx.map(i => symPerm[i])
  // Chỉ phát manh mối cho các ký hiệu CÓ trong mã — tránh manh mối thừa gây rối
  const clueOrder = rng.shuffle([...codeIdx])
  const half = Math.ceil(clueOrder.length / 2)
  return {
    codeSyms,
    answer,
    aClues: clueOrder.slice(0, half).map(i => `${CIPHER_SYMS[i]} = ${CIPHER_LETTERS[symPerm[i]]}`),
    bClues: clueOrder.slice(half).map(i => `${CIPHER_SYMS[i]} = ${CIPHER_LETTERS[symPerm[i]]}`),
  }
}

// ── Room 5A: Spot Difference (4×4, 5 diffs) ──

function genSpotDiff(rng: Rng) {
  const totalItems = DIFF_TOTAL + DIFF_COUNT + 2
  const pool = rng.shuffle([...ITEM_POOL]).slice(0, totalItems)
  const base = pool.slice(0, DIFF_TOTAL)
  const subs = pool.slice(DIFF_TOTAL, DIFF_TOTAL + DIFF_COUNT)
  const diffIdx = rng.shuffle(Array.from({ length: DIFF_TOTAL }, (_, i) => i)).slice(0, DIFF_COUNT)
  const gridA = [...base]
  const gridB = [...base]
  for (let k = 0; k < DIFF_COUNT; k++) gridB[diffIdx[k]] = subs[k]
  const topDiffs = diffIdx.filter(i => Math.floor(i / DIFF_SIZE) < DIFF_SIZE / 2).length
  const leftDiffs = diffIdx.filter(i => i % DIFF_SIZE < DIFF_SIZE / 2).length
  return {
    gridA,
    gridB,
    diffs: diffIdx,
    aClues: [
      `Tìm ${DIFF_COUNT} ô khác biệt giữa 2 lưới`,
      `📊 ${topDiffs} khác biệt ở nửa trên`,
      `📝 Hàng ${Math.floor(diffIdx[0] / DIFF_SIZE) + 1} có ô khác biệt`,
    ],
    bClues: [
      `Tìm ${DIFF_COUNT} ô khác biệt giữa 2 lưới`,
      `📊 ${leftDiffs} khác biệt ở nửa trái`,
      `📝 Cột ${diffIdx[diffIdx.length - 1] % DIFF_SIZE + 1} có ô khác biệt`,
    ],
  }
}

// ── Room 5B: Pattern (4×4, 5 colors) ──

function genPattern(rng: Rng) {
  const target = Array.from({ length: PATTERN_TOTAL }, () => rng.nextInt(0, PATTERN_COLOR_COUNT - 1))
  const idx = rng.shuffle(Array.from({ length: PATTERN_TOTAL }, (_, i) => i))
  const aCount = Math.ceil(PATTERN_TOTAL * 0.45)
  const bCount = PATTERN_TOTAL - Math.floor(PATTERN_TOTAL * 0.3)
  return {
    target,
    aVisible: idx.slice(0, aCount),
    bVisible: idx.slice(PATTERN_TOTAL - bCount),
    aClues: [
      `Bạn thấy mục tiêu cho ${aCount} ô (viền sáng)`,
      `📊 Màu ${PATTERN_COLORS[target[0]]} xuất hiện ${target.filter(t => t === target[0]).length} lần`,
    ],
    bClues: [
      `Bạn thấy mục tiêu cho ${bCount} ô (viền sáng)`,
      `📊 ${PATTERN_COLOR_COUNT} màu khác nhau trong lưới`,
    ],
  }
}

// ── Room 6A: Ordering (8 items) ──

function genOrdering(rng: Rng) {
  const items = rng.shuffle([...LAUNCH_ITEMS])
  const perm = rng.shuffle(Array.from({ length: ORDER_COUNT }, (_, i) => i))
  const first = perm.indexOf(0)
  const last = perm.indexOf(ORDER_COUNT - 1)
  const rem = Array.from({ length: ORDER_COUNT }, (_, i) => i).filter(i => i !== first && i !== last)
  rem.sort((a, b) => perm[a] - perm[b])

  const crossClues: { text: string; room: number; role: Role }[] = [
    { text: `${items[first]} ở vị trí đầu tiên`, room: 1, role: 'A' },
    { text: `${items[last]} ở vị trí cuối cùng`, room: 2, role: 'B' },
  ]
  for (let i = 0; i < rem.length - 1 && crossClues.length < 7; i++) {
    const room = Math.min(5, Math.floor(i / 2) + 1)
    crossClues.push({
      text: `${items[rem[i]]} đứng trước ${items[rem[i + 1]]}`,
      room,
      role: i % 2 === 0 ? 'A' : 'B',
    })
  }

  return {
    items,
    correct: [...perm],
    crossClues,
    aClues: ['Manh mối ở nhật ký phi hành!'],
    bClues: ['Manh mối ở nhật ký phi hành!'],
  }
}

// ── Room 7A: Chemical Mixing ──

function genChemical(rng: Rng) {
  const selectedCompounds = rng.shuffle([...COMPOUND_RECIPES])
    .filter(c => c.elements.every(e => e < CHEM_ELEMENTS))
    .slice(0, CHEM_COMPOUNDS)

  const grid = Array.from({ length: CHEM_GRID_TOTAL }, () => rng.nextInt(0, CHEM_ELEMENTS - 1))
  const targets: number[][] = []
  for (const compound of selectedCompounds) {
    const cells: number[] = []
    for (const elemIdx of compound.elements) {
      const candidates = grid
        .map((v, i) => ({ v, i }))
        .filter(x => x.v === elemIdx && !cells.includes(x.i))
      if (candidates.length > 0) {
        cells.push(rng.pick(candidates).i)
      } else {
        const emptySlot = rng.pick(
          Array.from({ length: CHEM_GRID_TOTAL }, (_, i) => i).filter(i => !cells.includes(i))
        )
        grid[emptySlot] = elemIdx
        cells.push(emptySlot)
      }
    }
    targets.push(cells)
  }

  const half = Math.ceil(selectedCompounds.length / 2)
  const aClues = selectedCompounds.slice(0, half).map(c =>
    `${c.icon} ${c.name} (${c.formula}) = ${c.elements.map(e => ELEMENT_SYMS[e]).join(' + ')}`
  )
  const bClues = selectedCompounds.slice(half).map(c =>
    `${c.icon} ${c.name} (${c.formula}) = ${c.elements.map(e => ELEMENT_SYMS[e]).join(' + ')}`
  )

  return {
    elements: ELEMENT_SYMS.slice(0, CHEM_ELEMENTS),
    grid,
    compounds: selectedCompounds.map(c => ({
      name: c.name, formula: c.formula, icon: c.icon, elements: c.elements,
    })),
    targets,
    aClues: [...aClues, `Lưới ${CHEM_GRID_SIZE}×${CHEM_GRID_SIZE}, chọn ô để trộn`],
    bClues: [...bClues, `Lưới ${CHEM_GRID_SIZE}×${CHEM_GRID_SIZE}, chọn ô để trộn`],
  }
}

// ── Room 7B: Wire Tracing ──

function genWires(rng: Rng) {
  const perm = rng.shuffle(Array.from({ length: WIRE_COUNT }, (_, i) => i))
  const connections = perm
  const nodeLabelsL = Array.from({ length: WIRE_COUNT }, (_, i) => `L${i + 1}`)
  const nodeLabelsR = Array.from({ length: WIRE_COUNT }, (_, i) => `R${i + 1}`)
  const wireColors = WIRE_COLORS.slice(0, WIRE_COUNT)

  const aVisible = rng.shuffle(Array.from({ length: WIRE_COUNT }, (_, i) => i)).slice(0, Math.ceil(WIRE_COUNT / 2))
  const bVisible = Array.from({ length: WIRE_COUNT }, (_, i) => i).filter(i => !aVisible.includes(i))

  const aClues = aVisible.map(i => `Dây ${wireColors[i]}: ${nodeLabelsL[i]} → ${nodeLabelsR[connections[i]]}`)
  const bClues = bVisible.map(i => `Dây ${wireColors[i]}: ${nodeLabelsL[i]} → ${nodeLabelsR[connections[i]]}`)

  return { connections, nodeLabelsL, nodeLabelsR, wireColors, aClues, bClues }
}

// ── Room 8A: Gravity Puzzle ──

function genGravity(rng: Rng) {
  const walls = new Array(GRAV_TOTAL).fill(0)
  const wallCount = rng.nextInt(4, 7)
  const wallPool = rng.shuffle(Array.from({ length: GRAV_TOTAL }, (_, i) => i)
    .filter(i => {
      const r = Math.floor(i / GRAV_SIZE), c = i % GRAV_SIZE
      return r > 0 && r < GRAV_SIZE - 1 && c > 0 && c < GRAV_SIZE - 1
    }))
  for (let i = 0; i < wallCount && i < wallPool.length; i++) {
    walls[wallPool[i]] = 1
  }

  const freePositions = Array.from({ length: GRAV_TOTAL }, (_, i) => i).filter(i => !walls[i])
  const shuffledFree = rng.shuffle([...freePositions])
  const objectPositions = shuffledFree.slice(0, GRAV_OBJECTS)
  const targetPositions = shuffledFree.slice(GRAV_OBJECTS, GRAV_OBJECTS * 2)

  const objects = Array.from({ length: GRAV_OBJECTS }, (_, i) => ({
    pos: objectPositions[i],
    target: targetPositions[i],
    icon: GRAV_ICONS[i],
  }))

  const wallPosNames = wallPool.slice(0, wallCount).map(w =>
    `Tường tại [${Math.floor(w / GRAV_SIZE) + 1},${w % GRAV_SIZE + 1}]`
  )
  const halfW = Math.ceil(wallPosNames.length / 2)

  return {
    walls,
    objects,
    aClues: [
      ...wallPosNames.slice(0, halfW),
      ...objects.slice(0, Math.ceil(GRAV_OBJECTS / 2)).map(o =>
        `${o.icon} cần đến [${Math.floor(o.target / GRAV_SIZE) + 1},${o.target % GRAV_SIZE + 1}]`
      ),
      'Dùng 4 hướng trọng lực để di chuyển vật thể',
    ],
    bClues: [
      ...wallPosNames.slice(halfW),
      ...objects.slice(Math.ceil(GRAV_OBJECTS / 2)).map(o =>
        `${o.icon} cần đến [${Math.floor(o.target / GRAV_SIZE) + 1},${o.target % GRAV_SIZE + 1}]`
      ),
      `Tối đa ${GRAV_MAX_MOVES} bước di chuyển`,
    ],
  }
}

// ── Room 8B: Clock Puzzle ──

function genClocks(rng: Rng) {
  const targets = Array.from({ length: CLOCK_COUNT }, () => rng.nextInt(0, CLOCK_POSITIONS - 1))
  const initials = targets.map(t => (t + rng.nextInt(2, 8)) % CLOCK_POSITIONS)
  const clockNames = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'].slice(0, CLOCK_COUNT)

  const aClues: string[] = []
  const bClues: string[] = []

  for (let i = 0; i < CLOCK_COUNT; i++) {
    const diff = ((targets[i] - initials[i]) + CLOCK_POSITIONS) % CLOCK_POSITIONS
    const clue = `${clockNames[i]}: ${CLOCK_ICONS[targets[i]]} (xoay ${diff > 6 ? diff - 12 : diff} bước)`
    if (i % 2 === 0) aClues.push(clue)
    else bClues.push(clue)
  }

  const sumTarget = targets.reduce((a, b) => a + b, 0)
  aClues.push(`Tổng vị trí tất cả đồng hồ = ${sumTarget}`)
  bClues.push(`Hiệu đồng hồ 1 và cuối = ${Math.abs(targets[0] - targets[CLOCK_COUNT - 1])}`)

  return { targets, initials, clockNames, aClues, bClues }
}

// ── Room 9A: DNA Sequence ──

function genDNA(rng: Rng) {
  const strand = Array.from({ length: DNA_LENGTH }, () => rng.pick([...DNA_BASES]))
  const complement = strand.map(b => DNA_PAIRS[b])

  const indices = Array.from({ length: DNA_LENGTH }, (_, i) => i)
  const shuffled = rng.shuffle(indices)
  const aVisible = shuffled.slice(0, Math.ceil(DNA_LENGTH / 2))
  const bVisible = shuffled.slice(Math.ceil(DNA_LENGTH / 2))

  const aClues: string[] = [
    `Chuỗi gốc tại vị trí ${aVisible.map(i => i + 1).join(', ')}`,
    ...aVisible.map(i => `Vị trí ${i + 1}: ${strand[i]} → ?`),
  ]
  const bClues: string[] = [
    `Chuỗi bổ sung tại vị trí ${bVisible.map(i => i + 1).join(', ')}`,
    ...bVisible.map(i => `Vị trí ${i + 1}: ? → ${complement[i]}`),
  ]

  return { strand, complement, aVisible, bVisible, aClues, bClues }
}

// ── Room 9B: Ecosystem Balance ──

function genEcosystem(rng: Rng) {
  const chains: { organisms: { name: string; icon: string; tier: number }[] }[] = []
  const answer: number[][] = []

  for (let c = 0; c < ECO_CHAINS; c++) {
    const pool = rng.shuffle([...ECO_POOL])
    const tiers = [0, 1, 2, 3, 4]
    const chain: { name: string; icon: string; tier: number }[] = []
    for (const tier of tiers) {
      const candidate = pool.find(o => o.tier === tier && !chain.find(x => x.name === o.name))
      if (candidate) chain.push(candidate)
      if (chain.length >= ECO_CHAIN_LENGTH) break
    }
    while (chain.length < ECO_CHAIN_LENGTH) {
      const extra = pool.find(o => !chain.find(x => x.name === o.name))
      if (extra) chain.push(extra)
      else break
    }
    chain.sort((a, b) => a.tier - b.tier)
    chains.push({ organisms: rng.shuffle([...chain]) })
    const orderMap = chains[c].organisms.map(o => chain.findIndex(x => x.name === o.name))
    answer.push(orderMap)
  }

  const aClues: string[] = []
  const bClues: string[] = []
  for (let c = 0; c < chains.length; c++) {
    const sorted = [...chains[c].organisms].sort((a, b) => a.tier - b.tier)
    if (c % 2 === 0) {
      aClues.push(`Chuỗi ${c + 1}: ${sorted[0].icon} là sinh vật cơ sở`)
      aClues.push(`${sorted[sorted.length - 1].icon} ở đỉnh chuỗi thức ăn`)
    } else {
      bClues.push(`Chuỗi ${c + 1}: ${sorted[0].icon} là sinh vật cơ sở`)
      bClues.push(`${sorted[sorted.length - 1].icon} ở đỉnh chuỗi thức ăn`)
    }
  }
  aClues.push('Sắp xếp từ thấp đến cao trong chuỗi thức ăn')
  bClues.push('Mỗi sinh vật ăn loại bên dưới nó')

  return { chains, answer, aClues, bClues }
}

// ── Room 10A: Mirror Dimension ──

function genMirror(rng: Rng) {
  const grid = Array.from({ length: MIRROR_TOTAL }, () => rng.nextInt(0, 3))
  const indices = rng.shuffle(Array.from({ length: MIRROR_TOTAL }, (_, i) => i))
  const targets = indices.slice(0, MIRROR_TARGETS)
  const mirrorAxis: 'h' | 'v' = rng.next() > 0.5 ? 'h' : 'v'

  const mirrorNames = { h: 'ngang', v: 'dọc' }
  const colorMap = ['⬛', '🟦', '🟥', '🟨']

  const aHalf = Math.ceil(MIRROR_TARGETS / 2)
  const aClues = [
    `Trục gương: ${mirrorNames[mirrorAxis]}`,
    ...targets.slice(0, aHalf).map(t => {
      const r = Math.floor(t / MIRROR_SIZE), c = t % MIRROR_SIZE
      return `Ô [${r + 1},${c + 1}] = ${colorMap[grid[t]]}`
    }),
  ]
  const bClues = [
    'Bạn nhìn qua gương — mọi thứ bị đảo ngược!',
    ...targets.slice(aHalf).map(t => {
      const r = Math.floor(t / MIRROR_SIZE), c = t % MIRROR_SIZE
      const mr = mirrorAxis === 'h' ? MIRROR_SIZE - 1 - r : r
      const mc = mirrorAxis === 'v' ? MIRROR_SIZE - 1 - c : c
      return `Ô phản chiếu [${mr + 1},${mc + 1}] = ${colorMap[grid[t]]}`
    }),
  ]

  return { grid, targets, mirrorAxis, aClues, bClues }
}

// ── Room 10B: Portal Connection ──

function genPortal(rng: Rng) {
  const size = PORTAL_GRID_SIZE
  const total = PORTAL_GRID_TOTAL
  const walls = new Array(total).fill(0)
  const wallCount = rng.nextInt(3, 6)
  const innerCells = Array.from({ length: total }, (_, i) => i)
    .filter(i => {
      const r = Math.floor(i / size), c = i % size
      return r > 0 && r < size - 1 && c > 0 && c < size - 1
    })
  const wallPool = rng.shuffle(innerCells)
  for (let i = 0; i < wallCount && i < wallPool.length; i++) walls[wallPool[i]] = 1

  const freeCells = Array.from({ length: total }, (_, i) => i).filter(i => !walls[i])
  const shuffledFree = rng.shuffle([...freeCells])
  const entrances = shuffledFree.slice(0, PORTAL_PAIRS)
  const exits = shuffledFree.slice(PORTAL_PAIRS, PORTAL_PAIRS * 2)
  const colors = PORTAL_COLORS.slice(0, PORTAL_PAIRS)

  const aHalf = Math.ceil(PORTAL_PAIRS / 2)
  const aClues = entrances.slice(0, aHalf).map((e, i) => {
    const r = Math.floor(e / size), c = e % size
    return `Cổng ${colors[i]} vào tại [${r + 1},${c + 1}]`
  })
  const bClues = exits.slice(0, PORTAL_PAIRS).map((e, i) => {
    const r = Math.floor(e / size), c = e % size
    return `Cổng ${colors[i]} ra tại [${r + 1},${c + 1}]`
  })
  aClues.push(`Nối cổng cùng màu, đường đi không được giao nhau`)
  bClues.push(`Tường chặn di chuyển, tìm đường vòng`)

  return { entrances, exits, colors, walls, aClues, bClues }
}

// ── Room 11A: Constellation Mapping ──

function genConstellation(rng: Rng) {
  const gridSize = STAR_GRID
  const positions = rng.shuffle(
    Array.from({ length: gridSize * gridSize }, (_, i) => i)
  ).slice(0, STAR_COUNT)

  const stars = positions.map((pos, id) => ({
    x: pos % gridSize,
    y: Math.floor(pos / gridSize),
    id,
  }))

  const edges: [number, number][] = []
  const edgeSet = new Set<string>()
  let attempts = 0
  while (edges.length < CONSTELLATION_EDGES && attempts < 100) {
    attempts++
    const a = rng.nextInt(0, STAR_COUNT - 1)
    const b = rng.nextInt(0, STAR_COUNT - 1)
    if (a === b) continue
    const key = `${Math.min(a, b)}-${Math.max(a, b)}`
    if (edgeSet.has(key)) continue
    const dx = stars[a].x - stars[b].x
    const dy = stars[a].y - stars[b].y
    if (Math.sqrt(dx * dx + dy * dy) > gridSize * 0.7) continue
    edgeSet.add(key)
    edges.push([a, b])
  }

  const aHalf = Math.ceil(edges.length / 2)
  const aClues = edges.slice(0, aHalf).map(([a, b]) =>
    `Nối sao ${a + 1} [${stars[a].x + 1},${stars[a].y + 1}] → sao ${b + 1} [${stars[b].x + 1},${stars[b].y + 1}]`
  )
  const bClues = edges.slice(aHalf).map(([a, b]) =>
    `Nối sao ${a + 1} [${stars[a].x + 1},${stars[a].y + 1}] → sao ${b + 1} [${stars[b].x + 1},${stars[b].y + 1}]`
  )
  aClues.push(`Tổng cộng ${CONSTELLATION_EDGES} đường nối`)
  bClues.push(`${STAR_COUNT} ngôi sao trên bản đồ`)

  return { stars, edges, aClues, bClues }
}

// ── Room 11B: Light Spectrum ──

function genSpectrum(rng: Rng) {
  const channelNames = [...SPECTRUM_NAMES]
  const targets: number[][] = []
  for (let t = 0; t < SPECTRUM_TARGETS; t++) {
    targets.push(Array.from({ length: SPECTRUM_CHANNELS }, () => rng.nextInt(1, SPECTRUM_MAX)))
  }

  const aClues: string[] = []
  const bClues: string[] = []

  for (let t = 0; t < SPECTRUM_TARGETS; t++) {
    const totalIntensity = targets[t].reduce((a, b) => a + b, 0)
    if (t % 2 === 0) {
      aClues.push(`Mục tiêu ${t + 1}: ${channelNames[0]}=${targets[t][0]}, ${channelNames[1]}=${targets[t][1]}`)
      bClues.push(`Mục tiêu ${t + 1}: tổng cường độ = ${totalIntensity}`)
    } else {
      bClues.push(`Mục tiêu ${t + 1}: ${channelNames[2]}=${targets[t][2]}, ${channelNames[3]}=${targets[t][3]}`)
      aClues.push(`Mục tiêu ${t + 1}: tổng cường độ = ${totalIntensity}`)
    }
  }

  return { targets, channelNames, aClues, bClues }
}

// ── Room 12A: Runic Decoder ──

function genRunes(rng: Rng) {
  const letters = 'ABCDEFGHIJ'.split('')
  const perm = rng.shuffle([...letters])
  const runeMap: Record<string, string> = {}
  for (let i = 0; i < RUNE_COUNT; i++) {
    runeMap[RUNE_SYMS[i]] = perm[i]
  }

  const codeIndices = rng.shuffle(Array.from({ length: RUNE_COUNT }, (_, i) => i)).slice(0, RUNE_CODE_LENGTH)
  const code = codeIndices.map(i => RUNE_SYMS[i])
  const answer = codeIndices.map(i => perm[i])

  // Chỉ phát manh mối cho các rune CÓ trong mã — tránh manh mối thừa gây rối
  const mapEntries = rng.shuffle([...codeIndices])
  const aHalf = Math.ceil(mapEntries.length / 2)
  const aClues = mapEntries.slice(0, aHalf).map(i => `${RUNE_SYMS[i]} = "${perm[i]}"`)
  const bClues = mapEntries.slice(aHalf).map(i => `${RUNE_SYMS[i]} = "${perm[i]}"`)
  aClues.push(`Giải mã ${RUNE_CODE_LENGTH} ký tự rune`)
  bClues.push(`Mỗi rune tương ứng 1 chữ cái`)

  return { runeMap, code, answer, aClues, bClues }
}

// ── Room 12B: Ritual Sequence ──

function genRitual(rng: Rng) {
  const symbolIcons = rng.shuffle([...RITUAL_SYM_ICONS]).slice(0, RITUAL_SLOTS)
  const answer = rng.shuffle(Array.from({ length: RITUAL_SLOTS }, (_, i) => i))
  const slots = Array.from({ length: RITUAL_SLOTS }, (_, i) => `Vị trí ${i + 1}`)

  const aClues: string[] = []
  const bClues: string[] = []

  aClues.push(`${symbolIcons[answer[0]]} phải ở vị trí đầu tiên`)
  bClues.push(`${symbolIcons[answer[RITUAL_SLOTS - 1]]} phải ở vị trí cuối cùng`)

  for (let i = 0; i < RITUAL_SLOTS - 1; i++) {
    const clue = `${symbolIcons[answer[i]]} đứng ngay trước ${symbolIcons[answer[i + 1]]}`
    if (i % 2 === 0) aClues.push(clue)
    else bClues.push(clue)
  }

  aClues.push(`Tổng cộng ${RITUAL_SLOTS} biểu tượng`)
  bClues.push('Mỗi biểu tượng chỉ dùng 1 lần')

  return { slots, answer, symbolIcons, aClues, bClues }
}

// ── Secrets ──

function genSecrets(p: Omit<AllPuzzleParams, 'secrets'>): SecretInfo[] {
  const lc = p.room6.ignition.code.split('').map(Number)
  return [
    { id: 's1_panel', room: 1, xPct: 0.12, yPct: 0.6, label: '', icon: '🔧',
      aText: `[Bảng mạch] Mã phóng VT 1 = ${lc[0]}`,
      bText: `[Bảng mạch] Mã phóng VT 2 = ${lc[1]}` },
    { id: 's1_screen', room: 1, xPct: 0.88, yPct: 0.22, label: '', icon: '📺',
      aText: `[Màn hình] Mã phóng VT 3 = ${lc[2]}`,
      bText: `[Màn hình] Mã phóng VT 4 = ${lc[3]}` },
    { id: 's2_note', room: 2, xPct: 0.5, yPct: 0.62, label: '', icon: '📝',
      aText: `[Ghi chú] Mã phóng VT 5 = ${lc[4]}`,
      bText: `[Ghi chú] Mã phóng VT 6 = ${lc[5]}` },
    { id: 's2_crack', room: 2, xPct: 0.9, yPct: 0.42, label: '', icon: '🔍',
      aText: `[Vết nứt] Tổng mã phóng = ${lc.reduce((a, b) => a + b, 0)}`,
      bText: `[Vết nứt] Mã phóng VT 7 = ${lc[6]}` },
    { id: 's3_blueprint', room: 3, xPct: 0.1, yPct: 0.3, label: '', icon: '📋',
      aText: `[Bản vẽ] Mã phóng VT 1+2 = ${lc[0] + lc[1]}`,
      bText: `[Bản vẽ] Mã phóng VT 8 = ${lc[7]}` },
    { id: 's3_logfile', room: 3, xPct: 0.9, yPct: 0.58, label: '', icon: '💾',
      aText: `[Log] Mã phóng VT 3 ${lc[2] > 5 ? '> 5' : '≤ 5'}`,
      bText: `[Log] Mã phóng VT 5+6 = ${lc[4] + lc[5]}` },
    { id: 's4_drawer', room: 4, xPct: 0.18, yPct: 0.58, label: '', icon: '🗄️',
      aText: `[Ngăn kéo] Mã phóng: số lớn nhất = ${Math.max(...lc)}`,
      bText: `[Ngăn kéo] Mã phóng: số nhỏ nhất = ${Math.min(...lc)}` },
    { id: 's4_tape', room: 4, xPct: 0.82, yPct: 0.28, label: '', icon: '📼',
      aText: `[Băng] Mã phóng: 4 số đầu tổng = ${lc[0] + lc[1] + lc[2] + lc[3]}`,
      bText: `[Băng] Mã phóng: 4 số cuối tổng = ${lc[4] + lc[5] + lc[6] + lc[7]}` },
    { id: 's5_photo', room: 5, xPct: 0.14, yPct: 0.35, label: '', icon: '🖼️',
      aText: `[Ảnh] Mã phóng VT 7 = ${lc[6]}`,
      bText: `[Ảnh] Mã phóng VT 1 = ${lc[0]}` },
    { id: 's5_locker', room: 5, xPct: 0.86, yPct: 0.55, label: '', icon: '🔒',
      aText: `[Tủ] Mã phóng VT 4 ${lc[3] % 2 === 0 ? 'chẵn' : 'lẻ'}`,
      bText: `[Tủ] Mã phóng VT 8 ${lc[7] > 5 ? '> 5' : '≤ 5'}` },
    { id: 's7_formula', room: 7, xPct: 0.5, yPct: 0.6, label: '', icon: '🧪',
      aText: `[Công thức] Mã phóng: VT 1×2 = ${lc[0] * lc[1]}`,
      bText: `[Công thức] Mã phóng: VT 7×8 = ${lc[6] * lc[7]}` },
    { id: 's7_manual', room: 7, xPct: 0.1, yPct: 0.3, label: '', icon: '📖',
      aText: `[Sổ tay] Mã phóng VT 2 ${lc[1] > lc[2] ? '>' : '≤'} VT 3`,
      bText: `[Sổ tay] Mã phóng VT 6 ${lc[5] > lc[6] ? '>' : '≤'} VT 7` },
    { id: 's8_diagram', room: 8, xPct: 0.12, yPct: 0.55, label: '', icon: '📐',
      aText: `[Sơ đồ] Mã phóng: hiệu VT1-VT8 = ${Math.abs(lc[0] - lc[7])}`,
      bText: `[Sơ đồ] Mã phóng: hiệu VT3-VT6 = ${Math.abs(lc[2] - lc[5])}` },
    { id: 's8_note', room: 8, xPct: 0.88, yPct: 0.3, label: '', icon: '📄',
      aText: `[Ghi chú] Mã phóng: tổng tất cả VT chẵn = ${lc.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0)}`,
      bText: `[Ghi chú] Mã phóng: tổng tất cả VT lẻ = ${lc.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0)}` },
    { id: 's9_specimen', room: 9, xPct: 0.5, yPct: 0.55, label: '', icon: '🧬',
      aText: `[Mẫu vật] Mã phóng VT 1+3 = ${lc[0] + lc[2]}`,
      bText: `[Mẫu vật] Mã phóng VT 2+4 = ${lc[1] + lc[3]}` },
    { id: 's9_journal', room: 9, xPct: 0.12, yPct: 0.35, label: '', icon: '📓',
      aText: `[Nhật ký] Mã phóng VT 5 ${lc[4] % 2 === 0 ? 'chẵn' : 'lẻ'}`,
      bText: `[Nhật ký] Mã phóng VT 6 ${lc[5] % 2 === 0 ? 'chẵn' : 'lẻ'}` },
    { id: 's10_rift', room: 10, xPct: 0.88, yPct: 0.45, label: '', icon: '🌀',
      aText: `[Vết nứt] Mã phóng: VT 1 ${lc[0] > 5 ? '> 5' : '≤ 5'}`,
      bText: `[Vết nứt] Mã phóng: VT 8 ${lc[7] > 5 ? '> 5' : '≤ 5'}` },
    { id: 's10_shard', room: 10, xPct: 0.15, yPct: 0.6, label: '', icon: '💎',
      aText: `[Mảnh vỡ] Mã phóng: hiệu VT2-VT7 = ${Math.abs(lc[1] - lc[6])}`,
      bText: `[Mảnh vỡ] Mã phóng: hiệu VT4-VT5 = ${Math.abs(lc[3] - lc[4])}` },
    { id: 's11_star', room: 11, xPct: 0.5, yPct: 0.3, label: '', icon: '⭐',
      aText: `[Ngôi sao] Mã phóng: tích VT1×VT2 = ${lc[0] * lc[1]}`,
      bText: `[Ngôi sao] Mã phóng: tích VT7×VT8 = ${lc[6] * lc[7]}` },
    { id: 's11_lens', room: 11, xPct: 0.85, yPct: 0.5, label: '', icon: '🔭',
      aText: `[Kính viễn vọng] Mã phóng VT 3 = ${lc[2]}`,
      bText: `[Kính viễn vọng] Mã phóng VT 6 = ${lc[5]}` },
    { id: 's12_grimoire', room: 12, xPct: 0.12, yPct: 0.45, label: '', icon: '📕',
      aText: `[Sách cổ] Mã phóng: 3 số đầu tổng = ${lc[0] + lc[1] + lc[2]}`,
      bText: `[Sách cổ] Mã phóng: 3 số cuối tổng = ${lc[5] + lc[6] + lc[7]}` },
    { id: 's12_altar', room: 12, xPct: 0.88, yPct: 0.55, label: '', icon: '🕯️',
      aText: `[Bàn thờ] Mã phóng VT 4 = ${lc[3]}`,
      bText: `[Bàn thờ] Mã phóng VT 5 = ${lc[4]}` },
  ]
}

// ═══════════════════════════════════
//  Main generation
// ═══════════════════════════════════

export function generatePuzzles(roomId: string): AllPuzzleParams {
  const rng = createRng(hashString(roomId))
  const starmap = genHiddenObject(rng)
  const freq = genSimon(rng)
  const switches = genLightsOut(rng)
  const tank = genMatchPairs(rng)
  const reactor = genPipes(rng)
  const wave = genMastermind(rng)
  const coords = genMaze(rng)
  const dish = genCipher(rng)
  const cargo = genSpotDiff(rng)
  const colorLock = genPattern(rng)
  const launch = genOrdering(rng)
  const ignCode = Array.from({ length: IGNITION_DIGITS }, () => rng.nextInt(1, 9)).join('')
  const ignition = { code: ignCode, aClues: ['Tìm manh mối ẩn trong mỗi phòng!'], bClues: ['Tìm manh mối ẩn trong mỗi phòng!'] }

  const chem = genChemical(rng)
  const wires = genWires(rng)
  const gravity = genGravity(rng)
  const clocks = genClocks(rng)

  const dna = genDNA(rng)
  const ecosystem = genEcosystem(rng)
  const mirror = genMirror(rng)
  const portal = genPortal(rng)
  const constellation = genConstellation(rng)
  const spectrum = genSpectrum(rng)
  const runes = genRunes(rng)
  const ritual = genRitual(rng)

  const base = {
    room1: { starmap, freq },
    room2: { switches, tank },
    room3: { reactor, wave },
    room4: { coords, dish },
    room5: { cargo, colorLock },
    room6: { launch, ignition },
    room7: { chem, wires },
    room8: { gravity, clocks },
    room9: { dna, ecosystem },
    room10: { mirror, portal },
    room11: { constellation, spectrum },
    room12: { runes, ritual },
  }
  return { ...base, secrets: genSecrets(base) }
}

// ═══════════════════════════════════
//  Journal
// ═══════════════════════════════════

export interface JournalEntry { text: string; visibleTo: 'all' | 'A' | 'B'; room: number; icon: string }

export function getJournalEntries(
  params: AllPuzzleParams,
  solved: Record<string, boolean>,
  secrets: Record<string, Record<string, unknown>>,
  role: Role,
): JournalEntry[] {
  const e: JournalEntry[] = []

  if (solved.r1_starmap) e.push({ text: 'Tìm thấy tất cả thiết bị ẩn!', visibleTo: 'all', room: 1, icon: '🔍' })
  if (solved.r1_freq) e.push({ text: 'Chuỗi tín hiệu đã được phát lại!', visibleTo: 'all', room: 1, icon: '🎵' })
  if (solved.r2_switches) e.push({ text: 'Hệ thống đèn hoạt động trở lại.', visibleTo: 'all', room: 2, icon: '💡' })
  if (solved.r2_tank) e.push({ text: 'Các thiết bị đã được nối đúng.', visibleTo: 'all', room: 2, icon: '🔗' })
  if (solved.r3_reactor) e.push({ text: 'Đường ống kết nối thành công!', visibleTo: 'all', room: 3, icon: '🔧' })
  if (solved.r3_wave) e.push({ text: 'Mã hệ thống đã được giải.', visibleTo: 'all', room: 3, icon: '🎯' })
  if (solved.r4_coords) e.push({ text: 'Mê cung đã được vượt qua!', visibleTo: 'all', room: 4, icon: '🏃' })
  if (solved.r4_dish) e.push({ text: 'Mật mã giải thành công!', visibleTo: 'all', room: 4, icon: '🔤' })
  if (solved.r5_cargo) e.push({ text: 'Phát hiện tất cả khác biệt!', visibleTo: 'all', room: 5, icon: '👁️' })
  if (solved.r5_color) e.push({ text: 'Mẫu hình đã khớp!', visibleTo: 'all', room: 5, icon: '🎨' })
  if (solved.r7_chem) e.push({ text: 'Hợp chất hóa học đã được tổng hợp!', visibleTo: 'all', room: 7, icon: '🧪' })
  if (solved.r7_wires) e.push({ text: 'Hệ thống dây dẫn đã nối đúng!', visibleTo: 'all', room: 7, icon: '🔌' })
  if (solved.r8_gravity) e.push({ text: 'Trọng lực đã được hiệu chỉnh!', visibleTo: 'all', room: 8, icon: '🌀' })
  if (solved.r8_clocks) e.push({ text: 'Đồng hồ thời gian đã đồng bộ!', visibleTo: 'all', room: 8, icon: '🕐' })
  if (solved.r9_dna) e.push({ text: 'Chuỗi DNA đã được tái tạo!', visibleTo: 'all', room: 9, icon: '🧬' })
  if (solved.r9_eco) e.push({ text: 'Hệ sinh thái cân bằng!', visibleTo: 'all', room: 9, icon: '🌿' })
  if (solved.r10_mirror) e.push({ text: 'Chiều gương đã mở!', visibleTo: 'all', room: 10, icon: '🪞' })
  if (solved.r10_portal) e.push({ text: 'Cổng dịch chuyển kết nối!', visibleTo: 'all', room: 10, icon: '🌀' })
  if (solved.r11_constellation) e.push({ text: 'Chòm sao hoàn chỉnh!', visibleTo: 'all', room: 11, icon: '⭐' })
  if (solved.r11_spectrum) e.push({ text: 'Phổ ánh sáng đã hiệu chỉnh!', visibleTo: 'all', room: 11, icon: '🌈' })
  if (solved.r12_runes) e.push({ text: 'Chữ Rune đã giải mã!', visibleTo: 'all', room: 12, icon: 'ᚠ' })
  if (solved.r12_ritual) e.push({ text: 'Nghi lễ hoàn thành!', visibleTo: 'all', room: 12, icon: '🕯️' })

  for (const clue of params.room6.launch.crossClues) {
    const rp = ROOM_PUZZLES[clue.room]
    if (rp?.every(id => solved[id])) {
      e.push({ text: `🔑 ${clue.text}`, visibleTo: clue.role, room: clue.room, icon: '🔑' })
    }
  }

  for (const secret of params.secrets) {
    const sf = secrets[secret.id] as Record<string, unknown> | undefined
    if (role === 'A' && sf?.foundA) e.push({ text: secret.aText, visibleTo: 'A', room: secret.room, icon: secret.icon })
    if (role === 'B' && sf?.foundB) e.push({ text: secret.bText, visibleTo: 'B', room: secret.room, icon: secret.icon })
  }

  return e.filter(x => x.visibleTo === 'all' || x.visibleTo === role)
}

// ═══════════════════════════════════
//  Room solve check
// ═══════════════════════════════════

export const ROOM_PUZZLES: Record<number, string[]> = {
  1: ['r1_starmap', 'r1_freq'],
  2: ['r2_switches', 'r2_tank'],
  3: ['r3_reactor', 'r3_wave'],
  4: ['r4_coords', 'r4_dish'],
  5: ['r5_cargo', 'r5_color'],
  6: ['r6_launch', 'r6_ignition'],
  7: ['r7_chem', 'r7_wires'],
  8: ['r8_gravity', 'r8_clocks'],
  9: ['r9_dna', 'r9_eco'],
  10: ['r10_mirror', 'r10_portal'],
  11: ['r11_constellation', 'r11_spectrum'],
  12: ['r12_runes', 'r12_ritual'],
}

export function isRoomSolved(room: number, puzzles: Record<string, { solved?: boolean }>): boolean {
  return ROOM_PUZZLES[room]?.every(id => puzzles[id]?.solved) ?? false
}
