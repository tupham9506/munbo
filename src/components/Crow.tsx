import { useEffect, useState } from 'react'

function FlyingCrow() {
  const [visible, setVisible] = useState(false)
  const [fromLeft, setFromLeft] = useState(true)
  const [top, setTop] = useState(20)

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    function spawn() {
      setFromLeft(Math.random() > 0.5)
      setTop(10 + Math.random() * 50)
      setVisible(true)
      timeout = setTimeout(() => {
        setVisible(false)
        timeout = setTimeout(spawn, 5000)
      }, 3000)
    }
    timeout = setTimeout(spawn, 2000)
    return () => clearTimeout(timeout)
  }, [])

  if (!visible) return null

  return (
    <span
      className={fromLeft ? 'crow-left' : 'crow-right'}
      style={{ top: `${top}%`, fontSize: 48 }}
    >
      🐦‍⬛
    </span>
  )
}

function FlyingCow() {
  const [visible, setVisible] = useState(false)
  const [pos, setPos] = useState({ x: 50, y: 40 })

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    function spawn() {
      setPos({ x: 20 + Math.random() * 60, y: 15 + Math.random() * 50 })
      setVisible(true)
      timeout = setTimeout(() => {
        setVisible(false)
        timeout = setTimeout(spawn, 8000)
      }, 6000)
    }
    timeout = setTimeout(spawn, 4000)
    return () => clearTimeout(timeout)
  }, [])

  if (!visible) return null

  return (
    <span
      className="cow-orbit"
      style={{ left: `${pos.x}%`, top: `${pos.y}%`, fontSize: 44 }}
    >
      🐄
    </span>
  )
}

export default function Crow() {
  return (
    <div className="snow-container">
      <FlyingCrow />
      <FlyingCow />
    </div>
  )
}
