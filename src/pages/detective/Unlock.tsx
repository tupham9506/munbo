import { useMemo, useRef, useState } from 'react'
import { Scissors } from 'lucide-react'
import { objectUrl } from './assets'
import { TOOLS, type ToolId } from './case'
import { Tip } from './ui'

interface Props { tool: ToolId; text: string; wires: number[]; partner: string; onDone: () => void }

/** Pointer position inside a box, with arrow keys as a second way to move it. */
function usePoint(start: { x: number; y: number }) {
  const [at, setAt] = useState(start)
  const box = useRef<HTMLDivElement>(null)
  const move = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    // on a phone the light sits above the finger, otherwise the finger hides the words
    setAt({ x: e.clientX - r.left, y: e.clientY - r.top - (e.pointerType === 'touch' ? 62 : 0) })
  }
  const keys = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]
    if (!d) return
    e.preventDefault()
    e.stopPropagation()
    const r = box.current!.getBoundingClientRect()
    setAt(p => ({ x: Math.max(0, Math.min(r.width, p.x + d[0])), y: Math.max(0, Math.min(r.height, p.y + d[1])) }))
  }
  return { at, bind: { ref: box, onPointerDown: move, onPointerMove: move, onKeyDown: keys, tabIndex: 0 } }
}

function Lens({ text }: { text: string }) {
  const { at, bind } = usePoint({ x: 70, y: 74 })
  const k = 0.3, left = 18, top = 62             // the note, printed at 30% size
  const note = <p className="ta-micro">{text}</p>
  return (
    <div className="ta-stage" {...bind} aria-label="Rê kính lúp để đọc">
      <div style={{ position: 'absolute', left, top, filter: 'blur(2.6px)', transform: `scale(${k})`, transformOrigin: '0 0' }}>{note}</div>
      <div className="ta-glass" style={{ clipPath: `circle(66px at ${at.x}px ${at.y}px)` }}>
        <div style={{ position: 'absolute', left: at.x - (at.x - left) / k, top: at.y - (at.y - top) / k }}>{note}</div>
      </div>
      <i className="ta-rim" style={{ left: at.x, top: at.y }} />
    </div>
  )
}

function Torch({ text }: { text: string }) {
  const { at, bind } = usePoint({ x: 70, y: 50 })
  return (
    <div className="ta-stage dark" {...bind} aria-label="Rê đèn pin để đọc">
      <p>{text}</p>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at ${at.x}px ${at.y}px, #ffe9a838 0, #1a120a55 44px, #070504 84px)` }} />
    </div>
  )
}

const COLS = 9, ROWS = 5
function Lamp({ text, onReady }: { text: string; onReady: () => void }) {
  const [warm, setWarm] = useState<ReadonlySet<number>>(new Set())
  const box = useRef<HTMLDivElement>(null)
  const heat = (cells: number[]) => {
    const next = new Set([...warm, ...cells])
    if (next.size === warm.size) return
    // once most of the sheet is warm, the rest follows
    if (next.size >= COLS * ROWS * 0.7) { for (let i = 0; i < COLS * ROWS; i++) next.add(i); onReady() }
    setWarm(next)
  }
  const move = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    const cx = ((e.clientX - r.left) / r.width) * COLS, cy = ((e.clientY - r.top) / r.height) * ROWS
    heat(Array.from({ length: COLS * ROWS }, (_, i) => i).filter(i => Math.hypot((i % COLS) + 0.5 - cx, Math.floor(i / COLS) + 0.5 - cy) < 1.25))
  }
  return (
    <div className="ta-stage ink" ref={box} tabIndex={0} onPointerDown={move} onPointerMove={move} aria-label="Rê đèn dầu trên tờ giấy để hơ nóng"
      onKeyDown={e => { if (e.key === 'Enter' || e.key.startsWith('Arrow')) { e.preventDefault(); e.stopPropagation(); heat([...Array(COLS * ROWS).keys()].filter(i => !warm.has(i)).slice(0, 4)) } }}>
      <p>{text}</p>
      <div className="ta-sheet-cells" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {Array.from({ length: COLS * ROWS }, (_, i) => <i key={i} style={{ opacity: warm.has(i) ? 0 : 1 }} />)}
      </div>
    </div>
  )
}

export const WIRES = [{ name: 'vàng', color: '#e0aa2b' }, { name: 'đỏ', color: '#c43a2e' }, { name: 'xanh', color: '#2f74b8' }]
export const wireOrder = (wires: number[]) => wires.map(w => WIRES[w].name).join(', rồi ')

function Wires({ order, partner, onReady }: { order: number[]; partner: string; onReady: () => void }) {
  const [cut, setCut] = useState<number[]>([])
  const [snapped, setSnapped] = useState(false)
  const snip = (w: number) => {
    if (order[cut.length] !== w) { setCut([]); setSnapped(true); return }
    const next = [...cut, w]
    setCut(next)
    setSnapped(false)
    if (next.length === order.length) onReady()
  }
  return (
    <>
      <div className="ta-stage box">
        {WIRES.map((w, i) => (
          <button key={w.name} type="button" className="ta-wire" disabled={cut.includes(i)} onClick={() => snip(i)} aria-label={`Cắt dây ${w.name}`}>
            <i style={{ background: w.color }} /><Scissors size={20} /><i style={{ background: w.color }} />
          </button>
        ))}
      </div>
      {snapped ? <Tip kind="bad">Sai thứ tự, dây tự siết lại từ đầu.</Tip> : <Tip>Phải cắt đúng thứ tự. {partner || 'Đồng đội'} thấy thứ tự khắc trên cán kìm.</Tip>}
    </>
  )
}

/** Using a tool on a locked find. Each tool works in its own way. */
export default function Unlock({ tool, text, wires, partner, onDone }: Props) {
  // lens and torch can be read straight away; the other two take some work first
  const [ready, setReady] = useState(tool === 'lens' || tool === 'torch')
  const how = useMemo(() => ({
    lens: 'Rê kính lúp dọc theo dòng chữ.', torch: 'Rê đèn pin để soi từng chỗ.',
    lamp: 'Rê đèn dầu khắp tờ giấy cho nóng lên.', pliers: 'Cắt ba sợi dây thép.',
  })[tool], [tool])
  return (
    <div className="ta-unlock">
      <div className="ta-row" style={{ flexWrap: 'nowrap' }}><img src={objectUrl(TOOLS[tool].img)} alt="" style={{ width: 46, height: 46, objectFit: 'contain' }} /><b>{how}</b></div>
      {tool === 'lens' && <Lens text={text} />}
      {tool === 'torch' && <Torch text={text} />}
      {tool === 'lamp' && <Lamp text={text} onReady={() => setReady(true)} />}
      {tool === 'pliers' && <Wires order={wires} partner={partner} onReady={() => setReady(true)} />}
      <button type="button" className="ta-btn wide" disabled={!ready} onClick={onDone}>{tool === 'pliers' ? 'Mở hộp' : 'Ghi vào sổ tay'}</button>
    </div>
  )
}
