import Phaser from 'phaser'
import { eventBus } from './eventBus'

// ── Shared helpers ──

function addDust(scene: Phaser.Scene, w: number, h: number, count = 25) {
  for (let i = 0; i < count; i++) {
    const dot = scene.add.circle(
      Math.random() * w, Math.random() * h,
      Math.random() * 1.5 + 0.5, 0xd4a853, Math.random() * 0.12 + 0.03,
    )
    scene.tweens.add({
      targets: dot, y: dot.y - 60 - Math.random() * 80, alpha: 0,
      duration: 4000 + Math.random() * 4000, repeat: -1,
      delay: Math.random() * 4000,
      onRepeat: () => { dot.x = Math.random() * w; dot.y = h + 10; dot.alpha = Math.random() * 0.12 + 0.03 },
    })
  }
}

function addCandle(scene: Phaser.Scene, x: number, y: number) {
  const stick = scene.add.rectangle(x, y + 10, 4, 20, 0x8b7355)
  const flame = scene.add.circle(x, y - 2, 5, 0xd4a853, 0.9)
  const glow = scene.add.circle(x, y, 30, 0xd4a853, 0.06)
  scene.tweens.add({
    targets: flame, scaleX: { from: 0.8, to: 1.3 }, scaleY: { from: 1, to: 1.4 },
    alpha: { from: 0.7, to: 1 }, duration: 400 + Math.random() * 300, yoyo: true, repeat: -1,
  })
  scene.tweens.add({
    targets: glow, alpha: { from: 0.03, to: 0.08 }, scaleX: { from: 0.9, to: 1.1 },
    duration: 600 + Math.random() * 400, yoyo: true, repeat: -1,
  })
  return { stick, flame, glow }
}

function addFog(scene: Phaser.Scene, w: number, h: number) {
  for (let i = 0; i < 4; i++) {
    const fogPatch = scene.add.ellipse(
      Math.random() * w, h * 0.6 + Math.random() * h * 0.3,
      200 + Math.random() * 200, 40 + Math.random() * 30, 0x0a0a14, 0.3,
    )
    scene.tweens.add({
      targets: fogPatch, x: fogPatch.x + (Math.random() - 0.5) * 100,
      alpha: { from: 0.15, to: 0.35 },
      duration: 5000 + Math.random() * 5000, yoyo: true, repeat: -1,
    })
  }
}

interface ObjDef { id: string; x: number; y: number; emoji: string; label: string }

function addObject(scene: Phaser.Scene, def: ObjDef, solved: boolean) {
  const { id, x, y, emoji, label } = def

  const glowBg = scene.add.circle(0, 0, 55, solved ? 0x4ade80 : 0xd4a853, solved ? 0.08 : 0)
  const iconText = scene.add.text(0, -18, emoji, { fontSize: '48px' }).setOrigin(0.5)
  const labelText = scene.add.text(0, 28, label, {
    fontSize: '13px', color: solved ? '#4ade80' : '#d4a853',
    fontFamily: 'Inter, sans-serif', fontStyle: 'bold',
  }).setOrigin(0.5)

  let checkMark: Phaser.GameObjects.Text | null = null
  if (solved) {
    checkMark = scene.add.text(32, -32, '✓', { fontSize: '18px', color: '#4ade80', fontStyle: 'bold' }).setOrigin(0.5)
  }

  const hitArea = scene.add.rectangle(0, 0, 110, 110, 0x000000, 0.001).setInteractive({ useHandCursor: true })

  const container = scene.add.container(x, y, checkMark
    ? [glowBg, iconText, labelText, checkMark, hitArea]
    : [glowBg, iconText, labelText, hitArea])

  if (!solved) {
    hitArea.on('pointerover', () => {
      scene.tweens.add({ targets: glowBg, alpha: 0.12, duration: 200 })
      scene.tweens.add({ targets: container, scaleX: 1.08, scaleY: 1.08, duration: 200 })
    })
    hitArea.on('pointerout', () => {
      scene.tweens.add({ targets: glowBg, alpha: 0, duration: 200 })
      scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 200 })
    })
    hitArea.on('pointerdown', () => {
      scene.tweens.add({
        targets: container, scaleX: 0.92, scaleY: 0.92, duration: 80, yoyo: true,
        onComplete: () => eventBus.emit('objectClicked', id),
      })
    })
  }

  // idle float
  scene.tweens.add({
    targets: container, y: y - 4, duration: 2000 + Math.random() * 1000,
    yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  })

  return container
}

function drawRoom(scene: Phaser.Scene, w: number, h: number) {
  // Floor
  const floorGfx = scene.add.graphics()
  floorGfx.fillGradientStyle(0x1a1510, 0x1a1510, 0x0d0b08, 0x0d0b08, 0.4, 0.4, 0.2, 0.2)
  floorGfx.fillRect(0, h * 0.65, w, h * 0.35)
  // Wall divider
  scene.add.rectangle(w / 2, h * 0.65, w, 1, 0x2a2015, 0.25)
  // Vignette corners
  const vig = scene.add.graphics()
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.5, 0, 0, 0.5)
  vig.fillRect(0, 0, w / 3, h)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0.5, 0.5, 0)
  vig.fillRect(w * 2 / 3, 0, w / 3, h)
}

// ── Room 1: Tiền Sảnh ──

export class Room1Scene extends Phaser.Scene {
  constructor() { super('Room1') }

  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x0a0a14)

    drawRoom(this, w, h)
    addFog(this, w, h)

    addCandle(this, w * 0.12, h * 0.28)
    addCandle(this, w * 0.88, h * 0.28)

    // Decorative arch
    const arch = this.add.graphics()
    arch.lineStyle(1, 0x2a2015, 0.3)
    arch.beginPath()
    arch.arc(w / 2, h * 0.2, w * 0.35, Math.PI, 0, false)
    arch.strokePath()

    addObject(this, { id: 'r1_mirror', x: w * 0.3, y: h * 0.42, emoji: '🪞', label: 'Gương Soi' }, !!data.solved?.r1_mirror)
    addObject(this, { id: 'r1_painting', x: w * 0.7, y: h * 0.42, emoji: '🖼️', label: 'Bức Tranh' }, !!data.solved?.r1_painting)

    addDust(this, w, h)

    // Room label
    this.add.text(w / 2, h * 0.88, '— Tiền Sảnh —', {
      fontSize: '12px', color: '#3a3528', fontFamily: 'Inter, sans-serif',
    }).setOrigin(0.5)
  }
}

// ── Room 2: Thư Viện ──

export class Room2Scene extends Phaser.Scene {
  constructor() { super('Room2') }

  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x08080f)

    drawRoom(this, w, h)

    // Moonlight from window
    const moonGfx = this.add.graphics()
    moonGfx.fillStyle(0x6688cc, 0.04)
    moonGfx.fillTriangle(w * 0.75, 0, w * 0.55, h * 0.65, w * 0.95, h * 0.65)

    // Window
    this.add.rectangle(w * 0.82, h * 0.12, 40, 50, 0x112244, 0.3)
    this.add.rectangle(w * 0.82, h * 0.12, 40, 50).setStrokeStyle(1, 0x2a2520, 0.4)

    addFog(this, w, h)
    addCandle(this, w * 0.5, h * 0.22)

    addObject(this, { id: 'r2_books', x: w * 0.3, y: h * 0.42, emoji: '📚', label: 'Kệ Sách' }, !!data.solved?.r2_books)
    addObject(this, { id: 'r2_globe', x: w * 0.7, y: h * 0.42, emoji: '🌍', label: 'Quả Cầu' }, !!data.solved?.r2_globe)

    addDust(this, w, h, 15)

    this.add.text(w / 2, h * 0.88, '— Thư Viện —', {
      fontSize: '12px', color: '#3a3528', fontFamily: 'Inter, sans-serif',
    }).setOrigin(0.5)
  }
}

// ── Room 3: Phòng Thí Nghiệm ──

export class Room3Scene extends Phaser.Scene {
  constructor() { super('Room3') }

  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x0a0c0a)

    drawRoom(this, w, h)

    // Green tint glow
    this.add.ellipse(w * 0.4, h * 0.5, 300, 200, 0x22aa44, 0.03)

    // Bubbling effect
    for (let i = 0; i < 8; i++) {
      const bubble = this.add.circle(
        w * 0.3 + Math.random() * w * 0.4,
        h * 0.6 + Math.random() * h * 0.1,
        Math.random() * 3 + 1, 0x44cc66, 0.15,
      )
      this.tweens.add({
        targets: bubble, y: bubble.y - 40 - Math.random() * 60, alpha: 0,
        duration: 2000 + Math.random() * 2000, repeat: -1, delay: Math.random() * 2000,
        onRepeat: () => {
          bubble.x = w * 0.3 + Math.random() * w * 0.4
          bubble.y = h * 0.6 + Math.random() * h * 0.1
          bubble.alpha = 0.15
        },
      })
    }

    addFog(this, w, h)
    addCandle(this, w * 0.15, h * 0.25)
    addCandle(this, w * 0.85, h * 0.25)

    addObject(this, { id: 'r3_potion', x: w * 0.3, y: h * 0.42, emoji: '🧪', label: 'Pha Chế' }, !!data.solved?.r3_potion)
    addObject(this, { id: 'r3_wires', x: w * 0.7, y: h * 0.42, emoji: '🔌', label: 'Nối Dây' }, !!data.solved?.r3_wires)

    addDust(this, w, h, 10)

    this.add.text(w / 2, h * 0.88, '— Phòng Thí Nghiệm —', {
      fontSize: '12px', color: '#3a3528', fontFamily: 'Inter, sans-serif',
    }).setOrigin(0.5)
  }
}

// ── Room 4: Tầng Hầm ──

export class Room4Scene extends Phaser.Scene {
  constructor() { super('Room4') }

  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x08060a)

    drawRoom(this, w, h)

    // Vault door outline
    const door = this.add.graphics()
    door.lineStyle(2, 0xd4a853, 0.2)
    door.strokeRoundedRect(w * 0.2, h * 0.08, w * 0.6, h * 0.52, 12)
    door.lineStyle(1, 0xd4a853, 0.1)
    door.strokeRoundedRect(w * 0.22, h * 0.1, w * 0.56, h * 0.48, 8)

    // "VAULT" text
    this.add.text(w / 2, h * 0.14, '⛩️', { fontSize: '28px' }).setOrigin(0.5)

    // Flickering red warning light
    const redLight = this.add.circle(w * 0.5, h * 0.08, 4, 0xff3333, 0.6)
    this.tweens.add({
      targets: redLight, alpha: { from: 0.2, to: 0.8 },
      duration: 800, yoyo: true, repeat: -1,
    })

    addFog(this, w, h)

    addObject(this, { id: 'r4_lock1', x: w * 0.2, y: h * 0.42, emoji: '🔢', label: 'Mã Số' }, !!data.solved?.r4_lock1)
    addObject(this, { id: 'r4_lock2', x: w * 0.5, y: h * 0.42, emoji: '🔮', label: 'Biểu Tượng' }, !!data.solved?.r4_lock2)
    addObject(this, { id: 'r4_lock3', x: w * 0.8, y: h * 0.42, emoji: '🕐', label: 'Đồng Hồ' }, !!data.solved?.r4_lock3)

    addDust(this, w, h, 20)

    this.add.text(w / 2, h * 0.88, '— Tầng Hầm —', {
      fontSize: '12px', color: '#3a3528', fontFamily: 'Inter, sans-serif',
    }).setOrigin(0.5)
  }
}
