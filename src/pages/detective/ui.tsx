import { useEffect, useRef } from 'react'
import { ChevronDown, ChevronUp, CircleCheck, Lightbulb, LogIn, LogOut, StickyNote, TriangleAlert, X } from 'lucide-react'
import { objectUrl, roomUrl } from './assets'
import { clueText, refsOf, tornText, type CaseData, type CodeNote, type DetRole, type NamedValue } from './case'
import { ICONS } from './icons'
import type { Category, Clue } from './solver'

export const CAT_COLOR: Record<Category, string> = { location: '#1f8a7a', time: '#b9781b', motive: '#8046b8', weapon: '#b3352a', before: '#5f6b2e' }
const CAT_NAME: Record<Category, string> = { location: 'Nơi', time: 'Giờ', motive: 'Động cơ', weapon: 'Hung khí', before: 'Nơi rời đi' }
export const catName = (c: CaseData, cat: Category) => (cat === 'location' && c.rules.moves ? 'Nơi đến' : CAT_NAME[cat])

/** A panel that slides over the board. Escape or the X closes it. */
export function Sheet({ title, subtitle, img, tone, onClose, children }: {
  title: string; subtitle?: string; img?: string; tone?: string; onClose: () => void; children: React.ReactNode
}) {
  const box = useRef<HTMLElement>(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current() }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); before?.focus?.() }
  }, [])
  return (
    <div className="ta-veil" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <section className="ta-sheet" ref={box} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        style={{ '--tone': tone, outline: 'none' } as React.CSSProperties}>
        <header className="ta-head">
          {img && <img src={objectUrl(img)} alt="" />}
          <div><h2>{title}</h2>{subtitle && <span>{subtitle}</span>}</div>
          <button type="button" className="ta-icon" onClick={onClose} aria-label="Đóng"><X size={22} /></button>
        </header>
        <div className="ta-body">{children}</div>
      </section>
    </div>
  )
}

export function Tip({ kind, children }: { kind?: 'good' | 'bad'; children: React.ReactNode }) {
  const Icon = kind === 'good' ? CircleCheck : kind === 'bad' ? TriangleAlert : Lightbulb
  return <div className={`ta-tip ${kind ?? ''}`} role={kind ? 'status' : undefined}><Icon size={19} /><div>{children}</div></div>
}

/** Analog clock for an hour like "18:00". */
export function Clock({ hour, size, color = '#b9781b' }: { hour: number; size: number; color?: string }) {
  const a = ((hour % 12) / 12) * Math.PI * 2
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#fffdf4" stroke={color} strokeWidth="7" />
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2
        const r = i % 3 ? 37 : 33
        return <line key={i} x1={50 + Math.sin(t) * r} y1={50 - Math.cos(t) * r} x2={50 + Math.sin(t) * 40} y2={50 - Math.cos(t) * 40} stroke="#5b4a35" strokeWidth={i % 3 ? 2 : 4} />
      })}
      <line x1="50" y1="50" x2={50 + Math.sin(a) * 21} y2={50 - Math.cos(a) * 21} stroke="#2a2017" strokeWidth="7" strokeLinecap="round" />
      <line x1="50" y1="50" x2="50" y2="17" stroke="#2a2017" strokeWidth="4" strokeLinecap="round" />
      <circle cx="50" cy="50" r="5" fill={color} />
    </svg>
  )
}

/** Picture of any value: room photo, object photo, clock or motive icon.
 *  `moves` adds an arrow that tells the place someone left from the place they went to. */
export function Pic({ cat, value, size, moves }: { cat: Category; value: NamedValue; size: number; moves?: boolean }) {
  const Dir = cat === 'before' ? LogOut : LogIn
  const Icon = value.icon ? ICONS[value.icon] : null
  return (
    <span className="ta-pic" style={{ width: size, height: size, background: value.pano ? '#333' : `${CAT_COLOR[cat]}1f` }}>
      {value.pano ? <img src={roomUrl(value.pano)} alt="" style={{ objectFit: 'cover' }} />
        : value.img ? <img src={objectUrl(value.img)} alt="" style={{ objectFit: 'contain', padding: size * 0.07 }} />
          : Icon ? <Icon size={size * 0.62} color={CAT_COLOR[cat]} />
            : <Clock hour={parseInt(value.name, 10)} size={size * 0.9} />}
      {moves && value.pano && <span className="ta-dir" style={{ background: CAT_COLOR[cat] }}><Dir size={Math.max(10, size * 0.27)} strokeWidth={2.8} /></span>}
    </span>
  )
}

/** Tappable list of values with pictures. */
export function ValuePicker({ cat, values, picked, onPick }: {
  cat: Category; values: NamedValue[]; picked?: number; onPick: (i: number) => void
}) {
  return (
    <div className="ta-vals" style={{ '--c': CAT_COLOR[cat] } as React.CSSProperties}>
      {values.map((v, i) => (
        <button key={v.name} type="button" className="ta-val" aria-pressed={picked === i} onClick={() => onPick(i)}>
          <Pic cat={cat} value={v} size={60} />{v.name}
        </button>
      ))}
    </div>
  )
}

export function ClueSlip({ c, clue, source }: { c: CaseData; clue: Clue; source?: string }) {
  return (
    <div className="ta-slip">
      <div className="ta-refs">{refsOf(clue).map((r, i) => <Pic key={i} cat={r.cat} value={c.values[r.cat][r.val]} size={44} moves={c.rules.moves} />)}</div>
      <p>{clueText(c, clue)}{source && <small>{source}</small>}</p>
    </div>
  )
}

/** Your half of a torn clue, or the whole clue once both halves are found. */
export function TornSlip({ c, clue, role, whole, partner }: { c: CaseData; clue: Clue; role: DetRole; whole: boolean; partner: string }) {
  if (whole) return <ClueSlip c={c} clue={clue} source="Thư xé đôi, đã ghép đủ hai nửa" />
  return <div className={`ta-half ${role}`}>{tornText(c, clue)[role]}<small>Thư bị xé. {partner} sẽ tìm thấy nửa kia.</small></div>
}

export function NoteSlip({ note, source }: { note: CodeNote; source?: string }) {
  const { digits, exact, misplaced } = note.hint, absent = digits.length - exact - misplaced
  return (
    <div className="ta-slip">
      <StickyNote size={26} color="#b9781b" style={{ flex: 'none' }} />
      <div style={{ flex: 1 }}>
        <div className="ta-digits">{digits.map((d, i) => <b key={i}>{d}</b>)}</div>
        <p style={{ marginTop: 7 }}>
          {exact + misplaced === 0 && 'Cả dãy không có số nào nằm trong mã.'}
          {exact > 0 && <><b>{exact}</b> số đã đúng vị trí. </>}
          {misplaced > 0 && <><b>{misplaced}</b> số có trong mã nhưng phải đổi sang vị trí khác. </>}
          {exact + misplaced > 0 && absent > 0 && <><b>{absent}</b> số còn lại không có trong mã.</>}
          {source && <small>{source}</small>}
        </p>
      </div>
    </div>
  )
}

export function Dial({ value, max, min = 0, onChange, label }: {
  value: number; min?: number; max: number; onChange: (v: number) => void; label: string
}) {
  const span = max - min + 1
  const turn = (d: number) => onChange(min + ((value - min + d + span) % span))
  return (
    <div className="ta-dial" role="group" aria-label={label}>
      <button type="button" onClick={() => turn(1)} aria-label={`${label}: tăng`}><ChevronUp /></button>
      <b aria-live="polite">{value}</b>
      <button type="button" onClick={() => turn(-1)} aria-label={`${label}: giảm`}><ChevronDown /></button>
    </div>
  )
}
