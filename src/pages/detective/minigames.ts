// ═══════════════════════════════════════════════════════════════════
//  The three locks. Each one is split so that neither detective has
//  everything needed: one describes, the other acts.
// ═══════════════════════════════════════════════════════════════════
import { makeRng, type Rng } from './rng'

// ── 1. Cipher: A sees the key, B sees the numbers ──────────────────

export interface CipherPuzzle {
  /** Place name without accents or spaces, e.g. "PHONGTRANH". */
  plaintext: string
  /** One digit 1–9 per position, repeated along the word. */
  key: number[]
  /** letter number (A=1 … Z=26) + key digit */
  numbers: number[]
}

/** "Phòng tranh" → "PHONGTRANH" */
export function plainLetters(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
}

export function makeCipher(placeName: string, keyLength: number, rng: Rng): CipherPuzzle {
  const plaintext = plainLetters(placeName)
  const key = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, keyLength)
  const numbers = [...plaintext].map((ch, i) => ch.charCodeAt(0) - 64 + key[i % keyLength])
  return { plaintext, key, numbers }
}

/** Undo the cipher with a guessed key. Impossible letters become "·". */
export function decipher(numbers: readonly number[], key: readonly number[]): string {
  return numbers.map((x, i) => {
    const k = x - key[i % key.length]
    return k >= 1 && k <= 26 ? String.fromCharCode(64 + k) : '·'
  }).join('')
}

// ── 2. Safe: each detective holds half of the failed attempts ──────

export interface SafeHint {
  digits: number[]
  /** right digit, right place */
  exact: number
  /** right digit, wrong place */
  misplaced: number
}

export interface SafePuzzle {
  code: number[]          // all digits differ
  aHints: SafeHint[]
  bHints: SafeHint[]
}

export function scoreGuess(code: readonly number[], guess: readonly number[]): { exact: number; misplaced: number } {
  let exact = 0, misplaced = 0
  guess.forEach((d, i) => {
    if (code[i] === d) exact++
    else if (code.includes(d)) misplaced++
  })
  return { exact, misplaced }
}

export function allCodes(length: number): number[][] {
  let out: number[][] = [[]]
  for (let i = 0; i < length; i++) {
    out = out.flatMap(c => Array.from({ length: 10 }, (_, d) => d).filter(d => !c.includes(d)).map(d => [...c, d]))
  }
  return out
}

export function codesMatching(codes: number[][], hints: readonly SafeHint[]): number[][] {
  return codes.filter(c => hints.every(h => {
    const s = scoreGuess(c, h.digits)
    return s.exact === h.exact && s.misplaced === h.misplaced
  }))
}

export function makeSafe(length: number, rng: Rng): SafePuzzle {
  const codes = allCodes(length)
  for (;;) {
    const code = rng.pick(codes)
    let hints: SafeHint[] = []
    let left = codes
    while (left.length > 1) {
      const digits = rng.pick(codes)
      const s = scoreGuess(code, digits)
      if (s.exact >= length - 1) continue            // almost gives it away
      const next = codesMatching(left, [{ digits, ...s }])
      if (next.length === left.length) continue      // told us nothing
      hints.push({ digits, ...s })
      left = next
    }
    // drop every attempt that is not needed
    for (const h of rng.shuffle(hints)) {
      const without = hints.filter(x => x !== h)
      if (codesMatching(codes, without).length === 1) hints = without
    }
    if (hints.length < 4 || hints.length > 6) continue
    const half = Math.ceil(hints.length / 2)
    return { code, aHints: hints.slice(0, half), bHints: hints.slice(half) }
  }
}

// ── 3. Lab: A sees the print from the scene, B sees the archive ────

export interface Print {
  pattern: 0 | 1 | 2 | 3   // left loop · right loop · whorl · arch
  ridges: 0 | 1 | 2        // sparse · medium · dense
  scar: 0 | 1 | 2 | 3      // none · horizontal · falling right · rising right
  dots: 0 | 1 | 2 | 3      // number of marked points
}
export const PRINT_SIZES = { pattern: 4, ridges: 3, scar: 4, dots: 4 } as const
const PRINT_KEYS = Object.keys(PRINT_SIZES) as (keyof Print)[]

export interface PrintPuzzle { target: Print; archive: Print[]; answer: number }

export const printDiff = (a: Print, b: Print) => PRINT_KEYS.filter(k => a[k] !== b[k]).length

/** A new line-up for every attempt, so guessing one by one gets nowhere. */
export function makePrints(seed: string, attempt: number, count: number): PrintPuzzle {
  const rng = makeRng(`print:${seed}:${attempt}`)
  const random = () => Object.fromEntries(PRINT_KEYS.map(k => [k, rng.int(0, PRINT_SIZES[k] - 1)])) as unknown as Print
  const target = random()
  const archive: Print[] = [target]
  while (archive.length < count) {
    // look-alikes: change only one or two features of the real print
    const fake: Print = { ...target }
    for (const k of rng.shuffle(PRINT_KEYS).slice(0, rng.int(1, 2))) {
      const shift = rng.int(1, PRINT_SIZES[k] - 1)
      ;(fake as unknown as Record<string, number>)[k] = (target[k] + shift) % PRINT_SIZES[k]
    }
    if (archive.every(p => printDiff(p, fake) > 0)) archive.push(fake)
  }
  const mixed = rng.shuffle(archive)
  return { target, archive: mixed, answer: mixed.indexOf(target) }
}

// ── 4. Letters kept from earlier cases, and the machine in the last one ──

export const SEALS = ['anchor', 'crown', 'feather', 'flame'] as const
export type Seal = typeof SEALS[number]
export interface Letters {
  /** Per earlier case: the wax seal (B can see it) and the postmark hour (A can see it). */
  seal: Seal[]
  hour: number[]
  /** The machine's four drawers, each marked with a seal (A can see them). */
  drawers: Seal[]
}

/** The same for the whole campaign, so letters found in one case still fit in the last. */
export function lettersFor(roomId: string): Letters {
  const rng = makeRng(`letters:${roomId}`)
  const seal = rng.shuffle(SEALS)
  let drawers = rng.shuffle(SEALS)
  while (drawers.every((d, i) => d === seal[i])) drawers = rng.shuffle(SEALS)
  return { seal, hour: rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 4), drawers }
}
/** Hours to set on the drawers, from left to right. */
export const machineCode = (l: Letters) => l.drawers.map(d => l.hour[l.seal.indexOf(d)])
