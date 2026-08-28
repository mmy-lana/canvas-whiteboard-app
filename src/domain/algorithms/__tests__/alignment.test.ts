import { describe, expect, it } from 'vitest'
import type { Shape } from '../../../types/shapes'
import { alignShapes } from '../alignment'
import { createRectFrom, createLine } from '../../shapes/shapeFactories'
import { bboxOf } from '../../shapes/shapeGeometry'

const STYLE = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid' as const, opacity: 1 }

function rects(shapes: Shape[], ids: string[]): Shape[] {
  return shapes.filter((s) => ids.includes(s.id))
}

describe('alignShapes', () => {
  it('aligns left edges', () => {
    const a = createRectFrom(0, 0, 50, 50, STYLE)
    const b = createRectFrom(100, 200, 30, 30, STYLE)
    const next = alignShapes([a, b], new Set([a.id, b.id]), 'left')
    const [ra, rb] = rects(next, [a.id, b.id])
    expect(bboxOf(ra).x).toBe(bboxOf(rb).x)
  })

  it('aligns horizontal centers', () => {
    const a = createRectFrom(0, 0, 50, 50, STYLE)
    const b = createRectFrom(100, 200, 30, 30, STYLE)
    const next = alignShapes([a, b], new Set([a.id, b.id]), 'centerH')
    const [ra, rb] = rects(next, [a.id, b.id])
    const ca = bboxOf(ra)
    const cb = bboxOf(rb)
    expect(ca.x + ca.w / 2).toBeCloseTo(cb.x + cb.w / 2)
  })

  it('aligns bottoms', () => {
    const a = createRectFrom(0, 0, 50, 50, STYLE)
    const b = createRectFrom(100, 100, 30, 30, STYLE)
    const next = alignShapes([a, b], new Set([a.id, b.id]), 'bottom')
    const [ra, rb] = rects(next, [a.id, b.id])
    expect(bboxOf(ra).y + bboxOf(ra).h).toBeCloseTo(bboxOf(rb).y + bboxOf(rb).h)
  })

  it('leaves non-selected shapes untouched', () => {
    const a = createRectFrom(0, 0, 50, 50, STYLE)
    const b = createRectFrom(100, 200, 30, 30, STYLE)
    const c = createLine({ x: 0, y: 500 }, { x: 20, y: 500 }, STYLE)
    const next = alignShapes([a, b, c], new Set([a.id, b.id]), 'top')
    const rc = next.find((s) => s.id === c.id)
    if (rc?.type === 'line') {
      expect(rc.points).toEqual([
        { x: 0, y: 500 },
        { x: 20, y: 500 },
      ])
    }
  })
})

describe('distribute', () => {
  it('spaces three shapes evenly on the horizontal axis', () => {
    const a = createRectFrom(0, 0, 20, 20, STYLE)
    const b = createRectFrom(100, 0, 20, 20, STYLE)
    const c = createRectFrom(200, 0, 20, 20, STYLE)
    const next = alignShapes([a, b, c], new Set([a.id, b.id, c.id]), 'distributeH')
    const centers = rects(next, [a.id, b.id, c.id])
      .map((s) => {
        const bb = bboxOf(s)
        return bb.x + bb.w / 2
      })
      .sort((x, y) => x - y)
    expect(centers[1] - centers[0]).toBeCloseTo(centers[2] - centers[1], 5)
  })

  it('requires at least three shapes to distribute', () => {
    const a = createRectFrom(0, 0, 20, 20, STYLE)
    const b = createRectFrom(100, 0, 20, 20, STYLE)
    const next = alignShapes([a, b], new Set([a.id, b.id]), 'distributeH')
    expect(next.length).toBe(2)
    expect(next.find((s) => s.id === a.id)).toEqual(a)
  })
})