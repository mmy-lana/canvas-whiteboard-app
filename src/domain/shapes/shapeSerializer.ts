import type { Vec2 } from '../../types/common'
import type { Shape } from '../../types/shapes'
import type { ShapeStyle } from '../../types/shapes'
import { id } from '../../lib/id'

const SUPPORTED_TYPES: ReadonlySet<string> = new Set([
  'freehand',
  'line',
  'rect',
  'ellipse',
  'diamond',
  'arrow',
  'text',
  'dimension',
  'stamp',
])

function sanitizeStyle(style: unknown): ShapeStyle {
  const s = (style ?? {}) as Partial<ShapeStyle>
  const stroke = typeof s.stroke === 'string' ? s.stroke : '#22D3EE'
  const fill = typeof s.fill === 'string' ? s.fill : 'none'
  const strokeWidth = typeof s.strokeWidth === 'number' && s.strokeWidth > 0 ? s.strokeWidth : 2
  const dash = s.dash === 'dashed' ? 'dashed' : 'solid'
  const opacity = typeof s.opacity === 'number' ? Math.max(0, Math.min(1, s.opacity)) : 1
  return { stroke, fill, strokeWidth, dash, opacity }
}

function sanitizePoint(p: unknown): { x: number; y: number } | null {
  if (typeof p !== 'object' || p === null) return null
  const q = p as { x?: unknown; y?: unknown }
  if (typeof q.x !== 'number' || typeof q.y !== 'number' || !Number.isFinite(q.x) || !Number.isFinite(q.y)) {
    return null
  }
  return { x: q.x, y: q.y }
}

function sanitizePoints(points: unknown): { x: number; y: number }[] {
  if (!Array.isArray(points)) return []
  return points.map(sanitizePoint).filter((p): p is { x: number; y: number } => p !== null)
}

/** Validate + normalize a single shape object from external JSON. */
export function sanitizeShape(data: unknown): Shape | null {
  if (typeof data !== 'object' || data === null) return null
  const s = data as Record<string, unknown>
  const type = s.type
  if (typeof type !== 'string' || !SUPPORTED_TYPES.has(type)) return null
  const shapeId = typeof s.id === 'string' && s.id.length > 0 ? s.id : id()
  const rotation = typeof s.rotation === 'number' && Number.isFinite(s.rotation) ? s.rotation : 0
  const style = sanitizeStyle(s.style)
  const base = { id: shapeId, rotation, style }

  switch (type) {
    case 'freehand': {
      const points = sanitizePoints(s.points)
      if (points.length < 2) return null
      return { ...base, type: 'freehand', points } as Shape
    }
    case 'line':
    case 'arrow':
    case 'dimension': {
      const points = sanitizePoints(s.points)
      if (points.length < 2) return null
      const bindings = sanitizeBindings(s.bindings)
      const pair: [Vec2, Vec2] = [points[0], points[1]]
      return { ...base, type, points: pair, bindings } as Shape
    }
    case 'rect':
    case 'ellipse':
    case 'diamond': {
      const x = numOr(s.x, 0)
      const y = numOr(s.y, 0)
      const w = numOr(s.w, 1)
      const h = numOr(s.h, 1)
      return { ...base, type, x, y, w: Math.abs(w), h: Math.abs(h) } as Shape
    }
    case 'text': {
      const x = numOr(s.x, 0)
      const y = numOr(s.y, 0)
      const w = numOr(s.w, 40)
      const h = numOr(s.h, 24)
      const text = typeof s.text === 'string' ? s.text : ''
      const fontSize = numOr(s.fontSize, 18)
      return { ...base, type: 'text', x, y, w: Math.max(8, w), h: Math.max(8, h), text, fontSize } as Shape
    }
    case 'stamp': {
      const x = numOr(s.x, 0)
      const y = numOr(s.y, 0)
      const w = numOr(s.w, 100)
      const h = numOr(s.h, 80)
      const kind = sanitizeStampKind(s.kind)
      if (!kind) return null
      return { ...base, type: 'stamp', x, y, w: Math.max(8, w), h: Math.max(8, h), kind } as Shape
    }
    default:
      return null
  }
}

function sanitizeStampKind(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const known = new Set(['database', 'server', 'cloud', 'gateway', 'client', 'button', 'input', 'card', 'modal'])
  return known.has(value) ? value : null
}

function sanitizeBindings(value: unknown): { start?: { shapeId: string; side: string }; end?: { shapeId: string; side: string } } | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const b = value as Record<string, unknown>
  const sideSet = new Set(['top', 'right', 'bottom', 'left'])
  const clean = (side: unknown): { shapeId: string; side: 'top' | 'right' | 'bottom' | 'left' } | undefined => {
    if (typeof side !== 'object' || side === null) return undefined
    const s = side as Record<string, unknown>
    if (typeof s.shapeId !== 'string' || typeof s.side !== 'string' || !sideSet.has(s.side)) return undefined
    return { shapeId: s.shapeId, side: s.side as 'top' | 'right' | 'bottom' | 'left' }
  }
  const start = clean(b.start)
  const end = clean(b.end)
  if (!start && !end) return undefined
  return { ...(start ? { start } : {}), ...(end ? { end } : {}) }
}

function numOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function serializeShapes(shapes: Shape[]): Shape[] {
  return shapes.map((s) => structuredClone(s))
}

export function deserializeShapes(data: unknown): Shape[] {
  if (!Array.isArray(data)) return []
  const out: Shape[] = []
  for (const item of data) {
    const shape = sanitizeShape(item)
    if (shape) out.push(shape)
  }
  return out
}

/** Entry point for future file-version migrations (v1 = current schema). */
export function migrateShapes(data: unknown, _fromVersion: number): unknown {
  return data
}