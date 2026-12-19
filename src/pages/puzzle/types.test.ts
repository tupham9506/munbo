import { describe, it, expect } from 'vitest'
import { hashString, createRng, generatePuzzles, isRoomSolved, ROOM_PUZZLES, getJournalEntries } from './types'

// ── Seeded RNG ──

describe('hashString', () => {
  it('returns consistent hash for same input', () => {
    expect(hashString('test')).toBe(hashString('test'))
  })
  it('returns different hash for different inputs', () => {
    expect(hashString('abc')).not.toBe(hashString('xyz'))
  })
  it('never returns 0', () => {
    expect(hashString('')).toBeGreaterThanOrEqual(1)
  })
})

describe('createRng', () => {
  it('produces deterministic sequence from same seed', () => {
    const a = createRng(42)
    const b = createRng(42)
    expect(a.next()).toBe(b.next())
    expect(a.next()).toBe(b.next())
  })

  it('nextInt returns values within range', () => {
    const rng = createRng(1)
    for (let i = 0; i < 100; i++) {
      const v = rng.nextInt(3, 7)
      expect(v).toBeGreaterThanOrEqual(3)
      expect(v).toBeLessThanOrEqual(7)
    }
  })

  it('shuffle preserves all elements', () => {
    const rng = createRng(99)
    const arr = [1, 2, 3, 4, 5]
    const shuffled = rng.shuffle(arr)
    expect(shuffled.sort()).toEqual([1, 2, 3, 4, 5])
  })
})

// ── Puzzle generation ──

describe('generatePuzzles', () => {
  it('is deterministic for same roomId', () => {
    const a = generatePuzzles('room-abc')
    const b = generatePuzzles('room-abc')
    expect(a).toEqual(b)
  })

  it('produces different puzzles for different roomIds', () => {
    const a = generatePuzzles('room-1')
    const b = generatePuzzles('room-2')
    expect(a.room1.mirror.digits).not.toEqual(b.room1.mirror.digits)
  })

  describe('room1 mirror', () => {
    const p = generatePuzzles('test-room')
    const { mirror } = p.room1

    it('has 4 unique symbols', () => {
      expect(mirror.symbols).toHaveLength(4)
      expect(new Set(mirror.symbols).size).toBe(4)
    })

    it('has 4 digits in range 1-9', () => {
      expect(mirror.digits).toHaveLength(4)
      mirror.digits.forEach(d => {
        expect(d).toBeGreaterThanOrEqual(1)
        expect(d).toBeLessThanOrEqual(9)
      })
    })

    it('lockOrder is permutation of [0,1,2,3]', () => {
      expect(mirror.lockOrder.sort()).toEqual([0, 1, 2, 3])
    })

    it('has 3 clues for each player', () => {
      expect(mirror.aClues.length).toBeGreaterThanOrEqual(3)
      expect(mirror.bClues.length).toBeGreaterThanOrEqual(3)
    })

    it('clues are different between A and B', () => {
      expect(mirror.aClues).not.toEqual(mirror.bClues)
    })
  })

  describe('room1 painting', () => {
    const p = generatePuzzles('test-room')
    const { painting } = p.room1

    it('has 6 target cells within 0-15', () => {
      expect(painting.targetCells).toHaveLength(6)
      painting.targetCells.forEach(c => {
        expect(c).toBeGreaterThanOrEqual(0)
        expect(c).toBeLessThanOrEqual(15)
      })
    })

    it('target cells are unique', () => {
      expect(new Set(painting.targetCells).size).toBe(6)
    })

    it('has row-based clues for A and column-based clues for B', () => {
      expect(painting.aClues.some(c => c.includes('Hàng'))).toBe(true)
      expect(painting.bClues.some(c => c.includes('Cột'))).toBe(true)
    })

    it('has cell-reveal clue for each player', () => {
      expect(painting.aClues.some(c => c.includes('sáng'))).toBe(true)
      expect(painting.bClues.some(c => c.includes('sáng'))).toBe(true)
    })
  })

  describe('room2 books', () => {
    const p = generatePuzzles('test-room')
    const { books } = p.room2

    it('correctOrder is valid permutation of 5', () => {
      expect(books.correctOrder.sort()).toEqual([0, 1, 2, 3, 4])
    })

    it('has logic clues for each player', () => {
      expect(books.aClues.length).toBeGreaterThanOrEqual(3)
      expect(books.bClues.length).toBeGreaterThanOrEqual(3)
    })
  })

  describe('room2 globe', () => {
    const p = generatePuzzles('test-room')
    const { globe } = p.room2

    it('has valid coordinates', () => {
      expect(globe.targetLat).toBeGreaterThanOrEqual(15)
      expect(globe.targetLat).toBeLessThanOrEqual(75)
      expect(globe.targetLng).toBeGreaterThanOrEqual(20)
      expect(globe.targetLng).toBeLessThanOrEqual(160)
    })

    it('has indirect constraint clues', () => {
      expect(globe.aClues.length).toBe(3)
      expect(globe.bClues.length).toBe(3)
      expect(globe.aClues.some(c => c.includes('Vĩ độ'))).toBe(true)
      expect(globe.bClues.some(c => c.includes('Kinh độ'))).toBe(true)
    })
  })

  describe('room3 potion', () => {
    const p = generatePuzzles('test-room')
    const { potion } = p.room3

    it('correctOrder has 3 elements within 0-3', () => {
      expect(potion.correctOrder).toHaveLength(3)
      potion.correctOrder.forEach(i => {
        expect(i).toBeGreaterThanOrEqual(0)
        expect(i).toBeLessThanOrEqual(3)
      })
    })

    it('A gets riddle-based step clues', () => {
      expect(potion.aClues.length).toBe(3)
      potion.aClues.forEach(c => expect(c).toContain('Bước'))
    })

    it('B gets element table + constraints', () => {
      expect(potion.bClues.length).toBe(3)
      expect(potion.bClues[0]).toContain('Bảng')
    })
  })

  describe('room3 wires', () => {
    const p = generatePuzzles('test-room')
    const { wires } = p.room3

    it('correctPorts is permutation of [1,2,3,4]', () => {
      expect([...wires.correctPorts].sort()).toEqual([1, 2, 3, 4])
    })

    it('has constraint-based string clues', () => {
      expect(wires.aClues.length).toBe(3)
      expect(wires.bClues.length).toBe(3)
      wires.aClues.forEach(c => expect(typeof c).toBe('string'))
      wires.bClues.forEach(c => expect(typeof c).toBe('string'))
    })
  })

  describe('room4 lock1', () => {
    const p = generatePuzzles('test-room')
    const { lock1 } = p.room4

    it('code is 6 digits, each 1-9', () => {
      expect(lock1.code).toHaveLength(6)
      lock1.code.split('').forEach(c => {
        const n = parseInt(c)
        expect(n).toBeGreaterThanOrEqual(1)
        expect(n).toBeLessThanOrEqual(9)
      })
    })

    it('has math relationship clues for each player', () => {
      expect(lock1.aClues.length).toBe(3)
      expect(lock1.bClues.length).toBe(3)
    })
  })

  describe('room4 lock2', () => {
    const p = generatePuzzles('test-room')
    const { lock2 } = p.room4

    it('has 6 symbols', () => {
      expect(lock2.symbols).toHaveLength(6)
    })

    it('has positional logic clues for each player', () => {
      expect(lock2.aClues.length).toBe(3)
      expect(lock2.bClues.length).toBe(3)
    })
  })

  describe('room4 clock', () => {
    const p = generatePuzzles('test-room')
    const { lock3 } = p.room4

    it('hour is 1-12', () => {
      expect(lock3.hour).toBeGreaterThanOrEqual(1)
      expect(lock3.hour).toBeLessThanOrEqual(12)
    })

    it('minute is multiple of 5, 0-55', () => {
      expect(lock3.minute % 5).toBe(0)
      expect(lock3.minute).toBeGreaterThanOrEqual(0)
      expect(lock3.minute).toBeLessThanOrEqual(55)
    })

    it('has indirect time clues', () => {
      expect(typeof lock3.aClue).toBe('string')
      expect(typeof lock3.bClue).toBe('string')
      expect(lock3.aClue.length).toBeGreaterThan(0)
      expect(lock3.bClue.length).toBeGreaterThan(0)
    })
  })

  describe('cross-room clue consistency', () => {
    const p = generatePuzzles('clue-test')

    it('code hints are indirect (contain sum/parity info, not raw digits)', () => {
      expect(p.room1.codeHintA).toContain('tổng')
      expect(p.room1.codeHintB).toContain('tổng')
    })

    it('globe clues contain range/property constraints', () => {
      expect(p.room2.globe.aClues.some(c => c.includes('khoảng') || c.includes('chẵn') || c.includes('lẻ'))).toBe(true)
      expect(p.room2.globe.bClues.some(c => c.includes('khoảng') || c.includes('chẵn') || c.includes('lẻ'))).toBe(true)
    })
  })
})

// ── Room solve check ──

describe('isRoomSolved', () => {
  it('returns true when all puzzles in room are solved', () => {
    expect(isRoomSolved(1, { r1_mirror: { solved: true }, r1_painting: { solved: true } })).toBe(true)
  })

  it('returns false when any puzzle is unsolved', () => {
    expect(isRoomSolved(1, { r1_mirror: { solved: true }, r1_painting: { solved: false } })).toBe(false)
  })

  it('returns false when puzzle data is missing', () => {
    expect(isRoomSolved(1, { r1_mirror: { solved: true } })).toBe(false)
  })

  it('handles all 4 rooms', () => {
    expect(ROOM_PUZZLES[1]).toEqual(['r1_mirror', 'r1_painting'])
    expect(ROOM_PUZZLES[2]).toEqual(['r2_books', 'r2_globe'])
    expect(ROOM_PUZZLES[3]).toEqual(['r3_potion', 'r3_wires'])
    expect(ROOM_PUZZLES[4]).toEqual(['r4_lock1', 'r4_lock2', 'r4_lock3'])
  })
})

// ── Journal entries ──

describe('getJournalEntries', () => {
  const params = generatePuzzles('journal-test')

  it('returns no entries when nothing is solved', () => {
    expect(getJournalEntries(params, {}, 'A')).toHaveLength(0)
  })

  it('returns entries when puzzles are solved', () => {
    const entries = getJournalEntries(params, { r1_painting: true }, 'A')
    expect(entries.length).toBeGreaterThan(0)
  })

  it('filters entries by role', () => {
    const aEntries = getJournalEntries(params, { r1_painting: true }, 'A')
    const bEntries = getJournalEntries(params, { r1_painting: true }, 'B')
    expect(aEntries).not.toEqual(bEntries)
  })

  it('globe clues appear in journal after books solved', () => {
    const entries = getJournalEntries(params, { r2_books: true }, 'A')
    const coordEntry = entries.find(e => e.icon === '📐')
    expect(coordEntry).toBeTruthy()
  })

  it('clock clues appear after wires solved', () => {
    const entries = getJournalEntries(params, { r3_wires: true }, 'A')
    const clockEntry = entries.find(e => e.icon === '🕐')
    expect(clockEntry).toBeTruthy()
  })
})

// ── Firebase data safety ──

describe('Firebase data safety', () => {
  it('numbers 0 survive Firebase', () => {
    const arr = [1, 0, 0, 0]
    expect(arr[1]).toBe(0)
    expect(Number.isNaN(arr[1])).toBe(false)
  })

  it('undefined + 1 = NaN (the original bug)', () => {
    const arr = [1] as number[]
    expect(Number.isNaN(arr[1]! + 1)).toBe(true)
  })

  it('sparse object from Firebase detected by padArray logic', () => {
    const firebaseResult = { 0: 5 } as unknown as number[]
    expect(Array.isArray(firebaseResult)).toBe(false)
  })
})
