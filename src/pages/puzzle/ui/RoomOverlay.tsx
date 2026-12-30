import { useState, useCallback } from 'react'
import { Eye, ZoomIn, ZoomOut } from 'lucide-react'
import { BTN, ensureStyles } from './shared'

interface InteractiveZone {
  id: string
  x: number
  y: number
  width: number
  height: number
  label: string
  icon: string
  type: 'puzzle' | 'secret' | 'item' | 'decoration'
  discovered?: boolean
  solved?: boolean
}

export function RoomOverlay({ zones, onZoneClick, currentRoom, accent = '#00d4ff' }: {
  zones: InteractiveZone[]
  onZoneClick: (zone: InteractiveZone) => void
  currentRoom: number
  accent?: string
}) {
  ensureStyles()
  const [scanMode, setScanMode] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [panX, setPanX] = useState(0)
  const [panY, setPanY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [lastTouch, setLastTouch] = useState<{ x: number; y: number } | null>(null)

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (zoom <= 1) return
    const t = e.touches[0]
    setLastTouch({ x: t.clientX, y: t.clientY })
    setDragging(true)
  }, [zoom])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!dragging || !lastTouch || zoom <= 1) return
    const t = e.touches[0]
    const dx = t.clientX - lastTouch.x
    const dy = t.clientY - lastTouch.y
    setPanX(prev => Math.max(-150, Math.min(150, prev + dx)))
    setPanY(prev => Math.max(-150, Math.min(150, prev + dy)))
    setLastTouch({ x: t.clientX, y: t.clientY })
  }, [dragging, lastTouch, zoom])

  const handleTouchEnd = useCallback(() => {
    setDragging(false)
    setLastTouch(null)
  }, [])

  const toggleZoom = () => {
    if (zoom > 1) {
      setZoom(1); setPanX(0); setPanY(0)
    } else {
      setZoom(1.8)
    }
  }

  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 5,
      pointerEvents: 'auto',
    }}
    onTouchStart={handleTouchStart}
    onTouchMove={handleTouchMove}
    onTouchEnd={handleTouchEnd}
    >
      <div style={{
        position: 'absolute', inset: 0,
        transform: `scale(${zoom}) translate(${panX / zoom}px, ${panY / zoom}px)`,
        transformOrigin: 'center center',
        transition: dragging ? 'none' : 'transform 0.3s ease-out',
      }}>
        {zones.map(zone => {
          const isSolved = zone.solved
          const isActive = zone.type === 'puzzle' || zone.type === 'secret' || zone.type === 'item'
          const show = scanMode || zone.type === 'puzzle' || zone.discovered

          if (!show) return null

          return (
            <button
              key={zone.id}
              type="button"
              onClick={(e) => { e.stopPropagation(); if (isActive) onZoneClick(zone) }}
              style={{
                ...BTN,
                position: 'absolute',
                left: `${zone.x}%`, top: `${zone.y}%`,
                width: `${zone.width}%`, height: `${zone.height}%`,
                borderRadius: 8,
                background: scanMode
                  ? zone.type === 'puzzle'
                    ? `${accent}12`
                    : zone.type === 'secret'
                      ? 'rgba(212,168,83,0.08)'
                      : zone.type === 'item'
                        ? 'rgba(74,222,128,0.08)'
                        : 'transparent'
                  : 'transparent',
                border: scanMode
                  ? `1.5px solid ${
                    zone.type === 'puzzle' ? `${accent}30`
                    : zone.type === 'secret' ? 'rgba(212,168,83,0.25)'
                    : zone.type === 'item' ? 'rgba(74,222,128,0.25)'
                    : 'transparent'
                  }` : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.3s',
                cursor: isActive ? 'pointer' : 'default',
              }}
            >
              {scanMode && (
                <div style={{
                  position: 'absolute', top: -20, left: '50%', transform: 'translateX(-50%)',
                  padding: '2px 6px', borderRadius: 4,
                  background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)',
                  whiteSpace: 'nowrap',
                }}>
                  <span style={{ fontSize: 8, color: '#888' }}>{zone.label}</span>
                </div>
              )}

              {isSolved && (
                <div style={{
                  position: 'absolute', bottom: -4, right: -4,
                  width: 12, height: 12, borderRadius: 6,
                  background: '#4ade80', border: '2px solid rgba(0,0,0,0.5)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <span style={{ fontSize: 7, color: '#000' }}>✓</span>
                </div>
              )}

              {zone.type === 'item' && !zone.discovered && scanMode && (
                <div style={{
                  width: 20, height: 20, borderRadius: 10,
                  background: 'rgba(74,222,128,0.15)', border: '1.5px solid rgba(74,222,128,0.4)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  animation: 'pp-pulse 1.5s ease-in-out infinite',
                }}>
                  <span style={{ fontSize: 10 }}>?</span>
                </div>
              )}
            </button>
          )
        })}
      </div>

      <div style={{
        position: 'absolute', top: 8, right: 8, display: 'flex', flexDirection: 'column', gap: 4, zIndex: 10,
      }}>
        <button type="button" onClick={() => setScanMode(v => !v)} style={{
          ...BTN, width: 32, height: 32, borderRadius: 16,
          background: scanMode ? `${accent}20` : 'rgba(0,0,0,0.5)',
          border: `1.5px solid ${scanMode ? `${accent}50` : 'rgba(255,255,255,0.1)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: scanMode ? `0 0 10px ${accent}20` : 'none',
          backdropFilter: 'blur(8px)',
        }}>
          <Eye size={14} color={scanMode ? accent : '#888'} />
        </button>
        <button type="button" onClick={toggleZoom} style={{
          ...BTN, width: 32, height: 32, borderRadius: 16,
          background: zoom > 1 ? `${accent}20` : 'rgba(0,0,0,0.5)',
          border: `1.5px solid ${zoom > 1 ? `${accent}50` : 'rgba(255,255,255,0.1)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(8px)',
        }}>
          {zoom > 1 ? <ZoomOut size={14} color={accent} /> : <ZoomIn size={14} color="#888" />}
        </button>
      </div>

      {scanMode && (
        <div style={{
          position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)',
          padding: '3px 10px', borderRadius: 12,
          background: 'rgba(0,0,0,0.7)', border: `1px solid ${accent}20`,
          backdropFilter: 'blur(8px)',
        }}>
          <span style={{ fontSize: 9, color: accent, fontWeight: 600, letterSpacing: 0.5 }}>CHẾ ĐỘ QUÉT</span>
        </div>
      )}
    </div>
  )
}

export function getRoomZones(room: number, solvedMap: Record<string, boolean>, foundSecrets: Record<string, boolean>): InteractiveZone[] {
  const puzzleIds: Record<number, { id: string; label: string; icon: string; x: number; y: number }[]> = {
    1: [
      { id: 'r1_starmap', label: 'Bản đồ sao', icon: '🔭', x: 10, y: 20 },
      { id: 'r1_freq', label: 'Bảng tín hiệu', icon: '🎵', x: 60, y: 25 },
    ],
    2: [
      { id: 'r2_switches', label: 'Bảng công tắc', icon: '💡', x: 15, y: 30 },
      { id: 'r2_tank', label: 'Bảng nối', icon: '🔗', x: 55, y: 35 },
    ],
    3: [
      { id: 'r3_reactor', label: 'Lò phản ứng', icon: '🔧', x: 20, y: 25 },
      { id: 'r3_wave', label: 'Bảng mã sóng', icon: '🎯', x: 60, y: 30 },
    ],
    4: [
      { id: 'r4_coords', label: 'Bảng mê cung', icon: '🏃', x: 10, y: 20 },
      { id: 'r4_dish', label: 'Bảng mật mã', icon: '🔤', x: 55, y: 25 },
    ],
    5: [
      { id: 'r5_cargo', label: 'Máy quét', icon: '👁️', x: 15, y: 25 },
      { id: 'r5_color', label: 'Bảng màu', icon: '🎨', x: 60, y: 30 },
    ],
    6: [
      { id: 'r6_launch', label: 'Bảng phóng', icon: '📋', x: 20, y: 20 },
      { id: 'r6_ignition', label: 'Bảng mã phóng', icon: '🔥', x: 55, y: 25 },
    ],
  }

  const zones: InteractiveZone[] = []

  for (const p of puzzleIds[room] ?? []) {
    zones.push({
      id: p.id, x: p.x, y: p.y, width: 24, height: 20,
      label: p.label, icon: p.icon, type: 'puzzle',
      solved: !!solvedMap[p.id],
    })
  }

  const secretPositions: Record<number, { id: string; x: number; y: number }[]> = {
    1: [{ id: 's1_1', x: 80, y: 60 }, { id: 's1_2', x: 5, y: 70 }],
    2: [{ id: 's2_1', x: 75, y: 55 }, { id: 's2_2', x: 35, y: 75 }],
    3: [{ id: 's3_1', x: 85, y: 45 }, { id: 's3_2', x: 10, y: 65 }],
    4: [{ id: 's4_1', x: 80, y: 65 }, { id: 's4_2', x: 40, y: 10 }],
    5: [{ id: 's5_1', x: 5, y: 50 }, { id: 's5_2', x: 90, y: 70 }],
    6: [{ id: 's6_1', x: 70, y: 55 }, { id: 's6_2', x: 15, y: 15 }],
  }

  for (const s of secretPositions[room] ?? []) {
    zones.push({
      id: s.id, x: s.x, y: s.y, width: 10, height: 12,
      label: '???', icon: '❓', type: 'secret',
      discovered: !!foundSecrets[s.id],
    })
  }

  const itemPositions: Record<number, { id: string; x: number; y: number; icon: string; label: string }[]> = {
    1: [
      { id: 'star_chart', x: 40, y: 60, icon: '🗺️', label: 'Bản đồ' },
      { id: 'pilot_log', x: 85, y: 15, icon: '📔', label: 'Nhật ký' },
    ],
    2: [
      { id: 'circuit_board', x: 40, y: 65, icon: '🔌', label: 'Bo mạch' },
      { id: 'battery_pack', x: 80, y: 70, icon: '🔋', label: 'Pin' },
    ],
    3: [
      { id: 'pipe_wrench', x: 45, y: 60, icon: '🔧', label: 'Cờ lê' },
      { id: 'code_fragment', x: 85, y: 65, icon: '🧩', label: 'Mảnh mã' },
    ],
    4: [
      { id: 'cipher_disk', x: 35, y: 55, icon: '🔮', label: 'Đĩa mã' },
      { id: 'walkie_talkie', x: 80, y: 10, icon: '📻', label: 'Bộ đàm' },
    ],
    5: [
      { id: 'scanner', x: 40, y: 60, icon: '🔍', label: 'Máy quét' },
      { id: 'uv_light', x: 85, y: 10, icon: '🔦', label: 'Đèn UV' },
    ],
    6: [
      { id: 'launch_sequence', x: 40, y: 55, icon: '📜', label: 'Trình tự' },
      { id: 'ignition_key', x: 85, y: 65, icon: '🔑', label: 'Chìa' },
    ],
  }

  for (const item of itemPositions[room] ?? []) {
    zones.push({
      id: item.id, x: item.x, y: item.y, width: 10, height: 12,
      label: item.label, icon: item.icon, type: 'item',
    })
  }

  return zones
}
