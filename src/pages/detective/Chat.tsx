import { useEffect, useRef, useState } from 'react'
import { Send, X } from 'lucide-react'
import type { DetChatMessage } from '../../services/detectiveFirebase'

export default function Chat({ log, me, onSend, onClose }: { log: DetChatMessage[]; me: string; onSend: (t: string) => void; onClose: () => void }) {
  const [draft, setDraft] = useState('')
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }) }, [log.length])
  return (
    <section className="ta-chat" aria-label="Trò chuyện">
      <header>Trò chuyện<button type="button" className="ta-icon" onClick={onClose} aria-label="Đóng trò chuyện"><X size={20} /></button></header>
      <ul ref={list}>
        {log.length === 0 && <li>Chưa có tin nhắn. Kể cho đồng đội nghe bạn thấy gì nhé.</li>}
        {log.map((m, i) => <li key={`${m.time}-${i}`} className={m.player === me ? 'me' : ''}>{m.player !== me && <small>{m.player}</small>}{m.text}</li>)}
      </ul>
      <form onSubmit={e => { e.preventDefault(); const t = draft.trim(); if (t) { onSend(t); setDraft('') } }}>
        <input value={draft} onChange={e => setDraft(e.target.value)} maxLength={300} placeholder="Nhắn cho đồng đội" aria-label="Tin nhắn" />
        <button type="submit" className="ta-icon" aria-label="Gửi"><Send size={19} /></button>
      </form>
    </section>
  )
}
