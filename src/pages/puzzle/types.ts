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

// ── Puzzle parameter types ──

export interface Room1Params {
  starmap: { positions: number[]; aClues: string[]; bClues: string[] }
  freq: { values: number[]; aClues: string[]; bClues: string[] }
}

export interface Room2Params {
  switches: { pattern: boolean[]; aClues: string[]; bClues: string[] }
  tank: { levels: number[]; aClues: string[]; bClues: string[] }
}

export interface Room3Params {
  reactor: { positions: number[]; aClues: string[]; bClues: string[] }
  wave: { freqs: number[]; aClues: string[]; bClues: string[] }
}

export interface Room4Params {
  coords: { values: number[]; aClues: string[]; bClues: string[] }
  dish: { angles: number[]; aClues: string[]; bClues: string[] }
}

export interface Room5Params {
  cargo: { weights: number[]; aClues: string[]; bClues: string[] }
  colorLock: { colors: string[]; aClues: string[]; bClues: string[] }
}

export interface Room6Params {
  launch: { code: string; aClues: string[]; bClues: string[] }
  ignition: { symbols: string[]; order: number[]; aClues: string[]; bClues: string[] }
}

export interface SecretInfo {
  id: string; room: number; xPct: number; yPct: number
  label: string; icon: string; aText: string; bText: string
}

export interface AllPuzzleParams {
  room1: Room1Params; room2: Room2Params; room3: Room3Params
  room4: Room4Params; room5: Room5Params; room6: Room6Params
  secrets: SecretInfo[]
}

// ── Generation helpers ──

const COLOR_POOL = ['Đỏ', 'Cam', 'Vàng', 'Lục', 'Lam', 'Tím']
const IGN_SYMBOLS = ['🔴', '🟢', '🔵', '🟡', '⚪']

function genStarmapClues(positions: number[], rng: Rng) {
  const aClues: string[] = []
  const bClues: string[] = []
  const revA = rng.nextInt(0, 4)
  aClues.push(`Hàng ${revA + 1}: cột ${positions[revA] + 1}`)
  const others = [0, 1, 2, 3, 4].filter(r => r !== revA)
  const [c1, c2] = rng.shuffle(others)
  aClues.push(`Hàng ${c1 + 1} ${positions[c1] < positions[c2] ? 'trái hơn' : 'phải hơn'} hàng ${c2 + 1}`)
  const pRow = rng.pick(others.filter(r => r !== c1))
  aClues.push(`Hàng ${pRow + 1}: cột ${(positions[pRow] + 1) % 2 === 1 ? 'lẻ (1,3,5)' : 'chẵn (2,4)'}`)

  let revB: number
  do { revB = rng.nextInt(0, 4) } while (revB === revA)
  bClues.push(`Hàng ${revB + 1}: cột ${positions[revB] + 1}`)
  const bOthers = [0, 1, 2, 3, 4].filter(r => r !== revA && r !== revB)
  const [s1, s2] = rng.shuffle(bOthers)
  bClues.push(`Cột hàng ${s1 + 1} + cột hàng ${s2 + 1} = ${positions[s1] + positions[s2] + 2}`)
  const rRow = rng.pick(bOthers)
  bClues.push(`Hàng ${rRow + 1}: cột ${positions[rRow] + 1 <= 3 ? '≤ 3' : '> 3'}`)
  return { aClues, bClues }
}

function genFreqClues(v: number[], _rng: Rng) {
  return {
    aClues: [
      `F1 + F3 = ${v[0] + v[2]}`,
      `F2 ${v[1] > v[3] ? '>' : v[1] < v[3] ? '<' : '='} F4`,
      `F1 là số ${v[0] % 2 === 0 ? 'chẵn' : 'lẻ'}`,
    ],
    bClues: [
      `F2 + F4 = ${v[1] + v[3]}`,
      `F3 − F1 = ${v[2] - v[0]}`,
      `F4 ${v[3] > 4 ? '> 4' : '≤ 4'}`,
    ],
  }
}

function genSwitchClues(pattern: boolean[], rng: Rng) {
  const cnt = (a: number, b: number) => pattern.slice(a, b).filter(Boolean).length
  const aRev = rng.nextInt(0, 2)
  const aLink = rng.nextInt(0, 2), bLink = rng.nextInt(3, 5)
  const bRev = rng.nextInt(3, 5)
  let aLink2: number, bLink2: number
  do { aLink2 = rng.nextInt(0, 2) } while (aLink2 === aRev)
  do { bLink2 = rng.nextInt(3, 5) } while (bLink2 === bRev)
  return {
    aClues: [
      `Switch 1-3: ${cnt(0, 3)} cái BẬT`,
      `Switch ${aRev + 1} ${pattern[aRev] ? 'BẬT' : 'TẮT'}`,
      `Switch ${aLink + 1} ${pattern[aLink] === pattern[bLink] ? 'CÙNG' : 'KHÁC'} Switch ${bLink + 1}`,
    ],
    bClues: [
      `Switch 4-6: ${cnt(3, 6)} cái BẬT`,
      `Switch ${bRev + 1} ${pattern[bRev] ? 'BẬT' : 'TẮT'}`,
      `Switch ${aLink2 + 1} ${pattern[aLink2] === pattern[bLink2] ? 'CÙNG' : 'KHÁC'} Switch ${bLink2 + 1}`,
    ],
  }
}

function genTankClues(lv: number[], _rng: Rng) {
  return {
    aClues: [
      `Tổng 4 bể = ${lv[0] + lv[1] + lv[2] + lv[3]}`,
      `Bể 1 ${lv[0] > lv[1] ? '>' : lv[0] < lv[1] ? '<' : '='} Bể 2`,
      `Bể 3 nằm trong [${Math.max(1, lv[2] - 1)}, ${Math.min(9, lv[2] + 1)}]`,
    ],
    bClues: [
      `Bể 1 + Bể 4 = ${lv[0] + lv[3]}`,
      `Bể 2: ${lv[1] % 2 === 0 ? 'chẵn' : 'lẻ'}, Bể 3: ${lv[2] % 2 === 0 ? 'chẵn' : 'lẻ'}`,
      `|Bể 2 − Bể 3| = ${Math.abs(lv[1] - lv[2])}`,
    ],
  }
}

function genReactorClues(positions: number[], rng: Rng) {
  const aClues: string[] = []
  const bClues: string[] = []
  const revA = rng.nextInt(0, 3)
  aClues.push(`Hàng ${revA + 1}: cột ${positions[revA] + 1}`)
  const otherA = [0, 1, 2, 3].filter(r => r !== revA)
  const rA = rng.pick(otherA)
  aClues.push(`Hàng ${rA + 1}: cột ${positions[rA] + 1 <= 2 ? '1 hoặc 2' : '3 hoặc 4'}`)
  const [cA1, cA2] = rng.shuffle(otherA)
  aClues.push(`Cột hàng ${cA1 + 1} ${positions[cA1] < positions[cA2] ? '<' : '>'} cột hàng ${cA2 + 1}`)

  let revB: number
  do { revB = rng.nextInt(0, 3) } while (revB === revA)
  bClues.push(`Hàng ${revB + 1}: cột ${positions[revB] + 1}`)
  const otherB = [0, 1, 2, 3].filter(r => r !== revA && r !== revB)
  if (otherB.length > 0) {
    bClues.push(`Hàng ${otherB[0] + 1}: cột ${positions[otherB[0]] % 2 === 0 ? 'lẻ (1,3)' : 'chẵn (2,4)'}`)
  }
  const [sB1, sB2] = rng.shuffle([0, 1, 2, 3])
  bClues.push(`Cột hàng ${sB1 + 1} + cột hàng ${sB2 + 1} = ${positions[sB1] + positions[sB2] + 2}`)
  return { aClues, bClues }
}

function genWaveClues(w: number[], _rng: Rng) {
  return {
    aClues: [
      `W1 + W3 = ${w[0] + w[2]}`,
      `W2 × 2 ${w[1] * 2 > w[3] ? '>' : w[1] * 2 < w[3] ? '<' : '='} W4`,
      `W1 ${w[0] > 6 ? '> 6' : '≤ 6'}`,
    ],
    bClues: [
      `W2 + W4 = ${w[1] + w[3]}`,
      `W3 − W1 = ${w[2] - w[0]}`,
      `W4: ${w[3] % 2 === 0 ? 'chẵn' : 'lẻ'}, ${w[3] % 3 === 0 ? 'chia hết 3' : 'không chia hết 3'}`,
    ],
  }
}

function genCoordsClues(v: number[], _rng: Rng) {
  const [x1, y1, x2, y2, x3, y3] = v
  return {
    aClues: [
      `X₁ + X₂ = ${x1 + x2}`,
      `X₃: ${x3 % 2 === 0 ? 'chẵn' : 'lẻ'}, trong [${Math.max(1, x3 - 2)}, ${Math.min(9, x3 + 2)}]`,
      `X₁ ${x1 > x3 ? '>' : x1 < x3 ? '<' : '='} X₃`,
    ],
    bClues: [
      `Y₁ + Y₃ = ${y1 + y3}`,
      `Y₂ = ${y2}`,
      `Y₁ ${y1 > y2 ? '>' : y1 < y2 ? '<' : '='} Y₂`,
    ],
  }
}

function genDishClues(a: number[], _rng: Rng) {
  return {
    aClues: [
      `Chảo 1 + Chảo 2 = ${a[0] + a[1]}°`,
      `Chảo 3 ${a[2] > 180 ? '> 180°' : '≤ 180°'}`,
      `Chảo 1 chia hết ${a[0] % 60 === 0 ? '60' : a[0] % 90 === 0 ? '90' : '30'}`,
    ],
    bClues: [
      `Chảo 2 − Chảo 3 = ${a[1] - a[2]}°`,
      `Chảo 1 ${a[0] > a[2] ? '>' : a[0] < a[2] ? '<' : '='} Chảo 3`,
      `Chảo 2 chia hết ${a[1] % 60 === 0 ? '60' : a[1] % 90 === 0 ? '90' : '30'}`,
    ],
  }
}

function genCargoClues(weights: number[], rng: Rng) {
  const labels = ['A', 'B', 'C', 'D', 'E']
  const sorted = weights.map((w, i) => ({ w, i })).sort((a, b) => a.w - b.w)
  const [pi, pj] = rng.shuffle([0, 1, 2, 3, 4]).slice(0, 2)
  const bRev = rng.nextInt(0, 4)
  const pk = rng.pick([0, 1, 2, 3, 4].filter(x => x !== bRev))
  return {
    aClues: [
      `${labels[pi]} + ${labels[pj]} = ${weights[pi] + weights[pj]}`,
      `${labels[sorted[0].i]} nhẹ nhất`,
      `${labels[sorted[4].i]} nặng nhất`,
    ],
    bClues: [
      `${labels[bRev]} = ${weights[bRev]} kg`,
      `${labels[pk]}: ${weights[pk] % 2 === 0 ? 'chẵn' : 'lẻ'}`,
      `${labels[sorted[1].i]} nhẹ thứ 2`,
    ],
  }
}

function genColorClues(colors: string[], rng: Rng) {
  const not2 = rng.shuffle(COLOR_POOL.filter(c => c !== colors[1])).slice(0, 3)
  const not3 = rng.shuffle(COLOR_POOL.filter(c => c !== colors[2])).slice(0, 3)
  return {
    aClues: [
      `Ô 1 = ${colors[0]}`,
      `Ô 3 = ${colors[2]}`,
      `Ô 2 KHÔNG phải: ${not2.join(', ')}`,
    ],
    bClues: [
      `Ô 2 = ${colors[1]}`,
      `Ô 4 = ${colors[3]}`,
      `Ô 3 KHÔNG phải: ${not3.join(', ')}`,
    ],
  }
}

function genLaunchClues(code: string, _rng: Rng) {
  const d = code.split('').map(Number)
  return {
    aClues: [
      `Vị trí 1+2+3 = ${d[0] + d[1] + d[2]}`,
      `Vị trí 1: ${d[0] % 2 === 0 ? 'chẵn' : 'lẻ'}`,
      `Vị trí 2 ${d[1] > d[2] ? '>' : d[1] < d[2] ? '<' : '='} vị trí 3`,
    ],
    bClues: [
      `Vị trí 4+5+6 = ${d[3] + d[4] + d[5]}`,
      `Vị trí 6: ${d[5] % 2 === 0 ? 'chẵn' : 'lẻ'}`,
      `Vị trí 4 ${d[3] > d[4] ? '>' : d[3] < d[4] ? '<' : '='} vị trí 5`,
    ],
  }
}

function genIgnitionClues(order: number[], symbols: string[], _rng: Rng) {
  return {
    aClues: [
      `Bước 1: nhấn ${symbols[order[0]]}`,
      `Bước 3: nhấn ${symbols[order[2]]}`,
      `${symbols[order[1]]} trước ${symbols[order[3]]}`,
    ],
    bClues: [
      `Bước 2: nhấn ${symbols[order[1]]}`,
      `Bước 5: nhấn ${symbols[order[4]]}`,
      `${symbols[order[3]]} sau ${symbols[order[2]]}`,
    ],
  }
}

// ── Secrets ──

function genSecrets(p: Omit<AllPuzzleParams, 'secrets'>, rng: Rng): SecretInfo[] {
  const lc = p.room6.launch.code.split('').map(Number)
  const rRow = rng.nextInt(0, 3)
  return [
    { id: 's1_panel', room: 1, xPct: 0.12, yPct: 0.6, label: '🔧', icon: '🔧',
      aText: `[Bảng mạch] Switch 4-6: ${p.room2.switches.pattern.slice(3).filter(Boolean).length} BẬT`,
      bText: `[Bảng mạch] Switch 1-3: ${p.room2.switches.pattern.slice(0, 3).filter(Boolean).length} BẬT` },
    { id: 's1_screen', room: 1, xPct: 0.88, yPct: 0.22, label: '📺', icon: '📺',
      aText: `[Màn hình] Mã phóng vị trí 1 = ${lc[0]}`,
      bText: `[Màn hình] Mã phóng vị trí 2 = ${lc[1]}` },
    { id: 's2_note', room: 2, xPct: 0.5, yPct: 0.62, label: '📝', icon: '📝',
      aText: `[Ghi chú] Lõi hàng ${rRow + 1}: cột ${p.room3.reactor.positions[rRow] + 1}`,
      bText: `[Ghi chú] Sóng W1 khoảng [${Math.max(1, p.room3.wave.freqs[0] - 2)}, ${Math.min(12, p.room3.wave.freqs[0] + 2)}]` },
    { id: 's2_crack', room: 2, xPct: 0.9, yPct: 0.42, label: '🔍', icon: '🔍',
      aText: `[Vết nứt] Mã phóng vị trí 3 = ${lc[2]}`,
      bText: `[Vết nứt] Mã phóng vị trí 4 = ${lc[3]}` },
    { id: 's3_blueprint', room: 3, xPct: 0.1, yPct: 0.3, label: '📋', icon: '📋',
      aText: `[Bản vẽ] Tọa độ X₁ = ${p.room4.coords.values[0]}`,
      bText: `[Bản vẽ] Tọa độ Y₃ = ${p.room4.coords.values[5]}` },
    { id: 's3_logfile', room: 3, xPct: 0.9, yPct: 0.58, label: '💾', icon: '💾',
      aText: `[Log] Mã phóng vị trí 5 = ${lc[4]}`,
      bText: `[Log] Mã phóng tổng 6 số = ${lc.reduce((a, b) => a + b, 0)}` },
    { id: 's4_drawer', room: 4, xPct: 0.18, yPct: 0.58, label: '🗄️', icon: '🗄️',
      aText: `[Ngăn kéo] Khóa màu Ô 2 = ${p.room5.colorLock.colors[1]}`,
      bText: `[Ngăn kéo] Khóa màu Ô 3 = ${p.room5.colorLock.colors[2]}` },
    { id: 's4_tape', room: 4, xPct: 0.82, yPct: 0.28, label: '📼', icon: '📼',
      aText: `[Băng] Mã phóng vị trí 6 = ${lc[5]}`,
      bText: `[Băng] Mã phóng vị trí 1 ${lc[0] > 5 ? '> 5' : '≤ 5'}` },
    { id: 's5_photo', room: 5, xPct: 0.14, yPct: 0.35, label: '🖼️', icon: '🖼️',
      aText: `[Ảnh] Khởi động bước 4: ${p.room6.ignition.symbols[p.room6.ignition.order[3]]}`,
      bText: `[Ảnh] ${p.room6.ignition.symbols[p.room6.ignition.order[0]]} trước ${p.room6.ignition.symbols[p.room6.ignition.order[4]]}` },
    { id: 's5_locker', room: 5, xPct: 0.86, yPct: 0.55, label: '🔒', icon: '🔒',
      aText: `[Tủ] 3 số đầu mã phóng: ${lc[0] > lc[1] ? 'giảm' : 'tăng'} rồi ${lc[1] > lc[2] ? 'giảm' : 'tăng'}`,
      bText: `[Tủ] 3 số cuối mã phóng tổng = ${lc[3] + lc[4] + lc[5]}, số giữa ${lc[4] % 2 === 0 ? 'chẵn' : 'lẻ'}` },
  ]
}

// ── Main generation ──

export function generatePuzzles(roomId: string): AllPuzzleParams {
  const rng = createRng(hashString(roomId))

  const starmapPos = rng.shuffle([0, 1, 2, 3, 4])
  const freqValues = [rng.nextInt(1, 8), rng.nextInt(1, 8), rng.nextInt(1, 8), rng.nextInt(1, 8)]
  const switchPattern = Array.from({ length: 6 }, () => rng.next() > 0.5)
  const tankLevels = [rng.nextInt(1, 9), rng.nextInt(1, 9), rng.nextInt(1, 9), rng.nextInt(1, 9)]
  const reactorPos = rng.shuffle([0, 1, 2, 3])
  const waveFreqs = [rng.nextInt(1, 12), rng.nextInt(1, 12), rng.nextInt(1, 12), rng.nextInt(1, 12)]
  const coordValues = Array.from({ length: 6 }, () => rng.nextInt(1, 9))
  const dishAngles = Array.from({ length: 3 }, () => rng.nextInt(0, 11) * 30)
  const cargoWeights = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5)
  const lockColors = Array.from({ length: 4 }, () => rng.pick(COLOR_POOL))
  const launchCode = Array.from({ length: 6 }, () => rng.nextInt(1, 9)).join('')
  const ignSymbols = rng.shuffle([...IGN_SYMBOLS])
  const ignOrder = rng.shuffle([0, 1, 2, 3, 4])

  const base = {
    room1: {
      starmap: { positions: starmapPos, ...genStarmapClues(starmapPos, rng) },
      freq: { values: freqValues, ...genFreqClues(freqValues, rng) },
    },
    room2: {
      switches: { pattern: switchPattern, ...genSwitchClues(switchPattern, rng) },
      tank: { levels: tankLevels, ...genTankClues(tankLevels, rng) },
    },
    room3: {
      reactor: { positions: reactorPos, ...genReactorClues(reactorPos, rng) },
      wave: { freqs: waveFreqs, ...genWaveClues(waveFreqs, rng) },
    },
    room4: {
      coords: { values: coordValues, ...genCoordsClues(coordValues, rng) },
      dish: { angles: dishAngles, ...genDishClues(dishAngles, rng) },
    },
    room5: {
      cargo: { weights: cargoWeights, ...genCargoClues(cargoWeights, rng) },
      colorLock: { colors: lockColors, ...genColorClues(lockColors, rng) },
    },
    room6: {
      launch: { code: launchCode, ...genLaunchClues(launchCode, rng) },
      ignition: { symbols: ignSymbols, order: ignOrder, ...genIgnitionClues(ignOrder, ignSymbols, rng) },
    },
  }

  return { ...base, secrets: genSecrets(base, rng) }
}

// ── Journal ──

export interface JournalEntry { text: string; visibleTo: 'all' | 'A' | 'B'; room: number; icon: string }

export function getJournalEntries(
  params: AllPuzzleParams,
  solved: Record<string, boolean>,
  secrets: Record<string, Record<string, unknown>>,
  role: Role,
): JournalEntry[] {
  const e: JournalEntry[] = []

  if (solved.r1_starmap) e.push({ text: 'Bản đồ sao hé lộ vị trí của trạm...', visibleTo: 'all', room: 1, icon: '⭐' })
  if (solved.r1_freq) {
    e.push({ text: 'Tần số kỳ lạ: ai đó trên trạm đang gọi cứu.', visibleTo: 'all', room: 1, icon: '📻' })
    e.push({ text: `Tần số phụ: W2 ≈ ${params.room3.wave.freqs[1]}`, visibleTo: 'A', room: 1, icon: '📊' })
    e.push({ text: `Tần số phụ: W3 ≈ ${params.room3.wave.freqs[2]}`, visibleTo: 'B', room: 1, icon: '📊' })
  }
  if (solved.r2_switches) e.push({ text: 'Hệ thống oxy hoạt động trở lại.', visibleTo: 'all', room: 2, icon: '🫧' })
  if (solved.r2_tank) {
    e.push({ text: 'Bể phản ứng ổn định. Dữ liệu trên màn hình...', visibleTo: 'all', room: 2, icon: '🧪' })
    e.push({ text: `Bể ghi nhận: Chảo 1 ≈ ${params.room4.dish.angles[0]}°`, visibleTo: 'A', room: 2, icon: '📡' })
    e.push({ text: `Bể ghi nhận: Chảo 3 ≈ ${params.room4.dish.angles[2]}°`, visibleTo: 'B', room: 2, icon: '📡' })
  }
  if (solved.r3_reactor) e.push({ text: 'Lõi năng lượng cung cấp đủ cho động cơ.', visibleTo: 'all', room: 3, icon: '⚡' })
  if (solved.r3_wave) {
    e.push({ text: 'Sóng cộng hưởng mở khóa hệ thống liên lạc.', visibleTo: 'all', room: 3, icon: '🌊' })
    e.push({ text: `Hàng ${rng_pick_cargo_hint(params)} thùng nặng ${params.room5.cargo.weights[0]} kg`, visibleTo: 'A', room: 3, icon: '📦' })
    e.push({ text: `Hàng Ô 1 khóa màu: ${params.room5.colorLock.colors[0]}`, visibleTo: 'B', room: 3, icon: '🎨' })
  }
  if (solved.r4_coords) e.push({ text: 'Tọa độ SOS đã được gửi!', visibleTo: 'all', room: 4, icon: '📍' })
  if (solved.r4_dish) e.push({ text: 'Chảo vệ tinh bắt được tín hiệu Trái Đất!', visibleTo: 'all', room: 4, icon: '📡' })
  if (solved.r5_cargo) e.push({ text: 'Hàng hóa đúng vị trí, lộ ra lối thoát.', visibleTo: 'all', room: 5, icon: '📦' })
  if (solved.r5_color) e.push({ text: 'Khóa màu mở ra khoang thoát hiểm.', visibleTo: 'all', room: 5, icon: '🎨' })

  for (const secret of params.secrets) {
    const sf = secrets[secret.id] as Record<string, unknown> | undefined
    if (role === 'A' && sf?.foundA) e.push({ text: secret.aText, visibleTo: 'A', room: secret.room, icon: secret.icon })
    if (role === 'B' && sf?.foundB) e.push({ text: secret.bText, visibleTo: 'B', room: secret.room, icon: secret.icon })
  }

  return e.filter(x => x.visibleTo === 'all' || x.visibleTo === role)
}

function rng_pick_cargo_hint(p: Omit<AllPuzzleParams, 'secrets'>) {
  const labels = ['A', 'B', 'C', 'D', 'E']
  return labels[p.room5.cargo.weights.indexOf(Math.min(...p.room5.cargo.weights))]
}

// ── Room solve check ──

export const ROOM_PUZZLES: Record<number, string[]> = {
  1: ['r1_starmap', 'r1_freq'],
  2: ['r2_switches', 'r2_tank'],
  3: ['r3_reactor', 'r3_wave'],
  4: ['r4_coords', 'r4_dish'],
  5: ['r5_cargo', 'r5_color'],
  6: ['r6_launch', 'r6_ignition'],
}

export function isRoomSolved(room: number, puzzles: Record<string, { solved?: boolean }>): boolean {
  return ROOM_PUZZLES[room]?.every(id => puzzles[id]?.solved) ?? false
}

export interface RoomProps {
  role: Role
  params: AllPuzzleParams
  puzzles: Record<string, Record<string, unknown>>
  onUpdate: (puzzleId: string, data: Record<string, unknown>) => void
}
