// ═══════════════════════════════════════════════════════════════════
//  Case generation. Guarantees, all checked in case.test.ts:
//   • everything found together fits exactly ONE killer and ONE grid
//   • every clue, every statement and the cipher is NEEDED: take any one
//     away and the case can no longer be solved (no filler)
//   • neither detective can solve the case from their own half
// ═══════════════════════════════════════════════════════════════════
import { CHAPTERS, DEFAULT_TIMES, type Chapter, type IconKey, type PlaceInfo, type SuspectInfo } from './content'
import { makeCipher, makeSafe, type CipherPuzzle, type SafeHint, type SafePuzzle } from './minigames'
import { makeRng, type Rng } from './rng'
import {
  CATEGORIES, cellPossible, claimHolds, clueHolds, isSolved, solveCase, withStepLimit,
  type Atom, type AttrRef, type Category, type Claim, type Clue, type Evidence, type Solution, type Statement,
} from './solver'

export type DetRole = 'A' | 'B'
export type Difficulty = 'easy' | 'medium' | 'hard'

/** Suspects per chapter. */
export const CAMPAIGN_SIZES: Record<Difficulty, number[]> = {
  easy: [4, 4, 4, 5, 5],
  medium: [4, 5, 5, 5, 6],
  hard: [5, 5, 6, 6, 6],
}

/** minClaims: how many statements must survive as needed, so the interrogation carries the case. */
export interface Tuning { claimsEach: number; minClaims: number; keyLength: number; safeLength: number; prints: number; safeClues: number }
export function tuningFor(n: number): Tuning {
  if (n <= 4) return { claimsEach: 2, minClaims: 4, keyLength: 1, safeLength: 3, prints: 6, safeClues: 1 }
  if (n === 5) return { claimsEach: 3, minClaims: 6, keyLength: 2, safeLength: 3, prints: 8, safeClues: 2 }
  return { claimsEach: 3, minClaims: 8, keyLength: 3, safeLength: 4, prints: 9, safeClues: 2 }
}

/** A value shown with a photo (img), a room view (pano) or an icon. */
export interface NamedValue { name: string; img?: string; pano?: string; icon?: IconKey }

/** Where a clue is hidden. */
export type Hiding = { in: 'room'; room: number; spot: number } | { in: 'safe' }
export interface BoardClue { clue: Clue; owner: DetRole; hiding: Hiding }
/** A scrap of paper with one failed attempt at the chest's code. */
export interface CodeNote { hint: SafeHint; owner: DetRole; room: number; spot: number }

export interface CaseData {
  seed: string
  n: number
  chapter: Chapter
  suspects: SuspectInfo[]
  places: PlaceInfo[]
  values: Record<Category, NamedValue[]>
  solution: Solution
  culprit: number
  crimeLocation: number
  clues: BoardClue[]
  notes: CodeNote[]
  statements: Statement[]
  /** Which detective questions each suspect. */
  interviewer: DetRole[]
  cipher: CipherPuzzle
  safe: SafePuzzle
  tuning: Tuning
}

// ── Building blocks ────────────────────────────────────────────────

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const refOf = (sol: Solution, s: number, cat: Category): AttrRef => ({ cat, val: sol[cat][s] })

/** Every kind of true board clue, already filtered of empty truths. */
function cluePool(n: number, sol: Solution, rng: Rng): Clue[] {
  const byKind: Record<Clue['kind'], Clue[]> = { pos: [], neg: [], same: [], diff: [], order: [], between: [], either: [] }
  const people = range(n)
  const nonTime = CATEGORIES.filter(c => c !== 'time')

  for (const s of people) {
    CATEGORIES.forEach((cat, i) => {
      byKind.pos.push({ kind: 'pos', suspect: s, cat, val: sol[cat][s] })
      for (const v of people) if (v !== sol[cat][s]) byKind.neg.push({ kind: 'neg', suspect: s, cat, val: v })
      for (const other of CATEGORIES.slice(i + 1)) {
        byKind.same.push({ kind: 'same', a: refOf(sol, s, cat), b: refOf(sol, s, other) })
        for (const s2 of people) {
          if (s2 !== s) byKind.diff.push({ kind: 'diff', a: refOf(sol, s, cat), b: refOf(sol, s2, other) })
        }
      }
      // one real fact paired with one false one
      const s2 = rng.pick(people.filter(p => p !== s))
      const cat2 = rng.pick(CATEGORIES)
      const lie: Atom = { suspect: s2, cat: cat2, val: rng.pick(people.filter(v => v !== sol[cat2][s2])) }
      const fact: Atom = { suspect: s, cat, val: sol[cat][s] }
      byKind.either.push(rng.next() < 0.5 ? { kind: 'either', a: fact, b: lie } : { kind: 'either', a: lie, b: fact })
    })
  }
  // order clues never name an hour, otherwise they say something obvious
  const byTime = [...people].sort((a, b) => sol.time[a] - sol.time[b])
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (const c1 of nonTime) for (const c2 of nonTime) {
        byKind.order.push({ kind: 'order', first: refOf(sol, byTime[i], c1), then: refOf(sol, byTime[j], c2) })
      }
      for (let k = j + 1; k < n; k++) {
        byKind.between.push({
          kind: 'between',
          lo: refOf(sol, byTime[i], rng.pick(nonTime)),
          mid: refOf(sol, byTime[j], rng.pick(nonTime)),
          hi: refOf(sol, byTime[k], rng.pick(nonTime)),
        })
      }
    }
  }

  // Deal kinds in rounds so a case mixes them; blunt facts come last.
  const out: Clue[] = []
  const decks = (['same', 'order', 'either', 'between', 'diff', 'neg'] as const).map(k => rng.shuffle(byKind[k]))
  while (decks.some(d => d.length)) {
    for (const d of rng.shuffle(decks)) { const c = d.pop(); if (c) out.push(c) }
  }
  return [...out, ...rng.shuffle(byKind.pos)]
}

function randomClaim(n: number, sol: Solution, speaker: number, rng: Rng): Claim {
  const people = range(n)
  const others = people.filter(p => p !== speaker)
  const roll = rng.next()
  if (roll < 0.1) return { kind: 'accuse', target: rng.pick(others) }
  if (roll < 0.22) return { kind: 'vouch', target: rng.pick(others) }
  if (roll < 0.62) {
    const about = rng.next() < 0.5 ? speaker : rng.pick(others)
    return { kind: rng.next() < 0.45 ? 'pos' : 'neg', suspect: about, cat: rng.pick(CATEGORIES), val: rng.pick(people) }
  }
  const [c1, c2] = rng.shuffle(CATEGORIES)
  const a = refOf(sol, rng.pick(people), c1)
  const b = refOf(sol, rng.pick(people), c2)
  return { kind: rng.next() < 0.5 ? 'same' : 'diff', a, b }
}

/** Honest suspects say only true things, the killer only false ones. */
function makeStatements(n: number, sol: Solution, culprit: number, each: number, rng: Rng): Statement[] {
  const out: Statement[] = []
  for (const speaker of range(n)) {
    const said = new Set<string>()
    while (said.size < each) {
      const claim = randomClaim(n, sol, speaker, rng)
      if (claimHolds(claim, sol, culprit) !== (speaker !== culprit)) continue
      const id = JSON.stringify(claim)
      if (said.has(id)) continue
      said.add(id)
      out.push({ speaker, claim })
    }
  }
  return out
}

const without = <T,>(list: readonly T[], item: T) => list.filter(x => x !== item)

interface Core { sol: Solution; culprit: number; crimeLocation: number; clues: Clue[]; statements: Statement[] }

/** One attempt at a tight mystery. Null if it comes out dull. */
function tryCore(n: number, tuning: Tuning, rng: Rng): Core | null {
  const perm = () => rng.shuffle(range(n))
  const sol: Solution = { location: perm(), time: perm(), motive: perm(), weapon: perm() }
  const crimeLocation = rng.int(0, n - 1)
  const culprit = sol.location.indexOf(crimeLocation)
  let statements = makeStatements(n, sol, culprit, tuning.claimsEach, rng)
  const pool = cluePool(n, sol, rng)
  const ok = (clues: Clue[], st = statements) => isSolved({ n, clues, statements: st, crimeLocation })

  // Shortest prefix of the pool that solves the case (more clues never hurt).
  if (!ok(pool)) return null
  let lo = 0, hi = pool.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (ok(pool.slice(0, mid))) hi = mid
    else lo = mid + 1
  }
  let clues = pool.slice(0, lo)

  // Throw out everything that is not needed. One pass is enough: an item
  // that was needed stays needed when others disappear.
  for (const c of rng.shuffle(clues)) if (ok(without(clues, c))) clues = without(clues, c)
  for (const s of rng.shuffle(statements)) if (ok(clues, without(statements, s))) statements = without(statements, s)

  // the interrogation must matter: enough statements, some of them about other suspects
  if (statements.length < tuning.minClaims || new Set(statements.map(s => s.speaker)).size < 3) return null
  if (!statements.some(s => s.claim.kind === 'accuse' || s.claim.kind === 'vouch')) return null
  if (clues.length < 2 * tuning.safeClues + 4) return null
  if (new Set(clues.map(c => c.kind)).size < 3) return null
  if (isSolved({ n, clues, statements })) return null                     // the cipher must matter
  return { sol, culprit, crimeLocation, clues, statements }
}

/** Deal clues and witnesses so neither half is enough. */
function trySplit(n: number, core: Core, rng: Rng): { owners: DetRole[]; interviewer: DetRole[] } | null {
  for (let t = 0; t < 30; t++) {
    const order = rng.shuffle(range(core.clues.length))
    const owners: DetRole[] = []
    order.forEach((ci, k) => { owners[ci] = k % 2 ? 'B' : 'A' })
    const interviewer: DetRole[] = []
    const talkers = rng.shuffle([...new Set(core.statements.map(s => s.speaker))])
    const silent = rng.shuffle(range(n).filter(s => !talkers.includes(s)))
    ;[...talkers, ...silent].forEach((s, k) => { interviewer[s] = k % 2 ? 'A' : 'B' })
    const alone = (role: DetRole) => isSolved({
      n,
      clues: core.clues.filter((_, i) => owners[i] === role),
      statements: core.statements.filter(s => interviewer[s.speaker] === role),
      crimeLocation: core.crimeLocation,
    })
    if (!alone('A') && !alone('B')) return { owners, interviewer }
  }
  return null
}

/** Hide clues and code notes. One detective never gets the same spot twice. */
function hideAll(core: Core, owners: DetRole[], safe: SafePuzzle, n: number, spotsPerRoom: number, safeClues: number, rng: Rng) {
  const hiding: Hiding[] = []
  const notes: CodeNote[] = []
  for (const role of ['A', 'B'] as const) {
    const mine = rng.shuffle(range(core.clues.length).filter(i => owners[i] === role))
    mine.splice(0, safeClues).forEach(i => { hiding[i] = { in: 'safe' } })
    // spread over the rooms, then over free spots inside each room
    const rooms = rng.shuffle(range(n))
    const freeSpots = range(n).map(() => rng.shuffle(range(spotsPerRoom)))
    let k = 0
    const nextPlace = () => {
      const room = rooms[k++ % n]
      return { room, spot: freeSpots[room].pop()! }
    }
    mine.forEach(i => { hiding[i] = { in: 'room', ...nextPlace() } })
    for (const hint of role === 'A' ? safe.aHints : safe.bHints) notes.push({ hint, owner: role, ...nextPlace() })
  }
  return { clues: core.clues.map((clue, i) => ({ clue, owner: owners[i], hiding: hiding[i] })), notes }
}

// ── Public API ─────────────────────────────────────────────────────

export function generateCase(seed: string, chapterIndex: number, n: number): CaseData {
  const rng = makeRng(seed)
  const chapter = CHAPTERS[chapterIndex % CHAPTERS.length]
  const tuning = tuningFor(n)
  const suspects = rng.shuffle(chapter.suspects).slice(0, n)
  const places = rng.shuffle(chapter.places).slice(0, n)
  const weapons = rng.shuffle(chapter.weapons).slice(0, n)
  const motives = rng.shuffle(chapter.motives).slice(0, n)
  const values: Record<Category, NamedValue[]> = {
    location: places,
    time: DEFAULT_TIMES.slice(0, n).map(name => ({ name })),
    motive: motives,
    weapon: weapons,
  }

  for (;;) {
    const core = withStepLimit(6000, () => tryCore(n, tuning, rng), null)
    const split = core && withStepLimit(2000, () => trySplit(n, core, rng), null)
    if (!core || !split) continue
    const cipher = makeCipher(places[core.crimeLocation].name, tuning.keyLength, rng)
    const safe = makeSafe(tuning.safeLength, rng)
    return {
      seed, n, chapter, suspects, places, values, tuning,
      solution: core.sol,
      culprit: core.culprit,
      crimeLocation: core.crimeLocation,
      statements: core.statements,
      interviewer: split.interviewer,
      ...hideAll(core, split.owners, safe, n, places[0].spots.length, tuning.safeClues, rng),
      cipher,
      safe,
    }
  }
}

/** Everything both detectives have uncovered so far. */
export interface Progress {
  foundClues: readonly number[]
  cipherSolved: boolean
  witnessesOpen: boolean
}

export function evidenceSoFar(c: CaseData, p: Progress): Evidence {
  return {
    n: c.n,
    clues: p.foundClues.map(i => c.clues[i].clue),
    statements: p.witnessesOpen ? c.statements : [],
    crimeLocation: p.cipherSolved ? c.crimeLocation : undefined,
  }
}

export interface Hint extends Atom { yes: boolean }

/** A cell that the evidence already settles but the board does not show. */
export function findHint(c: CaseData, p: Progress, marks: (cat: Category, s: number, v: number) => number, salt: number): Hint | null {
  const e = evidenceSoFar(c, p)
  const rng = makeRng(`hint:${c.seed}:${salt}`)
  const cells = rng.shuffle(CATEGORIES.flatMap(cat => range(c.n).flatMap(s => range(c.n).map(v => ({ suspect: s, cat, val: v })))))
  let confirm: Hint | null = null
  for (const cell of cells) {
    const truth = c.solution[cell.cat][cell.suspect] === cell.val
    const mark = marks(cell.cat, cell.suspect, cell.val)
    if (mark === (truth ? 1 : 2)) continue            // already right
    if (!truth) {
      if (!cellPossible(e, cell)) return { ...cell, yes: false }
    } else if (!confirm && range(c.n).every(v => v === cell.val || !cellPossible(e, { ...cell, val: v }))) {
      confirm = { ...cell, yes: true }
    }
  }
  return confirm
}

/** All facts are true and the full evidence pins down the stored answer. */
export function auditCase(c: CaseData): string[] {
  const problems: string[] = []
  c.clues.forEach((b, i) => { if (!clueHolds(b.clue, c.solution)) problems.push(`clue ${i} is false`) })
  c.statements.forEach((s, i) => {
    if (claimHolds(s.claim, c.solution, c.culprit) !== (s.speaker !== c.culprit)) problems.push(`statement ${i} breaks the lying rule`)
  })
  const found = solveCase({ n: c.n, clues: c.clues.map(b => b.clue), statements: c.statements, crimeLocation: c.crimeLocation })
  if (found.length !== 1) problems.push(`${found.length} answers`)
  else if (found[0].culprit !== c.culprit) problems.push('wrong killer')
  return problems
}

// ── Vietnamese wording ─────────────────────────────────────────────

const valueName = (c: CaseData, r: AttrRef) => c.values[r.cat][r.val].name
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** "người ở Thư viện", "người mang theo Dao găm" … */
function personWith(c: CaseData, r: AttrRef): string {
  const v = valueName(c, r)
  switch (r.cat) {
    case 'location': return `người ở ${v}`
    case 'time': return `người có mặt lúc ${v}`
    case 'motive': return `người có động cơ "${lower(v)}"`
    case 'weapon': return `người mang ${lower(v)}`
  }
}

function fact(c: CaseData, a: Atom, yes: boolean, subject: string): string {
  const v = c.values[a.cat][a.val].name
  switch (a.cat) {
    case 'location': return `${subject} ${yes ? 'đã ở' : 'KHÔNG ở'} ${v}`
    case 'time': return `${subject} ${yes ? 'có mặt' : 'KHÔNG có mặt'} lúc ${v}`
    case 'motive': return `${subject} ${yes ? 'có' : 'KHÔNG có'} động cơ "${lower(v)}"`
    case 'weapon': return `${subject} ${yes ? 'mang' : 'KHÔNG mang'} ${lower(v)}`
  }
}

const sentence = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}.`

export function clueText(c: CaseData, clue: Clue): string {
  const who = (s: number) => c.suspects[s].name
  switch (clue.kind) {
    case 'pos': return sentence(fact(c, clue, true, who(clue.suspect)))
    case 'neg': return sentence(fact(c, clue, false, who(clue.suspect)))
    case 'same': return sentence(`${personWith(c, clue.a)} cũng chính là ${personWith(c, clue.b)}`)
    case 'diff': return sentence(`${personWith(c, clue.a)} KHÔNG phải là ${personWith(c, clue.b)}`)
    case 'order': return sentence(`${personWith(c, clue.first)} xuất hiện TRƯỚC ${personWith(c, clue.then)}`)
    case 'between': return sentence(`${personWith(c, clue.mid)} xuất hiện SAU ${personWith(c, clue.lo)} nhưng TRƯỚC ${personWith(c, clue.hi)}`)
    case 'either': return `Ít nhất một điều đúng: ${fact(c, clue.a, true, who(clue.a.suspect))}, HOẶC ${fact(c, clue.b, true, who(clue.b.suspect))}.`
  }
}

export function claimText(c: CaseData, { speaker, claim }: Statement): string {
  const who = (s: number) => (s === speaker ? 'tôi' : c.suspects[s].name)
  switch (claim.kind) {
    case 'accuse': return sentence(`${who(claim.target)} chính là hung thủ`)
    case 'vouch': return sentence(`${who(claim.target)} vô tội`)
    case 'pos': return sentence(fact(c, claim, true, who(claim.suspect)))
    case 'neg': return sentence(fact(c, claim, false, who(claim.suspect)))
    default: return clueText(c, claim)
  }
}

export function hintText(c: CaseData, h: Hint): string {
  return sentence(fact(c, h, h.yes, c.suspects[h.suspect].name))
}

/** The grid values a clue mentions, for its picture strip. */
export function refsOf(clue: Clue | Claim): AttrRef[] {
  switch (clue.kind) {
    case 'pos': case 'neg': return [clue]
    case 'same': case 'diff': return [clue.a, clue.b]
    case 'order': return [clue.first, clue.then]
    case 'between': return [clue.lo, clue.mid, clue.hi]
    case 'either': return [clue.a, clue.b]
    default: return []
  }
}
