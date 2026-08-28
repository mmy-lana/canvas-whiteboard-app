import { describe, expect, it } from 'vitest'
import type { Shape } from '../../../types/shapes'
import type { Camera } from '../../../types/document'
import { findSnapPoint, rebindConnectors, SNAP_DISTANCE_PX } from '../magneticSnap'
import { createRectFrom, createArrow, createDimension } from '../../shapes/shapeFactories'

const CAMERA: Camera = { x: 0, y: 0, zoom: 1 }

const STYLE = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid' as const, opacity: 1 }

describe('findSnapPoint', () => {
  it('snaps to a connection point within the threshold', () => {
    const rect = createRectFrom(0, 0, 100, 60, STYLE)
    const snap = findSnapPoint([rect], { x: 52, y: 2 }, CAMERA)
    expect(snap).not.toBeNull()
    expect(snap?.side).toBe('top')
    expect(snap?.point).toEqual({ x: 50, y: 0 })
  })

  it('rejects points outside the threshold', () => {
    const rect = createRectFrom(0, 0, 100, 60, STYLE)
    const snap = findSnapPoint([rect], { x: 300, y: 300 }, CAMERA)
    expect(snap).toBeNull()
  })

  it('honors the zoomed threshold in world units', () => {
    const rect = createRectFrom(0, 0, 100, 60, STYLE)
    const zoomed: Camera = { x: 0, y: 0, zoom: 0.5 }
    // 6 world px = 3 screen px, inside SNAP_DISTANCE_PX.
    const snap = findSnapPoint([rect], { x: 50, y: 6 }, zoomed)
    expect(snap?.side).toBe('top')
  })

  it('constant SNAP_DISTANCE_PX is 12', () => {
    expect(SNAP_DISTANCE_PX).toBe(12)
  })
})

describe('rebindConnectors', () => {
  it('moves bound arrow endpoints to follow a moved shape', () => {
    const rect = createRectFrom(0, 0, 100, 60, STYLE)
    const arrow = createArrow(
      { x: -20, y: 30 },
      { x: 100, y: 30 },
      STYLE,
      { end: { shapeId: rect.id, side: 'right' } },
    )
    const moved: Shape = { ...rect, x: 50, y: 20 }
    const next = rebindConnectors([moved, arrow])
    const rebound = next.find((s) => s.id === arrow.id)
    expect(rebound?.type).toBe('arrow')
    if (rebound?.type === 'arrow') {
      expect(rebound.points[1]).toEqual({ x: 150, y: 50 })
      expect(rebound.points[0]).toEqual({ x: -20, y: 30 })
    }
  })

  it('keeps unbound endpoints fixed', () => {
    const rect = createRectFrom(0, 0, 100, 60, STYLE)
    const arrow = createArrow({ x: 0, y: 0 }, { x: 200, y: 0 }, STYLE)
    const moved: Shape = { ...rect, x: 300, y: 300 }
    const next = rebindConnectors([moved, arrow])
    const rebound = next.find((s) => s.id === arrow.id)
    if (rebound?.type === 'arrow') {
      expect(rebound.points).toEqual([
        { x: 0, y: 0 },
        { x: 200, y: 0 },
      ])
    }
  })

  it('rebinds dimension endpoints as well', () => {
    const rectA = createRectFrom(0, 0, 40, 40, STYLE)
    const rectB = createRectFrom(200, 0, 40, 40, STYLE)
    const dim = createDimension(
      { x: 40, y: 20 },
      { x: 200, y: 20 },
      STYLE,
      { start: { shapeId: rectA.id, side: 'right' }, end: { shapeId: rectB.id, side: 'left' } },
    )
    const next = rebindConnectors([rectA, rectB, dim])
    const rebound = next.find((s) => s.id === dim.id)
    if (rebound?.type === 'dimension') {
      expect(rebound.points[0]).toEqual({ x: 40, y: 20 })
      expect(rebound.points[1]).toEqual({ x: 200, y: 20 })
    }
  })

  it('ignores connectors whose bound shape is missing', () => {
    const arrow = createArrow(
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      STYLE,
      { end: { shapeId: 'missing', side: 'top' } },
    )
    const next = rebindConnectors([arrow])
    const rebound = next.find((s) => s.id === arrow.id)
    if (rebound?.type === 'arrow') {
      expect(rebound.points[1]).toEqual({ x: 100, y: 0 })
    }
  })
})