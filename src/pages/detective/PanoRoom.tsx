import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Search } from 'lucide-react'
import { objectUrl, roomUrl } from './assets'
import type { PlaceInfo } from './content'

const VERT = '#version 300 es\nin vec2 p; out vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }'
// Every screen pixel is a direction from the middle of the room; look it up in the 360° photo.
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 c;
uniform sampler2D img; uniform vec2 lens; uniform vec2 look;
void main(){
  vec3 d = normalize(vec3(v * lens, 1.));
  float cp = cos(look.y), sp = sin(look.y);
  d = vec3(d.x, d.y * cp + d.z * sp, d.z * cp - d.y * sp);
  float yaw = atan(d.x, d.z) + look.x;
  vec3 col = textureLod(img, vec2(yaw / 6.2831853 + .5, .5 - asin(clamp(d.y, -1., 1.)) / 3.1415927), 0.).rgb;
  float g = dot(col, vec3(.3, .59, .11));
  c = vec4(mix(vec3(g), col, .9) * vec3(.86, .8, .74), 1.);   // evening light
}`

interface Viewer { cv: HTMLCanvasElement; gl: WebGL2RenderingContext | null; lens: WebGLUniformLocation | null; look: WebGLUniformLocation | null }
let shared: Viewer | null = null

/** Safari allows only a few WebGL canvases and then kills the oldest, so all rooms use the same one. */
function viewer(): Viewer {
  if (shared?.gl && !shared.gl.isContextLost()) return shared
  const cv = document.createElement('canvas')
  const gl = cv.getContext('webgl2', { antialias: false })
  shared = { cv, gl, lens: null, look: null }
  if (!gl) return shared
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh)
  }
  gl.linkProgram(prog)
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  shared.lens = gl.getUniformLocation(prog, 'lens')
  shared.look = gl.getUniformLocation(prog, 'look')
  return shared
}

/** Where each hiding place stands: evenly around the visitor, near the floor. */
const spotAt = (i: number) => ({ yaw: 0.08 + i * (Math.PI / 2) + [0, -0.3, 0.2, 0.15][i % 4], pitch: [-0.3, -0.4, -0.34, -0.44][i % 4] })

interface Props {
  place: PlaceInfo
  searched: boolean[]
  progress: string
  /** Card shown after looking somewhere; null while nothing is open. */
  result: React.ReactNode
  onSearch: (spot: number) => void
  onLeave: () => void
}

/** Stand inside a real room, drag to look around, tap objects to search them. */
export default function PanoRoom({ place, searched, progress, result, onSearch, onLeave }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const things = useRef<(HTMLButtonElement | null)[]>([])
  const view = useRef({ yaw: 0, pitch: -0.12, dragged: false })
  const redraw = useRef<() => void>(() => {})
  const [flat, setFlat] = useState(false)
  const [lost, setLost] = useState(0)                    // times the phone took WebGL away

  useEffect(() => {
    const el = box.current!
    const { cv, gl, lens: lensLoc, look: lookLoc } = viewer()
    el.prepend(cv)
    let raf = 0, ready = false, dead = false
    let photo: WebGLTexture | null = null
    // iPhones do this when the player switches apps: start over with a new canvas
    const onLost = () => { if (!dead) setLost(n => n + 1) }
    cv.addEventListener('webglcontextlost', onLost)

    if (gl) {
      gl.clear(gl.COLOR_BUFFER_BIT)                      // no glimpse of the room before
      const img = new Image()
      img.onload = () => {
        if (dead) return
        photo = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, photo)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        ready = true
        redraw.current()
      }
      img.src = roomUrl(place.pano)
    } else setFlat(true)

    const draw = () => {
      raf = 0
      const w = el.clientWidth, h = el.clientHeight
      const { yaw, pitch } = view.current
      // vertical half-angle about 36°, wider on tall phones so more fits in
      const ty = w < h ? 0.95 : 0.72, tx = (ty * w) / h
      if (gl && ready) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const W = Math.round(w * dpr), H = Math.round(h * dpr)
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
        gl.viewport(0, 0, W, H)
        gl.uniform2f(lensLoc, tx, ty)
        gl.uniform2f(lookLoc, yaw, pitch)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      // same camera for the objects standing in the room
      things.current.forEach((node, i) => {
        if (!node) return
        const s = spotAt(i)
        const x = Math.sin(s.yaw - yaw) * Math.cos(s.pitch)
        const y0 = Math.sin(s.pitch), z0 = Math.cos(s.yaw - yaw) * Math.cos(s.pitch)
        const y = y0 * Math.cos(pitch) - z0 * Math.sin(pitch), z = z0 * Math.cos(pitch) + y0 * Math.sin(pitch)
        const seen = z > 0.15 && Math.abs(x / z) < tx * 1.5
        node.style.visibility = 'visible'
        node.style.opacity = seen ? '1' : '0'
        node.style.pointerEvents = seen ? 'auto' : 'none'
        if (seen) {
          const scale = Math.min(1.5, Math.max(0.85, h / ty / 760))
          node.style.transform = `translate(${w / 2 + (x / z / tx) * (w / 2)}px, ${h / 2 - (y / z / ty) * (h / 2)}px) scale(${scale})`
        }
      })
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw) }
    redraw.current = ask

    let from: { x: number; y: number; yaw: number; pitch: number } | null = null
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('.ta-found, .ta-pano-top')) return
      view.current.dragged = false
      from = { x: e.clientX, y: e.clientY, yaw: view.current.yaw, pitch: view.current.pitch }
    }
    const move = (e: PointerEvent) => {
      if (!from) return
      const dx = e.clientX - from.x, dy = e.clientY - from.y
      if (Math.hypot(dx, dy) > 8) view.current.dragged = true
      const k = 1.9 / el.clientHeight
      view.current.yaw = from.yaw - dx * k
      view.current.pitch = Math.max(-0.75, Math.min(0.6, from.pitch + dy * k))
      ask()
    }
    const up = () => { from = null }
    const key = (e: KeyboardEvent) => {
      const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]
      if (!d) return
      e.preventDefault()
      view.current.yaw += d[0]
      view.current.pitch = Math.max(-0.75, Math.min(0.6, view.current.pitch + d[1]))
      ask()
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    const size = new ResizeObserver(ask)
    size.observe(el)
    ask()
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      size.disconnect()
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
      cv.removeEventListener('webglcontextlost', onLost)
      gl?.deleteTexture(photo)
      cv.remove()
    }
  }, [place.pano, lost])

  const turnTo = (i: number) => {
    // take the short way round
    const target = spotAt(i).yaw, v = view.current
    v.yaw = target + Math.round((v.yaw - target) / (2 * Math.PI)) * 2 * Math.PI
    v.pitch = -0.2
    redraw.current()
  }

  return (
    <div className="ta-pano" ref={box} role="dialog" aria-label={place.name}
      style={flat ? { background: `url(${roomUrl(place.pano)}) center / cover` } : undefined}>
      {place.spots.map((s, i) => (
        <button key={s.img} type="button" ref={n => { things.current[i] = n }} className={`ta-thing ${searched[i] ? 'done' : ''}`}
          style={{ visibility: 'hidden' }}
          onFocus={e => { if (e.currentTarget.matches(':focus-visible')) turnTo(i) }}
          onClick={() => { if (!view.current.dragged) onSearch(i) }}>
          <img src={objectUrl(s.img)} alt="" draggable={false} />
          <span>{searched[i] ? 'Đã xem: ' : ''}{s.name}</span>
        </button>
      ))}
      <div className="ta-pano-top">
        <button type="button" className="ta-icon" onClick={onLeave} aria-label="Rời phòng"><ArrowLeft size={22} /></button>
        <div><b>{place.name}</b><span>Kéo để nhìn quanh. {progress}</span></div>
        <Search size={22} />
      </div>
      {result}
    </div>
  )
}
