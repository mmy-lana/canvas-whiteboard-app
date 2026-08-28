import type { Bounds, Side, Vec2 } from '../../types/common'
import type { Shape } from '../../types/shapes'
import {
  bboxOfPoints,
  distToSegment,
  pointInEllipse,
  pointInPolygon,
  pointInRotatedRect,
  rectCenter,
  rotatedBounds,
  rotatePoint,
} from '../../lib/geometry'
import { distance } from '../../lib/math'

export function bboxOf(shape: Shape): Bounds {
  switch (shape.type) {
    case 'freehand':
      return bboxOfPoints(shape.points) ?? { x: 0, y: 0, w: 0, h: 0 }
    case 'line':
    case 'arrow':
    case 'dimension':
      return bboxOfPoints(shape.points) ?? { x: 0, y: 0, w: 0, h: 0 }
    case 'rect':
    case 'ellipse':
    case 'diamond':
    case 'text':
    case 'stamp':
      return rotatedBounds({ x: shape.x, y: shape.y, w: shape.w, h: shape.h }, shape.rotation)
  }
}

export function centerOf(shape: Shape): Vec2 {
  if (shape.type === 'freehand') {
    const b = bboxOf(shape)
    return rectCenter(b)
  }
  if (shape.type === 'line' || shape.type === 'arrow' || shape.type === 'dimension') {
    const [a, b] = shape.points
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }
  return rectCenter({ x: shape.x, y: shape.y, w: shape.w, h: shape.h })
}

export function hitTest(shape: Shape, point: Vec2, tolerance: number): boolean {
  const tol = Math.max(tolerance, shape.style.strokeWidth / 2 + 2)
  switch (shape.type) {
    case 'freehand': {
      const pts = shape.points
      for (let i = 0; i < pts.length - 1; i += 1) {
        if (distToSegment(point, pts[i], pts[i + 1]) <= tol) return true
      }
      return false
    }
    case 'line': {
      const [a, b] = shape.points
      return distToSegment(point, a, b) <= tol
    }
    case 'arrow': {
      const [a, b] = shape.points
      if (distToSegment(point, a, b) <= tol) return true
      for (const poly of arrowHeadPolygons(shape)) {
        if (pointInPolygon(point, poly)) return true
      }
      return false
    }
    case 'dimension': {
      const [a, b] = shape.points
      const dir = { x: b.x - a.x, y: b.y - a.y }
      const len = Math.hypot(dir.x, dir.y) || 1
      const n = { x: -dir.y / len, y: dir.x / len }
      const offset = 16
      const aOff = { x: a.x + n.x * offset, y: a.y + n.y * offset }
      const bOff = { x: b.x + n.x * offset, y: b.y + n.y * offset }
      return distToSegment(point, a, b) <= tol * 2 || distToSegment(point, aOff, bOff) <= tol
    }
    case 'rect':
      return pointInRotatedRect(point, { x: shape.x, y: shape.y, w: shape.w, h: shape.h }, shape.rotation)
    case 'diamond': {
      const b = { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
      const center = rectCenter(b)
      const localPts: Vec2[] = [
        { x: center.x, y: b.y },
        { x: b.x + b.w, y: center.y },
        { x: center.x, y: b.y + b.h },
        { x: b.x, y: center.y },
      ]
      const pts = localPts.map((p) => rotatePoint(p, center, shape.rotation))
      return pointInPolygon(point, pts)
    }
    case 'ellipse': {
      const b = { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
      const center = rectCenter(b)
      const local = rotatePoint(point, center, -shape.rotation)
      return pointInEllipse(local, b)
    }
    case 'text':
    case 'stamp':
      return pointInRotatedRect(point, { x: shape.x, y: shape.y, w: shape.w, h: shape.h }, shape.rotation)
  }
}

export function arrowHeadPolygons(shape: Extract<Shape, { type: 'arrow' }>): Vec2[][] {
  const [start, end] = shape.points
  const dir = { x: end.x - start.x, y: end.y - start.y }
  const len = Math.hypot(dir.x, dir.y) || 1
  const u = { x: dir.x / len, y: dir.y / len }
  const n = { x: -u.y, y: u.x }
  const size = 10 + shape.style.strokeWidth * 2
  const headLen = size
  const headWidth = size * 0.5
  const base = { x: end.x - u.x * headLen, y: end.y - u.y * headLen }
  const head = [end, { x: base.x + n.x * headWidth, y: base.y + n.y * headWidth }, { x: base.x - n.x * headWidth, y: base.y - n.y * headWidth }]
  const startSize = size * 0.7
  const startBase = { x: start.x + u.x * startSize, y: start.y + u.y * startSize }
  const startHead = [
    start,
    { x: startBase.x + n.x * startSize * 0.5, y: startBase.y + n.y * startSize * 0.5 },
    { x: startBase.x - n.x * startSize * 0.5, y: startBase.y - n.y * startSize * 0.5 },
  ]
  return len > size * 2 ? [head, startHead] : [head]
}

export function connectionPoints(shape: Shape): { top: Vec2; right: Vec2; bottom: Vec2; left: Vec2 } | null {
  switch (shape.type) {
    case 'rect':
    case 'ellipse':
    case 'diamond':
    case 'text':
    case 'stamp': {
      const b = { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
      const center = rectCenter(b)
      const top = rotatePoint({ x: center.x, y: b.y }, center, shape.rotation)
      const right = rotatePoint({ x: b.x + b.w, y: center.y }, center, shape.rotation)
      const bottom = rotatePoint({ x: center.x, y: b.y + b.h }, center, shape.rotation)
      const left = rotatePoint({ x: b.x, y: center.y }, center, shape.rotation)
      return { top, right, bottom, left }
    }
    default:
      return null
  }
}

export function connectionPoint(shape: Shape, side: Side): Vec2 | null {
  const points = connectionPoints(shape)
  return points ? points[side] : null
}

export function translateShape(shape: Shape, dx: number, dy: number): Shape {
  switch (shape.type) {
    case 'freehand':
      return { ...shape, points: shape.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) }
    case 'line':
    case 'arrow':
    case 'dimension':
      return {
        ...shape,
        points: shape.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) as [Vec2, Vec2],
      }
    default:
      return { ...shape, x: shape.x + dx, y: shape.y + dy }
  }
}

export function scaleShape(shape: Shape, sx: number, sy: number, about?: Vec2): Shape {
  const anchor = about ?? centerOf(shape)
  switch (shape.type) {
    case 'freehand':
      return { ...shape, points: shape.points.map((p) => ({ x: anchor.x + (p.x - anchor.x) * sx, y: anchor.y + (p.y - anchor.y) * sy })) }
    case 'line':
    case 'arrow':
    case 'dimension':
      return {
        ...shape,
        points: shape.points.map((p) => ({ x: anchor.x + (p.x - anchor.x) * sx, y: anchor.y + (p.y - anchor.y) * sy })) as [Vec2, Vec2],
      }
    case 'text':
      return {
        ...shape,
        x: anchor.x + (shape.x - anchor.x) * sx,
        y: anchor.y + (shape.y - anchor.y) * sy,
        w: Math.max(8, shape.w * sx),
        h: Math.max(8, shape.h * sy),
        fontSize: Math.max(6, shape.fontSize * ((sx + sy) / 2)),
      }
    default:
      return {
        ...shape,
        x: anchor.x + (shape.x - anchor.x) * sx,
        y: anchor.y + (shape.y - anchor.y) * sy,
        w: Math.max(2, shape.w * sx),
        h: Math.max(2, shape.h * sy),
      }
  }
}

export function rotateShape(shape: Shape, delta: number): Shape {
  return { ...shape, rotation: shape.rotation + delta }
}

/** Rotate a shape's position about `pivot` (used by multi-select rotation). */
export function orbitShape(shape: Shape, pivot: Vec2, delta: number): Shape {
  const center = centerOf(shape)
  const newCenter = rotatePoint(center, pivot, delta)
  return translateShape(rotateShape(shape, delta), newCenter.x - center.x, newCenter.y - center.y)
}

export function shapeDistance(a: Shape, b: Shape): number {
  return distance(centerOf(a), centerOf(b))
}