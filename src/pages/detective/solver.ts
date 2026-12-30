// ═══════════════════════════════════════════════════════════════════
//  Constraint solver for the deduction grid + the lying-witness layer.
//
//  UI-free and deterministic. Instead of trying cells one by one it
//  narrows candidate sets (bitmasks) with every clue until nothing
//  changes, and only then guesses. A case with 6 suspects is checked in
//  well under a millisecond, so cases can be generated on a phone.
// ═══════════════════════════════════════════════════════════════════

/** `before` (the place a suspect left) only exists in cases where people move. */
export type Category = 'location' | 'time' | 'motive' | 'weapon' | 'before'
export const CATEGORIES: readonly Category[] = ['location', 'time', 'motive', 'weapon', 'before']
/** Categories in play: everyone moved through one door, or nobody moved. */
export const categoriesFor = (moves: boolean): readonly Category[] => (moves ? CATEGORIES : CATEGORIES.slice(0, 4))

const CAT_INDEX: Record<Category, number> = { location: 0, time: 1, motive: 2, weapon: 3, before: 4 }
const LOCATION = CAT_INDEX.location, TIME = CAT_INDEX.time, BEFORE = CAT_INDEX.before

/** For each category: suspect index → value index (a permutation). `before` is empty if nobody moves. */
export type Solution = Record<Category, number[]>

/** "the person who holds value `val` in category `cat`" */
export interface AttrRef { cat: Category; val: number }
/** "suspect S holds value V in category C" */
export interface Atom { suspect: number; cat: Category; val: number }

export type Clue =
  | { kind: 'pos'; suspect: number; cat: Category; val: number }
  | { kind: 'neg'; suspect: number; cat: Category; val: number }
  | { kind: 'same'; a: AttrRef; b: AttrRef }
  | { kind: 'diff'; a: AttrRef; b: AttrRef }
  | { kind: 'order'; first: AttrRef; then: AttrRef }
  | { kind: 'between'; lo: AttrRef; mid: AttrRef; hi: AttrRef }
  | { kind: 'either'; a: Atom; b: Atom }
  | { kind: 'trail'; a: AttrRef; b: AttrRef }   // a went to the very place b had left

/** What a suspect can say. Every kind can be negated exactly. */
export type Claim =
  | Extract<Clue, { kind: 'pos' | 'neg' | 'same' | 'diff' }>
  | { kind: 'accuse'; target: number }   // "X is the killer"
  | { kind: 'vouch'; target: number }    // "X is innocent" (neither killer nor accomplice)
  | { kind: 'liar'; target: number }     // "X is lying" (killer or accomplice)

export interface Statement { speaker: number; claim: Claim }

// ── Truth under a complete solution ────────────────────────────────

const holder = (sol: Solution, r: AttrRef) => sol[r.cat].indexOf(r.val)

export function clueHolds(c: Clue, sol: Solution): boolean {
  switch (c.kind) {
    case 'pos': return sol[c.cat][c.suspect] === c.val
    case 'neg': return sol[c.cat][c.suspect] !== c.val
    case 'same': return holder(sol, c.a) === holder(sol, c.b)
    case 'diff': return holder(sol, c.a) !== holder(sol, c.b)
    case 'order': return sol.time[holder(sol, c.first)] < sol.time[holder(sol, c.then)]
    case 'between': {
      const m = sol.time[holder(sol, c.mid)]
      return sol.time[holder(sol, c.lo)] < m && m < sol.time[holder(sol, c.hi)]
    }
    case 'either':
      return sol[c.a.cat][c.a.suspect] === c.a.val || sol[c.b.cat][c.b.suspect] === c.b.val
    case 'trail': return sol.location[holder(sol, c.a)] === sol.before[holder(sol, c.b)]
  }
}

/** `accomplice` is -1 when the killer acted alone. */
export function claimHolds(c: Claim, sol: Solution, culprit: number, accomplice = -1): boolean {
  switch (c.kind) {
    case 'accuse': return c.target === culprit
    case 'vouch': return c.target !== culprit && c.target !== accomplice
    case 'liar': return c.target === culprit || c.target === accomplice
    default: return clueHolds(c, sol)
  }
}

// ── Candidate grid ─────────────────────────────────────────────────

const popcount = (x: number) => { let n = 0; while (x) { x &= x - 1; n++ } return n }
const lowest = (x: number) => 31 - Math.clz32(x & -x)
const highest = (x: number) => 31 - Math.clz32(x)

class Grid {
  readonly n: number
  readonly doors: readonly number[] | undefined
  readonly cats: number
  dom: Int32Array   // [cat*n + suspect] → bitmask of possible values
  pos: Int32Array   // [cat*n + value]   → bitmask of possible suspects
  dead = false
  changed = false

  /** `doors[place]` is a bitmask of the places next to it; given only when people move. */
  constructor(n: number, doors: readonly number[] | undefined, from?: Grid) {
    this.n = n
    this.doors = doors
    this.cats = doors ? 5 : 4
    if (from) {
      this.dom = from.dom.slice()
      this.pos = from.pos.slice()
    } else {
      const full = (1 << n) - 1
      this.dom = new Int32Array(this.cats * n).fill(full)
      this.pos = new Int32Array(this.cats * n).fill(full)
    }
  }

  kill(cat: number, s: number, v: number) {
    const di = cat * this.n + s
    if (!(this.dom[di] & (1 << v))) return
    this.dom[di] &= ~(1 << v)
    this.pos[cat * this.n + v] &= ~(1 << s)
    this.changed = true
    if (!this.dom[di] || !this.pos[cat * this.n + v]) this.dead = true
  }

  /** Keep only values in `mask` for suspect s. */
  limit(cat: number, s: number, mask: number) {
    let drop = this.dom[cat * this.n + s] & ~mask
    while (drop) { const v = lowest(drop); drop &= drop - 1; this.kill(cat, s, v) }
  }

  /** Keep only suspects in `mask` as holders of value v. */
  limitHolders(cat: number, v: number, mask: number) {
    let drop = this.pos[cat * this.n + v] & ~mask
    while (drop) { const s = lowest(drop); drop &= drop - 1; this.kill(cat, s, v) }
  }

  holders(r: AttrRef) { return this.pos[CAT_INDEX[r.cat] * this.n + r.val] }
  times(s: number) { return this.dom[TIME * this.n + s] }
}

/** Require holder(a) to be strictly earlier than holder(b). */
function applyBefore(g: Grid, a: AttrRef, b: AttrRef) {
  const ha = g.holders(a), hb = g.holders(b)
  let earliestA = 99, latestB = -1
  for (let s = 0; s < g.n; s++) {
    if (ha & (1 << s)) earliestA = Math.min(earliestA, lowest(g.times(s)))
    if (hb & (1 << s)) latestB = Math.max(latestB, highest(g.times(s)))
  }
  for (let s = 0; s < g.n; s++) {
    if (g.dead) return
    // a candidate must still have at least one workable hour
    if (ha & (1 << s) && lowest(g.times(s)) >= latestB) g.kill(CAT_INDEX[a.cat], s, a.val)
    if (g.dead) return
    if (hb & (1 << s) && highest(g.times(s)) <= earliestA) g.kill(CAT_INDEX[b.cat], s, b.val)
  }
  if (g.dead) return
  // once the person is known, trim that person's hours directly
  const fa = g.holders(a), fb = g.holders(b)
  if (popcount(fa) === 1) g.limit(TIME, lowest(fa), (1 << Math.max(latestB, 0)) - 1)
  if (!g.dead && popcount(fb) === 1) g.limit(TIME, lowest(fb), ~((1 << (earliestA + 1)) - 1))
}

function applyDifferent(g: Grid, a: AttrRef, b: AttrRef) {
  const ha = g.holders(a), hb = g.holders(b)
  if (popcount(ha) === 1) g.limitHolders(CAT_INDEX[b.cat], b.val, ~ha)
  if (!g.dead && popcount(hb) === 1) g.limitHolders(CAT_INDEX[a.cat], a.val, ~hb)
}

/** Bitmask of every value that some suspect in `who` could have. */
function valuesOf(g: Grid, cat: number, who: number) {
  let all = 0
  for (let s = 0; s < g.n; s++) if (who & (1 << s)) all |= g.dom[cat * g.n + s]
  return all
}

/** a's destination is the place b left. */
function applyTrail(g: Grid, a: AttrRef, b: AttrRef) {
  applyDifferent(g, a, b)                      // nobody returns to where they started
  if (g.dead) return
  const shared = valuesOf(g, LOCATION, g.holders(a)) & valuesOf(g, BEFORE, g.holders(b))
  for (const [ref, cat] of [[a, LOCATION], [b, BEFORE]] as const) {
    const who = g.holders(ref)
    if (popcount(who) === 1) g.limit(cat, lowest(who), shared)
    else for (let s = 0; s < g.n; s++) if (who & (1 << s) && !(g.dom[cat * g.n + s] & shared)) g.kill(CAT_INDEX[ref.cat], s, ref.val)
    if (g.dead) return
  }
}

/** Everyone walked through exactly one door. */
function applyDoors(g: Grid, doors: readonly number[]) {
  for (let s = 0; s < g.n; s++) {
    for (const [from, to] of [[BEFORE, LOCATION], [LOCATION, BEFORE]] as const) {
      let reach = 0
      for (let p = 0; p < g.n; p++) if (g.dom[from * g.n + s] & (1 << p)) reach |= doors[p]
      g.limit(to, s, reach)
      if (g.dead) return
    }
  }
}

function applyClue(g: Grid, c: Clue) {
  const n = g.n
  switch (c.kind) {
    case 'pos': g.limit(CAT_INDEX[c.cat], c.suspect, 1 << c.val); return
    case 'neg': g.kill(CAT_INDEX[c.cat], c.suspect, c.val); return
    case 'same': {
      const both = g.holders(c.a) & g.holders(c.b)
      g.limitHolders(CAT_INDEX[c.a.cat], c.a.val, both)
      if (!g.dead) g.limitHolders(CAT_INDEX[c.b.cat], c.b.val, both)
      return
    }
    case 'diff': applyDifferent(g, c.a, c.b); return
    case 'trail': applyTrail(g, c.a, c.b); return
    case 'order': applyBefore(g, c.first, c.then); return
    case 'between':
      applyBefore(g, c.lo, c.mid)
      if (!g.dead) applyBefore(g, c.mid, c.hi)
      return
    case 'either': {
      const can = (x: Atom) => (g.dom[CAT_INDEX[x.cat] * n + x.suspect] & (1 << x.val)) !== 0
      if (!can(c.a)) g.limit(CAT_INDEX[c.b.cat], c.b.suspect, 1 << c.b.val)
      else if (!can(c.b)) g.limit(CAT_INDEX[c.a.cat], c.a.suspect, 1 << c.a.val)
      return
    }
  }
}

/** Narrow until nothing changes. */
function propagate(g: Grid, clues: readonly Clue[]) {
  const n = g.n
  do {
    g.changed = false
    for (let cat = 0; cat < g.cats; cat++) {
      for (let i = 0; i < n; i++) {
        const d = g.dom[cat * n + i]
        if (popcount(d) === 1) g.limitHolders(cat, lowest(d), 1 << i)
        if (g.dead) return
        const p = g.pos[cat * n + i]
        if (popcount(p) === 1) g.limit(cat, lowest(p), 1 << i)
        if (g.dead) return
      }
    }
    if (g.doors) applyDoors(g, g.doors)
    if (g.dead) return
    for (const c of clues) {
      applyClue(g, c)
      if (g.dead) return
    }
  } while (g.changed)
}

function toSolution(g: Grid): Solution {
  const row = (cat: number) => Array.from({ length: g.n }, (_, s) => lowest(g.dom[cat * g.n + s]))
  return { location: row(0), time: row(1), motive: row(2), weapon: row(3), before: g.doors ? row(4) : [] }
}

// A few clue sets need a huge amount of guessing. Callers can cap the work;
// the cap counts steps, not time, so both players give up at the same point.
class OutOfSteps extends Error {}
let stepsLeft = Infinity

/** Run `fn`, or return `fallback` if it needs more than `steps` guesses. */
export function withStepLimit<T>(steps: number, fn: () => T, fallback: T): T {
  const before = stepsLeft
  stepsLeft = steps
  try {
    return fn()
  } catch (e) {
    if (e instanceof OutOfSteps) return fallback
    throw e
  } finally {
    stepsLeft = before
  }
}

/** Collect up to `cap` distinct solutions of a plain clue set. */
export function solve(n: number, clues: readonly Clue[], cap = 2, doors?: readonly number[]): Solution[] {
  const found: Solution[] = []
  const search = (g: Grid) => {
    if (--stepsLeft < 0) throw new OutOfSteps()
    propagate(g, clues)
    if (g.dead) return
    // guess where the fewest options remain: a person's value, or a value's person
    let best = -1, bestCount = 99, byValue = false
    for (let i = 0; i < g.dom.length; i++) {
      const k = popcount(g.dom[i])
      if (k > 1 && k < bestCount) { best = i; bestCount = k; byValue = false }
      const p = popcount(g.pos[i])
      if (p > 1 && p < bestCount) { best = i; bestCount = p; byValue = true }
    }
    if (best < 0) {
      // propagation is only a filter — confirm every clue for real
      const sol = toSolution(g)
      const walked = !doors || sol.before.every((p, s) => doors[p] & (1 << sol.location[s]))
      if (walked && clues.every(c => clueHolds(c, sol))) found.push(sol)
      return
    }
    let options = byValue ? g.pos[best] : g.dom[best]
    while (options && found.length < cap) {
      const pick = 1 << lowest(options)
      options &= options - 1
      const next = new Grid(n, doors, g)
      if (byValue) next.limitHolders(Math.floor(best / n), best % n, pick)
      else next.limit(Math.floor(best / n), best % n, pick)
      search(next)
    }
  }
  search(new Grid(n, doors))
  return found
}

// ── Witnesses: the killer (and accomplice) ALWAYS lie, others never do ─

function negate(c: Extract<Claim, { kind: 'pos' | 'neg' | 'same' | 'diff' }>): Clue {
  switch (c.kind) {
    case 'pos': return { ...c, kind: 'neg' }
    case 'neg': return { ...c, kind: 'pos' }
    case 'same': return { ...c, kind: 'diff' }
    case 'diff': return { ...c, kind: 'same' }
  }
}

export interface Evidence {
  n: number
  clues: readonly Clue[]
  statements: readonly Statement[]
  /** Known once the cipher is solved. The killer was at this place. */
  crimeLocation?: number
  /** Floor plan, when suspects moved during the night. */
  doors?: readonly number[]
  /** True when exactly one other suspect covers for the killer. */
  hasAccomplice?: boolean
}

export interface Verdict { culprit: number; accomplice: number; solution: Solution }

/** The plain clues that hold if these two are guilty, or null if impossible. */
function cluesIfGuilty(e: Evidence, culprit: number, accomplice: number): Clue[] | null {
  const out: Clue[] = [...e.clues]
  if (e.crimeLocation !== undefined) {
    out.push({ kind: 'pos', suspect: culprit, cat: 'location', val: e.crimeLocation })
  }
  for (const { speaker, claim } of e.statements) {
    const honest = speaker !== culprit && speaker !== accomplice
    if (claim.kind === 'accuse' || claim.kind === 'vouch' || claim.kind === 'liar') {
      const guilty = claim.target === culprit || claim.target === accomplice
      const holds = claim.kind === 'accuse' ? claim.target === culprit : guilty === (claim.kind === 'liar')
      if (holds !== honest) return null
    } else {
      out.push(honest ? claim : negate(claim))
    }
  }
  return out
}

/** Every (killer, accomplice, grid) that fits the evidence, up to `cap`. */
export function solveCase(e: Evidence, cap = 2): Verdict[] {
  const out: Verdict[] = []
  for (let culprit = 0; culprit < e.n; culprit++) {
    for (let accomplice = e.hasAccomplice ? 0 : -1; accomplice < (e.hasAccomplice ? e.n : 0); accomplice++) {
      if (accomplice === culprit) continue
      if (out.length >= cap) return out
      const clues = cluesIfGuilty(e, culprit, accomplice)
      if (!clues) continue
      for (const solution of solve(e.n, clues, cap - out.length, e.doors)) out.push({ culprit, accomplice, solution })
    }
  }
  return out
}

export const isSolved = (e: Evidence) => solveCase(e, 2).length === 1

/** Does the evidence allow this cell? "Yes" when it is too hard to tell. */
export function cellPossible(e: Evidence, cell: Atom): boolean {
  const clue: Clue = { kind: 'pos', suspect: cell.suspect, cat: cell.cat, val: cell.val }
  return withStepLimit(400, () => solveCase({ ...e, clues: [...e.clues, clue] }, 1).length > 0, true)
}
