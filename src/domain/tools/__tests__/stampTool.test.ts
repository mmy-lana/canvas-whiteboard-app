import { describe, expect, it } from 'vitest'
import type { MutableTransient, PointerEvt, ToolContext } from '../../../types/tools'
import type { DocumentState } from '../../../types/document'
import type { Shape, ShapeStyle, StampShape } from '../../../types/shapes'
import { INITIAL_STATE } from '../../../state/whiteboardReducer'
import { placeStampAt, setActiveStampKind, stampTool } from '../stampTool'
import { stampDefaultSize } from '../../stamps/stampCatalog'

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

function makeContext(existing: Shape[] = []): { ctx: ToolContext; commits: Commit[] } {
  const commits: Commit[] = []
  const state: DocumentState = { ...INITIAL_STATE, shapes: existing, selectedIds: [] }
  const ctx: ToolContext = {
    getState: () => state,
    getShapes: (): Shape[] => existing,
    getCamera: () => ({ x: 0, y: 0, zoom: 1 }),
    getViewport: () => ({ width: 800, height: 600, dpr: 1 }),
    getStyle: () => STYLE,
    dispatch: () => {},
    replaceShapes: (shapes, opts) => commits.push({ shapes, opts }),
    transient: createTransient(),
    requestRender: () => {},
    screenToWorld: (p) => p,
    worldToScreen: (p) => p,
  }
  return { ctx, commits }
}

function evt(x: number, y: number): PointerEvt {
  return { id: 1, kind: 'move', x, y, button: 0, buttons: 1, shift: false, alt: false, ctrl: false, meta: false }
}

describe('placeStampAt', () => {
  it('centers the stamp at the given world point and auto-selects it', () => {
    const { ctx, commits } = makeContext()
    const center = { x: 200, y: 100 }
    const shape = placeStampAt('database', center, ctx)

    expect(commits).toHaveLength(1)
    expect(commits[0].shapes).toHaveLength(1)
    expect(commits[0].opts?.select).toEqual([shape.id])
    expect(commits[0].opts?.history).toBe(true)

    const size = stampDefaultSize('database')
    const stamp = commits[0].shapes[0] as StampShape
    expect(stamp.type).toBe('stamp')
    expect(stamp.kind).toBe('database')
    expect(stamp.x).toBeCloseTo(center.x - size.w / 2)
    expect(stamp.y).toBeCloseTo(center.y - size.h / 2)
    expect(stamp.w).toBe(size.w)
    expect(stamp.h).toBe(size.h)
  })

  it('applies the scale option to size and offsets', () => {
    const { ctx, commits } = makeContext()
    const shape = placeStampAt('database', { x: 200, y: 100 }, ctx, { scale: 2 })

    const stamp = commits[0].shapes[0] as StampShape
    expect(stamp.w).toBe(stampDefaultSize('database').w * 2)
    expect(stamp.h).toBe(stampDefaultSize('database').h * 2)
    expect(stamp.x).toBeCloseTo(200 - stamp.w / 2)
    expect(stamp.y).toBeCloseTo(100 - stamp.h / 2)
    expect(commits[0].opts?.select).toEqual([shape.id])
  })

  it('appends to existing shapes', () => {
    const existing = placeStampAt('server', { x: 0, y: 0 }, makeContext().ctx)
    const { ctx, commits } = makeContext([existing])
    placeStampAt('database', { x: 200, y: 100 }, ctx)
    expect(commits[0].shapes).toHaveLength(2)
    expect(commits[0].shapes[0].id).toBe(existing.id)
  })
})

describe('stampTool', () => {
  it('places the active stamp at the clicked world point', () => {
    setActiveStampKind('cloud')
    const { ctx, commits } = makeContext()
    stampTool.onPointerDown?.(evt(320, 240), ctx)

    expect(commits).toHaveLength(1)
    const stamp = commits[0].shapes[0] as StampShape
    expect(stamp.kind).toBe('cloud')
    expect(stamp.x).toBeCloseTo(320 - stamp.w / 2)
    expect(stamp.y).toBeCloseTo(240 - stamp.h / 2)
    expect(commits[0].opts?.select).toEqual([stamp.id])
  })
})