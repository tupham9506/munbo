import { describe, expect, it } from 'vitest'
import { claimText, clueText, generateCase, type CaseData } from './case'

// ═══════════════════════════════════════════════════════════════════
//  Reads the Vietnamese sentences exactly as the players see them and
//  tries every possibility, without using the game's own solver.
//  Catches wording that says something else than the logic behind it.
// ═══════════════════════════════════════════════════════════════════

type Cat = 'location' | 'before' | 'time' | 'motive' | 'weapon'
/** value of each suspect, per category */
type World = Record<Cat, number[]>
interface Rule { cats: Cat[]; holds: (w: World, liars: number[]) => boolean }
interface Who { cats: Cat[]; is: (w: World) => number }

const permutations = (n: number): number[][] => n === 0 ? [[]]
  : permutations(n - 1).flatMap(p => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]))

function reader(c: CaseData) {
  const index = (cat: Cat, name: string) => {
    const i = c.values[cat].findIndex(v => v.name.toLowerCase() === name.toLowerCase())
    if (i < 0) throw new Error(`unknown ${cat}: ${name}`)
    return i
  }
  const verbs: [RegExp, Cat][] = [
    [/^(?:đã đến|KHÔNG đến|đến|đã ở|KHÔNG ở|ở) (.+)$/, 'location'],
    [/^(?:đã rời|KHÔNG rời|rời) (.+)$/, 'before'],
    [/^(?:KHÔNG đi|đi|KHÔNG có mặt|có mặt) lúc (.+)$/, 'time'],
    [/^(?:KHÔNG có|có) động cơ "(.+)"$/, 'motive'],
    [/^(?:KHÔNG mang|mang) (.+)$/, 'weapon'],
  ]
  const property = (s: string): { cat: Cat; val: number } => {
    for (const [re, cat] of verbs) { const m = s.match(re); if (m) return { cat, val: index(cat, m[1]) } }
    throw new Error(`cannot read property: ${s}`)
  }
  const who = (s: string): Who => {
    const m = s.match(/^người (.+)$/i)
    if (!m) throw new Error(`cannot read person: ${s}`)
    const { cat, val } = property(m[1])
    return { cats: [cat], is: w => w[cat].indexOf(val) }
  }
  /** "<name> <does something>" */
  const fact = (s: string, me: number): Rule => {
    const t = s.replace(/^Tôi /i, `${c.suspects[me]?.name} `)
    const p = c.suspects.findIndex(x => t.toLowerCase().startsWith(`${x.name.toLowerCase()} `))
    if (p < 0) throw new Error(`cannot read fact: ${s}`)
    const rest = t.slice(c.suspects[p].name.length + 1)
    const { cat, val } = property(rest)
    const yes = !rest.startsWith('KHÔNG')
    return { cats: [cat], holds: w => (w[cat][p] === val) === yes }
  }
  return (text: string, me = -1): Rule => {
    const s = text.trim().replace(/\.$/, '')
    let m
    if ((m = s.match(/^Ít nhất một điều đúng: (.+), HOẶC (.+)$/))) {
      const a = fact(m[1], me), b = fact(m[2], me)
      return { cats: [...a.cats, ...b.cats], holds: (w, l) => a.holds(w, l) || b.holds(w, l) }
    }
    const people = (a: string, b: string, test: (x: number, y: number, w: World) => boolean, extra: Cat[] = []): Rule => {
      const x = who(a), y = who(b)
      return { cats: [...x.cats, ...y.cats, ...extra], holds: w => test(x.is(w), y.is(w), w) }
    }
    if ((m = s.match(/^Nơi (người .+) đến chính là nơi (người .+) đã rời$/))) return people(m[1], m[2], (x, y, w) => w.location[x] === w.before[y], ['location', 'before'])
    if ((m = s.match(/^(Người .+) cũng chính là (người .+)$/))) return people(m[1], m[2], (x, y) => x === y)
    if ((m = s.match(/^(Người .+) KHÔNG phải là (người .+)$/))) return people(m[1], m[2], (x, y) => x !== y)
    if ((m = s.match(/^(Người .+) (?:đi|xuất hiện) SAU (người .+) nhưng TRƯỚC (người .+)$/))) {
      const mid = who(m[1]), lo = who(m[2]), hi = who(m[3])
      return { cats: [...mid.cats, ...lo.cats, ...hi.cats, 'time'], holds: w => w.time[mid.is(w)] > w.time[lo.is(w)] && w.time[mid.is(w)] < w.time[hi.is(w)] }
    }
    if ((m = s.match(/^(Người .+) (?:đi|xuất hiện) TRƯỚC (người .+)$/))) return people(m[1], m[2], (x, y, w) => w.time[x] < w.time[y], ['time'])
    const named = (name: string) => {
      const i = /^tôi$/i.test(name) ? me : c.suspects.findIndex(x => x.name.toLowerCase() === name.toLowerCase())
      if (i < 0) throw new Error(`unknown person: ${name}`)
      return i
    }
    if ((m = s.match(/^(.+) đang nói dối$/))) { const p = named(m[1]); return { cats: [], holds: (_w, l) => l.includes(p) } }
    if ((m = s.match(/^(.+) vô tội$/))) { const p = named(m[1]); return { cats: [], holds: (_w, l) => !l.includes(p) } }
    if ((m = s.match(/^(.+) chính là hung thủ$/))) { const p = named(m[1]); return { cats: [], holds: (_w, l) => l[0] === p } }
    return fact(s, me)
  }
}

/** Every world that fits all clues and statements, stopping at two. */
function everyAnswer(c: CaseData): { w: World; liars: number[] }[] {
  const read = reader(c), n = c.n
  const perms = permutations(n)
  const clues = c.clues.map(b => read(clueText(c, b.clue)))
  const says = c.statements.map(s => ({ speaker: s.speaker, rule: read(claimText(c, s), s.speaker) }))
  const order = (c.rules.moves ? ['location', 'before', 'time', 'motive', 'weapon'] : ['location', 'time', 'motive', 'weapon']) as Cat[]
  // a sentence can be judged as soon as every category it mentions is filled in
  const step = (r: Rule) => Math.max(0, ...r.cats.map(k => order.indexOf(k)))
  const cluesAt = order.map((_, d) => clues.filter(r => step(r) === d))
  const saysAt = order.map((_, d) => says.filter(x => step(x.rule) === d))
  const found: { w: World; liars: number[] }[] = []
  for (let killer = 0; killer < n; killer++) for (let friend = c.rules.accomplice ? 0 : -1; friend < (c.rules.accomplice ? n : 0); friend++) {
    if (friend === killer) continue
    const liars = [killer, friend], w = {} as World
    const go = (d: number) => {
      if (found.length > 1) return
      if (d === order.length) { found.push({ w: { ...w }, liars }); return }
      for (const p of perms) {
        if (d === 0 && p[killer] !== c.crimeLocation) continue
        if (order[d] === 'before' && !p.every((from, s) => c.doors![from] & (1 << w.location[s]))) continue
        w[order[d]] = p
        if (cluesAt[d].every(r => r.holds(w, liars)) && saysAt[d].every(x => x.rule.holds(w, liars) !== liars.includes(x.speaker))) go(d + 1)
      }
    }
    go(0)
  }
  return found
}

describe('the sentences on screen lead to exactly one answer', () => {
  const amount = Number(import.meta.env.VITE_FAIR ?? 12), only = import.meta.env.VITE_FAIR_N as string | undefined
  for (const n of only ? [Number(only)] : [4, 5]) for (let chapter = 0; chapter < 5; chapter++) {
    it(`case ${chapter + 1} with ${n} suspects`, () => {
      for (let i = 0; i < (n === 4 ? amount : Math.ceil(amount / 6)); i++) {
        const c = generateCase(`fair${i}`, chapter, n)
        const all = everyAnswer(c)
        expect(all, `seed fair${i}`).toHaveLength(1)
        const { w, liars } = all[0]
        expect(liars).toEqual([c.culprit, c.accomplice])
        for (const cat of c.cats) expect(w[cat]).toEqual(c.solution[cat])
      }
    }, 60_000)
  }
})
