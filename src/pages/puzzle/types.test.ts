import { describe, it, expect } from 'vitest'
import {
  hashString, createRng, generatePuzzles, getJournalEntries,
  isRoomSolved, ROOM_PUZZLES,
  rotatePipe, canMoveMaze, evaluateGuess,
  HO_TOTAL, HO_TARGETS, SIMON_STEPS, SIMON_BUTTONS,
  LO_SIZE, LO_TOTAL, PAIR_COUNT, PIPE_SIZE, PIPE_TOTAL,
  MASTER_SLOTS, MASTER_SYM_COUNT, MAZE_SIZE, MAZE_TOTAL,
  CIPHER_CODE_LEN, CIPHER_TOTAL_SYMS,
  DIFF_TOTAL, DIFF_COUNT,
  PATTERN_TOTAL, PATTERN_COLOR_COUNT,
  ORDER_COUNT, IGNITION_DIGITS,
  CHEM_ELEMENTS, CHEM_COMPOUNDS, CHEM_GRID_TOTAL,
  WIRE_COUNT, GRAV_TOTAL, GRAV_OBJECTS,
  CLOCK_COUNT, CLOCK_POSITIONS,
} from './types'

const TEST_IDS = ['test-room-42', 'abc', 'xyz-999', '', 'a', 'long-room-id-with-many-chars-12345']
const ALL_PUZZLES = TEST_IDS.map(id => ({ id, p: generatePuzzles(id) }))

// ═══════════════════════════════════
//  Utilities
// ═══════════════════════════════════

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
    const a = createRng(42), b = createRng(42)
    for (let i = 0; i < 10; i++) expect(a.next()).toBe(b.next())
  })
  it('nextInt stays in range', () => {
    const rng = createRng(1)
    for (let i = 0; i < 200; i++) {
      const v = rng.nextInt(3, 7)
      expect(v).toBeGreaterThanOrEqual(3)
      expect(v).toBeLessThanOrEqual(7)
    }
  })
  it('shuffle preserves elements', () => {
    const rng = createRng(5)
    expect(rng.shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5])
  })
  it('pick returns element from array', () => {
    const rng = createRng(10)
    const arr = ['a', 'b', 'c']
    for (let i = 0; i < 20; i++) expect(arr).toContain(rng.pick(arr))
  })
  it('produces no NaN', () => {
    const rng = createRng(0)
    for (let i = 0; i < 100; i++) {
      expect(Number.isNaN(rng.next())).toBe(false)
    }
  })
})

// ═══════════════════════════════════
//  Determinism + no NaN
// ═══════════════════════════════════

describe('generatePuzzles', () => {
  it('is deterministic', () => {
    expect(JSON.stringify(generatePuzzles('x'))).toBe(JSON.stringify(generatePuzzles('x')))
  })
  it('differs for different roomId', () => {
    expect(JSON.stringify(generatePuzzles('a'))).not.toBe(JSON.stringify(generatePuzzles('b')))
  })
  it('no NaN or undefined in any generated data', () => {
    for (const { p } of ALL_PUZZLES) {
      const json = JSON.stringify(p)
      expect(json).not.toContain('NaN')
      const check = (arr: unknown[]) => arr.forEach(v => {
        if (typeof v === 'number') {
          expect(Number.isNaN(v)).toBe(false)
          expect(Number.isFinite(v)).toBe(true)
        }
      })
      check(p.room1.starmap.grid)
      check(p.room1.starmap.targets)
      check(p.room1.freq.sequence)
      check(p.room2.switches.initial)
      check(p.room2.switches.solution)
      check(p.room2.tank.matches)
      check(p.room3.reactor.tiles)
      check(p.room3.reactor.scramble)
      check(p.room3.reactor.pathCells)
      check(p.room3.wave.code)
      check(p.room4.coords.hWalls)
      check(p.room4.coords.vWalls)
      check(p.room4.dish.answer)
      check(p.room5.cargo.diffs)
      check(p.room5.colorLock.target)
      check(p.room5.colorLock.aVisible)
      check(p.room5.colorLock.bVisible)
      check(p.room6.launch.correct)
    }
  })
})

// ═══════════════════════════════════
//  Room 1A — Hidden Object
// ═══════════════════════════════════

describe('Room 1A — Hidden Object', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { grid, targets, aClues, bClues } = p.room1.starmap
      it(`grid has ${HO_TOTAL} items`, () => expect(grid).toHaveLength(HO_TOTAL))
      it(`has ${HO_TARGETS} targets`, () => expect(targets).toHaveLength(HO_TARGETS))
      it('targets are valid unique indices', () => {
        targets.forEach(t => { expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThan(HO_TOTAL) })
        expect(new Set(targets).size).toBe(HO_TARGETS)
      })
      it('clues are non-empty strings', () => {
        for (const c of [...aClues, ...bClues]) {
          expect(typeof c).toBe('string')
          expect(c.length).toBeGreaterThan(0)
        }
        expect(aClues.length).toBeGreaterThanOrEqual(3)
        expect(bClues.length).toBeGreaterThanOrEqual(3)
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 1B — Simon Says
// ═══════════════════════════════════

describe('Room 1B — Simon Says', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { sequence, aClues, bClues } = p.room1.freq
      it(`sequence has ${SIMON_STEPS} steps`, () => expect(sequence).toHaveLength(SIMON_STEPS))
      it(`each step in 0-${SIMON_BUTTONS - 1}`, () => {
        sequence.forEach(s => { expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThan(SIMON_BUTTONS) })
      })
      it('A+B clues cover steps + stats', () => {
        expect(aClues.length).toBeGreaterThanOrEqual(SIMON_STEPS / 2)
        expect(bClues.length).toBeGreaterThanOrEqual(SIMON_STEPS / 2)
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 2A — Lights Out
// ═══════════════════════════════════

describe('Room 2A — Lights Out', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { initial, solution } = p.room2.switches
      it(`initial has ${LO_TOTAL} cells of 0/1`, () => {
        expect(initial).toHaveLength(LO_TOTAL)
        initial.forEach(c => expect([0, 1]).toContain(c))
      })
      it('solution has 5-7 moves', () => {
        expect(solution.length).toBeGreaterThanOrEqual(5)
        expect(solution.length).toBeLessThanOrEqual(7)
      })
      it('solution indices are valid', () => {
        solution.forEach(s => { expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThan(LO_TOTAL) })
      })
      it('applying solution clears all cells', () => {
        const cells = [...initial]
        for (const idx of solution) {
          cells[idx] ^= 1
          const r = Math.floor(idx / LO_SIZE), c = idx % LO_SIZE
          if (r > 0) cells[idx - LO_SIZE] ^= 1
          if (r < LO_SIZE - 1) cells[idx + LO_SIZE] ^= 1
          if (c > 0) cells[idx - 1] ^= 1
          if (c < LO_SIZE - 1) cells[idx + 1] ^= 1
        }
        expect(cells.every(c => c === 0)).toBe(true)
      })
      it('initial is not already solved', () => expect(initial.some(c => c !== 0)).toBe(true))
      it('row/column count clues match the FULL solution (not just one half)', () => {
        const { aClues, bClues } = p.room2.switches
        for (const c of aClues) {
          const m = c.match(/Hàng (\d+) có (\d+) ô cần bấm/)
          if (m) {
            const row = Number(m[1]) - 1
            const actual = solution.filter(s => Math.floor(s / LO_SIZE) === row).length
            expect(actual).toBe(Number(m[2]))
          }
        }
        for (const c of bClues) {
          const m = c.match(/Cột (\d+) có (\d+) ô cần bấm/)
          if (m) {
            const col = Number(m[1]) - 1
            const actual = solution.filter(s => s % LO_SIZE === col).length
            expect(actual).toBe(Number(m[2]))
          }
        }
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 2B — Match Pairs
// ═══════════════════════════════════

describe('Room 2B — Match Pairs', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { left, right, matches } = p.room2.tank
      it(`has ${PAIR_COUNT} items each side`, () => {
        expect(left).toHaveLength(PAIR_COUNT)
        expect(right).toHaveLength(PAIR_COUNT)
        expect(matches).toHaveLength(PAIR_COUNT)
      })
      it('matches is a permutation', () => {
        expect([...matches].sort()).toEqual(Array.from({ length: PAIR_COUNT }, (_, i) => i))
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 3A — Pipes
// ═══════════════════════════════════

describe('Room 3A — Pipes', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { tiles, scramble, pathCells } = p.room3.reactor
      it(`has ${PIPE_TOTAL} tiles`, () => expect(tiles).toHaveLength(PIPE_TOTAL))
      it(`has ${PIPE_TOTAL} scramble values 1-3`, () => {
        expect(scramble).toHaveLength(PIPE_TOTAL)
        scramble.forEach(s => { expect(s).toBeGreaterThanOrEqual(1); expect(s).toBeLessThanOrEqual(3) })
      })
      it('tiles are valid pipe masks 0-15', () => tiles.forEach(t => { expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThanOrEqual(15) }))
      it('path is at least PIPE_SIZE long', () => expect(pathCells.length).toBeGreaterThanOrEqual(PIPE_SIZE))
      it('path cells are unique valid indices', () => {
        pathCells.forEach(c => { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThan(PIPE_TOTAL) })
        expect(new Set(pathCells).size).toBe(pathCells.length)
      })
      it('consecutive path cells are adjacent', () => {
        for (let i = 1; i < pathCells.length; i++) {
          const diff = Math.abs(pathCells[i] - pathCells[i - 1])
          expect([1, PIPE_SIZE]).toContain(diff)
        }
      })
      it('path cell tiles have connections > 0', () => {
        pathCells.forEach(c => expect(tiles[c]).toBeGreaterThan(0))
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 3B — Mastermind
// ═══════════════════════════════════

describe('Room 3B — Mastermind', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { code } = p.room3.wave
      it(`code has ${MASTER_SLOTS} elements in 0-${MASTER_SYM_COUNT - 1}`, () => {
        expect(code).toHaveLength(MASTER_SLOTS)
        code.forEach(c => { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThan(MASTER_SYM_COUNT) })
      })
      it('correct guess gives full exact match', () => {
        const [exact, color] = evaluateGuess(code, code)
        expect(exact).toBe(MASTER_SLOTS)
        expect(color).toBe(0)
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 4A — Maze
// ═══════════════════════════════════

describe('Room 4A — Maze', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { hWalls, vWalls } = p.room4.coords
      it('wall arrays have correct sizes', () => {
        expect(hWalls).toHaveLength((MAZE_SIZE - 1) * MAZE_SIZE)
        expect(vWalls).toHaveLength(MAZE_SIZE * (MAZE_SIZE - 1))
      })
      it('all walls are 0 or 1', () => {
        hWalls.forEach(w => expect([0, 1]).toContain(w))
        vWalls.forEach(w => expect([0, 1]).toContain(w))
      })
      it('maze is solvable: path from 0 to end', () => {
        const goal = MAZE_TOTAL - 1
        const visited = new Set<number>()
        const queue = [0]
        visited.add(0)
        while (queue.length > 0) {
          const pos = queue.shift()!
          if (pos === goal) break
          for (const dir of ['up', 'down', 'left', 'right'] as const) {
            const [ok, next] = canMoveMaze(pos, dir, hWalls, vWalls, MAZE_SIZE)
            if (ok && !visited.has(next)) { visited.add(next); queue.push(next) }
          }
        }
        expect(visited.has(goal)).toBe(true)
      })
      it('all cells reachable (perfect maze)', () => {
        const visited = new Set<number>()
        const queue = [0]
        visited.add(0)
        while (queue.length > 0) {
          const pos = queue.shift()!
          for (const dir of ['up', 'down', 'left', 'right'] as const) {
            const [ok, next] = canMoveMaze(pos, dir, hWalls, vWalls, MAZE_SIZE)
            if (ok && !visited.has(next)) { visited.add(next); queue.push(next) }
          }
        }
        expect(visited.size).toBe(MAZE_TOTAL)
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 4B — Cipher
// ═══════════════════════════════════

describe('Room 4B — Cipher', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { codeSyms, answer, aClues, bClues } = p.room4.dish
      it(`has ${CIPHER_CODE_LEN} code symbols`, () => expect(codeSyms).toHaveLength(CIPHER_CODE_LEN))
      it(`has ${CIPHER_CODE_LEN} answer indices 0-${CIPHER_TOTAL_SYMS - 1}`, () => {
        expect(answer).toHaveLength(CIPHER_CODE_LEN)
        answer.forEach(a => { expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThan(CIPHER_TOTAL_SYMS) })
      })
      it('clues cover exactly the symbols used in the code (no distractors)', () => {
        const clueSyms = [...aClues, ...bClues].map(c => c.split(' = ')[0])
        expect(clueSyms.length).toBe(codeSyms.length)
        for (const sym of codeSyms) expect(clueSyms).toContain(sym)
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 5A — Spot Diff
// ═══════════════════════════════════

describe('Room 5A — Spot Diff', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { gridA, gridB, diffs } = p.room5.cargo
      it(`grids have ${DIFF_TOTAL} items`, () => {
        expect(gridA).toHaveLength(DIFF_TOTAL)
        expect(gridB).toHaveLength(DIFF_TOTAL)
      })
      it(`has ${DIFF_COUNT} unique diffs`, () => {
        expect(diffs).toHaveLength(DIFF_COUNT)
        expect(new Set(diffs).size).toBe(DIFF_COUNT)
      })
      it('grids differ only at diff positions', () => {
        const ds = new Set(diffs)
        for (let i = 0; i < DIFF_TOTAL; i++) {
          if (ds.has(i)) expect(gridA[i]).not.toBe(gridB[i])
          else expect(gridA[i]).toBe(gridB[i])
        }
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 5B — Pattern
// ═══════════════════════════════════

describe('Room 5B — Pattern', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { target, aVisible, bVisible } = p.room5.colorLock
      it(`target has ${PATTERN_TOTAL} values in 0-${PATTERN_COLOR_COUNT - 1}`, () => {
        expect(target).toHaveLength(PATTERN_TOTAL)
        target.forEach(t => { expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThan(PATTERN_COLOR_COUNT) })
      })
      it('visible indices are valid', () => {
        aVisible.forEach(i => { expect(i).toBeGreaterThanOrEqual(0); expect(i).toBeLessThan(PATTERN_TOTAL) })
        bVisible.forEach(i => { expect(i).toBeGreaterThanOrEqual(0); expect(i).toBeLessThan(PATTERN_TOTAL) })
      })
      it('A+B together cover all cells', () => {
        expect(new Set([...aVisible, ...bVisible]).size).toBe(PATTERN_TOTAL)
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 6A — Ordering
// ═══════════════════════════════════

describe('Room 6A — Ordering', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { items, correct, crossClues } = p.room6.launch
      it(`has ${ORDER_COUNT} items`, () => expect(items).toHaveLength(ORDER_COUNT))
      it(`correct is permutation of 0-${ORDER_COUNT - 1}`, () => {
        expect(correct).toHaveLength(ORDER_COUNT)
        expect([...correct].sort()).toEqual(Array.from({ length: ORDER_COUNT }, (_, i) => i))
      })
      it('cross clues reference rooms 1-5 and actual items', () => {
        crossClues.forEach(cc => {
          expect(cc.room).toBeGreaterThanOrEqual(1)
          expect(cc.room).toBeLessThanOrEqual(5)
          expect(['A', 'B']).toContain(cc.role)
          expect(items.some(item => cc.text.includes(item))).toBe(true)
        })
      })
    })
  }
})

// ═══════════════════════════════════
//  Room 6B — Ignition
// ═══════════════════════════════════

describe('Room 6B — Ignition', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      const { code } = p.room6.ignition
      it(`code is ${IGNITION_DIGITS} digits of 1-9`, () => {
        expect(code).toHaveLength(IGNITION_DIGITS)
        expect(new RegExp(`^[1-9]{${IGNITION_DIGITS}}$`).test(code)).toBe(true)
      })
    })
  }
})

// ═══════════════════════════════════
//  Secrets
// ═══════════════════════════════════

describe('Secrets', () => {
  for (const { id, p } of ALL_PUZZLES) {
    describe(`seed: "${id}"`, () => {
      it('generates 22 secrets across rooms 1-5,7-12', () => {
        expect(p.secrets).toHaveLength(22)
        for (const r of [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12]) expect(p.secrets.filter(s => s.room === r)).toHaveLength(2)
      })
      it('secret IDs are unique', () => {
        expect(new Set(p.secrets.map(s => s.id)).size).toBe(22)
      })
      it('secrets reference ignition code correctly', () => {
        const lc = p.room6.ignition.code.split('').map(Number)
        const s1 = p.secrets.find(s => s.id === 's1_panel')!
        expect(s1.aText).toContain(String(lc[0]))
        expect(s1.bText).toContain(String(lc[1]))
      })
    })
  }
})

// ═══════════════════════════════════
//  Helper functions
// ═══════════════════════════════════

describe('rotatePipe', () => {
  it('4 rotations returns to original', () => {
    for (let m = 0; m <= 15; m++) expect(rotatePipe(m, 4)).toBe(m)
  })
  it('rotation is consistent', () => {
    expect(rotatePipe(1, 1)).toBe(2)
    expect(rotatePipe(2, 1)).toBe(4)
    expect(rotatePipe(4, 1)).toBe(8)
    expect(rotatePipe(8, 1)).toBe(1)
  })
  it('handles compound directions', () => {
    expect(rotatePipe(3, 1)).toBe(6)
    expect(rotatePipe(15, 1)).toBe(15)
  })
  it('handles negative rotation', () => {
    for (let m = 0; m <= 15; m++) expect(rotatePipe(m, -1)).toBe(rotatePipe(m, 3))
  })
})

describe('canMoveMaze', () => {
  const size = MAZE_SIZE
  const noH = new Array((size - 1) * size).fill(0)
  const noV = new Array(size * (size - 1)).fill(0)
  const allH = new Array((size - 1) * size).fill(1)
  const allV = new Array(size * (size - 1)).fill(1)

  it('can move freely when no walls', () => {
    const mid = Math.floor(size / 2) * size + Math.floor(size / 2)
    expect(canMoveMaze(mid, 'up', noH, noV, size)[0]).toBe(true)
    expect(canMoveMaze(mid, 'down', noH, noV, size)[0]).toBe(true)
    expect(canMoveMaze(mid, 'left', noH, noV, size)[0]).toBe(true)
    expect(canMoveMaze(mid, 'right', noH, noV, size)[0]).toBe(true)
  })
  it('cannot move when all walls', () => {
    const mid = Math.floor(size / 2) * size + Math.floor(size / 2)
    expect(canMoveMaze(mid, 'up', allH, allV, size)[0]).toBe(false)
    expect(canMoveMaze(mid, 'down', allH, allV, size)[0]).toBe(false)
    expect(canMoveMaze(mid, 'left', allH, allV, size)[0]).toBe(false)
    expect(canMoveMaze(mid, 'right', allH, allV, size)[0]).toBe(false)
  })
  it('cannot move outside grid', () => {
    expect(canMoveMaze(0, 'up', noH, noV, size)[0]).toBe(false)
    expect(canMoveMaze(0, 'left', noH, noV, size)[0]).toBe(false)
    const last = size * size - 1
    expect(canMoveMaze(last, 'down', noH, noV, size)[0]).toBe(false)
    expect(canMoveMaze(last, 'right', noH, noV, size)[0]).toBe(false)
  })
})

describe('evaluateGuess', () => {
  it('perfect match', () => expect(evaluateGuess([0, 1, 2, 3, 4], [0, 1, 2, 3, 4])).toEqual([5, 0]))
  it('no match', () => expect(evaluateGuess([5, 6, 5, 6, 5], [0, 1, 2, 3, 4])).toEqual([0, 0]))
  it('all wrong position', () => expect(evaluateGuess([1, 0, 3, 2, 4], [0, 1, 2, 3, 4])).toEqual([1, 4]))
  it('mixed', () => expect(evaluateGuess([0, 1, 3, 2, 4], [0, 1, 2, 3, 4])).toEqual([3, 2]))
  it('exact+color never exceeds code length', () => {
    for (let i = 0; i < 50; i++) {
      const g = Array.from({ length: 5 }, (_, j) => (i + j) % 7)
      const c = Array.from({ length: 5 }, (_, j) => (i + j + 3) % 7)
      const [ex, co] = evaluateGuess(g, c)
      expect(ex + co).toBeLessThanOrEqual(5)
    }
  })
})

// ═══════════════════════════════════
//  Journal / Room structure
// ═══════════════════════════════════

describe('getJournalEntries', () => {
  const p = ALL_PUZZLES[0].p
  const empty: Record<string, Record<string, unknown>> = {}
  it('empty when nothing solved', () => expect(getJournalEntries(p, {}, empty, 'A')).toHaveLength(0))
  it('returns entries when solved', () => {
    expect(getJournalEntries(p, { r1_starmap: true, r1_freq: true }, empty, 'A').length).toBeGreaterThan(0)
  })
  it('cross clues after full room solve', () => {
    const all: Record<string, boolean> = {}
    Object.values(ROOM_PUZZLES).flat().forEach(id => { all[id] = true })
    expect(getJournalEntries(p, all, empty, 'A').some(e => e.text.includes('🔑'))).toBe(true)
  })
  it('secret entries for correct role only', () => {
    const ss = { s1_panel: { foundA: true } }
    expect(getJournalEntries(p, {}, ss, 'A').some(e => e.text.includes('Bảng mạch'))).toBe(true)
    expect(getJournalEntries(p, {}, ss, 'B').some(e => e.text.includes('Bảng mạch'))).toBe(false)
  })
})

describe('ROOM_PUZZLES', () => {
  it('12 rooms × 2 puzzles = 24 unique', () => {
    expect(Object.keys(ROOM_PUZZLES)).toHaveLength(12)
    const all = Object.values(ROOM_PUZZLES).flat()
    expect(all).toHaveLength(24)
    expect(new Set(all).size).toBe(24)
  })
})

describe('isRoomSolved', () => {
  it('false when incomplete', () => expect(isRoomSolved(1, {})).toBe(false))
  it('false when partial', () => expect(isRoomSolved(1, { r1_starmap: { solved: true } })).toBe(false))
  it('true when both solved', () => expect(isRoomSolved(1, { r1_starmap: { solved: true }, r1_freq: { solved: true } })).toBe(true))
})

// ═══════════════════════════════════
//  Stress test: 50 seeds
// ═══════════════════════════════════

describe('Stress: 50 seeds', () => {
  const seeds = Array.from({ length: 50 }, (_, i) => `stress-${i}`)

  it('all valid, no NaN', () => {
    for (const seed of seeds) {
      const p = generatePuzzles(seed)
      const json = JSON.stringify(p)
      expect(json).not.toContain('NaN')
      expect(json).not.toContain('undefined')
      expect(p.room1.starmap.grid).toHaveLength(HO_TOTAL)
      expect(p.room1.starmap.targets).toHaveLength(HO_TARGETS)
      expect(p.room1.freq.sequence).toHaveLength(SIMON_STEPS)
      expect(p.room2.switches.initial).toHaveLength(LO_TOTAL)
      expect(p.room2.tank.left).toHaveLength(PAIR_COUNT)
      expect(p.room3.reactor.tiles).toHaveLength(PIPE_TOTAL)
      expect(p.room3.wave.code).toHaveLength(MASTER_SLOTS)
      expect(p.room4.coords.hWalls).toHaveLength((MAZE_SIZE - 1) * MAZE_SIZE)
      expect(p.room4.dish.codeSyms).toHaveLength(CIPHER_CODE_LEN)
      expect(p.room5.cargo.gridA).toHaveLength(DIFF_TOTAL)
      expect(p.room5.colorLock.target).toHaveLength(PATTERN_TOTAL)
      expect(p.room6.launch.items).toHaveLength(ORDER_COUNT)
      expect(new RegExp(`^[1-9]{${IGNITION_DIGITS}}$`).test(p.room6.ignition.code)).toBe(true)
      // Room 7
      expect(p.room7.chem.grid).toHaveLength(CHEM_GRID_TOTAL)
      expect(p.room7.chem.compounds).toHaveLength(CHEM_COMPOUNDS)
      expect(p.room7.chem.targets).toHaveLength(CHEM_COMPOUNDS)
      expect(p.room7.chem.elements).toHaveLength(CHEM_ELEMENTS)
      expect(p.room7.wires.connections).toHaveLength(WIRE_COUNT)
      expect(p.room7.wires.wireColors).toHaveLength(WIRE_COUNT)
      // Room 8
      expect(p.room8.gravity.walls).toHaveLength(GRAV_TOTAL)
      expect(p.room8.gravity.objects).toHaveLength(GRAV_OBJECTS)
      expect(p.room8.clocks.targets).toHaveLength(CLOCK_COUNT)
      expect(p.room8.clocks.initials).toHaveLength(CLOCK_COUNT)
      expect(p.room8.clocks.clockNames).toHaveLength(CLOCK_COUNT)
      expect(p.secrets).toHaveLength(22)
    }
  })

  it('all mazes solvable', () => {
    for (const seed of seeds) {
      const { hWalls, vWalls } = generatePuzzles(seed).room4.coords
      const visited = new Set<number>()
      const queue = [0]
      visited.add(0)
      while (queue.length > 0) {
        const pos = queue.shift()!
        for (const dir of ['up', 'down', 'left', 'right'] as const) {
          const [ok, next] = canMoveMaze(pos, dir, hWalls, vWalls, MAZE_SIZE)
          if (ok && !visited.has(next)) { visited.add(next); queue.push(next) }
        }
      }
      expect(visited.has(MAZE_TOTAL - 1)).toBe(true)
      expect(visited.size).toBe(MAZE_TOTAL)
    }
  })

  it('all lights-out solvable', () => {
    for (const seed of seeds) {
      const { initial, solution } = generatePuzzles(seed).room2.switches
      const cells = [...initial]
      for (const idx of solution) {
        cells[idx] ^= 1
        const r = Math.floor(idx / LO_SIZE), c = idx % LO_SIZE
        if (r > 0) cells[idx - LO_SIZE] ^= 1
        if (r < LO_SIZE - 1) cells[idx + LO_SIZE] ^= 1
        if (c > 0) cells[idx - 1] ^= 1
        if (c < LO_SIZE - 1) cells[idx + 1] ^= 1
      }
      expect(cells.every(c => c === 0)).toBe(true)
    }
  })

  it('all spot-diff correct', () => {
    for (const seed of seeds) {
      const { gridA, gridB, diffs } = generatePuzzles(seed).room5.cargo
      const ds = new Set(diffs)
      for (let i = 0; i < DIFF_TOTAL; i++) {
        if (ds.has(i)) expect(gridA[i]).not.toBe(gridB[i])
        else expect(gridA[i]).toBe(gridB[i])
      }
    }
  })

  it('all chemical grids valid', () => {
    for (const seed of seeds) {
      const { grid, compounds, targets, elements } = generatePuzzles(seed).room7.chem
      expect(grid.length).toBe(CHEM_GRID_TOTAL)
      expect(grid.every(v => v >= 0 && v < CHEM_ELEMENTS)).toBe(true)
      expect(compounds.length).toBe(CHEM_COMPOUNDS)
      expect(targets.length).toBe(CHEM_COMPOUNDS)
      for (let ci = 0; ci < CHEM_COMPOUNDS; ci++) {
        const cells = targets[ci]
        const elementsNeeded = compounds[ci].elements
        expect(cells.length).toBe(elementsNeeded.length)
        for (const cell of cells) {
          expect(cell).toBeGreaterThanOrEqual(0)
          expect(cell).toBeLessThan(CHEM_GRID_TOTAL)
        }
      }
      expect(elements.length).toBe(CHEM_ELEMENTS)
    }
  })

  it('all wire connections valid permutations', () => {
    for (const seed of seeds) {
      const { connections, wireColors, nodeLabelsL, nodeLabelsR } = generatePuzzles(seed).room7.wires
      expect(connections.length).toBe(WIRE_COUNT)
      expect(wireColors.length).toBe(WIRE_COUNT)
      expect(nodeLabelsL.length).toBe(WIRE_COUNT)
      expect(nodeLabelsR.length).toBe(WIRE_COUNT)
      const sorted = [...connections].sort()
      expect(sorted).toEqual(Array.from({ length: WIRE_COUNT }, (_, i) => i))
    }
  })

  it('all gravity puzzles valid', () => {
    for (const seed of seeds) {
      const { walls, objects } = generatePuzzles(seed).room8.gravity
      expect(walls.length).toBe(GRAV_TOTAL)
      expect(objects.length).toBe(GRAV_OBJECTS)
      for (const obj of objects) {
        expect(obj.pos).toBeGreaterThanOrEqual(0)
        expect(obj.pos).toBeLessThan(GRAV_TOTAL)
        expect(obj.target).toBeGreaterThanOrEqual(0)
        expect(obj.target).toBeLessThan(GRAV_TOTAL)
        expect(walls[obj.pos]).toBe(0)
        expect(walls[obj.target]).toBe(0)
      }
      const wallCount = walls.filter(w => w === 1).length
      expect(wallCount).toBeGreaterThanOrEqual(4)
      expect(wallCount).toBeLessThanOrEqual(7)
    }
  })

  it('all clock puzzles valid', () => {
    for (const seed of seeds) {
      const { targets, initials, clockNames, aClues, bClues } = generatePuzzles(seed).room8.clocks
      expect(targets.length).toBe(CLOCK_COUNT)
      expect(initials.length).toBe(CLOCK_COUNT)
      expect(clockNames.length).toBe(CLOCK_COUNT)
      expect(aClues.length).toBeGreaterThan(0)
      expect(bClues.length).toBeGreaterThan(0)
      for (let i = 0; i < CLOCK_COUNT; i++) {
        expect(targets[i]).toBeGreaterThanOrEqual(0)
        expect(targets[i]).toBeLessThan(CLOCK_POSITIONS)
        expect(initials[i]).toBeGreaterThanOrEqual(0)
        expect(initials[i]).toBeLessThan(CLOCK_POSITIONS)
        expect(initials[i]).not.toBe(targets[i])
      }
    }
  })

  it('all pipe paths valid', () => {
    for (const seed of seeds) {
      const { pathCells, tiles } = generatePuzzles(seed).room3.reactor
      expect(pathCells.length).toBeGreaterThanOrEqual(PIPE_SIZE)
      for (let i = 1; i < pathCells.length; i++) {
        const diff = Math.abs(pathCells[i] - pathCells[i - 1])
        expect([1, PIPE_SIZE]).toContain(diff)
      }
      pathCells.forEach(c => expect(tiles[c]).toBeGreaterThan(0))
    }
  })
})
