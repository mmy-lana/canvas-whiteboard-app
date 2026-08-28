import { describe, expect, it } from 'vitest'
import type { Action } from '../../../types/actions'
import type { MutableTransient, PointerEvt, ToolContext } from '../../../types/tools'
import type { DocumentState } from '../../../types/document'
import type { Shape, ShapeStyle } from '../../../types/shapes'
import { INITIAL_STATE } from '../../../state/whiteboardReducer'
import { lassoTool } from '../lassoTool'
import { createRectFrom } from '../../shapes/shapeFactories'

const STYLE: ShapeStyle = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid', opacity: 1 }

function createTransient(): MutableTransient {
  return {
    mode: 'idle',
    preview: null,
    startWorld: null,
    currentWorld: null,
    dragStartPointer: null,
    dragStartShapes: null,
    dragStartBounds: null,
    handle: null,
    marquee: null,
    lassoPts: null,
    snapPoint: null,
    freehandPts: null,
    hoveredHandle: null,
    hoveredShapeId: null,
    editingText: null,
    session: null,
  }
}

function makeContext(shapes: Shape[], selectedIds: string[]): { ctx: ToolContext; actions: Action[]; transient: MutableTransient } {
  const actions: Action[] = []
  const transient = createTransient()
  const state: DocumentState = { ...INITIAL_STATE, shapes, selectedIds }
  const ctx: ToolContext = {
    getState: () => state,
    getShapes: (): Shape[] => shapes,
    getCamera: () => ({ x: 0, y: 0, zoom: 1 }),
    getViewport: () => ({ width: 800, height: 600, dpr: 1 }),
    getStyle: () => STYLE,
    dispatch: (action) => actions.push(action),
    replaceShapes: () => {},
    transient,
    requestRender: () => {},
    screenToWorld: (p) => p,
    worldToScreen: (p) => p,
  }
  return { ctx, actions, transient }
}

function evt(x: number, y: number): PointerEvt {
  return { id: 1, kind: 'move', x, y, button: 0, buttons: 1, shift: false, alt: false, ctrl: false, meta: false }
}

function drawLoop(ctx: ToolContext, points: { x: number; y: number }[]): void {
  lassoTool.onPointerDown?.(evt(points[0].x, points[0].y), ctx)
  for (const p of points.slice(1)) {
    lassoTool.onPointerMove?.(evt(p.x, p.y), ctx)
  }
  lassoTool.onPointerUp?.(evt(points[points.length - 1].x, points[points.length - 1].y), ctx)
}

describe('lassoTool', () => {
  it('dispatches SELECT and auto-switches to the select tool when shapes are enclosed', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const { ctx, actions } = makeContext([rect], [])
    drawLoop(ctx, [
      { x: -10, y: -10 },
      { x: 110, y: -10 },
      { x: 110, y: 60 },
      { x: -10, y: 60 },
    ])

    const selects = actions.filter((a): a is Extract<Action, { type: 'SELECT' }> => a.type === 'SELECT')
    expect(selects).toHaveLength(1)
    expect(selects[0].ids).toEqual([rect.id])

    const toolSwitch = actions.filter((a): a is Extract<Action, { type: 'SET_TOOL' }> => a.type === 'SET_TOOL')
    expect(toolSwitch).toEqual([{ type: 'SET_TOOL', tool: 'select' }])
  })

  it('keeps additive selection and still auto-switches', () => {
    const rect1 = createRectFrom(0, 0, 100, 50, STYLE)
    const rect2 = createRectFrom(200, 0, 100, 50, STYLE)
    const { ctx, actions } = makeContext([rect1, rect2], [rect1.id])
    drawLoop(ctx, [
      { x: 150, y: -50 },
      { x: 350, y: -50 },
      { x: 350, y: 100 },
      { x: 150, y: 100 },
    ])

    const selects = actions.filter((a): a is Extract<Action, { type: 'SELECT' }> => a.type === 'SELECT')
    expect(selects[0].ids).toEqual([rect1.id, rect2.id])

    const toolSwitch = actions.filter((a): a is Extract<Action, { type: 'SET_TOOL' }> => a.type === 'SET_TOOL')
    expect(toolSwitch).toEqual([{ type: 'SET_TOOL', tool: 'select' }])
  })

  it('clears the selection and does NOT auto-switch when nothing is enclosed', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const { ctx, actions } = makeContext([rect], [])
    drawLoop(ctx, [
      { x: 290, y: 290 },
      { x: 310, y: 290 },
      { x: 310, y: 310 },
      { x: 290, y: 310 },
    ])

    const selects = actions.filter((a): a is Extract<Action, { type: 'SELECT' }> => a.type === 'SELECT')
    expect(selects[0].ids).toEqual([])
    expect(actions.some((a) => a.type === 'SET_TOOL')).toBe(false)
  })

  it('does not auto-switch for a degenerate loop (<3 points) but keeps the additive selection', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const { ctx, actions } = makeContext([rect], [rect.id])
    lassoTool.onPointerDown?.(evt(0, 0), ctx)
    lassoTool.onPointerMove?.(evt(10, 10), ctx)
    lassoTool.onPointerUp?.(evt(10, 10), ctx)

    const selects = actions.filter((a): a is Extract<Action, { type: 'SELECT' }> => a.type === 'SELECT')
    expect(selects).toHaveLength(1)
    expect(selects[0].ids).toEqual([rect.id])
    expect(actions.filter((a) => a.type === 'SET_TOOL')).toHaveLength(0)
  })
})