import { describe, expect, it } from 'vitest'
import { adjustBounds, computeHandles, HANDLE_HIT_RADIUS, hitHandle } from '../transformHandles'
import type { Bounds, HandleId, Vec2 } from '../../../types/common'
import type { Camera } from '../../../types/document'

const BOUNDS: Bounds = { x: 0, y: 0, w: 100, h: 50 }
const IDENTITY: Camera = { x: 0, y: 0, zoom: 1 }

describe('computeHandles', () => {
  it('returns screen-space handle positions under the identity camera', () => {
    const handles = computeHandles(BOUNDS, IDENTITY)
    expect(handles.nw).toEqual({ x: 0, y: 0 })
    expect(handles.n).toEqual({ x: 50, y: 0 })
    expect(handles.ne).toEqual({ x: 100, y: 0 })
    expect(handles.e).toEqual({ x: 100, y: 25 })
    expect(handles.se).toEqual({ x: 100, y: 50 })
    expect(handles.s).toEqual({ x: 50, y: 50 })
    expect(handles.sw).toEqual({ x: 0, y: 50 })
    expect(handles.w).toEqual({ x: 0, y: 25 })
  })

  it('scales positions and the rotate offset with zoom', () => {
    const handles = computeHandles(BOUNDS, { x: 0, y: 0, zoom: 2 })
    expect(handles.se).toEqual({ x: 200, y: 100 })
    // ROTATE_OFFSET is fixed in screen px, so it stays 30 under any zoom.
    expect(handles.rotate).toEqual({ x: 100, y: -30 })
  })
})

describe('hitHandle zoom-invariance', () => {
  it.each([0.5, 1, 4])('hits the SE handle at zoom %s', (zoom) => {
    const camera: Camera = { x: 0, y: 0, zoom }
    const handles = computeHandles(BOUNDS, camera)
    const se = handles.se
    // A click on the handle position (screen space) always hits.
    expect(hitHandle(handles, se)).toBe('se')
    // A click just inside the fixed 12px radius still hits.
    const inside: Vec2 = { x: se.x + HANDLE_HIT_RADIUS - 1, y: se.y }
    expect(hitHandle(handles, inside)).toBe('se')
  })

  it.each([0.5, 4])('returns null outside the fixed radius at zoom %s', (zoom) => {
    const camera: Camera = { x: 0, y: 0, zoom }
    const handles = computeHandles(BOUNDS, camera)
    const se = handles.se
    const outside: Vec2 = { x: se.x + HANDLE_HIT_RADIUS + 2, y: se.y }
    expect(hitHandle(handles, outside)).toBeNull()
  })
})

describe('adjustBounds', () => {
  const cases: [HandleId, Vec2, Bounds][] = [
    ['se', { x: 120, y: 70 }, { x: 0, y: 0, w: 120, h: 70 }],
    ['ne', { x: 140, y: -10 }, { x: 0, y: -10, w: 140, h: 60 }],
    ['sw', { x: -20, y: 60 }, { x: -20, y: 0, w: 120, h: 60 }],
    ['nw', { x: -10, y: -20 }, { x: -10, y: -20, w: 110, h: 70 }],
    ['n', { x: 40, y: -20 }, { x: 0, y: -20, w: 100, h: 70 }],
    ['s', { x: 10, y: 80 }, { x: 0, y: 0, w: 100, h: 80 }],
    ['e', { x: 130, y: 10 }, { x: 0, y: 0, w: 130, h: 50 }],
    ['w', { x: -30, y: 20 }, { x: -30, y: 0, w: 130, h: 50 }],
  ]
  it.each(cases)('keeps opposite edges fixed when dragging %s', (handle, pointer, expected) => {
    expect(adjustBounds(BOUNDS, handle, pointer)).toEqual(expected)
  })

  it('normalizes when the pointer crosses the opposite edge', () => {
    const flipped = adjustBounds(BOUNDS, 'se', { x: -5, y: -5 })
    expect(flipped).toEqual({ x: -5, y: -5, w: 5, h: 5 })
  })
})