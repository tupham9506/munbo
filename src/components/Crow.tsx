import { useEffect, useState } from 'react'

export default function Crow() {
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
    <div className="snow-container">
      <span
        className={fromLeft ? 'crow-left' : 'crow-right'}
        style={{ top: `${top}%`, fontSize: 48 }}
      >
        🐦‍⬛
      </span>
    </div>
  )
}
