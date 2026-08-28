import type { Bounds } from '../types/common'
import type { DocumentState, Frame } from '../types/document'
import type { Shape } from '../types/shapes'
import { bboxOf } from '../domain/shapes/shapeGeometry'
import { unionBoundsMany } from '../lib/geometry'

export function selectedShapes(state: DocumentState): Shape[] {
  const ids = new Set(state.selectedIds)
  return state.shapes.filter((s) => ids.has(s.id))
}

export function selectionBounds(state: DocumentState): Bounds | null {
  return unionBoundsMany(selectedShapes(state).map((s) => bboxOf(s)))
}

export function contentBounds(state: DocumentState): Bounds | null {
  return unionBoundsMany(state.shapes.map((s) => bboxOf(s)))
}

export function isDirty(state: DocumentState): boolean {
  const current = JSON.stringify({
    shapes: state.shapes,
    frames: state.frames,
    theme: state.theme,
    grid: state.grid,
    camera: state.camera,
  })
  return state.lastSaved === null ? current !== JSON.stringify({ shapes: [], frames: [], theme: state.theme, grid: state.grid, camera: { x: 0, y: 0, zoom: 1 } }) : current !== state.lastSaved
}

export function frameList(state: DocumentState): Frame[] {
  return state.frames
}

export function canUndo(state: DocumentState): boolean {
  return state.history.undo.length > 0
}

export function canRedo(state: DocumentState): boolean {
  return state.history.redo.length > 0
}