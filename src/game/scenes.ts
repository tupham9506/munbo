import Phaser from 'phaser'
import { eventBus } from './eventBus'

// ═══════════════════════════════════════════════
//  Rusty Lake–style procedural art helpers
// ═══════════════════════════════════════════════

function drawWallpaper(g: Phaser.GameObjects.Graphics, w: number, _h: number, wallH: number, color: number, pattern: 'diamond' | 'stripe' | 'brick' | 'plain') {
  g.fillStyle(color, 1)
  g.fillRect(0, 0, w, wallH)

  if (pattern === 'diamond') {
    g.lineStyle(0.5, 0xffffff, 0.03)
    const sp = 24
    for (let y = 0; y < wallH; y += sp) {
      for (let x = 0; x < w; x += sp) {
        g.strokeRect(x + sp / 2, y, sp * 0.7, sp * 0.7)
      }
    }
  } else if (pattern === 'stripe') {
    g.lineStyle(0.5, 0xffffff, 0.025)
    for (let x = 0; x < w; x += 16) {
      g.lineBetween(x, 0, x, wallH)
    }
  } else if (pattern === 'brick') {
    g.lineStyle(0.5, 0xffffff, 0.04)
    const bw = 32, bh = 14
    for (let row = 0; row < wallH / bh; row++) {
      const off = row % 2 === 0 ? 0 : bw / 2
      for (let x = -bw + off; x < w + bw; x += bw) {
        g.strokeRect(x, row * bh, bw - 1, bh - 1)
      }
    }
  }
}

function drawFloor(g: Phaser.GameObjects.Graphics, w: number, h: number, floorY: number, style: 'wood' | 'tile' | 'stone') {
  const fh = h - floorY

  if (style === 'wood') {
    g.fillStyle(0x1a1510, 0.9)
    g.fillRect(0, floorY, w, fh)
    g.lineStyle(0.5, 0x2a2015, 0.3)
    const plankW = 40
    for (let x = 0; x < w; x += plankW) {
      g.lineBetween(x, floorY, x, h)
    }
    for (let y = floorY + 8; y < h; y += 20 + Math.sin(y) * 5) {
      g.lineStyle(0.3, 0x2a2015, 0.15)
      g.lineBetween(0, y, w, y)
    }
  } else if (style === 'tile') {
    g.fillStyle(0x121218, 0.9)
    g.fillRect(0, floorY, w, fh)
    g.lineStyle(0.5, 0x222230, 0.4)
    const ts = 30
    for (let x = 0; x < w; x += ts) g.lineBetween(x, floorY, x, h)
    for (let y = floorY; y < h; y += ts) g.lineBetween(0, y, w, y)
  } else {
    g.fillStyle(0x14120e, 0.9)
    g.fillRect(0, floorY, w, fh)
    g.lineStyle(0.3, 0x222015, 0.2)
    for (let i = 0; i < 20; i++) {
      const sx = Math.random() * w, sy = floorY + Math.random() * fh
      g.strokeRect(sx, sy, 15 + Math.random() * 25, 10 + Math.random() * 15)
    }
  }
}

function drawBaseboard(g: Phaser.GameObjects.Graphics, w: number, floorY: number) {
  g.fillStyle(0x1e1a12, 0.8)
  g.fillRect(0, floorY - 6, w, 8)
  g.lineStyle(0.5, 0x2a2520, 0.3)
  g.lineBetween(0, floorY - 6, w, floorY - 6)
  g.lineBetween(0, floorY + 2, w, floorY + 2)
}

function drawVignette(scene: Phaser.Scene, w: number, h: number) {
  const vig = scene.add.graphics()
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.6, 0, 0, 0.6)
  vig.fillRect(0, 0, w * 0.25, h)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0.6, 0.6, 0)
  vig.fillRect(w * 0.75, 0, w * 0.25, h)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.3, 0.3, 0, 0)
  vig.fillRect(0, 0, w, h * 0.15)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.4, 0.4)
  vig.fillRect(0, h * 0.85, w, h * 0.15)
  vig.setDepth(100)
}

function drawCracks(g: Phaser.GameObjects.Graphics, x: number, y: number, len: number) {
  g.lineStyle(0.8, 0x000000, 0.15)
  let cx = x, cy = y
  for (let i = 0; i < 5; i++) {
    const nx = cx + (Math.random() - 0.5) * len * 0.4
    const ny = cy + Math.random() * len * 0.3
    g.lineBetween(cx, cy, nx, ny)
    cx = nx; cy = ny
  }
}

function drawCobweb(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number, flip = false) {
  g.lineStyle(0.4, 0xffffff, 0.06)
  const dir = flip ? -1 : 1
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 0.5
    g.lineBetween(x, y, x + Math.cos(angle) * size * dir, y + Math.sin(angle) * size)
  }
  for (let r = 0.3; r <= 1; r += 0.35) {
    g.beginPath()
    for (let i = 0; i <= 5; i++) {
      const angle = (i / 5) * Math.PI * 0.5
      const px = x + Math.cos(angle) * size * r * dir
      const py = y + Math.sin(angle) * size * r
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py)
    }
    g.strokePath()
  }
}

// ── Candle with wax drips ──

function addCandle(scene: Phaser.Scene, x: number, y: number, tall = false) {
  const ch = tall ? 28 : 18
  const g = scene.add.graphics()
  // Holder
  g.fillStyle(0x3a3225, 0.8)
  g.fillRect(x - 6, y + ch / 2, 12, 4)
  g.fillStyle(0x2a2520, 0.6)
  g.fillCircle(x, y + ch / 2 + 4, 8)
  // Stick
  g.fillStyle(0xd4c8a0, 0.7)
  g.fillRect(x - 2.5, y - ch / 2, 5, ch)
  // Wax drips
  g.fillStyle(0xd4c8a0, 0.4)
  g.fillCircle(x - 3, y + 2, 2)
  g.fillCircle(x + 2, y + 5, 1.5)

  // Flame (outer)
  const flame = scene.add.graphics()
  flame.fillStyle(0xffcc44, 0.8)
  flame.fillEllipse(x, y - ch / 2 - 6, 6, 10)
  // Flame (inner white core)
  flame.fillStyle(0xffeedd, 0.5)
  flame.fillEllipse(x, y - ch / 2 - 5, 3, 6)

  // Glow
  const glow = scene.add.circle(x, y - ch / 2 - 4, tall ? 45 : 30, 0xd4a853, 0.04)

  scene.tweens.add({
    targets: flame, scaleX: { from: 0.9, to: 1.1 }, scaleY: { from: 0.95, to: 1.1 },
    alpha: { from: 0.75, to: 1 },
    duration: 800 + Math.random() * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  })
  scene.tweens.add({
    targets: glow, alpha: { from: 0.03, to: 0.06 },
    duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  })
}

// ── Dust particles ──

function addDust(scene: Phaser.Scene, w: number, h: number, count = 30) {
  for (let i = 0; i < count; i++) {
    const size = Math.random() * 1.2 + 0.3
    const dot = scene.add.circle(
      Math.random() * w, Math.random() * h,
      size, 0xd4a853, Math.random() * 0.08 + 0.02,
    )
    dot.setDepth(50)
    scene.tweens.add({
      targets: dot,
      y: dot.y - 50 - Math.random() * 80,
      x: dot.x + (Math.random() - 0.5) * 30,
      alpha: 0,
      duration: 5000 + Math.random() * 5000, repeat: -1,
      delay: Math.random() * 5000,
      onRepeat: () => { dot.x = Math.random() * w; dot.y = h + 10; dot.alpha = Math.random() * 0.08 + 0.02 },
    })
  }
}

// ── Fog patches ──

function addFog(scene: Phaser.Scene, w: number, h: number) {
  for (let i = 0; i < 5; i++) {
    const fogPatch = scene.add.ellipse(
      Math.random() * w, h * 0.55 + Math.random() * h * 0.35,
      150 + Math.random() * 250, 30 + Math.random() * 40, 0x0a0a14, 0.25,
    )
    fogPatch.setDepth(40)
    scene.tweens.add({
      targets: fogPatch, x: fogPatch.x + (Math.random() - 0.5) * 80,
      alpha: { from: 0.1, to: 0.3 },
      duration: 6000 + Math.random() * 4000, yoyo: true, repeat: -1,
    })
  }
}

// ── Interactive object (drawn, not emoji) ──

interface ObjDef {
  id: string; x: number; y: number; label: string
  draw: (g: Phaser.GameObjects.Graphics, w: number, h: number) => void
  glow?: number
}

function addObject(scene: Phaser.Scene, def: ObjDef, solved: boolean) {
  const { id, x, y, label, draw, glow: glowColor = 0xd4a853 } = def

  const glowBg = scene.add.circle(0, 0, 50, solved ? 0x4ade80 : glowColor, solved ? 0.1 : 0.03)

  const objGfx = scene.add.graphics()
  draw(objGfx, 0, 0)

  const labelText = scene.add.text(0, 36, label, {
    fontSize: '11px', color: solved ? '#4ade80' : '#8b8778',
    fontFamily: 'Inter, sans-serif',
  }).setOrigin(0.5)

  let checkMark: Phaser.GameObjects.Text | null = null
  if (solved) {
    checkMark = scene.add.text(28, -28, '✓', { fontSize: '16px', color: '#4ade80', fontStyle: 'bold' }).setOrigin(0.5)
  }

  const hitArea = scene.add.rectangle(0, 0, 100, 90, 0x000000, 0.001).setInteractive({ useHandCursor: true })

  const children: Phaser.GameObjects.GameObject[] = [glowBg, objGfx, labelText, hitArea]
  if (checkMark) children.push(checkMark)
  const container = scene.add.container(x, y, children)
  container.setDepth(10)

  if (!solved) {
    hitArea.on('pointerover', () => {
      scene.tweens.add({ targets: glowBg, alpha: 0.15, duration: 200 })
      scene.tweens.add({ targets: container, scaleX: 1.06, scaleY: 1.06, duration: 200 })
    })
    hitArea.on('pointerout', () => {
      scene.tweens.add({ targets: glowBg, alpha: 0.03, duration: 200 })
      scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 200 })
    })
    hitArea.on('pointerdown', () => {
      scene.tweens.add({
        targets: container, scaleX: 0.93, scaleY: 0.93, duration: 80, yoyo: true,
        onComplete: () => eventBus.emit('objectClicked', id),
      })
    })
  }

  scene.tweens.add({
    targets: container, y: y - 3, duration: 2500 + Math.random() * 1000,
    yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  })

  return container
}

// ── Object draw functions ──

function drawMirror(g: Phaser.GameObjects.Graphics) {
  // Ornate frame
  g.lineStyle(3, 0x8b7355, 0.8)
  g.strokeEllipse(0, -4, 44, 56)
  g.lineStyle(1.5, 0xd4a853, 0.4)
  g.strokeEllipse(0, -4, 38, 50)
  // Mirror surface
  g.fillStyle(0x334455, 0.5)
  g.fillEllipse(0, -4, 32, 44)
  // Reflection highlight
  g.fillStyle(0x88aacc, 0.15)
  g.fillEllipse(-6, -10, 10, 18)
  // Frame ornament top
  g.fillStyle(0xd4a853, 0.5)
  g.fillCircle(0, -32, 4)
  // Handle
  g.fillStyle(0x8b7355, 0.6)
  g.fillRect(-2, 24, 4, 10)
}

function drawPainting(g: Phaser.GameObjects.Graphics) {
  // Frame
  g.fillStyle(0x5a4a30, 0.8)
  g.fillRect(-28, -24, 56, 48)
  g.fillStyle(0x8b7355, 0.6)
  g.fillRect(-26, -22, 52, 44)
  // Canvas
  g.fillStyle(0x1a2a1a, 0.7)
  g.fillRect(-22, -18, 44, 36)
  // Landscape scene
  g.fillStyle(0x1a3322, 0.5)
  g.fillTriangle(-10, 10, 5, -8, 20, 10)
  g.fillStyle(0x2a4433, 0.4)
  g.fillTriangle(-20, 10, -5, -4, 10, 10)
  // Moon in painting
  g.fillStyle(0xd4c888, 0.3)
  g.fillCircle(14, -10, 4)
  // Frame corners
  g.fillStyle(0xd4a853, 0.3)
  g.fillRect(-28, -24, 5, 5)
  g.fillRect(23, -24, 5, 5)
  g.fillRect(-28, 19, 5, 5)
  g.fillRect(23, 19, 5, 5)
}

function drawBookshelf(g: Phaser.GameObjects.Graphics) {
  // Shelf frame
  g.fillStyle(0x3a2a1a, 0.8)
  g.fillRect(-30, -28, 60, 56)
  g.fillStyle(0x2a1a0a, 0.6)
  g.fillRect(-28, -26, 56, 52)
  // Shelves
  g.fillStyle(0x4a3a2a, 0.7)
  g.fillRect(-28, -8, 56, 3)
  g.fillRect(-28, 14, 56, 3)
  // Books row 1
  const bookColors1 = [0x8b2020, 0x204488, 0x2a6630, 0x886620, 0x662266]
  bookColors1.forEach((c, i) => {
    g.fillStyle(c, 0.7)
    g.fillRect(-25 + i * 11, -25, 9, 16)
    g.lineStyle(0.5, 0xffffff, 0.1)
    g.lineBetween(-25 + i * 11 + 2, -24, -25 + i * 11 + 2, -10)
  })
  // Books row 2
  const bookColors2 = [0x884422, 0x224466, 0x446622, 0x664444]
  bookColors2.forEach((c, i) => {
    g.fillStyle(c, 0.6)
    g.fillRect(-24 + i * 13, -6, 11, 14)
  })
  // Books row 3
  g.fillStyle(0x553322, 0.5)
  g.fillRect(-22, 18, 8, 7)
  g.fillStyle(0x334455, 0.5)
  g.fillRect(-10, 17, 10, 8)
  g.fillStyle(0x442233, 0.5)
  g.fillRect(4, 18, 7, 7)
}

function drawGlobe(g: Phaser.GameObjects.Graphics) {
  // Stand
  g.fillStyle(0x5a4a30, 0.7)
  g.fillRect(-2, 16, 4, 14)
  g.fillStyle(0x4a3a20, 0.6)
  g.fillRect(-12, 28, 24, 3)
  // Globe sphere
  g.fillStyle(0x1a3344, 0.7)
  g.fillCircle(0, 4, 18)
  // Continents
  g.fillStyle(0x2a5533, 0.4)
  g.fillEllipse(-6, 0, 10, 14)
  g.fillEllipse(8, -4, 8, 10)
  g.fillEllipse(4, 10, 6, 6)
  // Grid lines
  g.lineStyle(0.4, 0x446677, 0.3)
  g.strokeEllipse(0, 4, 36, 20)
  g.strokeEllipse(0, 4, 24, 36)
  g.lineBetween(-18, 4, 18, 4)
  // Ring
  g.lineStyle(1.5, 0x8b7355, 0.6)
  g.strokeEllipse(0, 4, 40, 36)
}

function drawCauldron(g: Phaser.GameObjects.Graphics) {
  // Body
  g.fillStyle(0x2a2a2a, 0.8)
  g.fillEllipse(0, 8, 46, 36)
  g.fillStyle(0x1a1a1a, 0.6)
  g.fillEllipse(0, -2, 40, 12)
  // Rim
  g.lineStyle(2, 0x444444, 0.6)
  g.strokeEllipse(0, -2, 42, 14)
  // Legs
  g.fillStyle(0x333333, 0.7)
  g.fillRect(-16, 22, 4, 8)
  g.fillRect(12, 22, 4, 8)
  // Liquid glow
  g.fillStyle(0x33cc55, 0.2)
  g.fillEllipse(0, 0, 32, 8)
  // Bubbles
  g.fillStyle(0x44ee66, 0.3)
  g.fillCircle(-6, -4, 3)
  g.fillCircle(8, -2, 2)
  g.fillCircle(2, -6, 1.5)
  // Steam
  g.lineStyle(0.8, 0x44cc66, 0.15)
  g.beginPath(); g.moveTo(-8, -10); g.lineTo(-10, -22); g.lineTo(-6, -18); g.strokePath()
  g.beginPath(); g.moveTo(5, -10); g.lineTo(7, -24); g.lineTo(3, -18); g.strokePath()
}

function drawFuseBox(g: Phaser.GameObjects.Graphics) {
  // Box
  g.fillStyle(0x333340, 0.8)
  g.fillRect(-24, -22, 48, 44)
  g.lineStyle(1, 0x555565, 0.5)
  g.strokeRect(-24, -22, 48, 44)
  // Warning stripes
  g.fillStyle(0xccaa22, 0.3)
  g.fillRect(-24, -22, 48, 4)
  g.fillStyle(0x222230, 0.6)
  for (let x = -24; x < 24; x += 8) {
    g.fillRect(x, -22, 4, 4)
  }
  // Wires
  const wColors = [0xcc3333, 0x3366cc, 0x33aa44, 0xccaa33]
  wColors.forEach((c, i) => {
    g.lineStyle(2, c, 0.6)
    g.lineBetween(-16 + i * 10, -14, -16 + i * 10 + (i % 2 ? 4 : -4), 8)
    g.fillStyle(c, 0.5)
    g.fillCircle(-16 + i * 10, -14, 3)
    g.fillCircle(-16 + i * 10 + (i % 2 ? 4 : -4), 8, 3)
  })
  // Switch
  g.fillStyle(0xcc3333, 0.4)
  g.fillRect(14, -8, 6, 12)
}

function drawNumberLock(g: Phaser.GameObjects.Graphics) {
  // Lock body
  g.fillStyle(0x444450, 0.8)
  g.fillRoundedRect(-22, -18, 44, 36, 4)
  g.lineStyle(1, 0x666675, 0.4)
  g.strokeRoundedRect(-22, -18, 44, 36, 4)
  // Dial slots
  for (let i = 0; i < 4; i++) {
    g.fillStyle(0x1a1a22, 0.8)
    g.fillRoundedRect(-17 + i * 10, -10, 8, 16, 2)
    g.lineStyle(0.5, 0x888898, 0.3)
    g.strokeRoundedRect(-17 + i * 10, -10, 8, 16, 2)
    // Number hint
    g.fillStyle(0xd4a853, 0.4)
    g.fillRect(-15 + i * 10, -2, 4, 1)
  }
  // Keyhole
  g.fillStyle(0x1a1a22, 0.6)
  g.fillCircle(0, 14, 3)
  g.fillRect(-1, 14, 2, 4)
}

function drawSymbolLock(g: Phaser.GameObjects.Graphics) {
  // Crystal orb on pedestal
  g.fillStyle(0x3a3530, 0.7)
  g.fillRect(-10, 14, 20, 12)
  g.fillRect(-14, 24, 28, 4)
  // Orb
  g.fillStyle(0x2a2244, 0.6)
  g.fillCircle(0, 2, 18)
  g.lineStyle(1, 0x6644aa, 0.3)
  g.strokeCircle(0, 2, 18)
  // Inner glow
  g.fillStyle(0x8855cc, 0.15)
  g.fillCircle(0, 2, 12)
  // Symbols inside
  g.lineStyle(0.8, 0xaa88ff, 0.3)
  // Pentagram
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 72 - 90) * Math.PI / 180
    const a2 = ((i * 72 + 144) - 90) * Math.PI / 180
    g.lineBetween(Math.cos(a1) * 8, Math.sin(a1) * 8, Math.cos(a2) * 8, Math.sin(a2) * 8)
  }
  // Highlight
  g.fillStyle(0xccbbff, 0.1)
  g.fillCircle(-6, -6, 5)
}

function drawClock(g: Phaser.GameObjects.Graphics) {
  // Clock body
  g.fillStyle(0x3a2a1a, 0.8)
  g.fillCircle(0, 0, 24)
  g.lineStyle(2, 0x5a4a30, 0.7)
  g.strokeCircle(0, 0, 24)
  g.lineStyle(1, 0xd4a853, 0.3)
  g.strokeCircle(0, 0, 22)
  // Face
  g.fillStyle(0xd4c8a0, 0.1)
  g.fillCircle(0, 0, 20)
  // Hour marks
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 - 90) * Math.PI / 180
    const r1 = 17, r2 = i % 3 === 0 ? 14 : 16
    g.lineStyle(i % 3 === 0 ? 1.5 : 0.8, 0xd4a853, 0.5)
    g.lineBetween(Math.cos(a) * r2, Math.sin(a) * r2, Math.cos(a) * r1, Math.sin(a) * r1)
  }
  // Hands (static display)
  g.lineStyle(1.5, 0xd4a853, 0.5)
  g.lineBetween(0, 0, 0, -11)
  g.lineStyle(1, 0xd4a853, 0.4)
  g.lineBetween(0, 0, 8, 4)
  // Center
  g.fillStyle(0xd4a853, 0.6)
  g.fillCircle(0, 0, 2)
  // Pendulum rod below
  g.fillStyle(0x5a4a30, 0.5)
  g.fillRect(-1, 24, 2, 14)
  g.fillStyle(0xd4a853, 0.4)
  g.fillCircle(0, 40, 6)
}

// ═══════════════════════════════════════════════
//  Room Scenes
// ═══════════════════════════════════════════════

export class Room1Scene extends Phaser.Scene {
  constructor() { super('Room1') }

  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x0c0a08)
    const floorY = h * 0.68

    const bg = this.add.graphics()
    drawWallpaper(bg, w, h, floorY, 0x14100c, 'diamond')
    drawFloor(bg, w, h, floorY, 'wood')
    drawBaseboard(bg, w, floorY)

    // Crown molding
    bg.lineStyle(1, 0x2a2520, 0.3)
    bg.lineBetween(0, 4, w, 4)
    bg.lineStyle(0.5, 0x2a2520, 0.2)
    bg.lineBetween(0, 8, w, 8)

    // Arch doorframe
    const arch = this.add.graphics()
    arch.lineStyle(3, 0x3a2a1a, 0.5)
    arch.beginPath()
    arch.arc(w / 2, h * 0.18, w * 0.28, Math.PI, 0, false)
    arch.lineTo(w / 2 + w * 0.28, floorY - 6)
    arch.moveTo(w / 2 - w * 0.28, h * 0.18)
    arch.lineTo(w / 2 - w * 0.28, floorY - 6)
    arch.strokePath()
    // Keystone
    arch.fillStyle(0x3a2a1a, 0.4)
    arch.fillTriangle(w / 2 - 6, h * 0.18 - w * 0.28, w / 2 + 6, h * 0.18 - w * 0.28, w / 2, h * 0.18 - w * 0.28 + 10)

    // Wall sconces
    const sconce = this.add.graphics()
    sconce.fillStyle(0x3a3025, 0.5)
    sconce.fillRect(w * 0.12 - 5, h * 0.22, 10, 6)
    sconce.fillRect(w * 0.88 - 5, h * 0.22, 10, 6)

    // Cobwebs
    drawCobweb(bg, 0, 0, 50)
    drawCobweb(bg, w, 0, 45, true)

    // Cracks in wall
    drawCracks(bg, w * 0.6, h * 0.1, 40)
    drawCracks(bg, w * 0.15, h * 0.3, 30)

    // Small rug on floor
    const rug = this.add.graphics()
    rug.fillStyle(0x4a2020, 0.2)
    rug.fillEllipse(w / 2, floorY + (h - floorY) * 0.4, w * 0.5, 20)
    rug.lineStyle(0.5, 0x6a3030, 0.15)
    rug.strokeEllipse(w / 2, floorY + (h - floorY) * 0.4, w * 0.5, 20)

    addCandle(this, w * 0.12, h * 0.2, true)
    addCandle(this, w * 0.88, h * 0.2, true)

    addFog(this, w, h)

    addObject(this, {
      id: 'r1_mirror', x: w * 0.3, y: h * 0.4, label: 'Gương Soi',
      draw: drawMirror,
    }, !!data.solved?.r1_mirror)

    addObject(this, {
      id: 'r1_painting', x: w * 0.7, y: h * 0.38, label: 'Bức Tranh',
      draw: drawPainting,
    }, !!data.solved?.r1_painting)

    addDust(this, w, h)
    drawVignette(this, w, h)

    this.add.text(w / 2, h * 0.92, '— Tiền Sảnh —', {
      fontSize: '11px', color: '#2a2518', fontFamily: 'serif',
    }).setOrigin(0.5).setDepth(101)
  }
}

export class Room2Scene extends Phaser.Scene {
  constructor() { super('Room2') }

  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x08080e)
    const floorY = h * 0.68

    const bg = this.add.graphics()
    drawWallpaper(bg, w, h, floorY, 0x0e0e18, 'stripe')
    drawFloor(bg, w, h, floorY, 'wood')
    drawBaseboard(bg, w, floorY)

    // Window with moonlight
    const win = this.add.graphics()
    win.fillStyle(0x0a1530, 0.5)
    win.fillRect(w * 0.78, h * 0.06, 44, 55)
    win.lineStyle(2, 0x3a3530, 0.6)
    win.strokeRect(w * 0.78, h * 0.06, 44, 55)
    win.lineStyle(1.5, 0x3a3530, 0.5)
    win.lineBetween(w * 0.78 + 22, h * 0.06, w * 0.78 + 22, h * 0.06 + 55)
    win.lineBetween(w * 0.78, h * 0.06 + 27, w * 0.78 + 44, h * 0.06 + 27)
    // Moon
    win.fillStyle(0xccccdd, 0.3)
    win.fillCircle(w * 0.78 + 32, h * 0.06 + 14, 6)
    // Stars
    win.fillStyle(0xccccdd, 0.15)
    win.fillCircle(w * 0.78 + 10, h * 0.06 + 10, 1)
    win.fillCircle(w * 0.78 + 18, h * 0.06 + 20, 0.8)
    // Moonlight beam
    const moon = this.add.graphics()
    moon.fillStyle(0x6688cc, 0.025)
    moon.fillTriangle(w * 0.78 + 22, h * 0.06 + 55, w * 0.6, floorY, w * 0.98, floorY)

    // Curtains
    const curtain = this.add.graphics()
    curtain.fillStyle(0x2a1a1a, 0.4)
    curtain.fillRect(w * 0.75, h * 0.04, 10, 60)
    curtain.fillRect(w * 0.78 + 38, h * 0.04, 10, 60)
    // Curtain folds
    curtain.lineStyle(0.5, 0x3a2a2a, 0.3)
    for (let y = h * 0.04; y < h * 0.04 + 60; y += 8) {
      curtain.lineBetween(w * 0.75, y, w * 0.75 + 10, y + 3)
      curtain.lineBetween(w * 0.78 + 38, y, w * 0.78 + 48, y + 3)
    }

    // Extra bookshelves on wall (decorative)
    const deco = this.add.graphics()
    deco.fillStyle(0x1a1210, 0.4)
    deco.fillRect(w * 0.02, h * 0.15, 30, 50)
    for (let i = 0; i < 4; i++) {
      deco.fillStyle([0x552222, 0x223355, 0x335522, 0x554422][i], 0.3)
      deco.fillRect(w * 0.02 + 3 + i * 6, h * 0.17, 5, 12)
    }

    drawCobweb(bg, 0, 0, 40)

    addCandle(this, w * 0.5, h * 0.18, true)

    addFog(this, w, h)

    addObject(this, {
      id: 'r2_books', x: w * 0.3, y: h * 0.4, label: 'Kệ Sách',
      draw: drawBookshelf,
    }, !!data.solved?.r2_books)

    addObject(this, {
      id: 'r2_globe', x: w * 0.7, y: h * 0.4, label: 'Quả Cầu',
      draw: drawGlobe,
    }, !!data.solved?.r2_globe)

    addDust(this, w, h, 20)
    drawVignette(this, w, h)

    this.add.text(w / 2, h * 0.92, '— Thư Viện —', {
      fontSize: '11px', color: '#2a2518', fontFamily: 'serif',
    }).setOrigin(0.5).setDepth(101)
  }
}

export class Room3Scene extends Phaser.Scene {
  constructor() { super('Room3') }

  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x080a08)
    const floorY = h * 0.68

    const bg = this.add.graphics()
    drawWallpaper(bg, w, h, floorY, 0x0c100c, 'brick')
    drawFloor(bg, w, h, floorY, 'tile')
    drawBaseboard(bg, w, floorY)

    // Green ambient glow
    this.add.ellipse(w * 0.35, h * 0.5, 200, 180, 0x22aa44, 0.02).setDepth(1)

    // Shelves with bottles
    const shelf = this.add.graphics()
    shelf.fillStyle(0x2a2a20, 0.4)
    shelf.fillRect(w * 0.02, h * 0.2, 36, 4)
    shelf.fillRect(w * 0.02, h * 0.35, 36, 4)
    // Bottles
    const bottleColors = [0xcc3333, 0x3366cc, 0x33aa44, 0xccaa33]
    bottleColors.forEach((c, i) => {
      shelf.fillStyle(c, 0.3)
      shelf.fillRect(w * 0.02 + 4 + i * 8, h * 0.2 - 10, 5, 10)
      shelf.fillStyle(c, 0.2)
      shelf.fillRect(w * 0.02 + 4 + i * 8 + 1, h * 0.2 - 13, 3, 4)
    })

    // Pipes on wall
    const pipes = this.add.graphics()
    pipes.lineStyle(2, 0x445544, 0.3)
    pipes.lineBetween(w * 0.9, 0, w * 0.9, h * 0.5)
    pipes.lineBetween(w * 0.9, h * 0.5, w * 0.95, h * 0.5)
    pipes.lineStyle(1, 0x556655, 0.2)
    pipes.lineBetween(w * 0.85, h * 0.1, w * 0.85, h * 0.4)
    // Drip
    const drip = this.add.circle(w * 0.85, h * 0.4, 2, 0x4488aa, 0.3)
    this.tweens.add({
      targets: drip, y: floorY - 10, alpha: 0,
      duration: 2000, repeat: -1, delay: 1000,
      onRepeat: () => { drip.y = h * 0.4; drip.alpha = 0.3 },
    })

    // Bubbles rising
    for (let i = 0; i < 10; i++) {
      const bubble = this.add.circle(
        w * 0.25 + Math.random() * w * 0.5,
        h * 0.55 + Math.random() * h * 0.1,
        Math.random() * 2.5 + 0.5, 0x44cc66, 0.12,
      )
      bubble.setDepth(5)
      this.tweens.add({
        targets: bubble, y: bubble.y - 30 - Math.random() * 50, alpha: 0,
        duration: 2500 + Math.random() * 2000, repeat: -1, delay: Math.random() * 2000,
        onRepeat: () => {
          bubble.x = w * 0.25 + Math.random() * w * 0.5
          bubble.y = h * 0.55 + Math.random() * h * 0.1
          bubble.alpha = 0.12
        },
      })
    }

    drawCracks(bg, w * 0.7, h * 0.08, 35)

    addCandle(this, w * 0.14, h * 0.22)
    addCandle(this, w * 0.86, h * 0.22)

    addFog(this, w, h)

    addObject(this, {
      id: 'r3_potion', x: w * 0.3, y: h * 0.4, label: 'Nồi Thuốc',
      draw: drawCauldron, glow: 0x44cc66,
    }, !!data.solved?.r3_potion)

    addObject(this, {
      id: 'r3_wires', x: w * 0.7, y: h * 0.4, label: 'Bảng Điện',
      draw: drawFuseBox, glow: 0xccaa33,
    }, !!data.solved?.r3_wires)

    addDust(this, w, h, 15)
    drawVignette(this, w, h)

    this.add.text(w / 2, h * 0.92, '— Phòng Thí Nghiệm —', {
      fontSize: '11px', color: '#2a3528', fontFamily: 'serif',
    }).setOrigin(0.5).setDepth(101)
  }
}

export class Room4Scene extends Phaser.Scene {
  constructor() { super('Room4') }

  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x08060a)
    const floorY = h * 0.68

    const bg = this.add.graphics()
    drawWallpaper(bg, w, h, floorY, 0x0e0a10, 'plain')
    drawFloor(bg, w, h, floorY, 'stone')
    drawBaseboard(bg, w, floorY)

    // Vault door
    const vault = this.add.graphics()
    vault.lineStyle(3, 0x444450, 0.5)
    vault.strokeRoundedRect(w * 0.18, h * 0.06, w * 0.64, h * 0.56, 6)
    vault.lineStyle(1.5, 0x555565, 0.3)
    vault.strokeRoundedRect(w * 0.2, h * 0.08, w * 0.6, h * 0.52, 4)
    // Rivets
    const rivets = [
      [w * 0.2, h * 0.08], [w * 0.8, h * 0.08],
      [w * 0.2, h * 0.58], [w * 0.8, h * 0.58],
      [w * 0.2, h * 0.33], [w * 0.8, h * 0.33],
    ]
    rivets.forEach(([rx, ry]) => {
      vault.fillStyle(0x666675, 0.4)
      vault.fillCircle(rx, ry, 3)
      vault.fillStyle(0x888898, 0.2)
      vault.fillCircle(rx - 0.5, ry - 0.5, 1.5)
    })

    // Warning light
    const redLight = this.add.circle(w * 0.5, h * 0.04, 4, 0xff3333, 0.6)
    this.add.circle(w * 0.5, h * 0.04, 10, 0xff3333, 0.05)
    this.tweens.add({
      targets: redLight, alpha: { from: 0.15, to: 0.8 },
      duration: 900, yoyo: true, repeat: -1,
    })

    // Chains
    const chains = this.add.graphics()
    chains.lineStyle(1.5, 0x555565, 0.3)
    for (let y = h * 0.1; y < h * 0.55; y += 8) {
      chains.strokeEllipse(w * 0.16, y, 6, 8)
      chains.strokeEllipse(w * 0.84, y, 6, 8)
    }

    drawCracks(bg, w * 0.3, h * 0.05, 50)
    drawCracks(bg, w * 0.65, h * 0.5, 40)
    drawCobweb(bg, 0, 0, 55)
    drawCobweb(bg, w, 0, 50, true)

    addFog(this, w, h)

    addObject(this, {
      id: 'r4_lock1', x: w * 0.2, y: h * 0.38, label: 'Mã Số',
      draw: drawNumberLock,
    }, !!data.solved?.r4_lock1)

    addObject(this, {
      id: 'r4_lock2', x: w * 0.5, y: h * 0.38, label: 'Pha Lê',
      draw: drawSymbolLock, glow: 0x8855cc,
    }, !!data.solved?.r4_lock2)

    addObject(this, {
      id: 'r4_lock3', x: w * 0.8, y: h * 0.38, label: 'Đồng Hồ',
      draw: drawClock,
    }, !!data.solved?.r4_lock3)

    addDust(this, w, h, 25)
    drawVignette(this, w, h)

    this.add.text(w / 2, h * 0.92, '— Tầng Hầm —', {
      fontSize: '11px', color: '#2a2028', fontFamily: 'serif',
    }).setOrigin(0.5).setDepth(101)
  }
}
