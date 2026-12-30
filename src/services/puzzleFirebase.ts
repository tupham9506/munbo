import { ref, onValue, onChildAdded, update, push, runTransaction, set } from 'firebase/database'
import { db } from './firebase'

export interface PuzzlePlayer {
  role: 'A' | 'B'
  joinedAt: number
}

export interface ChatMessage {
  player: string
  text: string
  time: number
}

export async function joinPuzzleRoom(roomId: string, playerName: string): Promise<'A' | 'B' | 'full'> {
  const playersRef = ref(db, `puzzleRooms/${roomId}/players`)
  const txResult = await runTransaction(playersRef, (current) => {
    const players: Record<string, PuzzlePlayer> = current || {}
    if (players[playerName]) return players
    const count = Object.keys(players).length
    if (count >= 2) return undefined
    players[playerName] = { role: count === 0 ? 'A' : 'B', joinedAt: Date.now() }
    return players
  })
  if (!txResult.committed) return 'full'
  const players = txResult.snapshot.val() as Record<string, PuzzlePlayer> | null
  if (!players?.[playerName]) return 'full'
  return players[playerName].role
}

export function onPuzzleRoom(roomId: string, callback: (data: Record<string, unknown> | null) => void): () => void {
  return onValue(ref(db, `puzzleRooms/${roomId}`), (snap) => callback(snap.val() as Record<string, unknown> | null))
}

export async function startPuzzleGame(roomId: string): Promise<void> {
  await update(ref(db, `puzzleRooms/${roomId}`), {
    currentRoom: 1,
    startedAt: Date.now(),
    'puzzles/r1_mirror': { solved: false, inputs: [null, null, null, null] },
    'puzzles/r1_painting': { solved: false, cells: new Array(16).fill(false) },
    'puzzles/r2_books': { solved: false, order: [0, 1, 2, 3, 4] },
    'puzzles/r2_globe': { solved: false, lat: 0, lng: 0 },
    'puzzles/r3_potion': { solved: false, mixed: [] },
    'puzzles/r3_wires': { solved: false, connections: [null, null, null, null] },
    'puzzles/r4_lock1': { solved: false, code: ['', '', '', '', '', ''] },
    'puzzles/r4_lock2': { solved: false, sequence: [null, null, null, null, null, null] },
    'puzzles/r4_lock3': { solved: false, hour: 0, minute: 0 },
  })
}

export async function updatePuzzleData(roomId: string, puzzleId: string, data: Record<string, unknown>): Promise<void> {
  await update(ref(db, `puzzleRooms/${roomId}/puzzles/${puzzleId}`), data)
}

export async function advanceRoom(roomId: string, nextRoom: number): Promise<void> {
  const updates: Record<string, unknown> = { currentRoom: nextRoom }
  if (nextRoom === 5) updates.completedAt = Date.now()
  await update(ref(db, `puzzleRooms/${roomId}`), updates)
}

export function sendPuzzleChat(roomId: string, player: string, text: string): void {
  push(ref(db, `puzzleChat/${roomId}`), { player, text, time: Date.now() })
}

export function onPuzzleChat(roomId: string, callback: (msg: ChatMessage) => void): () => void {
  const chatRef = ref(db, `puzzleChat/${roomId}`)
  let initial = true
  const unsub = onChildAdded(chatRef, (snap) => {
    if (initial) return
    const data = snap.val()
    if (data) callback(data)
  })
  setTimeout(() => { initial = false }, 1000)
  return unsub
}

// ── Room lobby (shared room list) ──

export interface LobbyRoom {
  id: string
  game: string
  createdBy: string
  createdAt: number
  hasPassword: boolean
  password?: string
}

export async function createLobbyRoom(game: string, roomId: string, playerName: string, password: string): Promise<void> {
  const lobbyRef = ref(db, `lobby/${game}/${roomId}`)
  await update(lobbyRef, {
    id: roomId,
    game,
    createdBy: playerName,
    createdAt: Date.now(),
    hasPassword: !!password,
    ...(password ? { password } : {}),
  })
  // Reset old game data so the room starts fresh
  await set(ref(db, `puzzleRooms/${roomId}`), null)
  await set(ref(db, `puzzleChat/${roomId}`), null)
}

export function onLobbyRooms(game: string, callback: (rooms: LobbyRoom[]) => void): () => void {
  return onValue(ref(db, `lobby/${game}`), (snap) => {
    const data = snap.val() as Record<string, LobbyRoom> | null
    callback(data ? Object.values(data).sort((a, b) => b.createdAt - a.createdAt) : [])
  })
}
