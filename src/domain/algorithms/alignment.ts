import type { Shape } from '../../types/shapes'
import type { AlignMode } from '../../types/actions'
import { bboxOf, translateShape } from '../shapes/shapeGeometry'
import { unionBoundsMany, rectCenter } from '../../lib/geometry'

export interface AlignTarget {
  x: number
  y: number
  w: number
  h: number
}

function selectedBounds(shapes: Shape[], ids: ReadonlySet<string>): AlignTarget | null {
  const bounds = shapes.filter((s) => ids.has(s.id)).map((s) => bboxOf(s))
  return unionBoundsMany(bounds)
}

function shapeCenter(b: AlignTarget): { x: number; y: number } {
  return rectCenter(b)
}

/**
 * Align (or distribute) the selected shapes. Returns a new shape list where the
 * selected shapes are translated to satisfy the requested mode.
 */
export function alignShapes(shapes: Shape[], ids: ReadonlySet<string>, mode: AlignMode): Shape[] {
  const selected = shapes.filter((s) => ids.has(s.id))
  if (selected.length === 0) return shapes

  if (mode === 'distributeH' || mode === 'distributeV') {
    if (selected.length < 3) return shapes
    return distribute(shapes, selected, mode)
  }

  const target = selectedBounds(shapes, ids)
  if (!target) return shapes

  const centers = selected.map((s) => rectCenter(bboxOf(s)))
  const targetCenter = shapeCenter(target)

  const deltas = selected.map((s, i) => {
    const b = bboxOf(s)
    const c = centers[i]
    let dx = 0
    let dy = 0
    switch (mode) {
      case 'left':
        dx = target.x - b.x
        break
      case 'right':
        dx = target.x + target.w - (b.x + b.w)
        break
      case 'centerH':
        dx = targetCenter.x - c.x
        break
      case 'top':
        dy = target.y - b.y
        break
      case 'bottom':
        dy = target.y + target.h - (b.y + b.h)
        break
      case 'centerV':
        dy = targetCenter.y - c.y
        break
    }
    return { dx, dy }
  })

  const translated = selected.map((s, i) => translateShape(s, deltas[i].dx, deltas[i].dy))
  return replaceByIds(shapes, translated)
}

function distribute(shapes: Shape[], selected: Shape[], mode: 'distributeH' | 'distributeV'): Shape[] {
  const centers = selected
    .map((s) => {
      const b = bboxOf(s)
      const c = rectCenter(b)
      return { id: s.id, value: mode === 'distributeH' ? c.x : c.y }
    })
    .sort((a, b) => a.value - b.value)

  const first = centers[0]
  const last = centers[centers.length - 1]
  const gap = (last.value - first.value) / (centers.length - 1)
  if (gap < 0) return shapes

  const byId = new Map(shapes.map((s) => [s.id, s]))
  const translated: Shape[] = []
  centers.forEach((item, i) => {
    const shape = byId.get(item.id)
    if (!shape) return
    const b = bboxOf(shape)
    const c = rectCenter(b)
    const targetValue = first.value + gap * i
    const dx = mode === 'distributeH' ? targetValue - c.x : 0
    const dy = mode === 'distributeV' ? targetValue - c.y : 0
    translated.push(translateShape(shape, dx, dy))
  })
  return replaceByIds(shapes, translated)
}

function replaceByIds(shapes: Shape[], updated: Shape[]): Shape[] {
  const map = new Map(updated.map((s) => [s.id, s]))
  return shapes.map((s) => map.get(s.id) ?? s)
}