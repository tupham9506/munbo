import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import { Room1Scene, Room2Scene, Room3Scene, Room4Scene, ROOM_OBJECTS } from './scenes'

const SCENE_MAP: Record<number, string> = { 1: 'Room1', 2: 'Room2', 3: 'Room3', 4: 'Room4' }

interface Props {
  currentRoom: number
  solvedPuzzles: Record<string, boolean>
  onObjectClick: (id: string) => void
  inputDisabled?: boolean
}

export default function PhaserGame({ currentRoom, solvedPuzzles, onObjectClick, inputDisabled }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const roomRef = useRef(0)

  useEffect(() => {
    if (!containerRef.current) return

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#0a0a14',
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
      scene: [Room1Scene, Room2Scene, Room3Scene, Room4Scene],
      autoFocus: false,
      input: false,
    })

    gameRef.current = game

    // Prevent canvas from capturing any touch events
    game.events.once('ready', () => {
      if (game.canvas) game.canvas.style.pointerEvents = 'none'
    })
    return () => { game.destroy(true); gameRef.current = null }
  }, [])

  useEffect(() => {
    const game = gameRef.current
    if (!game || currentRoom < 1 || currentRoom > 4) return
    if (roomRef.current === currentRoom) return
    roomRef.current = currentRoom

    const sceneKey = SCENE_MAP[currentRoom]

    const tryStart = () => {
      const scene = game.scene.getScene(sceneKey)
      if (scene) {
        for (const key of Object.values(SCENE_MAP)) {
          if (key !== sceneKey && game.scene.isActive(key)) game.scene.stop(key)
        }
        game.scene.start(sceneKey, { solved: solvedPuzzles })
      } else {
        setTimeout(tryStart, 100)
      }
    }

    if (game.isBooted) {
      tryStart()
    } else {
      game.events.once('ready', tryStart)
    }
  }, [currentRoom, solvedPuzzles])

  const objects = ROOM_OBJECTS[currentRoom] || []

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: 200, maxHeight: 400, position: 'relative' }}>
      {!inputDisabled && objects.map(obj => (
        <div
          key={obj.id}
          onTouchEnd={(e) => { e.preventDefault(); onObjectClick(obj.id) }}
          onClick={() => onObjectClick(obj.id)}
          style={{
            position: 'absolute',
            left: `${obj.xPct * 100 - 12}%`,
            top: `${obj.yPct * 100 - 12}%`,
            width: '24%',
            height: '24%',
            zIndex: 10,
            cursor: 'pointer',
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
            background: solvedPuzzles[obj.id] ? 'rgba(74,222,128,0.08)' : 'rgba(212,168,83,0.08)',
            borderRadius: 16,
            border: `1.5px solid ${solvedPuzzles[obj.id] ? 'rgba(74,222,128,0.2)' : 'rgba(212,168,83,0.15)'}`,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            paddingBottom: 4,
          }}
        >
          <span style={{
            fontSize: 11,
            color: solvedPuzzles[obj.id] ? '#4ade80' : '#d4a853',
            fontWeight: 600,
            textShadow: '0 1px 3px rgba(0,0,0,0.8)',
            pointerEvents: 'none',
          }}>
            {obj.label} {solvedPuzzles[obj.id] ? '✓' : ''}
          </span>
        </div>
      ))}
    </div>
  )
}
