import type { Action, AlignMode } from '../types/actions'
import type { DocumentState, Frame, GridConfig, ThemeId, ToolId } from '../types/document'
import type { Shape, ShapeStyle } from '../types/shapes'
import type { Vec2 } from '../types/common'

export type { Action }

export function setTool(tool: ToolId): Action {
  return { type: 'SET_TOOL', tool }
}

export function setTheme(theme: ThemeId): Action {
  return { type: 'SET_THEME', theme }
}

export function setGrid(patch: Partial<GridConfig>): Action {
  return { type: 'SET_GRID', patch }
}

export function setStyle(patch: Partial<ShapeStyle>): Action {
  return { type: 'SET_STYLE', patch }
}

export function setCamera(camera: { x: number; y: number; zoom: number }): Action {
  return { type: 'SET_CAMERA', camera }
}

export function panBy(dx: number, dy: number): Action {
  return { type: 'PAN_BY', dx, dy }
}

export function zoomAt(point: Vec2, zoom: number): Action {
  return { type: 'ZOOM_AT', point, zoom }
}

export function select(ids: string[]): Action {
  return { type: 'SELECT', ids }
}

export function undo(): Action {
  return { type: 'UNDO' }
}

export function redo(): Action {
  return { type: 'REDO' }
}

export function commitShapes(shapes: Shape[], opts?: { select?: string[]; history?: boolean }): Action {
  return { type: 'UPDATE_SHAPES', shapes, select: opts?.select, history: opts?.history }
}

export function deleteShapes(ids: string[]): Action {
  return { type: 'DELETE_SHAPES', ids }
}

export function duplicateShapes(ids: string[]): Action {
  return { type: 'DUPLICATE_SHAPES', ids }
}

export function align(mode: AlignMode): Action {
  return { type: 'ALIGN', mode }
}

export function setPresenting(presenting: boolean): Action {
  return { type: 'SET_PRESENTING', presenting }
}

export function setPresentIndex(index: number): Action {
  return { type: 'SET_PRESENT_INDEX', index }
}

export function addFrame(frame: Frame): Action {
  return { type: 'ADD_FRAME', frame }
}

export function setUi(patch: Partial<DocumentState['ui']>): Action {
  return { type: 'SET_UI', patch }
}

export function showToast(message: string): Action {
  return { type: 'SHOW_TOAST', message }
}

export function dismissToast(): Action {
  return { type: 'DISMISS_TOAST' }
}

export function markSaved(): Action {
  return { type: 'MARK_SAVED' }
}