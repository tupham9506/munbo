import { useEffect, useRef, useState } from 'react'
import { addWord, onRoomWords, type WordEntry } from '../services/firebase'

export default function TuLayGame({ roomId, playerName }: { roomId: string; playerName: string }) {
  const [words, setWords] = useState<WordEntry[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const unsubscribe = onRoomWords(roomId, (data) => {
      setWords(data)
      setConnected(true)
    })
    return unsubscribe
  }, [roomId])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [words])

  const isDuplicate = words.some(w => w.word.toLowerCase() === input.trim().toLowerCase())

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || isDuplicate) return

    setLoading(true)
    setError('')
    try {
      await addWord(roomId, trimmed, playerName)
      setInput('')
    } catch {
      setError('Lỗi gửi dữ liệu. Thử lại!')
    } finally {
      setLoading(false)
    }
  }

  const isMine = (w: WordEntry) => w.player === playerName

  return (
    <div className="flex flex-col h-screen bg-surface-950 text-white">
      {/* Header */}
      <div className="glass px-4 py-3 flex items-center justify-between shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-base">🔤</span>
            <h1 className="font-semibold text-sm truncate">Từ Láy</h1>
          </div>
          <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
            Phòng <span className="text-zinc-400 font-mono">{roomId}</span> · {playerName}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono text-primary-400 bg-primary-500/10 px-2.5 py-1 rounded-lg border border-primary-500/20">
            {words.length}
          </span>
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-zinc-600 animate-pulse'}`} title={connected ? 'Đã kết nối' : 'Đang kết nối...'} />
        </div>
      </div>

      {/* Word list */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {words.length === 0 && connected && (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600">
            <div className="text-4xl mb-3 opacity-50">🔤</div>
            <p className="text-sm">Chưa có từ nào</p>
            <p className="text-xs mt-1">Hãy bắt đầu nhập từ láy!</p>
          </div>
        )}
        {!connected && (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600">
            <svg className="w-6 h-6 animate-spin mb-3 text-primary-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-sm">Đang kết nối...</p>
          </div>
        )}
        {words.map((w, i) => (
          <div
            key={i}
            className={`flex items-end gap-2 animate-slide-up ${isMine(w) ? 'flex-row-reverse' : ''}`}
            style={{ animationDelay: `${Math.min(i * 0.03, 0.5)}s` }}
          >
            <div
              className={`max-w-[70%] px-3.5 py-2 text-sm ${
                isMine(w)
                  ? 'bg-gradient-to-br from-primary-600 to-primary-500 text-white rounded-2xl rounded-br-md shadow-sm shadow-primary-500/20'
                  : 'bg-surface-800 text-zinc-100 rounded-2xl rounded-bl-md border border-surface-700/50'
              }`}
            >
              <p className="font-medium">{w.word}</p>
            </div>
            <span className="text-[10px] text-zinc-600 mb-1 shrink-0">{w.player}</span>
          </div>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center animate-slide-up">
          {error}
        </div>
      )}

      {/* Duplicate warning */}
      {input.trim() && isDuplicate && (
        <div className="mx-4 mb-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs text-center animate-fade-in">
          Từ này đã được nhập rồi!
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2 p-3 glass border-t border-white/5 safe-bottom">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Nhập từ láy..."
          className={`flex-1 px-4 py-2.5 rounded-full bg-surface-800/80 text-white text-sm placeholder-zinc-600 outline-none border transition-colors ${
            isDuplicate
              ? 'border-red-500/50 focus:border-red-500/70'
              : 'border-transparent focus:border-primary-500/50'
          }`}
          disabled={loading}
          autoFocus
        />
        <button
          type="submit"
          disabled={loading || !input.trim() || isDuplicate}
          className="w-10 h-10 rounded-full bg-gradient-to-r from-primary-600 to-primary-500 text-white flex items-center justify-center active:scale-90 disabled:opacity-30 disabled:active:scale-100 transition-all shadow-sm shadow-primary-600/20 shrink-0"
        >
          {loading ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
            </svg>
          )}
        </button>
      </form>
    </div>
  )
}
