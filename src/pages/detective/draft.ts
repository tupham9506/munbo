import { useState } from 'react'
import { STATE_VERSION } from './state'

/** The case and the player a draft belongs to. */
export interface DraftOf { g: { seed: string }; role: string }

const slot = (role: string) => `munbo_ta_draft_${role}`

function load({ g, role }: DraftOf): Record<string, unknown> {
  try {
    const d = JSON.parse(localStorage.getItem(slot(role)) ?? 'null')
    if (d?.v === STATE_VERSION && d.seed === g.seed && d.values && typeof d.values === 'object') return d.values
  } catch { /* storage blocked or damaged: start clean */ }
  return {}
}

/**
 * Like useState, but still there after the page is closed and opened again.
 * For half-finished input on this phone only; everything found or solved is in the database.
 * A new case starts with empty drafts.
 */
export function useDraft<T>(of: DraftOf, name: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    const saved = load(of)
    return name in saved ? saved[name] as T : initial
  })
  return [value, (next: T) => {
    setValue(next)
    try {
      localStorage.setItem(slot(of.role), JSON.stringify({ v: STATE_VERSION, seed: of.g.seed, values: { ...load(of), [name]: next } }))
    } catch { /* storage full or blocked: the game still works */ }
  }]
}
