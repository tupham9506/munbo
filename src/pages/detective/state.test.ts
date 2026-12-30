import { describe, expect, it } from 'vitest'
import { generateCase } from './case'
import { accusationRight, isOpen, markKey, newGame, readRoom, roomProgress, shownMark, spotKey, starsFor, type Mark } from './state'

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
  const c = generateCase('state', 0, 4)
  it('locks open in order', () => {
    const g = newGame('easy', 0, 'state')
    const open = () => (['lab', 'chest', 'witness', 'accuse'] as const).filter(id => isOpen(g, id))
    expect(open()).toEqual([])
    g.cipherSolved = true
    expect(open()).toEqual(['lab', 'chest'])
    g.printSolved = true
    expect(open()).toEqual(['lab', 'chest', 'witness'])
    g.safeSolved = true
    expect(open()).toEqual(['lab', 'chest', 'witness', 'accuse'])
  })
  it('searching every spot finds everything', () => {
    const g = newGame('easy', 0, 'state')
    for (const role of ['A', 'B'] as const) {
      expect(roomProgress(c, g, role).found).toBe(0)
      for (let r = 0; r < c.n; r++) for (let s = 0; s < 4; s++) g.searched[spotKey(role, r, s)] = true
      const p = roomProgress(c, g, role)
      expect(p.found).toBe(p.total)
    }
  })
  it('only the full truth convicts', () => {
    const u = c.culprit, s = c.solution
    const right = { suspect: u, weapon: s.weapon[u], motive: s.motive[u], time: s.time[u] }
    expect(accusationRight(c, right)).toBe(true)
    for (const k of ['suspect', 'weapon', 'motive', 'time'] as const) expect(accusationRight(c, { ...right, [k]: (right[k] + 1) % c.n })).toBe(false)
  })
  it('stars drop with mistakes but never below one', () => {
    const g = newGame('easy', 0, 's')
    expect(starsFor(g)).toBe(3)
    expect(starsFor({ ...g, strikes: 2, hints: ['a', 'b', 'c'] })).toBe(1)
  })
})
