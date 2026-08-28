import { describe, expect, it } from 'vitest'
import {
  boundsFromPoints,
  bboxOfPoints,
  unionBounds,
  pointInRotatedRect,
  pointInEllipse,
  distToSegment,
  pointInPolygon,
  rotatePoint,
  rotatedBounds,
  polyArea,
} from '../../../lib/geometry'
import { deg2rad } from '../../../lib/math'

describe('boundsFromPoints', () => {
  it('normalizes a box from any two corners', () => {
    const b = boundsFromPoints({ x: 10, y: 20 }, { x: 4, y: 6 })
    expect(b).toEqual({ x: 4, y: 6, w: 6, h: 14 })
  })
})

describe('bboxOfPoints / unionBounds', () => {
  it('computes the bounding box of a point set', () => {
    const b = bboxOfPoints([
      { x: 1, y: 5 },
      { x: -3, y: 2 },
      { x: 8, y: 9 },
    ])
    expect(b).toEqual({ x: -3, y: 2, w: 11, h: 7 })
  })

  it('unions two boxes', () => {
    const u = unionBounds({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 20, h: 20 })
    expect(u).toEqual({ x: 0, y: 0, w: 25, h: 25 })
  })
})

describe('rotatePoint / rotatedBounds', () => {
  it('rotates a point 90° about a center', () => {
    const p = rotatePoint({ x: 10, y: 0 }, { x: 0, y: 0 }, deg2rad(90))
    expect(p.x).toBeCloseTo(0)
    expect(p.y).toBeCloseTo(10)
  })

  it('grows a bounds under 45° rotation', () => {
    const b = rotatedBounds({ x: 0, y: 0, w: 10, h: 10 }, deg2rad(45))
    expect(b.w).toBeCloseTo(14.14, 1)
    expect(b.h).toBeCloseTo(14.14, 1)
  })
})

describe('pointInRotatedRect', () => {
  it('rejects a point outside a rotated rect', () => {
    const rect = { x: 0, y: 0, w: 10, h: 4 }
    // Rotated 90° about the center (5,2) the rect spans x∈[3,7], y∈[-3,7].
    const inside = pointInRotatedRect({ x: 5, y: 0 }, rect, deg2rad(90))
    expect(inside).toBe(true)
    const onLongAxis = pointInRotatedRect({ x: 5, y: -2 }, rect, deg2rad(90))
    expect(onLongAxis).toBe(true)
    // The rect's top-left corner (0,0) rotates to (3,7) — outside the rect.
    const outside = pointInRotatedRect({ x: 0, y: 0 }, rect, deg2rad(90))
    expect(outside).toBe(false)
  })
})

describe('pointInEllipse', () => {
  it('tests normalized ellipse membership', () => {
    const ellipse = { x: 0, y: 0, w: 20, h: 10 }
    expect(pointInEllipse({ x: 10, y: 0 }, ellipse)).toBe(true)
    expect(pointInEllipse({ x: 20, y: 0 }, ellipse)).toBe(false)
    expect(pointInEllipse({ x: 0, y: 5 }, ellipse)).toBe(true)
  })
})

describe('distToSegment', () => {
  it('measures perpendicular distance to the segment', () => {
    const d = distToSegment({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 0 })
    expect(d).toBeCloseTo(5)
  })

  it('clamps to segment endpoints', () => {
    const d = distToSegment({ x: 20, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })
    expect(d).toBeCloseTo(Math.hypot(10, 3))
  })
})

describe('pointInPolygon', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ]
  it('detects inside and outside', () => {
    expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(true)
    expect(pointInPolygon({ x: 15, y: 5 }, square)).toBe(false)
  })
})

describe('polyArea', () => {
  it('returns signed area (CCW positive)', () => {
    const ccw = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]
    expect(polyArea(ccw)).toBeCloseTo(100)
    expect(polyArea([...ccw].reverse())).toBeCloseTo(-100)
  })
})