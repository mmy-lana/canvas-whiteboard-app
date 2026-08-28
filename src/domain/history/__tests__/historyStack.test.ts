import { describe, expect, it } from 'vitest'
import { createHistory, pushHistory, undo, redo, canUndo, canRedo, HISTORY_LIMIT } from '../historyStack'
import type { Shape } from '../../../types/shapes'

const STYLE = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid' as const, opacity: 1 }

function rectShape(id: string, x: number): Shape {
  return { id, type: 'rect', rotation: 0, style: STYLE, x, y: 0, w: 10, h: 10 }
}

describe('historyStack', () => {
  it('starts empty (no undo/redo)', () => {
    const h = createHistory()
    expect(canUndo(h)).toBe(false)
    expect(canRedo(h)).toBe(false)
  })

  it('pushes snapshots and undoes them', () => {
    let h = createHistory()
    h = pushHistory(h, [rectShape('a', 0)])
    const result = undo(h, [rectShape('a', 5), rectShape('b', 9)])
    expect(result.shapes?.map((s) => s.id)).toEqual(['a'])
    expect(result.history.undo.length).toBe(0)
    expect(canRedo(result.history)).toBe(true)
  })

  it('redoes after undo', () => {
    let h = createHistory()
    const before = [rectShape('a', 0)]
    const after = [rectShape('a', 5)]
    h = pushHistory(h, before)
    const undone = undo(h, after)
    expect(undone.shapes?.map((s) => s.id)).toEqual(['a'])
    const redone = redo(undone.history, undone.shapes ?? [])
    expect(redone.shapes?.map((s) => s.id)).toEqual(['a'])
  })

  it('caps the undo stack at 50', () => {
    let h = createHistory()
    for (let i = 0; i < HISTORY_LIMIT + 10; i += 1) {
      h = pushHistory(h, [rectShape(`s${i}`, i)])
    }
    expect(h.undo.length).toBe(HISTORY_LIMIT)
  })

  it('clears redo when a new action is pushed', () => {
    let h = createHistory()
    h = pushHistory(h, [rectShape('a', 0)])
    const undone = undo(h, [rectShape('a', 5)])
    expect(canRedo(undone.history)).toBe(true)
    const afterNew = pushHistory(undone.history, [rectShape('b', 3)])
    expect(canRedo(afterNew)).toBe(false)
    expect(afterNew.undo.length).toBe(1)
  })

  it('clones snapshots (no shared references)', () => {
    let h = createHistory()
    const original = [rectShape('a', 0)]
    h = pushHistory(h, original)
    original[0] = rectShape('mutated', 99)
    const result = undo(h, [])
    expect(result.shapes?.[0].id).toBe('a')
  })
})