import { useState } from 'react'

interface HomeProps {
  onJoin: (roomId: string, playerName: string) => void
}

export default function Home({ onJoin }: HomeProps) {
  const [roomId, setRoomId] = useState('')
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('player_name') || '')

  function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    if (!roomId.trim() || !playerName.trim()) return
    localStorage.setItem('player_name', playerName.trim())
    onJoin(roomId.trim().toLowerCase(), playerName.trim())
  }

  function generateRoomId() {
    const id = Math.random().toString(36).substring(2, 8)
    setRoomId(id)
  }

  return (
    <div className="min-h-screen bg-surface-950 text-white flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primary-600/20 rounded-full blur-[100px] animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-purple-500/15 rounded-full blur-[80px] animate-float-delay" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-700/10 rounded-full blur-[120px] animate-pulse-glow" />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="text-center mb-10 animate-slide-up">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 mb-4 shadow-lg shadow-primary-500/25">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 48 46">
              <path d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">munbo</h1>
          <p className="text-sm text-zinc-500 mt-1">Mini Games Platform</p>
        </div>

        {/* Game card */}
        <div className="glass rounded-2xl p-5 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-lg shrink-0">
              🔤
            </div>
            <div>
              <h2 className="font-semibold text-[15px]">Từ Láy</h2>
              <p className="text-xs text-zinc-500">Thi nhau gõ từ láy, không được trùng!</p>
            </div>
          </div>

          <form onSubmit={handleJoin} className="space-y-3">
            <div>
              <label className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider mb-1.5 block">
                Tên của bạn
              </label>
              <input
                type="text"
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
                placeholder="Nhập tên..."
                className="w-full px-4 py-2.5 rounded-xl bg-surface-800/80 text-white placeholder-zinc-600 outline-none border border-transparent focus:border-primary-500/50 transition-colors text-sm"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider mb-1.5 block">
                Mã phòng
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={roomId}
                  onChange={e => setRoomId(e.target.value)}
                  placeholder="Nhập mã phòng..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-surface-800/80 text-white placeholder-zinc-600 outline-none border border-transparent focus:border-primary-500/50 transition-colors text-sm"
                />
                <button
                  type="button"
                  onClick={generateRoomId}
                  className="px-3 rounded-xl bg-surface-800/80 text-zinc-400 hover:text-primary-400 active:scale-95 transition-all border border-transparent hover:border-primary-500/30"
                  title="Tạo mã ngẫu nhiên"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={!roomId.trim() || !playerName.trim()}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-sm font-semibold active:scale-[0.98] disabled:opacity-30 disabled:active:scale-100 transition-all mt-1 shadow-lg shadow-primary-600/20 hover:shadow-primary-500/30"
            >
              Vào phòng
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-zinc-600 mt-5 animate-fade-in" style={{ animationDelay: '0.3s' }}>
          Chia sẻ mã phòng cho bạn bè để chơi cùng!
        </p>
      </div>
    </div>
  )
}
