import { describe, expect, it } from 'vitest'
import { selectShapesInPolygon } from '../lasso'
import { polygonIntersectsRect, segmentsIntersect } from '../../../lib/geometry'
import { createFreehand, createLine, createRectFrom } from '../../shapes/shapeFactories'
import type { Bounds, Vec2 } from '../../../types/common'
import type { Camera } from '../../../types/document'
import type { ShapeStyle } from '../../../types/shapes'

const STYLE: ShapeStyle = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid', opacity: 1 }
const CAMERA: Camera = { x: 0, y: 0, zoom: 1 }

function ids(shapes: { id: string }[]): string[] {
  return shapes.map((s) => s.id)
}

describe('segmentsIntersect', () => {
  it('detects proper crossing', () => {
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })).toBe(true)
  })

  it('rejects disjoint segments', () => {
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 0 }, { x: 15, y: 0 })).toBe(false)
  })

  it('detects collinear touching', () => {
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 })).toBe(true)
  })
})

describe('polygonIntersectsRect', () => {
  const rect: Bounds = { x: 0, y: 0, w: 100, h: 50 }

  it('returns true when a polygon vertex is inside the rect', () => {
    const poly: Vec2[] = [
      { x: 50, y: 25 },
      { x: 60, y: 25 },
      { x: 60, y: 35 },
    ]
    expect(polygonIntersectsRect(rect, poly)).toBe(true)
  })

  it('returns true when a rect corner is inside the polygon', () => {
    const poly: Vec2[] = [
      { x: 90, y: -10 },
      { x: 90, y: 60 },
      { x: 120, y: 60 },
      { x: 120, y: -10 },
    ]
    // (100, 0) — the rect's top-right corner — falls inside the poly.
    expect(polygonIntersectsRect(rect, poly)).toBe(true)
  })

  it('returns true when a polygon edge crosses a rect edge', () => {
    // Strip crosses the rect's right edge (x=100) at y∈[20,30] while its
    // left-side vertices also land inside the rect.
    const poly: Vec2[] = [
      { x: 95, y: 20 },
      { x: 105, y: 20 },
      { x: 105, y: 30 },
      { x: 95, y: 30 },
    ]
    expect(polygonIntersectsRect(rect, poly)).toBe(true)
  })

  it('returns false for a disjoint polygon', () => {
    const poly: Vec2[] = [
      { x: 300, y: 300 },
      { x: 320, y: 300 },
      { x: 320, y: 320 },
    ]
    expect(polygonIntersectsRect(rect, poly)).toBe(false)
  })
})

describe('selectShapesInPolygon', () => {
  it('selects a thin diagonal stroke whose bbox corners/center stay outside the loop', () => {
    // A long thin line: its bbox (0,0,400,40) dwarfs the lasso loop, so no
    // bbox corner or the bbox center is inside — but the stroke passes through.
    const line = createLine({ x: 0, y: 0 }, { x: 400, y: 40 }, STYLE)
    const loop: Vec2[] = [
      { x: 290, y: 22 },
      { x: 310, y: 22 },
      { x: 310, y: 38 },
      { x: 290, y: 38 },
    ]
    const selected = selectShapesInPolygon([line], loop, CAMERA, new Set())
    expect(selected).toContain(line.id)
  })

  it('selects a freehand whose vertices fall inside a tight loop', () => {
    const freehand = createFreehand(
      [
        { x: 0, y: 0 },
        { x: 50, y: 0 },
        { x: 100, y: 40 },
        { x: 150, y: 40 },
        { x: 200, y: 80 },
        { x: 250, y: 80 },
      ],
      STYLE,
    )
    // Loop wraps the vertex at (50,0) — no bbox corner or center is inside.
    const loop: Vec2[] = [
      { x: 40, y: -10 },
      { x: 60, y: -10 },
      { x: 60, y: 10 },
      { x: 40, y: 10 },
    ]
    const selected = selectShapesInPolygon([freehand], loop, CAMERA, new Set())
    expect(selected).toContain(freehand.id)
  })

  it('selects a rect when the loop crosses its edge without enclosing a corner or center', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const loop: Vec2[] = [
      { x: 95, y: 20 },
      { x: 105, y: 20 },
      { x: 105, y: 30 },
      { x: 95, y: 30 },
    ]
    const selected = selectShapesInPolygon([rect], loop, CAMERA, new Set())
    expect(selected).toContain(rect.id)
  })

  it('selects shapes fully enclosed by the loop via the center criterion', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const loop: Vec2[] = [
      { x: -50, y: -50 },
      { x: 150, y: -50 },
      { x: 150, y: 100 },
      { x: -50, y: 100 },
    ]
    const selected = selectShapesInPolygon([rect], loop, CAMERA, new Set())
    expect(selected).toEqual([rect.id])
  })

  it('does not select shapes entirely outside the loop', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const loop: Vec2[] = [
      { x: 290, y: 290 },
      { x: 310, y: 290 },
      { x: 310, y: 310 },
      { x: 290, y: 310 },
    ]
    expect(selectShapesInPolygon([rect], loop, CAMERA, new Set())).toEqual([])
  })

  it('keeps the additive selection and adds newly enclosed shapes', () => {
    const rect1 = createRectFrom(0, 0, 100, 50, STYLE)
    const rect2 = createRectFrom(200, 0, 100, 50, STYLE)
    const loop: Vec2[] = [
      { x: 150, y: -50 },
      { x: 350, y: -50 },
      { x: 350, y: 100 },
      { x: 150, y: 100 },
    ]
    const selected = selectShapesInPolygon([rect1, rect2], loop, CAMERA, new Set([rect1.id]))
    expect(selected).toContain(rect1.id)
    expect(selected).toContain(rect2.id)
  })

  it('returns the additive set unchanged for a degenerate polygon (<3 points)', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const selected = selectShapesInPolygon([rect], [{ x: 0, y: 0 }, { x: 1, y: 1 }], CAMERA, new Set(['keep']))
    expect(selected).toEqual(['keep'])
  })

  it('converts the polygon to world space so zoomed lassos stay aligned', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    // At zoom 2 the rect occupies screen (0,0,200,100); loop around its screen center.
    const loop: Vec2[] = [
      { x: 50, y: 0 },
      { x: 150, y: 0 },
      { x: 150, y: 100 },
      { x: 50, y: 100 },
    ]
    const zoomed: Camera = { x: 0, y: 0, zoom: 2 }
    const selected = selectShapesInPolygon([rect], loop, zoomed, new Set())
    expect(selected).toEqual([rect.id])
  })

  it('supports selecting multiple shapes in one pass', () => {
    const a = createRectFrom(0, 0, 100, 50, STYLE)
    const b = createRectFrom(200, 0, 100, 50, STYLE)
    const outside = createRectFrom(500, 500, 50, 50, STYLE)
    const loop: Vec2[] = [
      { x: -50, y: -50 },
      { x: 350, y: -50 },
      { x: 350, y: 100 },
      { x: -50, y: 100 },
    ]
    const selected = selectShapesInPolygon([a, b, outside], loop, CAMERA, new Set())
    expect(selected).toEqual(ids([a, b]))
  })
})