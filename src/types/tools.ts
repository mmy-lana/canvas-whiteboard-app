import type { Action } from './actions'
import type { Bounds, HandleId, Vec2 } from './common'
import type { Camera, DocumentState, ToolId, Viewport } from './document'
import type { Binding, Shape, TextShape } from './shapes'

export interface PointerEvt {
  /** Pointer identifier (stable across move/up for multi-touch). */
  id: number
  kind: 'down' | 'move' | 'up' | 'cancel'
  /** Screen position in CSS pixels (relative to the canvas element). */
  x: number
  y: number
  /** Mouse button that triggered the event (0 left, 1 middle, 2 right; -1 for move). */
  button: number
  buttons: number
  shift: boolean
  alt: boolean
  ctrl: boolean
  meta: boolean
}

export interface RectScreen {
  x0: number
  y0: number
  x1: number
  y1: number
}

/**
 * Mutable interaction state held in engine refs (never React state).
 * Written by tool controllers each pointer-move and read by the overlay renderer
 * on every frame. This keeps mid-gesture geometry out of the React tree.
 */
export interface MutableTransient {
  mode: 'idle' | 'draw' | 'move' | 'resize' | 'rotate' | 'pan' | 'marquee' | 'lasso'
  /** Full preview shape list for the current gesture (null = idle). */
  preview: { shapes: Shape[]; select: string[] } | null
  startWorld: Vec2 | null
  currentWorld: Vec2 | null
  dragStartPointer: Vec2 | null
  dragStartShapes: Shape[] | null
  dragStartBounds: Bounds | null
  handle: HandleId | null
  marquee: RectScreen | null
  lassoPts: Vec2[] | null
  snapPoint: Vec2 | null
  /** Raw points of the freehand stroke in progress (brush tool). */
  freehandPts: Vec2[] | null
  hoveredHandle: HandleId | null
  hoveredShapeId: string | null
  /** In-flight text edit: draft/existing shape + live textarea value. */
  editingText: { shape: TextShape; value: string } | null
  /** Tool-specific gesture session (arrow/dimension endpoints, etc.). */
  session: { start: Vec2; end: Vec2; startBinding?: Binding } | null
}

/** Everything a tool controller needs to act on the document. */
export interface ToolContext {
  getState(): DocumentState
  getShapes(): Shape[]
  getCamera(): Camera
  getViewport(): Viewport
  getStyle(): Shape['style']
  dispatch(action: Action): void
  /** Commit a full shape list (upsert by id) and optionally select ids. */
  replaceShapes(shapes: Shape[], opts?: { select?: string[]; history?: boolean }): void
  transient: MutableTransient
  requestRender(): void
  screenToWorld(p: Vec2): Vec2
  worldToScreen(p: Vec2): Vec2
}

export interface ToolController {
  id: ToolId
  cursor: string
  onPointerDown?(evt: PointerEvt, ctx: ToolContext): void
  onPointerMove?(evt: PointerEvt, ctx: ToolContext): void
  onPointerUp?(evt: PointerEvt, ctx: ToolContext): void
  onPointerCancel?(evt: PointerEvt, ctx: ToolContext): void
}

export function isMutableTransient(value: unknown): value is MutableTransient {
  return typeof value === 'object' && value !== null && 'mode' in value
}