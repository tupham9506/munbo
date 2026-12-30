import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import { PreloadScene, Room1Scene, Room2Scene, Room3Scene, Room4Scene, Room5Scene, Room6Scene, Room7Scene, Room8Scene, ROOM_OBJECTS, ROOM_SECRETS } from './scenes'

const SCENE_MAP: Record<number, string> = { 1: 'Room1', 2: 'Room2', 3: 'Room3', 4: 'Room4', 5: 'Room5', 6: 'Room6', 7: 'Room7', 8: 'Room8' }

interface Props {
  currentRoom: number
  solvedPuzzles: Record<string, boolean>
  foundSecrets: Record<string, boolean>
  onObjectClick: (id: string) => void
  inputDisabled?: boolean
}

export default function PhaserGame({ currentRoom, solvedPuzzles, foundSecrets, onObjectClick, inputDisabled }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const roomRef = useRef(0)

  useEffect(() => {
    if (!containerRef.current) return

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#060810',
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
      scene: [PreloadScene, Room1Scene, Room2Scene, Room3Scene, Room4Scene, Room5Scene, Room6Scene, Room7Scene, Room8Scene],
      render: { pixelArt: true },
      autoFocus: false,
      input: false,
    })

    gameRef.current = game

    game.events.once('ready', () => {
      if (game.canvas) game.canvas.style.pointerEvents = 'none'
    })
    game.events.once('assetsReady', () => {
      (game as unknown as Record<string, boolean>).__assetsReady = true
    })
    return () => { game.destroy(true); gameRef.current = null }
  }, [])

  useEffect(() => {
    const game = gameRef.current
    if (!game || currentRoom < 1 || currentRoom > 8) return
    if (roomRef.current === currentRoom) return
    roomRef.current = currentRoom

    const sceneKey = SCENE_MAP[currentRoom]

    const tryStart = () => {
      if (!(game as unknown as Record<string, boolean>).__assetsReady) {
        setTimeout(tryStart, 100)
        return
      }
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
  const secrets = ROOM_SECRETS[currentRoom] || []

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: 200, maxHeight: 400, position: 'relative' }}>
      {/* Puzzle object buttons */}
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
            background: 'transparent',
            border: 'none',
            borderRadius: 16,
          }}
        />
      ))}

      {/* Secret spot buttons (smaller, subtle) */}
      {!inputDisabled && secrets.map(sec => {
        const found = foundSecrets[sec.id]
        return (
          <div
            key={sec.id}
            onTouchEnd={(e) => { e.preventDefault(); onObjectClick(sec.id) }}
            onClick={() => onObjectClick(sec.id)}
            style={{
              position: 'absolute',
              left: `${sec.xPct * 100 - 4}%`,
              top: `${sec.yPct * 100 - 4}%`,
              width: '8%',
              height: '8%',
              minWidth: 32,
              minHeight: 32,
              zIndex: 10,
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              background: found ? 'rgba(212,168,83,0.1)' : 'transparent',
              borderRadius: 12,
              border: found ? '1px solid rgba(212,168,83,0.2)' : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {found && <span style={{ fontSize: 14, pointerEvents: 'none' }}>{sec.label}</span>}
          </div>
        )
      })}
    </div>
  )
}
