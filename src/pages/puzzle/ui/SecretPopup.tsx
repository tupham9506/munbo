import type { Role } from '../types'
import { BTN, Panel } from './shared'

export function SecretPopup({ secret, role, onBack }: {
  secret: { icon: string; aText: string; bText: string }; role: Role; onBack: () => void
}) {
  const text = role === 'A' ? secret.aText : secret.bText
  const A = '#d4a853'
  return (
    <Panel title="Phát hiện!" icon={secret.icon} onBack={onBack} accent={A} bg="radial-gradient(ellipse at 50% 50%, #1a1408, #060c14)">
      <div style={{
        padding: '14px 12px', borderRadius: 12,
        background: `${A}08`, border: `1px solid ${A}15`,
        borderLeft: `3px solid ${A}40`,
      }}>
        <span style={{ color: '#e2e0d8', fontSize: 13, fontWeight: 600, lineHeight: '1.5' }}>{text}</span>
      </div>
      <div style={{ textAlign: 'center', marginTop: 10 }}>
        <span style={{ fontSize: 11, color: '#665' }}>Manh mối đã thêm vào nhật ký 📓</span>
      </div>
    </Panel>
  )
}
