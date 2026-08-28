import type { DimensionShape } from '../../types/shapes'
import type { Vec2 } from '../../types/common'
import { distance } from '../../lib/math'
import { formatDistance } from '../../lib/format'

export const DIMENSION_OFFSET = 16
export const DIMENSION_EXTENSION = 10
export const DIMENSION_LABEL_FONT = 12

export interface DimensionGeometry {
  a: Vec2
  b: Vec2
  aOff: Vec2
  bOff: Vec2
  mid: Vec2
  labelPos: Vec2
  dir: Vec2
  n: Vec2
  length: number
}

/** Pure geometry for rendering + measuring a dimension line. */
export function dimensionGeometry(shape: DimensionShape): DimensionGeometry {
  const [a, b] = shape.points
  const length = distance(a, b)
  const dir = length > 0 ? { x: (b.x - a.x) / length, y: (b.y - a.y) / length } : { x: 1, y: 0 }
  const n = { x: -dir.y, y: dir.x }
  const aOff = { x: a.x + n.x * DIMENSION_OFFSET, y: a.y + n.y * DIMENSION_OFFSET }
  const bOff = { x: b.x + n.x * DIMENSION_OFFSET, y: b.y + n.y * DIMENSION_OFFSET }
  const mid = { x: (aOff.x + bOff.x) / 2, y: (aOff.y + bOff.y) / 2 }
  const labelPos = { x: mid.x + n.x * (DIMENSION_EXTENSION + 4), y: mid.y + n.y * (DIMENSION_EXTENSION + 4) }
  return { a, b, aOff, bOff, mid, labelPos, dir, n, length }
}

/** Intl-formatted distance label for a dimension shape. */
export function dimensionLabel(shape: DimensionShape): string {
  return formatDistance(dimensionGeometry(shape).length)
}