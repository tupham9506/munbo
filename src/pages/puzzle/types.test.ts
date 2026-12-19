import { describe, it, expect } from 'vitest'
import {
  hashString, createRng, generatePuzzles, getJournalEntries,
  isRoomSolved, ROOM_PUZZLES,
} from './types'

const ROOM_ID = 'test-room-42'
const p = generatePuzzles(ROOM_ID)

describe('hashString', () => {
  it('returns consistent positive integer', () => {
    expect(hashString('hello')).toBe(hashString('hello'))
    expect(hashString('hello')).toBeGreaterThan(0)
  })
  it('returns different values for different strings', () => {
    expect(hashString('a')).not.toBe(hashString('b'))
  })
  it('returns 1 for empty string', () => {
    expect(hashString('')).toBe(1)
  })
})

describe('createRng', () => {
  it('is deterministic', () => {
    const a = createRng(42)
    const b = createRng(42)
    for (let i = 0; i < 10; i++) expect(a.next()).toBe(b.next())
  })
  it('nextInt stays in range', () => {
    const rng = createRng(1)
    for (let i = 0; i < 100; i++) {
      const v = rng.nextInt(3, 7)
      expect(v).toBeGreaterThanOrEqual(3)
      expect(v).toBeLessThanOrEqual(7)
    }
  })
  it('shuffle preserves elements', () => {
    const rng = createRng(5)
    const arr = [1, 2, 3, 4, 5]
    const shuffled = rng.shuffle(arr)
    expect(shuffled.sort()).toEqual([1, 2, 3, 4, 5])
  })
  it('pick returns element from array', () => {
    const rng = createRng(10)
    const arr = ['a', 'b', 'c']
    for (let i = 0; i < 20; i++) expect(arr).toContain(rng.pick(arr))
  })
})

describe('generatePuzzles', () => {
  it('is deterministic for same roomId', () => {
    const a = generatePuzzles(ROOM_ID)
    const b = generatePuzzles(ROOM_ID)
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
  it('differs for different roomId', () => {
    const a = generatePuzzles('room-1')
    const b = generatePuzzles('room-2')
    expect(a.room1.starmap.positions).not.toEqual(b.room1.starmap.positions)
  })
})

describe('Room 1 — Starmap', () => {
  const { positions, aClues, bClues } = p.room1.starmap
  it('has 5 positions (one per row, permutation of 0-4)', () => {
    expect(positions).toHaveLength(5)
    expect([...positions].sort()).toEqual([0, 1, 2, 3, 4])
  })
  it('has clues for both players', () => {
    expect(aClues.length).toBeGreaterThanOrEqual(2)
    expect(bClues.length).toBeGreaterThanOrEqual(2)
  })
})

describe('Room 1 — Freq', () => {
  const { values, aClues, bClues } = p.room1.freq
  it('has 4 frequency values in [1,8]', () => {
    expect(values).toHaveLength(4)
    values.forEach(v => { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(8) })
  })
  it('A clues reference sums correctly', () => {
    const sum = aClues.find((c: string) => c.includes('F1 + F3'))
    expect(sum).toContain(String(values[0] + values[2]))
  })
  it('B clues reference sums correctly', () => {
    const sum = bClues.find((c: string) => c.includes('F2 + F4'))
    expect(sum).toContain(String(values[1] + values[3]))
  })
})

describe('Room 2 — Switches', () => {
  const { pattern, aClues, bClues } = p.room2.switches
  it('has 6 boolean switches', () => {
    expect(pattern).toHaveLength(6)
    pattern.forEach(v => expect(typeof v).toBe('boolean'))
  })
  it('clues mention switch count', () => {
    const cnt13 = pattern.slice(0, 3).filter(Boolean).length
    expect(aClues[0]).toContain(String(cnt13))
  })
  it('B clues have correct switch 4-6 count', () => {
    const cnt46 = pattern.slice(3, 6).filter(Boolean).length
    expect(bClues[0]).toContain(String(cnt46))
  })
})

describe('Room 2 — Tank', () => {
  const { levels, aClues, bClues } = p.room2.tank
  it('has 4 levels in [1,9]', () => {
    expect(levels).toHaveLength(4)
    levels.forEach(v => { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(9) })
  })
  it('A clue total is correct', () => {
    const total = levels.reduce((a, b) => a + b, 0)
    expect(aClues[0]).toContain(String(total))
  })
  it('B clue sum is correct', () => {
    expect(bClues[0]).toContain(String(levels[0] + levels[3]))
  })
})

describe('Room 3 — Reactor', () => {
  const { positions, aClues, bClues } = p.room3.reactor
  it('has 4 positions (permutation of 0-3)', () => {
    expect(positions).toHaveLength(4)
    expect([...positions].sort()).toEqual([0, 1, 2, 3])
  })
  it('has clues for both players', () => {
    expect(aClues.length).toBeGreaterThanOrEqual(2)
    expect(bClues.length).toBeGreaterThanOrEqual(2)
  })
})

describe('Room 3 — Wave', () => {
  const { freqs, aClues, bClues } = p.room3.wave
  it('has 4 frequencies in [1,12]', () => {
    expect(freqs).toHaveLength(4)
    freqs.forEach(v => { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(12) })
  })
  it('A sum clue correct', () => {
    expect(aClues[0]).toContain(String(freqs[0] + freqs[2]))
  })
  it('B sum clue correct', () => {
    expect(bClues[0]).toContain(String(freqs[1] + freqs[3]))
  })
})

describe('Room 4 — Coords', () => {
  const { values, aClues, bClues } = p.room4.coords
  it('has 6 values in [1,9]', () => {
    expect(values).toHaveLength(6)
    values.forEach(v => { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(9) })
  })
  it('A X sum clue correct', () => {
    expect(aClues[0]).toContain(String(values[0] + values[2]))
  })
  it('B reveals Y₂', () => {
    expect(bClues[1]).toContain(String(values[3]))
  })
})

describe('Room 4 — Dish', () => {
  const { angles, aClues, bClues } = p.room4.dish
  it('has 3 angles that are multiples of 30', () => {
    expect(angles).toHaveLength(3)
    angles.forEach(a => { expect(a % 30).toBe(0); expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThanOrEqual(330) })
  })
  it('A sum clue correct', () => {
    expect(aClues[0]).toContain(String(angles[0] + angles[1]))
  })
  it('B diff clue correct', () => {
    expect(bClues[0]).toContain(String(angles[1] - angles[2]))
  })
})

describe('Room 5 — Cargo', () => {
  const { weights, bClues } = p.room5.cargo
  it('has 5 distinct weights from [1-9]', () => {
    expect(weights).toHaveLength(5)
    expect(new Set(weights).size).toBe(5)
    weights.forEach(w => { expect(w).toBeGreaterThanOrEqual(1); expect(w).toBeLessThanOrEqual(9) })
  })
  it('B reveals one weight exactly', () => {
    const hasExact = bClues.some((c: string) => /= \d+ kg/.test(c))
    expect(hasExact).toBe(true)
  })
})

describe('Room 5 — Color Lock', () => {
  const { colors, aClues, bClues } = p.room5.colorLock
  const pool = ['Đỏ', 'Cam', 'Vàng', 'Lục', 'Lam', 'Tím']
  it('has 4 colors from pool', () => {
    expect(colors).toHaveLength(4)
    colors.forEach(c => expect(pool).toContain(c))
  })
  it('A reveals Ô 1 and Ô 3', () => {
    expect(aClues[0]).toContain(colors[0])
    expect(aClues[1]).toContain(colors[2])
  })
  it('B reveals Ô 2 and Ô 4', () => {
    expect(bClues[0]).toContain(colors[1])
    expect(bClues[1]).toContain(colors[3])
  })
})

describe('Room 6 — Launch', () => {
  const { code, aClues, bClues } = p.room6.launch
  it('has 6-digit code of digits 1-9', () => {
    expect(code).toHaveLength(6)
    expect(/^[1-9]{6}$/.test(code)).toBe(true)
  })
  it('A first-half sum correct', () => {
    const d = code.split('').map(Number)
    expect(aClues[0]).toContain(String(d[0] + d[1] + d[2]))
  })
  it('B second-half sum correct', () => {
    const d = code.split('').map(Number)
    expect(bClues[0]).toContain(String(d[3] + d[4] + d[5]))
  })
})

describe('Room 6 — Ignition', () => {
  const { symbols, order, aClues, bClues } = p.room6.ignition
  it('has 5 symbols and 5-step order', () => {
    expect(symbols).toHaveLength(5)
    expect(order).toHaveLength(5)
    expect([...order].sort()).toEqual([0, 1, 2, 3, 4])
  })
  it('A reveals steps 1 and 3', () => {
    expect(aClues[0]).toContain(symbols[order[0]])
    expect(aClues[1]).toContain(symbols[order[2]])
  })
  it('B reveals steps 2 and 5', () => {
    expect(bClues[0]).toContain(symbols[order[1]])
    expect(bClues[1]).toContain(symbols[order[4]])
  })
})

describe('Secrets', () => {
  it('generates 10 secrets across rooms 1-5', () => {
    expect(p.secrets).toHaveLength(10)
    const rooms = p.secrets.map(s => s.room)
    expect(rooms.filter(r => r === 1)).toHaveLength(2)
    expect(rooms.filter(r => r === 2)).toHaveLength(2)
    expect(rooms.filter(r => r === 3)).toHaveLength(2)
    expect(rooms.filter(r => r === 4)).toHaveLength(2)
    expect(rooms.filter(r => r === 5)).toHaveLength(2)
  })
  it('each secret has required fields', () => {
    p.secrets.forEach(s => {
      expect(s.id).toBeTruthy()
      expect(s.icon).toBeTruthy()
      expect(s.aText).toBeTruthy()
      expect(s.bText).toBeTruthy()
      expect(s.xPct).toBeGreaterThan(0)
      expect(s.yPct).toBeGreaterThan(0)
    })
  })
  it('secret IDs are unique', () => {
    const ids = p.secrets.map(s => s.id)
    expect(new Set(ids).size).toBe(10)
  })
})

describe('getJournalEntries', () => {
  const emptySecrets: Record<string, Record<string, unknown>> = {}

  it('returns empty for no solved puzzles', () => {
    const entries = getJournalEntries(p, {}, emptySecrets, 'A')
    expect(entries).toHaveLength(0)
  })

  it('returns entries when puzzles solved', () => {
    const solved = { r1_starmap: true, r1_freq: true }
    const entries = getJournalEntries(p, solved, emptySecrets, 'A')
    expect(entries.length).toBeGreaterThan(0)
  })

  it('filters by role', () => {
    const solved = { r1_freq: true }
    const a = getJournalEntries(p, solved, emptySecrets, 'A')
    const b = getJournalEntries(p, solved, emptySecrets, 'B')
    const aPrivate = a.filter(e => e.visibleTo === 'A')
    const bPrivate = b.filter(e => e.visibleTo === 'B')
    expect(aPrivate.length).toBeGreaterThan(0)
    expect(bPrivate.length).toBeGreaterThan(0)
    expect(aPrivate[0].text).not.toBe(bPrivate[0].text)
  })

  it('includes secret entries when found', () => {
    const secretState = { s1_panel: { foundA: true } }
    const entries = getJournalEntries(p, {}, secretState, 'A')
    const secretEntry = entries.find(e => e.text.includes('Bảng mạch'))
    expect(secretEntry).toBeTruthy()
  })

  it('excludes secret entries not found by player', () => {
    const secretState = { s1_panel: { foundA: true } }
    const entries = getJournalEntries(p, {}, secretState, 'B')
    const secretEntry = entries.find(e => e.text.includes('Bảng mạch'))
    expect(secretEntry).toBeUndefined()
  })
})

describe('ROOM_PUZZLES', () => {
  it('has 6 rooms', () => {
    expect(Object.keys(ROOM_PUZZLES)).toHaveLength(6)
  })
  it('each room has 2 puzzles', () => {
    for (let r = 1; r <= 6; r++) {
      expect(ROOM_PUZZLES[r]).toHaveLength(2)
    }
  })
  it('total 12 puzzles', () => {
    const total = Object.values(ROOM_PUZZLES).flat().length
    expect(total).toBe(12)
  })
})

describe('isRoomSolved', () => {
  it('returns false when no puzzles solved', () => {
    expect(isRoomSolved(1, {})).toBe(false)
  })
  it('returns false when only one puzzle solved', () => {
    expect(isRoomSolved(1, { r1_starmap: { solved: true } })).toBe(false)
  })
  it('returns true when both puzzles solved', () => {
    expect(isRoomSolved(1, { r1_starmap: { solved: true }, r1_freq: { solved: true } })).toBe(true)
  })
  it('works for all rooms', () => {
    const allSolved: Record<string, { solved: boolean }> = {}
    Object.values(ROOM_PUZZLES).flat().forEach(id => { allSolved[id] = { solved: true } })
    for (let r = 1; r <= 6; r++) expect(isRoomSolved(r, allSolved)).toBe(true)
  })
})
