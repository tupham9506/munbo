import { describe, expect, it } from 'vitest'
import { CHAPTERS } from './content'
import { STANDS } from './places'

const RAD = Math.PI / 180

describe('objects in the rooms', () => {
  const places = CHAPTERS.flatMap(c => c.places)

  it('every object has its own measured place, within reach of the camera', () => {
    for (const p of places) {
      expect(STANDS[p.pano], p.pano).toHaveLength(p.spots.length)
      for (const s of STANDS[p.pano]) {
        expect(s.far, p.pano).toBeGreaterThan(0.5)
        expect(s.far, p.pano).toBeLessThan(10)
        expect(Math.abs(s.pitch), p.pano).toBeLessThan(75)
        expect(s.size / s.far, `${p.pano}: too big on screen`).toBeLessThan(0.75)
      }
    }
  })

  it('no two objects in a room stand on top of each other', () => {
    for (const p of places) STANDS[p.pano].forEach((a, i, all) => all.slice(i + 1).forEach(b => {
      const cos = Math.sin(a.pitch * RAD) * Math.sin(b.pitch * RAD)
        + Math.cos(a.pitch * RAD) * Math.cos(b.pitch * RAD) * Math.cos((a.yaw - b.yaw) * RAD)
      expect(Math.acos(cos) / RAD, p.pano).toBeGreaterThan(10)
    }))
  })
})
