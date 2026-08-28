import type { Camera } from '../../types/document'
import type { Shape, Binding } from '../../types/shapes'
import type { Side, Vec2 } from '../../types/common'
import { connectionPoints, connectionPoint } from '../shapes/shapeGeometry'
import { worldToScreen } from '../../lib/transform'
import { distance } from '../../lib/math'

export const SNAP_DISTANCE_PX = 12

export interface SnapResult {
  point: Vec2
  shapeId: string
  side: Side
}

/** Nearest connection point within the snap threshold (screen-space). */
export function findSnapPoint(shapes: Shape[], worldPoint: Vec2, camera: Camera): SnapResult | null {
  let best: SnapResult | null = null
  let bestDist = SNAP_DISTANCE_PX
  const screen = worldToScreen(worldPoint, camera)
  for (const shape of shapes) {
    const pts = connectionPoints(shape)
    if (!pts) continue
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const wp = pts[side]
      const d = distance(worldToScreen(wp, camera), screen)
      if (d < bestDist) {
        bestDist = d
        best = { point: wp, shapeId: shape.id, side }
      }
    }
  }
  return best
}

export function bindingFromSnap(snap: SnapResult): Binding {
  return { shapeId: snap.shapeId, side: snap.side }
}

/**
 * Recompute every bound connector (arrow/dimension) endpoint so it tracks its
 * target shape's current connection point. Runs after any shape transform.
 */
export function rebindConnectors(shapes: Shape[]): Shape[] {
  const byId = new Map(shapes.map((s) => [s.id, s]))
  return shapes.map((shape) => {
    if (shape.type !== 'arrow' && shape.type !== 'dimension') return shape
    const bindings = shape.bindings
    if (!bindings) return shape
    const points: [Vec2, Vec2] = [shape.points[0], shape.points[1]]
    if (bindings.start) {
      const target = byId.get(bindings.start.shapeId)
      const cp = target ? connectionPoint(target, bindings.start.side) : null
      if (cp) points[0] = cp
    }
    if (bindings.end) {
      const target = byId.get(bindings.end.shapeId)
      const cp = target ? connectionPoint(target, bindings.end.side) : null
      if (cp) points[1] = cp
    }
    if (points[0] === shape.points[0] && points[1] === shape.points[1]) return shape
    return { ...shape, points }
  })
}