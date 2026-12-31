// ═══════════════════════════════════════════════════════════════════
//  Case generation. Guarantees, all checked in case.test.ts:
//   • everything found together fits exactly ONE killer and ONE grid
//   • a tight core: without the extra clues, every clue, every statement
//     and the cipher is NEEDED
//   • extra clues make it easier: true, never saying what is already known
//   • neither detective can solve the case from their own half
// ═══════════════════════════════════════════════════════════════════
import { CHAPTERS, DEFAULT_TIMES, type Chapter, type IconKey, type PlaceInfo, type SuspectInfo } from './content'
import { makeCipher, makeSafe, type CipherPuzzle, type SafeHint, type SafePuzzle } from './minigames'
import { makeRng, type Rng } from './rng'
import {
  categoriesFor, cellPossible, claimHolds, clueHolds, isSolved, solve, solveCase, withStepLimit,
  type Atom, type AttrRef, type Category, type Claim, type Clue, type Evidence, type Solution, type Statement, type Verdict,
} from './solver'

export type DetRole = 'A' | 'B'
export type Difficulty = 'easy' | 'medium' | 'hard'

/** Suspects per chapter. */
export const CAMPAIGN_SIZES: Record<Difficulty, number[]> = {
  easy: [4, 4, 4, 5, 5],
  medium: [4, 5, 5, 5, 6],
  hard: [5, 5, 6, 6, 6],
}

/** What makes a chapter special. New rules arrive one at a time. */
export interface Rules { moves: boolean; accomplice: boolean; machine: boolean }
export const rulesFor = (chapter: number): Rules => ({ moves: chapter === 1 || chapter >= 3, accomplice: chapter >= 2, machine: chapter === 4 })

export interface Tuning {
  claimsEach: number
  /** how many statements must survive as needed, so the interrogation carries the case */
  minClaims: number
  keyLength: number
  safeLength: number
  prints: number
  /** clues per detective in the chest */
  safeClues: number
  /** clues torn in half, one half each */
  torn: number
  /** clues per detective that need a tool */
  locked: number
}
export function tuningFor(n: number, rules: Rules): Tuning {
  if (n <= 4) return { claimsEach: 2, minClaims: 4, keyLength: 1, safeLength: 3, prints: 6, safeClues: 1, torn: 1, locked: 1 }
  if (n === 5) return { claimsEach: 3, minClaims: 6, keyLength: 2, safeLength: 3, prints: 8, safeClues: 1, torn: 1, locked: 2 }
  return { claimsEach: 3, minClaims: 8, keyLength: 3, safeLength: 4, prints: 9, safeClues: rules.machine ? 1 : 2, torn: 2, locked: 2 }
}

/** A value shown with a photo (img), a room view (pano) or an icon. */
export interface NamedValue { name: string; img?: string; pano?: string; icon?: IconKey }

/** Things found in one place and used in another. */
export type ToolId = 'lens' | 'torch' | 'lamp' | 'pliers'
export const TOOLS: Record<ToolId, { name: string; img: string; problem: string }> = {
  lens: { name: 'Kính lúp', img: 'magnifying_glass_01', problem: 'Có một mẩu giấy, nhưng chữ nhỏ li ti không đọc nổi.' },
  torch: { name: 'Đèn pin', img: 'pastic_torch_6v', problem: 'Có gì đó viết ở góc trong cùng, nhưng tối quá.' },
  lamp: { name: 'Đèn dầu', img: 'vintage_oil_lamp', problem: 'Một tờ giấy trắng, thoang thoảng mùi chanh. Mực tàng hình chỉ hiện khi hơ nóng.' },
  pliers: { name: 'Kìm', img: 'pliers', problem: 'Một chiếc hộp nhỏ bị quấn chặt bằng ba sợi dây thép.' },
}

export interface Spot { room: number; spot: number }
/** Where a clue is hidden. */
export type Hiding =
  | ({ in: 'room'; tool?: ToolId } & Spot)
  | { in: 'torn'; A: Spot; B: Spot }
  | { in: 'safe' }
  | { in: 'machine' }
export interface BoardClue {
  clue: Clue; owner: DetRole | 'both'; hiding: Hiding
  /** Not strictly needed: makes the reasoning easier. Always after the needed ones. */
  extra?: true
}
export interface ToolItem extends Spot { id: ToolId; owner: DetRole }
/** A scrap of paper with one failed attempt at the chest's code. */
export interface CodeNote extends Spot { hint: SafeHint; owner: DetRole }

export interface CaseData {
  seed: string
  n: number
  chapter: Chapter
  rules: Rules
  cats: readonly Category[]
  suspects: SuspectInfo[]
  places: PlaceInfo[]
  values: Record<Category, NamedValue[]>
  solution: Solution
  culprit: number
  /** Who covers for the killer, -1 if nobody does. */
  accomplice: number
  crimeLocation: number
  /** Floor plan when people move: places around a ring, and who is next to whom. */
  ring: number[]
  doors?: number[]
  clues: BoardClue[]
  tools: ToolItem[]
  /** Safe order in which to cut the three wires. */
  wires: number[]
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
function cluePool(n: number, cats: readonly Category[], sol: Solution, rng: Rng): Clue[] {
  const byKind: Record<Clue['kind'], Clue[]> = { pos: [], neg: [], same: [], diff: [], order: [], between: [], either: [], trail: [] }
  const people = range(n)
  const nonTime = cats.filter(c => c !== 'time')

  for (const s of people) {
    cats.forEach((cat, i) => {
      byKind.pos.push({ kind: 'pos', suspect: s, cat, val: sol[cat][s] })
      for (const v of people) if (v !== sol[cat][s]) byKind.neg.push({ kind: 'neg', suspect: s, cat, val: v })
      for (const other of cats.slice(i + 1)) {
        byKind.same.push({ kind: 'same', a: refOf(sol, s, cat), b: refOf(sol, s, other) })
        for (const s2 of people) {
          if (s2 !== s) byKind.diff.push({ kind: 'diff', a: refOf(sol, s, cat), b: refOf(sol, s2, other) })
        }
      }
      // one real fact paired with one false one
      const s2 = rng.pick(people.filter(p => p !== s))
      const cat2 = rng.pick(cats)
      const lie: Atom = { suspect: s2, cat: cat2, val: rng.pick(people.filter(v => v !== sol[cat2][s2])) }
      const fact: Atom = { suspect: s, cat, val: sol[cat][s] }
      byKind.either.push(rng.next() < 0.5 ? { kind: 'either', a: fact, b: lie } : { kind: 'either', a: lie, b: fact })
    })
  }
  if (cats.includes('before')) {
    // "X went to the very place Y had just left"
    const plain = ['time', 'motive', 'weapon'] as const
    for (const a of people) for (const b of people) {
      if (sol.location[a] !== sol.before[b]) continue
      for (const c1 of plain) for (const c2 of plain) byKind.trail.push({ kind: 'trail', a: refOf(sol, a, c1), b: refOf(sol, b, c2) })
    }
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
  const decks = (['same', 'order', 'trail', 'either', 'between', 'diff', 'neg'] as const).map(k => rng.shuffle(byKind[k]))
  while (decks.some(d => d.length)) {
    for (const d of rng.shuffle(decks)) { const c = d.pop(); if (c) out.push(c) }
  }
  return [...out, ...rng.shuffle(byKind.pos)]
}

function randomClaim(n: number, cats: readonly Category[], sol: Solution, speaker: number, accomplice: boolean, rng: Rng): Claim {
  const people = range(n)
  const others = people.filter(p => p !== speaker)
  const roll = rng.next()
  if (roll < 0.1) return { kind: 'accuse', target: rng.pick(others) }
  if (roll < 0.22) return { kind: accomplice && rng.next() < 0.6 ? 'liar' : 'vouch', target: rng.pick(others) }
  if (roll < 0.62) {
    const about = rng.next() < 0.5 ? speaker : rng.pick(others)
    return { kind: rng.next() < 0.45 ? 'pos' : 'neg', suspect: about, cat: rng.pick(cats), val: rng.pick(people) }
  }
  const [c1, c2] = rng.shuffle(cats)
  const a = refOf(sol, rng.pick(people), c1)
  const b = refOf(sol, rng.pick(people), c2)
  return { kind: rng.next() < 0.5 ? 'same' : 'diff', a, b }
}

/** Honest suspects say only true things, the killer and accomplice only false ones. */
function makeStatements(n: number, cats: readonly Category[], sol: Solution, culprit: number, accomplice: number, each: number, rng: Rng): Statement[] {
  const out: Statement[] = []
  for (const speaker of range(n)) {
    const said = new Set<string>()
    while (said.size < each) {
      const claim = randomClaim(n, cats, sol, speaker, accomplice >= 0, rng)
      if (claimHolds(claim, sol, culprit, accomplice) !== (speaker !== culprit && speaker !== accomplice)) continue
      const id = JSON.stringify(claim)
      if (said.has(id)) continue
      said.add(id)
      out.push({ speaker, claim })
    }
  }
  return out
}

/** Rooms in a ring, plus a shortcut in larger houses. */
function floorPlan(n: number, rng: Rng): { ring: number[]; doors: number[] } {
  const ring = rng.shuffle(range(n))
  const doors: number[] = new Array(n).fill(0)
  const join = (a: number, b: number) => { doors[a] |= 1 << b; doors[b] |= 1 << a }
  ring.forEach((p, i) => join(p, ring[(i + 1) % n]))
  if (n >= 5) { const i = rng.int(0, n - 1); join(ring[i], ring[(i + 2) % n]) }
  return { ring, doors }
}

/** Where everyone came from: one door away, and no two from the same place. */
function startPlaces(location: number[], doors: number[], rng: Rng): number[] {
  const n = location.length
  const go = (s: number, used: number): number[] | null => {
    if (s === n) return []
    for (const p of rng.shuffle(range(n))) {
      if (used & (1 << p) || !(doors[location[s]] & (1 << p))) continue
      const rest = go(s + 1, used | (1 << p))
      if (rest) return [p, ...rest]
    }
    return null
  }
  return go(0, 0)!                                       // a ring always has a way round
}

const without = <T,>(list: readonly T[], item: T) => list.filter(x => x !== item)
const twoSided = (c: Clue) => c.kind === 'same' || c.kind === 'diff' || c.kind === 'order' || c.kind === 'trail'

interface Core {
  sol: Solution; culprit: number; accomplice: number; crimeLocation: number
  ring: number[]; doors?: number[]; clues: Clue[]; statements: Statement[]
}

/** One attempt at a tight mystery. Null if it comes out dull. */
function tryCore(n: number, rules: Rules, tuning: Tuning, rng: Rng): Core | null {
  const cats = categoriesFor(rules.moves)
  const perm = () => rng.shuffle(range(n))
  const plan = floorPlan(n, rng)
  const location = perm()
  const sol: Solution = { location, time: perm(), motive: perm(), weapon: perm(), before: rules.moves ? startPlaces(location, plan.doors, rng) : [] }
  const crimeLocation = rng.int(0, n - 1)
  const culprit = sol.location.indexOf(crimeLocation)
  const accomplice = rules.accomplice ? rng.pick(range(n).filter(s => s !== culprit)) : -1
  const doors = rules.moves ? plan.doors : undefined
  let statements = makeStatements(n, cats, sol, culprit, accomplice, tuning.claimsEach, rng)
  const pool = cluePool(n, cats, sol, rng)
  const base = { n, doors, hasAccomplice: rules.accomplice }
  const ok = (clues: Clue[], st = statements) => isSolved({ ...base, clues, statements: st, crimeLocation })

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
  if (!statements.some(s => s.claim.kind === 'accuse' || s.claim.kind === 'vouch' || s.claim.kind === 'liar')) return null
  if (accomplice >= 0 && !statements.some(s => s.speaker === accomplice)) return null
  // enough clues for every hiding place: torn, chest, machine and two in the rooms each
  if (clues.length < tuning.torn + 2 * (tuning.safeClues + (rules.machine ? 1 : 0) + 1)) return null
  if (clues.filter(twoSided).length < tuning.torn) return null
  if (new Set(clues.map(c => c.kind)).size < 3) return null
  if (rules.moves && !clues.some(c => c.kind === 'trail')) return null
  if (isSolved({ ...base, clues, statements })) return null               // the cipher must matter
  return { sol, culprit, accomplice, crimeLocation, ring: plan.ring, doors, clues, statements }
}

/** Deal clues and witnesses so neither half is enough. */
function trySplit(n: number, core: Core, torn: number, rng: Rng): { owners: BoardClue['owner'][]; interviewer: DetRole[] } | null {
  for (let t = 0; t < 30; t++) {
    const owners: BoardClue['owner'][] = []
    rng.shuffle(range(core.clues.length).filter(i => twoSided(core.clues[i]))).slice(0, torn).forEach(i => { owners[i] = 'both' })
    rng.shuffle(range(core.clues.length).filter(i => !owners[i])).forEach((ci, k) => { owners[ci] = k % 2 ? 'B' : 'A' })
    const interviewer: DetRole[] = []
    const talkers = rng.shuffle([...new Set(core.statements.map(s => s.speaker))])
    const silent = rng.shuffle(range(n).filter(s => !talkers.includes(s)))
    ;[...talkers, ...silent].forEach((s, k) => { interviewer[s] = k % 2 ? 'A' : 'B' })
    const alone = (role: DetRole) => isSolved({
      n,
      doors: core.doors,
      hasAccomplice: core.accomplice >= 0,
      clues: core.clues.filter((_, i) => owners[i] === role),
      statements: core.statements.filter(s => interviewer[s.speaker] === role),
      crimeLocation: core.crimeLocation,
    })
    if (!alone('A') && !alone('B')) return { owners, interviewer }
  }
  return null
}

/** Hide clues, halves, code notes and tools. One detective never gets the same spot twice. */
function hideAll(core: Core, owners: BoardClue['owner'][], safe: SafePuzzle, n: number, spotsPerRoom: number, tuning: Tuning, machine: boolean, rng: Rng) {
  const hiding: Hiding[] = []
  const notes: CodeNote[] = []
  const tools: ToolItem[] = []
  const kinds = rng.shuffle(Object.keys(TOOLS) as ToolId[])
  const places = { A: spotDealer(n, spotsPerRoom, rng), B: spotDealer(n, spotsPerRoom, rng) }
  for (const role of ['A', 'B'] as const) {
    const mine = rng.shuffle(range(core.clues.length).filter(i => owners[i] === role))
    mine.splice(0, tuning.safeClues).forEach(i => { hiding[i] = { in: 'safe' } })
    if (machine) mine.splice(0, 1).forEach(i => { hiding[i] = { in: 'machine' } })
    mine.forEach((i, k) => {
      const tool = k < tuning.locked ? kinds.pop() : undefined
      hiding[i] = { in: 'room', ...(tool && { tool }), ...places[role]() }
      // the tool always turns up on the partner's side
      if (tool) { const other = role === 'A' ? 'B' : 'A'; tools.push({ id: tool, owner: other, ...places[other]() }) }
    })
    for (const hint of role === 'A' ? safe.aHints : safe.bHints) notes.push({ hint, owner: role, ...places[role]() })
  }
  owners.forEach((o, i) => { if (o === 'both') hiding[i] = { in: 'torn', A: places.A(), B: places.B() } })
  return { clues: core.clues.map((clue, i) => ({ clue, owner: owners[i], hiding: hiding[i] })), notes, tools }
}

/** Deals free spots, visiting every room before coming back to one. */
function spotDealer(n: number, spotsPerRoom: number, rng: Rng): () => Spot {
  const rooms = rng.shuffle(range(n))
  const free = range(n).map(() => rng.shuffle(range(spotsPerRoom)))
  let k = 0
  return () => {
    const room = rooms[k++ % n]
    return { room, spot: free[room].pop()! }
  }
}

/** Extra clues per detective. */
const EXTRAS: Record<number, number> = { 4: 3, 5: 4, 6: 5 }

/** Could all of `clues` be true while `c` is false? If not, `c` tells nothing new. */
function tellsMore(c: Clue, clues: Clue[], n: number, doors?: number[]): boolean {
  const opposite: Clue | null = c.kind === 'pos' ? { ...c, kind: 'neg' } : c.kind === 'neg' ? { ...c, kind: 'pos' }
    : c.kind === 'same' ? { ...c, kind: 'diff' } : c.kind === 'diff' ? { ...c, kind: 'same' } : c.kind === 'order' ? { kind: 'order', first: c.then, then: c.first } : null
  return opposite !== null && withStepLimit(400, () => solve(n, [...clues, opposite], 1, doors).length > 0, false)
}

/**
 * The needed clues alone make a very hard case. These lie in spots that were empty, and are
 * drawn separately, so the rest of the case stays the same, also for a game already started.
 * The witnesses still matter, and neither detective can do without the other.
 */
function addExtras(c: CaseData): void {
  const rng = makeRng(`extra:${c.seed}`)
  const base = { n: c.n, doors: c.doors, hasAccomplice: c.accomplice >= 0, crimeLocation: c.crimeLocation }
  // A fixed number of searches (not a clock: both phones must get the same case) keeps it quick.
  let searches = 40
  /** For each group of evidence, a wrong answer that still fits: while it does, nothing is given away. */
  const wrong: Partial<Record<DetRole | 'noWitness', Verdict>> = {}
  /** Does the evidence still leave more than one answer? "No" when it is too hard to tell. */
  const open = (group: DetRole | 'noWitness', board: BoardClue[], statements: Statement[]): boolean => {
    const clues = board.map(b => b.clue), known = wrong[group]
    if (known && clues.every(x => clueHolds(x, known.solution))) return true
    if (--searches < 0) return false
    // the first search matters most: without it nothing could be added
    const found = withStepLimit(known ? 800 : 6000, () => solveCase({ ...base, clues, statements }, 2), [])
    if (found.length < 2) return false
    wrong[group] = found.find(v => v.culprit !== c.culprit || v.accomplice !== c.accomplice || c.cats.some(cat => v.solution[cat].join() !== c.solution[cat].join()))
    return true
  }
  const at = (s: Spot) => `${s.room}/${s.spot}`

  const attempt = (turns: Clue['kind'][]): BoardClue[] => {
    const clues = [...c.clues]
    const used = { A: new Set<string>(), B: new Set<string>() }
    for (const { hiding: h, owner } of clues) {
      if (h.in === 'room') used[owner as DetRole].add(at(h))
      if (h.in === 'torn') { used.A.add(at(h.A)); used.B.add(at(h.B)) }
    }
    for (const x of [...c.notes, ...c.tools]) used[x.owner].add(at(x))
    const pool = cluePool(c.n, c.cats, c.solution, rng)
    for (const kind of turns) for (const owner of rng.shuffle(['A', 'B'] as DetRole[])) {
      // the emptiest room first
      const count = (room: number) => [...used[owner]].filter(x => x.startsWith(`${room}/`)).length
      const free = range(c.n).flatMap(room => range(c.places[room].spots.length).map(spot => ({ room, spot }))).filter(s => !used[owner].has(at(s)))
      const spot = rng.shuffle(free).sort((a, b) => count(a.room) - count(b.room))[0]
      if (!spot) continue
      const make = (clue: Clue): BoardClue => ({ clue, owner, hiding: { in: 'room', ...spot }, extra: true })
      const clue = [kind, 'neg', 'diff'].flatMap(k => pool.filter(x => x.kind === k).slice(0, 8)).find(x => {
        if (!tellsMore(x, clues.map(b => b.clue), c.n, c.doors)) return false
        const next = [...clues, make(x)]
        return open('noWitness', next, []) && open(owner, next.filter(b => b.owner === owner), c.statements.filter(s => c.interviewer[s.speaker] === owner))
      })
      if (!clue) continue
      used[owner].add(at(spot))
      clues.push(make(clue))
    }
    return clues
  }

  // one plain fact each to start from, then links between things; milder mixes if the case is solved too soon
  const mixes: Clue['kind'][][] = [
    ['pos', 'same', 'order', 'same', 'neg'], ['pos', 'order', 'neg', 'same', 'neg'],
    ['same', 'order', 'neg', 'neg', 'diff'], ['neg', 'order', 'neg', 'diff', 'neg'], ['neg', 'diff', 'neg', 'diff', 'neg'],
  ]
  const wanted = c.clues.length + 2 * EXTRAS[c.n]
  let best = c.clues
  for (const mix of mixes) {
    const got = attempt(mix.slice(0, EXTRAS[c.n]))
    if (got.length > best.length) best = got
    if (best.length >= wanted - 1 || searches < 0) break
  }
  c.clues = best
}

// ── Public API ─────────────────────────────────────────────────────

export function generateCase(seed: string, chapterIndex: number, n: number): CaseData {
  const rng = makeRng(seed)
  const chapter = CHAPTERS[chapterIndex % CHAPTERS.length]
  const rules = rulesFor(chapterIndex % CHAPTERS.length)
  const tuning = tuningFor(n, rules)
  const suspects = rng.shuffle(chapter.suspects).slice(0, n)
  const places = rng.shuffle(chapter.places).slice(0, n)
  const weapons = rng.shuffle(chapter.weapons).slice(0, n)
  const motives = rng.shuffle(chapter.motives).slice(0, n)
  const values: Record<Category, NamedValue[]> = {
    location: places,
    time: DEFAULT_TIMES.slice(0, n).map(name => ({ name })),
    motive: motives,
    weapon: weapons,
    before: places,
  }

  for (;;) {
    const core = withStepLimit(6000, () => tryCore(n, rules, tuning, rng), null)
    const split = core && withStepLimit(2000, () => trySplit(n, core, tuning.torn, rng), null)
    if (!core || !split) continue
    const cipher = makeCipher(places[core.crimeLocation].name, tuning.keyLength, rng)
    const safe = makeSafe(tuning.safeLength, rng)
    const c: CaseData = {
      seed, n, chapter, rules, cats: categoriesFor(rules.moves), suspects, places, values, tuning,
      solution: core.sol,
      culprit: core.culprit,
      accomplice: core.accomplice,
      crimeLocation: core.crimeLocation,
      ring: core.ring,
      ...(core.doors && { doors: core.doors }),
      wires: rng.shuffle([0, 1, 2]),
      statements: core.statements,
      interviewer: split.interviewer,
      ...hideAll(core, split.owners, safe, n, places[0].spots.length, tuning, rules.machine, rng),
      cipher,
      safe,
    }
    addExtras(c)
    return c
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
    doors: c.doors,
    hasAccomplice: c.accomplice >= 0,
    clues: p.foundClues.map(i => c.clues[i].clue),
    statements: p.witnessesOpen ? c.statements : [],
    crimeLocation: p.cipherSolved ? c.crimeLocation : undefined,
  }
}

export interface Hint extends Atom { yes: boolean }

/** A cell that the evidence already settles but the board does not show, and that no hint in `given` told. */
export function findHint(c: CaseData, p: Progress, marks: (cat: Category, s: number, v: number) => number, given: string[]): Hint | null {
  const e = evidenceSoFar(c, p)
  const rng = makeRng(`hint:${c.seed}:${given.length}`)
  const cells = rng.shuffle(c.cats.flatMap(cat => range(c.n).flatMap(s => range(c.n).map(v => ({ suspect: s, cat, val: v })))))
  let confirm: Hint | null = null
  for (const cell of cells) {
    const truth = c.solution[cell.cat][cell.suspect] === cell.val
    const mark = marks(cell.cat, cell.suspect, cell.val)
    if (mark === (truth ? 1 : 2)) continue            // already right
    if (given.length && given.includes(hintText(c, { ...cell, yes: truth }))) continue
    if (!truth) {
      if (!cellPossible(e, cell)) return { ...cell, yes: false }
    } else if (!confirm && range(c.n).every(v => v === cell.val || !cellPossible(e, { ...cell, val: v }))) {
      confirm = { ...cell, yes: true }
    }
  }
  return confirm
}

/** The two halves of a torn clue: what each detective can read. */
export function tornText(c: CaseData, clue: Clue): { A: string; B: string } {
  const [a, b] = refsOf(clue)
  const left = personWith(c, a), right = personWith(c, b)
  const join: Partial<Record<Clue['kind'], [string, string]>> = {
    same: [`${left} cũng chính là`, right],
    diff: [`${left} KHÔNG phải là`, right],
    order: [`${left} ${c.rules.moves ? 'đi' : 'xuất hiện'} TRƯỚC`, right],
    trail: [`nơi ${left} đến chính là nơi`, `${right} đã rời`],
  }
  const [x, y] = join[clue.kind]!
  return { A: `${x.charAt(0).toUpperCase()}${x.slice(1)}…`, B: `…${y}.` }
}

/** All facts are true and the full evidence pins down the stored answer. */
export function auditCase(c: CaseData): string[] {
  const problems: string[] = []
  c.clues.forEach((b, i) => { if (!clueHolds(b.clue, c.solution)) problems.push(`clue ${i} is false`) })
  c.statements.forEach((s, i) => {
    if (claimHolds(s.claim, c.solution, c.culprit, c.accomplice) !== (s.speaker !== c.culprit && s.speaker !== c.accomplice)) problems.push(`statement ${i} breaks the lying rule`)
  })
  if (c.doors && !c.solution.before.every((p, s) => c.doors![p] & (1 << c.solution.location[s]))) problems.push('someone walked through a wall')
  const found = solveCase(evidenceSoFar(c, { foundClues: range(c.clues.length), cipherSolved: true, witnessesOpen: true }))
  if (found.length !== 1) problems.push(`${found.length} answers`)
  else if (found[0].culprit !== c.culprit || found[0].accomplice !== c.accomplice) problems.push('wrong killer or accomplice')
  return problems
}

// ── Vietnamese wording ─────────────────────────────────────────────

const valueName = (c: CaseData, r: AttrRef) => c.values[r.cat][r.val].name
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** "người ở Thư viện", "người mang theo Dao găm" … */
function personWith(c: CaseData, r: AttrRef): string {
  const v = valueName(c, r)
  switch (r.cat) {
    case 'location': return c.rules.moves ? `người đến ${v}` : `người ở ${v}`
    case 'before': return `người rời ${v}`
    case 'time': return c.rules.moves ? `người đi lúc ${v}` : `người có mặt lúc ${v}`
    case 'motive': return `người có động cơ "${lower(v)}"`
    case 'weapon': return `người mang ${lower(v)}`
  }
}

function fact(c: CaseData, a: Atom, yes: boolean, subject: string): string {
  const v = c.values[a.cat][a.val].name
  switch (a.cat) {
    case 'location': return c.rules.moves ? `${subject} ${yes ? 'đã đến' : 'KHÔNG đến'} ${v}` : `${subject} ${yes ? 'đã ở' : 'KHÔNG ở'} ${v}`
    case 'before': return `${subject} ${yes ? 'đã rời' : 'KHÔNG rời'} ${v}`
    case 'time': return c.rules.moves ? `${subject} ${yes ? 'đi' : 'KHÔNG đi'} lúc ${v}` : `${subject} ${yes ? 'có mặt' : 'KHÔNG có mặt'} lúc ${v}`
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
    case 'order': return sentence(`${personWith(c, clue.first)} ${c.rules.moves ? 'đi' : 'xuất hiện'} TRƯỚC ${personWith(c, clue.then)}`)
    case 'between': return sentence(`${personWith(c, clue.mid)} ${c.rules.moves ? 'đi' : 'xuất hiện'} SAU ${personWith(c, clue.lo)} nhưng TRƯỚC ${personWith(c, clue.hi)}`)
    case 'trail': return sentence(`Nơi ${personWith(c, clue.a)} đến chính là nơi ${personWith(c, clue.b)} đã rời`)
    case 'either': return `Ít nhất một điều đúng: ${fact(c, clue.a, true, who(clue.a.suspect))}, HOẶC ${fact(c, clue.b, true, who(clue.b.suspect))}.`
  }
}

export function claimText(c: CaseData, { speaker, claim }: Statement): string {
  const who = (s: number) => (s === speaker ? 'tôi' : c.suspects[s].name)
  switch (claim.kind) {
    case 'accuse': return sentence(`${who(claim.target)} chính là hung thủ`)
    case 'liar': return sentence(`${who(claim.target)} đang nói dối`)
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
    case 'same': case 'diff': case 'trail': return [clue.a, clue.b]
    case 'order': return [clue.first, clue.then]
    case 'between': return [clue.lo, clue.mid, clue.hi]
    case 'either': return [clue.a, clue.b]
    default: return []
  }
}
