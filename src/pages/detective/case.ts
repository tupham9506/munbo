// ═══════════════════════════════════════════════════════════════════
//  HỒ SƠ VỤ ÁN — Detective noir co-op deduction engine
//
//  This is the logic CORE. It is deliberately UI-free and fully
//  deterministic so it can be verified by tests:
//   • a generated case always has a valid unique solution
//   • the generated clue set is MINIMAL (removing any clue breaks
//     uniqueness) → "no redundant data"
//   • every clue is TRUE under the solution → "no logic errors"
//
//  A case is a logic grid: N suspects, each with a unique Location,
//  Time and Motive. The crime happened at a known location; the
//  culprit is whoever the solved grid places there. One essential
//  clue is delivered encoded (the cipher stage); clues are split
//  between the two detectives (co-op).
// ═══════════════════════════════════════════════════════════════════

export type Seeded = ReturnType<typeof makeRng>

export function hashSeed(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) || 1
}

export function makeRng(seed: number) {
  let s = seed >>> 0 || 1
  const next = () => {
    // mulberry32
    s |= 0
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int(min: number, max: number) {
      return min + Math.floor(next() * (max - min + 1))
    },
    pick<T>(arr: readonly T[]): T {
      return arr[Math.floor(next() * arr.length)]
    },
    shuffle<T>(arr: readonly T[]): T[] {
      const a = [...arr]
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
      }
      return a
    },
  }
}

// ── Categories ────────────────────────────────────────────────────

// The non-anchor categories that make up the logic grid. The anchor
// is always the suspect. "time" is ordered (supports before/after).
export type Category = 'location' | 'time' | 'motive'
export const CATEGORIES: Category[] = ['location', 'time', 'motive']
export const ORDERED: Record<Category, boolean> = { location: false, time: true, motive: false }

// A solution maps, for each suspect index, the value index they hold
// in each category. Each category array is a permutation of 0..N-1.
export interface Solution {
  location: number[]
  time: number[]
  motive: number[]
}

// A partial assignment used by the solver for pruning.
export type PartialSolution = Partial<Record<Category, number[]>>

// ── Clues ───────────────────────────────────────────────────────────

export type Clue =
  // suspect S holds value V in category C
  | { kind: 'pos'; suspect: number; cat: Category; val: number }
  // suspect S does NOT hold value V in category C
  | { kind: 'neg'; suspect: number; cat: Category; val: number }
  // the suspect with (c1,v1) is the SAME suspect as the one with (c2,v2)
  | { kind: 'same'; c1: Category; v1: number; c2: Category; v2: number }
  // the suspect with (c1,v1) is a DIFFERENT suspect than the one with (c2,v2)
  | { kind: 'diff'; c1: Category; v1: number; c2: Category; v2: number }
  // the suspect with (c1,v1) is EARLIER in time than the one with (c2,v2)
  | { kind: 'order'; c1: Category; v1: number; c2: Category; v2: number }

// suspect index holding value `val` in category `cat`, or -1 if unknown
function who(a: PartialSolution, cat: Category, val: number): number {
  const arr = a[cat]
  if (!arr) return -1
  const idx = arr.indexOf(val)
  return idx
}

export type EvalResult = 'pass' | 'fail' | 'unknown'

// Evaluate a clue against a (possibly partial) assignment.
export function evalClue(c: Clue, a: PartialSolution): EvalResult {
  switch (c.kind) {
    case 'pos': {
      const arr = a[c.cat]
      if (!arr) return 'unknown'
      return arr[c.suspect] === c.val ? 'pass' : 'fail'
    }
    case 'neg': {
      const arr = a[c.cat]
      if (!arr) return 'unknown'
      return arr[c.suspect] !== c.val ? 'pass' : 'fail'
    }
    case 'same': {
      const s1 = who(a, c.c1, c.v1)
      const s2 = who(a, c.c2, c.v2)
      if (s1 < 0 || s2 < 0) return 'unknown'
      return s1 === s2 ? 'pass' : 'fail'
    }
    case 'diff': {
      const s1 = who(a, c.c1, c.v1)
      const s2 = who(a, c.c2, c.v2)
      if (s1 < 0 || s2 < 0) return 'unknown'
      return s1 !== s2 ? 'pass' : 'fail'
    }
    case 'order': {
      const s1 = who(a, c.c1, c.v1)
      const s2 = who(a, c.c2, c.v2)
      const tarr = a.time
      if (s1 < 0 || s2 < 0 || !tarr) return 'unknown'
      return tarr[s1] < tarr[s2] ? 'pass' : 'fail'
    }
  }
}

function clueTrue(c: Clue, sol: Solution): boolean {
  return evalClue(c, sol) === 'pass'
}

// ── Solver ─────────────────────────────────────────────────────────

// Which categories a clue constrains (used for pruning order).
function clueCats(c: Clue): Category[] {
  if (c.kind === 'pos' || c.kind === 'neg') return [c.cat]
  if (c.kind === 'order') return [c.c1, c.c2, 'time']
  return [c.c1, c.c2]
}

function permutations(n: number): number[][] {
  const out: number[][] = []
  const used = new Array(n).fill(false)
  const cur: number[] = []
  const rec = () => {
    if (cur.length === n) { out.push([...cur]); return }
    for (let v = 0; v < n; v++) {
      if (used[v]) continue
      used[v] = true; cur.push(v)
      rec()
      cur.pop(); used[v] = false
    }
  }
  rec()
  return out
}

// Count solutions consistent with the clues. Stops early once `cap`
// solutions are found (default 2 — enough to detect non-uniqueness).
export function countSolutions(n: number, clues: Clue[], cap = 2): number {
  const perms = permutations(n)
  // Pre-bucket clues by the latest category assigned in our fixed
  // order [location, time, motive] so we can prune as early as possible.
  const order: Category[] = ['location', 'time', 'motive']
  const rank: Record<Category, number> = { location: 0, time: 1, motive: 2 }
  const byLevel: Clue[][] = [[], [], []]
  for (const c of clues) {
    const lvl = Math.max(...clueCats(c).map(cat => rank[cat]))
    byLevel[lvl].push(c)
  }

  let found = 0
  const assign: PartialSolution = {}

  const checkLevel = (lvl: number): boolean => {
    for (const c of byLevel[lvl]) {
      if (evalClue(c, assign) === 'fail') return false
    }
    return true
  }

  const rec = (lvl: number): void => {
    if (found >= cap) return
    if (lvl === order.length) { found++; return }
    const cat = order[lvl]
    for (const p of perms) {
      assign[cat] = p
      if (checkLevel(lvl)) rec(lvl + 1)
      if (found >= cap) { delete assign[cat]; return }
    }
    delete assign[cat]
  }
  rec(0)
  return found
}

export function isUnique(n: number, clues: Clue[]): boolean {
  return countSolutions(n, clues, 2) === 1
}

// ── Candidate clue pool ────────────────────────────────────────────

// Build a large pool of clues that are all TRUE under the solution.
function candidatePool(n: number, sol: Solution, rng: Seeded): Clue[] {
  const pool: Clue[] = []
  const cats = CATEGORIES

  // neg clues: suspect S is not value V (V not their true value)
  for (let s = 0; s < n; s++) {
    for (const cat of cats) {
      for (let v = 0; v < n; v++) {
        if (sol[cat][s] !== v) pool.push({ kind: 'neg', suspect: s, cat, val: v })
      }
    }
  }
  // same clues: pair the true (c1,v1)&(c2,v2) of the same suspect
  for (let s = 0; s < n; s++) {
    for (let i = 0; i < cats.length; i++) {
      for (let j = i + 1; j < cats.length; j++) {
        pool.push({ kind: 'same', c1: cats[i], v1: sol[cats[i]][s], c2: cats[j], v2: sol[cats[j]][s] })
      }
    }
  }
  // diff clues: two different suspects' attributes
  for (let s1 = 0; s1 < n; s1++) {
    for (let s2 = 0; s2 < n; s2++) {
      if (s1 === s2) continue
      for (let i = 0; i < cats.length; i++) {
        for (let j = 0; j < cats.length; j++) {
          pool.push({ kind: 'diff', c1: cats[i], v1: sol[cats[i]][s1], c2: cats[j], v2: sol[cats[j]][s2] })
        }
      }
    }
  }
  // order clues: earlier-in-time between two suspects' attributes
  for (let s1 = 0; s1 < n; s1++) {
    for (let s2 = 0; s2 < n; s2++) {
      if (s1 === s2) continue
      if (sol.time[s1] >= sol.time[s2]) continue
      for (const c1 of cats) {
        for (const c2 of cats) {
          pool.push({ kind: 'order', c1, v1: sol[c1][s1], c2, v2: sol[c2][s2] })
        }
      }
    }
  }
  // a few pos clues (strong, used sparingly)
  for (let s = 0; s < n; s++) {
    for (const cat of cats) {
      pool.push({ kind: 'pos', suspect: s, cat, val: sol[cat][s] })
    }
  }

  // sanity: every candidate must be true
  const checked = pool.filter(c => clueTrue(c, sol))
  return rng.shuffle(checked)
}

// ── Minimal solving clue set ───────────────────────────────────────

export interface GeneratedClues {
  clues: Clue[]       // minimal set: unique solution, no redundancy
}

// Greedily add shuffled candidates until the solution is unique, then
// strip any clue not needed for uniqueness → guaranteed minimal.
export function buildMinimalClues(n: number, sol: Solution, rng: Seeded): GeneratedClues {
  const pool = candidatePool(n, sol, rng)
  // Weight: prefer "interesting" clue kinds first (fewer blunt pos clues).
  const weight: Record<Clue['kind'], number> = { order: 0, same: 1, diff: 2, neg: 3, pos: 4 }
  pool.sort((a, b) => weight[a.kind] - weight[b.kind] + (rng.next() - 0.5))

  const chosen: Clue[] = []
  for (const c of pool) {
    if (isUnique(n, chosen)) break
    chosen.push(c)
  }
  // If still not unique (pool exhausted — shouldn't happen), fall back
  // to adding pos clues until unique.
  if (!isUnique(n, chosen)) {
    for (let s = 0; s < n; s++) {
      for (const cat of CATEGORIES) {
        chosen.push({ kind: 'pos', suspect: s, cat, val: sol[cat][s] })
        if (isUnique(n, chosen)) break
      }
      if (isUnique(n, chosen)) break
    }
  }

  // Minimize: remove any clue whose absence still leaves a unique solution.
  let changed = true
  while (changed) {
    changed = false
    for (let i = chosen.length - 1; i >= 0; i--) {
      const without = chosen.slice(0, i).concat(chosen.slice(i + 1))
      if (isUnique(n, without)) {
        chosen.splice(i, 1)
        changed = true
      }
    }
  }
  return { clues: chosen }
}

// ── Case data ──────────────────────────────────────────────────────

export interface CaseConfig {
  suspects: string[]
  locations: string[]
  times: string[]
  motives: string[]
  weapons: string[]
}

export interface CipherStage {
  // The plaintext is the key location name; encoded as A1Z26 + offset.
  plaintext: string
  offset: number          // key: added to every number (split: A knows it)
  numbers: number[]       // encoded sequence shown on the note
  revealsCat: Category    // which grid fact this unlocks
  revealsVal: number
  revealsSuspect: number
}

export interface CaseData {
  n: number
  config: CaseConfig
  solution: Solution
  crimeLocation: number
  culprit: number
  crimeTime: number
  crimeMotive: number
  crimeWeapon: number
  // Minimal clue set, split between the two detectives. Together A+B
  // make the grid uniquely solvable; neither can alone (co-op).
  allClues: Clue[]
  aClues: number[]        // indices into allClues shown to detective A
  bClues: number[]        // indices into allClues shown to detective B
  // The cipher independently reveals the crime-scene location, which
  // identifies WHICH solved-grid suspect is the culprit.
  cipher: CipherStage
}

const NAMES_SUSPECT = [
  'Quý ông Hải', 'Bà quả phụ Mai', 'Cô ca sĩ Lan',
  'Thuyền trưởng Dũng', 'Giáo sư Bách', 'Thám tử Vũ',
]
const NAMES_LOCATION = [
  'Thư viện', 'Hầm rượu', 'Sân thượng', 'Phòng tranh', 'Nhà kính', 'Bến tàu',
]
const NAMES_TIME = ['20:00', '21:00', '22:00', '23:00', '00:00', '01:00']
const NAMES_MOTIVE = [
  'Tiền thừa kế', 'Ghen tuông', 'Trả thù', 'Bí mật bị lộ', 'Nợ nần', 'Danh dự',
]
const NAMES_WEAPON = [
  'Dao găm', 'Khẩu súng lục', 'Thuốc độc', 'Dây thừng', 'Chân nến', 'Tượng đồng',
]

function pickNames(rng: Seeded, pool: string[], n: number): string[] {
  return rng.shuffle(pool).slice(0, n)
}

// A1Z26 encode of an uppercase ASCII token, with an additive offset.
function encodeA1Z26(text: string, offset: number): number[] {
  const out: number[] = []
  for (const ch of text.toUpperCase()) {
    const code = ch.charCodeAt(0)
    if (code >= 65 && code <= 90) out.push((code - 64) + offset)
    // non-letters are dropped from the cipher (keeps it clean)
  }
  return out
}

// Build an ASCII-only token from a location name for the cipher
// (strip Vietnamese diacritics and spaces so A1Z26 is unambiguous).
function asciiToken(s: string): string {
  const from = 'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ'
  const to = 'aaaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiioooooooooooooooooouuuuuuuuuuuyyyyyd'
  let r = ''
  for (const ch of s.toLowerCase()) {
    const i = from.indexOf(ch)
    r += i >= 0 ? to[i] : ch
  }
  return r.replace(/[^a-z]/g, '')
}

export function generateCase(seed: string, n = 5): CaseData {
  const rng = makeRng(hashSeed(seed))

  const config: CaseConfig = {
    suspects: pickNames(rng, NAMES_SUSPECT, n),
    locations: pickNames(rng, NAMES_LOCATION, n),
    times: NAMES_TIME.slice(0, n), // keep times ordered/stable
    motives: pickNames(rng, NAMES_MOTIVE, n),
    weapons: pickNames(rng, NAMES_WEAPON, n),
  }

  const solution: Solution = {
    location: rng.shuffle(Array.from({ length: n }, (_, i) => i)),
    time: rng.shuffle(Array.from({ length: n }, (_, i) => i)),
    motive: rng.shuffle(Array.from({ length: n }, (_, i) => i)),
  }

  const crimeLocation = rng.int(0, n - 1)
  const culprit = solution.location.indexOf(crimeLocation)
  const crimeTime = solution.time[culprit]
  const crimeMotive = solution.motive[culprit]
  const crimeWeapon = rng.int(0, n - 1)

  const { clues } = buildMinimalClues(n, solution, rng)

  // Cipher: encode the crime-scene location name (A1Z26 + offset).
  const token = asciiToken(config.locations[crimeLocation]) || 'secret'
  const offset = rng.int(1, 5)
  const cipher: CipherStage = {
    plaintext: token,
    offset,
    numbers: encodeA1Z26(token, offset),
    revealsCat: 'location',
    revealsVal: crimeLocation,
    revealsSuspect: culprit,
  }

  // Split the whole minimal clue set between the two detectives so that
  // neither can solve the grid alone. If a naive split happens to let
  // one side solve alone, rebalance by moving a pivotal clue over.
  const shuffled = rng.shuffle(clues.map((_, i) => i))
  const half = Math.ceil(shuffled.length / 2)
  let aIdx = shuffled.slice(0, half)
  let bIdx = shuffled.slice(half)
  const soloSolvable = (idx: number[]) => isUnique(n, idx.map(i => clues[i]))
  // Move clues from whichever side solves alone to the other, until neither does.
  let guard = 0
  while ((soloSolvable(aIdx) || soloSolvable(bIdx)) && guard++ < clues.length * 2) {
    if (soloSolvable(aIdx) && aIdx.length > 1) { bIdx.push(aIdx.pop() as number) }
    else if (soloSolvable(bIdx) && bIdx.length > 1) { aIdx.push(bIdx.pop() as number) }
    else break
  }
  aIdx = aIdx.sort((x, y) => x - y)
  bIdx = bIdx.sort((x, y) => x - y)

  return {
    n,
    config,
    solution,
    crimeLocation,
    culprit,
    crimeTime,
    crimeMotive,
    crimeWeapon,
    allClues: clues,
    aClues: aIdx,
    bClues: bIdx,
    cipher,
  }
}

// ── Human-readable clue text (noir) ────────────────────────────────

export function clueText(c: Clue, cfg: CaseConfig): string {
  const name = (cat: Category, v: number) =>
    cat === 'location' ? cfg.locations[v]
    : cat === 'time' ? cfg.times[v]
    : cfg.motives[v]
  const S = (i: number) => cfg.suspects[i]

  switch (c.kind) {
    case 'pos':
      return c.cat === 'time'
        ? `${S(c.suspect)} có mặt lúc ${name(c.cat, c.val)}.`
        : c.cat === 'location'
          ? `${S(c.suspect)} ở ${name(c.cat, c.val)}.`
          : `${S(c.suspect)} có động cơ: ${name(c.cat, c.val)}.`
    case 'neg':
      return c.cat === 'time'
        ? `${S(c.suspect)} KHÔNG có mặt lúc ${name(c.cat, c.val)}.`
        : c.cat === 'location'
          ? `${S(c.suspect)} KHÔNG ở ${name(c.cat, c.val)}.`
          : `${S(c.suspect)} KHÔNG vì ${name(c.cat, c.val)}.`
    case 'same':
      return `Người ${phrase(c.c1, c.v1, name)} cũng chính là người ${phrase(c.c2, c.v2, name)}.`
    case 'diff':
      return `Người ${phrase(c.c1, c.v1, name)} khác với người ${phrase(c.c2, c.v2, name)}.`
    case 'order':
      return `Người ${phrase(c.c1, c.v1, name)} xuất hiện TRƯỚC người ${phrase(c.c2, c.v2, name)}.`
  }
}

function phrase(cat: Category, v: number, name: (c: Category, v: number) => string): string {
  return cat === 'location' ? `ở ${name(cat, v)}`
    : cat === 'time' ? `có mặt lúc ${name(cat, v)}`
    : `có động cơ ${name(cat, v)}`
}
