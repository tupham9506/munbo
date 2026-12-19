import Phaser from 'phaser'

// ═══════════════════════════════════════════════
//  Space Station procedural art helpers
// ═══════════════════════════════════════════════

function drawMetalWall(g: Phaser.GameObjects.Graphics, w: number, wallH: number, tint: number) {
  g.fillStyle(tint, 1)
  g.fillRect(0, 0, w, wallH)
  // Panel seams
  g.lineStyle(0.5, 0xffffff, 0.03)
  const pw = 60
  for (let x = 0; x < w; x += pw) g.lineBetween(x, 0, x, wallH)
  g.lineStyle(0.3, 0xffffff, 0.02)
  for (let y = 0; y < wallH; y += 40) g.lineBetween(0, y, w, y)
  // Rivets
  g.fillStyle(0xffffff, 0.04)
  for (let x = pw / 2; x < w; x += pw) {
    g.fillCircle(x, 10, 2)
    g.fillCircle(x, wallH - 10, 2)
  }
}

function drawMetalFloor(g: Phaser.GameObjects.Graphics, w: number, h: number, floorY: number) {
  g.fillStyle(0x0a0c12, 0.95)
  g.fillRect(0, floorY, w, h - floorY)
  // Grid plates
  g.lineStyle(0.4, 0x1a2030, 0.4)
  const gs = 24
  for (let x = 0; x < w; x += gs) g.lineBetween(x, floorY, x, h)
  for (let y = floorY; y < h; y += gs) g.lineBetween(0, y, w, y)
  // Floor edge strip
  g.fillStyle(0x334455, 0.15)
  g.fillRect(0, floorY - 2, w, 4)
}

function drawNeonStrip(g: Phaser.GameObjects.Graphics, w: number, y: number, color: number, alpha = 0.3) {
  g.fillStyle(color, alpha)
  g.fillRect(0, y, w, 2)
  g.fillStyle(color, alpha * 0.3)
  g.fillRect(0, y - 4, w, 10)
}

function drawVignette(scene: Phaser.Scene, w: number, h: number) {
  const vig = scene.add.graphics()
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.5, 0, 0, 0.5)
  vig.fillRect(0, 0, w * 0.25, h)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0.5, 0.5, 0)
  vig.fillRect(w * 0.75, 0, w * 0.25, h)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.3, 0.3, 0, 0)
  vig.fillRect(0, 0, w, h * 0.12)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.35, 0.35)
  vig.fillRect(0, h * 0.88, w, h * 0.12)
  vig.setDepth(100)
}

function addParticles(scene: Phaser.Scene, w: number, h: number, color: number, count = 20) {
  for (let i = 0; i < count; i++) {
    const size = Math.random() * 1 + 0.3
    const dot = scene.add.circle(Math.random() * w, Math.random() * h, size, color, Math.random() * 0.06 + 0.01)
    dot.setDepth(50)
    scene.tweens.add({
      targets: dot, y: dot.y - 40 - Math.random() * 50, alpha: 0,
      duration: 5000 + Math.random() * 4000, repeat: -1, delay: Math.random() * 3000,
      onRepeat: () => { dot.x = Math.random() * w; dot.y = h + 10; dot.alpha = Math.random() * 0.06 + 0.01 },
    })
  }
}

function addAmbientGlow(scene: Phaser.Scene, x: number, y: number, color: number, r = 100) {
  const g = scene.add.ellipse(x, y, r * 2, r * 1.5, color, 0.03)
  g.setDepth(1)
  scene.tweens.add({
    targets: g, alpha: { from: 0.02, to: 0.05 },
    duration: 3000 + Math.random() * 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  })
}

// ── Interactive object ──

interface ObjDef {
  id: string; x: number; y: number; label: string
  draw: (g: Phaser.GameObjects.Graphics) => void
  glow?: number
}

function addObject(scene: Phaser.Scene, def: ObjDef, solved: boolean) {
  const { x, y, label, draw, glow: glowColor = 0x00d4ff } = def
  const glowBg = scene.add.circle(0, 0, 50, solved ? 0x4ade80 : glowColor, solved ? 0.1 : 0.03)
  const objGfx = scene.add.graphics()
  draw(objGfx)
  const labelText = scene.add.text(0, 36, label, {
    fontSize: '11px', color: solved ? '#4ade80' : '#667788', fontFamily: 'Inter, sans-serif',
  }).setOrigin(0.5)
  let checkMark: Phaser.GameObjects.Text | null = null
  if (solved) checkMark = scene.add.text(28, -28, '✓', { fontSize: '16px', color: '#4ade80', fontStyle: 'bold' }).setOrigin(0.5)
  const children: Phaser.GameObjects.GameObject[] = [glowBg, objGfx, labelText]
  if (checkMark) children.push(checkMark)
  const container = scene.add.container(x, y, children).setDepth(10)
  scene.tweens.add({ targets: container, y: y - 2, duration: 2500 + Math.random() * 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  return container
}

// ── Object draw functions ──

function drawStarmap(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x0a1525, 0.7)
  g.fillRoundedRect(-28, -22, 56, 44, 4)
  g.lineStyle(1.5, 0x00d4ff, 0.3)
  g.strokeRoundedRect(-28, -22, 56, 44, 4)
  g.lineStyle(0.4, 0x00d4ff, 0.15)
  for (let x = -20; x <= 20; x += 10) g.lineBetween(x, -18, x, 18)
  for (let y = -18; y <= 18; y += 9) g.lineBetween(-20, y, 20, y)
  g.fillStyle(0x00d4ff, 0.5)
  g.fillCircle(-10, -8, 2); g.fillCircle(5, 4, 1.5); g.fillCircle(12, -12, 2)
  g.fillCircle(-4, 10, 1); g.fillCircle(16, 8, 1.5)
  g.lineStyle(0.3, 0x00d4ff, 0.2)
  g.lineBetween(-10, -8, 5, 4); g.lineBetween(5, 4, 12, -12)
}

function drawFreqConsole(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x1a1210, 0.8)
  g.fillRoundedRect(-24, -18, 48, 36, 4)
  g.lineStyle(1.5, 0xff6b35, 0.3)
  g.strokeRoundedRect(-24, -18, 48, 36, 4)
  const wavePts = Array.from({ length: 20 }, (_, i) => ({ x: -18 + i * 2, y: Math.sin(i * 0.6) * 6 }))
  g.lineStyle(1, 0xff6b35, 0.5)
  g.beginPath(); wavePts.forEach((p, i) => i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)); g.strokePath()
  for (let i = 0; i < 4; i++) {
    g.fillStyle(0xff6b35, 0.3)
    g.fillRect(-16 + i * 10, 10, 6, 3)
  }
  g.fillStyle(0xff6b35, 0.5); g.fillCircle(16, -10, 2)
}

function drawSwitchBox(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x0a1a0a, 0.8)
  g.fillRoundedRect(-26, -20, 52, 40, 4)
  g.lineStyle(1.5, 0x00ff88, 0.3)
  g.strokeRoundedRect(-26, -20, 52, 40, 4)
  for (let i = 0; i < 6; i++) {
    const sx = -18 + (i % 3) * 14, sy = -10 + Math.floor(i / 3) * 16
    g.fillStyle(i % 2 === 0 ? 0x00ff88 : 0x222222, 0.5)
    g.fillRoundedRect(sx, sy, 10, 12, 2)
    g.fillStyle(0x00ff88, i % 2 === 0 ? 0.6 : 0.1)
    g.fillCircle(sx + 5, sy + 3, 2)
  }
}

function drawOxyTank(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x1a2a3a, 0.7)
  g.fillRoundedRect(-8, -24, 16, 44, 6)
  g.lineStyle(1, 0xff3366, 0.3)
  g.strokeRoundedRect(-8, -24, 16, 44, 6)
  g.fillStyle(0xff3366, 0.3)
  g.fillRect(-5, 0, 10, 16)
  g.fillStyle(0xff3366, 0.15)
  g.fillRect(-5, -20, 10, 20)
  g.fillStyle(0x334455, 0.6)
  g.fillRect(-3, -26, 6, 4)
  g.lineStyle(0.5, 0xff3366, 0.4)
  g.lineBetween(-5, -4, 5, -4)
  g.fillStyle(0xff3366, 0.5); g.fillCircle(0, -4, 2)
}

function drawReactorCore(g: Phaser.GameObjects.Graphics) {
  g.lineStyle(2, 0xffcc00, 0.3)
  g.strokeCircle(0, 0, 24)
  g.lineStyle(1, 0xffcc00, 0.2)
  g.strokeCircle(0, 0, 18)
  g.strokeCircle(0, 0, 12)
  g.fillStyle(0xffcc00, 0.3)
  g.fillCircle(0, 0, 6)
  for (let i = 0; i < 4; i++) {
    const a = (i * 90) * Math.PI / 180
    g.fillStyle(0xffcc00, 0.4)
    g.fillCircle(Math.cos(a) * 15, Math.sin(a) * 15, 3)
  }
  g.lineStyle(0.5, 0xffcc00, 0.15)
  g.lineBetween(-24, 0, 24, 0); g.lineBetween(0, -24, 0, 24)
}

function drawWaveGen(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x1a0a2a, 0.7)
  g.fillRoundedRect(-24, -20, 48, 40, 6)
  g.lineStyle(1.5, 0x9933ff, 0.3)
  g.strokeRoundedRect(-24, -20, 48, 40, 6)
  g.lineStyle(1, 0x9933ff, 0.4)
  g.beginPath()
  for (let i = 0; i <= 36; i++) {
    const px = -18 + i, py = Math.sin(i * 0.3) * 8
    i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)
  }
  g.strokePath()
  for (let i = 0; i < 4; i++) {
    g.fillStyle(0x9933ff, 0.3)
    g.fillCircle(-12 + i * 8, 14, 3)
  }
}

function drawNavConsole(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x0a1520, 0.8)
  g.fillRoundedRect(-28, -18, 56, 36, 4)
  g.lineStyle(1.5, 0x33ccff, 0.3)
  g.strokeRoundedRect(-28, -18, 56, 36, 4)
  g.fillStyle(0x33ccff, 0.3)
  g.fillCircle(-8, -2, 2); g.fillCircle(4, -6, 1.5); g.fillCircle(12, 2, 2)
  g.lineStyle(0.5, 0x33ccff, 0.2)
  g.lineBetween(-8, -2, 4, -6); g.lineBetween(4, -6, 12, 2)
  g.fillStyle(0x33ccff, 0.1)
  for (let i = 0; i < 6; i++) g.fillRect(-20 + i * 7, 10, 5, 3)
}

function drawSatDish(g: Phaser.GameObjects.Graphics) {
  g.lineStyle(2, 0xff9933, 0.4)
  g.beginPath(); g.arc(0, -4, 22, Math.PI * 1.1, Math.PI * 1.9, false); g.strokePath()
  g.lineStyle(1, 0xff9933, 0.25)
  g.beginPath(); g.arc(0, -4, 16, Math.PI * 1.15, Math.PI * 1.85, false); g.strokePath()
  g.lineStyle(1.5, 0xff9933, 0.3)
  g.lineBetween(0, -4, 0, 20)
  g.fillStyle(0xff9933, 0.4); g.fillCircle(0, -4, 3)
  g.fillStyle(0x334455, 0.5)
  g.fillRect(-8, 20, 16, 4)
}

function drawCrate(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x2a3020, 0.7)
  g.fillRect(-18, -14, 36, 28)
  g.lineStyle(1.5, 0x66ff33, 0.2)
  g.strokeRect(-18, -14, 36, 28)
  g.lineStyle(0.8, 0x66ff33, 0.15)
  g.lineBetween(-18, 0, 18, 0)
  g.lineBetween(0, -14, 0, 14)
  g.fillStyle(0x66ff33, 0.3)
  g.fillRect(-6, -6, 12, 12)
  g.fillStyle(0x66ff33, 0.15)
  g.fillRect(-3, -3, 6, 6)
}

function drawColorLock(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x1a1020, 0.8)
  g.fillRoundedRect(-22, -16, 44, 32, 4)
  g.lineStyle(1.5, 0xff33cc, 0.3)
  g.strokeRoundedRect(-22, -16, 44, 32, 4)
  const colors = [0xef4444, 0x22c55e, 0x3b82f6, 0xa855f7]
  colors.forEach((c, i) => {
    g.fillStyle(c, 0.5)
    g.fillCircle(-12 + i * 8, 0, 4)
  })
}

function drawLaunchConsole(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x0a1020, 0.8)
  g.fillRoundedRect(-28, -20, 56, 40, 6)
  g.lineStyle(2, 0x3399ff, 0.3)
  g.strokeRoundedRect(-28, -20, 56, 40, 6)
  for (let i = 0; i < 6; i++) {
    g.fillStyle(0x3399ff, 0.2)
    g.fillRoundedRect(-22 + i * 8, -12, 6, 10, 2)
  }
  g.fillStyle(0x3399ff, 0.4)
  g.fillRect(-10, 8, 20, 6)
  g.fillStyle(0x0a1020, 1)
  g.fillRect(-8, 9, 16, 4)
}

function drawIgnitionBtn(g: Phaser.GameObjects.Graphics) {
  g.lineStyle(3, 0xff3333, 0.4)
  g.strokeCircle(0, 0, 22)
  g.lineStyle(1.5, 0xff3333, 0.25)
  g.strokeCircle(0, 0, 16)
  g.fillStyle(0xff3333, 0.3)
  g.fillCircle(0, 0, 10)
  g.fillStyle(0xff5555, 0.5)
  g.fillCircle(0, 0, 5)
  g.fillStyle(0xff3333, 0.15)
  g.fillTriangle(-6, -4, 6, -4, 0, -16)
}

// ═══════════════════════════════════════════════
//  Room 1 — Bridge (Khoang Lái) 🚀
// ═══════════════════════════════════════════════

export class Room1Scene extends Phaser.Scene {
  constructor() { super('Room1') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x060810)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x0c1018)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x00d4ff)
    drawNeonStrip(bg, w, 8, 0x00d4ff, 0.15)

    // Viewport (window to space)
    const vp = this.add.graphics()
    vp.fillStyle(0x020408, 0.9)
    vp.fillRoundedRect(w * 0.25, h * 0.05, w * 0.5, h * 0.28, 8)
    vp.lineStyle(2, 0x334455, 0.4)
    vp.strokeRoundedRect(w * 0.25, h * 0.05, w * 0.5, h * 0.28, 8)
    // Stars
    for (let i = 0; i < 30; i++) {
      vp.fillStyle(0xffffff, Math.random() * 0.4 + 0.1)
      vp.fillCircle(w * 0.26 + Math.random() * w * 0.48, h * 0.06 + Math.random() * h * 0.26, Math.random() * 1.2 + 0.3)
    }
    // Planet
    vp.fillStyle(0x224466, 0.4)
    vp.fillCircle(w * 0.6, h * 0.22, 16)
    vp.fillStyle(0x335577, 0.2)
    vp.fillCircle(w * 0.6, h * 0.22, 12)

    // Console shelf
    const shelf = this.add.graphics()
    shelf.fillStyle(0x0e1620, 0.7)
    shelf.fillRect(0, floorY - 10, w, 10)

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x00d4ff)
    addParticles(this, w, h, 0x00d4ff, 15)

    addObject(this, { id: 'r1_starmap', x: w * 0.3, y: h * 0.46, label: 'Bản Đồ Sao', draw: drawStarmap, glow: 0x00d4ff }, !!data.solved?.r1_starmap)
    addObject(this, { id: 'r1_freq', x: w * 0.7, y: h * 0.46, label: 'Tần Số', draw: drawFreqConsole, glow: 0xff6b35 }, !!data.solved?.r1_freq)

    drawVignette(this, w, h)
    this.add.text(w / 2, h * 0.94, '— Khoang Lái —', { fontSize: '11px', color: '#1a3040', fontFamily: 'sans-serif' }).setOrigin(0.5).setDepth(101)
  }
}

// ═══════════════════════════════════════════════
//  Room 2 — Life Support (Khoang Sinh Tồn) 🫧
// ═══════════════════════════════════════════════

export class Room2Scene extends Phaser.Scene {
  constructor() { super('Room2') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x060a08)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x0a120e)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x00ff88)
    drawNeonStrip(bg, w, 8, 0x00ff88, 0.12)

    // Plant chamber
    const pc = this.add.graphics()
    pc.fillStyle(0x001a0a, 0.5)
    pc.fillRoundedRect(w * 0.7, h * 0.08, w * 0.22, h * 0.3, 6)
    pc.lineStyle(1, 0x00ff88, 0.15)
    pc.strokeRoundedRect(w * 0.7, h * 0.08, w * 0.22, h * 0.3, 6)
    // Plants
    pc.fillStyle(0x22aa44, 0.3)
    pc.fillTriangle(w * 0.78, h * 0.14, w * 0.74, h * 0.3, w * 0.82, h * 0.3)
    pc.fillStyle(0x33bb55, 0.2)
    pc.fillTriangle(w * 0.84, h * 0.16, w * 0.80, h * 0.32, w * 0.88, h * 0.32)

    // Pipes
    const pipes = this.add.graphics()
    pipes.lineStyle(2.5, 0x334445, 0.3)
    pipes.lineBetween(w * 0.08, 0, w * 0.08, floorY)
    pipes.lineBetween(w * 0.92, 0, w * 0.92, floorY)
    pipes.lineStyle(1.5, 0x445555, 0.2)
    pipes.lineBetween(w * 0.08, h * 0.35, w * 0.3, h * 0.35)

    // Bubbles
    for (let i = 0; i < 12; i++) {
      const bub = this.add.circle(w * 0.3 + Math.random() * w * 0.4, h * 0.5 + Math.random() * h * 0.15, Math.random() * 2 + 0.5, 0x00ff88, 0.08)
      bub.setDepth(5)
      this.tweens.add({
        targets: bub, y: bub.y - 30 - Math.random() * 40, alpha: 0,
        duration: 2500 + Math.random() * 2000, repeat: -1, delay: Math.random() * 2000,
        onRepeat: () => { bub.x = w * 0.3 + Math.random() * w * 0.4; bub.y = h * 0.5 + Math.random() * h * 0.15; bub.alpha = 0.08 },
      })
    }

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x00ff88)
    addParticles(this, w, h, 0x00ff88, 12)

    addObject(this, { id: 'r2_switches', x: w * 0.3, y: h * 0.46, label: 'Công Tắc Oxy', draw: drawSwitchBox, glow: 0x00ff88 }, !!data.solved?.r2_switches)
    addObject(this, { id: 'r2_tank', x: w * 0.7, y: h * 0.46, label: 'Bể Phản Ứng', draw: drawOxyTank, glow: 0xff3366 }, !!data.solved?.r2_tank)

    drawVignette(this, w, h)
    this.add.text(w / 2, h * 0.94, '— Khoang Sinh Tồn —', { fontSize: '11px', color: '#1a3028', fontFamily: 'sans-serif' }).setOrigin(0.5).setDepth(101)
  }
}

// ═══════════════════════════════════════════════
//  Room 3 — Engine Room (Khoang Máy) ⚡
// ═══════════════════════════════════════════════

export class Room3Scene extends Phaser.Scene {
  constructor() { super('Room3') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x0a0806)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x14100a)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0xffcc00)
    drawNeonStrip(bg, w, 8, 0xffcc00, 0.12)

    // Warning stripes
    const warn = this.add.graphics()
    warn.fillStyle(0xffcc00, 0.08)
    for (let x = 0; x < w; x += 24) {
      warn.fillRect(x, floorY - 8, 12, 6)
    }

    // Reactor glow center
    addAmbientGlow(this, w * 0.5, h * 0.3, 0xffcc00, 120)

    // Warning light
    const redLight = this.add.circle(w * 0.9, h * 0.06, 4, 0xff3333, 0.6)
    this.add.circle(w * 0.9, h * 0.06, 10, 0xff3333, 0.04)
    this.tweens.add({ targets: redLight, alpha: { from: 0.15, to: 0.8 }, duration: 900, yoyo: true, repeat: -1 })

    // Pipes
    const pipes = this.add.graphics()
    pipes.lineStyle(3, 0x444430, 0.3)
    pipes.lineBetween(w * 0.1, h * 0.1, w * 0.1, floorY)
    pipes.lineBetween(w * 0.9, h * 0.1, w * 0.9, floorY)
    pipes.lineStyle(1.5, 0x554420, 0.2)
    pipes.lineBetween(w * 0.1, h * 0.3, w * 0.4, h * 0.3)
    pipes.lineBetween(w * 0.6, h * 0.3, w * 0.9, h * 0.3)

    addParticles(this, w, h, 0xffcc00, 18)

    addObject(this, { id: 'r3_reactor', x: w * 0.3, y: h * 0.46, label: 'Lõi Năng Lượng', draw: drawReactorCore, glow: 0xffcc00 }, !!data.solved?.r3_reactor)
    addObject(this, { id: 'r3_wave', x: w * 0.7, y: h * 0.46, label: 'Sóng Cộng Hưởng', draw: drawWaveGen, glow: 0x9933ff }, !!data.solved?.r3_wave)

    drawVignette(this, w, h)
    this.add.text(w / 2, h * 0.94, '— Khoang Máy —', { fontSize: '11px', color: '#302a18', fontFamily: 'sans-serif' }).setOrigin(0.5).setDepth(101)
  }
}

// ═══════════════════════════════════════════════
//  Room 4 — Comms (Khoang Liên Lạc) 📡
// ═══════════════════════════════════════════════

export class Room4Scene extends Phaser.Scene {
  constructor() { super('Room4') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x060810)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x0a1020)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x33ccff)
    drawNeonStrip(bg, w, 8, 0xff9933, 0.1)

    // Screens on wall
    const scr = this.add.graphics()
    for (let i = 0; i < 3; i++) {
      const sx = w * 0.15 + i * w * 0.25
      scr.fillStyle(0x081520, 0.6)
      scr.fillRoundedRect(sx, h * 0.06, w * 0.18, h * 0.16, 4)
      scr.lineStyle(1, 0x33ccff, 0.15)
      scr.strokeRoundedRect(sx, h * 0.06, w * 0.18, h * 0.16, 4)
      // Scan lines
      scr.fillStyle(0x33ccff, 0.03)
      for (let y = h * 0.07; y < h * 0.21; y += 3) scr.fillRect(sx + 2, y, w * 0.18 - 4, 1)
    }

    // Antenna
    const ant = this.add.graphics()
    ant.lineStyle(1.5, 0x556677, 0.3)
    ant.lineBetween(w * 0.05, h * 0.15, w * 0.05, h * 0.5)
    ant.lineBetween(w * 0.03, h * 0.15, w * 0.07, h * 0.15)

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x33ccff)
    addParticles(this, w, h, 0x33ccff, 15)

    addObject(this, { id: 'r4_coords', x: w * 0.3, y: h * 0.46, label: 'Tọa Độ SOS', draw: drawNavConsole, glow: 0x33ccff }, !!data.solved?.r4_coords)
    addObject(this, { id: 'r4_dish', x: w * 0.7, y: h * 0.46, label: 'Chảo Vệ Tinh', draw: drawSatDish, glow: 0xff9933 }, !!data.solved?.r4_dish)

    drawVignette(this, w, h)
    this.add.text(w / 2, h * 0.94, '— Khoang Liên Lạc —', { fontSize: '11px', color: '#1a2838', fontFamily: 'sans-serif' }).setOrigin(0.5).setDepth(101)
  }
}

// ═══════════════════════════════════════════════
//  Room 5 — Cargo Bay (Khoang Hàng) 📦
// ═══════════════════════════════════════════════

export class Room5Scene extends Phaser.Scene {
  constructor() { super('Room5') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x080a06)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x101410)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x66ff33)
    drawNeonStrip(bg, w, 8, 0xff33cc, 0.1)

    // Shelving racks
    const rack = this.add.graphics()
    rack.fillStyle(0x1a2018, 0.4)
    rack.fillRect(w * 0.02, h * 0.1, w * 0.1, h * 0.5)
    rack.fillRect(w * 0.88, h * 0.1, w * 0.1, h * 0.5)
    rack.lineStyle(0.5, 0x66ff33, 0.08)
    for (let y = h * 0.1; y < h * 0.6; y += 20) {
      rack.lineBetween(w * 0.02, y, w * 0.12, y)
      rack.lineBetween(w * 0.88, y, w * 0.98, y)
    }
    // Small boxes on racks
    rack.fillStyle(0x2a3020, 0.3)
    rack.fillRect(w * 0.03, h * 0.12, 12, 10)
    rack.fillRect(w * 0.07, h * 0.12, 8, 10)
    rack.fillRect(w * 0.89, h * 0.14, 10, 8)

    // Loading dock marks
    bg.fillStyle(0x66ff33, 0.05)
    bg.fillRect(w * 0.3, floorY + 4, w * 0.4, 2)

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x66ff33)
    addParticles(this, w, h, 0x66ff33, 10)

    addObject(this, { id: 'r5_cargo', x: w * 0.3, y: h * 0.46, label: 'Hàng Hóa', draw: drawCrate, glow: 0x66ff33 }, !!data.solved?.r5_cargo)
    addObject(this, { id: 'r5_color', x: w * 0.7, y: h * 0.46, label: 'Khóa Màu', draw: drawColorLock, glow: 0xff33cc }, !!data.solved?.r5_color)

    drawVignette(this, w, h)
    this.add.text(w / 2, h * 0.94, '— Khoang Hàng —', { fontSize: '11px', color: '#1a3018', fontFamily: 'sans-serif' }).setOrigin(0.5).setDepth(101)
  }
}

// ═══════════════════════════════════════════════
//  Room 6 — Escape Pod (Khoang Thoát) 🚪
// ═══════════════════════════════════════════════

export class Room6Scene extends Phaser.Scene {
  constructor() { super('Room6') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x080608)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x100c14)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0xff3333)
    drawNeonStrip(bg, w, 8, 0x3399ff, 0.12)

    // Escape pod door
    const door = this.add.graphics()
    door.fillStyle(0x1a1420, 0.5)
    door.fillRoundedRect(w * 0.3, h * 0.05, w * 0.4, h * 0.3, 10)
    door.lineStyle(2, 0xff3333, 0.2)
    door.strokeRoundedRect(w * 0.3, h * 0.05, w * 0.4, h * 0.3, 10)
    door.lineStyle(0.8, 0xff3333, 0.1)
    door.lineBetween(w * 0.5, h * 0.05, w * 0.5, h * 0.35)
    // Warning
    door.fillStyle(0xff3333, 0.1)
    door.fillRect(w * 0.35, h * 0.06, w * 0.3, 6)

    // Countdown display (decorative)
    const cd = this.add.graphics()
    cd.fillStyle(0x0a0a14, 0.7)
    cd.fillRoundedRect(w * 0.35, h * 0.38, w * 0.3, 24, 4)
    cd.lineStyle(1, 0xff3333, 0.2)
    cd.strokeRoundedRect(w * 0.35, h * 0.38, w * 0.3, 24, 4)

    // Red warning lights
    const r1 = this.add.circle(w * 0.1, h * 0.1, 3, 0xff3333, 0.5)
    const r2 = this.add.circle(w * 0.9, h * 0.1, 3, 0xff3333, 0.5)
    this.tweens.add({ targets: [r1, r2], alpha: { from: 0.2, to: 0.8 }, duration: 600, yoyo: true, repeat: -1 })

    addAmbientGlow(this, w * 0.5, h * 0.3, 0xff3333, 80)
    addAmbientGlow(this, w * 0.5, h * 0.5, 0x3399ff, 60)
    addParticles(this, w, h, 0xff3333, 12)

    addObject(this, { id: 'r6_launch', x: w * 0.3, y: h * 0.54, label: 'Mã Phóng', draw: drawLaunchConsole, glow: 0x3399ff }, !!data.solved?.r6_launch)
    addObject(this, { id: 'r6_ignition', x: w * 0.7, y: h * 0.54, label: 'Khởi Động', draw: drawIgnitionBtn, glow: 0xff3333 }, !!data.solved?.r6_ignition)

    drawVignette(this, w, h)
    this.add.text(w / 2, h * 0.94, '— Khoang Thoát —', { fontSize: '11px', color: '#301828', fontFamily: 'sans-serif' }).setOrigin(0.5).setDepth(101)
  }
}

// ── Room objects & secrets export ──

export const ROOM_OBJECTS: Record<number, { id: string; xPct: number; yPct: number; label: string }[]> = {
  1: [
    { id: 'r1_starmap', xPct: 0.3, yPct: 0.46, label: '⭐ Sao' },
    { id: 'r1_freq', xPct: 0.7, yPct: 0.46, label: '📻 Tần' },
  ],
  2: [
    { id: 'r2_switches', xPct: 0.3, yPct: 0.46, label: '🫧 Oxy' },
    { id: 'r2_tank', xPct: 0.7, yPct: 0.46, label: '🧪 Bể' },
  ],
  3: [
    { id: 'r3_reactor', xPct: 0.3, yPct: 0.46, label: '⚡ Lõi' },
    { id: 'r3_wave', xPct: 0.7, yPct: 0.46, label: '🌊 Sóng' },
  ],
  4: [
    { id: 'r4_coords', xPct: 0.3, yPct: 0.46, label: '📍 SOS' },
    { id: 'r4_dish', xPct: 0.7, yPct: 0.46, label: '📡 Chảo' },
  ],
  5: [
    { id: 'r5_cargo', xPct: 0.3, yPct: 0.46, label: '📦 Hàng' },
    { id: 'r5_color', xPct: 0.7, yPct: 0.46, label: '🎨 Màu' },
  ],
  6: [
    { id: 'r6_launch', xPct: 0.3, yPct: 0.54, label: '🚀 Mã' },
    { id: 'r6_ignition', xPct: 0.7, yPct: 0.54, label: '🔥 Khởi' },
  ],
}

export const ROOM_SECRETS: Record<number, { id: string; xPct: number; yPct: number; label: string }[]> = {
  1: [
    { id: 's1_panel', xPct: 0.12, yPct: 0.6, label: '🔧' },
    { id: 's1_screen', xPct: 0.88, yPct: 0.22, label: '📺' },
  ],
  2: [
    { id: 's2_note', xPct: 0.5, yPct: 0.62, label: '📝' },
    { id: 's2_crack', xPct: 0.9, yPct: 0.42, label: '🔍' },
  ],
  3: [
    { id: 's3_blueprint', xPct: 0.1, yPct: 0.3, label: '📋' },
    { id: 's3_logfile', xPct: 0.9, yPct: 0.58, label: '💾' },
  ],
  4: [
    { id: 's4_drawer', xPct: 0.18, yPct: 0.58, label: '🗄️' },
    { id: 's4_tape', xPct: 0.82, yPct: 0.28, label: '📼' },
  ],
  5: [
    { id: 's5_photo', xPct: 0.14, yPct: 0.35, label: '🖼️' },
    { id: 's5_locker', xPct: 0.86, yPct: 0.55, label: '🔒' },
  ],
}
