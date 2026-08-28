import type { Vec2 } from '../types/common'

export const TAU = Math.PI * 2
export const EPSILON = 1e-9

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function deg2rad(deg: number): number {
  return (deg * Math.PI) / 180
}

export function rad2deg(rad: number): number {
  return (rad * 180) / Math.PI
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export function distanceSq(a: Vec2, b: Vec2): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  return dx * dx + dy * dy
}

export function angleOf(p: Vec2): number {
  return Math.atan2(p.y, p.x)
}

/** Signed smallest angle from vector a to vector b in radians (-PI..PI). */
export function angleBetween(a: Vec2, b: Vec2): number {
  return Math.atan2(cross(a, b), dot(a, b))
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y
}

export function cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x
}

export function sum(values: number[]): number {
  let total = 0
  for (const v of values) total += v
  return total
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0
  return sum(values) / values.length
}

export function stddev(values: number[]): number {
  if (values.length === 0) return 0
  const m = mean(values)
  const variance = mean(values.map((v) => (v - m) * (v - m)))
  return Math.sqrt(variance)
}

export function normalizeAngle(angle: number): number {
  let a = angle % TAU
  if (a > Math.PI) a -= TAU
  if (a < -Math.PI) a += TAU
  return a
}

export function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step
}

export function direction(a: Vec2, b: Vec2): Vec2 {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  return { x: dx / len, y: dy / len }
}

/** 2D rotation matrix for a given angle in radians. */
export function rotationMatrix(angle: number): { a: number; b: number; c: number; d: number } {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return { a: cos, b: sin, c: -sin, d: cos }
}

export function pointOnCircle(center: Vec2, radius: number, angle: number): Vec2 {
  return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }
}