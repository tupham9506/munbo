import { useEffect, useMemo, useState } from 'react'

const FLAKE_COUNT = 30
const FLAKES = ['❄', '❅', '❆', '•']

function Crow() {
  const [visible, setVisible] = useState(false)
  const [fromLeft, setFromLeft] = useState(true)
  const [top, setTop] = useState(20)

  useEffect(() => {
    function spawn() {
      setFromLeft(Math.random() > 0.5)
      setTop(10 + Math.random() * 50)
      setVisible(true)
      setTimeout(() => {
        setVisible(false)
        setTimeout(spawn, 15000 + Math.random() * 30000)
      }, 4000)
    }
    const initial = setTimeout(spawn, 5000 + Math.random() * 10000)
    return () => clearTimeout(initial)
  }, [])

  if (!visible) return null

  return (
    <span
      className={fromLeft ? 'crow-left' : 'crow-right'}
      style={{ top: `${top}%`, fontSize: 28 }}
    >
      🐦‍⬛
    </span>
  )
}

export default function Snow() {
  const flakes = useMemo(() =>
    Array.from({ length: FLAKE_COUNT }, (_, i) => ({
      id: i,
      char: FLAKES[Math.floor(Math.random() * FLAKES.length)],
      left: Math.random() * 100,
      size: 8 + Math.random() * 14,
      duration: 6 + Math.random() * 10,
      delay: Math.random() * 10,
      opacity: 0.3 + Math.random() * 0.5,
    })), [])

  return (
    <div className="snow-container">
      {flakes.map(f => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            fontSize: f.size,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            opacity: f.opacity,
          }}
        >
          {f.char}
        </span>
      ))}
      <Crow />
    </div>
  )
}
