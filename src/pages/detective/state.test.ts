import { describe, expect, it } from 'vitest'
import { generateCase } from './case'
import {
  accusationRight, clueFound, isOpen, markKey, newGame, progressOf, readRoom, roomProgress, shownMark, spotKey, starsFor, toolsFound, type Mark,
} from './state'

describe('reading a room from the database', () => {
  it('survives empty, broken and old-version data', () => {
    for (const raw of [null, undefined, 5, 'x', {}, { players: null, game: 7 }, { seed: 'R1', marks: { location: [[0]] }, verdict: 'none' }]) {
      expect(readRoom(raw)).toEqual({ players: [], game: null, stars: {} })
    }
    expect(readRoom({ game: { v: 2, seed: 'a', difficulty: 'easy' } }).game).toBeNull()
  })
  it('restores a game whose empty parts the database dropped', () => {
    const g = newGame('hard', 2, 's')
    const stored = JSON.parse(JSON.stringify(g, (_, v) => (v && typeof v === 'object' && !Object.keys(v).length ? undefined : v)))
    expect(readRoom({ game: stored }).game).toEqual(g)
  })
  it('keeps players from the old version, who had no name field', () => {
    expect(readRoom({ players: { An: { role: 'A', joinedAt: 1 } } }).players).toEqual([{ role: 'A', name: 'An', joinedAt: 1 }])
  })
})

describe('deduction grid', () => {
  it('a mark is the same from both sides', () => {
    expect(markKey('time', 1, 'suspect', 3)).toBe(markKey('suspect', 3, 'time', 1))
  })
  it('a tick rules out its row and column, and undoing it brings them back', () => {
    const key = markKey('suspect', 1, 'time', 2)
    const marks: Record<string, Mark> = { [key]: 1 }
    expect(shownMark(marks, 4, 'suspect', 1, 'time', 0)).toEqual({ mark: 2, auto: true })
    expect(shownMark(marks, 4, 'suspect', 3, 'time', 2)).toEqual({ mark: 2, auto: true })
    expect(shownMark(marks, 4, 'suspect', 3, 'time', 0)).toEqual({ mark: 0, auto: false })
    expect(shownMark(marks, 4, 'time', 2, 'suspect', 0)).toEqual({ mark: 2, auto: true })
    expect(shownMark({}, 4, 'suspect', 1, 'time', 0).mark).toBe(0)
  })
})

describe('progress', () => {
  const alone = generateCase('state', 0, 4)
  const last = generateCase('state', 4, 5)
  it('locks open in order', () => {
    const g = newGame('easy', 0, 'state')
    const open = (c = alone) => (['lab', 'chest', 'witness', 'machine', 'accuse'] as const).filter(id => isOpen(c, g, id))
    expect(open()).toEqual([])
    g.cipherSolved = true
    expect(open()).toEqual(['lab', 'chest'])
    g.printSolved = true
    expect(open()).toEqual(['lab', 'chest', 'witness'])
    g.safeSolved = true
    expect(open()).toEqual(['lab', 'chest', 'witness', 'machine', 'accuse'])
    expect(open(last)).toEqual(['lab', 'chest', 'witness', 'machine'])
    g.machineSolved = true
    expect(open(last)).toContain('accuse')
  })
  it('searching and opening everything finds every clue, and nothing less does', () => {
    for (const c of [alone, last]) {
      const g = newGame('easy', 0, 'state')
      for (const role of ['A', 'B'] as const) {
        expect(roomProgress(c, g, role).found).toBe(0)
        for (let r = 0; r < c.n; r++) for (let s = 0; s < 4; s++) g.searched[spotKey(role, r, s)] = true
      }
      // looking is not enough for locked finds
      const locked = c.clues.flatMap(b => b.hiding.in === 'room' && b.hiding.tool ? [spotKey(b.owner as 'A' | 'B', b.hiding.room, b.hiding.spot)] : [])
      expect(progressOf(c, g).foundClues).toHaveLength(c.clues.filter(b => b.hiding.in === 'torn' || (b.hiding.in === 'room' && !b.hiding.tool)).length)
      expect(toolsFound(c, g)).toHaveLength(locked.length)
      for (const k of locked) g.opened[k] = true
      for (const role of ['A', 'B'] as const) { const p = roomProgress(c, g, role); expect(p.found).toBe(p.total) }
      Object.assign(g, { safeSolved: true, machineSolved: true })
      expect(progressOf(c, g).foundClues).toHaveLength(c.clues.length)
    }
  })
  it('one half of a torn clue is not a clue', () => {
    const g = newGame('easy', 0, 'state')
    const i = alone.clues.findIndex(b => b.hiding.in === 'torn')
    const h = alone.clues[i].hiding
    if (h.in !== 'torn') throw new Error('no torn clue')
    g.searched[spotKey('A', h.A.room, h.A.spot)] = true
    expect(clueFound(alone, g, i)).toBe(false)
    g.searched[spotKey('B', h.B.room, h.B.spot)] = true
    expect(clueFound(alone, g, i)).toBe(true)
  })
  it('only the full truth convicts', () => {
    for (const c of [alone, last]) {
      const u = c.culprit, s = c.solution
      const right = { suspect: u, accomplice: c.accomplice, weapon: s.weapon[u], motive: s.motive[u], time: s.time[u] }
      expect(accusationRight(c, right)).toBe(true)
      for (const k of ['suspect', 'accomplice', 'weapon', 'motive', 'time'] as const) expect(accusationRight(c, { ...right, [k]: (right[k] + 1) % c.n })).toBe(false)
    }
  })
  it('stars drop with mistakes but never below one', () => {
    const g = newGame('easy', 0, 's')
    expect(starsFor(g)).toBe(3)
    expect(starsFor({ ...g, strikes: 2, hints: ['a', 'b', 'c'] })).toBe(1)
  })
})
