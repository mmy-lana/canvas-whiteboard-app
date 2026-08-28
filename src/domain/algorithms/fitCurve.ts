import type { Vec2 } from '../../types/common'
import { distToSegment } from '../../lib/geometry'
import { mean } from '../../lib/math'

/** Resample a polyline to uniform `spacing` between samples (by arc length). */
export function resamplePolyline(points: Vec2[], spacing: number): Vec2[] {
  if (points.length < 2) return points.map((p) => ({ ...p }))
  const out: Vec2[] = [{ ...points[0] }]
  let total = 0
  let sampleDist = spacing
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i]
    const b = points[i + 1]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const segLen = Math.hypot(dx, dy)
    if (segLen === 0) continue
    const nextTotal = total + segLen
    while (sampleDist <= nextTotal + 1e-9) {
      const t = (sampleDist - total) / segLen
      out.push({ x: a.x + dx * t, y: a.y + dy * t })
      sampleDist += spacing
    }
    total = nextTotal
  }
  const last = out[out.length - 1]
  const originalLast = points[points.length - 1]
  if (Math.hypot(last.x - originalLast.x, last.y - originalLast.y) > spacing / 2) {
    out.push({ ...originalLast })
  }
  return out
}

export function pathLength(points: Vec2[]): number {
  let total = 0
  for (let i = 0; i < points.length - 1; i += 1) {
    total += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y)
  }
  return total
}

export function chordLength(points: Vec2[]): number {
  if (points.length < 2) return 0
  return Math.hypot(points[points.length - 1].x - points[0].x, points[points.length - 1].y - points[0].y)
}

export function centroid(points: Vec2[]): Vec2 {
  if (points.length === 0) return { x: 0, y: 0 }
  let x = 0
  let y = 0
  for (const p of points) {
    x += p.x
    y += p.y
  }
  return { x: x / points.length, y: y / points.length }
}

export function radiiFrom(points: Vec2[], center: Vec2): number[] {
  return points.map((p) => Math.hypot(p.x - center.x, p.y - center.y))
}

export interface LineFit {
  p0: Vec2
  p1: Vec2
  dir: Vec2
  angle: number
}

/** Least-squares line through the points (PCA dominant axis). */
export function leastSquaresLine(points: Vec2[]): LineFit {
  const c = centroid(points)
  let sxx = 0
  let syy = 0
  let sxy = 0
  for (const p of points) {
    const dx = p.x - c.x
    const dy = p.y - c.y
    sxx += dx * dx
    syy += dy * dy
    sxy += dx * dy
  }
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy)
  const dir = { x: Math.cos(angle), y: Math.sin(angle) }
  const project = (p: Vec2): Vec2 => {
    const t = (p.x - c.x) * dir.x + (p.y - c.y) * dir.y
    return { x: c.x + dir.x * t, y: c.y + dir.y * t }
  }
  return { p0: project(points[0]), p1: project(points[points.length - 1]), dir, angle }
}

export interface CircleFit {
  center: Vec2
  radius: number
}

/** Least-squares circle fit (Kasa method) for closed strokes. */
export function leastSquaresCircle(points: Vec2[]): CircleFit {
  const n = points.length
  const sx = mean(points.map((p) => p.x))
  const sy = mean(points.map((p) => p.y))
  const centered = points.map((p) => ({ x: p.x - sx, y: p.y - sy }))
  const sumX2 = centered.reduce((acc, p) => acc + p.x * p.x, 0)
  const sumY2 = centered.reduce((acc, p) => acc + p.y * p.y, 0)
  const sumXY = centered.reduce((acc, p) => acc + p.x * p.y, 0)
  const sumX3 = centered.reduce((acc, p) => acc + p.x * p.x * p.x, 0)
  const sumY3 = centered.reduce((acc, p) => acc + p.y * p.y * p.y, 0)
  const sumXY2 = centered.reduce((acc, p) => acc + p.x * p.y * p.y, 0)
  const sumX2Y = centered.reduce((acc, p) => acc + p.x * p.x * p.y, 0)

  // Solve for [a, b, c] in the system derived from Kasa's linearization.
  const a = sumX2
  const b = sumXY
  const d = sumY2
  const e = sumX3 + sumXY2
  const f = sumX2Y + sumY3

  const denom = 2 * (a * d - b * b)
  if (Math.abs(denom) < 1e-9) return { center: { x: 0, y: 0 }, radius: 0 }
  const cx = (d * e - b * f) / denom
  const cy = (a * f - b * e) / denom
  const radius = Math.sqrt(Math.max(0, cx * cx + cy * cy + (sumX2 + sumY2) / n))
  return { center: { x: cx + sx, y: cy + sy }, radius }
}

/** Douglas-Peucker polyline simplification. */
export function douglasPeucker(points: Vec2[], epsilon: number): Vec2[] {
  if (points.length < 3) return points
  let maxDist = 0
  let index = 0
  const first = points[0]
  const last = points[points.length - 1]
  for (let i = 1; i < points.length - 1; i += 1) {
    const d = distToSegment(points[i], first, last)
    if (d > maxDist) {
      maxDist = d
      index = i
    }
  }
  if (maxDist > epsilon) {
    const left = douglasPeucker(points.slice(0, index + 1), epsilon)
    const right = douglasPeucker(points.slice(index), epsilon)
    return [...left.slice(0, -1), ...right]
  }
  return [first, last]
}