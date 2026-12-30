import { useState, useEffect, useRef } from 'react'
import { ChevronLeft } from 'lucide-react'

export function useLocalState<T extends Record<string, unknown>>(
  serverState: T,
  onUpdate: (d: Record<string, unknown>) => void,
) {
  const [local, setLocal] = useState<T>(serverState)
  const pendingRef = useRef(false)
  useEffect(() => {
    if (!pendingRef.current) setLocal(serverState)
    pendingRef.current = false
  }, [serverState])
  const update = (patch: Record<string, unknown>) => {
    setLocal(prev => ({ ...prev, ...patch } as T))
    pendingRef.current = true
    onUpdate(patch)
  }
  return [local, update] as const
}

export function padArray<T>(arr: T[] | undefined, len: number, fill: T): T[] {
  if (!arr || !Array.isArray(arr)) return new Array(len).fill(fill)
  return Array.from({ length: len }, (_, i) => arr[i] ?? fill)
}

let _injected = false
export function ensureStyles() {
  if (_injected) return
  _injected = true
  const s = document.createElement('style')
  s.textContent = `
@keyframes pp-scan{0%{top:-50px}100%{top:calc(100% + 50px)}}
@keyframes pp-pulse{0%,100%{opacity:.4}50%{opacity:1}}
@keyframes pp-blink{0%,100%{opacity:1}50%{opacity:.15}}
@keyframes pp-pop{0%{transform:scale(.95)}60%{transform:scale(1.04)}100%{transform:scale(1)}}
`
  document.head.appendChild(s)
}

export const BTN: React.CSSProperties = {
  touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent',
  padding: 0, margin: 0, outline: 'none', cursor: 'pointer',
  appearance: 'none' as never, background: 'none', border: 'none',
  fontFamily: 'inherit',
}

export function Panel({ title, icon, onBack, accent, bg, children, footer }: {
  title: string; icon: string; onBack: () => void; solved?: boolean
  accent: string; bg: string; children: React.ReactNode; footer?: React.ReactNode
}) {
  ensureStyles()
  return (
    <div style={{ padding: '10px 10px 0' }}>
      <div style={{
        background: bg, border: `1px solid ${accent}22`, borderRadius: 20,
        padding: '14px 14px 18px', backdropFilter: 'blur(16px)',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.02, pointerEvents: 'none',
          backgroundImage: `linear-gradient(${accent} 1px, transparent 1px), linear-gradient(90deg, ${accent} 1px, transparent 1px)`,
          backgroundSize: '28px 28px',
        }} />
        <div style={{ position: 'absolute', top: 0, left: 30, right: 30, height: 1, background: `linear-gradient(90deg, transparent, ${accent}50, transparent)` }} />
        <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
        <div style={{ position: 'relative', zIndex: 2, marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button type="button" onClick={onBack} style={{
            ...BTN, width: 30, height: 30, borderRadius: 8,
            background: `${accent}0d`, border: `1px solid ${accent}20`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}><ChevronLeft size={15} color={accent} /></button>
          {footer}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 14 }}>{icon}</span>
            <span style={{ fontWeight: 600, fontSize: 10, color: `${accent}80`, letterSpacing: 0.3 }}>{title}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ClueBox({ clues, accent }: { clues: string[]; accent: string }) {
  const [open, setOpen] = useState(true)
  return (
    <button type="button" onClick={() => setOpen(v => !v)} style={{
      ...BTN, width: '100%', textAlign: 'left' as const,
      background: `${accent}06`, borderLeft: `3px solid ${accent}40`,
      borderRadius: '0 10px 10px 0', padding: '7px 10px', marginBottom: 10,
      display: 'block',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <div style={{ width: 5, height: 5, borderRadius: 3, background: accent, animation: 'pp-pulse 2s ease-in-out infinite' }} />
        <span style={{ fontSize: 9, color: accent, fontWeight: 700, letterSpacing: 1 }}>TÍN HIỆU {open ? '▾' : '▸'}</span>
      </div>
      {open && clues.map((c, i) => (
        <div key={i} style={{ display: 'flex', gap: 5, marginTop: 3 }}>
          <span style={{ fontSize: 9, color: `${accent}99`, fontFamily: 'monospace', marginTop: 1 }}>▸</span>
          <span style={{ fontSize: 11, color: '#a09888', lineHeight: '1.4' }}>{c}</span>
        </div>
      ))}
    </button>
  )
}

export function SuccessBar({ text }: { text: string }) {
  return (
    <div style={{
      marginTop: 10, padding: '8px 12px', borderRadius: 10, textAlign: 'center',
      background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)',
      animation: 'pp-pop 0.4s ease-out',
    }}>
      <span style={{ color: '#4ade80', fontWeight: 700, fontSize: 13 }}>{text}</span>
    </div>
  )
}

export function ProgressBar({ current, total, accent }: { current: number; total: number; accent: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
      <span style={{ fontSize: 9, color: accent, fontFamily: 'monospace', fontWeight: 700 }}>{current}/{total}</span>
      <div style={{ flex: 1, height: 3, background: `${accent}15`, borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ width: `${total ? (current / total) * 100 : 0}%`, height: '100%', background: accent, borderRadius: 2, transition: 'width 0.3s' }} />
      </div>
    </div>
  )
}
