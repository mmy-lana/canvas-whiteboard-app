import type { Camera } from '../../types/document'
import type { Shape } from '../../types/shapes'
import type { Vec2 } from '../../types/common'
import { bboxOf } from '../shapes/shapeGeometry'
import { boundsToScreen } from '../../lib/transform'
import { pointInPolygon, rectsIntersect } from '../../lib/geometry'
import { unionSets } from '../../lib/set'

export { pointInPolygon }

/** Shapes whose screen-space bbox corners or center fall inside the polygon. */
export function selectShapesInPolygon(
  shapes: Shape[],
  polygon: Vec2[],
  camera: Camera,
  additiveTo: ReadonlySet<string>,
): string[] {
  if (polygon.length < 3) return [...additiveTo]
  const selected = new Set(additiveTo)
  for (const shape of shapes) {
    if (selected.has(shape.id)) continue
    const screen = boundsToScreen(bboxOf(shape), camera)
    const corners: Vec2[] = [
      { x: screen.x, y: screen.y },
      { x: screen.x + screen.w, y: screen.y },
      { x: screen.x + screen.w, y: screen.y + screen.h },
      { x: screen.x, y: screen.y + screen.h },
    ]
    const center = { x: screen.x + screen.w / 2, y: screen.y + screen.h / 2 }
    if (pointInPolygon(center, polygon) || corners.some((c) => pointInPolygon(c, polygon))) {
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