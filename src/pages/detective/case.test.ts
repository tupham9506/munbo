import { describe, it, expect } from 'vitest'
import {
  generateCase, countSolutions, isUnique, evalClue, clueText,
  buildMinimalClues, makeRng, hashSeed, CATEGORIES,
  type Clue, type Solution,
} from './case'

const SEEDS = ['case-1', 'abc', 'xyz-999', '', 'noir', 'the-butler', 'a', 'long-seed-id-12345', 'k9', 'z2']

function isPerm(a: number[], n: number): boolean {
  if (a.length !== n) return false
  return new Set(a).size === n && a.every(v => v >= 0 && v < n)
}

describe('rng determinism', () => {
  it('same seed → same sequence', () => {
    const a = makeRng(hashSeed('x')), b = makeRng(hashSeed('x'))
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next())
  })
  it('different seeds → different sequences', () => {
    const a = makeRng(hashSeed('x')), b = makeRng(hashSeed('y'))
    let diff = false
    for (let i = 0; i < 20; i++) if (a.next() !== b.next()) diff = true
    expect(diff).toBe(true)
  })
})

describe('case generation', () => {
  for (const seed of SEEDS) {
    describe(`seed "${seed}"`, () => {
      const c = generateCase(seed)

      it('solution categories are valid permutations', () => {
        expect(isPerm(c.solution.location, c.n)).toBe(true)
        expect(isPerm(c.solution.time, c.n)).toBe(true)
        expect(isPerm(c.solution.motive, c.n)).toBe(true)
      })

      it('culprit is the suspect at the crime location', () => {
        expect(c.solution.location[c.culprit]).toBe(c.crimeLocation)
        expect(c.crimeTime).toBe(c.solution.time[c.culprit])
        expect(c.crimeMotive).toBe(c.solution.motive[c.culprit])
      })

      it('every clue is TRUE under the solution (no logic errors)', () => {
        for (const clue of c.allClues) {
          expect(evalClue(clue, c.solution)).toBe('pass')
        }
      })

      it('the full clue set yields EXACTLY ONE solution', () => {
        expect(isUnique(c.n, c.allClues)).toBe(true)
      })

      it('the clue set is MINIMAL — removing any clue breaks uniqueness (no redundant data)', () => {
        for (let i = 0; i < c.allClues.length; i++) {
          const without = c.allClues.slice(0, i).concat(c.allClues.slice(i + 1))
          expect(isUnique(c.n, without)).toBe(false)
        }
      })

      it('A and B clues partition all clues (no overlap, none missing)', () => {
        const combined = [...c.aClues, ...c.bClues].sort((x, y) => x - y)
        const all = c.allClues.map((_, i) => i)
        expect(combined).toEqual(all)
        expect(new Set(combined).size).toBe(all.length)
      })

      it('neither detective can solve alone (needs cooperation)', () => {
        const aSet = c.aClues.map(i => c.allClues[i])
        const bSet = c.bClues.map(i => c.allClues[i])
        // With only one detective's plain clues, the solution must NOT be unique.
        expect(isUnique(c.n, aSet)).toBe(false)
        expect(isUnique(c.n, bSet)).toBe(false)
      })

      it('clue text renders a non-empty string for every clue', () => {
        for (const clue of c.allClues) {
          const t = clueText(clue, c.config)
          expect(typeof t).toBe('string')
          expect(t.length).toBeGreaterThan(0)
        }
      })
    })
  }
})

describe('cipher stage', () => {
  for (const seed of SEEDS) {
    it(`"${seed}": encoded numbers decode back to the plaintext token`, () => {
      const c = generateCase(seed)
      const decoded = c.cipher.numbers
        .map(x => x - c.cipher.offset)       // remove offset
        .map(k => String.fromCharCode(64 + k)) // A1Z26 → letter
        .join('')
        .toLowerCase()
      expect(decoded).toBe(c.cipher.plaintext)
    })
    it(`"${seed}": cipher reveals the true crime location`, () => {
      const c = generateCase(seed)
      expect(c.cipher.revealsVal).toBe(c.crimeLocation)
      expect(c.solution.location[c.cipher.revealsSuspect]).toBe(c.crimeLocation)
    })
    it(`"${seed}": grid solvable only with BOTH detectives' clues combined`, () => {
      const c = generateCase(seed)
      const a = c.aClues.map(i => c.allClues[i])
      const b = c.bClues.map(i => c.allClues[i])
      expect(isUnique(c.n, [...a, ...b])).toBe(true)  // together: unique
      expect(isUnique(c.n, a)).toBe(false)             // A alone: not unique
      expect(isUnique(c.n, b)).toBe(false)             // B alone: not unique
    })
  }
})

describe('solver sanity', () => {
  it('empty clue set has many solutions (capped count ≥ 2)', () => {
    expect(countSolutions(4, [], 2)).toBe(2)
  })
  it('a fully-pinned grid (pos clues for all) is unique', () => {
    const rng = makeRng(hashSeed('pin'))
    const n = 4
    const sol: Solution = {
      location: rng.shuffle([0, 1, 2, 3]),
      time: rng.shuffle([0, 1, 2, 3]),
      motive: rng.shuffle([0, 1, 2, 3]),
    }
    const clues: Clue[] = []
    for (let s = 0; s < n; s++) for (const cat of CATEGORIES) clues.push({ kind: 'pos', suspect: s, cat, val: sol[cat][s] })
    expect(isUnique(n, clues)).toBe(true)
  })
  it('buildMinimalClues always produces a unique, minimal set (n=4, 12 seeds)', () => {
    for (let k = 0; k < 12; k++) {
      const rng = makeRng(hashSeed('m' + k))
      const n = 4
      const sol: Solution = {
        location: rng.shuffle([0, 1, 2, 3]),
        time: rng.shuffle([0, 1, 2, 3]),
        motive: rng.shuffle([0, 1, 2, 3]),
      }
      const { clues } = buildMinimalClues(n, sol, rng)
      expect(isUnique(n, clues)).toBe(true)
      for (let i = 0; i < clues.length; i++) {
        const without = clues.slice(0, i).concat(clues.slice(i + 1))
        expect(isUnique(n, without)).toBe(false)
      }
    }
  })
})
