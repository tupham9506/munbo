import Phaser from 'phaser'

const A = '/assets/scifi-assets/'

// ═══════════════════════════════════════════════
//  Asset preloader
// ═══════════════════════════════════════════════

export class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload') }

  preload() {
    // Backgrounds
    this.load.image('starfield', A + 'Exterior/Background/_0012_Starfield.png')

    // Structure
    this.load.image('bulkhead1', A + 'Interior/structure/bulkhead1.png')
    this.load.image('bulkhead2', A + 'Interior/structure/bulkhead2.png')
    this.load.image('bulkhead3', A + 'Interior/structure/bulkhead3.png')

    // Windows & doors
    this.load.image('windowPort', A + 'Exterior/Foreground/windows/portContinerWindow.png')
    this.load.image('windowSmall', A + 'Exterior/Foreground/windows/smallContinerWindow.png')
    this.load.image('doorFrame', A + 'Exterior/Foreground/doors/doorFrame.png')
    this.load.image('doorLeft', A + 'Exterior/Foreground/doors/doorBasicLeft.png')
    this.load.image('doorRight', A + 'Exterior/Foreground/doors/doorBasicRight.png')

    // Office
    this.load.image('desk', A + 'Interior/office/officeDeskFront.png')
    this.load.image('chair', A + 'Interior/office/officeChairFront.png')
    this.load.image('fileCabinet', A + 'Interior/office/fileCabinet.png')
    this.load.image('fileCabinetOpen', A + 'Interior/office/fileCabinetOpen.png')

    // Hospital
    this.load.image('machine1', A + 'Interior/hospital/hospitalMachine1.png')
    this.load.image('machine2', A + 'Interior/hospital/hospitalMachine2.png')
    this.load.image('scanner', A + 'Interior/hospital/hospitalScanner.png')
    this.load.image('hscreen1', A + 'Interior/hospital/hospitalScreen1.png')
    this.load.image('hscreen2', A + 'Interior/hospital/hospitalScreen2.png')
    this.load.image('ivPole', A + 'Interior/hospital/hospitalIVPole.png')
    this.load.image('curtain', A + 'Interior/hospital/curtainClosed.png')

    // Misc decor
    this.load.image('computer', A + 'Interior/miscDecor/computer.png')
    this.load.image('computerTilt', A + 'Interior/miscDecor/computerTileted.png')
    this.load.image('globe', A + 'Interior/miscDecor/globe.png')
    this.load.image('deskLamp', A + 'Interior/miscDecor/deskLampFront.png')
    this.load.image('picture1', A + 'Interior/miscDecor/picture1.png')
    this.load.image('picture2', A + 'Interior/miscDecor/picture2.png')
    this.load.image('lightSwitch', A + 'Interior/miscDecor/lightSwitch.png')
    this.load.image('outlet', A + 'Interior/miscDecor/outlet.png')
    this.load.image('modelShip', A + 'Interior/miscDecor/modelStarship.png')
    this.load.image('coffeeMachine', A + 'Interior/miscDecor/coffeeMachine.png')
    this.load.image('alarmClock', A + 'Interior/miscDecor/alarmClock.png')

    // Lights
    this.load.image('lightInd', A + 'Interior/light/lightIndustrial.png')
    this.load.image('lightFluo', A + 'Interior/light/lightFlourscent.png')
    this.load.image('lightLED', A + 'Interior/light/lightLED.png')
    this.load.image('lightCheap', A + 'Interior/light/lightCheap.png')

    // Crates & barrels
    this.load.image('crateBlue', A + 'Interior/crates/crateBlue1.png')
    this.load.image('crateGreen', A + 'Interior/crates/crateGreen1.png')
    this.load.image('crateSteel', A + 'Interior/crates/crateSteel1.png')
    this.load.image('crateYellow', A + 'Interior/crates/crateYellow1.png')
    this.load.image('barrel', A + 'Interior/crates/barrelBlack1.png')
    this.load.image('barrelBrown', A + 'Interior/crates/barrelBrown1.png')
    this.load.image('barrelSilver', A + 'Interior/crates/barrelSilver1.png')
    this.load.image('container', A + 'Interior/crates/shippingContainer1.png')

    // Living room
    this.load.image('tvOn', A + 'Interior/livingroom/televisionFrontOn.png')
    this.load.image('tvStand', A + 'Interior/livingroom/televisionStandFront.png')
    this.load.image('sideTable', A + 'Interior/livingroom/sideTable1.png')
    this.load.image('floorLamp', A + 'Interior/livingroom/floorLamp1.png')

    // Bar
    this.load.image('barCounter', A + 'Interior/bar/barCounterLower.png')
    this.load.image('barStool', A + 'Interior/bar/barStool.png')
    this.load.image('barSign', A + 'Interior/bar/barSign1.png')

    // Bedroom
    this.load.image('bedBunk', A + 'Interior/bedroom/bedBunk.png')
    this.load.image('dresser', A + 'Interior/bedroom/dresser.png')
    this.load.image('nightstand', A + 'Interior/bedroom/nightstand.png')
  }

  create() {
    this.game.events.emit('assetsReady')
  }
}

// ═══════════════════════════════════════════════
//  Procedural background helpers
// ═══════════════════════════════════════════════

function drawMetalWall(g: Phaser.GameObjects.Graphics, w: number, wallH: number, tint: number) {
  g.fillStyle(tint, 1)
  g.fillRect(0, 0, w, wallH)
  g.lineStyle(0.5, 0xffffff, 0.03)
  const pw = 60
  for (let x = 0; x < w; x += pw) g.lineBetween(x, 0, x, wallH)
  g.lineStyle(0.3, 0xffffff, 0.02)
  for (let y = 0; y < wallH; y += 40) g.lineBetween(0, y, w, y)
  g.fillStyle(0xffffff, 0.04)
  for (let x = pw / 2; x < w; x += pw) {
    g.fillCircle(x, 10, 2)
    g.fillCircle(x, wallH - 10, 2)
  }
}

function drawMetalFloor(g: Phaser.GameObjects.Graphics, w: number, h: number, floorY: number) {
  g.fillStyle(0x0a0c12, 0.95)
  g.fillRect(0, floorY, w, h - floorY)
  g.lineStyle(0.4, 0x1a2030, 0.4)
  const gs = 24
  for (let x = 0; x < w; x += gs) g.lineBetween(x, floorY, x, h)
  for (let y = floorY; y < h; y += gs) g.lineBetween(0, y, w, y)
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
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.6, 0, 0, 0.6)
  vig.fillRect(0, 0, w * 0.25, h)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0.6, 0.6, 0)
  vig.fillRect(w * 0.75, 0, w * 0.25, h)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.4, 0.4, 0, 0)
  vig.fillRect(0, 0, w, h * 0.15)
  vig.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.45, 0.45)
  vig.fillRect(0, h * 0.85, w, h * 0.15)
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

// ── Sprite helper with fallback ──

function placeSprite(scene: Phaser.Scene, x: number, y: number, key: string, scale: number, tint?: number, depth = 5) {
  if (!scene.textures.exists(key)) return null
  const img = scene.add.image(x, y, key).setScale(scale).setDepth(depth)
  if (tint != null) img.setTint(tint)
  return img
}

// ═══════════════════════════════════════════════
//  Room 1 — Bridge (Khoang Lái)
// ═══════════════════════════════════════════════

export class Room1Scene extends Phaser.Scene {
  constructor() { super('Room1') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x040608)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x0a0e14)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x00d4ff)
    drawNeonStrip(bg, w, 8, 0x00d4ff, 0.15)

    // Starfield through viewport window
    const sf = placeSprite(this, w * 0.5, h * 0.18, 'starfield', 1.8, undefined, 2)
    if (sf) sf.setAlpha(0.6)
    // Window frame overlay
    const vp = this.add.graphics().setDepth(3)
    vp.lineStyle(3, 0x1a2535, 0.8)
    vp.strokeRoundedRect(w * 0.18, h * 0.03, w * 0.64, h * 0.3, 6)
    vp.lineStyle(1, 0x00d4ff, 0.1)
    vp.strokeRoundedRect(w * 0.19, h * 0.04, w * 0.62, h * 0.28, 5)

    // Console shelf
    const shelf = this.add.graphics().setDepth(4)
    shelf.fillStyle(0x0e1620, 0.8)
    shelf.fillRect(0, floorY - 14, w, 14)
    shelf.fillStyle(0x00d4ff, 0.05)
    shelf.fillRect(0, floorY - 14, w, 2)

    // Left: desk + computer (starmap)
    placeSprite(this, w * 0.3, floorY - 24, 'desk', 3, 0x445566, 6)
    placeSprite(this, w * 0.28, floorY - 42, 'computer', 3.5, 0x336688, 7)
    placeSprite(this, w * 0.2, floorY - 2, 'chair', 2.5, 0x334455, 5)

    // Right: tilted computer + desk (freq)
    placeSprite(this, w * 0.7, floorY - 24, 'desk', 3, 0x445566, 6)
    placeSprite(this, w * 0.72, floorY - 42, 'computerTilt', 3.5, 0x664433, 7)
    placeSprite(this, w * 0.62, floorY - 38, 'coffeeMachine', 3, 0x445555, 7)

    // Decor
    placeSprite(this, w * 0.5, 4, 'lightFluo', 2.5, 0x226688, 3)
    placeSprite(this, w * 0.15, 4, 'lightFluo', 2, 0x224466, 3)
    placeSprite(this, w * 0.85, 4, 'lightFluo', 2, 0x224466, 3)
    placeSprite(this, w * 0.9, floorY - 32, 'modelShip', 3, 0x446688, 6)
    placeSprite(this, w * 0.5, floorY - 36, 'globe', 3, 0x335577, 7)

    // Bulkhead frames
    placeSprite(this, w * 0.02, h * 0.34, 'bulkhead1', 3.5, 0x1a2535, 4)
    placeSprite(this, w * 0.98, h * 0.34, 'bulkhead1', 3.5, 0x1a2535, 4)

    // Solved indicators
    if (data.solved?.r1_starmap) {
      const dot = this.add.circle(w * 0.3, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }
    if (data.solved?.r1_freq) {
      const dot = this.add.circle(w * 0.7, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x00d4ff)
    addParticles(this, w, h, 0x00d4ff, 15)
    drawVignette(this, w, h)
  }
}

// ═══════════════════════════════════════════════
//  Room 2 — Life Support (Khoang Sinh Tồn)
// ═══════════════════════════════════════════════

export class Room2Scene extends Phaser.Scene {
  constructor() { super('Room2') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x040806)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x081210)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x00ff88)
    drawNeonStrip(bg, w, 8, 0x00ff88, 0.12)

    // Medical equipment zone
    // Left: switches / light switch panel area
    placeSprite(this, w * 0.12, h * 0.3, 'lightSwitch', 4, 0x336644, 5)
    placeSprite(this, w * 0.18, h * 0.3, 'outlet', 4, 0x336644, 5)
    placeSprite(this, w * 0.3, floorY - 20, 'machine2', 3, 0x336655, 6)
    placeSprite(this, w * 0.25, floorY - 50, 'hscreen1', 3.5, 0x338866, 7)

    // Right: hospital machine / tank
    placeSprite(this, w * 0.7, floorY - 30, 'machine1', 3, 0x336655, 6)
    placeSprite(this, w * 0.75, floorY - 60, 'scanner', 3, 0x446655, 7)
    placeSprite(this, w * 0.82, floorY - 20, 'ivPole', 3, 0x445555, 5)

    // Back decor
    placeSprite(this, w * 0.5, floorY - 20, 'hscreen2', 3, 0x228844, 6)
    placeSprite(this, w * 0.9, h * 0.15, 'curtain', 3, 0x224433, 4)
    placeSprite(this, w * 0.08, h * 0.15, 'curtain', 3, 0x224433, 4)

    // Ceiling lights
    placeSprite(this, w * 0.35, 4, 'lightFluo', 2, 0x228844, 3)
    placeSprite(this, w * 0.65, 4, 'lightFluo', 2, 0x228844, 3)

    // Bulkheads
    placeSprite(this, w * 0.02, h * 0.34, 'bulkhead2', 3, 0x1a3028, 4)
    placeSprite(this, w * 0.98, h * 0.34, 'bulkhead2', 3, 0x1a3028, 4)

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

    if (data.solved?.r2_switches) {
      const dot = this.add.circle(w * 0.3, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }
    if (data.solved?.r2_tank) {
      const dot = this.add.circle(w * 0.7, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x00ff88)
    addParticles(this, w, h, 0x00ff88, 12)
    drawVignette(this, w, h)
  }
}

// ═══════════════════════════════════════════════
//  Room 3 — Engine Room (Khoang Máy)
// ═══════════════════════════════════════════════

export class Room3Scene extends Phaser.Scene {
  constructor() { super('Room3') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x080604)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x14100a)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0xffcc00)
    drawNeonStrip(bg, w, 8, 0xffcc00, 0.12)

    // Warning stripes
    const warn = this.add.graphics().setDepth(2)
    warn.fillStyle(0xffcc00, 0.08)
    for (let x = 0; x < w; x += 24) warn.fillRect(x, floorY - 8, 12, 6)

    // Heavy pipes on walls
    const pipes = this.add.graphics().setDepth(3)
    pipes.lineStyle(4, 0x444430, 0.4)
    pipes.lineBetween(w * 0.08, 0, w * 0.08, floorY)
    pipes.lineBetween(w * 0.92, 0, w * 0.92, floorY)
    pipes.lineStyle(2, 0x554420, 0.3)
    pipes.lineBetween(w * 0.08, h * 0.25, w * 0.4, h * 0.25)
    pipes.lineBetween(w * 0.6, h * 0.25, w * 0.92, h * 0.25)
    pipes.lineStyle(2, 0x554420, 0.2)
    pipes.lineBetween(w * 0.4, h * 0.25, w * 0.4, h * 0.5)
    pipes.lineBetween(w * 0.6, h * 0.25, w * 0.6, h * 0.5)

    // Left: barrels + machinery (reactor)
    placeSprite(this, w * 0.25, floorY - 16, 'barrel', 3, 0x665522, 6)
    placeSprite(this, w * 0.35, floorY - 16, 'barrelBrown', 3, 0x775533, 6)
    placeSprite(this, w * 0.3, floorY - 40, 'machine1', 2.5, 0x665533, 7)

    // Right: crate + controls (wave gen)
    placeSprite(this, w * 0.7, floorY - 16, 'crateSteel', 3, 0x665544, 6)
    placeSprite(this, w * 0.65, floorY - 16, 'barrelSilver', 3, 0x666655, 6)
    placeSprite(this, w * 0.72, floorY - 40, 'hscreen1', 3, 0x887722, 7)

    // Industrial lights
    placeSprite(this, w * 0.3, 4, 'lightInd', 3, 0x887744, 3)
    placeSprite(this, w * 0.7, 4, 'lightInd', 3, 0x887744, 3)

    // Bulkheads
    placeSprite(this, w * 0.02, h * 0.34, 'bulkhead3', 3, 0x2a2418, 4)
    placeSprite(this, w * 0.98, h * 0.34, 'bulkhead3', 3, 0x2a2418, 4)

    // Warning light
    const redLight = this.add.circle(w * 0.9, h * 0.06, 4, 0xff3333, 0.6).setDepth(8)
    this.add.circle(w * 0.9, h * 0.06, 10, 0xff3333, 0.04).setDepth(7)
    this.tweens.add({ targets: redLight, alpha: { from: 0.15, to: 0.8 }, duration: 900, yoyo: true, repeat: -1 })

    if (data.solved?.r3_reactor) {
      const dot = this.add.circle(w * 0.3, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }
    if (data.solved?.r3_wave) {
      const dot = this.add.circle(w * 0.7, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }

    addAmbientGlow(this, w * 0.5, h * 0.3, 0xffcc00, 120)
    addParticles(this, w, h, 0xffcc00, 18)
    drawVignette(this, w, h)
  }
}

// ═══════════════════════════════════════════════
//  Room 4 — Comms (Khoang Liên Lạc)
// ═══════════════════════════════════════════════

export class Room4Scene extends Phaser.Scene {
  constructor() { super('Room4') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x040610)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x0a1020)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x33ccff)
    drawNeonStrip(bg, w, 8, 0xff9933, 0.1)

    // Wall screens
    const scr = this.add.graphics().setDepth(3)
    for (let i = 0; i < 3; i++) {
      const sx = w * 0.12 + i * w * 0.28
      scr.fillStyle(0x081520, 0.6)
      scr.fillRoundedRect(sx, h * 0.06, w * 0.2, h * 0.16, 4)
      scr.lineStyle(1, 0x33ccff, 0.15)
      scr.strokeRoundedRect(sx, h * 0.06, w * 0.2, h * 0.16, 4)
      scr.fillStyle(0x33ccff, 0.03)
      for (let y = h * 0.07; y < h * 0.21; y += 3) scr.fillRect(sx + 2, y, w * 0.2 - 4, 1)
    }

    // Left: desk + computer (nav console)
    placeSprite(this, w * 0.3, floorY - 20, 'desk', 3, 0x334466, 6)
    placeSprite(this, w * 0.28, floorY - 38, 'computer', 3.5, 0x336688, 7)
    placeSprite(this, w * 0.38, floorY - 36, 'deskLamp', 3, 0x446688, 7)
    placeSprite(this, w * 0.2, floorY - 2, 'chair', 2.5, 0x334455, 5)

    // Right: TV stand + screen (sat dish comms display)
    placeSprite(this, w * 0.7, floorY - 12, 'tvStand', 3, 0x334466, 6)
    placeSprite(this, w * 0.7, floorY - 36, 'tvOn', 3, 0x446688, 7)
    placeSprite(this, w * 0.82, floorY - 2, 'chair', 2.5, 0x334455, 5)

    // Decor
    placeSprite(this, w * 0.08, floorY - 20, 'fileCabinet', 3, 0x334466, 5)
    placeSprite(this, w * 0.92, floorY - 20, 'fileCabinetOpen', 3, 0x334466, 5)
    placeSprite(this, w * 0.5, h * 0.26, 'picture1', 3, 0x446688, 4)
    placeSprite(this, w * 0.5, floorY - 30, 'coffeeMachine', 3, 0x445566, 6)

    // Ceiling lights
    placeSprite(this, w * 0.3, 4, 'lightFluo', 2, 0x336688, 3)
    placeSprite(this, w * 0.7, 4, 'lightFluo', 2, 0x336688, 3)

    // Antenna on wall
    const ant = this.add.graphics().setDepth(4)
    ant.lineStyle(1.5, 0x556677, 0.3)
    ant.lineBetween(w * 0.05, h * 0.15, w * 0.05, h * 0.5)
    ant.lineBetween(w * 0.03, h * 0.15, w * 0.07, h * 0.15)

    if (data.solved?.r4_coords) {
      const dot = this.add.circle(w * 0.3, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }
    if (data.solved?.r4_dish) {
      const dot = this.add.circle(w * 0.7, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x33ccff)
    addParticles(this, w, h, 0x33ccff, 15)
    drawVignette(this, w, h)
  }
}

// ═══════════════════════════════════════════════
//  Room 5 — Cargo Bay (Khoang Hàng)
// ═══════════════════════════════════════════════

export class Room5Scene extends Phaser.Scene {
  constructor() { super('Room5') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x060804)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x0e1210)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x66ff33)
    drawNeonStrip(bg, w, 8, 0xff33cc, 0.1)

    // Shipping container in background
    const cont = placeSprite(this, w * 0.5, h * 0.22, 'container', 1.2, 0x334433, 3)
    if (cont) cont.setAlpha(0.5)

    // Shelving racks (procedural)
    const rack = this.add.graphics().setDepth(4)
    rack.fillStyle(0x1a2018, 0.4)
    rack.fillRect(w * 0.02, h * 0.1, w * 0.1, h * 0.5)
    rack.fillRect(w * 0.88, h * 0.1, w * 0.1, h * 0.5)
    rack.lineStyle(0.5, 0x66ff33, 0.08)
    for (let y = h * 0.1; y < h * 0.6; y += 20) {
      rack.lineBetween(w * 0.02, y, w * 0.12, y)
      rack.lineBetween(w * 0.88, y, w * 0.98, y)
    }

    // Left: crate cluster (cargo puzzle)
    placeSprite(this, w * 0.25, floorY - 14, 'crateBlue', 3, 0x446644, 6)
    placeSprite(this, w * 0.35, floorY - 14, 'crateGreen', 3, 0x448844, 6)
    placeSprite(this, w * 0.3, floorY - 36, 'crateBlue', 2.5, 0x335533, 7)

    // Right: crate + device (color lock)
    placeSprite(this, w * 0.65, floorY - 14, 'crateYellow', 3, 0x888844, 6)
    placeSprite(this, w * 0.75, floorY - 14, 'barrel', 3, 0x445544, 6)
    placeSprite(this, w * 0.7, floorY - 36, 'crateSteel', 2.5, 0x556655, 7)

    // Extra crates on racks
    placeSprite(this, w * 0.05, h * 0.16, 'crateBlue', 1.5, 0x334433, 5)
    placeSprite(this, w * 0.07, h * 0.32, 'crateGreen', 1.5, 0x334433, 5)
    placeSprite(this, w * 0.91, h * 0.2, 'barrelBrown', 1.5, 0x443322, 5)
    placeSprite(this, w * 0.93, h * 0.36, 'crateSteel', 1.5, 0x444444, 5)

    // Industrial lights
    placeSprite(this, w * 0.5, 4, 'lightInd', 2.5, 0x447744, 3)

    // Loading dock marks
    bg.fillStyle(0x66ff33, 0.05)
    bg.fillRect(w * 0.3, floorY + 4, w * 0.4, 2)

    if (data.solved?.r5_cargo) {
      const dot = this.add.circle(w * 0.3, floorY - 50, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }
    if (data.solved?.r5_color) {
      const dot = this.add.circle(w * 0.7, floorY - 50, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x66ff33)
    addParticles(this, w, h, 0x66ff33, 10)
    drawVignette(this, w, h)
  }
}

// ═══════════════════════════════════════════════
//  Room 6 — Escape Pod (Khoang Thoát)
// ═══════════════════════════════════════════════

export class Room6Scene extends Phaser.Scene {
  constructor() { super('Room6') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x080406)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x140c10)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0xff3333)
    drawNeonStrip(bg, w, 8, 0x3399ff, 0.12)

    // Escape pod door (center)
    placeSprite(this, w * 0.42, h * 0.2, 'doorLeft', 3.5, 0x443344, 4)
    placeSprite(this, w * 0.58, h * 0.2, 'doorRight', 3.5, 0x443344, 4)
    placeSprite(this, w * 0.5, h * 0.2, 'doorFrame', 3.5, 0x332233, 5)

    // Door warning strip
    const door = this.add.graphics().setDepth(3)
    door.fillStyle(0xff3333, 0.1)
    door.fillRect(w * 0.3, h * 0.04, w * 0.4, 6)
    door.lineStyle(1, 0xff3333, 0.15)
    door.strokeRoundedRect(w * 0.28, h * 0.03, w * 0.44, h * 0.34, 8)

    // Countdown display (decorative)
    const cd = this.add.graphics().setDepth(6)
    cd.fillStyle(0x0a0a14, 0.7)
    cd.fillRoundedRect(w * 0.35, h * 0.38, w * 0.3, 24, 4)
    cd.lineStyle(1, 0xff3333, 0.2)
    cd.strokeRoundedRect(w * 0.35, h * 0.38, w * 0.3, 24, 4)

    // Left: desk + computer (launch console)
    placeSprite(this, w * 0.3, floorY - 20, 'desk', 3, 0x443344, 6)
    placeSprite(this, w * 0.28, floorY - 38, 'computer', 3.5, 0x334466, 7)
    placeSprite(this, w * 0.2, floorY - 2, 'chair', 2.5, 0x443344, 5)

    // Right: control device (ignition)
    placeSprite(this, w * 0.7, floorY - 14, 'barrel', 3, 0x663333, 6)
    placeSprite(this, w * 0.72, floorY - 38, 'hscreen2', 3, 0x663344, 7)
    placeSprite(this, w * 0.62, floorY - 2, 'nightstand', 3, 0x443333, 5)

    // Bulkheads
    placeSprite(this, w * 0.02, h * 0.34, 'bulkhead1', 3.5, 0x332228, 4)
    placeSprite(this, w * 0.98, h * 0.34, 'bulkhead1', 3.5, 0x332228, 4)

    // Red warning lights
    const r1 = this.add.circle(w * 0.1, h * 0.1, 4, 0xff3333, 0.6).setDepth(8)
    const r2 = this.add.circle(w * 0.9, h * 0.1, 4, 0xff3333, 0.6).setDepth(8)
    this.add.circle(w * 0.1, h * 0.1, 12, 0xff3333, 0.04).setDepth(7)
    this.add.circle(w * 0.9, h * 0.1, 12, 0xff3333, 0.04).setDepth(7)
    this.tweens.add({ targets: [r1, r2], alpha: { from: 0.2, to: 0.8 }, duration: 600, yoyo: true, repeat: -1 })

    if (data.solved?.r6_launch) {
      const dot = this.add.circle(w * 0.3, floorY - 52, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }
    if (data.solved?.r6_ignition) {
      const dot = this.add.circle(w * 0.7, floorY - 52, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }

    addAmbientGlow(this, w * 0.5, h * 0.3, 0xff3333, 80)
    addAmbientGlow(this, w * 0.5, h * 0.5, 0x3399ff, 60)
    addParticles(this, w, h, 0xff3333, 12)
    drawVignette(this, w, h)
  }
}

// ═══════════════════════════════════════════════
//  Room 7 — Laboratory (Phòng Thí Nghiệm)
// ═══════════════════════════════════════════════

export class Room7Scene extends Phaser.Scene {
  constructor() { super('Room7') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x060810)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x0c0a16)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0xcc44ff)
    drawNeonStrip(bg, w, 8, 0x44ccff, 0.12)

    // Chemical tubes on walls
    const tubes = this.add.graphics().setDepth(3)
    tubes.lineStyle(3, 0x44cc88, 0.15)
    for (let i = 0; i < 5; i++) {
      const tx = w * 0.1 + i * w * 0.2
      tubes.lineBetween(tx, h * 0.08, tx, h * 0.35)
      tubes.fillStyle(0x44cc88, 0.04)
      tubes.fillCircle(tx, h * 0.35, 6)
    }

    // Left: hospital machines (chem lab)
    placeSprite(this, w * 0.25, floorY - 24, 'machine2', 3, 0x664488, 6)
    placeSprite(this, w * 0.3, floorY - 48, 'scanner', 3, 0x775599, 7)
    placeSprite(this, w * 0.15, floorY - 20, 'ivPole', 3, 0x555566, 5)

    // Right: desk + screen (wire panel)
    placeSprite(this, w * 0.7, floorY - 20, 'desk', 3, 0x445566, 6)
    placeSprite(this, w * 0.72, floorY - 40, 'hscreen2', 3, 0x6644aa, 7)
    placeSprite(this, w * 0.62, floorY - 2, 'chair', 2.5, 0x444466, 5)

    // Decor
    placeSprite(this, w * 0.5, floorY - 30, 'coffeeMachine', 3, 0x555577, 6)
    placeSprite(this, w * 0.9, floorY - 16, 'barrelSilver', 3, 0x555577, 6)
    placeSprite(this, w * 0.08, floorY - 16, 'barrel', 3, 0x443355, 5)

    // Purple ambient lights
    placeSprite(this, w * 0.3, 4, 'lightLED', 2.5, 0x8844cc, 3)
    placeSprite(this, w * 0.7, 4, 'lightLED', 2.5, 0x8844cc, 3)

    // Bulkheads
    placeSprite(this, w * 0.02, h * 0.34, 'bulkhead2', 3, 0x1a1828, 4)
    placeSprite(this, w * 0.98, h * 0.34, 'bulkhead2', 3, 0x1a1828, 4)

    if (data.solved?.r7_chem) {
      const dot = this.add.circle(w * 0.3, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }
    if (data.solved?.r7_wires) {
      const dot = this.add.circle(w * 0.7, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }

    addAmbientGlow(this, w * 0.5, h * 0.4, 0xcc44ff)
    addParticles(this, w, h, 0xcc44ff, 14)
    drawVignette(this, w, h)
  }
}

// ═══════════════════════════════════════════════
//  Room 8 — Temporal Chamber (Khoang Thời Gian)
// ═══════════════════════════════════════════════

export class Room8Scene extends Phaser.Scene {
  constructor() { super('Room8') }
  create(data: { solved: Record<string, boolean> }) {
    const { width: w, height: h } = this.scale
    this.cameras.main.setBackgroundColor(0x040810)
    const floorY = h * 0.68
    const bg = this.add.graphics()
    drawMetalWall(bg, w, floorY, 0x081020)
    drawMetalFloor(bg, w, h, floorY)
    drawNeonStrip(bg, w, floorY - 2, 0x06b6d4)
    drawNeonStrip(bg, w, 8, 0x06b6d4, 0.12)

    // Clock-like circles on wall
    const clock = this.add.graphics().setDepth(3)
    clock.lineStyle(1, 0x06b6d4, 0.12)
    clock.strokeCircle(w * 0.5, h * 0.22, 40)
    clock.strokeCircle(w * 0.5, h * 0.22, 30)
    clock.strokeCircle(w * 0.5, h * 0.22, 20)
    for (let a = 0; a < 12; a++) {
      const rad = (a / 12) * Math.PI * 2 - Math.PI / 2
      clock.lineBetween(
        w * 0.5 + 32 * Math.cos(rad), h * 0.22 + 32 * Math.sin(rad),
        w * 0.5 + 40 * Math.cos(rad), h * 0.22 + 40 * Math.sin(rad),
      )
    }

    // Left: gravity device
    placeSprite(this, w * 0.25, floorY - 24, 'machine1', 3, 0x336688, 6)
    placeSprite(this, w * 0.2, floorY - 48, 'hscreen1', 3, 0x2288aa, 7)
    placeSprite(this, w * 0.35, floorY - 16, 'crateSteel', 3, 0x446688, 6)

    // Right: clock mechanism
    placeSprite(this, w * 0.7, floorY - 20, 'desk', 3, 0x445566, 6)
    placeSprite(this, w * 0.72, floorY - 42, 'alarmClock', 4, 0x4488aa, 7)
    placeSprite(this, w * 0.82, floorY - 2, 'chair', 2.5, 0x334455, 5)

    // Decor
    placeSprite(this, w * 0.5, floorY - 36, 'globe', 3, 0x336688, 7)
    placeSprite(this, w * 0.08, floorY - 16, 'barrelSilver', 3, 0x446688, 5)

    // Cyan lights
    placeSprite(this, w * 0.3, 4, 'lightFluo', 2, 0x228888, 3)
    placeSprite(this, w * 0.7, 4, 'lightFluo', 2, 0x228888, 3)

    // Bulkheads
    placeSprite(this, w * 0.02, h * 0.34, 'bulkhead1', 3.5, 0x1a2535, 4)
    placeSprite(this, w * 0.98, h * 0.34, 'bulkhead1', 3.5, 0x1a2535, 4)

    if (data.solved?.r8_gravity) {
      const dot = this.add.circle(w * 0.3, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }
    if (data.solved?.r8_clocks) {
      const dot = this.add.circle(w * 0.7, floorY - 55, 4, 0x4ade80, 0.5).setDepth(10)
      this.tweens.add({ targets: dot, alpha: { from: 0.3, to: 0.6 }, duration: 1500, yoyo: true, repeat: -1 })
    }

    addAmbientGlow(this, w * 0.5, h * 0.4, 0x06b6d4)
    addParticles(this, w, h, 0x06b6d4, 15)
    drawVignette(this, w, h)
  }
}

// ── Room objects & secrets export ──

export const ROOM_OBJECTS: Record<number, { id: string; xPct: number; yPct: number; label: string }[]> = {
  1: [
    { id: 'r1_starmap', xPct: 0.3, yPct: 0.46, label: '' },
    { id: 'r1_freq', xPct: 0.7, yPct: 0.46, label: '' },
  ],
  2: [
    { id: 'r2_switches', xPct: 0.3, yPct: 0.46, label: '' },
    { id: 'r2_tank', xPct: 0.7, yPct: 0.46, label: '' },
  ],
  3: [
    { id: 'r3_reactor', xPct: 0.3, yPct: 0.46, label: '' },
    { id: 'r3_wave', xPct: 0.7, yPct: 0.46, label: '' },
  ],
  4: [
    { id: 'r4_coords', xPct: 0.3, yPct: 0.46, label: '' },
    { id: 'r4_dish', xPct: 0.7, yPct: 0.46, label: '' },
  ],
  5: [
    { id: 'r5_cargo', xPct: 0.3, yPct: 0.46, label: '' },
    { id: 'r5_color', xPct: 0.7, yPct: 0.46, label: '' },
  ],
  6: [
    { id: 'r6_launch', xPct: 0.3, yPct: 0.54, label: '' },
    { id: 'r6_ignition', xPct: 0.7, yPct: 0.54, label: '' },
  ],
  7: [
    { id: 'r7_chem', xPct: 0.3, yPct: 0.46, label: '' },
    { id: 'r7_wires', xPct: 0.7, yPct: 0.46, label: '' },
  ],
  8: [
    { id: 'r8_gravity', xPct: 0.3, yPct: 0.46, label: '' },
    { id: 'r8_clocks', xPct: 0.7, yPct: 0.46, label: '' },
  ],
}

export const ROOM_SECRETS: Record<number, { id: string; xPct: number; yPct: number; label: string }[]> = {
  1: [
    { id: 's1_panel', xPct: 0.12, yPct: 0.6, label: '' },
    { id: 's1_screen', xPct: 0.88, yPct: 0.22, label: '' },
  ],
  2: [
    { id: 's2_note', xPct: 0.5, yPct: 0.62, label: '' },
    { id: 's2_crack', xPct: 0.9, yPct: 0.42, label: '' },
  ],
  3: [
    { id: 's3_blueprint', xPct: 0.1, yPct: 0.3, label: '' },
    { id: 's3_logfile', xPct: 0.9, yPct: 0.58, label: '' },
  ],
  4: [
    { id: 's4_drawer', xPct: 0.18, yPct: 0.58, label: '' },
    { id: 's4_tape', xPct: 0.82, yPct: 0.28, label: '' },
  ],
  5: [
    { id: 's5_photo', xPct: 0.14, yPct: 0.35, label: '' },
    { id: 's5_locker', xPct: 0.86, yPct: 0.55, label: '' },
  ],
  7: [
    { id: 's7_formula', xPct: 0.5, yPct: 0.6, label: '' },
    { id: 's7_manual', xPct: 0.1, yPct: 0.3, label: '' },
  ],
  8: [
    { id: 's8_diagram', xPct: 0.12, yPct: 0.55, label: '' },
    { id: 's8_note', xPct: 0.88, yPct: 0.3, label: '' },
  ],
}
