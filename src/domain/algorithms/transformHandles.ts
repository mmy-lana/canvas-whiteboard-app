import type { Bounds, HandleId, Vec2 } from '../../types/common'
import type { Camera } from '../../types/document'
import { boundsToScreen } from '../../lib/transform'

export const HANDLE_SIZE = 8
export const ROTATE_OFFSET = 30
export const HANDLE_HIT_RADIUS = 12

const HANDLE_IDS: HandleId[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'rotate']

/** Screen-space handle positions for a world-space selection bounds. */
export function computeHandles(bounds: Bounds, camera: Camera): Record<HandleId, Vec2> {
  const s = boundsToScreen(bounds, camera)
  const cx = s.x + s.w / 2
  const cy = s.y + s.h / 2
  return {
    nw: { x: s.x, y: s.y },
    n: { x: cx, y: s.y },
    ne: { x: s.x + s.w, y: s.y },
    e: { x: s.x + s.w, y: cy },
    se: { x: s.x + s.w, y: s.y + s.h },
    s: { x: cx, y: s.y + s.h },
    sw: { x: s.x, y: s.y + s.h },
    w: { x: s.x, y: cy },
    rotate: { x: cx, y: s.y - ROTATE_OFFSET },
  }
}

export function hitHandle(handles: Record<HandleId, Vec2>, screenPt: Vec2, radius = HANDLE_HIT_RADIUS): HandleId | null {
  let best: HandleId | null = null
  let bestDist = radius
  for (const id of HANDLE_IDS) {
    const pos = handles[id]
    const d = Math.hypot(pos.x - screenPt.x, pos.y - screenPt.y)
    if (d < bestDist) {
      bestDist = d
      best = id
    }
  }
  return best
}

export const HANDLE_CURSORS: Record<HandleId, string> = {
  nw: 'nwse-resize',
  n: 'ns-resize',
  ne: 'nesw-resize',
  e: 'ew-resize',
  se: 'nwse-resize',
  s: 'ns-resize',
  sw: 'nesw-resize',
  w: 'ew-resize',
  rotate: 'grab',
}

/**
 * Adjust a bounds by dragging the given handle to `pointer` (world coords).
 * Opposite edges stay fixed; corners move both axes.
 */
export function adjustBounds(bounds: Bounds, handle: HandleId, pointer: Vec2): Bounds {
  let left = bounds.x
  let top = bounds.y
  let right = bounds.x + bounds.w
  let bottom = bounds.y + bounds.h
  if (handle === 'nw' || handle === 'w' || handle === 'sw') left = pointer.x
  if (handle === 'n' || handle === 's' || handle === 'rotate') {
    // midpoint handles only move the edge perpendicular to their axis
  }
  if (handle === 'ne' || handle === 'e' || handle === 'se') right = pointer.x
  if (handle === 'nw' || handle === 'n' || handle === 'ne') top = pointer.y
  if (handle === 'sw' || handle === 's' || handle === 'se') bottom = pointer.y

  if (left > right) {
    const tmp = left
    left = right
    right = tmp
  }
  if (top > bottom) {
    const tmp = top
    top = bottom
    bottom = tmp
  }
  return { x: left, y: top, w: right - left, h: bottom - top }
}

export function resizeCursorFor(handle: HandleId): string {
  return HANDLE_CURSORS[handle]
}