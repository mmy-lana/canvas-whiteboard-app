import type { Shape } from '../../types/shapes'

/** Ordered shape-list operations. Array order equals z-order (last = topmost). */

export function addShape(shapes: Shape[], shape: Shape): Shape[] {
  return [...shapes, shape]
}

export function insertShapeAt(shapes: Shape[], shape: Shape, index: number): Shape[] {
  const next = [...shapes]
  next.splice(Math.max(0, Math.min(index, next.length)), 0, shape)
  return next
}

export function removeShapes(shapes: Shape[], ids: ReadonlySet<string>): Shape[] {
  return shapes.filter((s) => !ids.has(s.id))
}

export function bringToFront(shapes: Shape[], ids: ReadonlySet<string>): Shape[] {
  const moved = shapes.filter((s) => ids.has(s.id))
  const rest = shapes.filter((s) => !ids.has(s.id))
  return [...rest, ...moved]
}

export function sendToBack(shapes: Shape[], ids: ReadonlySet<string>): Shape[] {
  const moved = shapes.filter((s) => ids.has(s.id))
  const rest = shapes.filter((s) => !ids.has(s.id))
  return [...moved, ...rest]
}

/** Reorder `ids` so they sit as a block at `index` (in the remaining list). */
export function reorderShapes(shapes: Shape[], ids: ReadonlySet<string>, index: number): Shape[] {
  const moved = shapes.filter((s) => ids.has(s.id))
  const rest = shapes.filter((s) => !ids.has(s.id))
  const target = Math.max(0, Math.min(index, rest.length))
  return [...rest.slice(0, target), ...moved, ...rest.slice(target)]
}