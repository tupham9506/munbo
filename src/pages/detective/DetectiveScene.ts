import Phaser from 'phaser'

// ═══════════════════════════════════════════════════════════════════
//  The detective's desk: photos pinned to dark wood, joined by string.
//  Drag to move the camera. The React side only sends a BoardConfig;
//  a new config redraws the cards and leaves the camera where it is.
// ═══════════════════════════════════════════════════════════════════

export type CardState = 'open' | 'locked' | 'done'
export interface BoardCard { id: string; title: string; note: string; img: string; tone: string; state: CardState; x: number; y: number; tilt: number }
export interface BoardPerson { face: string; name: string; trust: 0 | 1 | 2 }
export interface BoardConfig { wood: string; cards: BoardCard[]; people: BoardPerson[]; links: [string, string][]; height: number }

const WORLD_W = 1080
const CARD = { w: 300, h: 262 }
// the phone's own font, the same as in the panels
const FONT = '-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, sans-serif'
const hex = (s: string) => Phaser.Display.Color.HexStringToColor(s).color

export class DetectiveScene extends Phaser.Scene {
  private config: BoardConfig | null = null
  private drawn = ''
  private layer!: Phaser.GameObjects.Container
  private known = new Map<string, CardState>()
  private ready = false
  private dpr = 1
  private onTap: (id: string) => void = () => {}
  private drag: { x: number; y: number; sx: number; sy: number; moved: boolean } | null = null
  private speed = { x: 0, y: 0 }

  constructor() { super('Detective') }

  init(data: { onTap: (id: string) => void; dpr: number }) {
    this.onTap = data.onTap
    this.dpr = data.dpr
  }

  create() {
    this.layer = this.add.container(0, 0)
    const cam = this.cameras.main
    this.fit()
    cam.setScroll(this.limits().minX, this.limits().minY)
    this.clampCamera()
    this.scale.on('resize', this.fit, this)

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.speed = { x: 0, y: 0 }
      this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false }
    })
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const d = this.drag
      if (!d || !p.isDown) return
      if (Math.hypot(p.x - d.x, p.y - d.y) > 9 * this.dpr) d.moved = true
      if (!d.moved) return
      const x = d.sx - (p.x - d.x) / cam.zoom, y = d.sy - (p.y - d.y) / cam.zoom
      this.speed = { x: x - cam.scrollX, y: y - cam.scrollY }
      cam.setScroll(x, y)
      this.clampCamera()
    })
    const stop = () => { if (this.drag && !this.drag.moved) this.speed = { x: 0, y: 0 }; this.time.delayedCall(0, () => { this.drag = null }) }
    this.input.on('pointerup', stop)
    this.input.on('pointerupoutside', stop)
    this.input.on('wheel', (_p: unknown, _o: unknown, dx: number, dy: number) => {
      cam.setScroll(cam.scrollX + (dx * this.dpr) / cam.zoom, cam.scrollY + (dy * this.dpr) / cam.zoom)
      this.clampCamera()
    })
    this.ready = true
    if (this.config) this.setConfig(this.config)
  }

  update(_t: number, dt: number) {
    if (this.drag || Math.hypot(this.speed.x, this.speed.y) < 0.2) return
    const cam = this.cameras.main, f = dt / 16.7
    cam.setScroll(cam.scrollX + this.speed.x * f, cam.scrollY + this.speed.y * f)
    this.speed.x *= 0.92 ** f
    this.speed.y *= 0.92 ** f
    this.clampCamera()
  }

  // ── Camera ───────────────────────────────────────────────────────

  private fit() {
    const cam = this.cameras.main
    const css = this.scale.width / this.dpr
    cam.setZoom(Math.min(1.05, Math.max(0.55, css / WORLD_W)) * this.dpr)
    this.clampCamera()
  }

  /** Scroll range that keeps the desk on screen and clear of the two bars. */
  private limits() {
    const cam = this.cameras.main
    const vw = cam.width / cam.zoom, vh = cam.height / cam.zoom
    // scroll is measured from the middle of the view, whatever the zoom
    const ox = (cam.width - vw) / 2, oy = (cam.height - vh) / 2
    const top = (62 * this.dpr) / cam.zoom, bottom = (92 * this.dpr) / cam.zoom
    const range = (lo: number, hi: number) => (lo <= hi ? [lo, hi] : [(lo + hi) / 2, (lo + hi) / 2])
    const [x0, x1] = range(0, WORLD_W - vw), [y0, y1] = range(-top, (this.config?.height ?? 1290) - vh + bottom)
    return { minX: x0 - ox, maxX: x1 - ox, minY: y0 - oy, maxY: y1 - oy }
  }

  private clampCamera() {
    const cam = this.cameras.main, l = this.limits()
    cam.setScroll(Phaser.Math.Clamp(cam.scrollX, l.minX, l.maxX), Phaser.Math.Clamp(cam.scrollY, l.minY, l.maxY))
  }

  // ── Drawing ──────────────────────────────────────────────────────

  setConfig(config: BoardConfig) {
    this.config = config
    if (!this.ready) return
    const missing = [config.wood, ...config.cards.map(c => c.img), ...config.people.map(p => p.face)].filter(u => !this.textures.exists(u))
    if (missing.length) {
      for (const url of new Set(missing)) this.load.image(url, url)
      this.load.once('complete', () => { if (this.config) this.draw(this.config) })
      this.load.start()
    }
    this.draw(config)
  }

  private draw(config: BoardConfig) {
    const urls = [config.wood, ...config.cards.map(c => c.img), ...config.people.map(p => p.face)]
    const signature = JSON.stringify([config, urls.map(u => this.textures.exists(u))])
    if (signature === this.drawn) return
    this.drawn = signature
    this.layer.removeAll(true)

    if (this.textures.exists(config.wood)) {
      this.layer.add(this.add.tileSprite(WORLD_W / 2, config.height / 2, 5000, 5000, config.wood).setTint(0xb9a48c))
    }
    this.layer.add(this.lampLight())
    this.drawStrings(config)
    config.cards.forEach(c => this.layer.add(this.card(c)))
    const step = Math.min(176, (WORLD_W - 40) / config.people.length)
    config.people.forEach((p, i) => {
      this.layer.add(this.person(p, WORLD_W / 2 + (i - (config.people.length - 1) / 2) * step, config.height - 148, [-3, 2, -1.5, 3, -2, 1.5][i % 6], step - 14))
    })
  }

  private lampLight() {
    if (!this.textures.exists('lamp')) {
      const t = this.textures.createCanvas('lamp', 512, 512)!
      const g = t.context.createRadialGradient(256, 256, 20, 256, 256, 256)
      g.addColorStop(0, 'rgba(255,214,140,.55)')
      g.addColorStop(0.55, 'rgba(255,190,110,.16)')
      g.addColorStop(1, 'rgba(255,180,90,0)')
      t.context.fillStyle = g
      t.context.fillRect(0, 0, 512, 512)
      t.refresh()
    }
    return this.add.image(WORLD_W / 2, 430, 'lamp').setDisplaySize(1900, 1700)
  }

  private drawStrings(config: BoardConfig) {
    const g = this.add.graphics()
    const at = new Map(config.cards.map(c => [c.id, c]))
    for (const [from, to] of config.links) {
      const a = at.get(from), b = at.get(to)
      if (!a || !b) continue
      const lit = b.state !== 'locked'
      const ay = a.y - CARD.h / 2 + 8, by = b.y - CARD.h / 2 + 8
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(a.x, ay),
        new Phaser.Math.Vector2((a.x + b.x) / 2, Math.max(ay, by) + 34),
        new Phaser.Math.Vector2(b.x, by),
      )
      g.lineStyle(5, 0x000000, 0.3)
      curve.getPoints(24).forEach((p, i, all) => { if (i) g.lineBetween(all[i - 1].x + 3, all[i - 1].y + 6, p.x + 3, p.y + 6) })
      g.lineStyle(4, lit ? 0xd0392b : 0x7d6a55, 1)
      curve.draw(g, 24)
    }
    this.layer.add(g)
  }

  private text(x: number, y: number, s: string, size: number, color: string, bold = false, wrap = CARD.w - 24) {
    return this.add.text(x, y, s, { fontFamily: FONT, fontSize: size, color, fontStyle: bold ? 'bold' : 'normal', align: 'center', wordWrap: { width: wrap } })
      .setOrigin(0.5, 0).setResolution(Math.min(3, this.dpr * 1.25))
  }

  private picture(url: string, w: number, h: number, cover: boolean) {
    const img = this.add.image(0, 0, url)
    const sx = w / img.width, sy = h / img.height
    if (!cover) return img.setScale(Math.min(sx, sy))
    const s = Math.max(sx, sy), cw = w / s, ch = h / s
    // portraits: keep the face, cut from the bottom
    const cx = (img.width - cw) / 2, cy = (img.height - ch) * 0.2
    return img.setScale(s).setCrop(cx, cy, cw, ch).setOrigin((cx + cw / 2) / img.width, (cy + ch / 2) / img.height)
  }

  private pin(y: number, color: number) {
    const g = this.add.graphics()
    g.fillStyle(0x000000, 0.35).fillCircle(4, y + 6, 10)
    g.fillStyle(color, 1).fillCircle(0, y, 10)
    g.fillStyle(0xffffff, 0.6).fillCircle(-3, y - 3, 3)
    return g
  }

  private card(c: BoardCard) {
    const { w, h } = CARD
    const box = this.add.container(c.x, c.y).setAngle(c.tilt)
    const locked = c.state === 'locked'
    const g = this.add.graphics()
    g.fillStyle(0x000000, 0.38).fillRoundedRect(-w / 2 + 7, -h / 2 + 11, w, h, 6)
    g.fillStyle(locked ? 0xb5a78c : 0xf6ecd3, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 6)
    g.fillStyle(locked ? 0x6d6252 : hex(c.tone), 1).fillRect(-w / 2 + 11, -h / 2 + 11, w - 22, 146)
    box.add(g)
    if (this.textures.exists(c.img)) {
      const img = this.picture(c.img, w - 60, 128, false).setPosition(0, -h / 2 + 84)
      if (locked) img.setTint(0x55503f).setAlpha(0.75)
      box.add(img)
    }
    box.add(this.text(0, -h / 2 + 163, c.title, 28, locked ? '#5b5140' : '#2a2017', true))
    box.add(this.text(0, -h / 2 + 200, c.note, 21, locked ? '#5b5140' : '#5f4d36'))
    if (locked) box.add(this.padlock(-h / 2 + 84))
    if (c.state === 'done') box.add(this.stamp(w / 2 - 44, -h / 2 + 40))
    box.add(this.pin(-h / 2 + 4, locked ? 0x8a7a63 : 0xd0392b))

    box.setSize(w, h).setInteractive({ useHandCursor: true })
    box.on('pointerover', () => { if (!locked) this.tweens.add({ targets: box, scale: 1.035, duration: 120 }) })
    box.on('pointerout', () => this.tweens.add({ targets: box, scale: 1, duration: 120 }))
    box.on('pointerup', () => { if (this.drag && !this.drag.moved) this.onTap(c.id) })

    // a card that has just been unlocked jumps into view
    const before = this.known.get(c.id)
    this.known.set(c.id, c.state)
    if (before === 'locked' && !locked) {
      this.tweens.add({ targets: box, scale: { from: 1.22, to: 1 }, duration: 650, ease: 'Bounce.easeOut' })
    }
    return box
  }

  private padlock(y: number) {
    const g = this.add.graphics()
    g.lineStyle(8, 0xe9d9a8, 1).beginPath().arc(0, y - 8, 17, Math.PI, 0).strokePath()
    g.lineBetween(-17, y - 8, -17, y + 6).lineBetween(17, y - 8, 17, y + 6)
    g.fillStyle(0xd3a548, 1).fillRoundedRect(-28, y + 2, 56, 42, 7)
    g.fillStyle(0x3a2b1e, 1).fillCircle(0, y + 19, 6).fillRect(-2.5, y + 20, 5, 14)
    return g
  }

  private stamp(x: number, y: number) {
    const g = this.add.graphics({ x, y })
    g.fillStyle(0x2f7d55, 1).fillCircle(0, 0, 21)
    g.lineStyle(5, 0xffffff, 1).beginPath().moveTo(-9, 1).lineTo(-2, 8).lineTo(10, -7).strokePath()
    return g
  }

  private person(p: BoardPerson, x: number, y: number, tilt: number, w: number) {
    const h = w * 1.32
    const box = this.add.container(x, y).setAngle(tilt)
    const g = this.add.graphics()
    g.fillStyle(0x000000, 0.38).fillRect(-w / 2 + 5, -h / 2 + 8, w, h)
    g.fillStyle(0xfbf5e6, 1).fillRect(-w / 2, -h / 2, w, h)
    box.add(g)
    const ph = h - 56
    if (this.textures.exists(p.face)) box.add(this.picture(p.face, w - 14, ph - 7, true).setPosition(0, -h / 2 + 7 + (ph - 7) / 2))
    const name = this.text(0, h / 2 - 48, p.name, 17, '#2a2017', true, w - 8)
    box.add(name)
    if (p.trust) {
      const color = p.trust === 1 ? 0x2f7d55 : 0xb3352a
      const tag = this.add.graphics()
      tag.fillStyle(color, 1).fillRect(-w / 2 + 7, -h / 2 + ph - 24, w - 14, 24)
      box.add([tag, this.text(0, -h / 2 + ph - 23, p.trust === 1 ? 'Nói thật' : 'Nói dối', 16, '#ffffff', true)])
    }
    box.add(this.pin(-h / 2 + 3, 0x2f6db0))
    box.setSize(w, h).setInteractive({ useHandCursor: true })
    box.on('pointerup', () => { if (this.drag && !this.drag.moved) this.onTap('people') })
    return box
  }
}
