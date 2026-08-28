import type { Bounds, Vec2 } from '../types/common'
import { EPSILON } from './math'

/** Normalized bounding box of two arbitrary corners. */
export function boundsFromPoints(a: Vec2, b: Vec2): Bounds {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return { x, y, w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }
}

export function bboxOfPoints(points: Vec2[]): Bounds | null {
  if (points.length === 0) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

export function unionBounds(a: Bounds, b: Bounds): Bounds {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  const maxX = Math.max(a.x + a.w, b.x + b.w)
  const maxY = Math.max(a.y + a.h, b.y + b.h)
  return { x, y, w: maxX - x, h: maxY - y }
}

export function unionBoundsMany(bounds: Bounds[]): Bounds | null {
  if (bounds.length === 0) return null
  let acc = bounds[0]
  for (let i = 1; i < bounds.length; i += 1) acc = unionBounds(acc, bounds[i])
  return acc
}

export function rectCenter(b: Bounds): Vec2 {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 }
}

export function inflate(b: Bounds, amount: number): Bounds {
  return { x: b.x - amount, y: b.y - amount, w: b.w + amount * 2, h: b.h + amount * 2 }
}

export function rotatePoint(p: Vec2, center: Vec2, angle: number): Vec2 {
  if (angle === 0) return { x: p.x, y: p.y }
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const dx = p.x - center.x
  const dy = p.y - center.y
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  }
}

/** Four corners of a rect rotated about its center. */
export function rotatedCorners(b: Bounds, angle: number): Vec2[] {
  const center = rectCenter(b)
  return [
    rotatePoint({ x: b.x, y: b.y }, center, angle),
    rotatePoint({ x: b.x + b.w, y: b.y }, center, angle),
    rotatePoint({ x: b.x + b.w, y: b.y + b.h }, center, angle),
    rotatePoint({ x: b.x, y: b.y + b.h }, center, angle),
  ]
}

/** Axis-aligned bbox that fully contains a rect rotated by `angle`. */
export function rotatedBounds(b: Bounds, angle: number): Bounds {
  const corners = rotatedCorners(b, angle)
  const out = bboxOfPoints(corners)
  return out ?? b
}

/** Point-in-rect test after undoing `rotation` about the rect center. */
export function pointInRotatedRect(p: Vec2, b: Bounds, rotation: number): boolean {
  const center = rectCenter(b)
  const local = rotatePoint(p, center, -rotation)
  return (
    local.x >= b.x - EPSILON &&
    local.x <= b.x + b.w + EPSILON &&
    local.y >= b.y - EPSILON &&
    local.y <= b.y + b.h + EPSILON
  )
}

/** Normalized point-in-ellipse test (ignores rotation; caller unrotates). */
export function pointInEllipse(p: Vec2, b: Bounds): boolean {
  const rx = b.w / 2
  const ry = b.h / 2
  if (rx <= 0 || ry <= 0) return false
  const cx = b.x + rx
  const cy = b.y + ry
  const nx = (p.x - cx) / rx
  const ny = (p.y - cy) / ry
  return nx * nx + ny * ny <= 1
}

export function pointInRect(p: Vec2, b: Bounds): boolean {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
}

/** Distance from point p to the finite segment ab. */
export function distToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq
  t = Math.max(0, Math.min(1, t))
  const projX = a.x + t * dx
  const projY = a.y + t * dy
  return Math.hypot(p.x - projX, p.y - projY)
}

/** Ray-casting point-in-polygon test. */
export function pointInPolygon(p: Vec2, poly: Vec2[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const pi = poly[i]
    const pj = poly[j]
    const intersects =
      pi.y > p.y !== pj.y > p.y && p.x < ((pj.x - pi.x) * (p.y - pi.y)) / (pj.y - pi.y) + pi.x
    if (intersects) inside = !inside
  }
  return inside
}

/** Signed polygon area via the shoelace formula (positive = CCW). */
export function polyArea(points: Vec2[]): number {
  let area = 0
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    area += points[j].x * points[i].y - points[i].x * points[j].y
  }
  return area / 2
}

export function rectsIntersect(a: Bounds, b: Bounds): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

/** True if segments ab and cd properly cross (or touch) in 2D. */
export function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const o1 = orientation(a, b, c)
  const o2 = orientation(a, b, d)
  const o3 = orientation(c, d, a)
  const o4 = orientation(c, d, b)
  // Proper crossing: endpoints of each segment lie on opposite sides of the other.
  if (o1 * o2 < 0 && o3 * o4 < 0) return true
  // Collinear touching: endpoint lying on the other segment.
  if (o1 === 0 && onSegment(a, b, c)) return true
  if (o2 === 0 && onSegment(a, b, d)) return true
  if (o3 === 0 && onSegment(c, d, a)) return true
  if (o4 === 0 && onSegment(c, d, b)) return true
  return false
}

/** True if any rect corner is inside the polygon, any polygon vertex inside the
 *  rect, or any polygon edge crosses any rect edge. */
export function polygonIntersectsRect(rect: Bounds, poly: Vec2[]): boolean {
  if (poly.length < 3) return false
  const rectPts: Vec2[] = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.w, y: rect.y },
    { x: rect.x + rect.w, y: rect.y + rect.h },
    { x: rect.x, y: rect.y + rect.h },
  ]
  // Any polygon vertex inside the rect?
  for (const v of poly) {
    if (pointInRect(v, rect)) return true
  }
  // Any rect corner inside the polygon?
  if (rectPts.some((c) => pointInPolygon(c, poly))) return true
  // Any polygon edge crossing any rect edge?
  const rectEdges: [Vec2, Vec2][] = [
    [rectPts[0], rectPts[1]],
    [rectPts[1], rectPts[2]],
    [rectPts[2], rectPts[3]],
    [rectPts[3], rectPts[0]],
  ]
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    for (const [c, d] of rectEdges) {
      if (segmentsIntersect(a, b, c, d)) return true
    }
  }
  return false
}

/** Orientation of the ordered triple (a, b, c): <0 CW, >0 CCW, 0 collinear. */
function orientation(a: Vec2, b: Vec2, c: Vec2): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}

/** True if point c lies on segment ab (assumes collinear). */
function onSegment(a: Vec2, b: Vec2, c: Vec2): boolean {
  return (
    Math.min(a.x, b.x) <= c.x &&
    c.x <= Math.max(a.x, b.x) &&
    Math.min(a.y, b.y) <= c.y &&
    c.y <= Math.max(a.y, b.y)
  )
}