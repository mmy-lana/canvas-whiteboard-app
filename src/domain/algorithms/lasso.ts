import type { Camera } from '../../types/document'
import type { Shape } from '../../types/shapes'
import type { Vec2 } from '../../types/common'
import { bboxOf, centerOf } from '../shapes/shapeGeometry'
import { screenToWorld, boundsToScreen } from '../../lib/transform'
import { isPointShape } from '../../lib/classify'
import { pointInPolygon, polygonIntersectsRect, rectsIntersect, rotatedCorners } from '../../lib/geometry'
import { unionSets } from '../../lib/set'

export { pointInPolygon }

/** Shapes whose world-space vertices, center, or bbox intersect the lasso polygon. */
export function selectShapesInPolygon(
  shapes: Shape[],
  polygonScreen: Vec2[],
  camera: Camera,
  additiveTo: ReadonlySet<string>,
): string[] {
  if (polygonScreen.length < 3) return [...additiveTo]
  const poly = polygonScreen.map((p) => screenToWorld(p, camera))
  const selected = new Set(additiveTo)
  for (const shape of shapes) {
    if (selected.has(shape.id)) continue
    const bbox = bboxOf(shape)
    const center = centerOf(shape)
    const vertices = isPointShape(shape)
      ? shape.points
      : rotatedCorners({ x: shape.x, y: shape.y, w: shape.w, h: shape.h }, shape.rotation)
    if (
      polygonIntersectsRect(bbox, poly) ||
      vertices.some((v) => pointInPolygon(v, poly)) ||
      pointInPolygon(center, poly)
    ) {
      selected.add(shape.id)
    }
  }
  return [...selected]
}

/** Shapes whose screen bbox intersects the marquee rect. */
export function selectShapesInRect(
  shapes: Shape[],
  rect: { x0: number; y0: number; x1: number; y1: number },
  camera: Camera,
  additiveTo: ReadonlySet<string>,
): string[] {
  const marquee = {
    x: Math.min(rect.x0, rect.x1),
    y: Math.min(rect.y0, rect.y1),
    w: Math.abs(rect.x1 - rect.x0),
    h: Math.abs(rect.y1 - rect.y0),
  }
  const selected = new Set(additiveTo)
  for (const shape of shapes) {
    if (selected.has(shape.id)) continue
    const screen = boundsToScreen(bboxOf(shape), camera)
    if (rectsIntersect(screen, marquee)) selected.add(shape.id)
  }
  return [...selected]
}

export function unionIds(a: ReadonlySet<string>, b: ReadonlySet<string>): Set<string> {
  return unionSets(a, b)
}