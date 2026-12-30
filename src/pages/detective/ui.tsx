import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

// Local-first synced state: optimistic local update, server reconciles
// when no local write is pending (prevents Firebase echo from breaking
// touch tracking mid-interaction — same lesson as game 1).
export function useSynced<T extends Record<string, unknown>>(
  server: T,
  onPatch: (p: Record<string, unknown>) => void,
) {
  const [local, setLocal] = useState<T>(server)
  const pending = useRef(false)
  useEffect(() => {
    if (!pending.current) setLocal(server)
    pending.current = false
  }, [server])
  const patch = (p: Record<string, unknown>) => {
    setLocal(prev => ({ ...prev, ...p } as T))
    pending.current = true
    onPatch(p)
  }
  return [local, patch] as const
}

export const NOIR = {
  paper: '#e8dcc0',
  paperDim: '#d4c7a6',
  ink: '#241c12',
  inkSoft: '#5a4b34',
  crimson: '#b33024',
  crimsonDim: '#8f2a20',
  brass: '#caa64a',
  green: '#3c7a4a',
  felt: '#1a140e',
}

export const TAP: React.CSSProperties = {
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
  cursor: 'pointer',
  userSelect: 'none',
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  padding: 0,
  margin: 0,
}

let _styled = false
function ensureStyles() {
  if (_styled) return
  _styled = true
  const s = document.createElement('style')
  s.textContent = `
@keyframes det-in{0%{opacity:0;transform:translateY(12px) scale(.98)}100%{opacity:1;transform:none}}
@keyframes det-stamp{0%{opacity:0;transform:scale(2) rotate(-18deg)}60%{opacity:1;transform:scale(.9) rotate(-10deg)}100%{transform:scale(1) rotate(-10deg)}}
@keyframes det-flick{0%,100%{opacity:1}50%{opacity:.55}}
.det-scroll::-webkit-scrollbar{width:8px}
.det-scroll::-webkit-scrollbar-thumb{background:#8f2a2066;border-radius:4px}
`
  document.head.appendChild(s)
}

// Full-screen noir modal shell. Content is a paper sheet on dark felt.
export function NoirModal({ title, subtitle, onClose, children, accent = NOIR.crimson }: {
  title: string
  subtitle?: string
  onClose: () => void
  children: React.ReactNode
  accent?: string
}) {
  ensureStyles()
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 50,
      background: 'radial-gradient(ellipse at 50% 0%, rgba(40,30,18,0.75), rgba(6,5,4,0.92))',
      display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
      padding: '16px 12px', overflowY: 'auto',
    }} className="det-scroll">
      <div style={{
        width: '100%', maxWidth: 440,
        background: `linear-gradient(170deg, ${NOIR.paper}, ${NOIR.paperDim})`,
        borderRadius: 10, padding: '0 0 18px',
        boxShadow: '0 24px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,0,0,0.3)',
        animation: 'det-in 0.28s ease-out',
        position: 'relative',
      }}>
        {/* header */}
        <div style={{
          padding: '14px 16px 12px', borderBottom: `2px solid ${accent}`,
          display: 'flex', alignItems: 'flex-start', gap: 10,
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: 19, fontWeight: 700, color: NOIR.ink, lineHeight: 1.2 }}>
              {title}
            </div>
            {subtitle && (
              <div style={{ fontFamily: '"Courier New", monospace', fontSize: 11, color: NOIR.inkSoft, marginTop: 3 }}>
                {subtitle}
              </div>
            )}
          </div>
          <button type="button" onClick={onClose} style={{
            ...TAP, width: 30, height: 30, borderRadius: 15,
            background: 'rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <X size={16} color={NOIR.ink} />
          </button>
        </div>
        <div style={{ padding: '14px 16px 0' }}>{children}</div>
      </div>
    </div>
  )
}

export function Stamp({ text, color = NOIR.green }: { text: string; color?: string }) {
  ensureStyles()
  return (
    <div style={{
      display: 'inline-block', padding: '6px 14px', border: `3px solid ${color}`,
      borderRadius: 6, color, fontFamily: '"Courier New", monospace', fontWeight: 800,
      fontSize: 16, letterSpacing: 1.5, transform: 'rotate(-10deg)',
      animation: 'det-stamp 0.5s ease-out', textTransform: 'uppercase',
    }}>{text}</div>
  )
}

export function NoirButton({ children, onClick, disabled, kind = 'solid', accent = NOIR.crimson }: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  kind?: 'solid' | 'ghost'
  accent?: string
}) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} style={{
      ...TAP,
      padding: '9px 16px', borderRadius: 7, fontSize: 13, fontWeight: 700,
      fontFamily: 'Georgia, serif',
      opacity: disabled ? 0.4 : 1,
      color: kind === 'solid' ? NOIR.paper : accent,
      background: kind === 'solid' ? accent : 'transparent',
      border: kind === 'solid' ? 'none' : `1.5px solid ${accent}`,
      boxShadow: kind === 'solid' ? '0 2px 8px rgba(0,0,0,0.25)' : 'none',
    }}>{children}</button>
  )
}
