import { ref, onValue, update, runTransaction, set, push, onChildAdded } from 'firebase/database'
import { db } from './firebase'

export type DetRole = 'A' | 'B'

export interface DetectivePlayer {
  role: DetRole
  joinedAt: number
}

export interface DetChatMessage {
  player: string
  text: string
  time: number
}

// Shared, synced game state. `-1` means "unset" everywhere so Firebase
// never has to store null inside arrays (which it would drop).
export interface DetectiveState {
  seed?: string
  startedAt?: number
  // shared deduction matrix marks: marks[cat][suspect][val] = 0 unknown, 1 yes, 2 no
  marks?: Record<string, number[][]>
  // shared final assignment attempt: assign[cat][suspect] = val or -1
  assign?: Record<string, number[]>
  // cipher decoder input (A1Z26 letters as indices 0..25, -1 unset)
  cipherInput?: number[]
  cipherSolved?: boolean
  // accusation (both deduced from the solved grid + decoded crime scene)
  accusedSuspect?: number
  accusedMotive?: number
  verdict?: 'none' | 'wrong' | 'solved'
  players?: Record<string, DetectivePlayer>
}

export async function joinDetectiveRoom(roomId: string, playerName: string): Promise<DetRole | 'full'> {
  const playersRef = ref(db, `detectiveRooms/${roomId}/players`)
  const tx = await runTransaction(playersRef, (cur) => {
    const players: Record<string, DetectivePlayer> = cur || {}
    if (players[playerName]) return players
    const count = Object.keys(players).length
    if (count >= 2) return undefined
    players[playerName] = { role: count === 0 ? 'A' : 'B', joinedAt: Date.now() }
    return players
  })
  if (!tx.committed) return 'full'
  const players = tx.snapshot.val() as Record<string, DetectivePlayer> | null
  if (!players?.[playerName]) return 'full'
  return players[playerName].role
}

export function onDetectiveRoom(roomId: string, cb: (s: DetectiveState | null) => void): () => void {
  return onValue(ref(db, `detectiveRooms/${roomId}`), (snap) => cb(snap.val() as DetectiveState | null))
}

export async function startDetectiveGame(roomId: string, seed: string, n: number): Promise<void> {
  const blankMarks = () => Array.from({ length: n }, () => new Array(n).fill(0))
  await update(ref(db, `detectiveRooms/${roomId}`), {
    seed,
    startedAt: Date.now(),
    marks: { location: blankMarks(), time: blankMarks(), motive: blankMarks() },
    assign: {
      location: new Array(n).fill(-1),
      time: new Array(n).fill(-1),
      motive: new Array(n).fill(-1),
    },
    cipherInput: [],
    cipherSolved: false,
    accusedSuspect: -1,
    accusedMotive: -1,
    verdict: 'none',
  })
}

export async function patchDetective(roomId: string, data: Record<string, unknown>): Promise<void> {
  await update(ref(db, `detectiveRooms/${roomId}`), data)
}

export function sendDetChat(roomId: string, player: string, text: string): void {
  push(ref(db, `detectiveChat/${roomId}`), { player, text, time: Date.now() })
}

export function onDetChat(roomId: string, cb: (m: DetChatMessage) => void): () => void {
  const r = ref(db, `detectiveChat/${roomId}`)
  let initial = true
  const unsub = onChildAdded(r, (snap) => {
    if (initial) return
    const d = snap.val()
    if (d) cb(d)
  })
  setTimeout(() => { initial = false }, 1000)
  return unsub
}

export async function resetDetectiveRoom(roomId: string): Promise<void> {
  await set(ref(db, `detectiveRooms/${roomId}`), null)
  await set(ref(db, `detectiveChat/${roomId}`), null)
}
