import Phaser from 'phaser'

// A card pinned to the evidence board. World coordinates.
export interface BoardCard {
  id: string
  x: number
  y: number
  w: number
  h: number
  title: string
  subtitle?: string
  kind: 'case' | 'clues' | 'grid' | 'cipher' | 'accuse' | 'suspect' | 'note'
  done?: boolean
  rot?: number
}

export interface BoardConfig {
  cards: BoardCard[]
  strings: [string, string][]   // red-string connections between card ids
  worldW: number
  worldH: number
  title: string
}

const PALETTE = {
  deskA: 0x15100c,
  deskB: 0x0c0a08,
  board: 0x2a2018,
  boardEdge: 0x4a3826,
  paper: 0xe8dcc0,
  paperShade: 0xcdbf9e,
  paperDark: 0x9f8f6e,
  ink: 0x241c12,
  crimson: 0xb33024,
  brass: 0xcaa64a,
  lamp: 0xffe6a8,
  done: 0x3c7a4a,
}

// Draw a pinned paper card with slight rotation, shadow, pushpin.
function drawCard(scene: Phaser.Scene, card: BoardCard): Phaser.GameObjects.Container {
  const g = scene.add.graphics()
  const { w, h } = card
  const rot = card.rot ?? 0

  // drop shadow
  g.fillStyle(0x000000, 0.45)
  g.fillRoundedRect(-w / 2 + 6, -h / 2 + 10, w, h, 6)

  // paper body with a subtle vertical shade
  g.fillStyle(PALETTE.paper, 1)
  g.fillRoundedRect(-w / 2, -h / 2, w, h, 6)
  g.fillStyle(PALETTE.paperShade, 0.5)
  g.fillRoundedRect(-w / 2, h / 2 - h * 0.34, w, h * 0.34, 6)

  // torn/aged edge tint
  g.lineStyle(2, PALETTE.paperDark, 0.6)
  g.strokeRoundedRect(-w / 2, -h / 2, w, h, 6)

  // header rule
  g.lineStyle(2, card.done ? PALETTE.done : PALETTE.crimson, 0.85)
  g.beginPath()
  g.moveTo(-w / 2 + 12, -h / 2 + 34)
  g.lineTo(w / 2 - 12, -h / 2 + 34)
  g.strokePath()

  // coffee ring for flavor on some cards
  if ((card.kind === 'note' || card.kind === 'case')) {
    g.lineStyle(3, 0x6b4a24, 0.18)
    g.strokeCircle(w / 2 - 26, h / 2 - 24, 16)
  }

  const title = scene.add.text(0, -card.h / 2 + 18, card.title, {
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: '17px',
    color: '#241c12',
    fontStyle: 'bold',
    align: 'center',
    wordWrap: { width: w - 24 },
  }).setOrigin(0.5, 0.5)

  const children: Phaser.GameObjects.GameObject[] = [g, title]

  if (card.subtitle) {
    const sub = scene.add.text(0, 6, card.subtitle, {
      fontFamily: '"Courier New", monospace',
      fontSize: '12px',
      color: '#5a4b34',
      align: 'center',
      wordWrap: { width: w - 28 },
      lineSpacing: 3,
    }).setOrigin(0.5, 0.5)
    children.push(sub)
  }

  // pushpin
  const pin = scene.add.graphics()
  pin.fillStyle(0x000000, 0.3)
  pin.fillCircle(2, -card.h / 2 + 4, 8)
  pin.fillStyle(card.done ? PALETTE.done : PALETTE.crimson, 1)
  pin.fillCircle(0, -card.h / 2 + 2, 7)
  pin.fillStyle(0xffffff, 0.5)
  pin.fillCircle(-2, -card.h / 2, 2.5)
  children.push(pin)

  // "done" stamp
  if (card.done) {
    const stamp = scene.add.text(0, card.h / 2 - 20, '✓ XONG', {
      fontFamily: '"Courier New", monospace',
      fontSize: '13px',
      color: '#2f6b3c',
      fontStyle: 'bold',
    }).setOrigin(0.5, 0.5)
    children.push(stamp)
  }

  const container = scene.add.container(card.x, card.y, children)
  container.setSize(w, h)
  container.setRotation(rot)
  container.setData('card', card)
  return container
}

export class DetectiveScene extends Phaser.Scene {
  private cfg!: BoardConfig
  private dragging = false
  private moved = 0
  private lastX = 0
  private lastY = 0
  private onTap?: (id: string) => void
  private cardObjs: Phaser.GameObjects.Container[] = []

  constructor() {
    super('Detective')
  }

  init() {
    this.cfg = (this.game.registry.get('boardConfig') as BoardConfig) || {
      cards: [], strings: [], worldW: 1600, worldH: 1000, title: '',
    }
    this.onTap = this.game.registry.get('onTap') as ((id: string) => void) | undefined
  }

  create() {
    const { worldW, worldH } = this.cfg
    this.cameras.main.setBounds(0, 0, worldW, worldH)
    this.drawDesk(worldW, worldH)
    this.drawStrings()
    this.renderCards()
    this.drawLampVignette()
    this.setupInput()

    // start roughly centered on the case file
    const caseCard = this.cfg.cards.find(c => c.kind === 'case')
    if (caseCard) this.cameras.main.centerOn(caseCard.x, caseCard.y)
    else this.cameras.main.centerOn(worldW / 2, worldH / 2)
  }

  private drawDesk(worldW: number, worldH: number) {
    const g = this.add.graphics()
    // dark desk base
    g.fillStyle(PALETTE.deskB, 1)
    g.fillRect(-200, -200, worldW + 400, worldH + 400)
    // wood planks
    for (let y = -200; y < worldH + 200; y += 90) {
      g.fillStyle(y % 180 === 0 ? PALETTE.deskA : PALETTE.deskB, 1)
      g.fillRect(-200, y, worldW + 400, 90)
      g.lineStyle(1, 0x000000, 0.3)
      g.beginPath(); g.moveTo(-200, y); g.lineTo(worldW + 200, y); g.strokePath()
    }
    // cork evidence board in the middle
    const bx = 40, by = 40, bw = worldW - 80, bh = worldH - 80
    g.fillStyle(0x000000, 0.4); g.fillRoundedRect(bx + 8, by + 12, bw, bh, 14)
    g.fillStyle(PALETTE.board, 1); g.fillRoundedRect(bx, by, bw, bh, 14)
    // cork speckle
    for (let i = 0; i < 400; i++) {
      const rx = bx + Math.random() * bw
      const ry = by + Math.random() * bh
      g.fillStyle(Math.random() > 0.5 ? 0x3a2c1e : 0x1f170f, 0.4)
      g.fillCircle(rx, ry, Math.random() * 2 + 0.5)
    }
    g.lineStyle(10, PALETTE.boardEdge, 1); g.strokeRoundedRect(bx, by, bw, bh, 14)

    // board title banner
    this.add.text(worldW / 2, by + 36, this.cfg.title, {
      fontFamily: 'Georgia, serif',
      fontSize: '34px',
      color: '#e8dcc0',
      fontStyle: 'bold',
    }).setOrigin(0.5, 0.5).setAlpha(0.9)
  }

  private drawStrings() {
    const byId = new Map(this.cfg.cards.map(c => [c.id, c]))
    const g = this.add.graphics()
    for (const [a, b] of this.cfg.strings) {
      const ca = byId.get(a), cb = byId.get(b)
      if (!ca || !cb) continue
      // slight sag using a quadratic midpoint
      const mx = (ca.x + cb.x) / 2
      const my = (ca.y + cb.y) / 2 + 22
      g.lineStyle(2.5, PALETTE.crimson, 0.55)
      g.beginPath()
      g.moveTo(ca.x, ca.y)
      const steps = 16
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const x = (1 - t) * (1 - t) * ca.x + 2 * (1 - t) * t * mx + t * t * cb.x
        const y = (1 - t) * (1 - t) * ca.y + 2 * (1 - t) * t * my + t * t * cb.y
        g.lineTo(x, y)
      }
      g.strokePath()
    }
  }

  private renderCards() {
    this.cardObjs = this.cfg.cards.map(c => drawCard(this, c))
  }

  private drawLampVignette() {
    const cam = this.cameras.main
    const w = cam.width, h = cam.height
    const v = this.add.graphics().setScrollFactor(0).setDepth(1000)
    // warm lamp glow top area
    v.fillStyle(PALETTE.lamp, 0.06); v.fillCircle(w * 0.5, h * 0.1, Math.max(w, h) * 0.7)
    // vignette corners
    v.fillStyle(0x000000, 0.0)
    const steps = 6
    for (let i = 0; i < steps; i++) {
      const a = 0.05 + i * 0.03
      const inset = i * 18
      v.lineStyle(36, 0x000000, a)
      v.strokeRect(-18 + inset, -18 + inset, w + 36 - inset * 2, h + 36 - inset * 2)
    }
    this.scale.on('resize', () => { /* vignette fixed; recalculated on reboot */ })
  }

  private setupInput() {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.dragging = true
      this.moved = 0
      this.lastX = p.x
      this.lastY = p.y
    })
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.dragging) return
      const dx = p.x - this.lastX
      const dy = p.y - this.lastY
      this.moved += Math.abs(dx) + Math.abs(dy)
      this.cameras.main.scrollX -= dx
      this.cameras.main.scrollY -= dy
      this.lastX = p.x
      this.lastY = p.y
    })
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const wasTap = this.dragging && this.moved < 12
      this.dragging = false
      if (!wasTap) return
      const world = this.cameras.main.getWorldPoint(p.x, p.y)
      // hit-test topmost card
      for (let i = this.cardObjs.length - 1; i >= 0; i--) {
        const obj = this.cardObjs[i]
        const card = obj.getData('card') as BoardCard
        if (Math.abs(world.x - card.x) <= card.w / 2 && Math.abs(world.y - card.y) <= card.h / 2) {
          this.flash(obj)
          this.onTap?.(card.id)
          return
        }
      }
    })
  }

  private flash(obj: Phaser.GameObjects.Container) {
    this.tweens.add({ targets: obj, scaleX: 1.04, scaleY: 1.04, duration: 90, yoyo: true, ease: 'Quad.easeOut' })
  }
}
