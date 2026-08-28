import { describe, expect, it } from 'vitest'
import type { Shape, ShapeStyle } from '../../../types/shapes'
import { createRectFrom } from '../../shapes/shapeFactories'
import { replaceByIds } from '../toolTypes'

const STYLE: ShapeStyle = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid', opacity: 1 }

function rectShape(id: string, x: number): Shape {
  return { ...createRectFrom(x, 0, 100, 60, STYLE), id }
}

describe('replaceByIds', () => {
  it('appends shapes whose id is not yet present', () => {
    const existing = rectShape('a', 0)
    const added = rectShape('b', 200)
    const next = replaceByIds([existing], [added])
    expect(next.map((s) => s.id)).toEqual(['a', 'b'])
  })

  it('replaces existing ids in place and appends new ids at the end', () => {
    const a = rectShape('a', 0)
    const b = rectShape('b', 200)
    const c = rectShape('c', 400)
    const updatedA = { ...a, y: 50 }
    const next = replaceByIds([a, b], [updatedA, c])
    expect(next.map((s) => s.id)).toEqual(['a', 'b', 'c'])
    expect(next[0]).toMatchObject({ id: 'a', y: 50 })
  })

  it('preserves the relative order of existing shapes', () => {
    const a = rectShape('a', 0)
    const b = rectShape('b', 200)
    const c = rectShape('c', 400)
    const next = replaceByIds([c, a, b], [a, b])
    expect(next.map((s) => s.id)).toEqual(['c', 'a', 'b'])
  })

  it('upserts multiple new drafts in one call (text commit path)', () => {
    const existing = rectShape('a', 0)
    const draft1 = rectShape('d1', 100)
    const draft2 = rectShape('d2', 300)
    const next = replaceByIds([existing], [draft1, draft2])
    expect(next.map((s) => s.id)).toEqual(['a', 'd1', 'd2'])
  })
})