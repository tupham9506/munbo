import { useEffect, useMemo, useRef, useState } from 'react'
import { MessageCircle, Send, LogOut } from 'lucide-react'
import {
  joinDetectiveRoom, onDetectiveRoom, startDetectiveGame, patchDetective,
  sendDetChat, onDetChat, type DetectiveState, type DetRole, type DetChatMessage,
} from '../../services/detectiveFirebase'
import { generateCase } from './case'
import type { BoardCard, BoardConfig } from './DetectiveScene'
import PhaserBoard from './PhaserBoard'
import { NOIR, TAP } from './ui'
import {
  CaseFilePanel, CluesPanel, DeductionPanel, CipherPanel, AccusationPanel,
} from './panels'

const CASE_SIZE = 5

type PanelId = 'case' | 'clues' | 'grid' | 'cipher' | 'accuse' | null

export default function DetectiveGame({ roomId, playerName, onExit }: {
  roomId: string; playerName: string; onExit: () => void
}) {
  const [role, setRole] = useState<DetRole | 'full' | null>(null)
  const [state, setState] = useState<DetectiveState | null>(null)
  const [panel, setPanel] = useState<PanelId>(null)
  const [chat, setChat] = useState<DetChatMessage[]>([])
  const [chatOpen, setChatOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)

  // join once
  useEffect(() => {
    let active = true
    joinDetectiveRoom(roomId, playerName).then(r => { if (active) setRole(r) })
    return () => { active = false }
  }, [roomId, playerName])

  // subscribe
  useEffect(() => {
    const unsub = onDetectiveRoom(roomId, setState)
    const unsubChat = onDetChat(roomId, m => setChat(prev => [...prev, m]))
    return () => { unsub(); unsubChat() }
  }, [roomId])

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [chat, chatOpen])

  const started = !!state?.startedAt && !!state?.seed
  const caseData = useMemo(() => (state?.seed ? generateCase(state.seed, CASE_SIZE) : null), [state?.seed])

  const patch = (p: Record<string, unknown>) => { patchDetective(roomId, p) }

  async function handleStart() {
    await startDetectiveGame(roomId, roomId, CASE_SIZE)
  }

  function sendChat() {
    const t = draft.trim()
    if (!t) return
    sendDetChat(roomId, playerName, t)
    setDraft('')
  }

  // ── board config (hub — every card always reopenable) ──
  const boardConfig: BoardConfig | null = useMemo(() => {
    if (!caseData || !state) return null
    const cipherDone = !!state.cipherSolved
    const solved = state.verdict === 'solved'
    const cards: BoardCard[] = [
      { id: 'case', kind: 'case', x: 800, y: 150, w: 340, h: 150, rot: -0.02,
        title: 'HỒ SƠ VỤ ÁN', subtitle: 'Nhấn để đọc tình huống' },
      { id: 'clues', kind: 'clues', x: 300, y: 400, w: 300, h: 160, rot: 0.03,
        title: `MANH MỐI — THÁM TỬ ${role}`, subtitle: 'Bằng chứng riêng của bạn' },
      { id: 'grid', kind: 'grid', x: 800, y: 460, w: 300, h: 150, rot: 0.01,
        title: 'BẢNG SUY LUẬN', subtitle: 'Đánh dấu ✓/✗ cùng nhau' },
      { id: 'cipher', kind: 'cipher', x: 1300, y: 400, w: 300, h: 160, rot: -0.03,
        title: 'MẨU GIẤY MÃ HÓA', subtitle: cipherDone ? 'Đã giải' : 'Tìm ra hiện trường', done: cipherDone },
      { id: 'accuse', kind: 'accuse', x: 800, y: 800, w: 340, h: 150, rot: 0.02,
        title: 'LỜI BUỘC TỘI', subtitle: solved ? 'Vụ án khép lại' : 'Nói ra hung thủ', done: solved },
    ]
    // suspect flavor cards along the bottom
    caseData.config.suspects.forEach((s, i) => {
      cards.push({
        id: `s${i}`, kind: 'suspect',
        x: 360 + i * 230, y: 1010, w: 200, h: 120, rot: (i % 2 ? 0.04 : -0.04),
        title: s, subtitle: 'Kẻ tình nghi',
      })
    })
    const strings: [string, string][] = [
      ['case', 'cipher'], ['case', 'grid'], ['case', 'clues'],
      ['grid', 'accuse'], ['cipher', 'accuse'],
    ]
    return { cards, strings, worldW: 1600, worldH: 1160, title: 'PHÒNG TRỌNG ÁN' }
  }, [caseData, state, role])

  // ── render states ──
  if (role === null) return <Splash text="Đang vào phòng…" />
  if (role === 'full') return <Splash text="Phòng đã đủ 2 thám tử." button={{ label: 'Thoát', onClick: onExit }} />

  if (!started) {
    return (
      <Splash text={`Phòng ${roomId} · Bạn là Thám tử ${role}`}
        sub="Vụ án trinh thám cho 2 người. Khi cả hai đã vào, một người bắt đầu."
        button={{ label: 'Bắt đầu điều tra', onClick: handleStart }}
        button2={{ label: 'Thoát', onClick: onExit }} />
    )
  }

  if (!caseData || !boardConfig || !state) return <Splash text="Đang mở hồ sơ…" />

  const onTap = (id: string) => {
    if (id.startsWith('s')) { setPanel('case'); return }
    setPanel(id as PanelId)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0c0a08', overflow: 'hidden' }}>
      <PhaserBoard config={boardConfig} onTap={onTap} paused={panel !== null} />

      {/* top bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 12px',
        background: 'linear-gradient(180deg, rgba(6,5,4,0.85), transparent)',
      }}>
        <div style={{ fontFamily: 'Georgia, serif', color: NOIR.paper, fontSize: 13, fontWeight: 700 }}>
          🕵️ Thám tử {role}
          {state.verdict === 'solved' && <span style={{ color: NOIR.brass, marginLeft: 8 }}>· ĐÃ PHÁ ÁN</span>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setChatOpen(o => !o)} style={iconBtn}>
            <MessageCircle size={16} color={NOIR.paper} />
          </button>
          <button type="button" onClick={onExit} style={iconBtn}>
            <LogOut size={16} color={NOIR.paper} />
          </button>
        </div>
      </div>

      {/* hint strip */}
      {panel === null && (
        <div style={{
          position: 'absolute', bottom: 10, left: 0, right: 0, zIndex: 20, textAlign: 'center',
          pointerEvents: 'none',
        }}>
          <span style={{
            fontFamily: '"Courier New", monospace', fontSize: 11, color: '#b8a888',
            background: 'rgba(6,5,4,0.6)', padding: '4px 10px', borderRadius: 12,
          }}>Kéo để di chuyển · chạm vào tài liệu để mở</span>
        </div>
      )}

      {/* panels */}
      {panel === 'case' && <CaseFilePanel c={caseData} cipherSolved={!!state.cipherSolved} onClose={() => setPanel(null)} />}
      {panel === 'clues' && <CluesPanel c={caseData} role={role} onClose={() => setPanel(null)} />}
      {panel === 'grid' && <DeductionPanel c={caseData} state={state} patch={patch} onClose={() => setPanel(null)} />}
      {panel === 'cipher' && <CipherPanel c={caseData} role={role} state={state} patch={patch} onClose={() => setPanel(null)} />}
      {panel === 'accuse' && <AccusationPanel c={caseData} state={state} patch={patch} onClose={() => setPanel(null)} />}

      {/* chat */}
      {chatOpen && (
        <div style={{
          position: 'absolute', right: 10, top: 48, bottom: 10, width: 260, zIndex: 40,
          background: 'rgba(14,11,8,0.96)', borderRadius: 12, border: `1px solid ${NOIR.brass}44`,
          display: 'flex', flexDirection: 'column', boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        }}>
          <div style={{ padding: '8px 12px', borderBottom: `1px solid ${NOIR.brass}33`, fontFamily: 'Georgia, serif', color: NOIR.brass, fontSize: 12, fontWeight: 700 }}>
            Bộ đàm
          </div>
          <div className="det-scroll" style={{ flex: 1, overflowY: 'auto', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {chat.map((m, i) => (
              <div key={i} style={{ fontSize: 12, lineHeight: 1.35 }}>
                <span style={{ color: m.player === playerName ? NOIR.brass : '#9fb8d8', fontWeight: 700 }}>{m.player}: </span>
                <span style={{ color: '#d8cdb8' }}>{m.text}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div style={{ display: 'flex', gap: 6, padding: 8, borderTop: `1px solid ${NOIR.brass}22` }}>
            <input value={draft} onChange={e => setDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') sendChat() }}
              placeholder="Nhắn đồng đội…"
              style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 7, padding: '7px 9px', color: NOIR.paper, fontSize: 12, outline: 'none' }} />
            <button type="button" onClick={sendChat} style={{ ...TAP, width: 34, borderRadius: 7, background: NOIR.crimson, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Send size={14} color={NOIR.paper} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const iconBtn: React.CSSProperties = {
  ...TAP, width: 34, height: 34, borderRadius: 17,
  background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center',
}

function Splash({ text, sub, button, button2 }: {
  text: string; sub?: string
  button?: { label: string; onClick: () => void }
  button2?: { label: string; onClick: () => void }
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'radial-gradient(ellipse at 50% 30%, #1a140e, #060504)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 16, padding: 24, textAlign: 'center',
    }}>
      <div style={{ fontSize: 40 }}>🕵️</div>
      <div style={{ fontFamily: 'Georgia, serif', color: NOIR.paper, fontSize: 18, fontWeight: 700, maxWidth: 360 }}>{text}</div>
      {sub && <div style={{ fontFamily: 'Georgia, serif', color: '#9f8f6e', fontSize: 13, maxWidth: 340, lineHeight: 1.5 }}>{sub}</div>}
      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        {button && (
          <button type="button" onClick={button.onClick} style={{
            ...TAP, padding: '11px 22px', borderRadius: 8, background: NOIR.crimson, color: NOIR.paper,
            fontFamily: 'Georgia, serif', fontSize: 15, fontWeight: 700, boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
          }}>{button.label}</button>
        )}
        {button2 && (
          <button type="button" onClick={button2.onClick} style={{
            ...TAP, padding: '11px 22px', borderRadius: 8, background: 'transparent', color: '#9f8f6e',
            border: '1px solid #9f8f6e55', fontFamily: 'Georgia, serif', fontSize: 15,
          }}>{button2.label}</button>
        )}
      </div>
    </div>
  )
}
