import type { Vec2 } from '../../types/common'
import type { RectShape, Shape, ShapeStyle } from '../../types/shapes'
import { normalizeAngle, rad2deg, stddev, mean, deg2rad, cross, dot, distance } from '../../lib/math'
import {
  resamplePolyline,
  pathLength,
  chordLength,
  centroid,
  radiiFrom,
  leastSquaresLine,
  douglasPeucker,
} from './fitCurve'
import { createArrow, createEllipse, createLine, createRectFrom } from '../shapes/shapeFactories'
import { bboxOfPoints, rotatePoint } from '../../lib/geometry'

/** Named, tunable recognition thresholds (see PLAN §5.4). */
export const RECOGNITION_THRESHOLDS = {
  MIN_POINTS: 8,
  RESAMPLE_SPACING: 6,
  MIN_PATH_LENGTH: 20,
  LINE_STRAIGHTNESS: 0.92,
  ARROW_MIN_STRAIGHTNESS: 0.5,
  CLOSED_CHORD_RATIO: 0.15,
  CIRCLE_RADIUS_STDDEV: 0.11,
  CIRCLE_MIN_DIAMETER: 16,
  RECT_DP_EPSILON: 6,
  RECT_ANGLE_TOLERANCE_DEG: 25,
  RECT_COLLINEAR_DEG: 25,
  ARROW_HEAD_RATIO: 0.1,
  ARROW_ANGLE_DIVERGENCE_DEG: 35,
} as const

export type RecognitionKind = 'circle' | 'rect' | 'line' | 'arrow' | null

export interface RecognitionResult {
  shape: Shape | null
  kind: Exclude<RecognitionKind, null>
}

/**
 * Heuristic freehand → clean shape conversion.
 * Closed loops → ellipse/circle or rect; straight open paths → line/arrow.
 */
export function recognizeDoodle(rawPoints: Vec2[], style: ShapeStyle): RecognitionResult {
  if (rawPoints.length < RECOGNITION_THRESHOLDS.MIN_POINTS) return { shape: null, kind: 'line' }
  const points = resamplePolyline(rawPoints, RECOGNITION_THRESHOLDS.RESAMPLE_SPACING)
  if (points.length < RECOGNITION_THRESHOLDS.MIN_POINTS) return { shape: null, kind: 'line' }

  const length = pathLength(points)
  if (length < RECOGNITION_THRESHOLDS.MIN_PATH_LENGTH) return { shape: null, kind: 'line' }

  const chord = chordLength(points)
  const chordRatio = chord / length
  const closed = chordRatio < RECOGNITION_THRESHOLDS.CLOSED_CHORD_RATIO

  if (closed) {
    const c = centroid(points)
    const radii = radiiFrom(points, c)
    const relStddev = radii.length > 0 ? stddev(radii) / (mean(radii) || 1) : 1
    if (relStddev < RECOGNITION_THRESHOLDS.CIRCLE_RADIUS_STDDEV) {
      const b = bboxOfPoints(points)
      if (b && Math.min(b.w, b.h) >= RECOGNITION_THRESHOLDS.CIRCLE_MIN_DIAMETER) {
        const ellipse = createEllipse({ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, style)
        return { shape: ellipse, kind: 'circle' }
      }
    }
    const simplified = douglasPeucker(points, RECOGNITION_THRESHOLDS.RECT_DP_EPSILON)
    const rect = detectRect(simplified, style)
    if (rect) return { shape: rect, kind: 'rect' }
    return { shape: null, kind: 'circle' }
  }

  // Arrows can read as less straight than plain lines because the arrowhead
  // spike adds off-axis path length, so detect them before the strict gate.
  if (chordRatio < RECOGNITION_THRESHOLDS.ARROW_MIN_STRAIGHTNESS) return { shape: null, kind: 'line' }
  const fit = leastSquaresLine(points)
  const arrow = detectArrow(points, fit.dir, style, fit.p0)
  if (arrow) return { shape: arrow, kind: 'arrow' }
  if (chordRatio < RECOGNITION_THRESHOLDS.LINE_STRAIGHTNESS) return { shape: null, kind: 'line' }
  return { shape: createLine(fit.p0, fit.p1, style), kind: 'line' }
}

/** Merge near-collinear runs and verify a near-90° quadrilateral. */
function detectRect(pts: Vec2[], style: ShapeStyle): RectShape | null {
  if (pts.length < 4) return null

  // Merge near-collinear runs and drop degenerate spikes (turns near 180°),
  // iterating cyclically so wrap-around vertices are simplified too.
  const poly: Vec2[] = [...pts]
  // A closed stroke may repeat its first point at the end; drop that duplicate
  // so the stroke's true starting corner survives simplification.
  if (poly.length >= 2 && distance(poly[poly.length - 1], poly[0]) < 1) {
    poly.pop()
  }
  const collinearLimit = deg2rad(RECOGNITION_THRESHOLDS.RECT_COLLINEAR_DEG)
  let changed = true
  while (changed && poly.length > 3) {
    changed = false
    for (let i = 0; i < poly.length && poly.length > 3; i += 1) {
      const a = poly[(i - 1 + poly.length) % poly.length]
      const b = poly[i]
      const c = poly[(i + 1) % poly.length]
      const d1 = { x: b.x - a.x, y: b.y - a.y }
      const d2 = { x: c.x - b.x, y: c.y - b.y }
      const turn = Math.abs(normalizeAngle(Math.atan2(cross(d1, d2), dot(d1, d2))))
      if (turn < collinearLimit || turn > Math.PI - collinearLimit) {
        poly.splice(i, 1)
        changed = true
        i -= 1
      }
    }
  }

  if (poly.length < 4 || poly.length > 6) return null

  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[(i - 1 + poly.length) % poly.length]
    const b = poly[i]
    const c = poly[(i + 1) % poly.length]
    const v1 = { x: b.x - a.x, y: b.y - a.y }
    const v2 = { x: c.x - b.x, y: c.y - b.y }
    const angle = Math.abs(normalizeAngle(Math.atan2(cross(v1, v2), dot(v1, v2))))
    const deg = Math.abs(rad2deg(angle))
    if (Math.abs(deg - 90) > RECOGNITION_THRESHOLDS.RECT_ANGLE_TOLERANCE_DEG) return null
  }

  const center = centroid(poly)
  const dominantAngle = Math.atan2(poly[1].y - poly[0].y, poly[1].x - poly[0].x)
  const rotated = poly.map((p) => rotatePoint(p, center, -dominantAngle))
  const b = bboxOfPoints(rotated)
  if (!b || b.w < RECOGNITION_THRESHOLDS.CIRCLE_MIN_DIAMETER || b.h < RECOGNITION_THRESHOLDS.CIRCLE_MIN_DIAMETER) {
    return null
  }
  const rect = createRectFrom(b.x, b.y, b.w, b.h, style)
  return { ...rect, rotation: normalizeAngle(dominantAngle) }
}

/** Arrow: a straight main path whose tail (last ~10%) spikes off at an angle. */
function detectArrow(points: Vec2[], mainDir: Vec2, style: ShapeStyle, lineStart: Vec2): Shape | null {
  const n = points.length
  if (n < 6) return null
  const headStart = Math.floor(n * (1 - RECOGNITION_THRESHOLDS.ARROW_HEAD_RATIO))
  for (let i = Math.max(1, headStart); i < n - 1; i += 1) {
    const dx = points[i + 1].x - points[i].x
    const dy = points[i + 1].y - points[i].y
    const segLen = Math.hypot(dx, dy)
    if (segLen < 3) continue
    const segDir = { x: dx / segLen, y: dy / segLen }
    const divergence = Math.abs(rad2deg(Math.abs(normalizeAngle(Math.atan2(cross(segDir, mainDir), dot(segDir, mainDir))))))
    if (divergence > RECOGNITION_THRESHOLDS.ARROW_ANGLE_DIVERGENCE_DEG) {
      return createArrow(lineStart, points[n - 1], style)
    }
  }
  return null
}