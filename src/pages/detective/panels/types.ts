import type { CaseData, DetRole } from '../case'
import type { GameState } from '../state'

/** What every panel gets. */
export interface PanelProps {
  c: CaseData
  g: GameState
  role: DetRole
  /** Partner's name, for "ask … " texts. */
  partner: string
  /** Write single values of the shared game, e.g. { 'trust/s0': 1 }. */
  patch: (values: Record<string, unknown>) => void
  onClose: () => void
}
