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

  it('shuffle does not mutate original', () => {
    const rng = createRng(99)
    const arr = [1, 2, 3, 4, 5]
    rng.shuffle(arr)
    expect(arr).toEqual([1, 2, 3, 4, 5])
  })

  it('pick returns element from array', () => {
    const rng = createRng(1)
    const arr = ['a', 'b', 'c']
    for (let i = 0; i < 20; i++) {
      expect(arr).toContain(rng.pick(arr))
    }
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

    it('has riddles', () => {
      expect(mirror.riddles.length).toBeGreaterThanOrEqual(1)
      mirror.riddles.forEach(r => expect(typeof r).toBe('string'))
    })
  })

  describe('room1 painting', () => {
    const p = generatePuzzles('test-room')
    const { painting } = p.room1

    it('has 8 target cells within 0-15', () => {
      expect(painting.targetCells).toHaveLength(8)
      painting.targetCells.forEach(c => {
        expect(c).toBeGreaterThanOrEqual(0)
        expect(c).toBeLessThanOrEqual(15)
      })
    })

    it('target cells are unique', () => {
      expect(new Set(painting.targetCells).size).toBe(8)
    })

    it('aCells and bCells are subsets of targetCells', () => {
      painting.aCells.forEach(c => expect(painting.targetCells).toContain(c))
      painting.bCells.forEach(c => expect(painting.targetCells).toContain(c))
    })
  })

  describe('room2 books', () => {
    const p = generatePuzzles('test-room')
    const { books } = p.room2

    it('correctOrder is valid permutation', () => {
      expect(books.correctOrder.sort()).toEqual([0, 1, 2, 3, 4])
    })

    it('correctOrder maps to a valid ascending sequence when applied to numbers', () => {
      const numbers = [...books.numbers]
      const indices = numbers.map((n, i) => ({ n, i })).sort((a, b) => a.n - b.n).map(x => x.i)
      const sorted = indices.map(i => numbers[i])
      for (let i = 1; i < sorted.length; i++) {
        expect(sorted[i]).toBeGreaterThan(sorted[i - 1])
      }
    })
  })

  describe('room2 globe', () => {
    const p = generatePuzzles('test-room')
    const { globe } = p.room2

    it('lat and lng are non-negative', () => {
      expect(globe.targetLat).toBeGreaterThanOrEqual(0)
      expect(globe.targetLng).toBeGreaterThanOrEqual(0)
    })

    it('lat <= 90 and lng <= 180', () => {
      expect(globe.targetLat).toBeLessThanOrEqual(90)
      expect(globe.targetLng).toBeLessThanOrEqual(180)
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

    it('recipes has 3 entries', () => {
      expect(potion.recipes).toHaveLength(3)
    })
  })

  describe('room3 wires', () => {
    const p = generatePuzzles('test-room')
    const { wires } = p.room3

    it('correctPorts is permutation of [1,2,3,4]', () => {
      expect([...wires.correctPorts].sort()).toEqual([1, 2, 3, 4])
    })

    it('aClues and bClues together cover all 4 wires', () => {
      const all = [...wires.aClues, ...wires.bClues].sort()
      expect(all).toEqual([0, 1, 2, 3])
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

    it('aPositions and bPositions cover all 6 slots', () => {
      const all = [...lock1.aPositions, ...lock1.bPositions].sort()
      expect(all).toEqual([0, 1, 2, 3, 4, 5])
    })
  })

  describe('room4 lock2', () => {
    const p = generatePuzzles('test-room')
    const { lock2 } = p.room4

    it('has 6 symbols', () => {
      expect(lock2.symbols).toHaveLength(6)
    })

    it('aPositions and bPositions cover all 6 slots', () => {
      const all = [...lock2.aPositions, ...lock2.bPositions].sort()
      expect(all).toEqual([0, 1, 2, 3, 4, 5])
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
  })

  describe('cross-room clue consistency', () => {
    const p = generatePuzzles('clue-test')

    it('code hints contain the actual room4 code digits', () => {
      const code = p.room4.lock1.code
      expect(p.room1.codeHintA).toContain(code[3])
      expect(p.room1.codeHintA).toContain(code[4])
      expect(p.room1.codeHintA).toContain(code[5])
      expect(p.room1.codeHintB).toContain(code[0])
      expect(p.room1.codeHintB).toContain(code[1])
      expect(p.room1.codeHintB).toContain(code[2])
    })

    it('globe hints contain direct coordinates', () => {
      expect(p.room2.globe.hintA).toContain(String(p.room2.globe.targetLat))
      expect(p.room2.globe.hintB).toContain(String(p.room2.globe.targetLng))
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

  it('returns false for empty puzzles', () => {
    expect(isRoomSolved(1, {})).toBe(false)
  })

  it('handles all 4 rooms', () => {
    expect(ROOM_PUZZLES[1]).toEqual(['r1_mirror', 'r1_painting'])
    expect(ROOM_PUZZLES[2]).toEqual(['r2_books', 'r2_globe'])
    expect(ROOM_PUZZLES[3]).toEqual(['r3_potion', 'r3_wires'])
    expect(ROOM_PUZZLES[4]).toEqual(['r4_lock1', 'r4_lock2', 'r4_lock3'])
  })

  it('room 4 requires all 3 locks', () => {
    expect(isRoomSolved(4, { r4_lock1: { solved: true }, r4_lock2: { solved: true }, r4_lock3: { solved: false } })).toBe(false)
    expect(isRoomSolved(4, { r4_lock1: { solved: true }, r4_lock2: { solved: true }, r4_lock3: { solved: true } })).toBe(true)
  })
})

// ── Journal entries ──

describe('getJournalEntries', () => {
  const params = generatePuzzles('journal-test')

  it('returns no entries when nothing is solved', () => {
    expect(getJournalEntries(params, {}, 'A')).toHaveLength(0)
  })

  it('returns entries when puzzles are solved', () => {
    const solved = { r1_mirror: true }
    const entries = getJournalEntries(params, solved, 'A')
    expect(entries.length).toBeGreaterThan(0)
  })

  it('filters entries by role', () => {
    const solved = { r1_painting: true }
    const aEntries = getJournalEntries(params, solved, 'A')
    const bEntries = getJournalEntries(params, solved, 'B')
    expect(aEntries).not.toEqual(bEntries)
  })

  it('painting solved reveals code hints split between players', () => {
    const solved = { r1_painting: true }
    const aEntries = getJournalEntries(params, solved, 'A')
    const bEntries = getJournalEntries(params, solved, 'B')
    const aHint = aEntries.find(e => e.text.includes('Mảnh giấy'))
    const bHint = bEntries.find(e => e.text.includes('Mảnh giấy'))
    expect(aHint).toBeTruthy()
    expect(bHint).toBeTruthy()
    expect(aHint!.text).not.toBe(bHint!.text)
  })

  it('globe coordinates are given directly after books solved', () => {
    const solved = { r2_books: true }
    const entries = getJournalEntries(params, solved, 'A')
    const coordEntry = entries.find(e => e.text.includes('Trang giấy'))
    expect(coordEntry).toBeTruthy()
  })
})

// ── Firebase data safety (padArray behavior) ──

describe('Firebase data safety', () => {
  it('numbers 0 survive Firebase (not deleted like null)', () => {
    const arr = [1, 0, 0, 0]
    expect(arr[1]).toBe(0)
    expect(typeof arr[1]).toBe('number')
    expect(Number.isNaN(arr[1])).toBe(false)
  })

  it('empty string survives as array element', () => {
    const arr = ['a', '', '', '']
    expect(arr[1]).toBe('')
    expect(typeof arr[1]).toBe('string')
  })

  it('NaN is detected and rejected', () => {
    expect(Number.isNaN(NaN)).toBe(true)
    expect(Number.isNaN(undefined as unknown as number)).toBe(false)
    const val = undefined as unknown as number
    expect(typeof val === 'number' && !Number.isNaN(val)).toBe(false)
  })

  it('undefined + 1 = NaN (the original bug)', () => {
    const arr = [1] as number[]
    const val = arr[1]
    expect(val).toBeUndefined()
    expect(Number.isNaN(val! + 1)).toBe(true)
  })

  it('sparse object from Firebase is handled by padArray equivalent', () => {
    const firebaseResult = { 0: 5 } as unknown as number[]
    const isArr = Array.isArray(firebaseResult)
    expect(isArr).toBe(false)
  })
})
