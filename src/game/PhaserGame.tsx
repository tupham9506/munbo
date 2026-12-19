import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import { Room1Scene, Room2Scene, Room3Scene, Room4Scene } from './scenes'
import { eventBus } from './eventBus'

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

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const cw = containerRef.current.clientWidth
    const ch = Math.min(containerRef.current.clientHeight, 400)

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: containerRef.current,
      width: cw * dpr,
      height: ch * dpr,
      backgroundColor: '#0a0a14',
      scale: {
        mode: Phaser.Scale.NONE,
        autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
      },
      scene: [Room1Scene, Room2Scene, Room3Scene, Room4Scene],
      autoFocus: false,
      input: { activePointers: 2, touch: { capture: false } },
      render: { antialias: true, pixelArt: false },
    })

    // Scale canvas via CSS for crisp Retina rendering
    const canvas = containerRef.current.querySelector('canvas')
    if (canvas) {
      canvas.style.width = cw + 'px'
      canvas.style.height = ch + 'px'
    }

    gameRef.current = game
    return () => { game.destroy(true); gameRef.current = null }
  }, [])

  // Listen for object clicks
  useEffect(() => {
    return eventBus.on('objectClicked', (id) => onObjectClick(id as string))
  }, [onObjectClick])

  // Start/switch scenes when room changes
  useEffect(() => {
    const game = gameRef.current
    if (!game || currentRoom < 1 || currentRoom > 4) return
    if (roomRef.current === currentRoom) return
    roomRef.current = currentRoom

    const sceneKey = SCENE_MAP[currentRoom]

    const tryStart = () => {
      const scene = game.scene.getScene(sceneKey)
      if (scene) {
        // Stop all other scenes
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

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', minHeight: 200, maxHeight: 400, position: 'relative', pointerEvents: inputDisabled ? 'none' : 'auto' }}
    />
  )
}
