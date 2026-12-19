import { initializeApp } from 'firebase/app'
import { getDatabase, ref, push, onChildAdded, onValue, get, set, runTransaction, type DatabaseReference } from 'firebase/database'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
}

const app = initializeApp(firebaseConfig)
export const db = getDatabase(app)

export interface WordEntry {
  word: string
  player: string
  time: number
}

function roomRef(roomId: string): DatabaseReference {
  return ref(db, `rooms/${roomId}/words`)
}

export function onRoomWords(roomId: string, callback: (words: WordEntry[]) => void): () => void {
  const unsubscribe = onValue(roomRef(roomId), (snapshot) => {
    const data = snapshot.val()
    callback(data ? Object.values(data) : [])
  })
  return unsubscribe
}

export async function getRoomWords(roomId: string): Promise<WordEntry[]> {
  const snapshot = await get(roomRef(roomId))
  const data = snapshot.val()
  return data ? Object.values(data) : []
}

export async function addWord(roomId: string, word: string, player: string): Promise<void> {
  const wordsRef = roomRef(roomId)

  await runTransaction(wordsRef, (current) => {
    const words: WordEntry[] = current ? Object.values(current) : []
    const exists = words.some(w => w.word.toLowerCase() === word.toLowerCase())
    if (exists) return undefined

    words.push({ word, player, time: Date.now() })
    return words
  })
}

export async function addWords(roomId: string, newWords: string[], player: string): Promise<{ added: string[]; skipped: string[] }> {
  const wordsRef = roomRef(roomId)
  const added: string[] = []
  const skipped: string[] = []

  await runTransaction(wordsRef, (current) => {
    const words: WordEntry[] = current ? Object.values(current) : []
    const existing = new Set(words.map(w => w.word.toLowerCase()))

    for (const w of newWords) {
      const lower = w.toLowerCase()
      if (existing.has(lower)) {
        skipped.push(w)
      } else {
        existing.add(lower)
        words.push({ word: w, player, time: Date.now() })
        added.push(w)
      }
    }

    return words
  })

  return { added, skipped }
}

export interface ReactionEntry {
  emoji: string
  player: string
  time: number
}

export function sendReaction(roomId: string, emoji: string, player: string): void {
  const reactRef = ref(db, `rooms/${roomId}/reactions`)
  push(reactRef, { emoji, player, time: Date.now() })
}

export function onReaction(roomId: string, callback: (r: ReactionEntry) => void): () => void {
  const reactRef = ref(db, `rooms/${roomId}/reactions`)
  let initial = true
  const unsub = onChildAdded(reactRef, (snapshot) => {
    if (initial) return
    const data = snapshot.val()
    if (data) callback(data)
  })
  setTimeout(() => { initial = false }, 1000)
  return unsub
}

export async function createRoom(roomId: string): Promise<void> {
  const wordsRef = roomRef(roomId)
  const snapshot = await get(wordsRef)
  if (!snapshot.exists()) {
    await set(wordsRef, [])
  }
}
