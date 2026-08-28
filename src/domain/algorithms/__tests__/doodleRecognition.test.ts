import { describe, expect, it } from 'vitest'
import type { Vec2 } from '../../../types/common'
import type { ShapeStyle } from '../../../types/shapes'
import { recognizeDoodle } from '../doodleRecognition'
import { deg2rad } from '../../../lib/math'

const STYLE: ShapeStyle = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid', opacity: 1 }

function circlePoints(radius: number, center: Vec2, wobble = 0): Vec2[] {
  const points: Vec2[] = []
  const steps = 48
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2
    const r = radius + (Math.random() - 0.5) * 2 * wobble
    points.push({ x: center.x + Math.cos(angle) * r, y: center.y + Math.sin(angle) * r })
  }
  return points
}

function rectPoints(w: number, h: number, origin: Vec2, jitter = 2): Vec2[] {
  const corners = [
    origin,
    { x: origin.x + w, y: origin.y },
    { x: origin.x + w, y: origin.y + h },
    { x: origin.x, y: origin.y + h },
  ]
  const pts: Vec2[] = []
  for (let c = 0; c < 4; c += 1) {
    const a = corners[c]
    const b = corners[(c + 1) % 4]
    const segs = 12
    for (let i = 0; i < segs; i += 1) {
      const t = i / segs
      pts.push({
        x: a.x + (b.x - a.x) * t + (Math.random() - 0.5) * jitter,
        y: a.y + (b.y - a.y) * t + (Math.random() - 0.5) * jitter,
      })
    }
  }
  pts.push(pts[0])
  return pts
}

describe('recognizeDoodle — true positives', () => {
  it('recognizes a clean closed loop as an ellipse/circle', () => {
    const result = recognizeDoodle(circlePoints(40, { x: 0, y: 0 }, 1), STYLE)
    expect(result.shape).not.toBeNull()
    expect(result.shape?.type).toBe('ellipse')
    expect(result.kind).toBe('circle')
  })

  it('recognizes a wobbly box as a rectangle', () => {
    const result = recognizeDoodle(rectPoints(120, 70, { x: -60, y: -35 }, 2), STYLE)
    expect(result.shape).not.toBeNull()
    expect(result.shape?.type).toBe('rect')
    expect(result.kind).toBe('rect')
    if (result.shape?.type === 'rect') {
      expect(result.shape.w).toBeGreaterThan(100)
      expect(result.shape.h).toBeGreaterThan(55)
    }
  })

  it('recognizes a near-straight scribble as a line', () => {
    const pts: Vec2[] = []
    for (let i = 0; i <= 40; i += 1) {
      pts.push({ x: i * 3, y: i * 3 + (Math.random() - 0.5) * 2 })
    }
    const result = recognizeDoodle(pts, STYLE)
    expect(result.shape).not.toBeNull()
    expect(result.shape?.type).toBe('line')
    expect(result.kind).toBe('line')
  })

  it('recognizes a line with an arrowhead spike as an arrow', () => {
    const pts: Vec2[] = []
    for (let i = 0; i <= 24; i += 1) pts.push({ x: i * 4, y: 0 })
    // Arrowhead V at the tip: out to (96,0), back-left, then to the tip again.
    pts.push({ x: 100, y: 0 })
    pts.push({ x: 90, y: -10 })
    pts.push({ x: 100, y: 0 })
    const result = recognizeDoodle(pts, STYLE)
    expect(result.shape).not.toBeNull()
    expect(result.shape?.type).toBe('arrow')
    expect(result.kind).toBe('arrow')
  })
})

describe('recognizeDoodle — false-positive guards', () => {
  it('keeps a wildly wobbly closed blob as freehand (no clean shape)', () => {
    const pts = circlePoints(40, { x: 0, y: 0 }, 12)
    const result = recognizeDoodle(pts, STYLE)
    expect(result.shape).toBeNull()
  })

  it('keeps a random scribble as freehand', () => {
    const pts: Vec2[] = []
    let x = 0
    let y = 0
    for (let i = 0; i < 60; i += 1) {
      x += (Math.random() - 0.5) * 20
      y += (Math.random() - 0.5) * 20
      pts.push({ x, y })
    }
    const result = recognizeDoodle(pts, STYLE)
    expect(result.shape).toBeNull()
  })

  it('returns null for a too-short stroke', () => {
    const result = recognizeDoodle([{ x: 0, y: 0 }, { x: 5, y: 0 }], STYLE)
    expect(result.shape).toBeNull()
  })
})

describe('rotated rectangle recognition', () => {
  it('preserves the dominant edge rotation', () => {
    const base = rectPoints(100, 60, { x: 0, y: 0 }, 1)
    const angle = deg2rad(25)
    const cx = 50
    const cy = 30
    const rotated = base.map((p) => {
      const dx = p.x - cx
      const dy = p.y - cy
      return { x: cx + dx * Math.cos(angle) - dy * Math.sin(angle), y: cy + dx * Math.sin(angle) + dy * Math.cos(angle) }
    })
    const result = recognizeDoodle(rotated, STYLE)
    expect(result.shape?.type).toBe('rect')
    if (result.shape?.type === 'rect') {
      expect(Math.abs(result.shape.rotation)).toBeGreaterThan(0.2)
    }
  })
})