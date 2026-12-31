// ═══════════════════════════════════════════════════════════════════
//  Shared game state: reading it safely from the database, and what
//  follows from it (which locks are open, who found what).
// ═══════════════════════════════════════════════════════════════════
import type { CaseData, DetRole, Difficulty, Progress, Spot, ToolId } from './case'
import type { Category } from './solver'

export const STATE_VERSION = 4
export const MAX_STRIKES = 3
export const MAX_HINTS = 10

/** 0 = blank, 1 = yes, 2 = no */
export type Mark = 0 | 1 | 2
export type Axis = 'suspect' | Category
export const AXES: Axis[] = ['suspect', 'before', 'location', 'time', 'motive', 'weapon']
/** 0 = not sure, 1 = believed honest, 2 = believed to lie */
export type Trust = 0 | 1 | 2
export type Verdict = 'none' | 'wrong' | 'solved' | 'cold'

export interface GameState {
  v: number
  difficulty: Difficulty
  chapter: number
  seed: string
  startedAt: number
  /** "pair/row/col" → mark. See markKey(). */
  marks: Record<string, Mark>
  trust: Record<string, Trust>
  /** "A-room-spot" for every place a detective has looked. */
  searched: Record<string, boolean>
  /** Same keys: locked finds that were opened with a tool. */
  opened: Record<string, boolean>
  cipherSolved: boolean
  safeSolved: boolean
  machineSolved: boolean
  printSolved: boolean
  printTries: number
  strikes: number
  verdict: Verdict
  /** Marks revealed as hints, in order. */
  hints: string[]
}

export interface Player { role: DetRole; name: string; joinedAt: number }
export interface RoomState {
  players: Player[]
  game: GameState | null
  /** chapter index → best stars */
  stars: Record<string, number>
}

const num = (x: unknown, fallback = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : fallback)
const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? { ...(x as Record<string, unknown>) } : {})

/** The database drops empty objects and may be from an older version. */
export function readRoom(raw: unknown): RoomState {
  const r = obj(raw)
  const players = Object.entries(obj(r.players)).flatMap(([key, p]) => {
    const x = obj(p)
    return x.role === 'A' || x.role === 'B'
      ? [{ role: x.role as DetRole, name: typeof x.name === 'string' ? x.name : key, joinedAt: num(x.joinedAt) }] : []
  }).sort((a, b) => a.role.localeCompare(b.role))
  const g = obj(r.game)
  const difficulty = g.difficulty
  const game: GameState | null = g.v === STATE_VERSION && typeof g.seed === 'string'
    && (difficulty === 'easy' || difficulty === 'medium' || difficulty === 'hard') ? {
      v: STATE_VERSION,
      difficulty,
      chapter: num(g.chapter),
      seed: g.seed,
      startedAt: num(g.startedAt),
      marks: obj(g.marks) as Record<string, Mark>,
      trust: obj(g.trust) as Record<string, Trust>,
      searched: obj(g.searched) as Record<string, boolean>,
      opened: obj(g.opened) as Record<string, boolean>,
      cipherSolved: g.cipherSolved === true,
      safeSolved: g.safeSolved === true,
      machineSolved: g.machineSolved === true,
      printSolved: g.printSolved === true,
      printTries: num(g.printTries),
      strikes: num(g.strikes),
      verdict: (['wrong', 'solved', 'cold'] as const).find(v => v === g.verdict) ?? 'none',
      hints: Object.values(obj(g.hints)).filter((h): h is string => typeof h === 'string'),
    } : null
  const stars: Record<string, number> = {}
  for (const [k, v] of Object.entries(obj(r.stars))) if (num(v) > 0) stars[k] = num(v)
  return { players, game, stars }
}

export function newGame(difficulty: Difficulty, chapter: number, seed: string): GameState {
  return {
    v: STATE_VERSION, difficulty, chapter, seed, startedAt: Date.now(),
    marks: {}, trust: {}, searched: {}, opened: {},
    cipherSolved: false, safeSolved: false, machineSolved: false, printSolved: false, printTries: 0,
    strikes: 0, verdict: 'none', hints: [],
  }
}

// ── Deduction grid ─────────────────────────────────────────────────

/** One key per pair of things, whichever way round the grid is shown. */
export function markKey(a: Axis, i: number, b: Axis, j: number): string {
  return AXES.indexOf(a) <= AXES.indexOf(b) ? `${a}-${b}-${i}-${j}` : `${b}-${a}-${j}-${i}`
}

/** The mark shown: a tick rules out the rest of its row and column. */
export function shownMark(marks: Record<string, Mark>, n: number, a: Axis, i: number, b: Axis, j: number): { mark: Mark; auto: boolean } {
  const own = marks[markKey(a, i, b, j)] ?? 0
  if (own) return { mark: own, auto: false }
  for (let k = 0; k < n; k++) {
    if (k !== j && marks[markKey(a, i, b, k)] === 1) return { mark: 2, auto: true }
    if (k !== i && marks[markKey(a, k, b, j)] === 1) return { mark: 2, auto: true }
  }
  return { mark: 0, auto: false }
}

// ── Progress ───────────────────────────────────────────────────────

export const spotKey = (role: DetRole, room: number, spot: number) => `${role}-${room}-${spot}`

const looked = (g: GameState, role: DetRole, at: Spot) => g.searched[spotKey(role, at.room, at.spot)] === true
export const noteFound = (c: CaseData, g: GameState, i: number) => looked(g, c.notes[i].owner, c.notes[i])

/** Can this clue be read in full? Torn clues need both halves. */
export function clueFound(c: CaseData, g: GameState, i: number): boolean {
  const { hiding: h, owner } = c.clues[i]
  switch (h.in) {
    case 'safe': return g.safeSolved
    case 'machine': return g.machineSolved
    case 'torn': return looked(g, 'A', h.A) && looked(g, 'B', h.B)
    case 'room': return h.tool ? g.opened[spotKey(owner as DetRole, h.room, h.spot)] === true : looked(g, owner as DetRole, h)
  }
}

/** Tools either detective has picked up. The bag is shared. */
export const toolsFound = (c: CaseData, g: GameState): ToolId[] => c.tools.filter(t => looked(g, t.owner, t)).map(t => t.id)

/** Everything `role` can find in the rooms, and whether it has been found. */
export function roomProgress(c: CaseData, g: GameState, role: DetRole) {
  const items = [
    ...c.clues.flatMap((b, i) =>
      b.owner === role && b.hiding.in === 'room' ? [{ room: b.hiding.room, found: clueFound(c, g, i) }]
        : b.hiding.in === 'torn' ? [{ room: b.hiding[role].room, found: looked(g, role, b.hiding[role]) }] : []),
    ...c.notes.flatMap((x, i) => x.owner === role ? [{ room: x.room, found: noteFound(c, g, i) }] : []),
    ...c.tools.flatMap(x => x.owner === role ? [{ room: x.room, found: looked(g, role, x) }] : []),
  ]
  return { total: items.length, found: items.filter(x => x.found).length, items }
}

export type LockId = 'lab' | 'chest' | 'witness' | 'machine' | 'accuse'
export function isOpen(c: CaseData, g: GameState, id: LockId): boolean {
  switch (id) {
    case 'lab': case 'chest': return g.cipherSolved
    case 'witness': return g.printSolved
    case 'machine': return g.safeSolved
    case 'accuse': return g.printSolved && g.safeSolved && (g.machineSolved || !c.rules.machine)
  }
}

export function progressOf(c: CaseData, g: GameState): Progress {
  return {
    foundClues: c.clues.flatMap((_, i) => clueFound(c, g, i) ? [i] : []),
    cipherSolved: g.cipherSolved,
    witnessesOpen: g.printSolved,
  }
}

export const starsFor = (g: GameState) => Math.max(1, 3 - g.strikes - (g.hints.length > 1 ? 1 : 0))

/** `accomplice` stays -1 in cases where the killer acted alone. */
export interface Accusation { suspect: number; accomplice: number; weapon: number; motive: number; time: number }
export function accusationRight(c: CaseData, a: Accusation): boolean {
  return a.suspect === c.culprit
    && a.accomplice === c.accomplice
    && c.solution.weapon[a.suspect] === a.weapon
    && c.solution.motive[a.suspect] === a.motive
    && c.solution.time[a.suspect] === a.time
}
