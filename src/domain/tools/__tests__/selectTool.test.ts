import { describe, expect, it } from 'vitest'
import type { MutableTransient, PointerEvt, ToolContext } from '../../../types/tools'
import type { DocumentState } from '../../../types/document'
import type { Shape, ShapeStyle } from '../../../types/shapes'
import { INITIAL_STATE } from '../../../state/whiteboardReducer'
import { selectTool } from '../selectTool'
import { createLine, createRectFrom } from '../../shapes/shapeFactories'
import { deg2rad } from '../../../lib/math'

const STYLE: ShapeStyle = { stroke: '#22D3EE', fill: 'none', strokeWidth: 2, dash: 'solid', opacity: 1 }

interface Commit {
  shapes: Shape[]
  opts?: { select?: string[]; history?: boolean }
}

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

function makeContext(shapes: Shape[], selectedIds: string[]): { ctx: ToolContext; commits: Commit[]; transient: MutableTransient } {
  const commits: Commit[] = []
  const transient = createTransient()
  const state: DocumentState = { ...INITIAL_STATE, shapes, selectedIds }
  const ctx: ToolContext = {
    getState: () => state,
    getShapes: (): Shape[] => shapes,
    getCamera: () => ({ x: 0, y: 0, zoom: 1 }),
    getViewport: () => ({ width: 800, height: 600, dpr: 1 }),
    getStyle: () => STYLE,
    dispatch: () => {},
    replaceShapes: (s, opts) => commits.push({ shapes: s, opts }),
    transient,
    requestRender: () => {},
    screenToWorld: (p) => p,
    worldToScreen: (p) => p,
  }
  return { ctx, commits, transient }
}

function evt(x: number, y: number): PointerEvt {
  return { id: 1, kind: 'move', x, y, button: 0, buttons: 1, shift: false, alt: false, ctrl: false, meta: false }
}

describe('selectTool resize', () => {
  it('proportionally resizes a mixed bbox + points multi-selection from the SE handle', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const line = createLine({ x: 200, y: 0 }, { x: 300, y: 0 }, STYLE)
    const shapes = [rect, line]
    const { ctx, commits, transient } = makeContext(shapes, [rect.id, line.id])

    // Union bbox = {0,0,300,50}; SE handle sits at screen (300,50).
    selectTool.onPointerDown?.(evt(300, 50), ctx)
    expect(transient.mode).toBe('resize')
    expect(transient.handle).toBe('se')

    // Drag SE to (400,100): new union bbox = {0,0,400,100}.
    selectTool.onPointerMove?.(evt(400, 100), ctx)
    selectTool.onPointerUp?.(evt(400, 100), ctx)

    expect(commits).toHaveLength(1)
    const committed = commits[0].shapes
    const outRect = committed.find((s) => s.id === rect.id)!
    const outLine = committed.find((s) => s.id === line.id)!

    // Rect: x/y stay pinned, w/h scale by ratioX=4/3, ratioY=2.
    expect(outRect.type).toBe('rect')
    if (outRect.type === 'rect') {
      expect(outRect.x).toBeCloseTo(0)
      expect(outRect.y).toBeCloseTo(0)
      expect(outRect.w).toBeCloseTo(100 * (400 / 300))
      expect(outRect.h).toBeCloseTo(100)
    }

    // Line: right endpoint reaches 400, left endpoint scales proportionally.
    expect(outLine.type).toBe('line')
    if (outLine.type === 'line') {
      expect(outLine.points[0].x).toBeCloseTo(266.667)
      expect(outLine.points[0].y).toBeCloseTo(0)
      expect(outLine.points[1].x).toBeCloseTo(400)
      expect(outLine.points[1].y).toBeCloseTo(0)
    }
  })
})

describe('selectTool rotate', () => {
  it('orbits every shape about the selection center', () => {
    const rect = createRectFrom(0, 0, 100, 50, STYLE)
    const line = createLine({ x: 200, y: 0 }, { x: 300, y: 0 }, STYLE)
    const shapes = [rect, line]
    const { ctx, commits, transient } = makeContext(shapes, [rect.id, line.id])

    // Union bbox = {0,0,300,50}; rotate handle at (150, -30).
    selectTool.onPointerDown?.(evt(150, -30), ctx)
    expect(transient.mode).toBe('rotate')

    // Drag to (150,75): start angle -90°, end angle +90° → delta = 180°.
    selectTool.onPointerMove?.(evt(150, 75), ctx)
    selectTool.onPointerUp?.(evt(150, 75), ctx)

    expect(commits).toHaveLength(1)
    const committed = commits[0].shapes
    const outRect = committed.find((s) => s.id === rect.id)!
    const outLine = committed.find((s) => s.id === line.id)!

    // Rect center (50,25) orbits 180° about (150,25) → (250,25).
    expect(outRect.type).toBe('rect')
    if (outRect.type === 'rect') {
      expect(outRect.x).toBeCloseTo(200)
      expect(outRect.y).toBeCloseTo(0)
      expect(outRect.rotation).toBeCloseTo(deg2rad(180))
    }

    // Line midpoint (250,0) orbits 180° about (150,25) → (50,50).
    expect(outLine.type).toBe('line')
    if (outLine.type === 'line') {
      expect(outLine.points[0].x).toBeCloseTo(0)
      expect(outLine.points[0].y).toBeCloseTo(50)
      expect(outLine.points[1].x).toBeCloseTo(100)
      expect(outLine.points[1].y).toBeCloseTo(50)
      expect(outLine.rotation).toBeCloseTo(deg2rad(180))
    }
  })
})