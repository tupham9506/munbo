import { useEffect, useMemo, useState } from 'react'
import { LogOut, MessageCircle } from 'lucide-react'
import {
  closeCase, joinDetectiveRoom, onConnection, onDetChat, onDetectiveRoom, patchGame, recordVerdict, sendDetChat, startCase, wrongPrint,
  type DetChatMessage,
} from '../../services/detectiveFirebase'
import { boardFor, LOCK_REASON, nextGoal, type PanelId } from './board'
import { CAMPAIGN_SIZES, generateCase, type DetRole, type Difficulty } from './case'
import Chat from './Chat'
import { useDraft } from './draft'
import Ending from './Ending'
import Lobby from './Lobby'
import { lettersFor } from './minigames'
import Accuse from './panels/Accuse'
import CaseFile from './panels/CaseFile'
import { LettersPanel, MachinePanel } from './panels/Finale'
import FloorPlan from './panels/FloorPlan'
import Grid from './panels/Grid'
import { ChestPanel, CipherPanel, LabPanel } from './panels/Locks'
import Notebook from './panels/Notebook'
import Rooms from './panels/Rooms'
import Witnesses from './panels/Witnesses'
import PhaserBoard from './PhaserBoard'
import { isOpen, type GameState, type LockId, type RoomState } from './state'
import './detective.css'

interface Props {
  roomId: string
  playerName: string
  onExit: () => void
  /** Take back a seat in this room under the name it was first taken with. */
  onRename: (name: string) => void
}

export default function DetectiveGame({ roomId, playerName, onExit, onRename }: Props) {
  const [role, setRole] = useState<DetRole | 'full' | 'error' | null>(null)
  const [room, setRoom] = useState<RoomState | null>(null)
  const [log, setLog] = useState<DetChatMessage[]>([])
  const [chatOpen, setChatOpen] = useState(false)
  const [read, setRead] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    joinDetectiveRoom(roomId, playerName).then(r => { if (alive) setRole(r) }, () => { if (alive) setRole('error') })
    let messages: DetChatMessage[] = []
    const offRoom = onDetectiveRoom(roomId, setRoom)
    const offChat = onDetChat(roomId, m => { messages = [...messages, m]; setLog(messages) })
    return () => { alive = false; offRoom(); offChat() }
  }, [roomId, playerName])

  // draw under the iPhone's notch and home bar; the styles keep clear of both
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]')
    if (!meta) return
    const before = meta.content
    meta.content = `${before}, viewport-fit=cover`
    return () => { meta.content = before }
  }, [])

  // messages from before this visit do not count as new
  const [opened] = useState(() => Date.now())
  const unread = chatOpen ? 0 : log.filter((m, i) => m.player !== playerName && m.time > opened && i >= (read ?? 0)).length

  // say so when the network is gone for more than a moment, because nothing is saved until it is back
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    let t = 0
    const off = onConnection(on => { clearTimeout(t); if (on) setOffline(false); else t = window.setTimeout(() => setOffline(true), 3000) })
    return () => { clearTimeout(t); off() }
  }, [])

  const game = room?.game ?? null
  const partner = room?.players.find(p => p.role !== role)?.name ?? ''
  let body: React.ReactNode
  if (role === 'full' || role === 'error') {
    body = (
      <div className="ta-end"><div className="ta-end-in">
        <h2>{role === 'full' ? 'Phòng đã đủ người' : 'Không vào được phòng'}</h2>
        {role === 'full' && room ? (
          <>
            <p>Nếu bạn đang chơi dở ở phòng này, hãy chọn đúng tên cũ để chơi tiếp. Mọi thứ đã tìm được vẫn còn.</p>
            {room.players.map(p => <button key={p.role} type="button" className="ta-btn wide" onClick={() => { setRole(null); onRename(p.name) }}>Tôi là {p.name}</button>)}
          </>
        ) : <p>Kiểm tra mạng rồi thử vào lại.</p>}
        <button type="button" className="ta-btn wide quiet" onClick={onExit}>Quay lại</button>
      </div></div>
    )
  } else if (!role || !room) {
    body = <p style={{ color: '#e9cf98', textAlign: 'center', marginTop: '40vh' }}>Đang mở hồ sơ…</p>
  } else if (!game) {
    body = <Lobby room={room} role={role} roomId={roomId} onStart={(d, ch) => startCase(roomId, d, ch, null)} />
  } else {
    body = <Play key={game.seed} g={game} role={role} partner={partner} roomId={roomId} />
  }

  return (
    <div className="ta-root">
      {body}
      {role !== 'full' && role !== 'error' && (
        <div className="ta-bar">
          <button type="button" className="ta-icon" onClick={onExit} aria-label="Rời phòng"><LogOut size={19} /></button>
          <div className="ta-bar-title">{offline ? <><b>Mất mạng</b><span>Đang nối lại, đừng đóng trang</span></> : game && role && <GameTitle g={game} partner={partner} />}</div>
          <button type="button" className="ta-icon" aria-label={unread ? `Trò chuyện, ${unread} tin mới` : 'Trò chuyện'}
            onClick={() => { setChatOpen(!chatOpen); setRead(log.length) }}>
            <MessageCircle size={20} />{unread > 0 && <span className="ta-dot">{unread}</span>}
          </button>
        </div>
      )}
      {chatOpen && <Chat log={log} me={playerName} onSend={t => sendDetChat(roomId, playerName, t)} onClose={() => { setChatOpen(false); setRead(log.length) }} />}
    </div>
  )
}

function GameTitle({ g, partner }: { g: GameState; partner: string }) {
  return <><b>Vụ {g.chapter + 1}</b><span>{partner ? `Cùng ${partner}` : 'Đồng đội đã rời phòng'}</span></>
}

/** One case, from the first room to the verdict. */
function Play({ g, role, partner, roomId }: { g: GameState; role: DetRole; partner: string; roomId: string }) {
  const c = useMemo(() => generateCase(g.seed, g.chapter, CAMPAIGN_SIZES[g.difficulty][g.chapter] ?? 4), [g.seed, g.chapter, g.difficulty])
  const letters = useMemo(() => lettersFor(roomId), [roomId])
  const [panel, setPanel] = useDraft<PanelId | null>({ g, role }, 'panel', null)
  const [notice, setNotice] = useState('')
  const [looking, setLooking] = useState(false)
  const over = g.verdict === 'solved' || g.verdict === 'cold'

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 3200)
    return () => clearTimeout(t)
  }, [notice])

  const config = useMemo(() => boardFor(c, g, role), [c, g, role])
  const goal = nextGoal(c, g, role, partner)
  const failed = () => setNotice('Chưa lưu được. Kiểm tra mạng rồi thử lại.')
  const open = (id: string) => {
    if (id === 'people') id = isOpen(c, g, 'witness') ? 'witness' : 'case'
    if (id in LOCK_REASON && !isOpen(c, g, id as LockId)) setNotice(LOCK_REASON[id as LockId])
    else setPanel(id as PanelId)
  }
  const start = (d: Difficulty, chapter: number) => { startCase(roomId, d, chapter, g.seed).catch(failed) }
  const props = {
    c, g, role, partner,
    patch: (v: Record<string, unknown>) => { patchGame(roomId, v).catch(failed) },
    onClose: () => setPanel(null),
  }
  return (
    <>
      <PhaserBoard config={config} onTap={open} paused={panel !== null || (over && !looking)} />
      <nav className="ta-keys" aria-label="Bàn điều tra">
        {config.cards.map(x => <button key={x.id} type="button" onClick={() => open(x.id)}>{x.title}{x.state === 'locked' ? ' (đang khóa)' : ''}</button>)}
      </nav>
      <div className="ta-goal" role="status">
        {notice ? <div>{notice}</div> : (
          <><div><b>{goal.title}.</b> {goal.text}</div><button type="button" className="ta-btn" onClick={() => open(goal.open)}>Mở</button></>
        )}
      </div>
      {panel === 'case' && <CaseFile {...props} />}
      {panel === 'rooms' && <Rooms {...props} />}
      {panel === 'notes' && <Notebook {...props} />}
      {panel === 'cipher' && <CipherPanel {...props} />}
      {panel === 'lab' && <LabPanel {...props} onWrongPrint={t => { wrongPrint(roomId, t).catch(failed) }} />}
      {panel === 'witness' && <Witnesses {...props} />}
      {panel === 'chest' && <ChestPanel {...props} />}
      {panel === 'grid' && <Grid {...props} />}
      {panel === 'map' && c.doors && <FloorPlan {...props} />}
      {panel === 'letters' && <LettersPanel {...props} letters={letters} />}
      {panel === 'machine' && <MachinePanel {...props} letters={letters} />}
      {panel === 'accuse' && !over && <Accuse {...props} onVerdict={right => recordVerdict(roomId, right)} />}
      {over && !looking && (
        <Ending c={c} g={g}
          onNext={() => start(g.difficulty, g.chapter + 1)}
          onRetry={() => start(g.difficulty, g.chapter)}
          onLobby={() => { closeCase(roomId).catch(failed) }}
          onLook={() => { setPanel(null); setLooking(true) }} />
      )}
      {over && looking && (
        <button type="button" className="ta-btn" style={{ position: 'absolute', zIndex: 16, right: 12, top: 66 }} onClick={() => setLooking(false)}>Xem kết quả</button>
      )}
    </>
  )
}
