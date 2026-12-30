import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import { DetectiveScene, type BoardConfig } from './DetectiveScene'

/** Hosts the Phaser desk. Sharp on phones: the canvas uses real device pixels. */
export default function PhaserBoard({ config, onTap, paused }: { config: BoardConfig; onTap: (id: string) => void; paused: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<DetectiveScene | null>(null)
  const game = useRef<Phaser.Game | null>(null)
  const tap = useRef(onTap)
  const latest = useRef(config)
  useEffect(() => { tap.current = onTap; latest.current = config })

  useEffect(() => {
    const el = host.current!
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
    const s = new DetectiveScene()
    const g = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      backgroundColor: '#17110c',
      banner: false,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.NONE, width: Math.max(1, el.clientWidth) * dpr, height: Math.max(1, el.clientHeight) * dpr, zoom: 1 / dpr },
    })
    g.scene.add('Detective', s, true, { onTap: (id: string) => tap.current(id), dpr })
    s.setConfig(latest.current)
    scene.current = s
    game.current = g
    const size = new ResizeObserver(() => { if (el.clientWidth && el.clientHeight) g.scale.resize(el.clientWidth * dpr, el.clientHeight * dpr) })
    size.observe(el)
    return () => { size.disconnect(); scene.current = null; game.current = null; g.destroy(true) }
  }, [])

  useEffect(() => { scene.current?.setConfig(config) }, [config])
  // nothing on the desk may react while a panel covers it
  useEffect(() => { if (game.current?.input) game.current.input.enabled = !paused }, [paused])

  return <div ref={host} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} aria-hidden="true" />
}
