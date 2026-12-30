import { limitToLast, onChildAdded, onValue, push, query, ref, runTransaction, set, update } from 'firebase/database'
import type { DetRole, Difficulty } from '../pages/detective/case'
import { MAX_STRIKES, newGame, readRoom, starsFor, type GameState, type RoomState } from '../pages/detective/state'
import { db } from './firebase'

export interface DetChatMessage { player: string; text: string; time: number }

const room = (roomId: string, path = '') => ref(db, `detectiveRooms/${roomId}${path && `/${path}`}`)
const chat = (roomId: string) => ref(db, `detectiveChat/${roomId}`)
/** Characters the database does not allow in keys. */
const safeKey = (name: string) => name.replace(/[.#$/[\]]/g, '_') || '_'

export async function joinDetectiveRoom(roomId: string, playerName: string): Promise<DetRole | 'full'> {
  const key = safeKey(playerName)
  const tx = await runTransaction(room(roomId, 'players'), (cur: Record<string, { role: DetRole }> | null) => {
    const players = cur ?? {}
    if (players[key]) return players
    const taken = Object.values(players).map(p => p.role)
    if (taken.length >= 2) return undefined
    return { ...players, [key]: { role: taken.includes('A') ? 'B' : 'A', name: playerName, joinedAt: Date.now() } }
  })
  const mine = tx.snapshot.val()?.[key] as { role: DetRole } | undefined
  return mine?.role ?? 'full'
}

export function onDetectiveRoom(roomId: string, cb: (s: RoomState) => void): () => void {
  return onValue(room(roomId), snap => cb(readRoom(snap.val())))
}

/** Whether this device is connected to the database right now. */
export const onConnection = (cb: (on: boolean) => void): (() => void) =>
  onValue(ref(db, '.info/connected'), snap => cb(snap.val() !== false))

/**
 * Start a case, unless the partner already started another one:
 * `replacing` is the seed this player saw when pressing the button.
 */
export async function startCase(roomId: string, difficulty: Difficulty, chapter: number, replacing: string | null): Promise<void> {
  const seed = `${chapter}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  await runTransaction(room(roomId, 'game'), (cur: Partial<GameState> | null) => {
    const current = readRoom({ game: cur }).game?.seed ?? null
    // `cur` is null on the first local guess, the server then sends the real one
    if (cur !== null && current !== replacing) return undefined
    return newGame(difficulty, chapter, seed)
  })
}

/** Leave the case and go back to the lobby (stars are kept). */
export const closeCase = (roomId: string) => set(room(roomId, 'game'), null)

/** Write single values, so the two players never overwrite each other. */
export const patchGame = (roomId: string, values: Record<string, unknown>) => update(room(roomId, 'game'), values)

/** A wrong print brings a new line-up. Only counts for the line-up it was about. */
export async function wrongPrint(roomId: string, tries: number): Promise<void> {
  await runTransaction(room(roomId, 'game/printTries'), (cur: number | null) => {
    if (cur === null && tries > 0) return cur   // not loaded yet: ask the server first
    return (cur ?? 0) === tries ? tries + 1 : undefined
  })
}

export async function recordVerdict(roomId: string, right: boolean): Promise<void> {
  const tx = await runTransaction(room(roomId, 'game'), (cur: Partial<GameState> | null) => {
    if (!cur) return cur
    if (cur.verdict === 'solved' || cur.verdict === 'cold') return undefined
    if (right) return { ...cur, verdict: 'solved' as const }
    const strikes = (cur.strikes ?? 0) + 1
    return { ...cur, strikes, verdict: strikes >= MAX_STRIKES ? 'cold' as const : 'wrong' as const }
  })
  const game = readRoom({ game: tx.snapshot.val() }).game
  if (tx.committed && game?.verdict === 'solved') {
    await runTransaction(room(roomId, `stars/c${game.chapter}`), (cur: number | null) => Math.max(cur ?? 0, starsFor(game)))
  }
}

export function sendDetChat(roomId: string, player: string, text: string): void {
  void push(chat(roomId), { player, text, time: Date.now() })
}
export function onDetChat(roomId: string, cb: (m: DetChatMessage) => void): () => void {
  return onChildAdded(query(chat(roomId), limitToLast(60)), snap => {
    const m = snap.val() as Partial<DetChatMessage> | null
    if (m && typeof m.text === 'string') cb({ player: String(m.player ?? '?'), text: m.text, time: Number(m.time) || 0 })
  })
}
