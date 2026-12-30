import { describe, expect, it } from 'vitest'
import {
  CAMPAIGN_SIZES, auditCase, claimText, clueText, evidenceSoFar, findHint, generateCase, tuningFor,
  type CaseData, type DetRole,
} from './case'
import { CHAPTERS, DEFAULT_TIMES } from './content'
import {
  allCodes, codesMatching, decipher, makePrints, makeSafe, plainLetters, printDiff, scoreGuess,
} from './minigames'
import { ICONS } from './icons'
import { makeRng } from './rng'
import {
  CATEGORIES, clueHolds, isSolved, solve, solveCase, claimHolds,
  type AttrRef, type Category, type Clue, type Evidence, type Solution, type Statement,
} from './solver'

const ICON_KEYS = Object.keys(ICONS)
const PICTURES = new Set(Object.keys(import.meta.glob('/public/assets/detective/**/*.webp')))

// ── A deliberately dumb reference solver: try every grid. ──────────
function permutations(n: number): number[][] {
  if (n === 0) return [[]]
  return permutations(n - 1).flatMap(p => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]))
}
function allGrids(n: number): Solution[] {
  const ps = permutations(n)
  return ps.flatMap(location => ps.flatMap(time => ps.flatMap(motive => ps.map(weapon => ({ location, time, motive, weapon })))))
}
const gridKey = (s: Solution) => CATEGORIES.map(c => s[c].join('')).join('|')

function randomClue(n: number, rng: ReturnType<typeof makeRng>): Clue {
  const ref = (): AttrRef => ({ cat: rng.pick(CATEGORIES), val: rng.int(0, n - 1) })
  const atom = () => ({ suspect: rng.int(0, n - 1), ...ref() })
  switch (rng.int(0, 6)) {
    case 0: return { kind: 'pos', ...atom() }
    case 1: return { kind: 'neg', ...atom() }
    case 2: return { kind: 'same', a: ref(), b: ref() }
    case 3: return { kind: 'diff', a: ref(), b: ref() }
    case 4: return { kind: 'order', first: ref(), then: ref() }
    case 5: return { kind: 'between', lo: ref(), mid: ref(), hi: ref() }
    default: return { kind: 'either', a: atom(), b: atom() }
  }
}

describe('solver agrees with brute force', () => {
  const grids = allGrids(3)
  it('plain clues: 400 random sets, true or contradictory', () => {
    const rng = makeRng('fuzz')
    for (let t = 0; t < 400; t++) {
      const clues = Array.from({ length: rng.int(0, 7) }, () => randomClue(3, rng))
      const expected = grids.filter(g => clues.every(c => clueHolds(c, g))).map(gridKey).sort()
      const got = solve(3, clues, Infinity).map(gridKey).sort()
      expect(got, JSON.stringify(clues)).toEqual(expected)
    }
  })
  it('with a lying killer: 250 random interrogations', () => {
    const rng = makeRng('liars')
    for (let t = 0; t < 250; t++) {
      const clues = Array.from({ length: rng.int(0, 4) }, () => randomClue(3, rng))
      const statements: Statement[] = Array.from({ length: rng.int(1, 5) }, () => {
        const speaker = rng.int(0, 2)
        const target = rng.int(0, 2)
        const base = randomClue(3, rng)
        const claim = base.kind === 'pos' || base.kind === 'neg' || base.kind === 'same' || base.kind === 'diff'
          ? base : { kind: rng.next() < 0.5 ? 'accuse' as const : 'vouch' as const, target }
        return { speaker, claim }
      })
      const crimeLocation = rng.next() < 0.5 ? rng.int(0, 2) : undefined
      const expected = [0, 1, 2].flatMap(k => grids
        .filter(g => clues.every(c => clueHolds(c, g))
          && (crimeLocation === undefined || g.location[k] === crimeLocation)
          && statements.every(s => claimHolds(s.claim, g, k) === (s.speaker !== k)))
        .map(g => k + gridKey(g))).sort()
      const got = solveCase({ n: 3, clues, statements, crimeLocation }, Infinity).map(v => v.culprit + gridKey(v.solution)).sort()
      expect(got).toEqual(expected)
    }
  })
})

// ── Real cases, at every size and in every chapter ─────────────────
const cases: CaseData[] = [4, 5, 6].flatMap(n =>
  CHAPTERS.flatMap((_, ch) => [0, 1, 2, 3].map(k => generateCase(`t${n}-${ch}-${k}`, ch, n))))
const evidence = (c: CaseData): Evidence => ({
  n: c.n, clues: c.clues.map(b => b.clue), statements: c.statements, crimeLocation: c.crimeLocation,
})
const minus = <T,>(list: readonly T[], i: number) => list.filter((_, k) => k !== i)
const each = (fn: (c: CaseData) => void) => () => { for (const c of cases) fn(c) }

describe(`generated cases (${cases.length} cases)`, () => {
  it('facts are true, the killer always lies, exactly one answer', each(c => {
    expect(auditCase(c), c.seed).toEqual([])
    expect(c.solution.location[c.culprit]).toBe(c.crimeLocation)
  }))
  it('no filler: every clue is needed', each(c => {
    const e = evidence(c)
    c.clues.forEach((_, i) => expect(isSolved({ ...e, clues: minus(e.clues, i) }), `${c.seed} clue ${i}`).toBe(false))
  }))
  it('no filler: every statement is needed', each(c => {
    const e = evidence(c)
    c.statements.forEach((_, i) => expect(isSolved({ ...e, statements: minus(e.statements, i) }), `${c.seed} st ${i}`).toBe(false))
  }))
  it('no filler: the cipher is needed', each(c => {
    expect(isSolved({ ...evidence(c), crimeLocation: undefined })).toBe(false)
  }))
  it('neither detective can solve it alone', each(c => {
    for (const role of ['A', 'B'] as DetRole[]) {
      expect(isSolved({
        ...evidence(c),
        clues: c.clues.filter(b => b.owner === role).map(b => b.clue),
        statements: c.statements.filter(s => c.interviewer[s.speaker] === role),
      })).toBe(false)
    }
  }))
  it('each detective has room clues, safe clues and at least one witness', each(c => {
    for (const role of ['A', 'B'] as DetRole[]) {
      const mine = c.clues.filter(b => b.owner === role)
      expect(mine.filter(b => b.hiding.in === 'safe')).toHaveLength(tuningFor(c.n).safeClues)
      expect(mine.some(b => b.hiding.in === 'room')).toBe(true)
      expect(c.statements.some(s => c.interviewer[s.speaker] === role)).toBe(true)
      // no two of my clues share a hiding spot, and every spot exists
      const spots = [
        ...mine.flatMap(b => b.hiding.in === 'room' ? [`${b.hiding.room}/${b.hiding.spot}`] : []),
        ...c.notes.filter(x => x.owner === role).map(x => `${x.room}/${x.spot}`),
      ]
      expect(spots.every(x => /^[0-5]\/[0-3]$/.test(x))).toBe(true)
      expect(new Set(spots).size).toBe(spots.length)
      for (const b of mine) if (b.hiding.in === 'room') expect(c.places[b.hiding.room].spots[b.hiding.spot]).toBeDefined()
    }
  }))
  it('the interrogation carries the case', each(c => {
    expect(c.statements.length).toBeGreaterThanOrEqual(tuningFor(c.n).minClaims)
    expect(c.statements.some(s => s.claim.kind === 'accuse' || s.claim.kind === 'vouch')).toBe(true)
  }))
  it('uses a mix of clue kinds', each(c => {
    expect(new Set(c.clues.map(b => b.clue.kind)).size).toBeGreaterThanOrEqual(3)
  }))
  it('is identical for both players', () => {
    expect(generateCase('same', 2, 5)).toEqual(generateCase('same', 2, 5))
  })
  it('wording never leaks undefined values', each(c => {
    for (const t of [...c.clues.map(b => clueText(c, b.clue)), ...c.statements.map(s => claimText(c, s))]) {
      expect(t).not.toMatch(/undefined|NaN|\[object/)
      expect(t.endsWith('.')).toBe(true)
    }
  }))
  it('generation is quick enough for a phone', () => {
    let worst = 0
    for (let i = 0; i < 60; i++) {
      const t = performance.now()
      generateCase(`speed-${i}`, i, 4 + (i % 3))
      worst = Math.max(worst, performance.now() - t)
    }
    expect(worst).toBeLessThan(1500)
  })
})

describe('hints', () => {
  it('are always true and always follow from what was found', each(c => {
    const everything = { foundClues: c.clues.map((_, i) => i), cipherSolved: true, witnessesOpen: true }
    const h = findHint(c, everything, () => 0, 0)
    expect(h).not.toBeNull()
    expect(c.solution[h!.cat][h!.suspect] === h!.val).toBe(h!.yes)
    const half = { foundClues: [0, 1, 2], cipherSolved: false, witnessesOpen: false }
    const early = findHint(c, half, () => 0, 1)
    if (early) {
      const e = evidenceSoFar(c, half)
      const against: Clue = { kind: early.yes ? 'neg' : 'pos', suspect: early.suspect, cat: early.cat, val: early.val }
      expect(solveCase({ ...e, clues: [...e.clues, against] }, 1)).toHaveLength(0)
    }
  }))
  it('stop once the whole grid is right', () => {
    const c = cases[0]
    const right = (cat: Category, s: number, v: number) => (c.solution[cat][s] === v ? 1 : 2)
    expect(findHint(c, { foundClues: c.clues.map((_, i) => i), cipherSolved: true, witnessesOpen: true }, right, 0)).toBeNull()
  })
})

describe('cipher', () => {
  it('strips Vietnamese accents correctly', () => {
    expect(plainLetters('Phòng tranh')).toBe('PHONGTRANH')
    expect(plainLetters('Vườn đồng hồ mặt trời')).toBe('VUONDONGHOMATTROI')
  })
  it('every place in the campaign becomes distinct plain letters', () => {
    for (const ch of CHAPTERS) {
      const words = ch.places.map(p => plainLetters(p.name))
      expect(new Set(words).size).toBe(words.length)
      for (const w of words) expect(w).toMatch(/^[A-Z]{4,}$/)
    }
  })
  it('the key opens it and no other key does', each(c => {
    const { numbers, key, plaintext } = c.cipher
    expect(plaintext).toBe(plainLetters(c.places[c.crimeLocation].name))
    expect(decipher(numbers, key)).toBe(plaintext)
    expect(decipher(numbers, key.map((k, i) => (i === 0 ? (k % 9) + 1 : k)))).not.toBe(plaintext)
  }))
})

describe('safe', () => {
  it('has one code, needs every attempt, and needs both detectives', () => {
    for (const length of [3, 4]) {
      const codes = allCodes(length)
      for (let i = 0; i < 12; i++) {
        const p = makeSafe(length, makeRng(`safe${length}-${i}`))
        const hints = [...p.aHints, ...p.bHints]
        expect(codesMatching(codes, hints)).toEqual([p.code])
        hints.forEach((_, k) => expect(codesMatching(codes, minus(hints, k)).length).toBeGreaterThan(1))
        expect(codesMatching(codes, p.aHints).length).toBeGreaterThan(1)
        expect(codesMatching(codes, p.bHints).length).toBeGreaterThan(1)
      }
    }
  })
  it('scores guesses', () => {
    expect(scoreGuess([1, 2, 3], [1, 3, 9])).toEqual({ exact: 1, misplaced: 1 })
  })
})

describe('fingerprints', () => {
  it('exactly one archive print matches; the rest differ a little', () => {
    for (let i = 0; i < 40; i++) {
      const p = makePrints(`s${i}`, i % 4, 9)
      expect(p.archive).toHaveLength(9)
      expect(p.archive.filter(x => printDiff(x, p.target) === 0)).toHaveLength(1)
      expect(printDiff(p.archive[p.answer], p.target)).toBe(0)
      for (const x of p.archive) expect(printDiff(x, p.target)).toBeLessThanOrEqual(2)
    }
  })
  it('a wrong answer brings a new line-up', () => {
    expect(makePrints('x', 0, 8)).not.toEqual(makePrints('x', 1, 8))
  })
})

describe('content', () => {
  it('every picture exists', () => {
    const missing = CHAPTERS.flatMap(ch => [
      ...ch.places.map(p => `rooms/${p.pano}.webp`),
      ...ch.places.flatMap(p => p.spots.map(s => `objects/${s.img}.webp`)),
      ...ch.weapons.map(w => `objects/${w.img}.webp`),
      ...ch.suspects.map(s => `people/${s.face}.webp`),
    ]).filter(f => !PICTURES.has(`/public/assets/detective/${f}`))
    expect(missing).toEqual([])
  })
  it('every motive has an icon', () => {
    for (const m of CHAPTERS.flatMap(ch => ch.motives)) expect(ICON_KEYS, m.name).toContain(m.icon)
  })
  it('every chapter can fill the largest case with unique names', () => {
    expect(DEFAULT_TIMES.length).toBeGreaterThanOrEqual(6)
    for (const ch of CHAPTERS) {
      for (const list of [ch.suspects, ch.places, ch.weapons, ch.motives]) {
        expect(list.length).toBeGreaterThanOrEqual(6)
        expect(new Set(list.map(x => x.name)).size).toBe(list.length)
      }
      for (const p of ch.places) expect(p.spots).toHaveLength(4)
    }
  })
  it('each difficulty covers the whole campaign and never gets easier', () => {
    for (const sizes of Object.values(CAMPAIGN_SIZES)) {
      expect(sizes).toHaveLength(CHAPTERS.length)
      expect([...sizes].sort()).toEqual(sizes)
    }
  })
})
