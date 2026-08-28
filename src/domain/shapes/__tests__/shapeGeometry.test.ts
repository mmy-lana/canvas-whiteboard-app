import { describe, expect, it } from 'vitest'
import { centerOf, orbitShape, scaleShape } from '../shapeGeometry'
import { createArrow, createFreehand, createLine, createRectFrom } from '../shapeFactories'
import type { FreehandShape, LineShape, ShapeStyle, TextShape } from '../../../types/shapes'
import { deg2rad } from '../../../lib/math'

const STYLE: ShapeStyle = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid', opacity: 1 }

function makeText(): TextShape {
  return {
    id: 'text-1',
    type: 'text',
    rotation: 0,
    style: STYLE,
    x: 0,
    y: 0,
    w: 40,
    h: 18,
    text: 'Hi',
    fontSize: 18,
  }
}

describe('centerOf', () => {
  it('returns the bbox center for bbox shapes', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    expect(centerOf(rect)).toEqual({ x: 50, y: 25 })
  })

  it('returns the midpoint for line/arrow/dimension', () => {
    const line = createLine({ x: 0, y: 0 }, { x: 100, y: 40 }, STYLE)
    expect(centerOf(line)).toEqual({ x: 50, y: 20 })
  })

  it('returns the bbox center for freehand', () => {
    const freehand = createFreehand(
      [
        { x: 0, y: 0 },
        { x: 20, y: 40 },
        { x: 40, y: 0 },
      ],
      STYLE,
    )
    expect(centerOf(freehand)).toEqual({ x: 20, y: 20 })
  })
})

describe('scaleShape on points shapes', () => {
  it('scales a line points about the anchor', () => {
    const line = createLine({ x: 0, y: 0 }, { x: 100, y: 0 }, STYLE)
    const scaled = scaleShape(line, 2, 2) as LineShape
    // center = (50, 0); scaling about it doubles the reach along x.
    expect(scaled.points[0]).toEqual({ x: -50, y: 0 })
    expect(scaled.points[1]).toEqual({ x: 150, y: 0 })
  })

  it('scales an arrow points about the anchor', () => {
    const arrow = createArrow({ x: 0, y: 0 }, { x: 100, y: 0 }, STYLE)
    const scaled = scaleShape(arrow, 0.5, 0.5) as LineShape
    expect(scaled.points[0]).toEqual({ x: 25, y: 0 })
    expect(scaled.points[1]).toEqual({ x: 75, y: 0 })
  })

  it('scales freehand points about the anchor', () => {
    const freehand = createFreehand(
      [
        { x: 0, y: 0 },
        { x: 10, y: 10 },
        { x: 20, y: 0 },
      ],
      STYLE,
    )
    const scaled = scaleShape(freehand, 2, 2) as FreehandShape
    // center = (10, 5)
    expect(scaled.points[0]).toEqual({ x: -10, y: -5 })
    expect(scaled.points[1]).toEqual({ x: 10, y: 15 })
    expect(scaled.points[2]).toEqual({ x: 30, y: -5 })
  })
})

describe('scaleShape on bbox shapes', () => {
  it('scales rect x/y/w/h about the anchor', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const scaled = scaleShape(rect, 2, 3)
    // center = (50, 25)
    expect(scaled).toMatchObject({ x: -50, y: -50, w: 200, h: 150 })
  })

  it('scales text w/h and fontSize', () => {
    const scaled = scaleShape(makeText(), 2, 2)
    // center = (20, 9)
    expect(scaled).toMatchObject({ x: -20, y: -9, w: 80, h: 36, fontSize: 36 })
  })
})

describe('orbitShape', () => {
  it('orbits a line midpoint about a pivot and bumps rotation', () => {
    const line = createLine({ x: 0, y: 0 }, { x: 100, y: 0 }, STYLE)
    const orbited = orbitShape(line, { x: 50, y: 50 }, deg2rad(90)) as LineShape
    expect(orbited.rotation).toBeCloseTo(deg2rad(90))
    // midpoint (50,0) rotated 90° about (50,50) lands at (100,50).
    expect(orbited.points[0]).toEqual({ x: 50, y: 50 })
    expect(orbited.points[1]).toEqual({ x: 150, y: 50 })
  })

  it('orbits a rect about the pivot', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const pivot = { x: 50, y: 25 }
    const orbited = orbitShape(rect, pivot, deg2rad(90)) as Extract<typeof rect, { x: number }>
    // The rect center equals the pivot, so it rotates in place.
    expect(orbited.rotation).toBeCloseTo(deg2rad(90))
    expect(orbited.x).toBeCloseTo(0)
    expect(orbited.y).toBeCloseTo(0)
    expect(orbited.w).toBe(100)
    expect(orbited.h).toBe(50)
  })
})