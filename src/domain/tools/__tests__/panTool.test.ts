import { describe, expect, it } from 'vitest'
import type { Action } from '../../../types/actions'
import type { ToolContext, MutableTransient, PointerEvt } from '../../../types/tools'
import type { Shape, ShapeStyle } from '../../../types/shapes'
import { INITIAL_STATE } from '../../../state/whiteboardReducer'
import { panTool } from '../panTool'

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

function makeContext(zoom: number): { ctx: ToolContext; actions: Action[]; transient: MutableTransient } {
  const actions: Action[] = []
  const transient = createTransient()
  const ctx: ToolContext = {
    getState: () => INITIAL_STATE,
    getShapes: (): Shape[] => [],
    getCamera: () => ({ x: 0, y: 0, zoom }),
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

describe('panTool', () => {
  it('total pan equals total cursor displacement (zero drift on reversal)', () => {
    const { ctx, actions } = makeContext(1)
    panTool.onPointerDown?.(evt(100, 100), ctx)
    panTool.onPointerMove?.(evt(110, 110), ctx)
    panTool.onPointerMove?.(evt(120, 130), ctx)
    panTool.onPointerMove?.(evt(110, 115), ctx)
    const pans = actions.filter((a): a is Extract<Action, { type: 'PAN_BY' }> => a.type === 'PAN_BY')
    const totalX = pans.reduce((sum, a) => sum + a.dx, 0)
    const totalY = pans.reduce((sum, a) => sum + a.dy, 0)
    expect(totalX).toBeCloseTo(-(110 - 100))
    expect(totalY).toBeCloseTo(-(115 - 100))
  })

  it('grab-to-pan sign: dragging right pulls content right (negative camera x)', () => {
    const { ctx, actions } = makeContext(1)
    panTool.onPointerDown?.(evt(100, 100), ctx)
    panTool.onPointerMove?.(evt(120, 100), ctx)
    const pan = actions.find((a): a is Extract<Action, { type: 'PAN_BY' }> => a.type === 'PAN_BY')
    expect(pan?.dx).toBe(-20)
    expect(pan?.dy).toBeCloseTo(0)
  })

  it('divides screen deltas by zoom so world follows the cursor', () => {
    const { ctx, actions } = makeContext(2)
    panTool.onPointerDown?.(evt(100, 100), ctx)
    panTool.onPointerMove?.(evt(120, 130), ctx)
    const pan = actions.find((a): a is Extract<Action, { type: 'PAN_BY' }> => a.type === 'PAN_BY')
    expect(pan?.dx).toBe(-10)
    expect(pan?.dy).toBe(-15)
  })

  it('is incremental: reversing direction reverses the pan immediately', () => {
    const { ctx, actions } = makeContext(1)
    panTool.onPointerDown?.(evt(100, 100), ctx)
    panTool.onPointerMove?.(evt(120, 100), ctx)
    panTool.onPointerMove?.(evt(110, 100), ctx)
    const pans = actions.filter((a): a is Extract<Action, { type: 'PAN_BY' }> => a.type === 'PAN_BY')
    expect(pans[0].dx).toBe(-20)
    expect(pans[1].dx).toBe(10)
  })

  it('ignores moves outside an active pan gesture', () => {
    const { ctx, actions } = makeContext(1)
    panTool.onPointerMove?.(evt(150, 150), ctx)
    expect(actions.filter((a) => a.type === 'PAN_BY')).toHaveLength(0)
  })
})