import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import { DetectiveScene, type BoardConfig } from './DetectiveScene'

interface Props {
  config: BoardConfig
  onTap: (id: string) => void
  paused?: boolean
}

export default function PhaserBoard({ config, onTap, paused }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const onTapRef = useRef(onTap)
  onTapRef.current = onTap

  // Mount once.
  useEffect(() => {
    if (!containerRef.current) return
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#0c0a08',
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.NO_CENTER },
      scene: [DetectiveScene],
      autoFocus: false,
      input: { activePointers: 1 },
    })
    game.registry.set('boardConfig', config)
    game.registry.set('onTap', (id: string) => onTapRef.current(id))
    gameRef.current = game
    return () => { game.destroy(true); gameRef.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Re-render the scene when the board config changes (e.g. a card marked done).
  useEffect(() => {
    const game = gameRef.current
    if (!game) return
    game.registry.set('boardConfig', config)
    const restart = () => {
      const scene = game.scene.getScene('Detective')
      if (scene) scene.scene.restart()
      else setTimeout(restart, 80)
    }
    if (game.isBooted) restart()
    else game.events.once('ready', restart)
  }, [config])

  // Pause/resume input when an overlay is open.
  useEffect(() => {
    const game = gameRef.current
    if (!game) return
    if (game.canvas) game.canvas.style.pointerEvents = paused ? 'none' : 'auto'
  }, [paused])

  return <div ref={containerRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
}
