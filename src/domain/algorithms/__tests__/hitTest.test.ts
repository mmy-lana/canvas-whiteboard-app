import { describe, expect, it } from 'vitest'
import { hitShapeAtPoint, topmostShapeAt } from '../hitTest'
import {
  createRectFrom,
  createEllipse,
  createLine,
  createFreehand,
  createDiamond,
  createArrow,
} from '../../shapes/shapeFactories'

const STYLE = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid' as const, opacity: 1 }

describe('hitTest per shape type', () => {
  it('hits a rect inside and misses outside', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    expect(hitShapeAtPoint([rect], { x: 50, y: 25 }, 4)?.shape.id).toBe(rect.id)
    expect(hitShapeAtPoint([rect], { x: 150, y: 25 }, 4)).toBeNull()
  })

  it('hits a rotated rect', () => {
    // Rect centered at the origin so the long axis passes through x=0.
    const rect = { ...createRectFrom(-50, -5, 100, 10, STYLE), rotation: Math.PI / 2 }
    // After 90° rotation the long axis points along Y.
    expect(hitShapeAtPoint([rect], { x: 0, y: -40 }, 4)?.shape.id).toBe(rect.id)
    expect(hitShapeAtPoint([rect], { x: 40, y: 0 }, 4)).toBeNull()
  })

  it('hits an ellipse on its rim and misses outside', () => {
    const ellipse = createEllipse({ x: 0, y: 0 }, { x: 100, y: 50 }, STYLE)
    expect(hitShapeAtPoint([ellipse], { x: 50, y: 0 }, 4)?.shape.id).toBe(ellipse.id)
    expect(hitShapeAtPoint([ellipse], { x: 100, y: 50 }, 4)).toBeNull()
  })

  it('hits a line with stroke-width tolerance', () => {
    const line = createLine({ x: 0, y: 0 }, { x: 100, y: 0 }, STYLE)
    expect(hitShapeAtPoint([line], { x: 50, y: 3 }, 4)?.shape.id).toBe(line.id)
    expect(hitShapeAtPoint([line], { x: 50, y: 12 }, 4)).toBeNull()
  })

  it('hits a freehand polyline near its path', () => {
    const freehand = createFreehand(
      [
        { x: 0, y: 0 },
        { x: 10, y: 10 },
        { x: 20, y: 0 },
      ],
      STYLE,
    )
    expect(hitShapeAtPoint([freehand], { x: 10, y: 8 }, 4)?.shape.id).toBe(freehand.id)
  })

  it('hits a diamond interior', () => {
    const diamond = createDiamond({ x: 0, y: 0 }, { x: 100, y: 60 }, STYLE)
    expect(hitShapeAtPoint([diamond], { x: 50, y: 30 }, 4)?.shape.id).toBe(diamond.id)
    expect(hitShapeAtPoint([diamond], { x: 0, y: 0 }, 4)).toBeNull()
  })

  it('hits an arrow near its shaft and head', () => {
    const arrow = createArrow({ x: 0, y: 0 }, { x: 100, y: 0 }, STYLE)
    expect(hitShapeAtPoint([arrow], { x: 50, y: 3 }, 4)?.shape.id).toBe(arrow.id)
    expect(hitShapeAtPoint([arrow], { x: 102, y: 3 }, 4)?.shape.id).toBe(arrow.id)
  })
})

describe('topmostShapeAt', () => {
  it('returns the topmost overlapping shape', () => {
    const bottom = createRectFrom(0, 0, 100, 100, STYLE)
    const top = createRectFrom(0, 0, 40, 40, STYLE)
    const hit = topmostShapeAt([bottom, top], { x: 20, y: 20 }, 4)
    expect(hit?.id).toBe(top.id)
  })
})